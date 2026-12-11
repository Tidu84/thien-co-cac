// Máy luận miễn phí (Gemini API của Google AI Studio), dùng cho bản chạy trên Vercel.
// Khóa GEMINI_API_KEY chỉ đặt trong phần cài đặt của Vercel (Environment Variables), không bao giờ ghi vào code.
// Thử lần lượt từ bản mạnh nhất; bản nào hết lượt (429) hoặc không có (404) thì chuyển bản kế.
// Lưu ý: bản miễn phí cho phép Google dùng nội dung gửi lên để cải thiện sản phẩm.

export const MAY_LUAN_GEN_CONFIG = { thinkingConfig: { thinkingLevel: process.env.MAY_LUAN_THINKING || 'low' } };

const danhSachMay = () => (process.env.MAY_LUAN_MIEN_PHI ||
  'gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash,gemini-3-flash-preview,gemini-3.5-flash-lite,gemini-3.1-flash-lite')
  .split(',').map((m) => m.trim()).filter(Boolean);

const tamNghi = new Map(); // model -> thời điểm được thử lại (chỉ nhớ trong một lần chạy)

/** Trả về { text } khi luận được, hoặc { loi: 'chua_co_khoa' | 'upstream' | 'empty' }. */
export async function goiMayLuanMienPhi(body, nhan) {
  const khoa = process.env.GEMINI_API_KEY || '';
  if (!khoa) return { loi: 'chua_co_khoa' };
  for (const model of danhSachMay()) {
    if ((tamNghi.get(model) || 0) > Date.now()) continue;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const headers = { 'Content-Type': 'application/json', 'x-goog-api-key': khoa };
    let r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
    if (r.status === 400 && body.generationConfig) {
      const { generationConfig, ...rest } = body;
      r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(rest) });
    }
    const out = await r.json().catch(() => ({}));
    if (r.ok) {
      const text = (out?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
      return text ? { text, model } : { loi: 'empty' };
    }
    console.error(`[${nhan}] ${model}`, r.status, JSON.stringify(out).slice(0, 300));
    if (r.status === 404) tamNghi.set(model, Date.now() + 24 * 3600e3);
    else if (r.status === 429) tamNghi.set(model, Date.now() + 3600e3);
    else if (r.status === 400 || r.status === 403) return { loi: 'upstream' };
  }
  return { loi: 'upstream' };
}

/** Mã đi kèm mỗi yêu cầu từ giao diện (công khai, chỉ để chặn gọi nhầm). */
export const dungMaApp = (req) =>
  req.headers['x-app-proxy'] === (process.env.PROXY_HEADER || '92Duj0VCLcRcFpuPQ1ywxI33dJsDwGU9');

/** Đọc thân yêu cầu JSON trên Vercel (đã được Vercel giải sẵn hoặc còn là chuỗi). */
export function docThan(req) {
  const b = req.body;
  if (b && typeof b === 'object') return b;
  if (typeof b === 'string') { try { return JSON.parse(b); } catch { return {}; } }
  return {};
}
