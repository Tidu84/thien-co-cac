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
  /** Hình tay trái (ngửa lòng bàn tay nhìn thẳng: ngón cái bên trái, ngón út bên phải) */
  svgImage: string;
  /** Hình tay phải (ngửa lòng bàn tay nhìn thẳng: ngón cái bên phải, ngón út bên trái) */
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

// ===== Tranh minh họa lòng bàn tay mực nho & màu nước trên giấy cổ (540x540 vuông) =====
// Quy chuẩn giải phẫu khi ngửa lòng bàn tay nhìn thẳng (các ngón hướng lên trên):
// - Lòng bàn tay TRÁI (side === 'left'): Ngón cái ở BÊN TRÁI, ngón út ở BÊN PHẢI (khớp 4 tranh gốc /assets/tay_nen_*.jpg).
// - Lòng bàn tay PHẢI (side === 'right'): Lật ngang bàn tay để ngón cái ở BÊN PHẢI, ngón út ở BÊN TRÁI; chữ chú thích giữ xuôi.
type PalmLine = 'heart' | 'head' | 'life' | 'fate';
type LineStyle = 'normal' | 'bold' | 'faint' | 'hidden';
type PalmBaseKey = 'chuan' | 'vuong' | 'cai_bay' | 'thon';

const PALM_BASE_URLS: Record<PalmBaseKey, string> = {
  chuan: '/assets/tay_nen_chuan.jpg',
  vuong: '/assets/tay_nen_vuong.jpg',
  cai_bay: '/assets/tay_nen_cai_bay.jpg',
  thon: '/assets/tay_nen_thon.jpg',
};

const palmBaseDataCache: Partial<Record<PalmBaseKey, string>> = {};
let palmPreloadPromise: Promise<boolean> | null = null;

const INK = '#3b2314';
const INK_SOFT = '#6b4f3a';
const PAPER = '#f2eadc';
const SKIN = '#f7dfc6';
const MARK = '#c2410c';

interface BaseLineCoords {
  heart: { d: string; anchor: [number, number] };
  head: { d: string; anchor: [number, number] };
  life: { d: string; anchor: [number, number] };
  fate: { d: string; anchor: [number, number] };
}

// Tọa độ khớp 1:1 theo nếp gấp giải phẫu thực tế trên từng bức tranh bàn tay trái (540x540)
const BASE_COORDS: Record<PalmBaseKey, BaseLineCoords> = {
  chuan: {
    heart: { d: 'M 374 322 C 334 302, 292 272, 250 236', anchor: [360, 314] },
    head: { d: 'M 210 266 C 248 286, 294 316, 332 346', anchor: [322, 339] },
    life: { d: 'M 204 270 C 248 296, 274 352, 266 420', anchor: [258, 366] },
    fate: { d: 'M 276 422 C 277 366, 279 300, 282 242', anchor: [276, 404] },
  },
  vuong: {
    heart: { d: 'M 396 318 C 350 298, 298 268, 254 236', anchor: [380, 310] },
    head: { d: 'M 198 266 C 250 286, 302 315, 344 342', anchor: [332, 335] },
    life: { d: 'M 192 272 C 246 300, 276 355, 272 422', anchor: [262, 368] },
    fate: { d: 'M 282 422 C 280 366, 276 300, 272 238', anchor: [281, 404] },
  },
  cai_bay: {
    heart: { d: 'M 372 326 C 330 306, 286 278, 248 246', anchor: [358, 318] },
    head: { d: 'M 212 280 C 254 300, 300 326, 336 352', anchor: [326, 345] },
    life: { d: 'M 206 286 C 248 312, 272 365, 268 424', anchor: [260, 372] },
    fate: { d: 'M 278 424 C 276 368, 272 304, 268 246', anchor: [277, 406] },
  },
  thon: {
    heart: { d: 'M 366 322 C 328 304, 290 278, 254 248', anchor: [354, 315] },
    head: { d: 'M 222 276 C 260 296, 302 320, 336 344', anchor: [326, 337] },
    life: { d: 'M 216 282 C 252 310, 272 362, 268 418', anchor: [260, 366] },
    fate: { d: 'M 278 418 C 276 364, 273 304, 270 248', anchor: [277, 400] },
  },
};

const LINE_STYLE_META: Record<PalmLine, { color: string; glow: string; label: string; short: string; labelPos: [number, number] }> = {
  // labelPos là tọa độ nhãn trên nền giấy trống của BÀN TAY TRÁI (ngón cái bên trái)
  heart: { color: '#b91c1c', glow: '#ef4444', label: 'Đường tình cảm', short: 'Tình cảm', labelPos: [420, 286] },
  head: { color: '#1d4ed8', glow: '#3b82f6', label: 'Đường trí tuệ', short: 'Trí tuệ', labelPos: [420, 356] },
  life: { color: '#15803d', glow: '#22c55e', label: 'Đường đời', short: 'Đường đời', labelPos: [122, 392] },
  fate: { color: '#7e22ce', glow: '#a855f7', label: 'Đường sự nghiệp', short: 'Sự nghiệp', labelPos: [142, 444] },
};

// Hình bóng bàn tay trái dự phòng trong vài mili-giây trước khi ảnh màu nước nạp xong (hoặc khi chạy Vitest trên Node)
const FALLBACK_LEFT_HAND = `M 196 472 C 194 440, 186 416, 158 380
  C 132 346, 104 294, 82 244 C 72 222, 92 208, 114 226 C 136 244, 154 276, 170 298
  C 184 280, 184 240, 178 168 C 174 118, 172 72, 192 68 C 212 66, 218 118, 226 196
  C 232 214, 240 214, 242 194 C 246 124, 250 40, 272 40 C 292 40, 294 124, 292 196
  C 294 214, 302 216, 306 198 C 312 136, 318 68, 338 70 C 358 72, 354 140, 346 212
  C 344 232, 352 238, 358 222 C 370 182, 384 134, 402 138 C 418 142, 404 198, 386 266
  C 376 312, 370 368, 352 414 C 340 442, 338 456, 338 472 Z`;

interface PalmDrawing {
  base: PalmBaseKey;
  lines: Partial<Record<PalmLine, LineStyle>>;
  maskCenterCreases?: boolean;
  extra?: string;
  caption: string;
  markLabel?: string;
}

const PALM_DRAWINGS: Record<string, PalmDrawing> = {
  m_shape: {
    base: 'chuan',
    lines: { heart: 'bold', head: 'bold', life: 'bold', fate: 'bold' },
    extra: `<path d="M 262 394 L 210 268 L 277 308 L 281 260 L 366 318" fill="none" stroke="${MARK}" stroke-width="3.6" stroke-dasharray="8 5" stroke-linecap="round" stroke-linejoin="round"/>`,
    caption: '4 đường chính nối thành hình chữ M',
    markLabel: 'Nét đứt: hình chữ M',
  },
  simian_line: {
    base: 'chuan',
    lines: { life: 'normal', fate: 'faint' },
    maskCenterCreases: true,
    extra: `<path d="M 196 276 C 254 288, 322 296, 380 296" fill="none" stroke="#ef4444" stroke-width="11" stroke-linecap="round" opacity="0.28"/>
      <path d="M 196 276 C 254 288, 322 296, 380 296" fill="none" stroke="${MARK}" stroke-width="4.2" stroke-linecap="round"/>`,
    caption: 'Tình cảm và trí tuệ nhập làm một đường ngang',
    markLabel: 'Cam: đường chữ Nhất',
  },
  gold_ingot: {
    base: 'chuan',
    lines: { heart: 'normal', head: 'normal', life: 'normal', fate: 'normal' },
    extra: `<polygon points="246,248 286,268 298,318 244,286" fill="#f59e0b" fill-opacity="0.28" stroke="${MARK}" stroke-width="3" stroke-linejoin="round"/>`,
    caption: 'Các đường chỉ khép thành ô hình thỏi vàng',
    markLabel: 'Cam: ô hình thang',
  },
  tam_tai: {
    base: 'chuan',
    lines: { heart: 'bold', head: 'bold', life: 'bold' },
    caption: 'Ba đường chính sâu, dài và liền mạch',
  },
  mystic_cross: {
    base: 'chuan',
    lines: { heart: 'normal', head: 'normal', life: 'normal', fate: 'normal' },
    extra: `<g stroke="${MARK}" stroke-width="4.2" stroke-linecap="round"><line x1="286" y1="274" x2="306" y2="296"/><line x1="306" y1="274" x2="286" y2="296"/></g>
      <circle cx="296" cy="285" r="20" fill="none" stroke="${MARK}" stroke-width="1.8" stroke-dasharray="4 3"/>`,
    caption: 'Dấu chữ thập giữa đường tình cảm và trí tuệ',
    markLabel: 'Cam: chữ thập huyền bí',
  },
  fish_tail: {
    base: 'chuan',
    lines: { heart: 'normal', head: 'normal', fate: 'faint' },
    extra: `<path d="M 204 270 C 248 296, 272 346, 266 394" fill="none" stroke="#22c55e" stroke-width="10" stroke-linecap="round" opacity="0.26"/>
      <path d="M 204 270 C 248 296, 272 346, 266 394" fill="none" stroke="#15803d" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M 266 394 C 254 410, 244 422, 236 432 M 266 394 C 278 410, 288 422, 296 432" fill="none" stroke="${MARK}" stroke-width="3.8" stroke-linecap="round"/>`,
    caption: 'Cuối đường đời tách đôi như đuôi cá',
    markLabel: 'Cam: nhánh đuôi cá',
  },
  hand_nong_nay: {
    base: 'thon',
    lines: { head: 'normal', life: 'normal' },
    extra: `<path d="M 366 322 C 328 304, 290 278, 254 248" fill="none" stroke="#b91c1c" stroke-width="3" stroke-dasharray="6 4" stroke-linecap="round"/>
      <g stroke="${INK_SOFT}" stroke-width="1.3" stroke-linecap="round" opacity="0.72">
        <line x1="246" y1="318" x2="268" y2="334"/><line x1="282" y1="336" x2="306" y2="348"/>
        <line x1="296" y1="294" x2="316" y2="314"/><line x1="268" y1="274" x2="290" y2="286"/>
        <line x1="240" y1="356" x2="262" y2="368"/><line x1="310" y1="358" x2="332" y2="370"/>
      </g>
      <circle cx="394" cy="160" r="20" fill="none" stroke="${MARK}" stroke-width="2.6" stroke-dasharray="5 4"/>`,
    caption: 'Nhiều nếp chỉ nhỏ li ti, ngón út ngắn',
    markLabel: 'Cam: ngón út ngắn',
  },
  hand_lanh_dam: {
    base: 'thon',
    lines: { heart: 'faint', head: 'faint', life: 'faint' },
    caption: 'Lòng bàn tay mềm đầy, rất ít đường chỉ phụ',
  },
  hand_hon_gian: {
    base: 'vuong',
    lines: { heart: 'normal', life: 'normal' },
    maskCenterCreases: true,
    extra: `<ellipse cx="290" cy="316" rx="40" ry="25" fill="#f59e0b" fill-opacity="0.16" stroke="${MARK}" stroke-width="2.2" stroke-dasharray="5 4"/>
      <line x1="196" y1="268" x2="368" y2="326" stroke="#3b82f6" stroke-width="10" stroke-linecap="round" opacity="0.25"/>
      <line x1="196" y1="268" x2="368" y2="326" stroke="#1d4ed8" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="96" cy="244" r="23" fill="none" stroke="${MARK}" stroke-width="2.6" stroke-dasharray="5 4"/>`,
    caption: 'Lòng tay trũng, trí tuệ thẳng, ngón cái dài',
    markLabel: 'Cam: lòng trũng & ngón cái',
  },
  hand_uong_nganh: {
    base: 'vuong',
    lines: { heart: 'bold', head: 'bold', life: 'bold' },
    extra: `<ellipse cx="222" cy="354" rx="34" ry="52" transform="rotate(-14 222 354)" fill="#f59e0b" fill-opacity="0.22" stroke="${MARK}" stroke-width="2.8" stroke-dasharray="6 4"/>`,
    caption: 'Bàn tay dày vuông, gò dưới ngón cái nổi chắc',
    markLabel: 'Cam: gò dưới ngón cái',
  },
  hand_spatula: {
    base: 'cai_bay',
    lines: { heart: 'normal', head: 'normal', life: 'normal' },
    extra: `<g fill="#f59e0b" fill-opacity="0.22" stroke="${MARK}" stroke-width="2.6">
        <ellipse cx="201" cy="90" rx="20" ry="12"/><ellipse cx="271" cy="64" rx="22" ry="13"/>
        <ellipse cx="338" cy="88" rx="20" ry="12"/><ellipse cx="397" cy="152" rx="18" ry="11" transform="rotate(18 397 152)"/>
      </g>`,
    caption: 'Đầu các ngón tay bè rộng như hình cái bay',
    markLabel: 'Cam: đầu ngón bè rộng',
  },
  hand_tieu_thu: {
    base: 'thon',
    lines: { heart: 'normal', head: 'normal', life: 'normal' },
    caption: 'Bàn tay nhỏ nhắn, các ngón thon mềm khéo léo',
  },
};

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function generatePalmSvg(id: string, side: 'left' | 'right'): string {
  const spec = PALM_DRAWINGS[id];
  const coords = BASE_COORDS[spec.base];
  const baseDataUri = palmBaseDataCache[spec.base];

  // Dịch nhẹ bàn tay xuống +12px trên nền giấy phủ kín 540x540 để không lộ viền ghép ảnh mà vẫn chừa thoáng tiêu đề trên & chú thích dưới
  const handTransform = 'translate(0 12)';
  const mirrorTf = side === 'right' ? 'translate(540 0) scale(-1 1)' : '';

  const mapPoint = (x: number, y: number): [number, number] => {
    let px = x;
    const py = y + 12;
    if (side === 'right') px = 540 - px;
    return [px, py];
  };

  const drawn = (Object.keys(LINE_STYLE_META) as PalmLine[]).filter((k) => spec.lines[k] && spec.lines[k] !== 'hidden');

  const centerMask = spec.maskCenterCreases
    ? `<path d="${coords.heart.d} ${coords.head.d}" fill="none" stroke="${SKIN}" stroke-width="11" stroke-linecap="round" opacity="0.88"/>`
    : '';

  const linesSvg = drawn
    .map((k) => {
      const st = spec.lines[k]!;
      const meta = LINE_STYLE_META[k];
      const linePath = coords[k].d;
      if (st === 'faint') {
        return `<path d="${linePath}" fill="none" stroke="${INK_SOFT}" stroke-width="1.8" stroke-dasharray="3 5" stroke-linecap="round" opacity="0.65"/>`;
      }
      const w = st === 'bold' ? 4.0 : 3.0;
      const glowW = st === 'bold' ? 11 : 8.5;
      return `<path d="${linePath}" fill="none" stroke="${meta.glow}" stroke-width="${glowW}" stroke-linecap="round" opacity="0.26"/>
        <path d="${linePath}" fill="none" stroke="${meta.color}" stroke-width="${w}" stroke-linecap="round"/>`;
    })
    .join('');

  const tagsSvg = drawn
    .filter((k) => spec.lines[k] !== 'faint')
    .map((k) => {
      const meta = LINE_STYLE_META[k];
      const [ax, ay] = mapPoint(coords[k].anchor[0], coords[k].anchor[1]);
      let tx = meta.labelPos[0];
      const ty = meta.labelPos[1];
      if (side === 'right') tx = 540 - tx;
      const isRightMargin = tx > 270;
      const anchor = isRightMargin ? 'start' : 'end';
      const textX = isRightMargin ? tx + 4 : tx - 4;
      return `<path d="M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${((ax + tx) / 2).toFixed(1)} ${(ty - 4).toFixed(1)} ${tx.toFixed(1)} ${(ty - 4).toFixed(1)}" fill="none" stroke="${INK_SOFT}" stroke-width="1.25" stroke-dasharray="2.5 2.5"/>
        <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.8" fill="${meta.color}"/>
        <text x="${textX.toFixed(1)}" y="${ty}" text-anchor="${anchor}" font-size="14.5" font-weight="700" fill="${meta.color}" stroke="${PAPER}" stroke-width="4" paint-order="stroke">${meta.short}</text>`;
    })
    .join('');

  const legendItems: { color: string; text: string }[] = drawn
    .filter((k) => spec.lines[k] !== 'faint')
    .map((k) => ({ color: LINE_STYLE_META[k].color, text: LINE_STYLE_META[k].label }));
  if (drawn.some((k) => spec.lines[k] === 'faint')) {
    legendItems.push({ color: INK_SOFT, text: 'Nét chấm: đường chỉ mờ' });
  }
  if (spec.markLabel) {
    legendItems.push({ color: MARK, text: spec.markLabel });
  }

  // Xếp hộp chú thích gọn thành 2–3 cột ở chân khung vuông 540x540
  const cols = legendItems.length >= 5 ? 3 : 2;
  const colWidth = cols === 3 ? 166 : 244;
  const legendSvg = legendItems
    .map((it, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const lx = 24 + col * colWidth;
      const ly = 497 + row * 20;
      const labelTxt = cols === 3 ? it.text.replace(/^Đường /, '') : it.text;
      return `<rect x="${lx}" y="${ly - 9}" width="14" height="7" rx="2.5" fill="${it.color}" opacity="0.9"/>
        <text x="${lx + 19}" y="${ly}" font-size="${cols === 3 ? '12.2' : '13'}" font-weight="600" fill="${INK}">${escapeXml(labelTxt)}</text>`;
    })
    .join('');

  const handBackdrop = baseDataUri
    ? `<image href="${baseDataUri}" x="0" y="-12" width="540" height="552" preserveAspectRatio="none"/>`
    : `<path d="${FALLBACK_LEFT_HAND}" fill="${SKIN}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>`;

  const sideBadge = side === 'left' ? 'Lòng bàn tay trái' : 'Lòng bàn tay phải';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 540" font-family="Quicksand, 'Segoe UI', Arial, sans-serif">
    <rect width="540" height="540" rx="20" fill="${PAPER}"/>
    <g transform="${mirrorTf}">
      <g transform="${handTransform}">
        ${handBackdrop}
        ${centerMask}
        ${linesSvg}
        ${spec.extra || ''}
      </g>
    </g>
    <rect x="8" y="8" width="524" height="524" rx="16" fill="none" stroke="#8b5e34" stroke-width="1.6" opacity="0.45"/>
    <rect x="16" y="13" width="508" height="32" rx="10" fill="${PAPER}" fill-opacity="0.86"/>
    <text x="270" y="34" text-anchor="middle" font-size="17" font-weight="700" fill="${INK}">${escapeXml(spec.caption)}</text>
    <text x="516" y="62" text-anchor="end" font-size="11.5" font-weight="600" fill="${INK_SOFT}" opacity="0.85">${sideBadge}</text>
    ${tagsSvg}
    <rect x="16" y="478" width="508" height="48" rx="11" fill="${PAPER}" fill-opacity="0.92" stroke="#8b5e34" stroke-width="1" stroke-opacity="0.35"/>
    ${legendSvg}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const palmImages = (id: string) => ({
  svgImage: generatePalmSvg(id, 'left'),
  svgImageRight: generatePalmSvg(id, 'right'),
});

/**
 * Nạp 4 bức tranh bàn tay màu nước (/assets/tay_nen_*.jpg) một lần duy nhất trên trình duyệt,
 * cập nhật bộ hình mẫu Trái/Phải và phát sự kiện để giao diện làm mới tức thì.
 */
export function ensurePalmSampleImagesLoaded(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return Promise.resolve(false);
  }
  if (palmPreloadPromise) return palmPreloadPromise;

  const keys = Object.keys(PALM_BASE_URLS) as PalmBaseKey[];
  palmPreloadPromise = Promise.all(
    keys.map(async (k) => {
      if (palmBaseDataCache[k]) return true;
      try {
        const res = await fetch(PALM_BASE_URLS[k]);
        if (!res.ok) return false;
        const blob = await res.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        if (dataUrl.startsWith('data:image/')) {
          palmBaseDataCache[k] = dataUrl;
          return true;
        }
      } catch {}
      return false;
    })
  ).then((results) => {
    const loadedAny = results.some(Boolean);
    if (loadedAny) {
      for (const p of PALM_PATTERNS) {
        p.svgImage = generatePalmSvg(p.id, 'left');
        p.svgImageRight = generatePalmSvg(p.id, 'right');
      }
      try {
        window.dispatchEvent(new Event('thien_co_cac_palm_images_ready'));
      } catch {}
    } else {
      palmPreloadPromise = null;
    }
    return loadedAny;
  });

  return palmPreloadPromise;
}

const DAN_GIAN = 'Kinh nghiệm dân gian Á Đông (truyền miệng, chưa thấy ghi trong sách cổ)';
const RANALD = 'Theo Josef Ranald, nhà xem chỉ tay người Mỹ, sách "How to Know People by Their Hands" (1938)';

// Danh sách 12 mẫu chỉ tay
export const PALM_PATTERNS: PalmPattern[] = [
  // NHÓM 1: KINH NGHIỆM DÂN GIAN & SÁCH CHỈ TAY
  {
    id: 'm_shape',
    name: 'Chỉ Tay Chữ M',
    bookTitle: DAN_GIAN,
    badge: 'Dân gian',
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
    badge: 'Ít gặp',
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
    badge: 'Dân gian',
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
    badge: 'Phổ biến',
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
    badge: 'Sách chỉ tay',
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
    badge: 'Dân gian',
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
    badge: 'Phúc Hậu Vững Vàng',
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
    badge: 'Phúc Đức Đôn Hậu',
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
    badge: 'Quý Nhân Phù Trợ',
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
    badge: 'Tài Hoa Xuất Chúng',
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
    badge: 'Hậu Vận Đại Phát',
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
    badge: 'Vương Giả Lãnh Tụ',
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
    badge: 'Thâm Trầm Trường Thọ',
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
    badge: 'Công Thành Danh Toại',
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

// Danh sách 8 mẫu dáng người minh họa bút mực & màu nước trên giấy cổ (đồng bộ phong cách với 8 mẫu tướng mặt)
export const BODY_PATTERNS: BodyPattern[] = [
  {
    id: 'body_long_hanh',
    name: 'Tướng Quý Phái (Long Hành Hổ Bộ)',
    bookTitle: 'Sách tướng cổ Á Đông • Cách gọi dáng đi vững chãi, đĩnh đạc',
    badge: 'Đĩnh Đạc Vững Vàng',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    meaning: 'Lưng thẳng, vai rộng ngực mở, bước đi khoan thai mà vững như núi',
    keyPosture: 'Lưng thẳng tự nhiên, hai vai mở cân đối, bước chân chắc và ung dung.',
    description: 'Người xưa gọi dáng đi khoan thai, lưng thẳng, vai mở đĩnh đạc là "Long hành hổ bộ". Người có dáng này thường điềm tĩnh, tự tin và tạo được sự tin cậy lớn với người xung quanh.',
    analysisDetail: `[PHAN_LOAI] Tướng Quý Phái (Long Hành Hổ Bộ) [/PHAN_LOAI]
[DAC_DIEM]
- Dáng người cân đối, lưng thẳng, ngực mở, bước đi khoan thai và vững chãi.
[/DAC_DIEM]
[LUAN_BAN]
Người có phong thái đĩnh đạc, làm việc có trước có sau nên dễ được mọi người nể trọng, giao việc lớn. Càng vào tuổi trung niên sự nghiệp và chỗ đứng càng vững vàng.
[/LUAN_BAN]
[LOI_KHUYEN]
Giữ sự khiêm nhường và nâng đỡ người đi sau, phúc lộc sẽ bền lâu.
[/LOI_KHUYEN]`,
    svgImage: '/assets/tuong_than_long_hanh.jpg'
  },
  {
    id: 'body_kim_hinh',
    name: 'Tướng Uy Dũng (Kim Hình Cương Trực)',
    bookTitle: 'Ngũ hành hình tướng trong sách tướng Á Đông (hình Kim)',
    badge: 'Ý Chí Sắt Đá',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    meaning: 'Vai vuông vức, khung xương rắn rỏi, tính tình thẳng thắn, nói lời giữ lời',
    keyPosture: 'Vai ngang vuông vắn, cơ thể săn chắc, dáng đứng thẳng và dứt khoát.',
    description: 'Người thuộc dáng Kim có khung vai vuông vức, xương cốt rắn rỏi. Tính tình trọng chữ tín, làm việc có nguyên tắc rõ ràng, gặp việc khó không lùi bước.',
    analysisDetail: `[PHAN_LOAI] Tướng Uy Dũng (Kim Hình Cương Trực) [/PHAN_LOAI]
[DAC_DIEM]
- Khung vai vuông vắn, cổ tay và khớp xương chắc khỏe, dáng đứng ngay ngắn.
[/DAC_DIEM]
[LUAN_BAN]
Người sống ngay thẳng, quyết đoán, hợp với công việc quản lý, kỹ thuật, kinh doanh tự chủ hoặc đứng mũi chịu sào. Sau tuổi 35 sự nghiệp thường định hình rất chắc chắn.
[/LUAN_BAN]
[LOI_KHUYEN]
Thêm chút mềm mỏng khi góp ý cho người thân và đồng nghiệp thì mọi việc càng êm thuận.
[/LOI_KHUYEN]`,
    svgImage: '/assets/tuong_than_kim_hinh.jpg'
  },
  {
    id: 'body_moc_hinh',
    name: 'Tướng Thanh Nhã (Mộc Hình Thanh Tú)',
    bookTitle: 'Ngũ hành hình tướng trong sách tướng Á Đông (hình Mộc)',
    badge: 'Trí Tuệ Thâm Sâu',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    meaning: 'Dáng cao thanh mảnh như trúc, tay chân thon dài, phong thái nho nhã',
    keyPosture: 'Người cao ráo thanh mảnh, cổ cao, cử chỉ nhẹ nhàng khoan thai.',
    description: 'Dáng Mộc ví như cây xanh vươn thẳng: người cao ráo, thanh thoát, thiên về suy nghĩ sâu sắc, ham học hỏi và sống tình cảm.',
    analysisDetail: `[PHAN_LOAI] Tướng Thanh Nhã (Mộc Hình Thanh Tú) [/PHAN_LOAI]
[DAC_DIEM]
- Thân hình cao ráo, tay chân thon dài, dáng đứng thẳng và thư thái.
[/DAC_DIEM]
[LUAN_BAN]
Người có duyên với nghề cần chữ nghĩa, chuyên môn sâu, sáng tạo, giảng dạy hoặc chăm sóc con người. Tính tình hiền hòa nên đi đâu cũng có bạn tốt quý mến.
[/LUAN_BAN]
[LOI_KHUYEN]
Chú ý vận động đều và ngủ nghỉ đúng giờ để bồi thêm sức bền cho cơ thể.
[/LOI_KHUYEN]`,
    svgImage: '/assets/tuong_than_moc_hinh.jpg'
  },
  {
    id: 'body_thuy_hinh',
    name: 'Tướng Viên Mãn (Thủy Hình Đôn Hậu)',
    bookTitle: 'Ngũ hành hình tướng trong sách tướng Á Đông (hình Thủy)',
    badge: 'Phúc Hậu Tụ Tài',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
    meaning: 'Dáng người đầy đặn tròn trịa, nét mặt hiền hòa, khéo giao tiếp và giữ lộc',
    keyPosture: 'Vai và thân người tròn đầy, sắc mặt tươi tắn, dáng đứng thư thả phúc hậu.',
    description: 'Dáng Thủy tròn đầy, mềm mại, nhìn vào thấy dễ gần và ấm áp. Dân gian và sách tướng đều xem đây là nét người bao dung, có duyên buôn bán và vun vén gia đình.',
    analysisDetail: `[PHAN_LOAI] Tướng Viên Mãn (Thủy Hình Đôn Hậu) [/PHAN_LOAI]
[DAC_DIEM]
- Vai tròn, người đầy đặn phúc hậu, nét mặt và nụ cười hiền hòa dễ mến.
[/DAC_DIEM]
[LUAN_BAN]
Người khéo đối nhân xử thế, mềm mại mà linh hoạt như nước nên dễ kết giao, thuận lợi trong buôn bán, dịch vụ và tích lũy tiền của. Gia đạo thường êm ấm, sum vầy.
[/LUAN_BAN]
[LOI_KHUYEN]
Giữ nếp ăn uống thanh đạm và đi bộ mỗi ngày để người luôn nhẹ nhõm, khỏe khoắn.
[/LOI_KHUYEN]`,
    svgImage: '/assets/tuong_than_thuy_hinh.jpg'
  },
  {
    id: 'body_hoa_hinh',
    name: 'Tướng Duệ Trí (Hỏa Hình Tinh Anh)',
    bookTitle: 'Ngũ hành hình tướng trong sách tướng Á Đông (hình Hỏa)',
    badge: 'Nhanh Nhạy Tiên Phong',
    badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-400/40',
    meaning: 'Vai ngực nở, eo gọn săn chắc, bước đi nhanh nhẹn, giàu nhiệt huyết',
    keyPosture: 'Thân trên nở nang, eo gọn gàng, dáng đứng linh hoạt sẵn sàng hành động.',
    description: 'Dáng Hỏa có phần vai ngực mở rộng, eo gọn khỏe khoắn, ánh mắt và cử chỉ nhanh nhẹn. Đây là mẫu người giàu năng lượng, dám nghĩ dám làm và thích mở lối mới.',
    analysisDetail: `[PHAN_LOAI] Tướng Duệ Trí (Hỏa Hình Tinh Anh) [/PHAN_LOAI]
[DAC_DIEM]
- Vai ngực nở, eo thon săn chắc, dáng đứng khỏe khoắn và linh hoạt.
[/DAC_DIEM]
[LUAN_BAN]
Người nhiệt huyết, phản ứng nhanh với thời cuộc, hợp với việc khởi nghiệp, kinh doanh, công nghệ hoặc công việc cần sức bật mạnh. Khi nắm đúng thời cơ dễ bứt phá nhanh.
[/LUAN_BAN]
[LOI_KHUYEN]
Trước những quyết định lớn về tiền bạc, chậm lại một nhịp để tính đường dài sẽ tránh được nóng vội.
[/LOI_KHUYEN]`,
    svgImage: '/assets/tuong_than_hoa_hinh.jpg'
  },
  {
    id: 'body_tho_hinh',
    name: 'Tướng Trung Kiên (Thổ Hình Vững Chắc)',
    bookTitle: 'Ngũ hành hình tướng trong sách tướng Á Đông (hình Thổ)',
    badge: 'Bền Bỉ Giữ Nghiệp',
    badgeColor: 'bg-amber-600/20 text-amber-200 border-amber-500/40',
    meaning: 'Vai dày lưng rộng, thân người đầm chắc, điềm đạm và đáng tin cậy',
    keyPosture: 'Vai dày, thân người vạm vỡ đầm chắc, hai chân đứng trụ vững vàng.',
    description: 'Dáng Thổ đầm chắc như đất: lưng rộng, vai dày, bước chân trầm ổn. Người có dáng này ăn chắc mặc bền, chịu thương chịu khó, là chỗ dựa vững cho cả nhà.',
    analysisDetail: `[PHAN_LOAI] Tướng Trung Kiên (Thổ Hình Vững Chắc) [/PHAN_LOAI]
[DAC_DIEM]
- Vai dày, lưng rộng, khung người đầm chắc, dáng đứng trầm ổn vững chãi.
[/DAC_DIEM]
[LUAN_BAN]
Người kiên trì, làm việc gì cũng chắc tay, không thích phô trương mà tích góp từng bước. Càng về trung và hậu vận càng dễ gây dựng nhà cửa, đất đai và của để dành bền vững.
[/LUAN_BAN]
[LOI_KHUYEN]
Đôi khi hãy mở lòng đón nhận cách làm mới để công việc đỡ vất vả hơn.
[/LOI_KHUYEN]`,
    svgImage: '/assets/tuong_than_tho_hinh.jpg'
  },
  {
    id: 'body_hac_hinh',
    name: 'Tướng Trường Thọ (Hạc Hình Thanh Thoát)',
    bookTitle: 'Sách tướng cổ Á Đông • Hình tượng hạc cốt tiên phong',
    badge: 'Thanh Thản An Nhiên',
    badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-400/40',
    meaning: 'Người thanh mảnh gọn gàng, cổ cao lưng thẳng, tâm tính điềm đạm ít lo âu',
    keyPosture: 'Dáng cao gầy mà lưng vẫn thẳng tắp, phong thái nhẹ nhàng thư thái.',
    description: 'Sách xưa ví người thanh mảnh, lưng thẳng, bước đi nhẹ nhàng và ánh mắt hiền tĩnh là dáng chim hạc. Người giữ được thần thái này thường sống điều độ, ít sân si nên tinh thần nhẹ nhõm.',
    analysisDetail: `[PHAN_LOAI] Tướng Trường Thọ (Hạc Hình Thanh Thoát) [/PHAN_LOAI]
[DAC_DIEM]
- Thân hình thanh mảnh gọn gàng, sống lưng thẳng, phong thái ung dung tĩnh tại.
[/DAC_DIEM]
[LUAN_BAN]
Người coi trọng sự bình yên trong tâm hồn hơn chuyện hơn thua ngoài đời, sống ngăn nắp và có chiều sâu. Nhờ giữ lòng thanh thản nên hậu vận thường an nhàn, con cháu quý trọng.
[/LUAN_BAN]
[LOI_KHUYEN]
Bồi dưỡng bữa ăn ấm nóng, đủ chất để cơ thể luôn dẻo dai ấm áp.
[/LOI_KHUYEN]`,
    svgImage: '/assets/tuong_than_hac_hinh.jpg'
  },
  {
    id: 'body_quy_boi',
    name: 'Tướng Phúc Đức (Quy Bối Dày Đặn)',
    bookTitle: 'Sách tướng cổ Á Đông • Hình tượng lưng đầy như mai rùa',
    badge: 'Bền Sức Chịu Đựng',
    badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
    meaning: 'Phần lưng trên dày thịt tròn đầy tự nhiên, đầu vẫn ngẩng thẳng đàng hoàng',
    keyPosture: 'Lưng trên đầy đặn vững chãi (không phải gù bệnh lý), cổ và đầu ngay ngắn.',
    description: 'Trong sách tướng xưa, "Quy bối" là phần cơ thịt ở lưng trên dày và đầy đặn tự nhiên như mai rùa trong khi đầu cổ vẫn thẳng. Dân gian xem đó là tướng người dẻo dai, chịu được sóng gió và hậu vận ấm êm.',
    analysisDetail: `[PHAN_LOAI] Tướng Phúc Đức (Quy Bối Dày Đặn) [/PHAN_LOAI]
[DAC_DIEM]
- Vùng lưng trên và bả vai dày dặn, tròn đầy tự nhiên, dáng đứng vững và hiền hậu.
[/DAC_DIEM]
[LUAN_BAN]
Người có sức chịu đựng bền bỉ, gặp lúc khó khăn vẫn bình tĩnh xoay xở vượt qua chứ không nản lòng. Tiền bạc và phúc phần thường tụ dần về trung niên và tuổi già.
[/LUAN_BAN]
[LOI_KHUYEN]
Giữ thói quen vươn vai, đi bộ nhẹ mỗi ngày để lưng vai luôn linh hoạt.
[/LOI_KHUYEN]`,
    svgImage: '/assets/tuong_than_quy_boi.jpg'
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
