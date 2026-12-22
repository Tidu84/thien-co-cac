export interface MucNoiDungSo {
  tieuDe: string;
  noiDung: string;
}

const NHAN_THE_TUONG_PHAP: Array<{ tag: string; tieuDe: string }> = [
  { tag: 'PHAN_LOAI', tieuDe: 'Kiểu tướng' },
  { tag: 'DAC_DIEM', tieuDe: 'Đặc điểm nhận ra' },
  { tag: 'LUAN_BAN', tieuDe: 'Luận giải' },
  { tag: 'SUC_KHOE', tieuDe: 'Sức khỏe' },
  { tag: 'LOI_KHUYEN', tieuDe: 'Lời khuyên' },
];

const REGEX_CO_THE_KY_THUAT = /\[(PHAN_LOAI|DAC_DIEM|LUAN_BAN|SUC_KHOE|LOI_KHUYEN)\]/i;

/**
 * Gỡ bỏ chữ Hán trong ngoặc đơn (vd: " (六三：...)" còn sót từ bản ghi Kim Quy cũ)
 * và chuẩn hóa khoảng trắng để Tầng 2 luôn thuần Việt, dễ đọc.
 */
export function locChuHanKhoiVanBan(text: string): string {
  if (!text) return '';
  return text
    // Bỏ cụm trong ngoặc có chứa chữ Hán (CJK Unified Ideographs)
    .replace(/\s*[（(][^()（）]*[\u3400-\u9FFF\uF900-\uFAFF][^()（）]*[）)]/g, '')
    // Bỏ bất kỳ ký tự chữ Hán lẻ còn sót
    .replace(/[\u3400-\u9FFF\uF900-\uFAFF]+/g, '')
    // Gọn dấu chấm đôi và khoảng trắng thừa
    .replace(/\.\.(?!\.)/g, '.')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Tách nội dung có chứa thẻ kỹ thuật [PHAN_LOAI], [DAC_DIEM], [LUAN_BAN], [SUC_KHOE], [LOI_KHUYEN]
 * thành danh sách các mục tiếng Việt gọn gàng cho người dùng đọc (Tầng 2).
 */
export function tachMucNoiDungSo(rawText: string): MucNoiDungSo[] | null {
  if (!rawText || !REGEX_CO_THE_KY_THUAT.test(rawText)) return null;

  const ketQua: MucNoiDungSo[] = [];
  for (const { tag, tieuDe } of NHAN_THE_TUONG_PHAP) {
    const reg = new RegExp(`\\[${tag}\\]([\\s\\S]*?)\\[\\/${tag}\\]`, 'i');
    const match = rawText.match(reg);
    if (match && match[1].trim()) {
      const cleaned = match[1]
        .replace(/\(?\s*Độ tương hợp[^)\]]*\)?/gi, '')
        .trim();
      if (cleaned) {
        ketQua.push({ tieuDe, noiDung: locChuHanKhoiVanBan(cleaned) });
      }
    }
  }

  return ketQua.length > 0 ? ketQua : null;
}

/**
 * Chuyển văn bản có thẻ kỹ thuật [PHAN_LOAI]... sang văn bản tiếng Việt thuần sạch sẽ
 * dùng khi lưu mới vào Sổ của tôi.
 */
export function donSachNoiDungLuuSo(rawText: string): string {
  if (!rawText) return '';
  const cacMuc = tachMucNoiDungSo(rawText);
  if (cacMuc) {
    return cacMuc.map((m) => `${m.tieuDe}:\n${m.noiDung}`).join('\n\n');
  }
  const boThe = rawText
    .replace(/\[\/?(PHAN_LOAI|DAC_DIEM|LUAN_BAN|SUC_KHOE|LOI_KHUYEN)\]/gi, '')
    .trim();
  return locChuHanKhoiVanBan(boThe);
}

/**
 * Việt hóa toàn bộ nhãn loại hồ sơ (Tầng 2) để không bao giờ lộ tên mã tiếng Anh.
 */
export function tenLoaiHoSoTiengViet(type?: string): string {
  switch ((type || '').toLowerCase()) {
    case 'face':
      return 'Tướng Mặt';
    case 'palm':
      return 'Chỉ Tay';
    case 'body':
      return 'Toàn Thân';
    case 'iching':
      return 'Kim Quy Chỉ Lối';
    case 'love_match':
      return 'Hợp Duyên';
    case 'tuvi':
      return 'Tử Vi';
    case 'numerology':
      return 'Thần Số Học';
    case 'tarot':
      return 'Bài Tarot';
    case 'fengshui':
    case 'compass':
      return 'Phong Thủy';
    default:
      return 'Sổ Ghi Chép';
  }
}
