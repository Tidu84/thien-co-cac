import React, { useState, useEffect, useRef } from 'react';
import { KhoiGap } from './NguonThamKhao';
import { cuonToi } from '../services/cuonToi';
import { useAppVoice } from '../contexts/VoiceContext';
import { TuViProfile, TuViPalace, NavTab } from '../types';
import { calculateTuViChart } from '../services/tuviEngine';
import { convertSolar2Lunar, convertLunar2Solar, LunarDateResult } from '../services/lunarCalendar';
import { analyzeTuViWithGemini, askTuViDeepDiveQuestion } from '../services/geminiService';
import { 
  upsertUserDossier, 
  getActiveDossierName,
  getUserDossiers,
  nenGhiDeTen
} from '../services/dossierService';
import { buildTuViProfileAndLifeDossier, generateLifeDestinyDossier } from '../services/tuViService';
import { BirthDateSelector } from './BirthDateSelector';
import { 
  Sparkles, 
  Loader2, 
  Award, 
  Volume2, 
  CheckCircle2, 
  Sun, 
  Moon, 
  ScrollText, 
  Briefcase, 
  Heart, 
  AlertTriangle, 
  Sparkle,
  Flame,
  VolumeX,
  Play,
  Hand,
  Eye,
  Compass,
  Binary,
  Navigation,
  HelpCircle,
  Send,
  ArrowRight,
  Calendar,
  ShieldAlert,
  Layers,
  Activity
} from 'lucide-react';

interface TuViProps {
  onSaveResult: (record: { title: string; summary: string; fullContent: string; type: 'tuvi'; personName?: string }) => void;
  onNavigateTab?: (tab: NavTab, subMode?: 'face' | 'palm' | 'body') => void;
}

// Cấu trúc phân mục bình giải
interface ParsedTuViSections {
  thayPhan: string;
  banMenh: string;
  congDanh: string;
  tinhDuyen: string;
  vanHan: string;
  daiVanTien: string;
  daiVanDuongThoi: string;
  daiVanBuocNgoat: string;
  tieuVan: string;
  hoaGiai: string;
  nhanXet: string;
}

const DIA_CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const THIEN_CAN = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
const chiCuaNam = (nam: number) => DIA_CHI[((nam - 4) % 12 + 12) % 12];
const canChiCuaNam = (nam: number) => `${THIEN_CAN[((nam % 10) + 10) % 10]} ${chiCuaNam(nam)}`;

type VanHanTaiCho = Pick<ParsedTuViSections, 'daiVanTien' | 'daiVanDuongThoi' | 'daiVanBuocNgoat' | 'tieuVan' | 'hoaGiai'>;

/**
 * Vận hạn tính ngay trên máy theo tuổi âm và Cục của lá số (không cần mạng).
 * Dùng khi lời thầy chưa về hoặc thiếu phần vận hạn, để 5 khung không bao giờ trống.
 */
function tinhVanHanTaiCho(
  profile: TuViProfile,
  cacDaiVan: Array<{ title: string; detail: string }>,
  tuoiBatDau: number,
  namXem: number
): VanHanTaiCho | null {
  const [y, m, d] = (profile.solarDate || '').split('-').map(Number);
  if (!y || !m || !d || cacDaiVan.length === 0) return null;
  let namAmSinh = y;
  try { namAmSinh = convertSolar2Lunar(d, m, y).lunarYear; } catch {}
  const tuoiAm = namXem - namAmSinh + 1;

  const viTri = Math.floor((tuoiAm - tuoiBatDau) / 10); // -1 là chưa vào mười năm vận đầu tiên
  const loiChang = (i: number) => {
    const goc = cacDaiVan[Math.min(Math.max(i, 0), cacDaiVan.length - 1)];
    const tu = tuoiBatDau + i * 10;
    return { tu, den: tu + 9, tieuDe: goc.title, loi: goc.detail };
  };

  let daiVanTien: string;
  let daiVanDuongThoi: string;
  if (viTri < 0) {
    daiVanTien = 'Bạn còn nhỏ, chưa có mười năm vận nào đi qua. Đây là lúc cha mẹ vun gốc cho con.';
    daiVanDuongThoi = `Đến khoảng ${tuoiBatDau} tuổi âm, bạn mới bước vào mười năm vận đầu tiên. Bây giờ cứ ăn ngoan, học giỏi, sống vui.`;
  } else {
    if (viTri === 0) {
      daiVanTien = `Trước ${tuoiBatDau} tuổi âm là thời thơ ấu, nhờ cha mẹ che chở. Những gì học được lúc ấy là vốn liếng cho cả đời.`;
    } else {
      const truoc = loiChang(viTri - 1);
      daiVanTien = `Từ ${truoc.tu} đến ${truoc.den} tuổi, bạn đã đi qua chặng "${truoc.tieuDe}". ${truoc.loi} Chuyện vui buồn khi ấy đều đã thành bài học quý.`;
    }
    const nay = loiChang(viTri);
    daiVanDuongThoi = `Năm nay bạn ${tuoiAm} tuổi âm, đang ở chặng ${nay.tu} - ${nay.den} tuổi: "${nay.tieuDe}". ${nay.loi}`;
  }

  const sau = loiChang(viTri + 1);
  const namChuyen = namAmSinh + sau.tu - 1;
  const conBaoLau = namChuyen - namXem;
  const daiVanBuocNgoat = `${conBaoLau <= 0 ? 'Năm nay' : conBaoLau === 1 ? 'Sang năm' : `Khoảng ${conBaoLau} năm nữa`} (năm ${namChuyen}, lúc ${sau.tu} tuổi âm), bạn bước sang chặng mới: "${sau.tieuDe}". ${sau.loi} Chuẩn bị từ bây giờ thì lúc chuyển sẽ nhẹ nhàng.`;

  const chiSinh = (profile.canChiYear || '').trim().split(/\s+/).pop() || chiCuaNam(namAmSinh);
  const viTriChiSinh = DIA_CHI.indexOf(chiSinh);
  const loiNam = (nam: number) => {
    const chiNam = chiCuaNam(nam);
    const tuoi = nam - namAmSinh + 1;
    const dau = `Năm ${nam} (${canChiCuaNam(nam)}), bạn ${tuoi} tuổi âm:`;
    if (chiNam === chiSinh) {
      return `${dau} đây là năm tuổi của bạn. Nên sống chậm, giữ sức khỏe, việc lớn thì bàn kỹ với người nhà rồi hãy làm.`;
    }
    if (viTriChiSinh >= 0 && Math.abs(DIA_CHI.indexOf(chiNam) - viTriChiSinh) === 6) {
      return `${dau} năm này xung với tuổi bạn, dễ có đổi thay về chỗ làm, chỗ ở. Đi lại cẩn thận, nói năng mềm mỏng, giữ tiền chắc tay.`;
    }
    return `${dau} năm khá êm, không phạm năm tuổi. Cứ làm đều tay, giữ chữ tín là việc sẽ thuận.`;
  };
  const tieuVan = `${loiNam(namXem)}\n${loiNam(namXem + 1)}`;

  const giaiDoan = Math.max(viTri, 0);
  const viecChinh = giaiDoan <= 1
    ? 'Chăm học một nghề cho giỏi, chọn bạn tốt mà chơi.'
    : giaiDoan <= 3
      ? 'Làm ăn cần chắc chắn, mỗi tháng để dành một ít, không ký giấy tờ khi chưa đọc kỹ.'
      : 'Giữ sức khỏe là trên hết, giữ của hơn là mạo hiểm, dành thời gian cho con cháu.';
  const hoaGiai = `${viecChinh}\nĂn ngủ điều độ, nóng giận thì đợi một nhịp rồi hãy nói.\nĐức năng thắng số: mỗi ngày làm một việc tốt nhỏ, vận sẽ dần sáng ra.`;

  return { daiVanTien, daiVanDuongThoi, daiVanBuocNgoat, tieuVan, hoaGiai };
}

export const TuViHoroscope: React.FC<TuViProps> = ({ onSaveResult, onNavigateTab }) => {
  const { speak, stopSpeaking: stopAppSpeaking } = useAppVoice();
  const [calendarMode, setCalendarMode] = useState<'solar' | 'lunar'>('solar');

  // Mặc định mẫu 10/10/1984 Giáp Tý (Hải Trung Kim)
  const [solarDay, setSolarDay] = useState<number>(10);
  const [solarMonth, setSolarMonth] = useState<number>(10);
  const [solarYear, setSolarYear] = useState<number>(1984);

  const [lunarDay, setLunarDay] = useState<number>(16);
  const [lunarMonth, setLunarMonth] = useState<number>(9);
  const [lunarYear, setLunarYear] = useState<number>(1984);
  const [isLeapMonth, setIsLeapMonth] = useState<boolean>(false);

  const [astronomyData, setAstronomyData] = useState<LunarDateResult | null>(null);

  const [fullName, setFullName] = useState(() => {
    try {
      const active = getActiveDossierName();
      if (active && active.trim()) return active.trim();
      const saved = localStorage.getItem('thien_co_cac_user_name');
      if (saved && saved.trim()) return saved.trim();
    } catch {}
    return '';
  });
  const [gender, setGender] = useState<'nam' | 'nu'>('nam');
  const [birthHour, setBirthHour] = useState('Thìn (07h00 - 09h00)');

  // Trạng thái giọng nói & UI
  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState(false);
  const [currentlySpeakingSection, setCurrentlySpeakingSection] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const ketQuaRef = useRef<HTMLDivElement | null>(null);
  const [readingResult, setReadingResult] = useState<string | null>(null);
  const [parsedSections, setParsedSections] = useState<ParsedTuViSections | null>(null);
  const [activeTopic, setActiveTopic] = useState<'thayPhan' | 'banMenh' | 'congDanh' | 'tinhDuyen' | 'vanHan' | 'nhanXet'>('thayPhan');

  const [palaces, setPalaces] = useState<TuViPalace[]>([]);
  const [profileSummary, setProfileSummary] = useState<TuViProfile | null>(null);

  // Trạng thái Bước tiếp theo: Xem tiếp sâu hơn hoặc Xem cái khác
  const [nextActionTab, setNextActionTab] = useState<'deep_dive' | 'explore_others'>('deep_dive');
  const [deepDiveTopic, setDeepDiveTopic] = useState<'decade' | 'triad' | 'remedy' | 'qa'>('decade');
  const [selectedDecadeIdx, setSelectedDecadeIdx] = useState<number>(2);
  const [qaInput, setQaInput] = useState<string>('');
  const [qaLoading, setQaLoading] = useState<boolean>(false);
  const [qaAnswer, setQaAnswer] = useState<string | null>(null);

  // Tab hiển thị cho Đọc lá số cả đời
  const [lifeDossierTab, setLifeDossierTab] = useState<'all' | 'tamKy' | 'fivePillars' | 'scores'>('all');

  const askQuestionScript = "Bạn nhớ ngày sinh theo lịch dương hay lịch âm? Chọn ở bên dưới, thầy tự đổi lịch và lập lá số cho bạn nhé!";

  // Phát âm giọng thầy bói qua bộ quản lý dùng chung toàn ứng dụng.
  const speakVoice = (text: string, sectionKey?: string, voiceGender?: 'female' | 'male') => {
    const cleanVoiceText = text
      .replace(/\[\/?(THAY_PHAN|BAN_MENH|CONG_DANH|TINH_DUYEN|VAN_HAN|NHAN_XET)\]/g, ' ')
      .replace(/[*#_~🪙📜👁️🃏🔮✨☯👤🌸👉❓\n]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return speak(cleanVoiceText, {
      lang: 'vi-VN', tone: 'mystic', voiceGender,
      onStart: () => {
        setIsVoiceSpeaking(true);
        if (sectionKey) setCurrentlySpeakingSection(sectionKey);
      },
      onEnd: () => {
        setIsVoiceSpeaking(false);
        setCurrentlySpeakingSection(null);
      },
      onStop: () => {
        setIsVoiceSpeaking(false);
        setCurrentlySpeakingSection(null);
      },
      onError: () => {
        setIsVoiceSpeaking(false);
        setCurrentlySpeakingSection(null);
      }
    });
  };

  const stopVoice = () => {
    stopAppSpeaking();
    setIsVoiceSpeaking(false);
    setCurrentlySpeakingSection(null);
  };

  // Tự động chuyển đổi Âm - Dương
  useEffect(() => {
    if (calendarMode === 'solar') {
      try {
        const conv = convertSolar2Lunar(solarDay, solarMonth, solarYear);
        setLunarDay(conv.lunarDay);
        setLunarMonth(conv.lunarMonth);
        setLunarYear(conv.lunarYear);
        setIsLeapMonth(conv.isLeap);
        setAstronomyData(conv);
      } catch (err) {
        console.error("Solar to Lunar error:", err);
      }
    }
  }, [solarDay, solarMonth, solarYear, calendarMode]);

  const handleLunarChange = (d: number, m: number, y: number, leap: boolean) => {
    setLunarDay(d);
    setLunarMonth(m);
    setLunarYear(y);
    setIsLeapMonth(leap);
    try {
      const conv = convertLunar2Solar(d, m, y, leap);
      setSolarDay(conv.day);
      setSolarMonth(conv.month);
      setSolarYear(conv.year);
      const full = convertSolar2Lunar(conv.day, conv.month, conv.year);
      setAstronomyData(full);
    } catch (err) {
      console.error("Lunar to Solar error:", err);
    }
  };

  useEffect(() => () => {
    stopAppSpeaking();
  }, [stopAppSpeaking]);

  // Tự động đồng bộ và điền thông tin khi người dùng đổi hồ sơ trên thanh điều hướng hoặc banner
  useEffect(() => {
    const syncFromDossier = (activeName: string) => {
      if (!activeName) return;
      // Đang gõ tên trong ô thì không ghi đè (giữ nguyên dấu cách người dùng vừa gõ)
      setFullName(prev => (nenGhiDeTen(prev, activeName, oTenRef.current) ? activeName : prev));

      const allDossiers = getUserDossiers();
      const matched = allDossiers.find(d => d.fullName.trim().toLowerCase() === activeName.trim().toLowerCase());
      if (matched) {
        if (matched.gender) setGender(matched.gender);
        if (matched.birthHour) setBirthHour(matched.birthHour);
        if (matched.birthDate) {
          const parts = matched.birthDate.split('-');
          if (parts.length === 3) {
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10);
            const d = parseInt(parts[2], 10);
            if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
              setSolarYear(y);
              setSolarMonth(m);
              setSolarDay(d);
              setCalendarMode('solar');
              const conv = convertSolar2Lunar(d, m, y);
              setAstronomyData(conv);
            }
          }
        } else {
          // Hồ sơ CHƯA có ngày tháng năm sinh: Tuyệt đối KHÔNG tự động an sao hoặc lập lá số!
          setPalaces([]);
          setProfileSummary(null);
          setReadingResult('');
          setParsedSections(null);
          return;
        }

        // Tự động lập bảng lá số 12 cung & luận giải bản mệnh cả đời ngay lập tức
        try {
          const bundle = buildTuViProfileAndLifeDossier(matched);
          if (!bundle) {
            setPalaces([]);
            setProfileSummary(null);
            setReadingResult('');
            setParsedSections(null);
            return;
          }
          const prof = bundle.profile || bundle.profileSummary;
          setPalaces(bundle.palaces || []);
          setProfileSummary(prof);

          const verdict = bundle.generalVerdict || '';
          setReadingResult((prev) => prev || verdict);

          const tienVanText = bundle.lifeDossier?.tienVan?.detail || '';
          const congDanhText = bundle.lifeDossier?.fivePillars?.[1]?.deepAnalysis || 'Công danh hanh thông, tài lộc vượng phát.';
          const tinhDuyenText = bundle.lifeDossier?.fivePillars?.[3]?.deepAnalysis || 'Tình duyên bền chặt, bạn đời đồng tâm hiệp lực.';
          const vanHanText = bundle.lifeDossier?.trungVan?.detail || '';
          const personName = prof?.fullName || matched.fullName || 'Bạn';
          const canChi = prof?.canChiYear || '';
          const napAm = prof?.menhNguHanh || '';

          setParsedSections((prev) => prev || {
            thayPhan: verdict,
            banMenh: tienVanText,
            congDanh: congDanhText,
            tinhDuyen: tinhDuyenText,
            vanHan: vanHanText,
            daiVanTien: '',
            daiVanDuongThoi: '',
            daiVanBuocNgoat: '',
            tieuVan: '',
            hoaGiai: '',
            nhanXet: `${personName} (tuổi ${canChi}, mệnh ${napAm}): đức năng thắng số, lòng yên thì việc thuận.`
          });
        } catch (err) {
          console.warn("Auto build tuvi profile error:", err);
        }
      }
    };

    const handleActiveChange = (e: any) => {
      const activeName = e.detail?.name || getActiveDossierName();
      syncFromDossier(activeName);
    };

    // Tự động tải bảng tử vi ngay khi vừa vào tab nếu đã có hồ sơ đang chọn
    const initialActive = getActiveDossierName();
    if (initialActive) {
      syncFromDossier(initialActive);
    }

    const handleDossierUpdated = () => {
      const active = getActiveDossierName();
      if (active) syncFromDossier(active);
    };

    window.addEventListener('thien_co_cac_active_name_changed', handleActiveChange);
    window.addEventListener('thien_co_cac_dossier_updated', handleDossierUpdated);
    return () => {
      window.removeEventListener('thien_co_cac_active_name_changed', handleActiveChange);
      window.removeEventListener('thien_co_cac_dossier_updated', handleDossierUpdated);
    };
  }, []);

  // Đang gõ: chỉ đổi chữ trên ô (giữ dấu cách). Rời ô mới gọn tên và lưu hồ sơ.
  const oTenRef = useRef<HTMLInputElement | null>(null);
  const handleNameChange = (val: string) => {
    setFullName(val);
  };
  const luuTen = () => {
    const ten = fullName.replace(/\s+/g, ' ').trim();
    if (ten !== fullName) setFullName(ten);
    if (ten) upsertUserDossier({ fullName: ten, gender, birthHour });
  };

  // Tách text thô từ Gemini thành 6 phần nhỏ độc lập
  const parseSections = (rawText: string): ParsedTuViSections => {
    const extract = (tag: string, fallback: string): string => {
      const regex = new RegExp(`\\[${tag}\\]([\\s\\S]*?)\\[\\/${tag}\\]`, 'i');
      const match = rawText.match(regex);
      return (match && match[1].trim()) || fallback;
    };

    return {
      thayPhan: extract('THAY_PHAN', 'Bản mệnh vững vàng tựa thái sơn,\nVượt qua thử thách rạng danh thơm.\nTâm lành tích đức duyên may tới,\nPhú quý vinh hoa đắc cát tường.'),
      banMenh: extract('BAN_MENH', 'Bản mệnh đắc ngũ hành vượng khí, tư chất thông minh, tính tình khẳng khái và coi trọng chữ tín trong giao tế.'),
      congDanh: extract('CONG_DANH', 'Sự nghiệp thăng hoa khi làm việc có tổ chức, tiền tài tích lũy vững bền theo thời gian.'),
      tinhDuyen: extract('TINH_DUYEN', 'Đường tình cảm ban đầu trải qua thử thách để thấu hiểu, hậu vận vợ chồng hòa thuận, đồng lòng xây dựng cơ nghiệp.'),
      vanHan: extract('VAN_HAN', 'Vận khí năm nay có bước chuyển mình tích cực. Cần chú ý giữ hòa khí và kiểm tra kỹ giấy tờ đầu tư.'),
      // Thiếu thì để trống: khung hiển thị tự lấy vận hạn tính trên máy (tinhVanHanTaiCho) cho đúng tuổi người xem
      daiVanTien: extract('DAI_VAN_TIEN', ''),
      daiVanDuongThoi: extract('DAI_VAN_DUONG_THOI', ''),
      daiVanBuocNgoat: extract('DAI_VAN_BUOC_NGOAT', ''),
      tieuVan: extract('TIEU_VAN', ''),
      hoaGiai: extract('HOA_GIAI', ''),
      nhanXet: extract('NHAN_XET', 'Thầy nhận xét: bạn có phúc ngầm. Lấy nhẫn nhịn và thiện tâm làm gốc thì trăm sự đều thành cát lợi.')
    };
  };

  // LẬP LÁ SỐ VÀ BÌNH GIẢI
  const handleGenerateChart = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmedName = fullName.replace(/\s+/g, ' ').trim();
    if (!trimmedName || trimmedName === 'Khách Vãng Lai' || trimmedName === 'Hồ sơ trống') {
      alert("⚠️ Bạn nhập họ tên trước để thầy lập lá số nhé!");
      return;
    }

    const checkY = calendarMode === 'solar' ? solarYear : lunarYear;
    const checkM = calendarMode === 'solar' ? solarMonth : lunarMonth;
    const checkD = calendarMode === 'solar' ? solarDay : lunarDay;
    if (!checkY || !checkM || !checkD) {
      alert("⚠️ Bạn chọn đủ ngày, tháng, năm sinh để thầy lập lá số nhé!");
      return;
    }

    setLoading(true);
    cuonToi(ketQuaRef);

    let chart;
    try {
      chart = calculateTuViChart({
        calendarType: calendarMode,
        day: calendarMode === 'solar' ? solarDay : lunarDay,
        month: calendarMode === 'solar' ? solarMonth : lunarMonth,
        year: calendarMode === 'solar' ? solarYear : lunarYear,
        isLeapMonth,
        birthHour,
        gender,
      });
    } catch (error) {
      setLoading(false);
      const msg = error instanceof Error && /^(Giờ sinh|Ngày âm lịch)/.test(error.message) ? error.message : 'Chưa lập được lá số từ thông tin này. Bạn kiểm tra lại ngày giờ sinh nhé.';
      window.alert(msg);
      return;
    }
    const { cungMenh, cungThan, cuc: calculatedCuc } = chart;
    const calculatedPalaces: TuViPalace[] = chart.palaces;
    const currentConv = convertSolar2Lunar(chart.solarDate.day, chart.solarDate.month, chart.solarDate.year);
    const solarStr = `${chart.solarDate.year}-${String(chart.solarDate.month).padStart(2, '0')}-${String(chart.solarDate.day).padStart(2, '0')}`;
    const lunarStr = `${chart.lunarDate.day}/${chart.lunarDate.month}/${chart.lunarDate.year}${chart.lunarDate.isLeap ? ' (Nhuận)' : ''}`;

    const summary: TuViProfile = {
      fullName: trimmedName,
      gender,
      solarDate: solarStr,
      lunarDate: lunarStr,
      isLeapMonth: currentConv.isLeap,
      birthHour,
      calendarType: calendarMode,
      canChiYear: currentConv.canChiYear,
      canChiMonth: currentConv.canChiMonth,
      canChiDay: currentConv.canChiDay,
      menhNguHanh: currentConv.napAm,
      cuc: calculatedCuc,
      cungMenh: cungMenh,
      cungThan: cungThan
    };

    setPalaces(calculatedPalaces);
    setProfileSummary(summary);

    // LƯU TỰ ĐỘNG VÀO HỒ SƠ ĐƯƠNG SỐ
    upsertUserDossier({
      fullName: trimmedName,
      gender,
      birthDate: solarStr,
      lunarDate: lunarStr,
      birthHour,
      canChiYear: currentConv.canChiYear,
      menhNguHanh: currentConv.napAm,
      notes: `Cung Mệnh: ${cungMenh} • Cục: ${calculatedCuc}`
    });

    const aiAnalysis = await analyzeTuViWithGemini(
      trimmedName,
      gender,
      solarStr,
      lunarStr,
      birthHour,
      cungMenh,
      cungThan,
      currentConv.napAm,
      calculatedCuc,
      currentConv.canChiDay,
      currentConv.canChiMonth,
      currentConv.canChiYear,
      calculatedPalaces.map((palace) => `${palace.name}: ${palace.stars.join(', ')}`).join(' • '),
      calculatedPalaces
    );

    setReadingResult(aiAnalysis);
    const parsed = parseSections(aiAnalysis);
    setParsedSections(parsed);
    setActiveTopic('thayPhan');
    setLoading(false);
    cuonToi(ketQuaRef);

    // TỰ ĐỘNG LƯU VÀO SỔ TAY VẬN MỆNH & HỒ SƠ ĐƯƠNG SỐ (AUTO-SAVE 100%)
    onSaveResult({
      title: `Lá Số Tử Vi: ${summary.fullName} (${summary.canChiYear} - ${summary.menhNguHanh})`,
      personName: summary.fullName,
      summary: `Dương lịch: ${summary.solarDate} • Âm lịch: ${summary.lunarDate} • Cung Mệnh: ${summary.cungMenh} (${summary.cuc})`,
      fullContent: aiAnalysis,
      type: 'tuvi'
    });

    // Thầy bói tự động phán lời khẩu quyết đầu tiên
    const thayPhanSpeech = `Thầy nói cho người tuổi ${currentConv.canChiYear}, bản mệnh ${currentConv.napAm}: ${parsed.thayPhan}`;
    speakVoice(thayPhanSpeech, 'thayPhan');
  };

  // Xử lý hỏi thầy bói giang hồ chuyên sâu về lá số
  const handleAskQuestion = async (customQ?: string) => {
    const questionToAsk = (customQ || qaInput).trim();
    if (!questionToAsk || !profileSummary) return;

    setQaLoading(true);
    setQaAnswer(null);

    try {
      const answer = await askTuViDeepDiveQuestion(
        {
          fullName: profileSummary.fullName,
          gender: profileSummary.gender,
          canChiYear: profileSummary.canChiYear,
          menhNguHanh: profileSummary.menhNguHanh,
          cuc: profileSummary.cuc,
          cungMenh: profileSummary.cungMenh,
          cungThan: profileSummary.cungThan
        },
        questionToAsk
      );

      setQaAnswer(answer);
      setQaLoading(false);

      // Thầy bói tự phát âm câu trả lời
      speakVoice(answer, 'qa_response');
    } catch (err) {
      console.error(err);
      setQaLoading(false);
    }
  };

  // Tính toán 6 Đại Vận 10 năm theo Cục
  const getDecadeStartAge = (cucStr: string) => {
    if (cucStr.includes('Nhị')) return 2;
    if (cucStr.includes('Tam')) return 3;
    if (cucStr.includes('Tứ')) return 4;
    if (cucStr.includes('Ngũ')) return 5;
    if (cucStr.includes('Lục')) return 6;
    return 2;
  };

  const generateDecadesList = (cucStr: string, napAm: string) => {
    const startAge = getDecadeStartAge(cucStr);
    const titles = [
      "Học hỏi, gây dựng nền móng",
      "Vận mở, rèn bản lĩnh",
      "Làm ăn khởi sắc",
      "Có tiếng, có nhà cửa",
      "Vững vàng về sau",
      "An nhàn hưởng phúc"
    ];

    const details = [
      `Tuổi trẻ là lúc gom vốn liếng. Người mệnh ${napAm} nên chăm học, chơi với bạn tử tế, đừng vội ôm việc quá sức.`,
      `Mười năm này cơ hội và thử thách đi cùng nhau. Có người tốt giúp đỡ, thấy dịp thì mạnh dạn nắm lấy, nhưng tiêu tiền phải chặt tay.`,
      `Quãng đời dễ kiếm tiền nhất. Công việc lên nhanh, của cải dần dư dả. Sống tử tế, giữ chữ tín thì lộc mới bền.`,
      `Đường đi đã vững, người ngoài nể trọng. Hợp lúc mở rộng việc làm ăn, tậu đất, lo cho nhà cửa yên ấm.`,
      `Công việc đã thành. Bớt liều, lo giữ của, giữ sức khỏe và truyền lại kinh nghiệm cho con cháu.`,
      `Tuổi già thong thả, con cháu nên người. Phúc ông bà để lại che chở, sống lâu, nhà cửa êm ấm.`
    ];

    return [0, 1, 2, 3, 4, 5].map((i) => {
      const fromAge = startAge + i * 10;
      const toAge = fromAge + 9;
      return {
        index: i,
        ageRange: `${fromAge} - ${toAge} tuổi`,
        title: titles[i],
        detail: details[i]
      };
    });
  };

  const getTriadDetails = (cungMenh: string, napAm: string) => {
    return {
      title: `Ba cung chính: Cung Mệnh (${cungMenh}) - Cung Tài Bạch - Cung Quan Lộc`,
      overview: `Trong Tử Vi, ba cung Mệnh, Tiền bạc và Công việc nhìn chung về một hướng, cho thấy cái gốc của một đời người. Mệnh của bạn là ${napAm}.`,
      menh: `Cung Mệnh (${cungMenh}): Nói về con người bạn: tính cách, cốt cách, cách bạn đối diện với đời.`,
      tai: `Cung Tài Bạch: Nói về chuyện tiền bạc: tiền đến từ đâu, giữ được hay không.`,
      quan: `Cung Quan Lộc: Nói về công việc, nghề nghiệp và đường công danh.`,
      advice: `Lời khuyên: năm nào thấy trắc trở, bớt tiêu xài, dành tiền học thêm cho giỏi nghề và giúp người khác, khó khăn sẽ dịu đi.`
    };
  };

  const getRemediesList = (napAm: string, canChiYear: string) => {
    return [
      {
        type: 'Khi gặp sao xấu',
        desc: 'Sao xấu không đáng sợ nếu biết sống khéo. Sao báo va chạm, cạnh tranh thì đem sức ấy vào tập luyện, vào công việc. Sao báo hao tài thì đừng ham may rủi, để tiền ở nhiều chỗ chắc chắn.',
        badge: 'Biến dữ thành lành',
        color: 'border-orange-500/40 bg-orange-500/10 text-orange-300'
      },
      {
        type: 'Đón sao tốt',
        desc: `Người tuổi ${canChiYear}, mệnh ${napAm}, hợp mặc màu hợp mệnh. Làm việc lớn thì chọn ngày giờ tốt. Sống hiền, nói lời tử tế, phúc tự khắc đến.`,
        badge: 'Đón lộc',
        color: 'border-amber-500/40 bg-amber-500/10 text-amber-300'
      },
      {
        type: 'Đức năng thắng số',
        desc: 'Cổ nhân dạy: "Tâm còn chưa thiện, phong thủy vô ích. Bất hiếu cha mẹ, thờ cúng vô ích." Đổi vận tốt nhất không phải cúng bái tốn kém, mà là bỏ thói xấu, thương gia đình và làm điều tốt mỗi ngày.',
        badge: 'Sống tốt là đổi vận',
        color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
      }
    ];
  };

  // Danh sách các tab phân mục bình giải
  const topicsList = [
    { id: 'thayPhan', label: 'Thầy nói', icon: ScrollText, color: 'text-amber-400 border-amber-400/50 bg-amber-500/10' },
    { id: 'banMenh', label: 'Bản Mệnh & Tính Cách', icon: Sparkle, color: 'text-yellow-300 border-yellow-400/50 bg-yellow-500/10' },
    { id: 'congDanh', label: 'Tài Lộc & Công Danh', icon: Briefcase, color: 'text-emerald-400 border-emerald-400/50 bg-emerald-500/10' },
    { id: 'tinhDuyen', label: 'Tình duyên & vợ chồng', icon: Heart, color: 'text-rose-400 border-rose-400/50 bg-rose-500/10' },
    { id: 'vanHan', label: 'Vận Hạn Năm Nay', icon: AlertTriangle, color: 'text-orange-400 border-orange-400/50 bg-orange-500/10' },
    { id: 'nhanXet', label: 'Lời khuyên của thầy', icon: Flame, color: 'text-purple-300 border-purple-400/50 bg-purple-500/10' }
  ];

  const decadesList = profileSummary ? generateDecadesList(profileSummary.cuc, profileSummary.menhNguHanh) : [];
  const triadData = profileSummary ? getTriadDetails(profileSummary.cungMenh, profileSummary.menhNguHanh) : null;
  const remediesList = profileSummary ? getRemediesList(profileSummary.menhNguHanh, profileSummary.canChiYear) : [];

  const lifeDossier = profileSummary ? generateLifeDestinyDossier(profileSummary, palaces) : null;
  const forecastYear = new Date().getFullYear();
  const nextForecastYear = forecastYear + 1;
  const approximateAge = profileSummary ? forecastYear - Number(profileSummary.solarDate.slice(0, 4)) : null;
  // Lời thầy có phần vận hạn thì dùng; thiếu phần nào thì lấy phần tính trên máy
  const vanHanTaiCho = profileSummary
    ? tinhVanHanTaiCho(profileSummary, decadesList, getDecadeStartAge(profileSummary.cuc), forecastYear)
    : null;
  const vanHan: VanHanTaiCho = {
    daiVanTien: parsedSections?.daiVanTien || vanHanTaiCho?.daiVanTien || '',
    daiVanDuongThoi: parsedSections?.daiVanDuongThoi || vanHanTaiCho?.daiVanDuongThoi || '',
    daiVanBuocNgoat: parsedSections?.daiVanBuocNgoat || vanHanTaiCho?.daiVanBuocNgoat || '',
    tieuVan: parsedSections?.tieuVan || vanHanTaiCho?.tieuVan || '',
    hoaGiai: parsedSections?.hoaGiai || vanHanTaiCho?.hoaGiai || '',
  };
  const futureFortuneSpeech = profileSummary
    ? `${gender === 'nam' ? 'Về vận hạn sắp tới của huynh, tinh tú báo hiệu...' : 'Về thời vận của nàng trong giai đoạn này, có ba điều cần ghi tâm khắc cốt...'} ${vanHan.tieuVan} ${vanHan.hoaGiai}`
    : '';

  const dossierSpeechText = profileSummary && lifeDossier
    ? `Lá số cả đời của ${profileSummary.fullName}, tuổi ${profileSummary.canChiYear}, nạp âm ${profileSummary.menhNguHanh}: Tiền vận từ nhỏ đến 30 tuổi là lúc trui rèn bản lĩnh, học hỏi và tích lũy căn cơ. Trung vận từ 31 đến 55 tuổi là thời kỳ hoàng kim, bứt phá công danh và đại phát tài lộc. Hậu vận từ 56 tuổi trở đi an hưởng viên mãn phúc đức, con cháu hiển đạt vinh hoa. Lời khuyên vàng của thầy bói: Đức năng thắng số, hiếu thảo cha mẹ và làm việc thiện là phong thủy cải vận tốt nhất!`
    : '';

  const teacherSuggestionSpeech = profileSummary
    ? `${profileSummary.fullName} này, xem xong lá số Tử Vi rồi, thầy khuyên: Tử Vi là khung mệnh trời sinh ra, nhưng tướng tùy tâm sinh. Bạn nên soi chỉ tay hoặc xem tướng mặt ngay để đối chiếu xem hình tướng có ăn khớp với lá số hay không. Nếu muốn biết rõ khúc quanh đời mình, hãy xem tiếp mười năm đại vận ở dưới. Còn nếu đang có việc gấp cần quyết định ngay, hãy gieo một quẻ Kinh Dịch để ta bấm quẻ nhé!`
    : '';

  return (
    <div className="space-y-6">
      {/* KHUNG BỘ CHUYỂN ĐỔI LỊCH ÂM DƯƠNG & TỰ ĐỘNG AN SAO */}
      <div className="bg-gradient-to-r from-amber-500/20 via-purple-950/60 to-amber-500/20 border-2 border-amber-400/60 rounded-3xl p-5 sm:p-7 shadow-2xl relative overflow-hidden backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-center gap-4 justify-between pb-4 border-b border-amber-400/30">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-amber-400 overflow-hidden flex-shrink-0 shadow-lg relative bg-slate-900">
              <img
                src="/assets/manga_master.jpg"
                alt="Thầy bói"
                className="w-full h-full object-cover"
              />
              {isVoiceSpeaking && (
                <div className="absolute inset-0 bg-amber-400/20 animate-pulse flex items-center justify-center">
                  <Volume2 className="w-6 h-6 text-amber-300 animate-bounce" />
                </div>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">☯</span>
                <h3 className="font-mystic font-bold text-amber-300 text-base sm:text-lg">
                  Lập lá số Tử Vi
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
                Nhập ngày giờ sinh, âm hay dương lịch đều được, thầy tự đổi và lập lá số cho bạn.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => speakVoice(askQuestionScript)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-400/40 shadow active:scale-95 transition"
            >
              <Volume2 className={`w-3.5 h-3.5 text-amber-400 ${isVoiceSpeaking ? 'animate-bounce' : ''}`} />
              <span>{isVoiceSpeaking ? 'Đang hỏi...' : 'Nghe thầy hỏi'}</span>
            </button>
          </div>
        </div>

        {/* Tab chọn Dương lịch / Âm lịch */}
        <div className="mt-5 flex justify-center">
          <div className="bg-slate-950 p-1 rounded-2xl border border-amber-400/40 flex gap-1 shadow-inner">
            <button
              type="button"
              onClick={() => setCalendarMode('solar')}
              className={`flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                calendarMode === 'solar'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-amber-300'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>Theo dương lịch</span>
            </button>
            <button
              type="button"
              onClick={() => setCalendarMode('lunar')}
              className={`flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                calendarMode === 'lunar'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-purple-300'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>Theo âm lịch</span>
            </button>
          </div>
        </div>

        {/* Form nhập ngày tháng */}
        <form onSubmit={handleGenerateChart} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-amber-200 mb-1">Họ và tên:</label>
              <input
                type="text"
                required
                ref={oTenRef}
                value={fullName}
                onChange={(e) => handleNameChange(e.target.value)}
                onBlur={luuTen}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-amber-200 mb-1">Giới tính:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGender('nam')}
                  className={`py-2 text-xs rounded-xl font-bold border transition ${
                    gender === 'nam'
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                      : 'bg-slate-950 text-slate-400 border-slate-700'
                  }`}
                >
                  Nam
                </button>
                <button
                  type="button"
                  onClick={() => setGender('nu')}
                  className={`py-2 text-xs rounded-xl font-bold border transition ${
                    gender === 'nu'
                      ? 'bg-pink-600 text-white border-pink-400 shadow'
                      : 'bg-slate-950 text-slate-400 border-slate-700'
                  }`}
                >
                  Nữ
                </button>
              </div>
            </div>

            {calendarMode === 'solar' ? (
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-amber-200 mb-1">
                  Ngày sinh (dương lịch):
                </label>
                <BirthDateSelector
                  day={solarDay}
                  month={solarMonth}
                  year={solarYear}
                  onChange={(d, m, y) => {
                    setSolarDay(d);
                    setSolarMonth(m);
                    setSolarYear(y);
                  }}
                  theme="amber"
                  isLunar={false}
                />
              </div>
            ) : (
              <div className="lg:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-purple-200">
                    Ngày sinh (âm lịch):
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isLeapMonth}
                      onChange={(e) => handleLunarChange(lunarDay, lunarMonth, lunarYear, e.target.checked)}
                      className="rounded accent-amber-500"
                    />
                    <span>Tháng Nhuận</span>
                  </label>
                </div>
                <BirthDateSelector
                  day={lunarDay}
                  month={lunarMonth}
                  year={lunarYear}
                  onChange={(d, m, y) => handleLunarChange(d, m, y, isLeapMonth)}
                  theme="purple"
                  isLunar={true}
                  showCalendarPicker={false}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-amber-200 mb-1">Giờ sinh:</label>
              <select
                value={birthHour}
                onChange={(e) => setBirthHour(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none font-medium"
              >
                <option value="Tý (23h00 - 01h00)">Giờ Tý (23h00 - 01h00)</option>
                <option value="Sửu (01h00 - 03h00)">Giờ Sửu (01h00 - 03h00)</option>
                <option value="Dần (03h00 - 05h00)">Giờ Dần (03h00 - 05h00)</option>
                <option value="Mão (05h00 - 07h00)">Giờ Mão (05h00 - 07h00)</option>
                <option value="Thìn (07h00 - 09h00)">Giờ Thìn (07h00 - 09h00)</option>
                <option value="Tỵ (09h00 - 11h00)">Giờ Tỵ (09h00 - 11h00)</option>
                <option value="Ngọ (11h00 - 13h00)">Giờ Ngọ (11h00 - 13h00)</option>
                <option value="Mùi (13h00 - 15h00)">Giờ Mùi (13h00 - 15h00)</option>
                <option value="Thân (15h00 - 17h00)">Giờ Thân (15h00 - 17h00)</option>
                <option value="Dậu (17h00 - 19h00)">Giờ Dậu (17h00 - 19h00)</option>
                <option value="Tuất (19h00 - 21h00)">Giờ Tuất (19h00 - 21h00)</option>
                <option value="Hợi (21h00 - 23h00)">Giờ Hợi (21h00 - 23h00)</option>
              </select>
            </div>

            <div className="sm:col-span-2 flex justify-end items-end h-full pt-1">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-6 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 active:scale-95 transition disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Thầy đang luận lá số, chờ chừng một phút...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Lập lá số & nghe thầy nói</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Thông tin đối ứng thiên văn */}
        {astronomyData && (
          <div className="mt-4 p-4 bg-slate-950/90 border border-amber-400/40 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 flex items-start gap-2.5">
              <Sun className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-400 block font-semibold">Dương Lịch:</span>
                <span className="text-sm font-bold text-amber-300">
                  Ngày {solarDay}/{solarMonth}/{solarYear} • Giờ {birthHour.split(' ')[0]}
                </span>
              </div>
            </div>

            <div className="p-3 bg-purple-950/40 rounded-xl border border-purple-500/30 flex items-start gap-2.5">
              <Moon className="w-5 h-5 text-purple-300 flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-purple-300 block font-semibold">Âm lịch:</span>
                <span className="text-sm font-bold text-yellow-300">
                  Ngày {lunarDay}/{lunarMonth}/{lunarYear} {isLeapMonth ? '(Nhuận)' : ''}
                </span>
                <span className="text-[11px] text-emerald-300 block font-bold">
                  Năm {astronomyData.canChiYear} • Nạp Âm: {astronomyData.napAm}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div ref={ketQuaRef} className="scroll-mt-20" />
      {loading && (
        <div className="p-6 rounded-2xl bg-purple-950/40 border border-purple-500/30 flex flex-col items-center gap-3 text-center" role="status">
          <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
          <p className="text-base text-amber-200 font-semibold">Thầy đang xem lá số...</p>
          <p className="text-[13px] text-slate-400">Chờ chừng một phút, thầy xem xong sẽ hiện ngay ở đây.</p>
        </div>
      )}

      {/* KẾT QUẢ AN SAO VÀ CÁC PHẦN BÌNH GIẢI NGẮN GỌN VỚI GIỌNG THẦY BÓI */}
      {profileSummary && parsedSections && (
        <div className="space-y-6">
          {/* Summary Banner */}
          <div className="bg-gradient-to-r from-purple-950/90 via-slate-900 to-purple-950/90 border-2 border-amber-400/50 rounded-2xl p-5 sm:p-6 shadow-2xl grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 block font-medium">Người xem</span>
              <span className="text-base font-bold text-amber-300">{profileSummary.fullName}</span>
              <span className="text-xs text-slate-400 block mt-0.5">
                ({profileSummary.gender === 'nam' ? 'Nam' : 'Nữ'})
              </span>
            </div>

            <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 block font-medium">Năm, tháng, ngày sinh theo can chi</span>
              <span className="text-base font-bold text-amber-300">{profileSummary.canChiYear}</span>
              <span className="text-xs text-purple-300 block mt-0.5">Tháng {profileSummary.canChiMonth}</span>
            </div>

            <div className="p-3 bg-slate-950/70 rounded-xl border border-amber-500/40 relative overflow-hidden">
              <div className="absolute top-1 right-1 text-amber-400 text-[10px]">★</div>
              <span className="text-[11px] text-amber-300/90 block font-medium">Mệnh</span>
              <span className="text-base font-bold text-yellow-300">{profileSummary.menhNguHanh}</span>
              <span className="text-xs text-emerald-400 block mt-0.5 font-semibold">Cục: {profileSummary.cuc}</span>
            </div>

            <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 block font-medium">Cung Mệnh & Thân</span>
              <span className="text-base font-bold text-amber-300">{profileSummary.cungMenh}</span>
              <span className="text-xs text-amber-400 block mt-0.5">Thân cư {profileSummary.cungThan}</span>
            </div>
          </div>

          {/* KHUNG BÌNH GIẢI CHIA NHỎ: LỜI THẦY PHÁN VÀ NHẬN XÉT CÓ PHÁT ÂM */}
          <div className="bg-slate-950 border-2 border-amber-400/50 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-5">
            
            {/* Header chuyên mục & Nút Lưu */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-400 shadow">
                  <ScrollText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-mystic text-lg sm:text-xl font-bold text-amber-300 flex items-center gap-2">
                    <span>Thầy nói gì về lá số này</span>
                    {isVoiceSpeaking && (
                      <span className="flex items-center gap-1 text-xs text-emerald-400 font-sans font-semibold animate-pulse">
                        <Volume2 className="w-3.5 h-3.5 animate-bounce" />
                        <span>Đang đọc...</span>
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Bấm từng mục bên dưới để đọc hoặc nghe thầy nói
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isVoiceSpeaking ? (
                  <button
                    onClick={stopVoice}
                    className="px-3 py-1.5 rounded-xl bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-700 text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Dừng Đọc</span>
                  </button>
                ) : (
                  <button
                    onClick={() => speakVoice(parsedSections[activeTopic], activeTopic)}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/50 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 shadow"
                  >
                    <Play className="w-3.5 h-3.5 text-amber-400" />
                    <span>Nghe thầy đọc</span>
                  </button>
                )}

                <div className="px-3.5 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 shadow">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Đã tự động lưu hồ sơ</span>
                </div>
              </div>
            </div>

            {/* DANH SÁCH 6 TAB / NÚT CHỌN CHUYÊN MỤC NHỎ */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {topicsList.map((topic) => {
                const Icon = topic.icon;
                const isActive = activeTopic === topic.id;
                return (
                  <button
                    key={topic.id}
                    onClick={() => {
                      setActiveTopic(topic.id as any);
                      speakVoice(parsedSections[topic.id as keyof ParsedTuViSections], topic.id);
                    }}
                    className={`p-3 rounded-2xl text-left border transition-all flex flex-col justify-between gap-2 shadow ${
                      isActive
                        ? 'bg-slate-900 border-amber-400 ring-2 ring-amber-400/30 scale-[1.02]'
                        : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
                      {currentlySpeakingSection === topic.id && isVoiceSpeaking && (
                        <Volume2 className="w-3 h-3 text-emerald-400 animate-bounce" />
                      )}
                    </div>
                    <span className={`text-xs font-bold leading-tight ${isActive ? 'text-amber-300' : 'text-slate-300'}`}>
                      {topic.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* VÙNG NỘI DUNG CHI TIẾT CỦA PHẦN ĐANG CHỌN */}
            <div className="p-5 sm:p-6 rounded-2xl bg-slate-900/90 border border-amber-400/30 shadow-inner relative overflow-hidden">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <h4 className="font-mystic font-bold text-base text-amber-300">
                    {topicsList.find(t => t.id === activeTopic)?.label}
                  </h4>
                </div>

                <button
                  onClick={() => speakVoice(parsedSections[activeTopic], activeTopic)}
                  className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 transition"
                  title="Nghe lại đoạn này"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Nghe lại</span>
                </button>
              </div>

              {/* Lời thầy phán dạng thơ kiếm hiệp nổi bật */}
              {activeTopic === 'thayPhan' ? (
                <div className="bg-gradient-to-r from-amber-500/10 via-yellow-500/15 to-amber-500/10 p-5 rounded-2xl border-l-4 border-amber-400 my-2">
                  <p className="font-serif-title text-base sm:text-lg text-amber-200 italic leading-relaxed whitespace-pre-line text-center sm:text-left">
                    "{parsedSections.thayPhan}"
                  </p>
                </div>
              ) : activeTopic === 'nhanXet' ? (
                <div className="bg-purple-950/30 p-5 rounded-2xl border-l-4 border-purple-400 my-2">
                  <span className="text-[11px] font-bold text-purple-300 tracking-wider block mb-1">
                    Thầy dặn:
                  </span>
                  <p className="text-sm text-purple-100 leading-relaxed whitespace-pre-line">
                    {parsedSections.nhanXet}
                  </p>
                </div>
              ) : (
                <div className="text-sm sm:text-base text-slate-200 leading-relaxed whitespace-pre-line py-1">
                  {parsedSections[activeTopic]}
                </div>
              )}
            </div>

          </div>

          <KhoiGap icon="📅" tieuDe="Vận hạn sắp tới" moTa="Mười năm này, năm nay và năm tới nên làm gì">
          {profileSummary && (
            <section className="relative overflow-hidden rounded-3xl border border-purple-400/40 bg-gradient-to-br from-slate-950 via-indigo-950/60 to-slate-950 p-5 shadow-xl sm:p-7 space-y-5">
              <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-purple-500/10 blur-3xl" />
              <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="inline-flex rounded-full border border-purple-300/30 bg-purple-400/10 px-3 py-1 text-[10px] font-bold tracking-wider text-purple-200">Lá số của {profileSummary.fullName} · {profileSummary.canChiYear}</span>
                  <h3 className="mt-2 flex items-center gap-2 font-mystic text-xl font-bold text-amber-200"><Calendar className="h-5 w-5 text-amber-300" /> Vận hạn sắp tới</h3>
                  <p className="mt-1 text-xs text-slate-300">Các mốc tuổi và gợi ý cho {forecastYear}–{nextForecastYear}.</p>
                </div>
                <button
                  type="button"
                  onClick={() => speakVoice(futureFortuneSpeech, 'future_fortune', gender === 'nam' ? 'female' : 'male')}
                  className="min-h-11 shrink-0 rounded-xl border border-amber-300/50 bg-amber-400/10 px-4 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20 active:scale-95"
                >
                  <span className="inline-flex items-center gap-2"><Volume2 className="h-4 w-4" /> Nghe vận hạn sắp tới</span>
                </button>
              </div>

              <div className="relative grid grid-cols-1 gap-3 md:grid-cols-3">
                {[
                  { label: 'Mười năm trước', text: vanHan.daiVanTien, icon: '✦', color: 'border-sky-400/30 bg-sky-950/30 text-sky-200' },
                  { label: 'Mười năm hiện tại', text: vanHan.daiVanDuongThoi, icon: '☯', color: 'border-amber-400/40 bg-amber-950/25 text-amber-100' },
                  { label: 'Bước ngoặt', text: vanHan.daiVanBuocNgoat, icon: '✧', color: 'border-emerald-400/30 bg-emerald-950/25 text-emerald-100' }
                ].map((item) => (
                  <article key={item.label} className={`rounded-2xl border p-4 ${item.color}`}>
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-wide"><span>{item.icon}</span><span>{item.label}</span></div>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">{item.text}</p>
                  </article>
                ))}
              </div>

              <div className="relative grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <article className="rounded-2xl border border-rose-400/30 bg-rose-950/20 p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-rose-300/40 bg-rose-400/10 px-2.5 py-1 text-[10px] font-bold text-rose-200">Cảnh Báo Vận Hạn {forecastYear}-{nextForecastYear}</span>
                    {approximateAge !== null && <span className="text-[10px] text-slate-400">Khoảng {approximateAge} tuổi dương</span>}
                  </div>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">{vanHan.tieuVan}</p>
                </article>
                <article className="rounded-2xl border border-teal-400/30 bg-teal-950/20 p-4">
                  <div className="mb-2 text-[11px] font-bold tracking-wide text-teal-200">Nên làm gì</div>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">{vanHan.hoaGiai}</p>
                </article>
              </div>
            </section>
          )}
          </KhoiGap>

          {/* BẢNG CHI TIẾT LÝ GIẢI BẢN MỆNH CẢ ĐỜI (LIFELONG DESTINY DOSSIER) */}
          <KhoiGap icon="📖" tieuDe="Đọc lá số cả đời" moTa="Tuổi trẻ, trung niên, về già và chuyện chính của đời người">
          {lifeDossier && (
            <div className="bg-slate-950/95 border-2 border-amber-400/60 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-6 backdrop-blur-xl relative overflow-hidden">
              {/* Glowing decorative ambient */}
              <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

              {/* Header: Title, Description & Voice button */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-amber-400/30 pb-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/30 to-purple-600/30 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow-lg flex-shrink-0">
                    <ScrollText className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 font-bold tracking-wider">
                        Cả đời
                      </span>
                      <span className="text-xs text-purple-300 flex items-center gap-1 font-semibold">
                        <Sparkle className="w-3 h-3 text-amber-400" />
                        Trọn một đời
                      </span>
                    </div>
                    <h3 className="font-mystic text-lg sm:text-2xl font-bold text-amber-300 mt-1">
                      Đọc lá số cả đời
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                      Lá số cả đời: tuổi trẻ, trung niên, về già và năm chuyện chính của đời người, cho <strong className="text-amber-300">{profileSummary.fullName}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
                  <button
                    onClick={() => speakVoice(dossierSpeechText, 'life_dossier')}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/50 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 shadow"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Nghe thầy đọc cả đời</span>
                  </button>
                </div>
              </div>

              {/* Sub-tabs / Filter Buttons */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'tamKy', label: 'Ba chặng đời' },
                  { id: 'fivePillars', label: 'Năm mặt chính' },
                  { id: 'scores', label: 'Từng mặt & cách cải vận' }
                ].map((tb) => (
                  <button
                    key={tb.id}
                    onClick={() => setLifeDossierTab(tb.id as any)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition border ${
                      lifeDossierTab === tb.id
                        ? 'bg-amber-500/20 text-amber-300 border-amber-400 ring-1 ring-amber-400/40 shadow'
                        : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {tb.label}
                  </button>
                ))}
              </div>

              {/* PHẦN 1: TAM KỲ VẬN MỆNH CẢ ĐỜI (TIỀN - TRUNG - HẬU VẬN) */}
              {(lifeDossierTab === 'all' || lifeDossierTab === 'tamKy') && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-mystic font-bold text-base text-amber-300 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-amber-400" />
                      <span>1. Ba chặng đời người</span>
                    </h4>
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      Tuổi trẻ • Trung niên • Về già
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {/* Tiền Vận */}
                    <div className="p-4 rounded-2xl bg-slate-900/80 border border-blue-500/30 flex flex-col justify-between gap-3 shadow hover:border-blue-400 transition">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${lifeDossier.tienVan.badgeColor}`}>
                            {lifeDossier.tienVan.ageRange}
                          </span>
                          <span className="text-[11px] text-blue-300 font-semibold">Khởi Nghiệp</span>
                        </div>
                        <h5 className="font-mystic font-bold text-sm text-blue-200">
                          {lifeDossier.tienVan.title}
                        </h5>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {lifeDossier.tienVan.detail}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-950 border border-blue-500/20 text-[11px] text-blue-300 font-medium">
                        🔑 {lifeDossier.tienVan.keyword}
                      </div>
                    </div>

                    {/* Trung Vận */}
                    <div className="p-4 rounded-2xl bg-gradient-to-b from-amber-950/40 to-slate-900/90 border-2 border-amber-400/50 flex flex-col justify-between gap-3 shadow-xl hover:border-amber-400 transition relative overflow-hidden">
                      <div className="absolute top-1 right-2 text-amber-400 text-xs font-bold animate-pulse">★ Hoàng Kim</div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${lifeDossier.trungVan.badgeColor}`}>
                            {lifeDossier.trungVan.ageRange}
                          </span>
                        </div>
                        <h5 className="font-mystic font-bold text-sm text-amber-300">
                          {lifeDossier.trungVan.title}
                        </h5>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          {lifeDossier.trungVan.detail}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-950 border border-amber-500/30 text-[11px] text-amber-300 font-bold">
                        🔥 {lifeDossier.trungVan.keyword}
                      </div>
                    </div>

                    {/* Hậu Vận */}
                    <div className="p-4 rounded-2xl bg-slate-900/80 border border-emerald-500/30 flex flex-col justify-between gap-3 shadow hover:border-emerald-400 transition">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${lifeDossier.hauVan.badgeColor}`}>
                            {lifeDossier.hauVan.ageRange}
                          </span>
                          <span className="text-[11px] text-emerald-300 font-semibold">An Khang</span>
                        </div>
                        <h5 className="font-mystic font-bold text-sm text-emerald-200">
                          {lifeDossier.hauVan.title}
                        </h5>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {lifeDossier.hauVan.detail}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-950 border border-emerald-500/20 text-[11px] text-emerald-300 font-medium">
                        🌿 {lifeDossier.hauVan.keyword}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PHẦN 2: BẢNG 5 TRỤ CỘT CUỘC ĐỜI (NGŨ TRỤ CỐT TỦY) */}
              {(lifeDossierTab === 'all' || lifeDossierTab === 'fivePillars') && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-mystic font-bold text-base text-amber-300 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-amber-400" />
                      <span>2. Năm mặt chính của đời</span>
                    </h4>
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      Tính cách • Công việc • Tiền bạc • Hôn nhân • Sức khỏe
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {lifeDossier.fivePillars.map((p, idx) => {
                      const pillarIcons = [Sparkles, Briefcase, Award, Heart, ShieldAlert];
                      const Icon = pillarIcons[idx] || Sparkles;
                      return (
                        <div
                          key={p.id}
                          className={`p-4 rounded-2xl border ${p.color} bg-slate-950/80 flex flex-col justify-between gap-3 shadow hover:scale-[1.01] transition`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                              <span className="font-mystic font-bold text-sm flex items-center gap-1.5">
                                <Icon className="w-4 h-4" />
                                <span>{p.title}</span>
                              </span>
                            </div>
                            <span className="text-[11px] text-amber-300/80 font-semibold block">
                              {p.subtitle}
                            </span>
                            <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 font-medium">
                              ⭐ <strong>Điểm then chốt:</strong> {p.keyFact}
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed pt-1">
                              {p.deepAnalysis}
                            </p>
                          </div>

                          <div className="p-2.5 rounded-xl bg-purple-950/30 border border-purple-500/20 text-[11px] text-purple-200">
                            💡 <strong>Lời khuyên:</strong> {p.advice}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PHẦN 3: THƯỚC ĐO CÁT HUNG & BÍ PHÁP CẢI VẬN TRỌN ĐỜI */}
              {(lifeDossierTab === 'all' || lifeDossierTab === 'scores') && (
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Thước Đo Chỉ Số Cát Hung */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-amber-400/30 space-y-3.5 shadow">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <h5 className="font-mystic font-bold text-sm sm:text-base text-amber-300 flex items-center gap-2">
                          <Award className="w-4 h-4 text-amber-400" />
                          <span>Vận Từng Mặt Trong Đời</span>
                        </h5>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-400/30">
                          Theo sao ở từng cung
                        </span>
                      </div>

                      <div className="space-y-3">
                        {lifeDossier.destinyScores.map((sc, i) => (
                          <div key={i} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-200">{sc.label}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-purple-300 font-bold">
                                  {sc.level}
                                </span>
                              </div>
                            </div>
                            <span className="text-[10px] text-slate-400 block pt-0.5">
                              {sc.comment}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bí Pháp Cải Vận Trọn Đời Của Thầy Bói */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-purple-950/40 via-slate-900 to-purple-950/40 border border-amber-400/40 space-y-3.5 shadow">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <h5 className="font-mystic font-bold text-sm sm:text-base text-amber-300 flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-amber-400" />
                          <span>Cách cải vận</span>
                        </h5>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/30">
                          Mẹo phong thủy
                        </span>
                      </div>

                      <div className="space-y-2.5 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-0.5">
                          <span className="text-slate-400 font-semibold block">🎨 Màu hợp mệnh:</span>
                          <span className="text-amber-300 font-bold">{lifeDossier.masterRemedy.luckyColors}</span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-0.5">
                          <span className="text-slate-400 font-semibold block">🧭 Hướng tốt:</span>
                          <span className="text-emerald-300 font-bold">{lifeDossier.masterRemedy.luckyDirections}</span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-0.5">
                          <span className="text-slate-400 font-semibold block">⏰ Giờ tốt:</span>
                          <span className="text-yellow-300 font-bold">{lifeDossier.masterRemedy.goldenHours}</span>
                        </div>

                        <div className="p-3 rounded-xl bg-amber-500/10 border-l-4 border-amber-400 text-amber-200 italic font-serif-title leading-relaxed">
                          "📜 {lifeDossier.masterRemedy.lifeMaxim}"
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}
          </KhoiGap>

          {/* 12 Cung Tử Vi Matrix */}
          <KhoiGap icon="🔭" tieuDe="Các sao ở 12 cung" moTa="Cho ai muốn xem kỹ lá số">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-mystic text-lg font-bold text-amber-300 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  <span>Bát Quái Thập Nhị Cung (Khởi từ Cung {profileSummary.cungMenh}):</span>
                </h3>
                <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-400/30">
                  12 cung trên lá số
                </span>
              </div>
  
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {palaces.map((palace, i) => (
                  <div
                    key={i}
                    className="bg-slate-950/90 border border-slate-800 hover:border-amber-400/50 p-3.5 rounded-xl transition duration-300 group shadow"
                  >
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-2">
                      <span className="font-mystic font-bold text-sm text-amber-300 group-hover:text-amber-200">
                        Cung {palace.name}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1 mb-2">
                      {palace.stars.map((st, idx) => (
                        <span key={idx} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-amber-400/90 border border-amber-500/20">
                          {st}
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2">
                      {palace.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </KhoiGap>

          {/* KHU VỰC BƯỚC TIẾP THEO: XEM TIẾP SÂU HƠN HOẶC XEM CÁI KHÁC */}
          <KhoiGap icon="🧭" tieuDe="Hỏi thêm thầy, xem tiếp" moTa="Đại vận từng mười năm, hỏi riêng một việc, hoặc xem môn khác">
          <div className="bg-slate-950/95 border-2 border-amber-400/60 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-6 backdrop-blur-xl relative overflow-hidden">
            {/* Background glowing ambient effect */}
            <div className="absolute -top-24 -right-24 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* THẦY BÓI GIANG HỒ TRỰC TIẾP CHỈ ĐIỂM XEM GÌ TIẾP THEO */}
            <div className="p-4 sm:p-6 rounded-3xl bg-gradient-to-r from-amber-500/15 via-purple-950/70 to-amber-500/15 border-2 border-amber-400/60 shadow-2xl space-y-4 relative overflow-hidden backdrop-blur-xl">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-amber-400/30 pb-3.5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 border-amber-400 overflow-hidden flex-shrink-0 shadow-lg relative bg-slate-900 ring-2 ring-amber-400/40">
                    <img
                      src="/assets/manga_master.jpg"
                      alt="Thầy Bói Giang Hồ"
                      className="w-full h-full object-cover"
                    />
                    {isVoiceSpeaking && (
                      <div className="absolute inset-0 bg-amber-400/25 animate-pulse flex items-center justify-center">
                        <Volume2 className="w-6 h-6 text-amber-300 animate-bounce" />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-amber-400 text-lg">☯</span>
                      <h4 className="font-mystic font-bold text-amber-300 text-base sm:text-lg">
                        Xem xong Tử Vi, nên xem gì tiếp?
                      </h4>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Gợi ý riêng cho <span className="text-amber-300 font-semibold">{profileSummary.fullName}</span> (Tuổi {profileSummary.canChiYear} • Mệnh {profileSummary.menhNguHanh})
                    </p>
                  </div>
                </div>

                {/* Nút nghe thầy bói khuyên */}
                <button
                  onClick={() => speakVoice(teacherSuggestionSpeech, 'teacher_suggestion')}
                  className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/60 text-xs sm:text-sm font-bold flex items-center gap-2 transition active:scale-95 shadow self-start sm:self-auto flex-shrink-0"
                >
                  <Volume2 className={`w-4 h-4 text-amber-400 ${isVoiceSpeaking ? 'animate-bounce' : ''}`} />
                  <span>Nghe thầy khuyên</span>
                </button>
              </div>

              {/* Lời thầy bói dặn dò */}
              <div className="bg-slate-950/80 p-4 rounded-2xl border border-amber-500/30 text-xs sm:text-sm text-slate-200 leading-relaxed">
                <p className="italic text-amber-200 font-serif-title leading-relaxed">
                  "Lá số Tử Vi là <strong>'Bản Mệnh Trời Ban'</strong>, nhưng cổ nhân có dạy: <em>'Nhất Mệnh, Nhị Vận, Tam Phong Thủy, Tứ Tích Âm Đức, Ngũ Tướng Mạo'</em>. Muốn biết số mệnh này trong đời thực ra sao, ta chỉ điểm cho bạn 3 hướng tiếp theo:"
                </p>
              </div>

              {/* 3 Lựa chọn gợi ý có nút bấm chuyển nhanh */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {/* Gợi ý 1 */}
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-400/50 hover:border-amber-400 transition flex flex-col justify-between gap-3 shadow">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40">
                        Nên xem nhất
                      </span>
                      <span className="text-amber-400 text-xs font-semibold">So với dáng người</span>
                    </div>
                    <h5 className="font-mystic font-bold text-sm text-amber-200 mt-2">
                      1. Xem chỉ tay & tướng mặt
                    </h5>
                    <p className="text-xs text-slate-300 mt-1 line-clamp-2">
                      Chụp tay và mặt, xem có khớp với điều lá số Tử Vi vừa nói không.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => onNavigateTab?.('facepalm', 'palm')}
                      className="flex-1 py-2 px-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/50 text-xs font-bold transition flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      <Hand className="w-3.5 h-3.5" />
                      <span>Soi Chỉ Tay</span>
                    </button>
                    <button
                      onClick={() => onNavigateTab?.('facepalm', 'face')}
                      className="flex-1 py-2 px-2.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-400/50 text-xs font-bold transition flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Xem Tướng Mặt</span>
                    </button>
                  </div>
                </div>

                {/* Gợi ý 2 */}
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-indigo-400/50 hover:border-indigo-400 transition flex flex-col justify-between gap-3 shadow">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/40">
                        Nên xem
                      </span>
                      <span className="text-indigo-400 text-xs font-semibold">Mười năm</span>
                    </div>
                    <h5 className="font-mystic font-bold text-sm text-indigo-200 mt-2">
                      2. Xem kỹ mười năm tới
                    </h5>
                    <p className="text-xs text-slate-300 mt-1 line-clamp-2">
                      Xem chặng đường 10 năm hiện tại của bạn đang vượng hay suy, hoặc hỏi điều riêng bạn đang băn khoăn.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => {
                        setNextActionTab('deep_dive');
                        setDeepDiveTopic('decade');
                      }}
                      className="flex-1 py-2 px-2.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-400/50 text-xs font-bold transition flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Xem mười năm</span>
                    </button>
                    <button
                      onClick={() => {
                        setNextActionTab('deep_dive');
                        setDeepDiveTopic('qa');
                      }}
                      className="flex-1 py-2 px-2.5 rounded-xl bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-300 border border-yellow-400/50 text-xs font-bold transition flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Hỏi Thầy Bói</span>
                    </button>
                  </div>
                </div>

                {/* Gợi ý 3 */}
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-400/50 hover:border-emerald-400 transition flex flex-col justify-between gap-3 shadow">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                        Việc gấp ⚡
                      </span>
                      <span className="text-emerald-400 text-xs font-semibold">Hỏi việc</span>
                    </div>
                    <h5 className="font-mystic font-bold text-sm text-emerald-200 mt-2">
                      3. Hỏi Kim Quy việc gấp
                    </h5>
                    <p className="text-xs text-slate-300 mt-1 line-clamp-2">
                      Đang phân vân chuyện làm ăn, đổi việc hay ký giấy tờ? Gieo ba đồng xu xin một quẻ.
                    </p>
                  </div>
                  <div className="pt-1">
                    <button
                      onClick={() => onNavigateTab?.('home')}
                      className="w-full py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/50 text-xs font-bold transition flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Xoa mai rùa xin quẻ</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Header Call to Action */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/30 to-purple-600/30 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow-lg flex-shrink-0">
                  <Sparkles className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 font-semibold tracking-wider">
                      Xem thêm
                    </span>
                    <span className="text-xs text-purple-300 flex items-center gap-1">
                      <Sparkle className="w-3 h-3 text-amber-400" />
                      Tùy bạn
                    </span>
                  </div>
                  <h3 className="font-mystic text-lg sm:text-xl font-bold text-amber-300 mt-1">
                    Hoặc tự chọn món muốn xem:
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                    Xem kỹ mười năm tới, chuyện tiền và việc, hoặc thử món khác.
                  </p>
                </div>
              </div>

              {/* 2 NÚT CHÍNH: XEM TIẾP SÂU HƠN HOẶC XEM CÁI KHÁC */}
              <div className="flex items-center gap-2 p-1.5 bg-slate-900 border border-amber-500/30 rounded-2xl flex-shrink-0 self-start md:self-auto shadow-inner">
                <button
                  onClick={() => setNextActionTab('deep_dive')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 ${
                    nextActionTab === 'deep_dive'
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 shadow-md font-extrabold'
                      : 'text-slate-300 hover:text-amber-300'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Xem kỹ hơn</span>
                </button>

                <button
                  onClick={() => setNextActionTab('explore_others')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 ${
                    nextActionTab === 'explore_others'
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md font-extrabold'
                      : 'text-slate-300 hover:text-purple-300'
                  }`}
                >
                  <Compass className="w-4 h-4" />
                  <span>Xem món khác</span>
                </button>
              </div>
            </div>

            {/* TAB 1: XEM TIẾP SÂU HƠN */}
            {nextActionTab === 'deep_dive' && (
              <div className="space-y-5">
                {/* 4 Chuyên đề luận giải sâu */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { id: 'decade', label: 'Mười năm một vận', icon: Calendar, desc: 'Từng chặng mười năm trong đời' },
                    { id: 'triad', label: 'Bản thân, tiền và việc', icon: Activity, desc: 'Ba cung quyết định thành bại' },
                    { id: 'remedy', label: 'Gỡ hạn & cải vận', icon: ShieldAlert, desc: 'Biến xấu thành tốt' },
                    { id: 'qa', label: 'Hỏi thầy', icon: HelpCircle, desc: 'Hỏi gì về lá số cũng được' }
                  ].map(tab => {
                    const Icon = tab.icon;
                    const isActive = deepDiveTopic === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setDeepDiveTopic(tab.id as any)}
                        className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between gap-1.5 shadow ${
                          isActive
                            ? 'bg-slate-900 border-amber-400 ring-2 ring-amber-400/30'
                            : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
                          {isActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />}
                        </div>
                        <div>
                          <div className={`text-xs font-bold leading-tight ${isActive ? 'text-amber-300' : 'text-slate-300'}`}>
                            {tab.label}
                          </div>
                          <div className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                            {tab.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* NỘI DUNG CHUYÊN ĐỀ 1: 10 NĂM ĐẠI VẬN */}
                {deepDiveTopic === 'decade' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-amber-400/30 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <div>
                        <h4 className="font-mystic font-bold text-base text-amber-300 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-amber-400" />
                          <span>6 Giai Đoạn Đại Vận Cuộc Đời (Khởi từ Cục: {profileSummary.cuc})</span>
                        </h4>
                        <p className="text-xs text-slate-400">
                          Bấm từng chặng mười năm để đọc hoặc nghe thầy nói:
                        </p>
                      </div>

                      <button
                        onClick={() => {
                          const item = decadesList[selectedDecadeIdx];
                          if (item) {
                            speakVoice(`Đại vận ${item.ageRange}, ${item.title}: ${item.detail}`, `decade_${selectedDecadeIdx}`);
                          }
                        }}
                        className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/50 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 shadow"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                        <span>Nghe thầy đọc chặng này</span>
                      </button>
                    </div>

                    {/* Vạch chọn 6 Đại vận */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                      {decadesList.map((d, idx) => {
                        const isChosen = selectedDecadeIdx === idx;
                        return (
                          <button
                            key={idx}
                            onClick={() => {
                              setSelectedDecadeIdx(idx);
                              speakVoice(`Đại vận ${d.ageRange}, ${d.title}: ${d.detail}`, `decade_${idx}`);
                            }}
                            className={`p-2.5 rounded-xl border text-center transition ${
                              isChosen
                                ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/40 text-amber-200'
                                : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 text-slate-400'
                            }`}
                          >
                            <span className="block text-xs font-extrabold text-amber-300">
                              {d.ageRange}
                            </span>
                            <span className="block text-[10px] text-slate-300 truncate mt-0.5">
                              {d.title.split(' ')[0]} {d.title.split(' ')[1] || ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Chi tiết đại vận đang chọn */}
                    {decadesList[selectedDecadeIdx] && (
                      <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/20 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-400/30">
                            {decadesList[selectedDecadeIdx].ageRange} • {decadesList[selectedDecadeIdx].title}
                          </span>
                          <span className="text-[11px] text-purple-300">
                            Khởi vận: {profileSummary.cuc}
                          </span>
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed pt-1">
                          {decadesList[selectedDecadeIdx].detail}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* NỘI DUNG CHUYÊN ĐỀ 2: TAM HỢP MỆNH - TÀI - QUAN */}
                {deepDiveTopic === 'triad' && triadData && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-amber-400/30 space-y-4">
                    <div className="border-b border-slate-800 pb-3">
                      <h4 className="font-mystic font-bold text-base text-amber-300 flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-400" />
                        <span>{triadData.title}</span>
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {triadData.overview}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-slate-950/90 border border-amber-400/30 space-y-1.5">
                        <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          <span>1. Cung Mệnh (con người bạn)</span>
                        </span>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {triadData.menh}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-950/90 border border-emerald-400/30 space-y-1.5">
                        <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
                          <span>2. Cung Quan Lộc (công việc)</span>
                        </span>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {triadData.quan}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-950/90 border border-yellow-400/30 space-y-1.5">
                        <span className="text-xs font-bold text-yellow-300 flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-yellow-400" />
                          <span>3. Cung Tài Bạch (tiền bạc)</span>
                        </span>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {triadData.tai}
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-purple-950/40 border border-purple-500/30 flex items-start gap-2.5">
                      <Sparkle className="w-4 h-4 text-amber-300 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-purple-200 leading-relaxed">
                        {triadData.advice}
                      </p>
                    </div>
                  </div>
                )}

                {/* NỘI DUNG CHUYÊN ĐỀ 3: HÓA GIẢI HUNG TINH & CẢI MỆNH */}
                {deepDiveTopic === 'remedy' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-amber-400/30 space-y-4">
                    <div className="border-b border-slate-800 pb-3">
                      <h4 className="font-mystic font-bold text-base text-amber-300 flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-orange-400" />
                        <span>Hóa Hung Vi Cát & Kích Hoạt Vận Khí Cho Mệnh {profileSummary.menhNguHanh}</span>
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Đức năng thắng số: sống tử tế và biết lựa lúc thì vận xấu cũng nhẹ đi.
                      </p>
                    </div>

                    <div className="space-y-3">
                      {remediesList.map((item, idx) => (
                        <div key={idx} className={`p-4 rounded-xl border ${item.color} space-y-1.5 shadow`}>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">{item.type}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-950 border border-current font-bold tracking-wider">
                              {item.badge}
                            </span>
                          </div>
                          <p className="text-xs text-slate-200 leading-relaxed">
                            {item.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* NỘI DUNG CHUYÊN ĐỀ 4: HỎI THẦY BÓI TRỰC TIẾP */}
                {deepDiveTopic === 'qa' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-amber-400/30 space-y-4">
                    <div className="border-b border-slate-800 pb-3">
                      <h4 className="font-mystic font-bold text-base text-amber-300 flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-purple-400" />
                        <span>Hỏi thầy về lá số này</span>
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Chọn một câu có sẵn hoặc tự gõ điều bạn đang lo:
                      </p>
                    </div>

                    {/* Câu hỏi gợi ý nhanh */}
                    <div className="flex flex-wrap gap-2">
                      {[
                        "Năm nay tôi có nên chuyển việc hay khởi sự kinh doanh không?",
                        "Về già tôi có dư dả, có nhà có đất không?",
                        "Bao giờ chuyện tình duyên của tôi mới êm?",
                        "Sức khỏe và đi lại trong 1-2 năm tới cần lưu ý gì?"
                      ].map((promptQ, qIdx) => (
                        <button
                          key={qIdx}
                          onClick={() => {
                            setQaInput(promptQ);
                            handleAskQuestion(promptQ);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-400/50 text-xs text-slate-300 hover:text-amber-300 transition text-left flex items-center gap-1.5"
                        >
                          <span className="text-amber-400 text-xs">💬</span>
                          <span>{promptQ}</span>
                        </button>
                      ))}
                    </div>

                    {/* Ô nhập câu hỏi riêng */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={qaInput}
                        onChange={(e) => setQaInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAskQuestion();
                          }
                        }}
                        placeholder="Gõ câu hỏi, ví dụ: Khi nào tôi mua được nhà?"
                        className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 text-xs sm:text-sm text-slate-200 placeholder-slate-500 outline-none transition"
                      />
                      <button
                        onClick={() => handleAskQuestion()}
                        disabled={qaLoading || !qaInput.trim()}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition disabled:opacity-50 active:scale-95 shadow"
                      >
                        {qaLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Thầy đang xem...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            <span>Hỏi Thầy</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Khung hiển thị câu trả lời của thầy bói */}
                    {qaAnswer && (
                      <div className="p-4 rounded-xl bg-gradient-to-r from-purple-950/40 via-slate-950 to-purple-950/40 border border-amber-400/40 space-y-2 mt-3 animate-fadeIn">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                            <span>Thầy gợi ý:</span>
                          </span>
                          <button
                            onClick={() => speakVoice(qaAnswer, 'qa_response')}
                            className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Nghe đọc</span>
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                          {qaAnswer}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: XEM CÁI KHÁC (CHỈ TAY, TƯỚNG VẬN, KINH DỊCH, THẦN SỐ HỌC...) */}
            {nextActionTab === 'explore_others' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-400">
                    Bấm vào món muốn xem tiếp:
                  </p>
                  <span className="text-xs text-amber-400 font-semibold hidden sm:inline">
                    ☯ Xem thêm món khác
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {/* Card 1: Xem Chỉ Tay */}
                  <div
                    onClick={() => onNavigateTab?.('facepalm', 'palm')}
                    className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-400/60 transition group cursor-pointer shadow-lg hover:shadow-amber-500/10 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 mb-2.5 group-hover:scale-110 transition">
                        <Hand className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-mystic font-bold text-amber-300 text-sm group-hover:text-amber-200">
                          Xem chỉ tay
                        </h4>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                          Chụp ảnh
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        Xem ba đường chỉ chính trong lòng bàn tay có khớp với lá số vừa lập không.
                      </p>
                    </div>
                    <div className="flex items-center text-xs font-semibold text-amber-400 group-hover:translate-x-1 transition gap-1">
                      <span>Xem chỉ tay</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Card 2: Xem Tướng Mạo */}
                  <div
                    onClick={() => onNavigateTab?.('facepalm', 'face')}
                    className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-purple-400/60 transition group cursor-pointer shadow-lg hover:shadow-purple-500/10 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-400 mb-2.5 group-hover:scale-110 transition">
                        <Eye className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-mystic font-bold text-purple-300 text-sm group-hover:text-purple-200">
                          Xem tướng mặt
                        </h4>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-semibold">
                          Khuôn mặt
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        Chụp ảnh khuôn mặt, thầy xem trán, mũi, miệng cằm để đoán vận lên hay xuống.
                      </p>
                    </div>
                    <div className="flex items-center text-xs font-semibold text-purple-400 group-hover:translate-x-1 transition gap-1">
                      <span>Xem tướng mặt</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Card 3: Gieo Quẻ Kinh Dịch */}
                  <div
                    onClick={() => onNavigateTab?.('home')}
                    className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-emerald-400/60 transition group cursor-pointer shadow-lg hover:shadow-emerald-500/10 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 mb-2.5 group-hover:scale-110 transition">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-mystic font-bold text-emerald-300 text-sm group-hover:text-emerald-200">
                          Hỏi Kim Quy việc gấp
                        </h4>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                          64 Quẻ
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        Đang phân vân việc làm ăn, hợp đồng hay tình cảm trong tháng? Gieo ba đồng xu xin một quẻ để thầy giải đáp ngay.
                      </p>
                    </div>
                    <div className="flex items-center text-xs font-semibold text-emerald-400 group-hover:translate-x-1 transition gap-1">
                      <span>Gieo Quẻ Hỏi Việc</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Card 4: La Bàn Bát Trạch */}
                  <div
                    onClick={() => onNavigateTab?.('compass')}
                    className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-400/60 transition group cursor-pointer shadow-lg hover:shadow-cyan-500/10 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 mb-2.5 group-hover:scale-110 transition">
                        <Navigation className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-mystic font-bold text-cyan-300 text-sm group-hover:text-cyan-200">
                          La bàn phong thủy
                        </h4>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-semibold">
                          Hướng nhà
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        Xoay la bàn tìm 4 hướng tốt hợp tuổi bạn để kê bàn làm việc, giường ngủ.
                      </p>
                    </div>
                    <div className="flex items-center text-xs font-semibold text-cyan-400 group-hover:translate-x-1 transition gap-1">
                      <span>Mở La Bàn Phong Thủy</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Card 5: Thần số học */}
                  <div
                    onClick={() => onNavigateTab?.('numerology')}
                    className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-indigo-400/60 transition group cursor-pointer shadow-lg hover:shadow-indigo-500/10 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-400 mb-2.5 group-hover:scale-110 transition">
                        <Binary className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-mystic font-bold text-indigo-300 text-sm group-hover:text-indigo-200">
                          Thần số học
                        </h4>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-semibold">
                          Con số của bạn
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        Từ tên và ngày sinh, tìm ra con số nói lên tính cách và đường đời của bạn.
                      </p>
                    </div>
                    <div className="flex items-center text-xs font-semibold text-indigo-400 group-hover:translate-x-1 transition gap-1">
                      <span>Xem Thần Số Học</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Card 6: Xem hợp duyên */}
                  <div
                    onClick={() => onNavigateTab?.('love_match')}
                    className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-rose-400/60 transition group cursor-pointer shadow-lg hover:shadow-rose-500/10 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-400 mb-2.5 group-hover:scale-110 transition">
                        <Heart className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-mystic font-bold text-rose-300 text-sm group-hover:text-rose-200">
                          Xem hợp duyên
                        </h4>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold">
                          Xem đôi
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        Nhập ngày sinh hai người để xem hợp hay khắc, và cách để hai người êm ấm.
                      </p>
                    </div>
                    <div className="flex items-center text-xs font-semibold text-rose-400 group-hover:translate-x-1 transition gap-1">
                      <span>Xem hợp duyên</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          </KhoiGap>

        </div>
      )}
    </div>
  );
};





