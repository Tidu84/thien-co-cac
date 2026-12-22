import { BirthDateSelector } from './BirthDateSelector';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { cuonToi } from '../services/cuonToi';
import { useAppVoice } from '../contexts/VoiceContext';
import { PersonLoveInput, LoveMatchSummary } from '../types';
import { calculateLoveMatch, findIdealPartnerAdvice, IdealPartnerAdvice, CandidateIdealYear } from '../services/loveMatchService';
import { analyzeLoveMatchWithGemini } from '../services/geminiService';
import { 
  getActiveDossier, 
  getActiveDossierName, 
  getUserDossiers, 
  upsertUserDossier 
} from '../services/dossierService';
import { 
  Heart, 
  Sparkles, 
  Loader2, 
  ShieldCheck, 
  CheckCircle2, 
  ArrowRight,
  Check,
  AlertTriangle,
  Volume2,
  VolumeX,
  Award
} from 'lucide-react';

interface LoveMatchProps {
  onSaveResult: (record: { 
    title: string; 
    summary: string; 
    fullContent: string; 
    type: 'love_match';
    personName?: string;
  }) => void;
}


// Tóm tắt hợp/khắc bằng lời, không chấm điểm (thang điểm /100 không có trong sách cổ)
const STATUS_LABEL: Record<string, string> = { tot: 'Tốt', binh: 'Bình', xau: 'Kỵ' };
function tomTatHopKhac(factors: Record<string, { status: string }>) {
  const list = Object.values(factors);
  const tot = list.filter(f => f.status === 'tot').length;
  const xau = list.filter(f => f.status === 'xau').length;
  const binh = list.length - tot - xau;
  const loi = tot >= 3 && xau === 0 ? 'Phần lớn các mặt đều hợp'
    : xau >= 2 ? 'Có nhiều mặt khắc, cần nhường nhịn và thấu hiểu'
    : 'Hợp và khắc đan xen, do hai người cùng vun đắp';
  return { tot, binh, xau, loi };
}

export const LoveMatch: React.FC<LoveMatchProps> = ({ onSaveResult }) => {
  const { speak, stopSpeaking: stopAppSpeaking } = useAppVoice();
  const specificFormRef = useRef<HTMLDivElement | null>(null);
  const ketQuaRef = useRef<HTMLDivElement | null>(null);

  // Người thứ nhất (Mặc định Nam 1984 Giáp Tý hoặc lấy từ hồ sơ đang mở)
  const [person1, setPerson1] = useState<PersonLoveInput>(() => {
    try {
      const active = getActiveDossier();
      if (active?.fullName?.trim()) {
        let y = 1984, m = 10, d = 10;
        if (active.birthDate) {
          const parts = active.birthDate.split('-');
          if (parts.length === 3) {
            y = parseInt(parts[0], 10) || 1984;
            m = parseInt(parts[1], 10) || 10;
            d = parseInt(parts[2], 10) || 10;
          }
        }
        return {
          name: active.fullName.trim(),
          gender: active.gender || 'nam',
          calendarMode: 'solar',
          day: d,
          month: m,
          year: y,
          isLeapMonth: false
        };
      }
    } catch {}
    return {
      name: '',
      gender: 'nam',
      calendarMode: 'solar',
      day: 10,
      month: 10,
      year: 1984,
      isLeapMonth: false
    };
  });

  // Người thứ hai: mặc định khác giới, theo lẽ thường Nam hơn Nữ vài tuổi.
  // Khi người dùng chưa tự sửa người thứ hai, đổi giới tính/năm sinh người thứ nhất sẽ chỉnh lại theo.
  const nguoiHaiMacDinh = (p1: PersonLoveInput): PersonLoveInput => {
    const namToiDa = new Date().getFullYear() - 18;
    const year = p1.gender === 'nam'
      ? Math.max(p1.year, Math.min(p1.year + 3, namToiDa))
      : p1.year - 3;
    return {
      name: 'Người ấy',
      gender: p1.gender === 'nam' ? 'nu' : 'nam',
      calendarMode: 'solar',
      day: 15,
      month: 8,
      year,
      isLeapMonth: false
    };
  };
  const [person2, setPerson2Raw] = useState<PersonLoveInput>(() => nguoiHaiMacDinh(person1));
  const nguoiHaiDaSuaRef = useRef(false);
  const setPerson2: typeof setPerson2Raw = (v) => {
    nguoiHaiDaSuaRef.current = true;
    setPerson2Raw(v);
  };
  useEffect(() => {
    if (nguoiHaiDaSuaRef.current) {
      // Đã tự sửa: chỉ giữ giới tính người thứ hai ngược với người thứ nhất.
      setPerson2Raw(p => ({ ...p, gender: person1.gender === 'nam' ? 'nu' : 'nam' }));
      return;
    }
    setPerson2Raw(nguoiHaiMacDinh(person1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [person1.gender, person1.year]);

  // Ô tên người thứ nhất đang được gõ thì không để đồng bộ hồ sơ ghi đè (giữ nguyên dấu cách).
  const oTenNguoiMotRef = useRef<HTMLInputElement | null>(null);

  const [hasPerson1BirthDate, setHasPerson1BirthDate] = useState<boolean>(() => {
    try {
      const active = getActiveDossier();
      return !!active?.birthDate;
    } catch {}
    return true;
  });
  const [isDossierSynced, setIsDossierSynced] = useState<boolean>(false);

  const [matchSummary, setMatchSummary] = useState<LoveMatchSummary | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Tự động phân tích Mẫu người hợp mệnh lý tưởng của Người thứ nhất trước
  const idealAdvice: IdealPartnerAdvice | null = useMemo(() => {
    try {
      return findIdealPartnerAdvice(person1);
    } catch (e) {
      console.warn("Lỗi tính ideal partner:", e);
      return null;
    }
  }, [person1.year, person1.month, person1.day, person1.gender, person1.calendarMode, person1.name]);

  // Giọng nói đọc lời phán của Thầy Bói qua bộ quản lý chung.
  const speakFortuneTeller = (text: string) => {
    const clean = text
      .replace(/[*#_~🪙📜👁️🃏🔮✨☯👤🌸👉❓]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return speak(clean, {
      lang: 'vi-VN', tone: 'mystic',
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onStop: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false)
    });
  };

  const stopSpeaking = () => {
    stopAppSpeaking();
    setIsSpeaking(false);
  };

  // Tự động đồng bộ Người thứ nhất với hồ sơ đang kích hoạt
  const syncFromDossier = (targetName?: string) => {
    const activeName = (targetName || getActiveDossierName()).trim();
    const allDossiers = getUserDossiers();
    const matched = allDossiers.find(d => d.fullName.trim().toLowerCase() === activeName.toLowerCase());

    if (matched) {
      setIsDossierSynced(true);
      let y = person1.year;
      let m = person1.month;
      let d = person1.day;

      if (matched.birthDate) {
        const parts = matched.birthDate.split('-');
        if (parts.length === 3) {
          const parsedY = parseInt(parts[0], 10);
          const parsedM = parseInt(parts[1], 10);
          const parsedD = parseInt(parts[2], 10);
          if (!isNaN(parsedY) && !isNaN(parsedM) && !isNaN(parsedD)) {
            y = parsedY;
            m = parsedM;
            d = parsedD;
            setHasPerson1BirthDate(true);
          }
        }
      } else {
        setHasPerson1BirthDate(false);
      }

      const p1Gen = matched.gender || 'nam';
      const dangGoTen = document.activeElement === oTenNguoiMotRef.current;
      setPerson1(prev => ({
        ...prev,
        // Đang gõ tên (hoặc chỉ khác dấu cách cuối) thì giữ nguyên chữ người dùng đang gõ
        name: dangGoTen || prev.name.trim() === matched.fullName.trim() ? prev.name : matched.fullName,
        gender: p1Gen,
        year: y,
        month: m,
        day: d,
        calendarMode: 'solar'
      }));
      // Giới tính người thứ hai tự đổi ngược lại qua hiệu ứng theo person1.gender
    } else if (activeName) {
      setIsDossierSynced(false);
      const dangGoTen = document.activeElement === oTenNguoiMotRef.current;
      if (!dangGoTen) setPerson1(prev => (prev.name.trim() === activeName ? prev : { ...prev, name: activeName }));
    }
  };

  useEffect(() => {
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
      stopAppSpeaking();
    };
  }, []);

  // Đang gõ: chỉ cập nhật chữ trên ô, giữ nguyên dấu cách. Rời ô mới lưu vào hồ sơ.
  const handlePerson1NameChange = (val: string) => {
    setPerson1(p => ({ ...p, name: val }));
  };

  const luuTenNguoiMot = () => {
    const ten = person1.name.trim();
    if (!ten) return;
    if (ten !== person1.name) setPerson1(p => ({ ...p, name: ten }));
    upsertUserDossier({
      fullName: ten,
      gender: person1.gender,
      // Chưa khai ngày sinh thật thì không lưu ngày mặc định vào hồ sơ
      ...(hasPerson1BirthDate
        ? { birthDate: `${person1.year}-${String(person1.month).padStart(2, '0')}-${String(person1.day).padStart(2, '0')}` }
        : {})
    });
  };

  // Chọn một ứng viên tuổi vàng từ gợi ý của thầy bói
  const handleSelectCandidate = (candidate: CandidateIdealYear) => {
    const oppGender = person1.gender === 'nam' ? 'nu' : 'nam';
    setPerson2({
      name: `Người ấy (${candidate.canChi})`,
      gender: oppGender,
      calendarMode: 'solar',
      day: 15,
      month: 6,
      year: candidate.year,
      isLeapMonth: false
    });

    // Cuộn mượt mà xuống phần form cụ thể
    setTimeout(() => {
      specificFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  // Xử lý chấm điểm
  const handleCalculateMatch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setAiAnalysis(null);

    // Tính toán thuật số cổ truyền
    const summary = calculateLoveMatch(person1, person2);
    setMatchSummary(summary);
    cuonToi(ketQuaRef);

    // Tự động lưu hồ sơ của cả 2 đương số
    if (person1.name && person1.name.trim()) {
      upsertUserDossier({
        fullName: person1.name.trim(),
        gender: person1.gender,
        birthDate: `${person1.year}-${String(person1.month).padStart(2, '0')}-${String(person1.day).padStart(2, '0')}`,
        canChiYear: summary.person1.canChiYear,
        menhNguHanh: summary.person1.napAm
      });
    }
    // Người thứ hai không lưu thành hồ sơ: app chỉ giữ hồ sơ của chính người dùng (đã bỏ xem hộ)

    // AI phân tích chuyên sâu
    const analysis = await analyzeLoveMatchWithGemini(summary);
    setAiAnalysis(analysis);
    setLoading(false);

    // TỰ ĐỘNG LƯU VÀO SỔ TAY VẬN MỆNH (AUTO-SAVE 100%)
    onSaveResult({
      title: `Hợp Duyên: ${summary.person1.name} (${summary.person1.canChiYear}) ♥ ${summary.person2.name} (${summary.person2.canChiYear})`,
      personName: `${summary.person1.name} & ${summary.person2.name}`,
      summary: `${(() => { const t = tomTatHopKhac(summary.factors as any); return `${t.tot} mặt tốt, ${t.binh} bình, ${t.xau} kỵ • ${t.loi}`; })()} • Bản mệnh: ${summary.factors.nguHanh.title}`,
      fullContent: analysis,
      type: 'love_match'
    });
    setSavedSuccess(true);
  };

  return (
    <div className="space-y-6">
      {/* 1. BANNER TIÊU ĐỀ & ĐỒNG BỘ HỒ SƠ CHỦ SỰ */}
      <div className="bg-gradient-to-r from-rose-950/70 via-slate-900 to-pink-950/70 border-2 border-rose-400/50 rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-4 border-b border-rose-400/30">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-rose-500/30">
              <Heart className="w-6 h-6 fill-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">💍</span>
                <h2 className="font-mystic font-bold text-lg sm:text-xl text-rose-300">
                  Xem hợp duyên
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Xem tuổi nào hợp với bạn, và hai người có hợp nhau không.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 border border-rose-400/30">
              {person1.gender === 'nam' ? 'Nam' : 'Nữ'}
            </span>
            <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-400/30">
              Sinh: {person1.day}/{person1.month}/{person1.year}
            </span>
          </div>
        </div>

        {/* Thanh Chỉ Báo Trạng Thái Đồng Bộ Hồ Sơ Đương Số */}
        <div className="mt-3.5 p-3 rounded-2xl bg-slate-950/80 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-xs text-slate-200">
              Người xem: <strong className="text-rose-300 font-bold">{person1.name}</strong>
              {isDossierSynced && (
                <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 inline-flex items-center gap-1">
                  <Check className="w-2.5 h-2.5 text-emerald-400" />
                  <span>Đã đồng bộ từ Hồ sơ / Tử Vi</span>
                </span>
              )}
            </span>
          </div>
          {!hasPerson1BirthDate && (
            <span className="text-xs text-amber-300 font-semibold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Chưa có ngày sinh • Vui lòng bổ sung bên dưới</span>
            </span>
          )}
        </div>
      </div>

      {/* 2. PHẦN MỚI: THẦY BÓI ĐƯA THÔNG TIN NGƯỜI HỢP VỚI ĐƯƠNG SỐ TRƯỚC (PROACTIVE MATCH ADVICE) */}
      {idealAdvice && (
        <div className="bg-gradient-to-br from-slate-950 via-purple-950/60 to-slate-950 border-2 border-amber-400/60 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-5 relative overflow-hidden backdrop-blur-xl">
          {/* Header Thầy Phán Mẫu Người Hợp */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-500/30 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-bold text-2xl shadow-lg shadow-amber-500/30">
                🧙‍♂️
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 font-bold tracking-wider">
                    Thầy nói
                  </span>
                  <span className="text-xs text-purple-300 font-medium hidden sm:inline">• Người hợp với bạn</span>
                </div>
                <h3 className="font-mystic font-bold text-base sm:text-lg text-amber-300 mt-0.5">
                  Người hợp với {idealAdvice.userSummary.name}
                </h3>
              </div>
            </div>

            {/* Nút nghe đọc giọng Thầy Bói */}
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => {
                  if (isSpeaking) {
                    stopSpeaking();
                  } else {
                    speakFortuneTeller(idealAdvice.fortuneTellerWords);
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow ${
                  isSpeaking
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40'
                }`}
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Dừng giọng đọc</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Nghe thầy nói</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Lời Giảng Luận Của Thầy Bói */}
          <div className="p-4 bg-purple-950/40 border border-purple-500/30 rounded-2xl text-xs sm:text-sm text-slate-200 leading-relaxed space-y-2">
            <p className="italic text-purple-200 font-serif-title">
              "Chào <strong className="text-amber-300 not-italic">{idealAdvice.userSummary.name}</strong>, xem tình duyên hôn phối là việc trọng đại cả đời người. 
              Thầy xem tuổi cho con: Con là <strong className="text-rose-300 not-italic">{idealAdvice.userSummary.gender === 'nam' ? 'nam' : 'nữ'}</strong>, 
              tuổi <strong className="text-amber-300 not-italic">{idealAdvice.userSummary.canChiYear}</strong>, 
              bản mệnh <strong className="text-amber-300 not-italic">{idealAdvice.userSummary.napAm}</strong>, 
              cung <strong className="text-purple-300 not-italic">{idealAdvice.userSummary.cungPhi}</strong>."
            </p>
            <p className="text-slate-300">
              Muốn vợ chồng êm ấm lâu dài, con nên tìm người hợp với mình ở những điểm sau:
            </p>
          </div>

          {/* 4 Tiêu Chí Vàng Của Người Hợp Mệnh */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* 1. Tam Hợp / Lục Hợp */}
            <div className="p-3.5 bg-slate-900/90 border border-amber-500/30 rounded-2xl shadow">
              <div className="flex items-center gap-2 mb-1.5 text-amber-300 font-bold text-xs">
                <span>🐉</span>
                <span>Tuổi hợp</span>
              </div>
              <p className="text-xs text-white font-semibold mb-1">
                Tam Hợp: <strong className="text-amber-300">{idealAdvice.idealCriteria.tamHopBranches.join(' • ')}</strong>
              </p>
              <p className="text-xs text-slate-300">
                Lục Hợp: <strong className="text-emerald-300">{idealAdvice.idealCriteria.lucHopBranch}</strong>
              </p>
              <p className="text-[10px] text-slate-400 mt-1">Hòa hợp tính khí, cùng chung chí hướng.</p>
            </div>

            {/* 2. Ngũ Hành Tương Sinh */}
            <div className="p-3.5 bg-slate-900/90 border border-rose-500/30 rounded-2xl shadow">
              <div className="flex items-center gap-2 mb-1.5 text-rose-300 font-bold text-xs">
                <span>⚡</span>
                <span>Mệnh hợp</span>
              </div>
              <p className="text-xs text-white font-semibold mb-1">
                Hợp nhất: <strong className="text-rose-300">{idealAdvice.idealCriteria.sinhHanhList[0]}</strong>
              </p>
              <p className="text-[11px] text-slate-300">
                Hợp nhì: {idealAdvice.idealCriteria.sinhHanhList.slice(1).join(', ')}
              </p>
              <p className="text-[10px] text-slate-400 mt-1">Nâng đỡ nhau, làm ăn khấm khá.</p>
            </div>

            {/* 3. Cung Phi Phối Cát */}
            <div className="p-3.5 bg-slate-900/90 border border-purple-500/30 rounded-2xl shadow">
              <div className="flex items-center gap-2 mb-1.5 text-purple-300 font-bold text-xs">
                <span>🧭</span>
                <span>Cung hợp</span>
              </div>
              <p className="text-xs text-white font-semibold mb-1">
                Các cung hợp:
              </p>
              <p className="text-[11px] text-purple-200">
                {idealAdvice.idealCriteria.cungPhiGoodList.slice(0, 2).join(' • ')}
              </p>
              <p className="text-[10px] text-slate-400 mt-1">Con cái hiếu thảo, gia đạo an vui trường thọ.</p>
            </div>

            {/* 4. Thiên Can */}
            <div className="p-3.5 bg-slate-900/90 border border-emerald-500/30 rounded-2xl shadow">
              <div className="flex items-center gap-2 mb-1.5 text-emerald-300 font-bold text-xs">
                <span>🌟</span>
                <span>Can hợp</span>
              </div>
              <p className="text-xs text-white font-semibold mb-1">
                Can Hợp: <strong className="text-emerald-300">Can {idealAdvice.idealCriteria.hopCan}</strong>
              </p>
              <p className="text-[11px] text-slate-300">
                Vợ chồng hòa thuận, đồng tâm hiệp lực.
              </p>
              <p className="text-[10px] text-slate-400 mt-1">Gặp khó hóa lành, sự nghiệp hanh thông.</p>
            </div>
          </div>

          {/* Danh Sách Top 5 Năm Sinh Tuổi Vàng Đại Cát Nhất */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <h4 className="font-mystic font-bold text-sm text-amber-300">
                  Những năm sinh hợp với {person1.name} (xét sơ qua theo tuổi và mệnh):
                </h4>
              </div>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Bấm vào một tuổi để xem kỹ hơn ở bên dưới
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
              {idealAdvice.topCandidateYears.map((candidate, idx) => (
                <div
                  key={candidate.year}
                  onClick={() => handleSelectCandidate(candidate)}
                  className="bg-slate-900/80 hover:bg-purple-950/60 border border-amber-400/40 hover:border-amber-300 p-3 rounded-2xl cursor-pointer transition duration-300 flex flex-col justify-between shadow-lg group relative"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-extrabold border border-amber-400/40">
                      Top #{idx + 1}
                    </span>
                  </div>

                  <div>
                    <h5 className="font-bold text-white text-sm group-hover:text-amber-300 transition flex items-center gap-1">
                      <span>Năm {candidate.year}</span>
                      <span className="text-xs text-amber-300">({candidate.canChi})</span>
                    </h5>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      {candidate.napAm} • {candidate.ageDiffText}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {candidate.reasons.slice(0, 2).map((r, rIdx) => (
                        <span key={rIdx} className="text-[9px] bg-slate-950/80 text-purple-200 px-1.5 py-0.5 rounded border border-purple-500/20">
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-amber-400 font-bold group-hover:text-amber-300">
                    <span>⚡ Chọn tuổi này</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. PHẦN HỎI CỦA THẦY BÓI & FORM NHẬP NGÀY SINH CỤ THỂ */}
      <div 
        ref={specificFormRef}
        className="bg-slate-950/90 border-2 border-rose-400/50 rounded-3xl p-5 sm:p-7 shadow-2xl relative overflow-hidden backdrop-blur-xl space-y-5"
      >
        {/* Câu Hỏi Tương Tác Của Thầy Bói */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-purple-950/80 via-slate-900 to-rose-950/80 border border-amber-400/50 rounded-2xl shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="text-3xl mt-0.5">🔮</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-300 tracking-wider">
                  Thầy hỏi bạn
                </span>
                <span className="text-[10px] px-2 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold">
                  Sẵn sàng
                </span>
              </div>
              <h3 className="font-mystic text-base sm:text-lg font-bold text-white mt-1">
                "Thế hiện tại con đã có ai trong lòng hoặc đang tìm hiểu ai có ngày sinh cụ thể để thầy xem cho không?"
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Điền tên và ngày sinh của người ấy vào khung bên dưới, thầy xem hai con có hợp không và nên giữ gìn thế nào.
              </p>
            </div>
          </div>
        </div>

        {/* CẢNH BÁO NẾU THIẾU NGÀY SINH CỦA NGƯỜI THỨ NHẤT */}
        {!hasPerson1BirthDate && (
          <div className="p-3.5 rounded-2xl bg-amber-500/15 border-2 border-amber-400 text-amber-200 flex items-start gap-2.5 animate-pulse">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-xs sm:text-sm text-amber-300">
                Cần bổ sung Ngày sinh cho người thứ nhất "{person1.name}"
              </h4>
              <p className="text-xs text-slate-300 mt-0.5">
                Thầy cần ngày sinh của cả hai người. Con điền giúp thầy ở khung bên dưới nhé.
              </p>
            </div>
          </div>
        )}

        {/* Form nhập liệu 2 người song song */}
        <form onSubmit={handleCalculateMatch} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* THÔNG TIN BÊN 1 (Chủ sự hồ sơ) */}
            <div className={`p-4 bg-slate-900/90 border rounded-2xl space-y-3 shadow-inner transition ${
              !hasPerson1BirthDate ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-rose-500/30'
            }`}>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <h3 className="font-mystic font-bold text-sm text-rose-300">
                    Người thứ nhất (bạn)
                  </h3>
                </div>
                <div className="flex gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setPerson1(p => ({ ...p, gender: 'nam' }));
                      if (person1.name.trim()) upsertUserDossier({ fullName: person1.name.trim(), gender: 'nam' });
                    }}
                    className={`px-2 py-0.5 rounded-md font-bold transition ${
                      person1.gender === 'nam' ? 'bg-rose-500 text-white' : 'bg-slate-950 text-slate-400'
                    }`}
                  >
                    Nam
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPerson1(p => ({ ...p, gender: 'nu' }));
                      if (person1.name.trim()) upsertUserDossier({ fullName: person1.name.trim(), gender: 'nu' });
                    }}
                    className={`px-2 py-0.5 rounded-md font-bold transition ${
                      person1.gender === 'nu' ? 'bg-pink-500 text-white' : 'bg-slate-950 text-slate-400'
                    }`}
                  >
                    Nữ
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Tên hoặc biệt danh:</label>
                <input
                  type="text"
                  required
                  ref={oTenNguoiMotRef}
                  value={person1.name}
                  onChange={(e) => handlePerson1NameChange(e.target.value)}
                  onBlur={luuTenNguoiMot}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-rose-400 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-100 focus:outline-none"
                />
              </div>

              {/* Lựa chọn loại lịch */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] text-slate-400 flex items-center gap-1">
                    <span>Ngày sinh:</span>
                    {!hasPerson1BirthDate && <span className="text-rose-400 font-bold">* (Cần bổ sung)</span>}
                  </label>
                  <div className="flex gap-2 text-[10px]">
                    <label className="flex items-center gap-1 text-slate-300 cursor-pointer">
                      <input
                        type="radio"
                        name="calMode1"
                        checked={person1.calendarMode === 'solar'}
                        onChange={() => setPerson1(p => ({ ...p, calendarMode: 'solar' }))}
                        className="accent-rose-500"
                      />
                      <span>Dương lịch</span>
                    </label>
                    <label className="flex items-center gap-1 text-slate-300 cursor-pointer">
                      <input
                        type="radio"
                        name="calMode1"
                        checked={person1.calendarMode === 'lunar'}
                        onChange={() => setPerson1(p => ({ ...p, calendarMode: 'lunar' }))}
                        className="accent-rose-500"
                      />
                      <span>Âm lịch</span>
                    </label>
                  </div>
                </div>

                <BirthDateSelector
                  day={person1.day}
                  month={person1.month}
                  year={person1.year}
                  onChange={(d, m, y) => {
                    setPerson1(p => ({ ...p, day: d, month: m, year: y }));
                    setHasPerson1BirthDate(true);
                  }}
                  isLunar={person1.calendarMode === 'lunar'}
                  theme="rose"
                  compact={true}
                  showCalendarPicker={person1.calendarMode === 'solar'}
                />
              </div>
            </div>

            {/* THÔNG TIN BÊN 2 (Người trong mộng / Đối tượng cụ thể) */}
            <div className="p-4 bg-slate-900/90 border border-pink-500/40 rounded-2xl space-y-3 shadow-inner">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-pink-400 animate-pulse" />
                  <h3 className="font-mystic font-bold text-sm text-pink-300">
                    Người Thứ Hai ({person2.gender === 'nu' ? 'Nữ / Người Ấy' : 'Nam / Người Ấy'})
                  </h3>
                </div>
                <div className="flex gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPerson2(p => ({ ...p, gender: 'nam' }))}
                    className={`px-2 py-0.5 rounded-md font-bold transition ${
                      person2.gender === 'nam' ? 'bg-rose-500 text-white' : 'bg-slate-950 text-slate-400'
                    }`}
                  >
                    Nam
                  </button>
                  <button
                    type="button"
                    onClick={() => setPerson2(p => ({ ...p, gender: 'nu' }))}
                    className={`px-2 py-0.5 rounded-md font-bold transition ${
                      person2.gender === 'nu' ? 'bg-pink-500 text-white' : 'bg-slate-950 text-slate-400'
                    }`}
                  >
                    Nữ
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Tên hoặc biệt danh người ấy:</label>
                <input
                  type="text"
                  required
                  value={person2.name}
                  onChange={(e) => setPerson2(p => ({ ...p, name: e.target.value }))}
                  placeholder="Ví dụ: Bạn Thảo, Anh Hùng..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-pink-400 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-100 focus:outline-none"
                />
              </div>

              {/* Lựa chọn loại lịch */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] text-slate-400">Ngày sinh người ấy:</label>
                  <div className="flex gap-2 text-[10px]">
                    <label className="flex items-center gap-1 text-slate-300 cursor-pointer">
                      <input
                        type="radio"
                        name="calMode2"
                        checked={person2.calendarMode === 'solar'}
                        onChange={() => setPerson2(p => ({ ...p, calendarMode: 'solar' }))}
                        className="accent-pink-500"
                      />
                      <span>Dương lịch</span>
                    </label>
                    <label className="flex items-center gap-1 text-slate-300 cursor-pointer">
                      <input
                        type="radio"
                        name="calMode2"
                        checked={person2.calendarMode === 'lunar'}
                        onChange={() => setPerson2(p => ({ ...p, calendarMode: 'lunar' }))}
                        className="accent-pink-500"
                      />
                      <span>Âm lịch</span>
                    </label>
                  </div>
                </div>

                <BirthDateSelector
                  day={person2.day}
                  month={person2.month}
                  year={person2.year}
                  onChange={(d, m, y) => {
                    setPerson2(p => ({ ...p, day: d, month: m, year: y }));
                  }}
                  isLunar={person2.calendarMode === 'lunar'}
                  theme="rose"
                  compact={true}
                  showCalendarPicker={person2.calendarMode === 'solar'}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="submit"
              disabled={loading}
              className="py-3.5 px-9 rounded-2xl font-black text-sm sm:text-base bg-gradient-to-r from-rose-500 via-pink-500 to-rose-600 hover:from-rose-400 hover:to-pink-400 text-white flex items-center justify-center gap-2.5 shadow-xl shadow-rose-900/40 active:scale-95 transition disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Thầy đang xem...</span>
                </>
              ) : (
                <>
                  <Heart className="w-5 h-5 fill-white" />
                  <span>Xem Hợp Duyên Hai Người</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* 4. HIỂN THỊ KẾT QUẢ CHẤM ĐIỂM & ĐỐI CHIẾU CHI TIẾT */}
      <div ref={ketQuaRef} className="scroll-mt-20" />
      {matchSummary && (
        <div className="space-y-6">
          {/* BANNER TỔNG ĐIỂM & ĐỐI ỨNG 2 BÊN */}
          <div className="bg-gradient-to-r from-slate-950 via-purple-950/60 to-slate-950 border-2 border-rose-400/50 rounded-3xl p-6 shadow-2xl">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-800">
              
              {/* Thẻ Người 1 */}
              <div className="flex-1 w-full p-4 bg-slate-900/80 rounded-2xl border border-rose-500/30 text-center sm:text-left">
                <span className="text-[10px] tracking-wider text-rose-300 font-bold block mb-1">
                  {matchSummary.person1.gender === 'nam' ? 'Nam' : 'Nữ'}
                </span>
                <h4 className="text-lg font-bold text-white mb-2">{matchSummary.person1.name}</h4>
                <div className="space-y-1 text-xs text-slate-300">
                  <p>📅 Ngày sinh: <strong className="text-rose-200">{matchSummary.person1.solarDate}</strong> (ÂL: {matchSummary.person1.lunarDate})</p>
                  <p>🐉 Tuổi: <strong className="text-amber-300">{matchSummary.person1.canChiYear}</strong></p>
                  <p>⚡ Mệnh: <strong className="text-amber-300">{matchSummary.person1.napAm}</strong></p>
                  <p>🧭 Cung: <strong className="text-purple-300">{matchSummary.person1.cungPhi}</strong></p>
                </div>
              </div>

              {/* Vòng Điểm Ở Giữa */}
              <div className="flex flex-col items-center justify-center flex-shrink-0">
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-4 border-rose-400 bg-gradient-to-br from-rose-950 via-slate-950 to-pink-950 flex flex-col items-center justify-center shadow-xl shadow-rose-500/20">
                  <Heart className="w-5 h-5 text-rose-400 fill-rose-500/50 mb-0.5 animate-pulse" />
                  {(() => { const t = tomTatHopKhac(matchSummary.factors as any); return (
                    <span className="text-[11px] text-slate-200 font-bold text-center leading-snug">
                      <span className="text-emerald-300">{t.tot} tốt</span><br />
                      <span className="text-amber-300">{t.binh} bình</span><br />
                      <span className="text-rose-300">{t.xau} kỵ</span>
                    </span>
                  ); })()}
                </div>
                <span className="mt-2 text-xs font-bold text-rose-300 text-center max-w-[180px]">
                  {tomTatHopKhac(matchSummary.factors as any).loi}
                </span>
              </div>

              {/* Thẻ Người 2 */}
              <div className="flex-1 w-full p-4 bg-slate-900/80 rounded-2xl border border-pink-500/30 text-center sm:text-left">
                <span className="text-[10px] tracking-wider text-pink-300 font-bold block mb-1">
                  {matchSummary.person2.gender === 'nam' ? 'Nam' : 'Nữ'}
                </span>
                <h4 className="text-lg font-bold text-white mb-2">{matchSummary.person2.name}</h4>
                <div className="space-y-1 text-xs text-slate-300">
                  <p>📅 Ngày sinh: <strong className="text-pink-200">{matchSummary.person2.solarDate}</strong> (ÂL: {matchSummary.person2.lunarDate})</p>
                  <p>🐉 Tuổi: <strong className="text-amber-300">{matchSummary.person2.canChiYear}</strong></p>
                  <p>⚡ Mệnh: <strong className="text-amber-300">{matchSummary.person2.napAm}</strong></p>
                  <p>🧭 Cung: <strong className="text-purple-300">{matchSummary.person2.cungPhi}</strong></p>
                </div>
              </div>

            </div>

            {/* LƯỚI 4 TIÊU CHÍ ĐỐI CHIẾU (NGŨ HÀNH, ĐỊA CHI, CUNG PHI, THIÊN CAN) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
              {Object.values(matchSummary.factors).map((factor, idx) => (
                <div
                  key={idx}
                  className="bg-slate-900/90 border border-slate-800 hover:border-rose-400/50 p-4 rounded-2xl transition duration-300 shadow"
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                    <span className="font-mystic font-bold text-xs text-amber-300">{factor.name}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      factor.status === 'tot' 
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : factor.status === 'binh'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : 'bg-rose-950 text-rose-300 border border-rose-800'
                    }`}>
                      {STATUS_LABEL[factor.status] || factor.status}
                    </span>
                  </div>
                  <h5 className="text-xs font-bold text-rose-200 mb-1">{factor.title}</h5>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{factor.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* BÌNH GIẢI CHI TIẾT TỪ AI ĐẠI SƯ HỢP HÔN (GEMINI 2.5 FLASH) */}
          {loading && !aiAnalysis && (
            <p className="text-center text-base text-rose-200 font-semibold py-3" role="status">Thầy đang xem duyên hai người...</p>
          )}
          {aiAnalysis && (
            <div className="bg-slate-950 border-2 border-rose-400/50 rounded-3xl p-5 sm:p-7 shadow-2xl relative">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-rose-400" />
                  <h3 className="font-mystic text-lg sm:text-xl font-bold text-rose-300">
                    Lời thầy bàn về hợp duyên
                  </h3>
                </div>
                <div className="px-3.5 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 shadow">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Đã tự động lưu vào Sổ</span>
                </div>
              </div>

              <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line bg-slate-900/60 p-5 rounded-2xl border border-slate-800/80">
                {aiAnalysis}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
