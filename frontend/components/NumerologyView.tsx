import { BirthDateSelector } from './BirthDateSelector';
import React, { useState, useEffect, useRef } from 'react';
import { cuonToi } from '../services/cuonToi';
import { TimHieuThem } from './NguonThamKhao';
import { NumerologyReport } from '../types';
import { generateNumerologyReport } from '../services/numerologyService';
import { analyzeNumerologyWithGemini } from '../services/geminiService';
import { 
  upsertUserDossier, 
  getActiveDossierName, 
  getActiveDossier,
  getUserDossiers,
  nenGhiDeTen
} from '../services/dossierService';
import { 
  Sparkles, 
  Loader2, 
  Binary, 
  Calendar, 
  User, 
  Layers, 
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Check
} from 'lucide-react';

interface NumerologyProps {
  onSaveResult: (record: { 
    title: string; 
    summary: string; 
    fullContent: string; 
    type: 'numerology';
    personName?: string;
  }) => void;
}

export const NumerologyView: React.FC<NumerologyProps> = ({ onSaveResult }) => {
  const [fullName, setFullName] = useState(() => {
    try {
      const active = getActiveDossier();
      if (active?.fullName?.trim()) return active.fullName.trim();
      const saved = localStorage.getItem('thien_co_cac_user_name');
      if (saved && saved.trim()) return saved.trim();
    } catch {}
    return '';
  });
  const [birthDate, setBirthDate] = useState(() => {
    try {
      const active = getActiveDossier();
      if (active?.birthDate) return active.birthDate;
    } catch {}
    return '1998-08-18';
  });
  const [report, setReport] = useState<NumerologyReport | null>(null);
  const [aiReading, setAiReading] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const ketQuaRef = useRef<HTMLDivElement | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isDossierSynced, setIsDossierSynced] = useState<boolean>(false);
  const oTenRef = useRef<HTMLInputElement | null>(null);

  // Tự động đồng bộ với hồ sơ đang kích hoạt (Lấy từ Tử Vi hoặc Sổ hồ sơ)
  const syncFromDossier = (targetName?: string) => {
    const activeName = (targetName || getActiveDossierName()).trim();
    const allDossiers = getUserDossiers();
    const matched = allDossiers.find(d => d.fullName.trim().toLowerCase() === activeName.toLowerCase());

    if (matched) {
      setIsDossierSynced(true);
      setFullName(prev => (nenGhiDeTen(prev, matched.fullName, oTenRef.current) ? matched.fullName : prev));
      if (matched.birthDate) {
        setBirthDate(matched.birthDate);
        // TỰ ĐỘNG TÍNH TOÁN BẢN ĐỒ THẦN SỐ HỌC NGAY TỨC KHẮC
        try {
          const generated = generateNumerologyReport(matched.fullName, matched.birthDate);
          setReport(generated);
        } catch (e) {
          console.warn("Could not auto-generate numerology:", e);
        }
      } else {
        setBirthDate('');
        setReport(null);
      }
    } else if (activeName) {
      setIsDossierSynced(false);
      setFullName(prev => (nenGhiDeTen(prev, activeName, oTenRef.current) ? activeName : prev));
    }
  };

  useEffect(() => {
    // Chạy đồng bộ ngay lập tức khi vào tab
    syncFromDossier();

    const handleActiveChange = (e: any) => {
      const name = typeof e.detail === 'string' ? e.detail : e.detail?.name;
      syncFromDossier(name);
    };

    const handleDossierUpdate = () => {
      syncFromDossier();
    };

    window.addEventListener('thien_co_cac_active_name_changed', handleActiveChange);
    window.addEventListener('thien_co_cac_dossier_updated', handleDossierUpdate);
    return () => {
      window.removeEventListener('thien_co_cac_active_name_changed', handleActiveChange);
      window.removeEventListener('thien_co_cac_dossier_updated', handleDossierUpdate);
    };
  }, []);

  // Đang gõ: chỉ đổi chữ trên ô (giữ dấu cách). Rời ô mới gọn tên, lưu hồ sơ và tính lại.
  const handleNameChange = (val: string) => {
    setFullName(val);
  };
  const luuTen = () => {
    const ten = fullName.replace(/\s+/g, ' ').trim();
    if (ten !== fullName) setFullName(ten);
    if (!ten) return;
    upsertUserDossier({ fullName: ten, ...(birthDate ? { birthDate } : {}) });
    if (birthDate) {
      try {
        setReport(generateNumerologyReport(ten, birthDate));
      } catch (e) {}
    }
  };

  const handleBirthDateChange = (val: string) => {
    setBirthDate(val);
    if (val && fullName.trim()) {
      upsertUserDossier({ fullName: fullName.trim(), birthDate: val });
      try {
        const generated = generateNumerologyReport(fullName.trim(), val);
        setReport(generated);
      } catch (e) {}
    }
  };

  // Xử lý tính toán và luận giải AI
  const handleCalculate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!birthDate) return;
    setLoading(true);
    setAiReading(null);

    // Tự động lưu ngay vào hồ sơ đương số
    const tenGon = fullName.replace(/\s+/g, ' ').trim();
    upsertUserDossier({
      fullName: tenGon,
      birthDate
    });

    // Tính toán theo trường phái Pythagoras
    const generated = generateNumerologyReport(tenGon, birthDate);
    setReport(generated);
    cuonToi(ketQuaRef);

    // Gọi Gemini phân tích chuyên sâu
    const analysis = await analyzeNumerologyWithGemini(generated);
    setAiReading(analysis);
    setLoading(false);

    // TỰ ĐỘNG LƯU VÀO SỔ TAY VẬN MỆNH (AUTO-SAVE 100%)
    onSaveResult({
      title: `Nhà Tiên Tri Thần Số Học: ${generated.fullName} (Số Chủ Đạo ${generated.isMaster22 ? '22/4' : generated.lifePathNumber})`,
      personName: generated.fullName,
      summary: `Số Chủ Đạo: ${generated.isMaster22 ? '22/4' : generated.lifePathNumber} • Số Linh Hồn: ${generated.soulUrgeNumber} • Năm Cá Nhân: ${generated.personalYear}`,
      fullContent: analysis,
      type: 'numerology'
    });
    setSavedSuccess(true);
  };

  return (
    <div className="space-y-6">
      {/* Banner giới thiệu Thần Số Học Pythagoras */}
      <div className="bg-gradient-to-r from-indigo-950/80 via-slate-900 to-purple-950/80 border-2 border-indigo-400/50 rounded-3xl p-5 sm:p-7 shadow-2xl relative overflow-hidden backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-4 border-b border-indigo-500/30">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
              <Binary className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">🔢</span>
                <h2 className="font-mystic font-bold text-lg sm:text-xl text-indigo-300">
                  Thần số học
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Xem con số ẩn trong ngày sinh của bạn: <strong className="text-indigo-200">Con số chủ đạo</strong>, <strong className="text-purple-200">Số linh hồn</strong>, <strong className="text-cyan-200">Năm cá nhân</strong> và <strong className="text-amber-200">4 đỉnh cao cuộc đời</strong>.
              </p>
            </div>
          </div>


        </div>

        {/* Thanh Chỉ Báo Trạng Thái Đồng Bộ Hồ Sơ Đương Số */}
        <div className="mt-4 p-3.5 rounded-2xl bg-slate-950/80 border border-indigo-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/50 flex items-center justify-center text-indigo-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-100">
                  Người xem: <strong className="text-indigo-300 font-extrabold">{fullName}</strong>
                </span>
                {isDossierSynced && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 flex items-center gap-1">
                    <Check className="w-2.5 h-2.5 text-emerald-400" />
                    <span>Đã tự động nạp từ Hồ sơ / Tử Vi</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {birthDate
                  ? `Ngày sinh ${birthDate} đã được đồng bộ tự động. Bạn có thể sửa đổi bên dưới nếu cần.`
                  : '⚠️ Hồ sơ này chưa có ngày sinh dương lịch. Chọn ngày sinh để thầy tính số cho bạn nhé!'}
              </p>
            </div>
          </div>

          {birthDate && (
            <div className="flex items-center gap-1.5 text-xs text-amber-300 font-bold px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Dương lịch: {birthDate}</span>
            </div>
          )}
        </div>

        {/* CẢNH BÁO NẾU THIẾU NGÀY SINH */}
        {!birthDate && (
          <div className="mt-3 p-3.5 rounded-2xl bg-amber-500/15 border-2 border-amber-400 text-amber-200 flex items-start gap-2.5 animate-pulse">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-xs sm:text-sm text-amber-300">
                Cần bổ sung Ngày sinh Dương lịch cho hồ sơ "{fullName}"
              </h4>
              <p className="text-xs text-slate-300 mt-0.5">
                Thần số học đọc vận của bạn qua ngày tháng năm sinh. Chọn ngày sinh ở ô bên dưới, app tự ghi vào hồ sơ và tính ngay.
              </p>
            </div>
          </div>
        )}

        {/* Form nhập Họ tên và Ngày sinh */}
        <form onSubmit={handleCalculate} className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-indigo-200 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-indigo-400" />
              <span>Họ và tên đầy đủ:</span>
            </label>
            <input
              type="text"
              required
              ref={oTenRef}
              value={fullName}
              onChange={(e) => handleNameChange(e.target.value)}
              onBlur={luuTen}
              placeholder="Ví dụ: Nguyễn Văn An"
              className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-400 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-400"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-indigo-200 mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              <span>Ngày sinh (dương lịch):</span>
              {!birthDate && <span className="text-rose-400 font-bold">* (Cần bổ sung)</span>}
            </label>
            <BirthDateSelector
              day={(() => {
                const p = (birthDate || '').split('-');
                return p.length === 3 ? parseInt(p[2], 10) || 1 : 10;
              })()}
              month={(() => {
                const p = (birthDate || '').split('-');
                return p.length === 3 ? parseInt(p[1], 10) || 1 : 10;
              })()}
              year={(() => {
                const p = (birthDate || '').split('-');
                return p.length === 3 ? parseInt(p[0], 10) || 1990 : 1984;
              })()}
              onChange={(d, m, y) => {
                const val = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                handleBirthDateChange(val);
              }}
              theme="indigo"
              compact={true}
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={loading || !birthDate}
              className="w-full py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm bg-gradient-to-r from-indigo-500 via-purple-600 to-indigo-600 hover:from-indigo-400 hover:to-purple-500 text-white flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/30 active:scale-95 transition disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang tính các con số...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{report ? 'Nhờ thầy bình giải' : 'Tính số cho tôi'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* KẾT QUẢ THẦN SỐ HỌC */}
      <div ref={ketQuaRef} className="scroll-mt-20" />
      {loading && (
        <p className="text-center text-base text-indigo-200 font-semibold flex items-center justify-center gap-2" role="status">
          <Loader2 className="w-5 h-5 animate-spin" /> Thầy đang xem các con số...
        </p>
      )}
      {report && (
        <div className="space-y-6">
          {/* BANNER 4 CHỈ SỐ CỐT LÕI */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* 1. Con số chủ đạo */}
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 border-2 border-indigo-400/60 shadow-xl relative overflow-hidden flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-indigo-300 font-bold mb-2">
                <span>Con số chủ đạo</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/40">Đường đời</span>
              </div>
              <div className="flex items-baseline gap-2 my-2">
                <span className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 font-mystic">
                  {report.isMaster22 ? '22/4' : report.lifePathNumber}
                </span>
                {report.isMaster22 && (
                  <span className="text-[11px] text-amber-300 font-bold">Số đặc biệt</span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 line-clamp-2">
                {report.summaryBrief}
              </p>
            </div>

            {/* 2. Con số Linh hồn */}
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-950/80 border border-purple-500/40 shadow-xl flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-purple-300 font-bold mb-2">
                <span>Số linh hồn</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-400/40">Điều bạn khao khát</span>
              </div>
              <div className="my-2">
                <span className="text-3xl sm:text-4xl font-extrabold text-purple-300 font-mystic">
                  {report.soulUrgeNumber}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Điều bạn thật lòng mong muốn, thứ thúc bạn bước tới.
              </p>
            </div>

            {/* 3. Con số Sứ mệnh */}
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-950/80 border border-cyan-500/40 shadow-xl flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-cyan-300 font-bold mb-2">
                <span>Số sứ mệnh</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">Việc đời giao cho bạn</span>
              </div>
              <div className="my-2">
                <span className="text-3xl sm:text-4xl font-extrabold text-cyan-300 font-mystic">
                  {report.destinyNumber}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Việc bạn sinh ra để làm, và cái tài trời cho bạn.
              </p>
            </div>

            {/* 4. Năm Cá Nhân */}
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-950/80 border border-emerald-500/40 shadow-xl flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-emerald-300 font-bold mb-2">
                <span>NĂM CÁ NHÂN {report.currentCalendarYear}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">Năm nay của bạn</span>
              </div>
              <div className="my-2">
                <span className="text-3xl sm:text-4xl font-extrabold text-emerald-300 font-mystic">
                  Số {report.personalYear}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Tần số rung động năng lượng của chu kỳ 9 năm trong năm {report.currentCalendarYear}.
              </p>
            </div>
          </div>

          {/* CHỈ SỐ NHÂN CÁCH & THÁI ĐỘ + TỪ KHÓA BẢN MỆNH */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-700">
                <span className="text-[11px] text-slate-400 block">Người ngoài nhìn bạn ra sao:</span>
                <span className="text-lg font-bold text-purple-300 font-mystic">Số {report.personalityNumber}</span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-700">
                <span className="text-[11px] text-slate-400 block">Bạn đón chuyện đời thế nào:</span>
                <span className="text-lg font-bold text-amber-300 font-mystic">Số {report.attitudeNumber}</span>
              </div>
            </div>

            {/* Tags từ khóa */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-slate-400 font-semibold mr-1">Cốt lõi:</span>
              {report.coreKeywords.map((kw, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>

          {/* 4 ĐỈNH CAO KIM TỰ THÁP CUỘC ĐỜI */}
          <TimHieuThem title="Tìm hiểu thêm: 4 đỉnh cao cuộc đời">
            <div className="bg-slate-900/80 border border-amber-500/30 rounded-3xl p-5 sm:p-6 shadow-xl">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-amber-400" />
                  <h3 className="font-mystic font-bold text-base sm:text-lg text-amber-300">
                    4 đỉnh cao cuộc đời
                  </h3>
                </div>
                <span className="text-xs text-slate-400">Vòng 9 năm</span>
              </div>
  
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {report.pyramidPeaks.map((peak) => (
                  <div
                    key={peak.peakNumber}
                    className="bg-slate-950/90 border border-slate-800 hover:border-amber-400/50 p-4 rounded-2xl transition duration-300 shadow group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                        <span className="text-xs font-bold text-amber-300">
                          Đỉnh Cao {peak.peakNumber}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800 font-bold">
                          {peak.age} Tuổi ({peak.year})
                        </span>
                      </div>
  
                      <div className="flex items-center gap-2 my-2">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center font-mystic font-bold text-lg text-amber-300">
                          {peak.number}
                        </div>
                        <span className="text-xs font-bold text-slate-200">Năng Lượng Số {peak.number}</span>
                      </div>
  
                      <p className="text-xs text-slate-400 leading-relaxed mt-1">
                        {peak.meaning}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TimHieuThem>

          {/* BÌNH GIẢI CHI TIẾT TỪ AI CHUYÊN GIA SỐ HỌC (GEMINI 2.5 FLASH) */}
          {aiReading && (
            <div className="bg-slate-950 border-2 border-indigo-400/50 rounded-3xl p-5 sm:p-7 shadow-2xl relative">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                  <h3 className="font-serif-title text-lg sm:text-xl font-bold text-indigo-300">
                    Lời thầy bàn về con số của bạn
                  </h3>
                </div>
                <div className="px-3.5 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 shadow">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Đã tự động lưu vào Sổ</span>
                </div>
              </div>

              <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line bg-slate-900/60 p-5 rounded-2xl border border-slate-800/80">
                {aiReading}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
