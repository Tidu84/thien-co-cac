// Hàm chạy trên Vercel: kiểm mật khẩu quản trị (mật khẩu đặt trong biến ADMIN_PASSWORD).
// Đúng mật khẩu thì cấp vé phiên hạn 2 giờ cho màn hình Quản trị.
import { kiemMatKhauQuanTri, choChut } from '../kiemQuanTri.js';
import { dungMaApp, docThan } from '../mayLuanMienPhi.js';
import { kyVePhien } from '../quanTriPhien.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!dungMaApp(req)) return res.status(403).json({ error: 'forbidden' });
  const { matKhau } = docThan(req);
  const kq = kiemMatKhauQuanTri(matKhau);
  if (kq === 'chua_dat') return res.status(503).json({ error: 'chua_dat_mat_khau' });
  if (kq === 'sai') {
    await choChut(800); // làm chậm người đoán mò
    return res.status(401).json({ ok: false });
  }
  const { token, expiresAt } = kyVePhien();
  return res.status(200).json({ ok: true, token, expiresAt });
}
