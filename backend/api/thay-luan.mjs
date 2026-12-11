// Hàm chạy trên Vercel: thầy luận các môn (Tử Vi, Kim Quy, Thần số, Hợp duyên, Tarot, Hỏi thầy...).
import { buildThayLuan } from '../thayLuan.js';
import { goiMayLuanMienPhi, MAY_LUAN_GEN_CONFIG, dungMaApp, docThan } from '../mayLuanMienPhi.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!dungMaApp(req)) return res.status(403).json({ error: 'forbidden' });
  const { kind, data } = docThan(req);
  const built = typeof kind === 'string' ? buildThayLuan(kind, data) : null;
  if (!built) return res.status(400).json({ error: 'bad_kind' });
  try {
    const body = { contents: built.contents, generationConfig: MAY_LUAN_GEN_CONFIG };
    if (built.systemInstruction) body.systemInstruction = { parts: [{ text: built.systemInstruction }] };
    const kq = await goiMayLuanMienPhi(body, 'Thay luan');
    if (kq.loi === 'chua_co_khoa') return res.status(503).json({ error: 'chua_co_khoa' });
    if (kq.loi) return res.status(502).json({ error: kq.loi });
    return res.status(200).json({ text: kq.text });
  } catch (e) {
    console.error('[Thay luan] Error', e);
    return res.status(500).json({ error: 'internal' });
  }
}
