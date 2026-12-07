/**
 * Gửi ảnh lên máy chủ để luận tướng mặt / chỉ tay / toàn thân.
 * Lời dặn cho máy luận nằm ở máy chủ (backend/tuongPhap.js), không nằm trong mã giao diện.
 */

export type TuongPhapType = 'face' | 'palm' | 'body';

export interface TuongPhapRequest {
  image: string;
  type: TuongPhapType;
  name?: string;
  gender?: 'nam' | 'nu';
  handSide?: 'left' | 'right';
  sampleId?: string;
}

export type TuongPhapResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'network' | 'busy' | 'unclear'; message: string };

// Trùng giá trị với vertex-ai-proxy-interceptor.js để máy chủ nhận biết yêu cầu từ app.
const APP_PROXY_HEADER = '92Duj0VCLcRcFpuPQ1ywxI33dJsDwGU9';
const MAX_SIDE = 1024;

/** Thu nhỏ ảnh về tối đa 1024px, xuất JPEG để gửi nhẹ và nhanh. */
export async function shrinkImage(dataUrl: string): Promise<string> {
  let src = dataUrl;
  if (!src.startsWith('data:')) {
    const blob = await (await fetch(src)).blob();
    src = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onloadend = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = src;
  });
  const w = img.naturalWidth || img.width || MAX_SIDE;
  const h = img.naturalHeight || img.height || MAX_SIDE;
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.88);
}

export async function xemTuong(req: TuongPhapRequest): Promise<TuongPhapResult> {
  try {
    const image = await shrinkImage(req.image);
    const res = await fetch('/api/xem-tuong', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App-Proxy': APP_PROXY_HEADER },
      body: JSON.stringify({ ...req, image }),
    });
    if (res.status === 429) {
      return { ok: false, reason: 'busy', message: 'Thầy đang bận xem cho nhiều người. Bạn đợi vài phút rồi bấm luận lại nhé.' };
    }
    if (!res.ok) {
      return { ok: false, reason: 'network', message: 'Chưa luận được lúc này. Bạn kiểm tra mạng rồi thử lại sau ít phút nhé.' };
    }
    const data = await res.json();
    const text: string = (data?.text || '').trim();
    const unclear = text.match(/\[KHONG_RO\]([\s\S]*?)\[\/KHONG_RO\]/i);
    if (unclear) {
      return { ok: false, reason: 'unclear', message: unclear[1].trim() || 'Ảnh chưa đủ rõ. Bạn chụp lại ở chỗ sáng hơn nhé.' };
    }
    if (!text) {
      return { ok: false, reason: 'network', message: 'Chưa luận được lúc này. Bạn thử lại sau ít phút nhé.' };
    }
    return { ok: true, text };
  } catch {
    return { ok: false, reason: 'network', message: 'Chưa luận được lúc này. Bạn kiểm tra mạng rồi thử lại sau ít phút nhé.' };
  }
}
