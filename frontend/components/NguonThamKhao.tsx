import React from 'react';
import { BookOpen } from 'lucide-react';

/**
 * Khung "Nguồn tham khảo" và mục "Tìm hiểu thêm" dùng chung cho các môn.
 * Chỉ ghi những nguồn đã đối chiếu được (sách có thật, bách khoa toàn thư),
 * không ghi số chương, không ghi con số độ chính xác.
 */

export type MonXem = 'tuvi' | 'iching' | 'tarot' | 'crystal' | 'numerology' | 'compass' | 'love_match' | 'synthesis';

interface Nguon { label: string; url?: string }

const NGUON: Record<MonXem, { nguon: Nguon[]; ghiChu: string }> = {
  tuvi: {
    nguon: [
      { label: 'Vân Đằng Thái Thứ Lang, Tử Vi Đẩu Số Tân Biên' },
      { label: 'Tử Vi Đẩu Số Toàn Thư (紫微斗數全書), bản chữ Hán', url: 'https://zh.wikisource.org/zh-hant/%E7%B4%AB%E5%BE%AE%E6%96%97%E6%95%B8%E5%85%A8%E6%9B%B8' },
    ],
    ghiChu: 'Cách an sao theo sách Tử Vi truyền thống. Lời luận chỉ để tham khảo và tự chiêm nghiệm, không phải dự đoán chắc chắn.',
  },
  iching: {
    nguon: [
      { label: 'Ngô Tất Tố dịch và chú giải, Kinh Dịch' },
      { label: 'Chu Dịch (周易), bản chữ Hán', url: 'https://zh.wikisource.org/wiki/%E5%91%A8%E6%98%93' },
      { label: 'Chu Dịch, bản chữ Hán của Project Gutenberg (số 25501)', url: 'https://www.gutenberg.org/ebooks/25501' },
      { label: 'James Legge dịch, The Yi King (Sacred Books of the East, tập 16, 1882)', url: 'https://en.wikisource.org/wiki/Sacred_Books_of_the_East/Volume_16' },
      { label: 'Cách gieo quẻ bằng ba đồng xu (Wikipedia: I Ching divination)', url: 'https://en.wikipedia.org/wiki/I_Ching_divination' },
    ],
    ghiChu: 'Gieo ba đồng xu sáu lần là lối gieo quẻ dân gian lâu đời; tên quẻ và ý lời quẻ theo Chu Dịch. Lời hào lấy nguyên văn Chu Dịch, đối chiếu hai bản chữ Hán, lời giảng theo nghĩa thông dụng. Kim Quy là tên gọi cho vui, lời bàn chỉ để tham khảo.',
  },
  tarot: {
    nguon: [
      { label: 'A. E. Waite, The Pictorial Key to the Tarot (1910)', url: 'https://sacred-texts.com/tarot/pkt/' },
    ],
    ghiChu: 'Ý nghĩa lá bài theo bộ Rider–Waite. Tarot là phép bói dân gian phương Tây, chỉ để tham khảo.',
  },
  crystal: {
    nguon: [],
    ghiChu: 'Quả cầu pha lê là trò giải trí, không dựa trên sách hay phép bói nào. Đừng dùng để quyết định việc lớn.',
  },
  numerology: {
    nguon: [
      { label: 'David A. Phillips, The Complete Book of Numerology (Hay House)' },
      { label: 'Encyclopaedia Britannica: Numerology', url: 'https://www.britannica.com/topic/numerology' },
    ],
    ghiChu: 'Thần số học chưa được khoa học chứng minh, chỉ để tham khảo.',
  },
  compass: {
    nguon: [
      { label: 'Encyclopaedia Britannica: Feng shui', url: 'https://www.britannica.com/topic/feng-shui' },
    ],
    ghiChu: 'Hướng tốt, hướng xấu theo phép Bát Trạch dân gian (cung phi theo năm sinh). Chỉ để tham khảo khi bài trí nhà cửa.',
  },
  love_match: {
    nguon: [
      { label: 'Vạn Dân Anh, Tam Mệnh Thông Hội (三命通會): can chi, nạp âm', url: 'https://zh.wikisource.org/wiki/%E4%B8%89%E5%91%BD%E9%80%9A%E6%9C%83' },
    ],
    ghiChu: 'Xét hợp, xung theo can chi, ngũ hành nạp âm và cung phi Bát Trạch. Hôn nhân do hai người vun đắp, lời xem chỉ để tham khảo.',
  },
  synthesis: {
    nguon: [],
    ghiChu: 'Bản tổng hợp gom lại kết quả các môn bạn đã xem. Nguồn của từng môn ghi ở trang môn đó. Chỉ để tham khảo.',
  },
};

export const NguonThamKhao: React.FC<{ mon: MonXem; className?: string }> = ({ mon, className = '' }) => {
  const info = NGUON[mon];
  return (
    <div className={`text-[11px] sm:text-xs text-slate-400 leading-relaxed border-t border-slate-800 pt-3 space-y-1 ${className}`}>
      <p className="italic">{info.ghiChu}</p>
      {info.nguon.length > 0 && (
        <p>
          Nguồn tham khảo:{' '}
          {info.nguon.map((n, i) => (
            <React.Fragment key={n.label}>
              {i > 0 && ' · '}
              {n.url ? (
                <a href={n.url} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:text-sky-200 underline underline-offset-2">{n.label}</a>
              ) : (
                <span className="text-slate-300">{n.label}</span>
              )}
            </React.Fragment>
          ))}
        </p>
      )}
    </div>
  );
};

/** Gập thuật ngữ chuyên môn lại, người dùng muốn thì mở ra. */
export const TimHieuThem: React.FC<{ title?: string; children: React.ReactNode; className?: string }> = ({ title = 'Tìm hiểu thêm', children, className = '' }) => (
  <details className={`group rounded-2xl border border-slate-800 bg-slate-950/40 ${className}`}>
    <summary className="cursor-pointer select-none list-none px-4 py-2.5 text-xs sm:text-sm font-bold text-amber-300 hover:text-amber-200 flex items-center gap-2">
      <BookOpen className="w-4 h-4" />
      <span>{title}</span>
      <span className="ml-auto text-slate-500 group-open:rotate-180 transition">▼</span>
    </summary>
    <div className="px-3 pb-3 sm:px-4 sm:pb-4">{children}</div>
  </details>
);

/** Khối gập lớn, dễ bấm trên điện thoại: mặc định đóng, bấm vào tiêu đề để mở. */
export const KhoiGap: React.FC<{ tieuDe: string; moTa?: string; icon?: string; children: React.ReactNode }> = ({ tieuDe, moTa, icon, children }) => (
  <details className="group rounded-2xl border border-amber-500/30 bg-slate-900/70 shadow-lg">
    <summary className="cursor-pointer select-none list-none px-4 py-3.5 flex items-center gap-3 [&::-webkit-details-marker]:hidden">
      {icon && <span className="text-2xl" aria-hidden="true">{icon}</span>}
      <span className="flex-1 min-w-0">
        <span className="block text-base font-semibold text-amber-200">{tieuDe}</span>
        {moTa && <span className="block text-[12.5px] text-slate-400 leading-snug">{moTa}</span>}
      </span>
      <span className="text-[12px] text-amber-300/80 group-open:hidden">Mở</span>
      <span className="text-[12px] text-amber-300/80 hidden group-open:inline">Gập</span>
      <span className="text-slate-400 group-open:rotate-180 transition" aria-hidden="true">▼</span>
    </summary>
    <div className="px-2 pb-3 sm:px-4 sm:pb-4">{children}</div>
  </details>
);
