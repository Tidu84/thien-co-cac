import { TuViPalace } from '../types';
import { PALACES } from '../constants';

/**
 * Đọc một cung trong lá số theo các sao thực có ở cung đó.
 * Tính chất 14 chính tinh theo cách giải thông dụng trong sách Tử Vi
 * (Vân Đằng Thái Thứ Lang, Tử Vi Đẩu Số Tân Biên). Chỉ nêu tính chất chung,
 * không phán sự kiện, không chấm điểm.
 */

export const TINH_CHAT_CHINH_TINH: Record<string, string> = {
  'Tử Vi': 'đế tinh, chủ về uy tín, khả năng đứng đầu và gánh vác',
  'Thiên Cơ': 'chủ về mưu trí, khéo léo, hay suy tính và thích thay đổi',
  'Thái Dương': 'chủ về danh tiếng, tính quang minh, rộng rãi, hướng ra ngoài',
  'Vũ Khúc': 'tài tinh, chủ về tiền bạc, tính cương quyết, thực tế',
  'Thiên Đồng': 'phúc tinh, tính hiền hòa, dễ thích nghi, ưa sự an ổn',
  'Liêm Trinh': 'tính cứng rắn, trọng nguyên tắc, nhiều chí hướng',
  'Thiên Phủ': 'chủ về giữ của, tính ôn hòa, cẩn trọng, biết tích lũy',
  'Thái Âm': 'chủ về điền sản, tính dịu dàng, tinh tế, giàu tình cảm',
  'Tham Lang': 'đa tài, giỏi giao tiếp, ham hoạt động và nhiều mong muốn',
  'Cự Môn': 'chủ về lời ăn tiếng nói, giỏi lý luận nhưng dễ vướng thị phi',
  'Thiên Tướng': 'tính chính trực, hay giúp người, trọng lẽ phải',
  'Thiên Lương': 'chủ về phúc thọ, tính che chở, thích khuyên bảo người khác',
  'Thất Sát': 'tướng tinh, tính quả quyết, dám làm, đời nhiều thăng trầm',
  'Phá Quân': 'chủ về đổi mới, thích phá cũ lập mới, ít chịu khuôn khổ',
};

const CAT_TINH = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Lộc Tồn', 'Văn Xương', 'Văn Khúc', 'Tả Phụ', 'Hữu Bật', 'Thiên Khôi', 'Thiên Việt'];
const SAT_TINH = ['Hóa Kỵ', 'Kình Dương', 'Đà La', 'Địa Không', 'Địa Kiếp', 'Hỏa Tinh', 'Linh Tinh'];

const Y_NGHIA_CUNG: Record<string, string> = {
  'Mệnh': 'tính cách và căn cơ của bản thân',
  'Phúc Đức': 'phúc phần, sự an ổn trong tâm và họ hàng',
  'Tài Bạch': 'cách kiếm tiền và giữ tiền',
  'Điền Trạch': 'nhà cửa, đất đai',
  'Quan Lộc': 'công việc và sự nghiệp',
  'Phu Thê': 'hôn nhân và người bạn đời',
  'Thiên Di': 'việc ra ngoài, đi xa và giao tiếp',
  'Tật Ách': 'những điều cần giữ gìn về sức khỏe',
};

export interface DocCung {
  ten: string;
  chiCung: string;
  chinhTinh: string[];
  muonCungDoi: boolean;
  catTinh: string[];
  satTinh: string[];
  loiDoc: string;
}

function findPalace(palaces: TuViPalace[], ten: string): TuViPalace | undefined {
  return palaces.find(p => p.name === ten || p.name === `Cung ${ten}` || p.name.endsWith(ten));
}

function chiCungOf(p: TuViPalace): string {
  const anyP = p as any;
  if (anyP.branch) return anyP.branch;
  const m = /cung\s+([^\s•.]+)/i.exec(p.description || '');
  return m ? m[1] : '';
}

export function docCung(palaces: TuViPalace[] | undefined, ten: string): DocCung | null {
  if (!palaces || palaces.length === 0) return null;
  const p = findPalace(palaces, ten);
  if (!p) return null;
  const stars = p.stars || [];
  let chinhTinh = stars.filter(s => TINH_CHAT_CHINH_TINH[s]);
  let muonCungDoi = false;
  if (chinhTinh.length === 0) {
    // Vô chính diệu: sách Tử Vi mượn chính tinh ở cung xung chiếu (cách 6 cung) để luận
    const idx = PALACES.indexOf(PALACES.find(n => p.name.endsWith(n)) || '');
    const doi = idx >= 0 ? findPalace(palaces, PALACES[(idx + 6) % 12]) : undefined;
    if (doi) {
      chinhTinh = (doi.stars || []).filter(s => TINH_CHAT_CHINH_TINH[s]);
      muonCungDoi = chinhTinh.length > 0;
    }
  }
  const catTinh = stars.filter(s => CAT_TINH.includes(s));
  const satTinh = stars.filter(s => SAT_TINH.includes(s));
  const chiCung = chiCungOf(p);

  const phan: string[] = [];
  const yNghia = Y_NGHIA_CUNG[ten] ? ` (nói về ${Y_NGHIA_CUNG[ten]})` : '';
  if (chinhTinh.length > 0) {
    const moTa = chinhTinh.map(s => `${s}: ${TINH_CHAT_CHINH_TINH[s]}`).join('; ');
    phan.push(muonCungDoi
      ? `Cung ${ten}${yNghia} ${chiCung ? `tại ${chiCung} ` : ''}không có chính tinh, theo sách thì mượn sao ở cung đối diện để xem: ${moTa}.`
      : `Cung ${ten}${yNghia} ${chiCung ? `tại ${chiCung} ` : ''}có ${moTa}.`);
  } else {
    phan.push(`Cung ${ten}${yNghia} ${chiCung ? `tại ${chiCung} ` : ''}không có chính tinh, nên xem thêm các cung chiếu tới.`);
  }
  if (catTinh.length > 0) phan.push(`Có thêm sao tốt ${catTinh.join(', ')} hỗ trợ.`);
  if (satTinh.length > 0) phan.push(`Có ${satTinh.join(', ')} nên cần thận trọng hơn trong việc thuộc cung này.`);
  return { ten, chiCung, chinhTinh, muonCungDoi, catTinh, satTinh, loiDoc: phan.join(' ') };
}

/** Mức chung theo số sao tốt và sao xấu ở cung (lời thường, không chấm điểm). */
export function mucCung(d: DocCung | null): string {
  if (!d) return '';
  if (d.catTinh.length > d.satTinh.length) return 'Có sao tốt hỗ trợ';
  if (d.satTinh.length > d.catTinh.length) return 'Nên thận trọng';
  return 'Bình thường';
}
