// Giọng đọc của máy chủ cần Google Cloud, bản trên Vercel chưa có: báo ngay để app dùng giọng sẵn có trên máy người dùng.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(503).json({ error: 'chua_co_giong_may_chu' });
}
