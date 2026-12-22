// Máy luận miễn phí (Gemini API của Google AI Studio), dùng cho bản chạy trên Vercel và máy chủ chạy thử trên máy.
// Khóa GEMINI_API_KEY chỉ đặt trong phần cài đặt của Vercel (Environment Variables) hoặc backend/.env.local, không bao giờ ghi vào code.
// Thử lần lượt từng bản theo thứ tự ổn định nhất; bản nào lỗi, quá giờ, trả rỗng thì chuyển ngay sang bản kế.
// Lưu ý: bản miễn phí cho phép Google dùng nội dung gửi lên để cải thiện sản phẩm.

/** Cấu hình chung (giữ để các hàm cũ vẫn gọi được); khi gửi đi sẽ được đổi cho hợp từng bản. */
export const MAY_LUAN_GEN_CONFIG = { thinkingConfig: { thinkingLevel: process.env.MAY_LUAN_THINKING || 'low' } };

const THOI_GIAN_CHO_MOI_BAN = 22000; // ~22 giây cho mỗi bản

export const danhSachMay = () => (process.env.MAY_LUAN_MIEN_PHI ||
  'gemini-2.5-flash,gemini-2.5-flash-lite,gemini-3-flash-preview,gemini-2.0-flash')
  .split(',').map((m) => m.trim()).filter(Boolean);

/**
 * Chọn cách "suy nghĩ" hợp với từng bản:
 * - gemini-3*: thinkingLevel 'low'
 * - gemini-2.5*: thinkingBudget 0 (trả lời ngay, nhanh)
 * - bản cũ hơn (gemini-2.0*...): bỏ hẳn thinkingConfig
 */
export function cauHinhTheoMay(model, goc) {
  const { thinkingConfig, ...conLai } = (goc && typeof goc === 'object') ? goc : {};
  if (/^gemini-3/.test(model)) {
    return { ...conLai, thinkingConfig: { thinkingLevel: process.env.MAY_LUAN_THINKING || 'low' } };
  }
  if (/^gemini-2\.5/.test(model)) {
    return { ...conLai, thinkingConfig: { thinkingBudget: 0 } };
  }
  return Object.keys(conLai).length ? conLai : undefined;
}

const tamNghi = new Map(); // model -> thời điểm được thử lại (chỉ nhớ trong một lần chạy)
const LOI_CHUYEN_BAN = new Set([400, 403, 404, 429, 500, 502, 503, 504]);

/** Trả về { text, model } khi luận được, hoặc { loi: 'chua_co_khoa' | 'upstream' | 'empty' }. */
export async function goiMayLuanMienPhi(body, nhan, tuyChon = {}) {
  const khoa = process.env.GEMINI_API_KEY || '';
  if (!khoa) return { loi: 'chua_co_khoa' };
  const fetchFn = tuyChon.fetch || fetch;
  const thoiGian = tuyChon.timeoutMs || THOI_GIAN_CHO_MOI_BAN;
  let coBanTraRong = false;

  for (const model of danhSachMay()) {
    if ((tamNghi.get(model) || 0) > Date.now()) continue;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const headers = { 'Content-Type': 'application/json', 'x-goog-api-key': khoa };
    const { generationConfig, ...rest } = body || {};
    const cauHinh = cauHinhTheoMay(model, generationConfig);
    const guiDi = cauHinh ? { ...rest, generationConfig: cauHinh } : rest;

    const ctrl = new AbortController();
    const hen = setTimeout(() => ctrl.abort(), thoiGian);
    try {
      const r = await fetchFn(url, { method: 'POST', headers, body: JSON.stringify(guiDi), signal: ctrl.signal });
      const out = await r.json().catch(() => ({}));
      if (r.ok) {
        const text = (out?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
        if (text) return { text, model };
        coBanTraRong = true;
        console.error(`[${nhan}] ${model} trả rỗng, thử bản kế`);
        continue;
      }
      console.error(`[${nhan}] ${model}`, r.status, JSON.stringify(out).slice(0, 300));
      if (r.status === 404) tamNghi.set(model, Date.now() + 24 * 3600e3);
      else if (r.status === 429) tamNghi.set(model, Date.now() + 3600e3);
      if (!LOI_CHUYEN_BAN.has(r.status)) console.error(`[${nhan}] ${model} lỗi lạ ${r.status}, vẫn thử bản kế`);
    } catch (e) {
      const quaGio = e && e.name === 'AbortError';
      console.error(`[${nhan}] ${model} ${quaGio ? 'quá giờ' : 'lỗi mạng'}:`, e && e.message ? e.message : e);
    } finally {
      clearTimeout(hen);
    }
  }
  return { loi: coBanTraRong ? 'empty' : 'upstream' };
}

/** Xóa trí nhớ tạm nghỉ (chỉ dùng cho bài kiểm tra). */
export function _xoaTamNghi() { tamNghi.clear(); }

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
