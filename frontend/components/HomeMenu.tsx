import React, { useEffect, useState } from 'react';
import { DivinationRecord, NavTab } from '../types';
import { getActiveDossier, getActiveDossierName } from '../services/dossierService';
import { layQueHomNay } from '../services/nhipHangNgayService';

interface HomeMenuProps {
  onNavigateTab: (tab: NavTab, subMode?: 'face' | 'palm' | 'body') => void;
  /** Sổ của tôi (lịch sử đã lưu); không truyền thì tự đọc trên máy */
  records?: DivinationRecord[];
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

/** Loại bản ghi trong Sổ của tôi ứng với từng ô trên Trang chính */
const LOAI_THEO_O: Partial<Record<NavTab, DivinationRecord['type'][]>> = {
  tuvi: ['tuvi'],
  love_match: ['love_match'],
  numerology: ['numerology'],
  compass: ['compass'],
  western: ['tarot', 'crystal'],
};

type TrangThai = { nhan: string; muc: 'xong' | 'do_dang' | 'chua' };

interface TrangThaiCacO {
  queHomNay: boolean;
  soAnh: number;
  daXem: Partial<Record<NavTab, boolean>>;
}

function docSoTrenMay(): DivinationRecord[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('thien_co_cac_records') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Đọc hồ sơ đang chọn + Sổ của tôi + nhật ký quẻ để biết ô nào đã xem */
function tinhTrangThai(records?: DivinationRecord[]): TrangThaiCacO {
  const hoSo = getActiveDossier();
  const ten = (hoSo?.fullName || getActiveDossierName() || '').trim().toLowerCase();
  const so = (records || docSoTrenMay()).filter((r) => {
    if (!ten) return true;
    if (hoSo?.id && r.dossierId === hoSo.id) return true;
    return (r.personName || '').trim().toLowerCase() === ten;
  });
  const coLoai = (loai: DivinationRecord['type']) => so.some((r) => r.type === loai);

  const soAnh = (['face', 'palm', 'body'] as const).filter((loai) => {
    const truong = loai === 'face' ? hoSo?.faceImage : loai === 'palm' ? hoSo?.palmImage : hoSo?.bodyImage;
    return !!truong || coLoai(loai);
  }).length;

  const daXem: Partial<Record<NavTab, boolean>> = {};
  for (const [tab, cacLoai] of Object.entries(LOAI_THEO_O) as [NavTab, DivinationRecord['type'][]][]) {
    daXem[tab] = cacLoai.some(coLoai);
  }
  return { queHomNay: !!layQueHomNay(), soAnh, daXem };
}

const NhanTrangThai: React.FC<{ tt: TrangThai; className?: string }> = ({ tt, className = '' }) => {
  const mau = tt.muc === 'xong'
    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
    : tt.muc === 'do_dang'
      ? 'border-amber-400/50 bg-amber-500/10 text-amber-300'
      : 'border-slate-600/60 bg-slate-800/40 text-slate-400';
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${mau} ${className}`}>
      {tt.muc === 'xong' ? '✓ ' : ''}{tt.nhan}
    </span>
  );
};

/** Trang chính: mỗi môn xem là một ô lớn, bấm là vào thẳng. */
export const HomeMenu: React.FC<HomeMenuProps> = ({ onNavigateTab, records }) => {
  const mo = (m: Muc) => onNavigateTab(m.tab, m.subMode);
  const [trangThai, setTrangThai] = useState<TrangThaiCacO>(() => tinhTrangThai(records));

  // Đồng bộ lại khi hồ sơ, Sổ của tôi hoặc quẻ hôm nay thay đổi
  useEffect(() => {
    const capNhat = () => setTrangThai(tinhTrangThai(records));
    capNhat();
    const suKien = [
      'thien_co_cac_dossier_updated',
      'thien_co_cac_active_name_changed',
      'thien_co_cac_nhat_ky_que_updated',
      'storage',
      'focus',
    ];
    suKien.forEach((ten) => window.addEventListener(ten, capNhat));
    document.addEventListener('visibilitychange', capNhat);
    return () => {
      suKien.forEach((ten) => window.removeEventListener(ten, capNhat));
      document.removeEventListener('visibilitychange', capNhat);
    };
  }, [records]);

  const ttCuaO = (tab: NavTab): TrangThai => {
    if (tab === 'iching') {
      return trangThai.queHomNay ? { nhan: 'Đã gieo hôm nay', muc: 'xong' } : { nhan: 'Hôm nay chưa gieo', muc: 'chua' };
    }
    if (tab === 'facepalm') {
      const n = trangThai.soAnh;
      return n === 3 ? { nhan: 'Đã có 3/3 ảnh', muc: 'xong' } : n > 0 ? { nhan: `Đã có ${n}/3 ảnh`, muc: 'do_dang' } : { nhan: 'Chưa xem', muc: 'chua' };
    }
    return trangThai.daXem[tab] ? { nhan: 'Đã xem', muc: 'xong' } : { nhan: 'Chưa xem', muc: 'chua' };
  };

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
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-[11.5px] font-semibold text-emerald-300/90 uppercase tracking-wide">Quẻ hôm nay</span>
              <NhanTrangThai tt={ttCuaO('iching')} />
            </span>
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
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-semibold text-amber-200">{MUC_CHINH.ten}</span>
              <NhanTrangThai tt={ttCuaO('tuvi')} />
            </span>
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
            <span className="flex items-start justify-between gap-2">
              <span className="text-[28px] leading-none" aria-hidden="true">{m.icon}</span>
              <NhanTrangThai tt={ttCuaO(m.tab)} />
            </span>
            <span className="text-base font-semibold text-slate-100">{m.ten}</span>
            <span className="text-[12.5px] text-slate-400 leading-snug">{m.moTa}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2.5">
        {MUC_PHU.map(m => {
          const tt = ttCuaO(m.tab);
          return (
            <button
              key={m.tab}
              type="button"
              onClick={() => mo(m)}
              className="flex-1 flex flex-col items-center gap-1 py-2.5 rounded-xl text-[13px] text-slate-300 border border-slate-700/70 bg-slate-900/40 active:scale-[0.98] transition"
            >
              <span><span aria-hidden="true">{m.icon}</span> {m.ten}</span>
              {tt.muc === 'xong' && <NhanTrangThai tt={tt} />}
            </button>
          );
        })}
      </div>
      <p className="pt-2 text-center">
        <button
          type="button"
          onClick={() => onNavigateTab('sources')}
          className="text-[12px] text-slate-500 hover:text-amber-300 underline underline-offset-2 decoration-slate-700"
        >
          📖 Ghi chú & Dẫn nguồn
        </button>
      </p>
    </section>
  );
};
