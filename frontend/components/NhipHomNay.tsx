import React, { useEffect, useState } from 'react';
import { Clock, Sparkles, Check, HelpCircle, CalendarDays, Quote } from 'lucide-react';
import { NavTab } from '../types';
import { getActiveDossier } from '../services/dossierService';
import {
  tinhNhipHomNay,
  layQueHomNay,
  layQueHomQuaChuaCham,
  chamUngNghiemQue,
  ThongTinNhipHomNay,
  NhatKyQueNgay,
} from '../services/nhipHangNgayService';

interface NhipHomNayProps {
  onNavigateTab: (tab: NavTab) => void;
  onOpenHoiMotLan: () => void;
}

/**
 * Tờ Lịch Âm (Hoàng Lịch) + "Nhịp hôm nay của riêng bạn" ngay đầu trang chủ:
 * - Đầu lịch: tháng/năm dương + mốc đặc biệt; tâm lịch: thứ + ngày dương thật to.
 * - Bảng âm lịch (ngày/tháng âm, tháng đủ/thiếu/nhuận) và Can Chi năm/tháng/ngày + Nạp âm ngày.
 * - Tự tính offline bằng lịch âm Hồ Ngọc Đức + Ngũ hành + 6 giờ Hoàng Đạo.
 * - Ghim gọn quẻ Kim Quy hôm nay (nếu đã gieo) hoặc nhắc nhẹ khi chưa gieo.
 * - Hỏi 1 chạm "Quẻ hôm qua có ứng không?" khi hôm qua có gieo quẻ.
 */
export const NhipHomNay: React.FC<NhipHomNayProps> = ({ onNavigateTab, onOpenHoiMotLan }) => {
  const napDuLieu = () => {
    let hoSo: { fullName?: string; menhNguHanh?: string } | null = null;
    try {
      const active = getActiveDossier();
      if (active) hoSo = { fullName: active.fullName, menhNguHanh: active.menhNguHanh };
    } catch {}
    const bayGio = new Date();
    return {
      nhip: tinhNhipHomNay(bayGio, hoSo),
      queHomNay: layQueHomNay(bayGio),
      queHomQua: layQueHomQuaChuaCham(bayGio),
    };
  };

  const [state, setState] = useState<{
    nhip: ThongTinNhipHomNay;
    queHomNay: NhatKyQueNgay | null;
    queHomQua: NhatKyQueNgay | null;
  }>(napDuLieu);

  const [loiPhanHoiCham, setLoiPhanHoiCham] = useState<string | null>(null);

  useEffect(() => {
    const dongBo = () => setState(napDuLieu());
    window.addEventListener('thien_co_cac_dossier_updated', dongBo);
    window.addEventListener('thien_co_cac_active_name_changed', dongBo);
    window.addEventListener('thien_co_cac_nhat_ky_que_updated', dongBo);
    return () => {
      window.removeEventListener('thien_co_cac_dossier_updated', dongBo);
      window.removeEventListener('thien_co_cac_active_name_changed', dongBo);
      window.removeEventListener('thien_co_cac_nhat_ky_que_updated', dongBo);
    };
  }, []);

  const xuLyCham = (ketQua: 'co' | 'chua') => {
    if (!state.queHomQua) return;
    chamUngNghiemQue(state.queHomQua.ngay, ketQua);
    setLoiPhanHoiCham(
      ketQua === 'co'
        ? 'Thầy đã ghi nhớ vào sổ, cảm ơn bạn đã chiêm nghiệm cùng thầy.'
        : 'Không sao đâu, lời quẻ để tham khảo cho nhẹ lòng. Chúc hôm nay của bạn xuôi chèo mát mái nhé!'
    );
  };

  const { nhip, queHomNay, queHomQua } = state;
  const lich = nhip.toLich;
  const gioDangChon = new Set(nhip.haiGioTot.map((g) => g.chi));
  const cauDauNgay = nhip.mocDacBiet
    ? nhip.mocDacBiet.nhan
    : lich.tietKhi
    ? `Đang tiết ${lich.tietKhi} · chúc bạn một ngày an lành`
    : 'Chúc bạn một ngày an lành';

  return (
    <section
      aria-label="Lịch âm và nhịp hôm nay của bạn"
      className="relative overflow-hidden rounded-3xl border border-amber-500/50 shadow-xl shadow-black/50 bg-slate-950 bg-cover bg-center"
      style={{ backgroundImage: `url('${nhip.anhNenLich}')` }}
    >
      {/* Lớp phủ dịu: giữ 8 ảnh nền cổ phong tươi sáng nổi bật mà chữ vàng/trắng vẫn sắc nét trên nền trời sáng */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-slate-950/30 via-slate-950/32 to-slate-950/50" />
      <div aria-hidden="true" className="absolute inset-3 rounded-[20px] border border-amber-300/30 pointer-events-none" />

      <div className="relative px-4 pt-4 pb-4 sm:px-6 space-y-3.5 text-[#f5ead0]">
        {/* ĐẦU LỊCH: tháng & năm dương lịch + mốc đặc biệt */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-amber-200">
            <CalendarDays className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-mystic text-[15px] font-semibold tracking-wide">
              Tháng {lich.thangDuong} · {lich.namDuong}
            </span>
          </div>
          {(nhip.mocDacBiet || lich.tietKhi) && (
            <span className="px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold bg-amber-500/25 border border-amber-300/60 text-amber-100 backdrop-blur-sm">
              ✨ {nhip.mocDacBiet ? nhip.mocDacBiet.nhan : `Tiết ${lich.tietKhi}`}
            </span>
          )}
        </div>

        {/* TÂM LỊCH: thứ + ngày dương thật to */}
        <div className="text-center pt-1">
          <p className="text-[13px] uppercase tracking-[0.3em] text-amber-100 font-semibold drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">{lich.thu}</p>
          <p
            className="font-mystic font-bold leading-none text-[88px] sm:text-[104px] text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-600 drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
            aria-label={`Ngày ${lich.ngayDuong} tháng ${lich.thangDuong} năm ${lich.namDuong}`}
          >
            {lich.ngayDuong}
          </p>
          <p className="mt-1 text-[13px] text-amber-50 italic drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">{cauDauNgay}</p>
        </div>

        <div aria-hidden="true" className="flex items-center gap-2 text-amber-400/70">
          <span className="flex-1 h-px bg-gradient-to-r from-transparent to-amber-400/60" />
          <span className="text-sm">☯</span>
          <span className="flex-1 h-px bg-gradient-to-l from-transparent to-amber-400/60" />
        </div>

        {/* BẢNG ÂM LỊCH & CAN CHI ĐỐI XỨNG */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-slate-950/28 border border-amber-400/45 p-3 text-center backdrop-blur-[1px] shadow-[inset_0_1px_0_rgba(255,235,180,0.12)]">
            <p className="text-[11px] uppercase tracking-widest text-amber-200 font-semibold drop-shadow">Âm lịch</p>
            <p className="font-mystic font-bold text-[46px] leading-tight text-amber-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">{lich.ngayAm}</p>
            <p className="text-[13px] font-semibold text-amber-50 drop-shadow">
              {lich.tenThangAm}{lich.thangNhuan ? ' (nhuận)' : ''}
            </p>
            <p className="text-[11.5px] text-amber-100/85 drop-shadow">
              Tháng {lich.thangDu ? 'đủ' : 'thiếu'} · năm {lich.namAm}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950/28 border border-amber-400/45 p-3 backdrop-blur-[1px] shadow-[inset_0_1px_0_rgba(255,235,180,0.12)]">
            <p className="text-[11px] uppercase tracking-widest text-amber-200 font-semibold text-center mb-1.5 drop-shadow">Can Chi</p>
            <dl className="space-y-1 text-[13px] drop-shadow">
              <div className="flex justify-between gap-2"><dt className="text-amber-100/85">Năm</dt><dd className="font-semibold text-amber-50">{lich.canChiNam}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-amber-100/85">Tháng</dt><dd className="font-semibold text-amber-50">{lich.canChiThang}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-amber-100/85">Ngày</dt><dd className="font-semibold text-amber-200">{lich.canChiNgay}</dd></div>
            </dl>
            {lich.napAmNgay && (
              <p className="mt-1.5 pt-1.5 border-t border-amber-400/30 text-[11.5px] text-center text-amber-50/90 drop-shadow">
                Ngày hành {nhip.hanhNgay} · {lich.napAmNgay}
              </p>
            )}
          </div>
        </div>

        {/* CÂU HAY MỖI NGÀY (Phật giáo · Nho giáo · Đạo giáo · Ca dao - Tục ngữ) */}
        {nhip.cauHayMoiNgay && (
          <div className="rounded-2xl bg-amber-950/25 border border-amber-300/40 px-3.5 py-2.5 backdrop-blur-[1px] shadow-[inset_0_1px_0_rgba(255,235,180,0.12)]">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200 drop-shadow">
                <Quote className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                Lời hay hôm nay
              </span>
              <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-300/40 text-amber-100">
                {nhip.cauHayMoiNgay.nhom}
              </span>
            </div>
            <p className="text-[13.5px] italic text-amber-50 leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              “{nhip.cauHayMoiNgay.noiDung}”
            </p>
            <p className="mt-1 text-right text-[11.5px] text-amber-200/90 font-medium drop-shadow">
              — {nhip.cauHayMoiNgay.nguon}
            </p>
          </div>
        )}

        {/* GIỜ HOÀNG ĐẠO */}
        <div className="rounded-2xl bg-slate-950/28 border border-emerald-400/35 p-3 backdrop-blur-[1px] shadow-[inset_0_1px_0_rgba(167,243,208,0.1)]">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-emerald-200 mb-2 drop-shadow">
            <Clock className="w-3.5 h-3.5 shrink-0 text-emerald-300" /> Giờ Hoàng Đạo hôm nay
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {nhip.tatCaGioHoangDao.map((g) => (
              <div
                key={g.chi}
                className={`rounded-xl px-1.5 py-1.5 text-center border ${
                  gioDangChon.has(g.chi)
                    ? 'bg-emerald-600/30 border-emerald-300/70 text-emerald-50 shadow-sm'
                    : 'bg-slate-950/35 border-slate-500/40 text-slate-100'
                }`}
              >
                <span className="block text-[13px] font-semibold drop-shadow">{g.chi}</span>
                <span className="block text-[11.5px] opacity-90 drop-shadow">{g.khung}</span>
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-[11.5px] text-emerald-100/85 drop-shadow">Ô sáng là giờ tốt gần nhất, dễ dùng trong ngày.</p>
        </div>

        {/* NHỊP MỆNH HÔM NAY */}
        <div className="space-y-1.5 text-[13.5px] leading-relaxed">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-slate-50 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              <span className="text-amber-300 font-semibold">
                {nhip.tenNguoiDung ? `Riêng cho ${nhip.tenNguoiDung}: ` : 'Nhịp ngày: '}
              </span>
              <span>{nhip.dongMenh}</span>
              <span className="text-amber-100/90"> • Hợp màu {nhip.goiYMau}</span>
            </p>
            {!nhip.hanhMenh && (
              <button
                type="button"
                onClick={onOpenHoiMotLan}
                className="text-[12.5px] font-semibold text-amber-300 underline underline-offset-4 hover:text-amber-200"
              >
                Thêm ngày sinh
              </button>
            )}
          </div>

          <p className="text-amber-50 bg-slate-950/35 border border-amber-400/35 rounded-xl px-3 py-2 text-[13px] backdrop-blur-[1px] drop-shadow">
            {nhip.loiNhac}
          </p>
        </div>

      {/* Trạng thái quẻ Kim Quy hôm nay */}
      <button
        type="button"
        onClick={() => onNavigateTab('iching')}
        className="w-full flex items-center justify-between gap-3 px-3 py-3 rounded-xl text-left bg-emerald-950/45 hover:bg-emerald-900/55 border border-emerald-400/50 transition active:scale-[0.99] backdrop-blur-[1px]"
      >
        <div className="min-w-0">
          {queHomNay ? (
            <>
              <span className="block text-[11px] font-semibold text-emerald-300 uppercase tracking-wide">
                Quẻ Kim Quy hôm nay ({queHomNay.thoiGianGieo})
              </span>
              <span className="block text-[13.5px] font-semibold text-emerald-100 truncate">
                {queHomNay.tenQue} — <span className="font-normal text-emerald-200/80">{queHomNay.yNgan}</span>
              </span>
            </>
          ) : (
            <span className="flex items-center gap-1.5 text-[13px] text-emerald-200 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              {nhip.mocDacBiet?.loai === 'mung_mot'
                ? 'Hôm nay Mùng 1 — bấm gieo quẻ Kim Quy cho tháng mới'
                : nhip.mocDacBiet?.loai === 'ram'
                ? 'Hôm nay ngày Rằm — bấm gieo quẻ Kim Quy cho nửa tháng tới'
                : 'Hôm nay bạn chưa gieo quẻ Kim Quy — chạm để gieo ngay'}
            </span>
          )}
        </div>
        <span className="shrink-0 text-[12px] font-semibold text-emerald-300">
          {queHomNay ? 'Xem thêm →' : 'Gieo quẻ →'}
        </span>
      </button>

      {/* Dòng 1 chạm chấm ứng nghiệm quẻ hôm qua */}
      {queHomQua && !loiPhanHoiCham && (
        <div className="pt-2 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12.5px] text-slate-100 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              Quẻ hôm qua (<strong className="text-amber-200">{queHomQua.tenQue}</strong>) có ứng với bạn không?
            </span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => xuLyCham('co')}
              className="px-3 py-1 rounded-lg text-[12px] font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 flex items-center gap-1 active:scale-95"
            >
              <Check className="w-3 h-3" /> Có ứng
            </button>
            <button
              type="button"
              onClick={() => xuLyCham('chua')}
              className="px-3 py-1 rounded-lg text-[12px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 active:scale-95"
            >
              Chưa thấy
            </button>
          </div>
        </div>
      )}

      {loiPhanHoiCham && (
        <p className="pt-2 border-t border-slate-800/80 text-[12.5px] text-emerald-300">
          {loiPhanHoiCham}
        </p>
      )}
      </div>
    </section>
  );
};
