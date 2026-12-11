// Kiểm mật khẩu quản trị ở máy chủ. Mật khẩu chỉ nằm trong biến môi trường ADMIN_PASSWORD
// (Vercel: Environment Variables; máy anh: backend/.env). Không bao giờ ghi vào code.
import { createHash, timingSafeEqual } from 'node:crypto';

const bam = (s) => createHash('sha256').update(String(s), 'utf8').digest();

/** Trả về 'dung' | 'sai' | 'chua_dat' */
export function kiemMatKhauQuanTri(matKhau) {
  const that = process.env.ADMIN_PASSWORD;
  if (!that) return 'chua_dat';
  if (typeof matKhau !== 'string' || !matKhau) return 'sai';
  return timingSafeEqual(bam(matKhau), bam(that)) ? 'dung' : 'sai';
}

export const choChut = (ms) => new Promise((r) => setTimeout(r, ms));
