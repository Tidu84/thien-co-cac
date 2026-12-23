// Vé phiên quản trị: máy chủ ký bằng HMAC-SHA256, hạn 2 giờ.
// Khóa ký đặt trong biến môi trường ADMIN_SESSION_SECRET (Vercel / backend/.env), không ghi vào code.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const HAN_PHIEN_MS = 2 * 60 * 60 * 1000;

let biMatTamDev = null;

/**
 * Lấy khóa ký vé:
 * 1. ADMIN_SESSION_SECRET (nên đặt, tối thiểu 16 ký tự).
 * 2. Chưa đặt nhưng có ADMIN_PASSWORD: rút khóa từ mật khẩu quản trị (mọi máy chủ Vercel ra cùng một khóa;
 *    đổi mật khẩu là mọi vé cũ mất hiệu lực).
 * 3. Không có gì (chỉ khi chạy thử trên máy): tạo khóa ngẫu nhiên tạm, mất khi tắt máy chủ.
 */
export function layKhoaKyVe() {
  const biMat = process.env.ADMIN_SESSION_SECRET;
  if (typeof biMat === 'string' && biMat.length >= 16) return biMat;
  const matKhau = process.env.ADMIN_PASSWORD;
  if (matKhau) return createHash('sha256').update(`thien-co-cac|ve-phien-quan-tri|${matKhau}`, 'utf8').digest('hex');
  if (!biMatTamDev) biMatTamDev = randomBytes(32).toString('hex');
  return biMatTamDev;
}

const kyChuoi = (chuoi, khoa) => createHmac('sha256', khoa).update(chuoi, 'utf8').digest('base64url');

/** Ký vé mới. Trả về { token, expiresAt } (expiresAt là mốc mili giây). */
export function kyVePhien(now = Date.now()) {
  const expiresAt = now + HAN_PHIEN_MS;
  const noiDung = Buffer.from(
    JSON.stringify({ sub: 'admin', iat: now, exp: expiresAt, jti: randomBytes(9).toString('base64url') }),
    'utf8'
  ).toString('base64url');
  return { token: `${noiDung}.${kyChuoi(noiDung, layKhoaKyVe())}`, expiresAt };
}

/**
 * Kiểm vé. Trả về { hopLe: true, expiresAt } hoặc { hopLe: false, lyDo: 'thieu' | 'hong' | 'sai_chu_ky' | 'het_han' }.
 */
export function kiemVePhien(token, now = Date.now()) {
  if (typeof token !== 'string' || !token) return { hopLe: false, lyDo: 'thieu' };
  const phan = token.split('.');
  if (phan.length !== 2 || !phan[0] || !phan[1] || token.length > 1000) return { hopLe: false, lyDo: 'hong' };
  const [noiDung, chuKy] = phan;

  const dung = Buffer.from(kyChuoi(noiDung, layKhoaKyVe()), 'utf8');
  const gui = Buffer.from(chuKy, 'utf8');
  if (dung.length !== gui.length || !timingSafeEqual(dung, gui)) return { hopLe: false, lyDo: 'sai_chu_ky' };

  let thongTin;
  try {
    thongTin = JSON.parse(Buffer.from(noiDung, 'base64url').toString('utf8'));
  } catch {
    return { hopLe: false, lyDo: 'hong' };
  }
  if (!thongTin || thongTin.sub !== 'admin' || typeof thongTin.exp !== 'number') return { hopLe: false, lyDo: 'hong' };
  if (thongTin.exp <= now) return { hopLe: false, lyDo: 'het_han' };
  return { hopLe: true, expiresAt: thongTin.exp };
}

/** Lấy vé từ đầu thư "Authorization: Bearer <vé>" */
export function layVeTuDauThu(headers) {
  const giaTri = headers?.authorization || headers?.Authorization || '';
  const khop = /^Bearer\s+(.+)$/i.exec(String(giaTri).trim());
  return khop ? khop[1].trim() : '';
}
