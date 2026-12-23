// Hàm chạy trên Vercel: mọi lệnh dữ liệu của màn hình Quản trị gom về một hàm duy nhất
// (tiết kiệm số hàm của gói Vercel Hobby). Cần vé phiên: Authorization: Bearer <vé>.
import { dungMaApp, docThan } from '../mayLuanMienPhi.js';
import { xuLyQuanTriDuLieu } from '../quanTriDuLieu.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });
  if (!dungMaApp(req)) return res.status(403).json({ ok: false, error: 'forbidden' });
  const { status, json } = await xuLyQuanTriDuLieu(docThan(req), req.headers);
  return res.status(status).json(json);
}
