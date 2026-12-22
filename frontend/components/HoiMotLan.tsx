import React, { useEffect, useState } from 'react';
import { BirthDateSelector } from './BirthDateSelector';
import { convertLunar2Solar, convertSolar2Lunar } from '../services/lunarCalendar';
import { upsertUserDossier, getActiveDossier, setActiveDossierName } from '../services/dossierService';

/**
 * Hỏi tên, nam/nữ, ngày giờ sinh MỘT LẦN, lưu vào hồ sơ của người dùng.
 * Mọi mục xem (Tử Vi, Thần số, Hợp duyên, La bàn...) đều đọc chung hồ sơ này.
 */

export const GIO_SINH = [
  'Tý (23h00 - 01h00)', 'Sửu (01h00 - 03h00)', 'Dần (03h00 - 05h00)', 'Mão (05h00 - 07h00)',
  'Thìn (07h00 - 09h00)', 'Tỵ (09h00 - 11h00)', 'Ngọ (11h00 - 13h00)', 'Mùi (13h00 - 15h00)',
  'Thân (15h00 - 17h00)', 'Dậu (17h00 - 19h00)', 'Tuất (19h00 - 21h00)', 'Hợi (21h00 - 23h00)',
];

/** Đã có đủ tên và ngày sinh để các mục xem dùng chưa */
export function daCoNgaySinh(): boolean {
  try {
    const hs = getActiveDossier();
    return !!(hs && hs.fullName?.trim() && hs.birthDate);
  } catch {
    return false;
  }
}

interface HoiMotLanProps {
  /** Câu mở đầu, ví dụ lý do cần hỏi */
  loiDau?: string;
  onXong: () => void;
  onDeSau: () => void;
}

export const HoiMotLan: React.FC<HoiMotLanProps> = ({ loiDau, onXong, onDeSau }) => {
  const cu = (() => { try { return getActiveDossier(); } catch { return null; } })();
  const [ten, setTen] = useState(cu?.fullName || '');
  const [gioi, setGioi] = useState<'nam' | 'nu' | ''>(cu?.gender || '');
  const [lich, setLich] = useState<'duong' | 'am'>('duong');
  const p = (cu?.birthDate || '').split('-').map((x) => parseInt(x, 10));
  const [ngay, setNgay] = useState(p.length === 3 ? p[2] : 0);
  const [thang, setThang] = useState(p.length === 3 ? p[1] : 0);
  const [nam, setNam] = useState(p.length === 3 ? p[0] : 0);
  const [thangNhuan, setThangNhuan] = useState(false);
  const [gio, setGio] = useState(cu?.birthHour || '');
  const [loi, setLoi] = useState('');

  // Khóa cuộn trang nền khi khung đang mở, trả lại đúng như cũ khi đóng
  useEffect(() => {
    const cuCu = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = cuCu; };
  }, []);

  const luu = () => {
    const tenGon = ten.trim();
    if (!tenGon) return setLoi('Bạn cho thầy biết tên gọi nhé.');
    if (!gioi) return setLoi('Bạn chọn Nam hay Nữ nhé.');
    if (!ngay || !thang || !nam) return setLoi('Bạn chọn đủ ngày, tháng, năm sinh nhé.');

    let d = ngay, m = thang, y = nam;
    if (lich === 'am') {
      const doi = convertLunar2Solar(ngay, thang, nam, thangNhuan);
      if (!doi.day) return setLoi('Ngày âm lịch này không có, bạn xem lại giúp thầy.');
      d = doi.day; m = doi.month; y = doi.year;
    }
    const amLich = convertSolar2Lunar(d, m, y);
    const ngayDuong = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

    upsertUserDossier({
      fullName: tenGon,
      gender: gioi,
      birthDate: ngayDuong,
      lunarDate: `${amLich.lunarDay}/${amLich.lunarMonth}/${amLich.lunarYear}${amLich.isLeap ? ' (nhuận)' : ''}`,
      canChiYear: amLich.canChiYear,
      menhNguHanh: amLich.napAm,
      birthHour: gio || undefined,
    });
    setActiveDossierName(tenGon);
    onXong();
  };

  const nutGioi = (g: 'nam' | 'nu', nhan: string) => (
    <button
      type="button"
      onClick={() => setGioi(g)}
      className={`flex-1 py-3 rounded-xl text-base font-semibold border transition ${
        gioi === g ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-950 text-slate-300 border-slate-700'
      }`}
    >
      {nhan}
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-sm flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hoi-mot-lan-tieu-de"
      // Giữ phím bấm trong khung này, không để phần nào phía dưới bắt nhầm (nhất là phím cách)
      onKeyDown={(e) => e.stopPropagation()}
      onKeyUp={(e) => e.stopPropagation()}
    >
      <div className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain bg-slate-900 border-t-2 sm:border-2 border-amber-400/60 rounded-t-3xl sm:rounded-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4">
        <div>
          <h2 id="hoi-mot-lan-tieu-de" className="font-mystic text-xl font-bold text-amber-300">Bạn tên là gì?</h2>
          <p className="text-sm text-slate-300 mt-1 leading-relaxed">
            {loiDau || 'Cho thầy biết tên và ngày sinh, mục nào thầy cũng dùng chung, không phải khai lại.'}
          </p>
        </div>

        <div>
          <label htmlFor="hml-ten" className="block text-sm font-semibold text-slate-200 mb-1.5">Tên gọi</label>
          <input
            id="hml-ten"
            type="text"
            inputMode="text"
            value={ten}
            onChange={(e) => setTen(e.target.value)}
            onBlur={() => setTen((t) => t.replace(/\s+/g, ' ').trimStart())}
            placeholder="Ví dụ: Lan, Minh Tuấn..."
            autoComplete="name"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-3 text-base text-slate-100 placeholder-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <span className="block text-sm font-semibold text-slate-200 mb-1.5">Bạn là</span>
          <div className="flex gap-3">{nutGioi('nam', 'Nam')}{nutGioi('nu', 'Nữ')}</div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-semibold text-slate-200">Ngày sinh</span>
            <div className="flex rounded-lg overflow-hidden border border-slate-700 text-[13px]">
              <button type="button" onClick={() => setLich('duong')} className={`px-3 py-1 ${lich === 'duong' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'}`}>Dương lịch</button>
              <button type="button" onClick={() => setLich('am')} className={`px-3 py-1 ${lich === 'am' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'}`}>Âm lịch</button>
            </div>
          </div>
          <BirthDateSelector
            day={ngay}
            month={thang}
            year={nam}
            isLunar={lich === 'am'}
            allowEmpty
            showCalendarPicker={false}
            onChange={(d, m, y) => { setNgay(d); setThang(m); setNam(y); }}
          />
          {lich === 'am' && (
            <label className="mt-2 flex items-center gap-2 text-[13px] text-slate-300">
              <input type="checkbox" checked={thangNhuan} onChange={(e) => setThangNhuan(e.target.checked)} />
              Tháng nhuận
            </label>
          )}
        </div>

        <div>
          <label htmlFor="hml-gio" className="block text-sm font-semibold text-slate-200 mb-1.5">Giờ sinh</label>
          <select
            id="hml-gio"
            value={gio}
            onChange={(e) => setGio(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-3 text-base text-slate-100 focus:outline-none"
          >
            <option value="">Không nhớ giờ sinh</option>
            {GIO_SINH.map((g) => <option key={g} value={g}>Giờ {g}</option>)}
          </select>
          <p className="text-[12px] text-slate-500 mt-1">Không nhớ cũng được, chỉ lá số Tử Vi cần giờ sinh.</p>
        </div>

        {loi && <p className="text-sm text-rose-300" role="alert">{loi}</p>}

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onDeSau} className="px-4 py-3 rounded-xl text-slate-300 border border-slate-700 text-base">Để sau</button>
          <button type="button" onClick={luu} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-bold text-base active:scale-[0.98]">Lưu và xem</button>
        </div>
        <p className="text-[12px] text-slate-500 text-center">Thông tin lưu trên máy bạn, đổi lúc nào cũng được ở "Sổ của tôi".</p>
      </div>
    </div>
  );
};
