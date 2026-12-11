import React from 'react';
import { NavTab } from '../types';

interface HomeMenuProps {
  onNavigateTab: (tab: NavTab, subMode?: 'face' | 'palm' | 'body') => void;
}

type Muc = { tab: NavTab; icon: string; ten: string; moTa: string; subMode?: 'face' | 'palm' | 'body' };

const MUC_HANG_NGAY: Muc = { tab: 'iching', icon: '🐢', ten: 'Kim Quy chỉ lối', moTa: 'Hôm nay nên làm gì? Xoa mai rùa sáu lần, rùa thần chỉ cho một quẻ' };
const MUC_CHINH: Muc = { tab: 'tuvi', icon: '📜', ten: 'Xem lá số Tử Vi', moTa: 'Thầy xem cả đời cho bạn theo ngày giờ sinh' };
const CAC_MUC: Muc[] = [
  { tab: 'facepalm', icon: '✋', ten: 'Chỉ tay, tướng mặt', moTa: 'Chụp một tấm ảnh là xem được', subMode: 'palm' },
  { tab: 'love_match', icon: '💞', ten: 'Hợp duyên', moTa: 'Hai người có hợp nhau không' },
  { tab: 'numerology', icon: '🔢', ten: 'Thần số học', moTa: 'Con số ẩn trong ngày sinh' },
];
const MUC_PHU: Muc[] = [
  { tab: 'compass', icon: '🧭', ten: 'La bàn phong thủy', moTa: '' },
  { tab: 'western', icon: '🃏', ten: 'Bài Tarot', moTa: '' },
];

/** Trang chính: mỗi môn xem là một ô lớn, bấm là vào thẳng. */
export const HomeMenu: React.FC<HomeMenuProps> = ({ onNavigateTab }) => {
  const mo = (m: Muc) => onNavigateTab(m.tab, m.subMode);
  return (
    <section aria-labelledby="home-menu-title" className="space-y-3">
      <h2 id="home-menu-title" className="text-[17px] font-semibold text-slate-100 px-0.5">Bạn muốn xem gì?</h2>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => mo(MUC_HANG_NGAY)}
          className="col-span-2 flex items-center gap-4 p-4 rounded-2xl text-left bg-gradient-to-br from-emerald-900/70 via-teal-950/80 to-slate-950 border border-emerald-500/50 shadow-lg shadow-emerald-900/30 active:scale-[0.98] transition"
        >
          <span className="text-[40px] leading-none" aria-hidden="true">{MUC_HANG_NGAY.icon}</span>
          <span>
            <span className="block text-[11.5px] font-semibold text-emerald-300/90 uppercase tracking-wide">Quẻ hôm nay</span>
            <span className="block text-lg font-semibold text-emerald-100">{MUC_HANG_NGAY.ten}</span>
            <span className="block text-[13px] text-emerald-100/70 leading-snug">{MUC_HANG_NGAY.moTa}</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => mo(MUC_CHINH)}
          className="col-span-2 flex items-center gap-3.5 p-4 rounded-2xl text-left bg-gradient-to-br from-amber-900/70 to-amber-950/80 border border-amber-600/50 active:scale-[0.98] transition"
        >
          <span className="text-3xl" aria-hidden="true">{MUC_CHINH.icon}</span>
          <span>
            <span className="block text-lg font-semibold text-amber-200">{MUC_CHINH.ten}</span>
            <span className="block text-[13px] text-amber-100/70 leading-snug">{MUC_CHINH.moTa}</span>
          </span>
        </button>
        {CAC_MUC.map((m, i) => (
          <button
            key={m.tab}
            type="button"
            onClick={() => mo(m)}
            className={`${i === CAC_MUC.length - 1 && CAC_MUC.length % 2 === 1 ? 'col-span-2 ' : ''}flex flex-col gap-1.5 min-h-[112px] p-4 rounded-2xl text-left bg-slate-900/80 border border-slate-700/70 active:scale-[0.98] transition`}
          >
            <span className="text-[28px] leading-none" aria-hidden="true">{m.icon}</span>
            <span className="text-base font-semibold text-slate-100">{m.ten}</span>
            <span className="text-[12.5px] text-slate-400 leading-snug">{m.moTa}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2.5">
        {MUC_PHU.map(m => (
          <button
            key={m.tab}
            type="button"
            onClick={() => mo(m)}
            className="flex-1 py-2.5 rounded-xl text-[13px] text-slate-300 border border-slate-700/70 bg-slate-900/40 active:scale-[0.98] transition"
          >
            <span aria-hidden="true">{m.icon}</span> {m.ten}
          </button>
        ))}
      </div>
      <p className="pt-2 text-center text-[11.5px] text-slate-500">Lời xem chỉ để tham khảo và tự chiêm nghiệm.</p>
    </section>
  );
};
