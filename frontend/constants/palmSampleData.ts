// Bộ mẫu Chỉ tay & Tướng mặt hiển thị cho người dùng.
// Nguồn tham khảo đầy đủ: xem TUONG_PHAP_SOURCES ở cuối file (hiện trong mục "Tìm hiểu thêm").

export interface PalmPattern {
  id: string;
  name: string;
  /** Nguồn ghi cho người dùng (lời thường, chỉ ghi nguồn có thật) */
  bookTitle: string;
  badge: string;
  badgeColor: string;
  category: 'auspicious' | 'ranald_temperament' | 'celebrity';
  meaning: string;
  keyLines: string;
  description: string;
  analysisDetail: string;
  /** Hình tay trái (ngón cái bên phải khi nhìn vào lòng bàn tay) */
  svgImage: string;
  /** Hình tay phải (ngón cái bên trái) */
  svgImageRight: string;
}

export interface FacePattern {
  id: string;
  name: string;
  bookTitle: string;
  badge: string;
  badgeColor: string;
  meaning: string;
  description: string;
  analysisDetail: string;
  imageUrl: string;
}

export interface BodyPattern {
  id: string;
  name: string;
  bookTitle: string;
  badge: string;
  badgeColor: string;
  meaning: string;
  keyPosture: string;
  description: string;
  analysisDetail: string;
  svgImage: string;
}

/** Lấy đúng hình mẫu theo tay đang chọn */
export const palmImageFor = (p: PalmPattern, side: 'left' | 'right') =>
  side === 'right' ? p.svgImageRight : p.svgImage;

/** Ảnh đang hiển thị có phải hình mẫu chỉ tay này không */
export const isPalmSampleImage = (p: PalmPattern | null, img: string | null) =>
  !!p && !!img && (img === p.svgImage || img === p.svgImageRight);

// ===== Vẽ hình mẫu bàn tay kiểu truyện tranh bút bi =====
// Nét mực xanh như bút bi, đổ bóng bằng nét gạch, 4 đường chính tô bút dạ màu và ghi tên ngay trên hình.
// Vị trí 4 đường theo cách mô tả chung của sách xem chỉ tay (Cheiro, "Cheiro's Language of the Hand"):
// - Đường tình cảm: từ mép bàn tay dưới ngón út, chạy ngang về phía ngón trỏ / ngón giữa.
// - Đường trí tuệ: bắt đầu giữa ngón cái và ngón trỏ (thường chung gốc với đường đời), chạy ngang lòng tay.
// - Đường đời: cùng gốc đó, vòng quanh gò dưới ngón cái, xuống phía cổ tay.
// - Đường sự nghiệp (đường định mệnh): từ gần cổ tay chạy thẳng lên phía ngón giữa.
// Hình gốc là tay phải nhìn vào lòng bàn tay (ngón cái bên trái); tay trái thì lật ngang.
type PalmLine = 'heart' | 'head' | 'life' | 'fate';
type LineStyle = 'normal' | 'bold' | 'faint' | 'hidden';

const INK = '#1e3a8a';
const INK_SOFT = '#3b5bb5';
const PAPER = '#fdfaf1';
const SKIN = '#fff4e6';
const MARK = '#ea580c';

const LINE_INFO: Record<PalmLine, { d: string; color: string; label: string; short: string; tag: [number, number, number, number] }> = {
  // tag: [x điểm trên đường, y, x chữ, y chữ] (toạ độ của tay phải)
  heart: { d: 'M 388 336 C 345 330, 292 318, 240 300', color: '#e11d48', label: 'Đường tình cảm', short: 'Tình cảm', tag: [372, 333, 398, 296] },
  head: { d: 'M 200 340 C 244 354, 302 372, 352 404', color: '#2563eb', label: 'Đường trí tuệ', short: 'Trí tuệ', tag: [342, 398, 398, 432] },
  life: { d: 'M 200 340 C 172 384, 176 462, 240 532', color: '#16a34a', label: 'Đường đời', short: 'Đường đời', tag: [180, 470, 150, 512] },
  fate: { d: 'M 286 532 C 283 462, 277 382, 272 302', color: '#9333ea', label: 'Đường sự nghiệp', short: 'Sự nghiệp', tag: [284, 500, 318, 584] },
};

const HAND_OUTLINE = `M 190 546 C 180 500, 168 452, 166 410
  C 150 380, 112 332, 90 284 C 80 262, 92 238, 112 246 C 132 256, 166 300, 196 320
  C 192 280, 189 200, 192 152 C 194 122, 230 120, 233 150 C 237 200, 240 250, 245 274
  C 246 230, 246 140, 250 106 C 253 79, 291 79, 294 106 C 298 150, 297 230, 297 270
  C 300 230, 302 162, 306 132 C 310 106, 345 108, 346 135 C 347 182, 344 242, 343 278
  C 348 250, 352 216, 358 196 C 366 172, 396 178, 392 204 C 389 242, 386 282, 387 312
  C 391 382, 386 450, 372 490 C 362 520, 346 540, 330 548
  C 286 558, 236 558, 190 546 Z`;

// Nếp gấp ở đốt ngón tay và gốc ngón, cho bàn tay giống thật.
const CREASES = `
  M 196 236 Q 214 242 237 235 M 194 188 Q 213 194 234 187
  M 248 205 Q 271 211 296 204 M 250 150 Q 272 156 295 149
  M 302 220 Q 323 226 344 219 M 305 170 Q 325 175 346 169
  M 352 254 Q 369 259 388 253 M 357 224 Q 372 228 390 222
  M 118 296 Q 132 284 146 270 M 202 292 Q 222 300 242 292
  M 250 284 Q 272 290 294 282 M 300 288 Q 320 294 340 286`;

interface PalmDrawing {
  lines: Partial<Record<PalmLine, LineStyle>>;
  extra?: string;
  caption: string;
  markLabel?: string;
  handScale?: number;
}

const PALM_DRAWINGS: Record<string, PalmDrawing> = {
  m_shape: {
    lines: { heart: 'bold', head: 'bold', life: 'bold', fate: 'bold' },
    extra: `<path d="M 236 528 L 200 340 L 262 362 L 288 316 L 352 404" fill="none" stroke="${MARK}" stroke-width="3.5" stroke-dasharray="9 6" stroke-linejoin="round"/>`,
    caption: '4 đường chính ghép thành hình chữ M',
    markLabel: 'Nét đứt cam: hình chữ M',
  },
  simian_line: {
    lines: { life: 'normal', fate: 'faint' },
    extra: `<path d="M 184 342 C 250 348, 320 344, 388 338" fill="none" stroke="${MARK}" stroke-width="12" stroke-linecap="round" opacity="0.4"/>
      <path d="M 184 342 C 250 348, 320 344, 388 338" fill="none" stroke="#9a3412" stroke-width="3.5" stroke-linecap="round"/>`,
    caption: 'Đường tình cảm và trí tuệ nhập làm một',
    markLabel: 'Cam: một đường ngang duy nhất',
  },
  gold_ingot: {
    lines: { heart: 'normal', head: 'normal', life: 'normal', fate: 'normal' },
    extra: `<polygon points="236,314 300,322 318,384 226,366" fill="${MARK}" fill-opacity="0.18" stroke="${MARK}" stroke-width="3.5" stroke-linejoin="round"/>`,
    caption: 'Các đường khép thành ô hình thang',
    markLabel: 'Cam: ô hình thang giữa lòng tay',
  },
  tam_tai: {
    lines: { heart: 'bold', head: 'bold', life: 'bold' },
    caption: 'Ba đường chính sâu, dài, liền mạch',
  },
  mystic_cross: {
    lines: { heart: 'normal', head: 'normal', life: 'normal', fate: 'normal' },
    extra: `<g stroke="${MARK}" stroke-width="5" stroke-linecap="round"><line x1="300" y1="328" x2="322" y2="354"/><line x1="322" y1="328" x2="300" y2="354"/></g>
      <circle cx="311" cy="341" r="24" fill="none" stroke="${MARK}" stroke-width="2" stroke-dasharray="4 4"/>`,
    caption: 'Dấu chữ thập giữa đường tình cảm và trí tuệ',
    markLabel: 'Cam: dấu chữ thập',
  },
  fish_tail: {
    lines: { heart: 'normal', head: 'normal', fate: 'faint' },
    extra: `<path d="M 200 340 C 172 384, 174 452, 216 500" fill="none" stroke="${LINE_INFO.life.color}" stroke-width="12" stroke-linecap="round" opacity="0.3"/>
      <path d="M 200 340 C 172 384, 174 452, 216 500" fill="none" stroke="#166534" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M 216 500 C 226 516, 236 528, 246 540 M 216 500 C 208 516, 202 528, 198 540" fill="none" stroke="${MARK}" stroke-width="4" stroke-linecap="round"/>`,
    caption: 'Cuối đường đời tách hai nhánh như đuôi cá',
    markLabel: 'Cam: hai nhánh đuôi cá',
  },
  hand_nong_nay: {
    lines: { head: 'normal', life: 'normal' },
    extra: `<path d="${'M 388 336 C 345 330, 292 318, 240 300'}" fill="none" stroke="#be123c" stroke-width="3" stroke-dasharray="7 5"/>
      <g stroke="${INK_SOFT}" stroke-width="1.4" stroke-linecap="round">
        <line x1="222" y1="380" x2="246" y2="398"/><line x1="256" y1="404" x2="282" y2="414"/>
        <line x1="300" y1="350" x2="320" y2="374"/><line x1="262" y1="330" x2="286" y2="342"/>
        <line x1="212" y1="430" x2="236" y2="444"/><line x1="320" y1="430" x2="344" y2="444"/>
        <line x1="290" y1="450" x2="312" y2="470"/><line x1="340" y1="360" x2="362" y2="372"/>
      </g>
      <circle cx="376" cy="192" r="22" fill="none" stroke="${MARK}" stroke-width="3" stroke-dasharray="5 4"/>`,
    caption: 'Nhiều nếp nhăn li ti, ngón út ngắn',
    markLabel: 'Cam: ngón út ngắn',
  },
  hand_lanh_dam: {
    lines: { heart: 'faint', head: 'faint', life: 'faint' },
    caption: 'Lòng tay dày mềm, rất ít chỉ tay',
  },
  hand_hon_gian: {
    lines: { heart: 'normal', life: 'normal' },
    extra: `<ellipse cx="286" cy="414" rx="48" ry="30" fill="${MARK}" fill-opacity="0.12" stroke="${MARK}" stroke-width="2.5" stroke-dasharray="5 4"/>
      <line x1="200" y1="340" x2="360" y2="392" stroke="${LINE_INFO.head.color}" stroke-width="12" stroke-linecap="round" opacity="0.3"/>
      <line x1="200" y1="340" x2="360" y2="392" stroke="#1e40af" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="98" cy="262" r="24" fill="none" stroke="${MARK}" stroke-width="3" stroke-dasharray="5 4"/>`,
    caption: 'Lòng tay trũng, trí tuệ thẳng, ngón cái dài',
    markLabel: 'Cam: lòng tay trũng, ngón cái',
  },
  hand_uong_nganh: {
    lines: { heart: 'bold', head: 'bold', life: 'bold' },
    extra: `<path d="M 168 412 C 170 470, 192 520, 236 530 C 184 470, 178 402, 198 344 C 184 366, 172 390, 168 412 Z" fill="${MARK}" fill-opacity="0.22" stroke="${MARK}" stroke-width="3"/>`,
    caption: 'Bàn tay dày, gò dưới ngón cái nổi chắc',
    markLabel: 'Cam: gò dưới ngón cái',
  },
  hand_spatula: {
    lines: { heart: 'normal', head: 'normal', life: 'normal' },
    extra: `<g fill="${MARK}" fill-opacity="0.25" stroke="${MARK}" stroke-width="3">
        <ellipse cx="213" cy="134" rx="21" ry="11"/><ellipse cx="272" cy="92" rx="23" ry="12"/>
        <ellipse cx="326" cy="120" rx="21" ry="11"/><ellipse cx="377" cy="186" rx="17" ry="10"/>
      </g>`,
    caption: 'Đầu ngón tay bè rộng như cái bay',
    markLabel: 'Cam: đầu ngón bè rộng',
  },
  hand_tieu_thu: {
    lines: { heart: 'normal', head: 'normal', life: 'normal' },
    handScale: 0.82,
    caption: 'Bàn tay nhỏ, ngón thon mềm',
  },
};

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function generatePalmSvg(id: string, side: 'left' | 'right'): string {
  const spec = PALM_DRAWINGS[id];
  const scale = spec.handScale || 1;
  const cx = 280, cy = 330;
  // Toạ độ điểm sau khi thu nhỏ và lật (để đặt chữ, chữ không bị lật ngược).
  const place = (x: number, y: number): [number, number] => {
    let px = cx + (x - cx) * scale;
    const py = cy + (y - cy) * scale;
    if (side === 'left') px = 500 - px;
    return [px, py];
  };

  const drawn = (Object.keys(LINE_INFO) as PalmLine[]).filter(k => spec.lines[k] && spec.lines[k] !== 'hidden');
  const lines = drawn.map(k => {
    const st = spec.lines[k]!;
    const info = LINE_INFO[k];
    if (st === 'faint') {
      return `<path d="${info.d}" fill="none" stroke="${INK_SOFT}" stroke-width="1.8" stroke-dasharray="3 5" stroke-linecap="round" opacity="0.7"/>`;
    }
    const w = st === 'bold' ? 4.6 : 3.2;
    const hl = st === 'bold' ? 16 : 12;
    // Lớp bút dạ màu ở dưới, nét bút bi đậm ở trên.
    return `<path d="${info.d}" fill="none" stroke="${info.color}" stroke-width="${hl}" stroke-linecap="round" opacity="0.28"/>
      <path d="${info.d}" fill="none" stroke="${info.color}" stroke-width="${w}" stroke-linecap="round" filter="url(#pen)"/>`;
  }).join('');

  // Nhãn tên đường viết tay ngay trên hình, có gạch nối tới đường.
  const tags = drawn.filter(k => spec.lines[k] !== 'faint').map(k => {
    const info = LINE_INFO[k];
    const [ax, ay] = place(info.tag[0], info.tag[1]);
    let tx = info.tag[2], ty = info.tag[3];
    if (side === 'left') tx = 500 - tx;
    const anchor = (side === 'left') === (info.tag[2] > 250) ? 'end' : 'start';
    const textX = anchor === 'start' ? tx - 4 : tx + 4;
    return `<path d="M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${((ax + tx) / 2).toFixed(1)} ${(ty - 6).toFixed(1)} ${tx} ${ty - 6}" fill="none" stroke="${INK}" stroke-width="1.3" stroke-dasharray="2 3"/>
      <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="3" fill="${INK}"/>
      <text x="${textX}" y="${ty}" text-anchor="${anchor}" font-size="16" font-weight="700" fill="${info.color}" stroke="${PAPER}" stroke-width="4" paint-order="stroke">${info.short}</text>`;
  }).join('');

  const scaleTf = scale !== 1 ? `translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})` : '';
  const mirrorTf = side === 'left' ? 'translate(500 0) scale(-1 1)' : '';

  const legendItems: { color: string; text: string }[] = drawn
    .filter(k => spec.lines[k] !== 'faint')
    .map(k => ({ color: LINE_INFO[k].color, text: LINE_INFO[k].label }));
  if (drawn.some(k => spec.lines[k] === 'faint')) legendItems.push({ color: INK_SOFT, text: 'Nét chấm: đường mờ, khó thấy' });
  if (spec.markLabel) legendItems.push({ color: MARK, text: spec.markLabel });

  const top = 616;
  const legend = legendItems
    .map((it, i) => {
      const y = top + i * 27;
      return `<rect x="34" y="${y - 13}" width="22" height="10" rx="3" fill="${it.color}" opacity="0.85"/><text x="66" y="${y}" font-size="17" fill="#1f2937">${escapeXml(it.text)}</text>`;
    })
    .join('');

  const height = top + legendItems.length * 27 + 6;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 ${height}" font-family="Quicksand, 'Comic Sans MS', Arial, sans-serif">
    <defs>
      <filter id="pen" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7"/>
        <feDisplacementMap in="SourceGraphic" scale="2.4"/>
      </filter>
      <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
        <line x1="0" y1="0" x2="0" y2="7" stroke="${INK_SOFT}" stroke-width="1.1"/>
      </pattern>
      <clipPath id="hand"><path d="${HAND_OUTLINE}"/></clipPath>
    </defs>
    <rect width="500" height="${height}" rx="26" fill="${PAPER}"/>
    <rect x="10" y="10" width="480" height="${height - 20}" rx="20" fill="none" stroke="${INK}" stroke-width="2" opacity="0.5"/>
    <text x="250" y="44" text-anchor="middle" font-size="20" font-weight="700" fill="${INK}">${escapeXml(spec.caption)}</text>
    <g transform="${mirrorTf}"><g transform="${scaleTf}">
      <path d="${HAND_OUTLINE}" fill="${SKIN}"/>
      <g clip-path="url(#hand)" opacity="0.32">
        <ellipse cx="176" cy="456" rx="36" ry="70" fill="url(#hatch)"/>
        <ellipse cx="392" cy="430" rx="26" ry="90" fill="url(#hatch)"/>
        <rect x="150" y="530" width="260" height="30" fill="url(#hatch)"/>
      </g>
      <path d="${CREASES}" fill="none" stroke="${INK_SOFT}" stroke-width="1.5" stroke-linecap="round" opacity="0.75" filter="url(#pen)"/>
      <path d="${HAND_OUTLINE}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" filter="url(#pen)"/>
      <path d="${HAND_OUTLINE}" fill="none" stroke="${INK}" stroke-width="1" stroke-linejoin="round" opacity="0.45" transform="translate(1.6 1.2)"/>
      ${lines}${spec.extra || ''}
    </g></g>
    ${tags}
    ${legend}
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const palmImages = (id: string) => ({
  svgImage: generatePalmSvg(id, 'left'),
  svgImageRight: generatePalmSvg(id, 'right'),
});

const DAN_GIAN = 'Kinh nghiệm dân gian Á Đông (truyền miệng, chưa thấy ghi trong sách cổ)';
const RANALD = 'Theo Josef Ranald, nhà xem chỉ tay người Mỹ, sách "How to Know People by Their Hands" (1938)';

// Danh sách 12 mẫu chỉ tay
export const PALM_PATTERNS: PalmPattern[] = [
  // NHÓM 1: KINH NGHIỆM DÂN GIAN & SÁCH CHỈ TAY
  {
    id: 'm_shape',
    name: 'Chỉ Tay Chữ M',
    bookTitle: DAN_GIAN,
    badge: 'Dân gian ⭐⭐⭐',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    category: 'auspicious',
    meaning: 'Nhạy bén, có tố chất dẫn dắt, sự nghiệp lên dần theo tuổi',
    keyLines: 'Đường đời, đường trí tuệ, đường sự nghiệp và đường tình cảm nối nhau thành hình chữ M.',
    description: 'Dân gian cho rằng bàn tay chữ M thuộc về người nhạy bén, biết nắm thời cơ. Tuổi trẻ có thể vất vả, càng về sau càng vững.',
    analysisDetail: `[PHAN_LOAI] Chỉ Tay Chữ M [/PHAN_LOAI]
[DAC_DIEM]
- Bốn đường chính (đời, trí tuệ, sự nghiệp, tình cảm) nối nhau thành hình chữ M.
[/DAC_DIEM]
[LUAN_BAN]
Theo kinh nghiệm dân gian, người có chỉ tay chữ M nhạy bén, nhìn ra cơ hội sớm, hợp với việc tự làm chủ hoặc dẫn dắt người khác. Khoảng giữa đời thường là lúc công việc vững vàng nhất.
[/LUAN_BAN]
[LOI_KHUYEN]
Giữ chữ tín và biết chia sẻ, thành quả sẽ bền lâu.
[/LOI_KHUYEN]`,
    ...palmImages('m_shape')
  },
  {
    id: 'simian_line',
    name: 'Chỉ Tay Chữ Nhất',
    bookTitle: 'Dân gian gọi "đoạn chưởng". Theo MedlinePlus (Thư viện Y khoa Quốc gia Mỹ), nếp này gặp ở khoảng 1/30 người và thường hoàn toàn bình thường.',
    badge: 'Ít gặp ⭐⭐',
    badgeColor: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/40',
    category: 'auspicious',
    meaning: 'Dân gian cho là người quyết đoán, theo đuổi việc gì tới cùng',
    keyLines: 'Đường tình cảm và đường trí tuệ nhập làm một đường ngang cắt qua lòng bàn tay.',
    description: 'Dân gian có câu "đoạn chưởng nắm quyền", cho rằng người có đường ngang này rất quyết đoán, lý trí và tình cảm đi cùng một hướng.',
    analysisDetail: `[PHAN_LOAI] Chỉ Tay Chữ Nhất [/PHAN_LOAI]
[DAC_DIEM]
- Thay vì hai đường riêng, lòng bàn tay có một đường ngang duy nhất chạy từ mép dưới ngón trỏ sang mép dưới ngón út.
[/DAC_DIEM]
[LUAN_BAN]
Dân gian cho rằng người có chỉ tay này đã quyết thì làm tới cùng, hợp với việc cần tập trung cao hoặc tự đứng ra lo liệu.
[/LUAN_BAN]
[LOI_KHUYEN]
Quyết đoán là điểm mạnh, nhưng hãy lắng nghe người thân và đồng nghiệp để việc lớn thêm vững.
[/LOI_KHUYEN]`,
    ...palmImages('simian_line')
  },
  {
    id: 'gold_ingot',
    name: 'Chỉ Tay Thỏi Vàng',
    bookTitle: DAN_GIAN,
    badge: 'Dân gian ⭐⭐',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    category: 'auspicious',
    meaning: 'Dân gian cho là người biết giữ tiền, chăm lo nhà cửa',
    keyLines: 'Các đường chỉ khép lại thành một ô hình thang ở giữa lòng bàn tay.',
    description: 'Dân gian ví ô hình thang giữa lòng tay như "thỏi vàng", tượng trưng cho người chi tiêu cẩn thận, tích góp đều đặn.',
    analysisDetail: `[PHAN_LOAI] Chỉ Tay Thỏi Vàng [/PHAN_LOAI]
[DAC_DIEM]
- Giữa lòng bàn tay có một ô khép kín hình thang do các đường chỉ tạo thành.
[/DAC_DIEM]
[LUAN_BAN]
Theo dân gian, người có ô "thỏi vàng" thường cẩn thận chuyện tiền bạc, càng về sau càng có của để dành, chăm lo nhà cửa tốt.
[/LUAN_BAN]
[LOI_KHUYEN]
Có của thì nên giúp người khi cần, phúc sẽ dày thêm.
[/LOI_KHUYEN]`,
    ...palmImages('gold_ingot')
  },
  {
    id: 'tam_tai',
    name: 'Ba Đường Tam Tài',
    bookTitle: 'Ba đường chính theo sách chỉ tay của Cheiro, "Palmistry for All" (đầu thế kỷ 20)',
    badge: 'Phổ biến ⭐⭐',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    category: 'auspicious',
    meaning: 'Ba đường rõ, liền mạch: tâm tính ổn định, đời sống êm',
    keyLines: 'Đường đời, đường trí tuệ, đường tình cảm đều sâu, dài, rõ nét, không đứt quãng.',
    description: 'Đây là dạng tay hay gặp nhất. Sách chỉ tay xem ba đường rõ ràng, liền mạch là dấu hiệu tâm tính ổn định, suy nghĩ mạch lạc.',
    analysisDetail: `[PHAN_LOAI] Ba Đường Tam Tài [/PHAN_LOAI]
[DAC_DIEM]
- Đường đời, đường trí tuệ, đường tình cảm đều rõ, dài, ít đường nhỏ cắt ngang.
[/DAC_DIEM]
[LUAN_BAN]
Người có ba đường rõ nét thường sống điềm đạm, suy nghĩ mạch lạc, gia đình êm ấm và được bạn bè quý mến.
[/LUAN_BAN]
[LOI_KHUYEN]
Giữ nếp sống điều độ và lòng tử tế, cuộc sống sẽ tiếp tục an ổn.
[/LOI_KHUYEN]`,
    ...palmImages('tam_tai')
  },
  {
    id: 'mystic_cross',
    name: 'Chữ Thập Huyền Bí',
    bookTitle: 'Cheiro, "Palmistry for All", mục La Croix Mystique (chữ thập huyền bí)',
    badge: 'Sách chỉ tay ⭐⭐⭐',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
    category: 'auspicious',
    meaning: 'Trực giác tốt, quan tâm tới đời sống tinh thần',
    keyLines: 'Một dấu chữ thập nằm ở khoảng giữa đường tình cảm và đường trí tuệ.',
    description: 'Cheiro gọi dấu này là "chữ thập huyền bí", cho là người có trực giác tốt và hứng thú với những điều thuộc về tinh thần, tâm linh.',
    analysisDetail: `[PHAN_LOAI] Chữ Thập Huyền Bí [/PHAN_LOAI]
[DAC_DIEM]
- Có dấu chữ thập rõ nét nằm giữa đường tình cảm và đường trí tuệ.
[/DAC_DIEM]
[LUAN_BAN]
Người có dấu này thường nhạy cảm, đoán được tâm ý người khác, hợp với việc tư vấn, chăm sóc, nghiên cứu hay nghệ thuật.
[/LUAN_BAN]
[LOI_KHUYEN]
Tin vào trực giác nhưng vẫn kiểm chứng bằng sự thật trước khi quyết việc lớn.
[/LOI_KHUYEN]`,
    ...palmImages('mystic_cross')
  },
  {
    id: 'fish_tail',
    name: 'Đuôi Cá Cuối Đường Đời',
    bookTitle: DAN_GIAN,
    badge: 'Dân gian ⭐⭐',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
    category: 'auspicious',
    meaning: 'Dân gian cho là trước vất vả, sau an nhàn',
    keyLines: 'Cuối đường đời (gần cổ tay) tách thành hai nhánh như đuôi cá.',
    description: 'Dân gian ví dấu này với cá chép vượt vũ môn: tuổi trẻ tự lập, vất vả, về sau đời sống khá dần lên.',
    analysisDetail: `[PHAN_LOAI] Đuôi Cá Cuối Đường Đời [/PHAN_LOAI]
[DAC_DIEM]
- Đoạn cuối đường đời, chỗ gần cổ tay, tách thành hai nhánh.
[/DAC_DIEM]
[LUAN_BAN]
Theo dân gian, người có dấu đuôi cá thường tự lập sớm, chịu khó, càng về sau càng có của ăn của để và con cháu sum vầy.
[/LUAN_BAN]
[LOI_KHUYEN]
Kiên nhẫn với chặng đường đầu, mỗi bước nhỏ đều đang góp cho về sau.
[/LOI_KHUYEN]`,
    ...palmImages('fish_tail')
  },

  // NHÓM 2: 4 KHÍ CHẤT BÀN TAY (JOSEF RANALD)
  {
    id: 'hand_nong_nay',
    name: 'Bàn Tay Nóng Nảy',
    bookTitle: RANALD,
    badge: 'Nhanh nhạy 🔥',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
    category: 'ranald_temperament',
    meaning: 'Nhanh nhạy, giàu tưởng tượng, đôi khi thiếu kiên nhẫn',
    keyLines: 'Bàn tay nhỏ, dài, nhiều nếp nhăn li ti; ngón út ngắn; đường tình cảm như dây thừng xoắn.',
    description: 'Người làm gì cũng muốn thấy kết quả ngay, nhiều ý tưởng mới, nhưng dễ nóng và dễ chán khi việc kéo dài.',
    analysisDetail: `[PHAN_LOAI] Bàn Tay Nóng Nảy [/PHAN_LOAI]
[DAC_DIEM]
- Bàn tay nhỏ, dài, có nhiều đường nhỏ li ti.
- Ngón út ngắn, đường tình cảm có dạng xoắn như dây thừng.
[/DAC_DIEM]
[LUAN_BAN]
Người phản ứng nhanh, giàu trí tưởng tượng, hay có ý tưởng đi trước. Điểm cần để ý là tính nóng vội và dễ bỏ dở khi gặp trở ngại lâu.
[/LUAN_BAN]
[LOI_KHUYEN]
Trước việc lớn, dừng lại hít thở vài nhịp rồi hãy quyết. Chia việc dài thành từng phần nhỏ để giữ hứng thú.
[/LOI_KHUYEN]`,
    ...palmImages('hand_nong_nay')
  },
  {
    id: 'hand_lanh_dam',
    name: 'Bàn Tay Lãnh Đạm',
    bookTitle: RANALD,
    badge: 'Trầm tĩnh ❄️',
    badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-400/40',
    category: 'ranald_temperament',
    meaning: 'Trầm tĩnh, kín đáo, chuộng lý lẽ, tình cảm sâu',
    keyLines: 'Lòng bàn tay mềm, dày, ít chỉ tay, da sáng màu; móng tay rộng.',
    description: 'Người ít bộc lộ cảm xúc nhưng nội tâm sâu sắc, suy nghĩ có lý lẽ, kiên nhẫn và giữ lời.',
    analysisDetail: `[PHAN_LOAI] Bàn Tay Lãnh Đạm [/PHAN_LOAI]
[DAC_DIEM]
- Lòng bàn tay dày, mềm, rất ít đường chỉ phụ.
[/DAC_DIEM]
[LUAN_BAN]
Người điềm tĩnh trước biến cố, làm việc bền bỉ, thích lý lẽ rõ ràng. Trong tình cảm thì chung thủy, ít phô trương.
[/LUAN_BAN]
[LOI_KHUYEN]
Thỉnh thoảng hãy nói ra điều mình nghĩ với người thân, mọi người sẽ hiểu và giúp bạn nhiều hơn.
[/LOI_KHUYEN]`,
    ...palmImages('hand_lanh_dam')
  },
  {
    id: 'hand_hon_gian',
    name: 'Bàn Tay Tự Ái',
    bookTitle: RANALD,
    badge: 'Cầu tiến ⚡',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    category: 'ranald_temperament',
    meaning: 'Tự trọng cao, nhiều hoài bão, muốn vươn lên',
    keyLines: 'Bàn tay vuông, nhiều thịt, lòng bàn tay trũng; ngón cái dài; đường trí tuệ dài và thẳng.',
    description: 'Người coi trọng danh dự, không chịu thua kém, có tài quản lý và đòi hỏi cao ở bản thân lẫn người khác.',
    analysisDetail: `[PHAN_LOAI] Bàn Tay Tự Ái [/PHAN_LOAI]
[DAC_DIEM]
- Lòng bàn tay trũng, ngón cái dài và khỏe.
- Đường trí tuệ dài, thẳng.
[/DAC_DIEM]
[LUAN_BAN]
Người nhiều hoài bão, có ý chí vươn lên, giỏi tổ chức và quản lý. Điểm cần để ý là lòng tự ái cao, dễ để bụng chuyện hơn thua.
[/LUAN_BAN]
[LOI_KHUYEN]
"Lùi một bước trời cao biển rộng." Bao dung hơn một chút, đường đi sẽ rộng hơn nhiều.
[/LOI_KHUYEN]`,
    ...palmImages('hand_hon_gian')
  },
  {
    id: 'hand_uong_nganh',
    name: 'Bàn Tay Ương Ngạnh',
    bookTitle: RANALD,
    badge: 'Cương trực ⛰️',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    category: 'ranald_temperament',
    meaning: 'Thẳng thắn, độc lập, không ưa giả tạo',
    keyLines: 'Bàn tay rộng, ngắn, dày; ngón cái ngắn; phần thịt dưới ngón cái nổi chắc; ít đường chỉ phụ.',
    description: 'Người nói là làm, sống thẳng thắn, có chính kiến riêng, đôi khi cứng rắn quá khiến người khác e dè.',
    analysisDetail: `[PHAN_LOAI] Bàn Tay Ương Ngạnh [/PHAN_LOAI]
[DAC_DIEM]
- Bàn tay dày, chắc, phần thịt dưới ngón cái nổi rõ.
- Đường chỉ đậm, ít đường phụ.
[/DAC_DIEM]
[LUAN_BAN]
Người cương trực, ghét nịnh bợ, thích tự do và có chính kiến, dám đứng ra bảo vệ lẽ phải.
[/LUAN_BAN]
[LOI_KHUYEN]
Cứng mà biết mềm đúng lúc ("cương nhu tương tế") thì việc gì cũng thuận hơn.
[/LOI_KHUYEN]`,
    ...palmImages('hand_uong_nganh')
  },

  // NHÓM 3: HÌNH DÁNG BÀN TAY
  {
    id: 'hand_spatula',
    name: 'Bàn Tay Hình Cái Bay',
    bookTitle: 'Một trong 7 loại bàn tay của C. S. d\'Arpentigny (Pháp, 1839), Cheiro thuật lại trong "Palmistry for All"',
    badge: 'Hành động 🛠️',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
    category: 'celebrity',
    meaning: 'Năng động, thực tế, thích bắt tay vào làm',
    keyLines: 'Đầu các ngón tay bè rộng ra như cái bay thợ nề.',
    description: 'Trong cách chia 7 loại tay của d\'Arpentigny, tay "hình cái bay" (spatulate) thuộc về người hoạt động, thích làm hơn nói, ưa khám phá cái mới.',
    analysisDetail: `[PHAN_LOAI] Bàn Tay Hình Cái Bay [/PHAN_LOAI]
[DAC_DIEM]
- Đầu ngón tay bè rộng, khớp ngón rõ.
[/DAC_DIEM]
[LUAN_BAN]
Người năng động, thực tế, thích biến ý tưởng thành việc cụ thể, không ngại thử thách và thường mở ra cách làm mới.
[/LUAN_BAN]
[LOI_KHUYEN]
Dồn sức vào một mục tiêu chính, sự bền bỉ sẽ cho kết quả lớn.
[/LOI_KHUYEN]`,
    ...palmImages('hand_spatula')
  },
  {
    id: 'hand_tieu_thu',
    name: 'Bàn Tay Nhỏ Tinh Tế',
    bookTitle: DAN_GIAN,
    badge: 'Khéo léo 💡',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
    category: 'celebrity',
    meaning: 'Tỉ mỉ, khéo tay, học nhanh',
    keyLines: 'Bàn tay nhỏ so với dáng người, ngón thon, mềm.',
    description: 'Dân gian cho rằng người có bàn tay nhỏ, ngón thon thường tỉ mỉ, quan sát kỹ và khéo léo trong giao tiếp.',
    analysisDetail: `[PHAN_LOAI] Bàn Tay Nhỏ Tinh Tế [/PHAN_LOAI]
[DAC_DIEM]
- Bàn tay nhỏ, ngón thon và linh hoạt.
[/DAC_DIEM]
[LUAN_BAN]
Người để ý từng chi tiết nhỏ, học nhanh, khéo tay và khéo nói, hợp với việc cần sự tinh tế.
[/LUAN_BAN]
[LOI_KHUYEN]
Đừng để chuyện vụn vặt làm mệt mình, hãy nhìn bức tranh lớn để chọn việc đáng làm.
[/LOI_KHUYEN]`,
    ...palmImages('hand_tieu_thu')
  }
];
// Danh sách 8 dạng mặt. Cách gọi theo chữ Hán (田, 圓, 甲, 由, 同, 目) là lối "thập tự diện" quen dùng trong tướng thuật Trung Hoa.
export const FACE_PATTERNS: FacePattern[] = [
  {
    id: 'face_dien',
    name: 'Tướng Mặt Chữ Điền',
    bookTitle: 'Dạng mặt chữ Điền (田), cách gọi dạng mặt theo chữ Hán trong tướng thuật Trung Hoa',
    badge: 'Phúc Hậu Vững Vàng ⭐⭐⭐',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    meaning: 'Khuôn mặt vuông vức đầy đặn, sống có tình có nghĩa, hậu vận giàu sang',
    description: 'Mặt chữ Điền là chuẩn mực của người trung thực, đáng tin cậy, có ý chí bền bỉ vượt bậc, gầy dựng sự nghiệp vững như bàn thạch.',
    analysisDetail: `[PHAN_LOAI] Tướng Mặt Chữ Điền [/PHAN_LOAI]
[DAC_DIEM]
Trán vuông vức, xương hàm nở nang đầy đặn, khuôn mặt cân đối hình chữ Điền (田).
[/DAC_DIEM]
[LUAN_BAN]
- Tính tình cương trực, trọng chữ tín, làm việc cẩn trọng và kiên nhẫn.
- Là trụ cột vững chắc của gia đình và tổ chức. Trung vận tích lũy tài sản rất lớn.
[/LUAN_BAN]`,
    imageUrl: '/assets/tuong_mat_chu_dien.jpg'
  },
  {
    id: 'face_vien',
    name: 'Tướng Mặt Chữ Viên',
    bookTitle: 'Dạng mặt chữ Viên (圓), cách gọi dạng mặt theo chữ Hán trong tướng thuật Trung Hoa',
    badge: 'Phúc Đức Đôn Hậu ⭐⭐⭐',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
    meaning: 'Khuôn mặt tròn trịa đầy đặn, tính tình hòa nhã, kinh doanh buôn bán đại phát',
    description: 'Mặt chữ Viên (Hình Thủy) chủ về tính tình khoan dung độ lượng, duyên ăn nói khéo léo, tiền tài dồi dào, hậu vận ấm no sung túc.',
    analysisDetail: `[PHAN_LOAI] Tướng Mặt Chữ Viên [/PHAN_LOAI]
[DAC_DIEM]
Khuôn mặt tròn trịa, gò má và cằm đầy đặn, da dẻ nhuận hồng, mắt sáng miệng hay cười thân thiện.
[/DAC_DIEM]
[LUAN_BAN]
- Tính tình cởi mở, bao dung, dễ kết giao và rất được lòng mọi người xung quanh.
- Duyên kinh thương buôn bán cực vượng, tụ tài tụ lộc, gia đình hòa thuận an vui.
[/LUAN_BAN]`,
    imageUrl: '/assets/tuong_mat_chu_vien.jpg'
  },
  {
    id: 'face_xoan',
    name: 'Tướng Mặt Trái Xoan',
    bookTitle: 'Cách gọi dân gian Việt Nam',
    badge: 'Quý Nhân Phù Trợ ⭐⭐⭐',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
    meaning: 'Khuôn mặt thanh thoát thon gọn, thông minh khéo léo, duyên phận tốt lành',
    description: 'Mặt trái xoan thanh tú chủ về người thông minh, nhạy bén trong giao tiếp, được quý nhân yêu thương che chở, cuộc đời hanh thông.',
    analysisDetail: `[PHAN_LOAI] Tướng Mặt Trái Xoan [/PHAN_LOAI]
[DAC_DIEM]
Đường nét khuôn mặt mềm mại, cằm thon tròn, trán cao vừa phải, khí sắc quang minh nhuận hồng.
[/DAC_DIEM]
[LUAN_BAN]
- Rất giỏi ngoại giao và nghệ thuật, được mọi người xung quanh nâng đỡ.
- Đời sống tinh thần phong phú, gia đạo êm ấm viên mãn.
[/LUAN_BAN]`,
    imageUrl: '/assets/tuong_mat_trai_xoan.jpg'
  },
  {
    id: 'face_giap',
    name: 'Tướng Mặt Chữ Giáp',
    bookTitle: 'Dạng mặt chữ Giáp (甲), cách gọi dạng mặt theo chữ Hán trong tướng thuật Trung Hoa',
    badge: 'Tài Hoa Xuất Chúng ⭐⭐⭐',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
    meaning: 'Trán cao rộng, cằm thon thanh tú, trí tuệ siêu quần, tiền vận thăng tiến vinh hiển',
    description: 'Mặt chữ Giáp (甲) có thượng đình phát triển vượt trội, chủ về người học rộng tài cao, sáng tạo xuất chúng, sớm thành công trong học thuật và nghệ thuật.',
    analysisDetail: `[PHAN_LOAI] Tướng Mặt Chữ Giáp [/PHAN_LOAI]
[DAC_DIEM]
Trán cao rộng và nở nang biểu trưng cho tư duy uyên bác; khuôn mặt thon gọn dần về phía cằm thanh tú.
[/DAC_DIEM]
[LUAN_BAN]
- Khả năng tiếp thu và xử lý thông tin cực nhanh, có năng khiếu đặc biệt về chiến lược và sáng tạo.
- Tiền vận đỗ đạt hoặc tạo dựng danh tiếng sớm, cuộc sống phong lưu nho nhã.
[/LUAN_BAN]`,
    imageUrl: '/assets/tuong_mat_chu_giap.jpg'
  },
  {
    id: 'face_do',
    name: 'Tướng Mặt Chữ Do',
    bookTitle: 'Dạng mặt chữ Do (由), cách gọi dạng mặt theo chữ Hán trong tướng thuật Trung Hoa',
    badge: 'Hậu Vận Đại Phát ⭐⭐⭐',
    badgeColor: 'bg-amber-600/20 text-amber-200 border-amber-500/40',
    meaning: 'Trán hẹp cằm nở, cần cù chịu khó, trung và hậu vận tích lũy điền sản rất lớn',
    description: 'Mặt chữ Do (由) có hạ đình nở nang vững chắc, chủ về người tự lực cánh sinh, bền bỉ kiên trì, càng lớn tuổi càng giàu sang phú quý.',
    analysisDetail: `[PHAN_LOAI] Tướng Mặt Chữ Do [/PHAN_LOAI]
[DAC_DIEM]
Thượng đình (trán) hơi hẹp, nhưng từ gò má xuống xương hàm và cằm nở nang vững chãi, cằm dày thịt.
[/DAC_DIEM]
[LUAN_BAN]
- Thời trẻ bươn chải kiên cường, tôi rèn bản lĩnh, không bao giờ bỏ cuộc trước nghịch cảnh.
- Bước vào trung và hậu vận đại cát đại phát, tài sản đất đai tích tụ dồi dào, con cháu hiếu thuận.
[/LUAN_BAN]`,
    imageUrl: '/assets/tuong_mat_chu_do.jpg'
  },
  {
    id: 'face_dong',
    name: 'Tướng Mặt Chữ Đồng',
    bookTitle: 'Dạng mặt chữ Đồng (同), cách gọi dạng mặt theo chữ Hán trong tướng thuật Trung Hoa',
    badge: 'Vương Giả Lãnh Tụ ⭐⭐⭐',
    badgeColor: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/40',
    meaning: 'Mặt vuông tròn hài hòa, ngũ nhạc triều quy, cốt cách đại tướng, danh lừng bốn bể',
    description: 'Mặt chữ Đồng (同) là tướng mạo hoàn mỹ của bậc lãnh đạo, khí phách phi phàm, tài đức vẹn toàn, quyền uy hiển hách được muôn người kính trọng.',
    analysisDetail: `[PHAN_LOAI] Tướng Mặt Chữ Đồng [/PHAN_LOAI]
[DAC_DIEM]
Khuôn mặt hình chữ nhật vuông vức nhưng góc cạnh tròn trịa đầy đặn, mày rậm mắt sáng, ngũ quan tương xứng quy về sống mũi.
[/DAC_DIEM]
[LUAN_BAN]
- Tố chất thủ lĩnh bẩm sinh, tầm nhìn sâu rộng, quyết đoán và có sức hiệu triệu lớn.
- Thường nắm giữ vị trí chủ chốt hoặc đứng đầu các tổ chức lớn, để lại sự nghiệp rạng danh.
[/LUAN_BAN]`,
    imageUrl: '/assets/tuong_mat_chu_dong.jpg'
  },
  {
    id: 'face_muc',
    name: 'Tướng Mặt Chữ Mục',
    bookTitle: 'Dạng mặt chữ Mục (目), cách gọi dạng mặt theo chữ Hán trong tướng thuật Trung Hoa',
    badge: 'Thâm Trầm Trường Thọ ⭐⭐⭐',
    badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
    meaning: 'Khuôn mặt thon dài thanh nhã, thâm trầm kín đáo, thích tư duy triết lý, phúc thọ an khang',
    description: 'Mặt chữ Mục (目 • Hình Mộc) chủ về người có chiều sâu nội tâm, phong thái nho nhã, sống thanh tao thoát tục, trường thọ diên niên.',
    analysisDetail: `[PHAN_LOAI] Tướng Mặt Chữ Mục [/PHAN_LOAI]
[DAC_DIEM]
Khuôn mặt thon dài, sống mũi cao thẳng, khoảng cách các bộ vị thanh nhã, ánh mắt tĩnh lặng thâm thúy.
[/DAC_DIEM]
[LUAN_BAN]
- Thích sự tĩnh lặng, nghiên cứu sâu sắc về đạo lý, chuyên môn hoặc học thuật đỉnh cao.
- Tâm tính an nhiên, không chuộng phù hoa náo nhiệt, hưởng tuổi thọ cao và hậu vận an nhàn.
[/LUAN_BAN]`,
    imageUrl: '/assets/tuong_mat_chu_muc.jpg'
  },
  {
    id: 'face_tam_dinh',
    name: 'Tướng Mặt Tam Đình Bình Quân',
    bookTitle: 'Tam Đình (ba phần mặt), được chép trong sách tướng "Thần Tướng Toàn Biên" (神相全編)',
    badge: 'Công Thành Danh Toại ⭐⭐⭐',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    meaning: 'Thượng đình, Trung đình, Hạ đình đều tăm tắp, cả đời phú quý thọ khang',
    description: 'Khoảng cách từ chân tóc đến chân mày, từ chân mày đến đầu mũi, và từ đầu mũi đến cằm dài gần bằng nhau. Tướng người hoàn hảo cả tiền - trung - hậu vận.',
    analysisDetail: `[PHAN_LOAI] Tướng Mặt Tam Đình Bình Quân [/PHAN_LOAI]
[DAC_DIEM]
Thượng Đình (Trí tuệ), Trung Đình (Công danh sự nghiệp) và Hạ Đình (Hậu vận con cháu) cân xứng tuyệt mỹ.
[/DAC_DIEM]
[LUAN_BAN]
- Cả ba giai đoạn tiền vận, trung vận và hậu vận đều phát triển thuận lợi, không có thăng trầm đứt gãy lớn.
- Số đại cát đại lợi, tuổi thọ cao và phúc đức truyền đời.
[/LUAN_BAN]`,
    imageUrl: '/assets/tuong_mat_tam_dinh.jpg'
  }
];

// Sinh SVG hình dáng toàn thân chuẩn đồ họa cổ thư hình tướng học
function generateBodySvg(type: 'long_hanh' | 'kim_hinh' | 'moc_hinh' | 'thuy_hinh' | 'hoa_hinh' | 'tho_hinh' | 'hac_hinh' | 'quy_boi'): string {
  const commonDefs = `
    <defs>
      <linearGradient id="bodyBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0a0715" />
        <stop offset="50%" stop-color="#150d24" />
        <stop offset="100%" stop-color="#070410" />
      </linearGradient>
      <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#3b2059" stop-opacity="0.9" />
        <stop offset="100%" stop-color="#1e1133" stop-opacity="0.95" />
      </linearGradient>
      <linearGradient id="goldChakra" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="50%" stop-color="#f59e0b" />
        <stop offset="100%" stop-color="#b45309" />
      </linearGradient>
      <linearGradient id="cyanChakra" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#67e8f9" />
        <stop offset="100%" stop-color="#0891b2" />
      </linearGradient>
      <linearGradient id="fireChakra" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fde047" />
        <stop offset="50%" stop-color="#f97316" />
        <stop offset="100%" stop-color="#dc2626" />
      </linearGradient>
      <filter id="bodyGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  `;

  let specificSvg = '';

  if (type === 'long_hanh') {
    specificSvg = `
      <circle cx="250" cy="90" r="32" fill="url(#bodyGrad)" stroke="#f59e0b" stroke-width="2.5" filter="url(#bodyGlow)" />
      <path d="M 235 120 L 230 140 L 175 165 C 160 172, 155 185, 160 250 L 165 330 C 168 340, 185 340, 188 330 L 195 240 L 205 250 L 205 350 L 200 460 C 198 475, 222 475, 225 460 L 235 365 L 245 365 L 255 365 L 265 365 L 275 460 C 278 475, 302 475, 300 460 L 295 350 L 295 250 L 305 240 L 312 330 C 315 340, 332 340, 335 330 L 340 250 C 345 185, 340 172, 325 165 L 270 140 L 265 120 Z" 
            fill="url(#bodyGrad)" stroke="#f59e0b" stroke-width="2" filter="url(#bodyGlow)" />
      <line x1="250" y1="125" x2="250" y2="365" stroke="#fef08a" stroke-width="3" stroke-dasharray="3 3" filter="url(#bodyGlow)" />
      <circle cx="250" cy="250" r="180" fill="none" stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="6 8" opacity="0.4" />
      <circle cx="250" cy="90" r="48" fill="none" stroke="#a855f7" stroke-width="1" stroke-dasharray="2 4" opacity="0.6" />
      <circle cx="250" cy="180" r="7" fill="url(#goldChakra)" filter="url(#bodyGlow)" />
      <circle cx="250" cy="275" r="9" fill="url(#goldChakra)" filter="url(#bodyGlow)" />
      <text x="250" y="278" fill="#090510" font-size="9" font-weight="bold" text-anchor="middle">Đan</text>
      <text x="250" y="40" fill="#fef08a" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="1">LONG HÀNH HỔ BỘ • THÂN HÌNH CÂN ĐỐI</text>
      <text x="250" y="475" fill="#a78bfa" font-size="10" text-anchor="middle">Vai rộng ngực nở • Dáng đứng tựa thái sơn</text>
    `;
  } else if (type === 'kim_hinh') {
    specificSvg = `
      <rect x="220" y="60" width="60" height="65" rx="12" fill="url(#bodyGrad)" stroke="#38bdf8" stroke-width="2.5" filter="url(#bodyGlow)" />
      <path d="M 235 125 L 225 145 L 160 165 C 145 172, 145 190, 150 255 L 155 330 C 158 340, 178 340, 180 330 L 190 240 L 200 250 L 200 350 L 195 460 C 193 475, 222 475, 225 460 L 235 365 L 265 365 L 275 460 C 278 475, 307 475, 305 460 L 300 350 L 300 250 L 310 240 L 320 330 C 322 340, 342 340, 345 330 L 350 255 C 355 190, 355 172, 340 165 L 275 145 L 265 125 Z" 
            fill="url(#bodyGrad)" stroke="#38bdf8" stroke-width="2" filter="url(#bodyGlow)" />
      <line x1="250" y1="130" x2="250" y2="365" stroke="#38bdf8" stroke-width="3" filter="url(#bodyGlow)" />
      <circle cx="250" cy="250" r="170" fill="none" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="4 6" opacity="0.35" />
      <text x="250" y="40" fill="#38bdf8" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="1">KIM HÌNH CƯƠNG TRỰC • UY NGHI LÃNH ĐẠO</text>
      <text x="250" y="475" fill="#93c5fd" font-size="10" text-anchor="middle">Cốt cách kiên định • Bản lĩnh xoay chuyển càn khôn</text>
    `;
  } else if (type === 'moc_hinh') {
    specificSvg = `
      <ellipse cx="250" cy="85" rx="26" ry="34" fill="url(#bodyGrad)" stroke="#34d399" stroke-width="2.5" filter="url(#bodyGlow)" />
      <path d="M 238 120 L 232 140 L 190 165 C 180 172, 175 185, 178 250 L 180 340 C 182 348, 198 348, 200 340 L 205 240 L 215 250 L 215 355 L 210 470 C 208 480, 228 480, 230 470 L 240 370 L 260 370 L 270 470 C 272 480, 292 480, 290 470 L 285 355 L 285 250 L 295 240 L 300 340 C 302 348, 318 348, 320 340 L 322 250 C 325 185, 320 172, 310 165 L 268 140 L 262 120 Z" 
            fill="url(#bodyGrad)" stroke="#34d399" stroke-width="2" filter="url(#bodyGlow)" />
      <line x1="250" y1="120" x2="250" y2="370" stroke="#34d399" stroke-width="2" stroke-dasharray="4 4" filter="url(#bodyGlow)" />
      <text x="250" y="40" fill="#34d399" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="1">MỘC HÌNH THANH TÚ • NHO NHÃ VĂN NHÂN</text>
      <text x="250" y="475" fill="#a7f3d0" font-size="10" text-anchor="middle">Thanh cao đài các • Trí tuệ uyên bác danh vang</text>
    `;
  } else if (type === 'thuy_hinh') {
    specificSvg = `
      <circle cx="250" cy="85" r="34" fill="url(#bodyGrad)" stroke="#06b6d4" stroke-width="2.5" filter="url(#bodyGlow)" />
      <path d="M 235 120 C 215 135, 165 160, 165 240 C 165 310, 185 330, 190 325 L 200 245 C 205 270, 205 340, 195 455 C 193 470, 225 470, 228 455 L 238 360 C 245 365, 255 365, 262 360 L 272 455 C 275 470, 307 470, 305 455 C 295 340, 295 270, 300 245 L 310 325 C 315 330, 335 310, 335 240 C 335 160, 285 135, 265 120 Z" 
            fill="url(#bodyGrad)" stroke="#06b6d4" stroke-width="2" filter="url(#bodyGlow)" />
      <circle cx="250" cy="245" r="42" fill="none" stroke="#22d3ee" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.6" />
      <circle cx="250" cy="245" r="10" fill="url(#cyanChakra)" filter="url(#bodyGlow)" />
      <text x="250" y="40" fill="#22d3ee" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="1">THỦY HÌNH ĐÔN HẬU • TỤ KHÍ PHÚC LỘC</text>
      <text x="250" y="475" fill="#67e8f9" font-size="10" text-anchor="middle">Thân hình tròn trịa • Tụ tài tụ lộc đại phú an khang</text>
    `;
  } else if (type === 'hoa_hinh') {
    specificSvg = `
      <polygon points="250,55 285,115 215,115" fill="url(#bodyGrad)" stroke="#f97316" stroke-width="2.5" filter="url(#bodyGlow)" />
      <path d="M 235 120 L 225 140 L 155 160 C 145 168, 150 185, 160 245 L 170 330 C 172 340, 188 338, 190 328 L 202 235 L 215 245 L 220 345 L 215 460 C 213 475, 235 475, 238 460 L 246 360 L 254 360 L 262 460 C 265 475, 287 475, 285 460 L 280 345 L 285 245 L 298 235 L 310 328 C 312 338, 328 340, 330 330 L 340 245 C 350 185, 355 168, 345 160 L 275 140 L 265 120 Z" 
            fill="url(#bodyGrad)" stroke="#f97316" stroke-width="2" filter="url(#bodyGlow)" />
      <circle cx="250" cy="190" r="8" fill="url(#fireChakra)" filter="url(#bodyGlow)" />
      <line x1="250" y1="125" x2="250" y2="350" stroke="#f97316" stroke-width="2.5" stroke-dasharray="5 3" filter="url(#bodyGlow)" />
      <text x="250" y="40" fill="#fb923c" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="1">HỎA HÌNH DUỆ TRÍ • DŨNG KHÍ TIÊN PHONG</text>
      <text x="250" y="475" fill="#fdba74" font-size="10" text-anchor="middle">Khí phách quyết liệt • Đi đầu đột phá tạo đại nghiệp</text>
    `;
  } else if (type === 'tho_hinh') {
    specificSvg = `
      <rect x="215" y="60" width="70" height="65" rx="8" fill="url(#bodyGrad)" stroke="#ca8a04" stroke-width="2.5" filter="url(#bodyGlow)" />
      <path d="M 230 128 L 215 145 L 145 165 C 135 172, 138 195, 142 260 L 148 335 C 150 345, 175 345, 178 335 L 188 245 L 195 255 L 195 355 L 188 460 C 185 475, 220 475, 222 460 L 235 365 L 265 365 L 278 460 C 280 475, 315 475, 312 460 L 305 355 L 305 255 L 312 245 L 322 335 C 325 345, 350 345, 352 335 L 358 260 C 362 195, 365 172, 355 165 L 285 145 L 270 128 Z" 
            fill="url(#bodyGrad)" stroke="#ca8a04" stroke-width="2.2" filter="url(#bodyGlow)" />
      <rect x="200" y="220" width="100" height="70" rx="10" fill="none" stroke="#facc15" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.5" />
      <circle cx="250" cy="255" r="9" fill="url(#goldChakra)" filter="url(#bodyGlow)" />
      <text x="250" y="40" fill="#facc15" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="1">THỔ HÌNH TRẦM ỔN • ĐIỀN SẢN VẠN LƯỢNG</text>
      <text x="250" y="475" fill="#fde047" font-size="10" text-anchor="middle">Lưng dày vai gấu • Tích lũy cơ nghiệp trường tồn muôn đời</text>
    `;
  } else if (type === 'hac_hinh') {
    specificSvg = `
      <ellipse cx="250" cy="80" rx="22" ry="30" fill="url(#bodyGrad)" stroke="#2dd4bf" stroke-width="2.2" filter="url(#bodyGlow)" />
      <line x1="250" y1="110" x2="250" y2="140" stroke="#2dd4bf" stroke-width="3" filter="url(#bodyGlow)" />
      <path d="M 240 135 L 235 150 L 195 175 C 188 182, 185 195, 188 250 L 190 345 C 192 355, 204 355, 206 345 L 210 245 L 220 255 L 220 360 L 215 475 C 213 485, 230 485, 232 475 L 242 375 L 258 375 L 268 475 C 270 485, 287 485, 285 475 L 280 360 L 280 255 L 290 245 L 294 345 C 296 355, 308 355, 310 345 L 312 250 C 315 195, 312 182, 305 175 L 265 150 L 260 135 Z" 
            fill="url(#bodyGrad)" stroke="#2dd4bf" stroke-width="1.8" filter="url(#bodyGlow)" />
      <path d="M 170 200 C 150 220, 140 260, 145 300" stroke="#5eead4" stroke-width="1.2" stroke-dasharray="3 5" fill="none" opacity="0.6" />
      <path d="M 330 200 C 350 220, 360 260, 355 300" stroke="#5eead4" stroke-width="1.2" stroke-dasharray="3 5" fill="none" opacity="0.6" />
      <text x="250" y="40" fill="#5eead4" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="1">HẠC HÌNH TIÊN CỐT • DIÊN THỌ AN NHIÊN</text>
      <text x="250" y="475" fill="#99f6e4" font-size="10" text-anchor="middle">Cổ cao thanh thoát • Tâm hồn tự tại thoát tục trường thọ</text>
    `;
  } else {
    // quy_boi: Tướng Lưng Rùa (Quy Bối)
    specificSvg = `
      <circle cx="250" cy="95" r="30" fill="url(#bodyGrad)" stroke="#818cf8" stroke-width="2.5" filter="url(#bodyGlow)" />
      <path d="M 235 125 L 225 145 L 165 170 C 150 180, 150 200, 155 255 L 162 335 C 165 345, 185 345, 188 335 L 195 245 L 205 255 L 205 350 L 198 460 C 196 475, 225 475, 228 460 L 238 365 L 262 365 L 272 460 C 275 475, 304 475, 302 460 L 295 350 L 295 255 L 305 245 L 312 335 C 315 345, 335 345, 338 335 L 345 255 C 350 200, 350 180, 335 170 L 275 145 L 265 125 Z" 
            fill="url(#bodyGrad)" stroke="#818cf8" stroke-width="2" filter="url(#bodyGlow)" />
      <ellipse cx="250" cy="235" rx="50" ry="60" fill="none" stroke="#a5b4fc" stroke-width="1.8" stroke-dasharray="6 4" opacity="0.6" filter="url(#bodyGlow)" />
      <polygon points="250,195 275,210 275,240 250,255 225,240 225,210" fill="none" stroke="#c7d2fe" stroke-width="1" opacity="0.7" />
      <circle cx="250" cy="275" r="8" fill="url(#goldChakra)" filter="url(#bodyGlow)" />
      <text x="250" y="40" fill="#a5b4fc" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="1">QUY BỐI PHÚC HẬU • TRƯỜNG TỒN PHÚC ĐỨC</text>
      <text x="250" y="475" fill="#c7d2fe" font-size="10" text-anchor="middle">Lưng rùa dày thịt • Vượt qua mọi giông bão bình an trường thọ</text>
    `;
  }

  const svgContent = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="100%" height="100%">
      ${commonDefs}
      <rect width="500" height="500" fill="url(#bodyBg)" />
      <circle cx="250" cy="250" r="235" fill="none" stroke="#eab308" stroke-width="1.2" opacity="0.3" />
      <circle cx="250" cy="250" r="220" fill="none" stroke="#a855f7" stroke-width="0.8" stroke-dasharray="3 5" opacity="0.35" />
      ${specificSvg}
    </svg>
  `;

  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgContent.trim());
}

// Danh sách các loại hình tướng toàn thân chuẩn sách cổ (Ngũ Hành Thể Tướng & Dị Tướng Cổ Thư)
export const BODY_PATTERNS: BodyPattern[] = [
  {
    id: 'body_long_hanh',
    name: 'Tướng Quý Phái (Long Hành Hổ Bộ)',
    bookTitle: 'Hình Tướng Toàn Thư • Cốt Cách Đế Vương',
    badge: 'Đại Phú Đại Quý ⭐⭐⭐',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    meaning: 'Dáng đi uyển chuyển như rồng, ngồi vững như núi, vai rộng ngực nở',
    keyPosture: 'Trục cột sống thẳng tắp, hai vai nở cân đối, bước đi vững chãi đĩnh đạc.',
    description: 'Tướng "Long Hành Hổ Bộ" (Đi như rồng lượn, bước như hổ đi) là một trong những quý tướng hàng đầu trong sách tướng cổ. Người mang tướng này có uy phong tự nhiên, sự nghiệp vang dội, nắm giữ quyền quý.',
    analysisDetail: `[HÌNH TƯỚNG HỌC LUẬN GIẢI LONG HÀNH HỔ BỘ]
1. ĐẶC ĐIỂM HÌNH TƯỚNG & CỐT CÁCH:
- Tỷ lệ cơ thể cân đối đỉnh cao, lưng thẳng như tùng bách, ngực nở nang, bước chân vững như bàn thạch.
- Thần thái toát ra sự trầm tĩnh, tự tin và uy nghi khiến người đối diện kính nể.

2. CÔNG DANH & TÀI LỘC:
- Tố chất lãnh đạo bẩm sinh, làm việc quyết đoán, trung vận và hậu vận lập nên đại nghiệp.
- Tài lộc dồi dào, giàu sang bền vững, lưu truyền phúc đức cho nhiều đời sau.`,
    svgImage: generateBodySvg('long_hanh')
  },
  {
    id: 'body_kim_hinh',
    name: 'Tướng Uy Dũng (Kim Hình Cương Trực)',
    bookTitle: 'Ma Y Thần Tướng • Thân Cốt Kim Hình',
    badge: 'Ý Chí Sắt Đá ⭐⭐⭐',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    meaning: 'Khung xương vuông vắn vững chắc, tính tình quả quyết, thích hợp cầm quân làm chủ',
    keyPosture: 'Dáng đứng sừng sững, cơ thể săn chắc, khớp xương rắn rỏi, phong thái quyết liệt.',
    description: 'Người thuộc Kim hình toàn thân có khung xương vững chắc, tính tình khảng khái, cương trực, trọng chữ tín. Trong gian khó luôn là người tiên phong dẫn dắt đoàn thể.',
    analysisDetail: `[HÌNH TƯỚNG HỌC LUẬN GIẢI KIM HÌNH CƯƠNG TRỰC]
1. ĐẶC ĐIỂM HÌNH TƯỚNG:
- Khung xương vuông vức, các khớp xương chắc khỏe, dáng đứng hiên ngang, giọng nói sang sảng.

2. VẬN SỐ & SỰ NGHIỆP:
- Thích hợp các ngành nghề kinh doanh độc lập, tài chính, quân sự, kỹ thuật cao hoặc quản lý cấp cao.
- Tuổi trẻ dốc sức bươn chải, sau 35 tuổi định hình sự nghiệp vững như thép đã tôi luyện.`,
    svgImage: generateBodySvg('kim_hinh')
  },
  {
    id: 'body_moc_hinh',
    name: 'Tướng Thanh Nhã (Mộc Hình Thanh Tú)',
    bookTitle: 'Liễu Trang Tướng Pháp • Tiên Phong Đạo Cốt',
    badge: 'Trí Tuệ Uyên Bác ⭐⭐⭐',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    meaning: 'Thân hình thanh mảnh cao ráo, ngón tay búp măng, phong thái nho nhã học sĩ',
    keyPosture: 'Dáng người cao ráo, bước đi nhẹ nhàng thanh thoát, cổ cao thanh tú.',
    description: 'Tướng Mộc hình mang khí chất của cây xanh vươn cao đón ánh mặt trời. Người có tướng này trí tuệ mẫn tiệp, am hiểu văn chương học thuật, cuộc sống an nhiên thanh tao.',
    analysisDetail: `[HÌNH TƯỚNG HỌC LUẬN GIẢI MỘC HÌNH THANH TÚ]
1. ĐẶC ĐIỂM HÌNH TƯỚNG:
- Thân hình cao ráo, tứ chi thon dài, cử chỉ khoan thai nhã nhặn, ánh mắt sáng suốt tinh anh.

2. CÔNG DANH & HỌC VẤN:
- Cực kỳ có duyên với các lĩnh vực sáng tạo, nghiên cứu, y tế, giáo dục hoặc nghệ thuật.
- Được nhiều bạn bè tri kỷ ngưỡng mộ, danh tiếng vang xa, hậu vận an nhàn thanh nhã.`,
    svgImage: generateBodySvg('moc_hinh')
  },
  {
    id: 'body_thuy_hinh',
    name: 'Tướng Viên Mãn (Thủy Hình Đôn Hậu)',
    bookTitle: 'Thần Tướng Toàn Thư • Thủy Tướng Tụ Phúc',
    badge: 'Tài Lộc Hanh Thông ⭐⭐⭐',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
    meaning: 'Thân hình tròn trịa đẫy đà, vai tròn mông nở, bước đi đĩnh đạc, tụ tài tụ lộc',
    keyPosture: 'Đường nét cơ thể mềm mại tròn đầy, da dẻ tươi mát, ngồi vững chãi uy nghiêm.',
    description: 'Tướng Thủy hình chủ về người phúc hậu, tính tình bao dung độ lượng, có tài vận và duyên kinh thương đặc biệt lớn, tích lũy của cải bền vững.',
    analysisDetail: `[HÌNH TƯỚNG HỌC LUẬN GIẢI THỦY HÌNH ĐÔN HẬU]
1. ĐẶC ĐIỂM HÌNH TƯỚNG:
- Khung người đẫy đà tròn trịa, các khớp xương giấu kín dưới làn da thịt hồng hào mỡ màng, sắc thái thư thái an nhàn.

2. VẬN HẠN & TÀI PHÚ:
- Có tài lộc trời ban, khéo thu phục lòng người, rất phát đạt trong buôn bán tài chính.
- Trung niên và hậu vận đại phú quý, gia đình thịnh vượng con đàn cháu đống.`,
    svgImage: generateBodySvg('thuy_hinh')
  },
  {
    id: 'body_hoa_hinh',
    name: 'Tướng Duệ Trí (Hỏa Hình Tinh Anh)',
    bookTitle: 'Ma Y Thần Tướng • Hỏa Hình Phấn Phát',
    badge: 'Dũng Khí Tiên Phong ⭐⭐⭐',
    badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-400/40',
    meaning: 'Dáng chữ V ngược, vai rộng eo thon, bước chân nhanh nhẹn quyết liệt, khí phách tiên phong',
    keyPosture: 'Dáng đứng dũng mãnh, các đường nét gân guốc thể thao, bước đi dứt khoát như lửa cuộn.',
    description: 'Tướng Hỏa hình có năng lượng hành động phi thường, dám nghĩ dám làm, tư duy đột phá, luôn là ngọn đuốc tiên phong mở đường lập nghiệp.',
    analysisDetail: `[HÌNH TƯỚNG HỌC LUẬN GIẢI HỎA HÌNH TINH ANH]
1. ĐẶC ĐIỂM HÌNH TƯỚNG:
- Phần thân trên nở nang, eo thắt gọn, cơ bắp săn chắc gân guốc, ánh mắt rực sáng linh hoạt.

2. SỰ NGHIỆP & Ý CHÍ:
- Tinh thần khai phá mãnh liệt, không ngại thử thách mạo hiểm, thăng tiến thần tốc khi nắm bắt thời cơ.
- Rất hợp lĩnh vực công nghệ, khởi nghiệp, thể thao, quân sự và truyền thông.`,
    svgImage: generateBodySvg('hoa_hinh')
  },
  {
    id: 'body_tho_hinh',
    name: 'Tướng Trung Kiên (Thổ Hình Vững Chắc)',
    bookTitle: 'Thái Ất Thần Tướng • Thổ Đức Hậu Trọng',
    badge: 'Điền Sản Dồi Dào ⭐⭐⭐',
    badgeColor: 'bg-amber-600/20 text-amber-200 border-amber-500/40',
    meaning: 'Thân hình vạm vỡ đầm chắc, vai gấu lưng dày, trầm ổn như đại địa, giữ chữ tín ngàn vàng',
    keyPosture: 'Dáng đứng sừng sững như khối đá hoa cương, bước đi chậm rãi chắc nịch.',
    description: 'Tướng Thổ hình mang khí chất của đất mẹ bao dung và kiên định. Người có tướng này ăn chắc mặc bền, chữ tín làm đầu, hậu vận đất đai điền sản dồi dào vô tận.',
    analysisDetail: `[HÌNH TƯỚNG HỌC LUẬN GIẢI THỔ HÌNH VỮNG CHẮC]
1. ĐẶC ĐIỂM HÌNH TƯỚNG:
- Lưng dày vai nở, bước chân chắc nịch không rung lắc, phong thái điềm tĩnh vững như kiềng ba chân.

2. CƠ NGHIỆP TRƯỜNG TỒN:
- Từng bước gầy dựng cơ đồ bằng thực lực kiên trì, không ham lợi trước mắt, tích lũy tài sản khổng lồ.
- Hậu vận đất đai nhà cửa bao la, danh tiếng trường tồn, là điểm tựa vững chãi của dòng tộc.`,
    svgImage: generateBodySvg('tho_hinh')
  },
  {
    id: 'body_hac_hinh',
    name: 'Tướng Trường Thọ (Hạc Hình Siêu Thoát)',
    bookTitle: 'Quản Lạc Nhân Tướng • Hạc Cốt Tiên Phong',
    badge: 'Trường Thọ An Nhiên ⭐⭐⭐',
    badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-400/40',
    meaning: 'Cổ cao thanh thoát, người thanh mảnh không mỡ thừa, cốt cách tiêu sái, trường thọ vô ưu',
    keyPosture: 'Dáng đứng thẳng tắp khoan thai, bước đi nhẹ lướt như hạc nội mây ngàn.',
    description: 'Tướng Hạc hình là một trong các dị tướng siêu phàm trong sách cổ. Người mang tướng này tính tình thanh khiết, sống thiện lương, tinh thần tự tại minh triết và hưởng đại thọ.',
    analysisDetail: `[HÌNH TƯỚNG HỌC LUẬN GIẢI HẠC HÌNH SIÊU THOÁT]
1. ĐẶC ĐIỂM HÌNH TƯỚNG:
- Thân hình thanh mảnh cao ráo, xương cổ và sống lưng thẳng tắp, không có mỡ thừa, cử chỉ ung dung tự tại.

2. PHÚC ĐỨC & DIÊN THỌ:
- Ít khi vướng bận danh lợi phàm trần, tâm an vạn sự an, duyên phận gắn bó với tri thức tâm linh và nghiên cứu.
- Sức đề kháng dẻo dai phi thường, tuổi thọ cao vượt trội, con cháu hiếu thảo hòa thuận.`,
    svgImage: generateBodySvg('hac_hinh')
  },
  {
    id: 'body_quy_boi',
    name: 'Tướng Phúc Đức (Quy Bối Hậu Trọng)',
    bookTitle: 'Thần Tướng Cổ Thư • Quy Bối Phúc Đức',
    badge: 'Phúc Đức Lưu Truyền ⭐⭐⭐',
    badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
    meaning: 'Lưng tròn đầy đặn như mai rùa (Quy bối), khí tức sâu dài, vững chãi vượt qua mọi giông bão',
    keyPosture: 'Lưng dày thịt u tròn tự nhiên, ngồi vững như núi, hơi thở đan điền sâu lắng.',
    description: 'Tướng "Quy Bối" (Lưng rùa dày thịt) là dấu hiệu của bậc đại phước đại thọ. Người mang tướng này có khả năng chống chịu nghịch cảnh vô song, biến hung thành cát, hưởng phúc trọn đời.',
    analysisDetail: `[HÌNH TƯỚNG HỌC LUẬN GIẢI QUY BỐI PHÚC HẬU]
1. ĐẶC ĐIỂM HÌNH TƯỚNG:
- Vùng lưng sau gáy tròn đầy dày thịt như mai rùa, không phải gù lưng do bệnh lý mà là cốt nhục thiên phú vững chãi.

2. ĐẠI PHÚC & HẬU VẬN:
- Càng gặp sóng gió cuộc đời lại càng vững vàng tiến lên, quý nhân che chở trong gang tấc.
- Tài lộc tích tụ càng về già càng sung túc, phúc trạch truyền đời ấm êm viên mãn.`,
    svgImage: generateBodySvg('quy_boi')
  }
];

// CẨM NANG KHẢO CỨU THỦ TƯỚNG HỌC (HISTORICAL & SCIENTIFIC DATABASE)
export interface ReadingDocSource {
  label: string;
  url: string;
}

export interface ReadingDoc {
  title: string;
  summary: string;
  sections: { title: string; content: string }[];
  sources: ReadingDocSource[];
  note: string;
}

const COMMON_NOTE = 'Xem tướng, xem chỉ tay là nét văn hóa lâu đời, kết quả chỉ để tham khảo và chiêm nghiệm. Khoa học hiện nay chưa chứng minh được chỉ tay hay khuôn mặt cho biết trước vận mệnh. Mọi chuyện sức khỏe, bạn hãy hỏi bác sĩ.';

// Phần "Tìm hiểu thêm" về chỉ tay (người dùng mở khi muốn đọc sâu)
export const PALMISTRY_HISTORICAL_DOC: ReadingDoc = {
  title: 'Xem chỉ tay: nguồn gốc và cách đọc',
  summary: 'Theo Bách khoa toàn thư Britannica, thuật xem chỉ tay có thể bắt nguồn từ Ấn Độ cổ, rồi lan sang Trung Hoa, Ba Tư, Ai Cập và Hy Lạp. Ở châu Âu, thuật này nở rộ lại vào thế kỷ 19 với C. S. d\'Arpentigny và Cheiro.',
  sections: [
    {
      title: '1. Bốn đường chính',
      content: `- Đường tình cảm (Tâm đạo): đường trên cùng, chạy ngang dưới chân các ngón tay.
- Đường trí tuệ (Trí đạo): đường ở giữa, chạy ngang lòng bàn tay.
- Đường đời (Sinh đạo): đường cong ôm quanh phần thịt dưới ngón cái.
- Đường sự nghiệp (Định mệnh): đường dọc từ cổ tay đi lên phía ngón giữa. Không phải ai cũng có đường này.`
    },
    {
      title: '2. Xem tay nào?',
      content: `- Lệ Á Đông "nam tả nữ hữu": nam xem tay trái, nữ xem tay phải.
- Cheiro khuyên xem cả hai tay: tay trái cho thấy nết bẩm sinh, tay phải cho thấy điều mình tự rèn luyện.`
    },
    {
      title: '3. Hình dáng bàn tay',
      content: `C. S. d'Arpentigny (Pháp, sách "La Chirognomie", 1839) chia bàn tay làm 7 loại: sơ khai, vuông, hình cái bay, triết lý, hình nón, nhọn và hỗn hợp. Cheiro thuật lại cách chia này trong "Palmistry for All". Mẫu "Bàn tay hình cái bay" trong app lấy từ đây.`
    },
    {
      title: '4. Bốn khí chất bàn tay',
      content: `Bốn mẫu Nóng nảy, Lãnh đạm, Tự ái, Ương ngạnh trong app theo cách chia của Josef Ranald, nhà xem chỉ tay người Mỹ, sách "How to Know People by Their Hands" (1938).`
    },
    {
      title: '5. Chỉ tay chữ Nhất dưới góc nhìn y học',
      content: `Theo MedlinePlus (Thư viện Y khoa Quốc gia Mỹ), nếp gấp ngang duy nhất trên lòng bàn tay gặp ở khoảng 1/30 người, nam nhiều gấp đôi nữ, và thường hoàn toàn bình thường.`
    },
    {
      title: '6. Các mẫu dân gian',
      content: `Chữ M, Thỏi vàng, Đuôi cá, Bàn tay nhỏ là kinh nghiệm truyền miệng ở Á Đông. Các mẫu này được ghi rõ là dân gian để phân biệt với nội dung có trong sách.`
    }
  ],
  sources: [
    { label: 'Encyclopaedia Britannica: Palmistry', url: 'https://www.britannica.com/topic/palmistry' },
    { label: 'Cheiro, Palmistry for All (Project Gutenberg)', url: 'https://www.gutenberg.org/ebooks/20480' },
    { label: 'Leo Markun, What You Should Know About Palmistry, 1927 (Project Gutenberg)', url: 'https://www.gutenberg.org/ebooks/79270' },
    { label: 'MedlinePlus: Single palmar crease', url: 'https://medlineplus.gov/ency/article/003290.htm' },
    { label: 'Wikipedia: Palmistry', url: 'https://en.wikipedia.org/wiki/Palmistry' }
  ],
  note: COMMON_NOTE
};

// Phần "Tìm hiểu thêm" về tướng mặt
export const FACE_READING_DOC: ReadingDoc = {
  title: 'Xem tướng mặt: Tam Đình và các dạng mặt',
  summary: 'Nhân tướng học Trung Hoa xem hình dáng và tỉ lệ khuôn mặt để luận tính cách. Một bộ sách tướng cổ hay được trích dẫn là "Thần Tướng Toàn Biên" (神相全編).',
  sections: [
    {
      title: '1. Tam Đình (ba phần mặt)',
      content: `- Thượng đình: từ chân tóc tới chân mày, ứng với tuổi trẻ.
- Trung đình: từ chân mày tới chóp mũi, ứng với tuổi trung niên.
- Hạ đình: từ chóp mũi tới cằm, ứng với tuổi già.
Ba phần dài gần bằng nhau được xem là cân đối.`
    },
    {
      title: '2. Các dạng mặt gọi theo chữ Hán',
      content: `Người xưa ví khuôn mặt với hình một chữ Hán, gọi là "thập tự diện" (mười dạng mặt): 田 Điền (vuông), 圓 Viên (tròn), 甲 Giáp (trán rộng cằm nhọn), 由 Do (trán hẹp hàm rộng), 同 Đồng (dài vuông), 目 Mục (dài hẹp)... App dùng 6 dạng hay gặp nhất, thêm mặt trái xoan (cách gọi dân gian Việt Nam) và mẫu Tam Đình cân đối.`
    },
    {
      title: '3. Chụp ảnh thế nào cho đúng',
      content: `Nhìn thẳng vào máy, bỏ kính, vén tóc để lộ trán, đứng chỗ ánh sáng đều (không ngược sáng), giữ nét mặt tự nhiên.`
    }
  ],
  sources: [
    { label: 'Wikipedia tiếng Trung: 面相學 (có trích Thần Tướng Toàn Biên về Tam Đình)', url: 'https://zh.wikipedia.org/wiki/面相學' },
    { label: 'Wikipedia: Mien Shiang (tướng mặt Trung Hoa)', url: 'https://en.wikipedia.org/wiki/Mien_Shiang' },
    { label: 'Wikipedia: Physiognomy (lịch sử và đánh giá khoa học)', url: 'https://en.wikipedia.org/wiki/Physiognomy' }
  ],
  note: COMMON_NOTE
};
