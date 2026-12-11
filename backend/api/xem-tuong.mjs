// Hàm chạy trên Vercel: xem tướng mặt, chỉ tay, dáng người từ ảnh.
import { buildTuongPhapPrompt } from '../tuongPhap.js';
import { goiMayLuanMienPhi, MAY_LUAN_GEN_CONFIG, dungMaApp, docThan } from '../mayLuanMienPhi.js';

const LOAI = new Set(['face', 'palm', 'body']);
const ANH = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!dungMaApp(req)) return res.status(403).json({ error: 'forbidden' });
  const { type, image, name, gender, handSide, sampleId } = docThan(req);
  if (!LOAI.has(type)) return res.status(400).json({ error: 'bad_type' });
  const m = typeof image === 'string' ? image.match(ANH) : null;
  if (!m) return res.status(400).json({ error: 'bad_image' });
  const prompt = buildTuongPhapPrompt(type, {
    name: typeof name === 'string' ? name : '',
    gender: gender === 'nu' ? 'nu' : 'nam',
    handSide: handSide === 'right' ? 'right' : 'left',
    sampleId: typeof sampleId === 'string' ? sampleId : undefined,
  });
  try {
    const kq = await goiMayLuanMienPhi({
      contents: [{ role: 'user', parts: [{ inlineData: { mimeType: `image/${m[1]}`, data: m[2] } }, { text: prompt }] }],
      generationConfig: MAY_LUAN_GEN_CONFIG,
    }, 'Xem tuong');
    if (kq.loi === 'chua_co_khoa') return res.status(503).json({ error: 'chua_co_khoa' });
    if (kq.loi) return res.status(502).json({ error: kq.loi });
    return res.status(200).json({ text: kq.text });
  } catch (e) {
    console.error('[Xem tuong] Error', e);
    return res.status(500).json({ error: 'internal' });
  }
}
