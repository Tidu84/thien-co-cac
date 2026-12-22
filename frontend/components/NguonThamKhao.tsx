import React from 'react';
import { BookOpen } from 'lucide-react';
import { FACE_READING_DOC, PALMISTRY_HISTORICAL_DOC } from '../constants/palmSampleData';

const COMMON_NOTE_TUONG = FACE_READING_DOC.note;

/**
 * Nguồn tham khảo của các môn (gom về một trang riêng "Ghi chú & Dẫn nguồn")
 * và mục "Tìm hiểu thêm" dùng chung cho các môn.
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

/** Các mục trên trang "Ghi chú & Dẫn nguồn", xếp theo thứ tự người dùng hay xem. */
interface MucTrang { id: string; icon: string; tieuDe: string; ghiChu: string[]; nguon: Nguon[] }

const MUC_TRANG: MucTrang[] = [
  {
    id: 'loi-dan',
    icon: '🕯️',
    tieuDe: 'Lời dặn chung',
    ghiChu: [
      'Mọi lời xem trong app chỉ để tham khảo và tự chiêm nghiệm, không phải lời phán chắc chắn.',
      'Thầy luôn tin "Đức năng thắng số": số chỉ là cái nền, sống tử tế, chăm chỉ và biết thương người mới là thứ đổi vận.',
      'Việc lớn như sức khỏe, tiền bạc, pháp lý, bạn hỏi thêm bác sĩ, luật sư hay người có chuyên môn nhé.',
      'Lời thầy luận riêng do máy luận (trí tuệ nhân tạo) soạn dựa trên kết quả tính theo sách. Lúc mạng chập chờn, app sẽ ghi rõ là lời soạn sẵn.',
    ],
    nguon: [],
  },
  {
    id: 'lich-am',
    icon: '📅',
    tieuDe: 'Lịch Âm & Hoàng Lịch',
    ghiChu: [
      'Đổi ngày dương sang ngày âm theo cách tính lịch âm Việt Nam (múi giờ UTC+7) của Hồ Ngọc Đức, dựa trên sách thiên văn của Jean Meeus.',
      'Can chi ngày, tháng, năm, 24 tiết khí và giờ Hoàng Đạo tính theo phép lịch truyền thống.',
    ],
    nguon: [
      { label: 'Hồ Ngọc Đức, Lịch Việt Nam và cách tính âm lịch', url: 'https://www.informatik.uni-leipzig.de/~duc/amlich/' },
      { label: 'Jean Meeus, Astronomical Algorithms (Willmann-Bell, 1991)' },
    ],
  },
  { id: 'kinh-dich', icon: '🐢', tieuDe: 'Kinh Dịch – Kim Quy chỉ lối', ghiChu: [NGUON.iching.ghiChu], nguon: NGUON.iching.nguon },
  { id: 'tu-vi', icon: '📜', tieuDe: 'Tử Vi Đẩu Số', ghiChu: [NGUON.tuvi.ghiChu], nguon: NGUON.tuvi.nguon },
  {
    id: 'hop-duyen',
    icon: '💞',
    tieuDe: 'Hợp Duyên tình cảm',
    ghiChu: [
      NGUON.love_match.ghiChu,
      'Phần gợi ý "Tuổi vàng" xếp thứ tự theo lẽ thường (Nam thường hơn Nữ vài tuổi), không làm thay đổi điểm hợp duyên.',
    ],
    nguon: [...NGUON.love_match.nguon, { label: 'Bát Trạch Minh Cảnh (八宅明鏡), sách phong thủy đời Thanh: cung phi, Đông tứ mệnh, Tây tứ mệnh' }],
  },
  { id: 'than-so', icon: '🔢', tieuDe: 'Thần Số Học', ghiChu: [NGUON.numerology.ghiChu], nguon: NGUON.numerology.nguon },
  {
    id: 'la-ban',
    icon: '🧭',
    tieuDe: 'La Bàn Phong Thủy',
    ghiChu: [NGUON.compass.ghiChu],
    nguon: [{ label: 'Bát Trạch Minh Cảnh (八宅明鏡), sách phong thủy đời Thanh' }, ...NGUON.compass.nguon],
  },
  {
    id: 'tuong-phap',
    icon: '✋',
    tieuDe: 'Tướng Mặt – Chỉ Tay – Tướng Thân',
    ghiChu: [
      COMMON_NOTE_TUONG,
      'Tướng mặt, dáng người theo nhân tướng truyền thống Á Đông (Tam Đình, dạng mặt gọi theo chữ Hán, Ngũ hành hình tướng). Mẫu chỉ tay đối chiếu với cách chia hình thái bàn tay phổ thông của C. S. d\'Arpentigny, Cheiro và Josef Ranald.',
      'Mẫu nào là kinh nghiệm dân gian truyền miệng (chữ M, thỏi vàng, đuôi cá...) thì app ghi rõ là dân gian, không gán cho sách nào.',
    ],
    nguon: [
      { label: 'Thần Tướng Toàn Biên (神相全編), sách tướng cổ Trung Hoa' },
      { label: 'Josef Ranald, How to Know People by Their Hands (1938)' },
      ...[...FACE_READING_DOC.sources, ...PALMISTRY_HISTORICAL_DOC.sources].map((s) => ({ label: s.label, url: s.url })),
    ],
  },
  {
    id: 'tarot',
    icon: '🃏',
    tieuDe: 'Tarot & Quả Cầu Pha Lê',
    ghiChu: [NGUON.tarot.ghiChu, NGUON.crystal.ghiChu],
    nguon: NGUON.tarot.nguon,
  },
  {
    id: 'tong-luan',
    icon: '☯',
    tieuDe: 'Đại Tổng Luận',
    ghiChu: ['Bản tổng hợp gom lại kết quả các môn bạn đã xem (Tử Vi, Thần số, hướng nhà, tướng mặt, chỉ tay). Nguồn của từng môn ghi ở các mục bên trên. Không chấm điểm, chỉ để tham khảo.'],
    nguon: [],
  },
];

/**
 * Trang riêng "Ghi chú & Dẫn nguồn": gom mọi lời dặn và nguồn sách vở vào một chỗ,
 * để các màn hình xem bói không bị chữ ghi chú rải rác.
 */
export const TrangGhiChuNguon: React.FC<{ onQuayLai: () => void }> = ({ onQuayLai }) => (
  <div className="max-w-2xl mx-auto space-y-4">
    <button
      type="button"
      onClick={onQuayLai}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-400/50 text-amber-200 text-sm font-semibold bg-slate-900/70 active:scale-95 transition"
    >
      ← Quay lại Trang chính
    </button>

    <header className="space-y-1">
      <h1 className="font-mystic text-2xl font-bold text-amber-300 flex items-center gap-2">
        <BookOpen className="w-6 h-6" /> Ghi chú & Dẫn nguồn
      </h1>
      <p className="text-sm text-slate-400 leading-relaxed">
        Mọi lời dặn và sách vở thầy dựa vào đều gom ở đây, để các trang xem bói được gọn gàng.
      </p>
    </header>

    <nav aria-label="Các mục" className="flex flex-wrap gap-2">
      {MUC_TRANG.map((m) => (
        <a
          key={m.id}
          href={`#nguon-${m.id}`}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(`nguon-${m.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="px-2.5 py-1 rounded-full border border-slate-700 text-[12px] text-slate-300 bg-slate-900/60"
        >
          {m.icon} {m.tieuDe}
        </a>
      ))}
    </nav>

    {MUC_TRANG.map((m) => (
      <section
        key={m.id}
        id={`nguon-${m.id}`}
        className="scroll-mt-24 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2.5"
      >
        <h2 className="text-base font-semibold text-amber-200 flex items-center gap-2">
          <span aria-hidden="true">{m.icon}</span> {m.tieuDe}
        </h2>
        <ul className="space-y-1.5 text-[13.5px] text-slate-300 leading-relaxed list-disc pl-5">
          {m.ghiChu.map((g) => <li key={g}>{g}</li>)}
        </ul>
        {m.nguon.length > 0 && (
          <div className="pt-1">
            <p className="text-[12px] font-semibold text-slate-400 mb-1">Sách và tài liệu:</p>
            <ul className="space-y-1 text-[12.5px] leading-relaxed">
              {m.nguon.map((n) => (
                <li key={n.label}>
                  {n.url ? (
                    <a href={n.url} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:text-sky-200 underline underline-offset-2">{n.label}</a>
                  ) : (
                    <span className="text-slate-300">{n.label}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    ))}

    <button
      type="button"
      onClick={onQuayLai}
      className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-bold text-base active:scale-[0.98]"
    >
      ← Quay lại Trang chính
    </button>
  </div>
);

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
