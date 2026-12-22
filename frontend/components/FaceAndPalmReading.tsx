import React, { useState, useRef, useEffect } from 'react';
import { cuonToi } from '../services/cuonToi';
import { useAppVoice } from '../contexts/VoiceContext';
import { xemTuong, shrinkImage } from '../services/tuongPhapService';
import { donSachNoiDungLuuSo } from '../services/formatNoiDungSo';
import { 
  upsertUserDossier, 
  getActiveDossierName,
  getUserDossiers,
  nenGhiDeTen
} from '../services/dossierService';
import { 
  PALM_PATTERNS, 
  FACE_PATTERNS, 
  BODY_PATTERNS,
  PALMISTRY_HISTORICAL_DOC,
  FACE_READING_DOC,
  palmImageFor,
  isPalmSampleImage,
  ensurePalmSampleImagesLoaded,
  PalmPattern, 
  FacePattern,
  BodyPattern 
} from '../constants/palmSampleData';
import { 
  Camera, 
  Upload, 
  Eye, 
  Hand, 
  Sparkles, 
  Loader2, 
  BookOpen, 
  Volume2, 
  VolumeX, 
  Sparkle, 
  UserCheck, 
  Activity, 
  User, 
  ShieldCheck, 
  FileText, 
  X,
  Scan,
  SwitchCamera,
  Sun,
  Focus,
  Glasses,
  AlertTriangle,
  CheckCircle2,
  Award,
  Zap,
  ZapOff
} from 'lucide-react';

interface ParsedAnalysis {
  phanLoai: string;
  dacDiem: string;
  luanBan: string;
  loiKhuyen: string;
}

const parseAnalysisSections = (text: string, defaultName: string): ParsedAnalysis => {
  const extract = (tag: string): string | null => {
    const reg = new RegExp(`\\[${tag}\\]([\\s\\S]*?)\\[\\/${tag}\\]`, 'i');
    const match = text.match(reg);
    return match ? match[1].trim() : null;
  };

  // Bỏ con số "độ tương hợp" ở các kết quả cũ đã lưu (con số này không đo được gì thật)
  const phanLoai = (extract('PHAN_LOAI') || defaultName).replace(/\(?\s*Độ tương hợp[^)\]]*\)?/gi, '').trim();
  const dacDiem = extract('DAC_DIEM') || 'Các đường nét và thần thái biểu hiện rõ khí chất cát tường.';
  const luanBan = extract('LUAN_BAN') || text.replace(/\[\/?(PHAN_LOAI|DAC_DIEM|LUAN_BAN|SUC_KHOE|LOI_KHUYEN)\]/gi, '').trim();
  const loiKhuyen = extract('LOI_KHUYEN') || 'Giữ tâm thiện lành, hành sự cẩn trọng thì phước lộc tràn trề.';

  return { phanLoai, dacDiem, luanBan, loiKhuyen };
};

// Tìm mẫu ví dụ chuẩn tương đồng nhất từ kết quả phân loại của AI
const findMatchedSample = (text: string, mode: 'face' | 'palm' | 'body') => {
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const tNorm = norm(text);

  if (mode === 'face') {
    return FACE_PATTERNS.find(p => tNorm.includes(norm(p.name)) || tNorm.includes(norm(p.id))) || null;
  }
  if (mode === 'palm') {
    return PALM_PATTERNS.find(p => tNorm.includes(norm(p.name)) || tNorm.includes(norm(p.id))) || null;
  }
  return BODY_PATTERNS.find(p => tNorm.includes(norm(p.name)) || tNorm.includes(norm(p.id))) || null;
};

// ===== Hướng dẫn chụp ảnh (Chụp đúng / Chụp sai) =====
const PHOTO_TIPS: Record<'face' | 'palm' | 'body', { ok: { icon: React.ElementType; text: string }; bad: { icon: React.ElementType; text: string }[]; steps: string[] }> = {
  palm: {
    ok: { icon: CheckCircle2, text: 'Xòe tay, đủ sáng, thấy rõ các đường chỉ' },
    bad: [
      { icon: Sun, text: 'Tối hoặc ngược sáng' },
      { icon: Focus, text: 'Mờ, rung tay' },
      { icon: Hand, text: 'Khép ngón, tay nghiêng' },
    ],
    steps: [
      'Đứng gần cửa sổ hoặc bật đèn sáng.',
      'Xòe lòng bàn tay, các ngón hơi tách nhau.',
      'Giữ máy cách tay khoảng 20 đến 30 cm, chạm màn hình cho nét rồi bấm chụp.',
    ],
  },
  face: {
    ok: { icon: CheckCircle2, text: 'Nhìn thẳng, lộ trán, ánh sáng đều' },
    bad: [
      { icon: Sun, text: 'Tối hoặc ngược sáng' },
      { icon: Glasses, text: 'Đeo kính, tóc che trán' },
      { icon: Focus, text: 'Nghiêng mặt, mờ' },
    ],
    steps: [
      'Đứng chỗ ánh sáng chiếu đều lên mặt.',
      'Bỏ kính, vén tóc để lộ trán.',
      'Nhìn thẳng vào máy, giữ nét mặt tự nhiên.',
    ],
  },
  body: {
    ok: { icon: CheckCircle2, text: 'Đứng thẳng, thấy đủ từ đầu tới chân' },
    bad: [
      { icon: Sun, text: 'Tối hoặc ngược sáng' },
      { icon: User, text: 'Áo khoác quá rộng, che dáng' },
      { icon: Focus, text: 'Chụp cụt chân, nghiêng máy' },
    ],
    steps: [
      'Nhờ người chụp hoặc kê máy cách khoảng 2 mét ở chỗ đủ sáng.',
      'Mặc đồ gọn gàng, đứng thẳng tự nhiên, hai tay thả lỏng.',
      'Căn cho thấy trọn từ đỉnh đầu tới bàn chân rồi bấm chụp.',
    ],
  },
};

const PhotoGuide: React.FC<{ mode: 'face' | 'palm' | 'body'; compact: boolean }> = ({ mode, compact }) => {
  const tips = PHOTO_TIPS[mode];
  if (compact) {
    return (
      <ol className="mt-3 w-full space-y-1 text-[11px] sm:text-xs text-amber-100/90 bg-slate-900/80 border border-slate-800 rounded-2xl p-3 list-decimal list-inside">
        {tips.steps.map((t) => <li key={t}>{t}</li>)}
      </ol>
    );
  }
  const Ok = tips.ok.icon;
  return (
    <div className="mt-4 w-full">
      <p className="text-xs font-bold text-amber-300 mb-2">Chụp sao cho thầy xem được rõ?</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="rounded-2xl border-2 border-emerald-400/70 bg-emerald-950/40 p-2.5 flex flex-col items-center text-center gap-1">
          <Ok className="w-6 h-6 text-emerald-300" />
          <span className="text-[10px] font-black text-emerald-300">Nên</span>
          <span className="text-[11px] text-emerald-100 leading-snug">{tips.ok.text}</span>
        </div>
        {tips.bad.map(({ icon: Icon, text }) => (
          <div key={text} className="rounded-2xl border border-rose-500/50 bg-rose-950/30 p-2.5 flex flex-col items-center text-center gap-1">
            <Icon className="w-6 h-6 text-rose-300" />
            <span className="text-[10px] font-black text-rose-300">Tránh</span>
            <span className="text-[11px] text-rose-100 leading-snug">{text}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface FacePalmProps {
  onSaveResult: (record: { 
    title: string; 
    summary: string; 
    fullContent: string; 
    type: 'face' | 'palm' | 'body';
    personName?: string;
    capturedImage?: string;
  }) => void;
  initialMode?: 'face' | 'palm' | 'body';
  /** Mở trang "Ghi chú & Dẫn nguồn" (gom mọi nguồn sách vở vào một chỗ) */
  onMoGhiChuNguon?: () => void;
}

export const FaceAndPalmReading: React.FC<FacePalmProps> = ({ onSaveResult, initialMode = 'face', onMoGhiChuNguon }) => {
  const { speak, stopSpeaking: stopAppSpeaking } = useAppVoice();
  const [activeMode, setActiveMode] = useState<'face' | 'palm' | 'body'>(initialMode);
  // Bộ mẫu để so gập lại sẵn cho trang ngắn, ai muốn so thì bấm mở.
  const [moMau, setMoMau] = useState(false);

  // Tên của đương số / người được xem tướng (đồng bộ từ hồ sơ & localStorage)
  const [userName, setUserName] = useState<string>(() => {
    try {
      return getActiveDossierName() || localStorage.getItem('thien_co_cac_user_name') || '';
    } catch {
      return '';
    }
  });

  // Giới tính và tay xem chỉ tay (Quy tắc Nam Tả - Nữ Hữu)
  const [userGender, setUserGender] = useState<'nam' | 'nu'>(() => {
    try {
      const activeName = getActiveDossierName();
      if (activeName) {
        const d = getUserDossiers().find(x => x.fullName.toLowerCase() === activeName.toLowerCase());
        if (d?.gender) return d.gender;
      }
    } catch {}
    return 'nam';
  });

  const [handSide, setHandSide] = useState<'left' | 'right'>(() => {
    try {
      const activeName = getActiveDossierName();
      if (activeName) {
        const d = getUserDossiers().find(x => x.fullName.toLowerCase() === activeName.toLowerCase());
        if (d?.gender === 'nu') return 'right';
      }
    } catch {}
    return 'left';
  });

  // Khung mẫu căn chỉnh trên màn hình camera (Overlay Guide)
  const [showOverlayGuide, setShowOverlayGuide] = useState<boolean>(true);

  // Lắng nghe thay đổi hồ sơ đang kích hoạt
  const syncFromDossier = (overrideName?: string, mode?: 'face' | 'palm' | 'body') => {
    try {
      const activeName = (overrideName || getActiveDossierName() || localStorage.getItem('thien_co_cac_user_name') || '').trim();
      if (!activeName) return;
      setUserName(prev => (nenGhiDeTen(prev, activeName, oTenRef.current) ? activeName : prev));
      const allDossiers = getUserDossiers();
      const matched = allDossiers.find(d => d.fullName.toLowerCase() === activeName.toLowerCase());
      if (matched) {
        if (matched.gender) {
          setUserGender(matched.gender);
          setHandSide(matched.gender === 'nu' ? 'right' : 'left');
        }
        loadPhotoFromDossier(activeName, mode || activeMode);
      }
    } catch (e) {
      console.warn("Lỗi sync hồ sơ FaceAndPalmReading:", e);
    }
  };

  useEffect(() => {
    syncFromDossier(undefined, activeMode);

    const handleActiveChange = (e: any) => {
      const activeName = e.detail?.name || (typeof e.detail === 'string' ? e.detail : null) || getActiveDossierName();
      syncFromDossier(activeName, activeMode);
    };

    const handleDossierUpdated = () => {
      syncFromDossier(undefined, activeMode);
    };

    window.addEventListener('thien_co_cac_active_name_changed', handleActiveChange);
    window.addEventListener('thien_co_cac_dossier_updated', handleDossierUpdated);
    return () => {
      window.removeEventListener('thien_co_cac_active_name_changed', handleActiveChange);
      window.removeEventListener('thien_co_cac_dossier_updated', handleDossierUpdated);
    };
  }, [activeMode]);

  // Đang gõ: chỉ đổi chữ trên ô (giữ dấu cách). Rời ô mới gọn tên và lưu hồ sơ.
  const oTenRef = useRef<HTMLInputElement | null>(null);
  const handleNameChange = (val: string) => {
    setUserName(val);
  };
  const luuTen = () => {
    const ten = userName.replace(/\s+/g, ' ').trim();
    if (ten !== userName) setUserName(ten);
    if (ten) upsertUserDossier({ fullName: ten, gender: userGender });
  };

  // Bộ lọc danh mục chỉ tay (Tất cả, Cổ thư cát tường, Khí chất Josef Ranald, Tướng Danh Nhân)
  const [palmCategoryFilter, setPalmCategoryFilter] = useState<'all' | 'auspicious' | 'ranald_temperament' | 'celebrity'>('all');
  const [showHistoryDocModal, setShowHistoryDocModal] = useState(false);

  useEffect(() => {
    if (showHistoryDocModal) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [showHistoryDocModal]);

  // Mẫu chỉ tay / tướng mặt / tướng toàn thân được chọn từ sách hướng dẫn
  const [selectedPalmPattern, setSelectedPalmPattern] = useState<PalmPattern | null>(PALM_PATTERNS[0]);
  const [selectedFacePattern, setSelectedFacePattern] = useState<FacePattern | null>(FACE_PATTERNS[0]);
  const [selectedBodyPattern, setSelectedBodyPattern] = useState<BodyPattern | null>(BODY_PATTERNS[0]);

  // Preview mặc định nạp mẫu đầu tiên của mode tương ứng
  const [imagePreview, setImagePreview] = useState<string | null>(() => {
    if (initialMode === 'palm') return palmImageFor(PALM_PATTERNS[0], handSide);
    if (initialMode === 'body') return BODY_PATTERNS[0].svgImage;
    return FACE_PATTERNS[0].imageUrl;
  });

  const [isCameraActive, setIsCameraActive] = useState(false);
  // Camera trước (tự chụp mặt) hay camera sau (chụp lòng bàn tay rõ nét hơn)
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const [flashSupported, setFlashSupported] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const [analysisText, setAnalysisText] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState(false);
  const [savedPhotoToast, setSavedPhotoToast] = useState<string | null>(null);
  const [isSavedDossierPhoto, setIsSavedDossierPhoto] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Ô chụp ảnh bằng máy ảnh của điện thoại: dùng được cả khi trang không phải https (camera trong trang bị chặn).
  const cameraCaptureRef = useRef<HTMLInputElement | null>(null);
  const cameraViewportRef = useRef<HTMLDivElement | null>(null);
  const ketQuaTuongRef = useRef<HTMLDivElement | null>(null);

  // Hàm tự động nạp ảnh đã lưu của hồ sơ đang chọn
  const loadPhotoFromDossier = (dossierName?: string, mode?: 'face' | 'palm' | 'body') => {
    const targetName = (dossierName || userName).trim();
    if (!targetName) return false;
    const targetMode = mode || activeMode;
    const allDossiers = getUserDossiers();
    const matched = allDossiers.find(d => d.fullName.toLowerCase() === targetName.toLowerCase());
    if (matched) {
      if (targetMode === 'face' && matched.faceImage) {
        setImagePreview(matched.faceImage);
        setIsSavedDossierPhoto(true);
        setSelectedFacePattern(null);
        return true;
      } else if (targetMode === 'palm' && matched.palmImage) {
        setImagePreview(matched.palmImage);
        setIsSavedDossierPhoto(true);
        setSelectedPalmPattern(null);
        if (matched.palmSide) setHandSide(matched.palmSide);
        return true;
      } else if (targetMode === 'body' && matched.bodyImage) {
        setImagePreview(matched.bodyImage);
        setIsSavedDossierPhoto(true);
        setSelectedBodyPattern(null);
        return true;
      }
    }
    return false;
  };

  useEffect(() => {
    if (initialMode) {
      setActiveMode(initialMode);
      const loaded = loadPhotoFromDossier(userName, initialMode);
      if (!loaded) {
        setIsSavedDossierPhoto(false);
        if (initialMode === 'palm') {
          setSelectedPalmPattern(PALM_PATTERNS[0]);
          setImagePreview(palmImageFor(PALM_PATTERNS[0], handSide));
        } else if (initialMode === 'body') {
          setSelectedBodyPattern(BODY_PATTERNS[0]);
          setImagePreview(BODY_PATTERNS[0].svgImage);
        } else {
          setSelectedFacePattern(FACE_PATTERNS[0]);
          setImagePreview(FACE_PATTERNS[0].imageUrl);
        }
      }
      setAnalysisText(null);
    }
  }, [initialMode]);

  // Cleanup camera khi unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Gắn stream vào video element khi camera kích hoạt
  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      const video = videoRef.current;
      video.srcObject = streamRef.current;
      video.play().catch(err => {
        console.warn("Lỗi tự động phát camera:", err);
      });
    }
  }, [isCameraActive]);

  // Mở camera (Tướng mặt dùng camera trước, Chỉ tay và Dáng người dùng camera sau)
  const startCamera = async (facing?: 'user' | 'environment') => {
    const wanted = facing || (activeMode === 'face' ? 'user' : 'environment');
    if (!navigator.mediaDevices?.getUserMedia) {
      if (cameraCaptureRef.current) {
        cameraCaptureRef.current.setAttribute('capture', wanted);
        cameraCaptureRef.current.click();
      }
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: { ideal: wanted }, 
          width: { ideal: 1280 }, 
          height: { ideal: 1280 } 
        }
      });
      const videoTrack = stream.getVideoTracks()[0];
      const actual = videoTrack?.getSettings?.().facingMode;
      const isBackCam = actual === 'environment' || (!actual && wanted === 'environment');
      setCameraFacing(isBackCam ? 'environment' : 'user');
      let hoTroFlash = false;
      try {
        const caps = videoTrack && typeof videoTrack.getCapabilities === 'function'
          ? (videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
          : null;
        hoTroFlash = Boolean(isBackCam && caps?.torch);
      } catch {}
      setFlashSupported(hoTroFlash);
      setFlashOn(false);
      setAnalysisError(null);
      streamRef.current = stream;
      setIsCameraActive(true);
      setImagePreview(null);
      setAnalysisText(null);
      setTimeout(() => {
        cameraViewportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    } catch (err) {
      console.error("Lỗi mở camera trong trang, chuyển sang máy ảnh của máy:", err);
      if (cameraCaptureRef.current) {
        cameraCaptureRef.current.setAttribute('capture', wanted);
        cameraCaptureRef.current.click();
        return;
      }
      setAnalysisError('Chưa mở được máy ảnh. Bạn bấm "Chọn ảnh có sẵn" ở ngay dưới để lấy ảnh nhé.');
    }
  };

  // Trên app Android và trang https: mở thẳng khung camera có vạch căn mặt / bàn tay / dáng người;
  // chỉ khi trang http không an toàn hoặc máy không hỗ trợ mới nhảy sang máy ảnh ngoài.
  const chupAnh = () => {
    const dungDuocCamTrongTrang = typeof window !== 'undefined' && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
    if (!dungDuocCamTrongTrang) {
      if (cameraCaptureRef.current) {
        cameraCaptureRef.current.setAttribute('capture', activeMode === 'face' ? 'user' : 'environment');
        cameraCaptureRef.current.click();
      }
      return;
    }
    startCamera();
  };

  // Bật / tắt đèn flash (torch) khi dùng camera sau — rất tiện lúc chụp chỉ tay thiếu sáng
  const toggleFlash = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track || !flashSupported) return;
    const next = !flashOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] });
      setFlashOn(next);
    } catch (err) {
      console.warn('Thiết bị không hỗ trợ bật đèn flash trực tiếp:', err);
      setFlashSupported(false);
      setFlashOn(false);
    }
  };

  // Dừng camera
  const stopCamera = () => {
    if (streamRef.current) {
      const tracks = streamRef.current.getTracks();
      tracks.forEach(track => {
        if (track.kind === 'video' && flashOn) {
          try {
            track.applyConstraints({ advanced: [{ torch: false } as MediaTrackConstraintSet] }).catch(() => {});
          } catch {}
        }
        track.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setFlashOn(false);
    setFlashSupported(false);
    setIsCameraActive(false);
  };

  // Nén gọn ảnh về JPEG <= 1024px, hiển thị lên khung và lưu an toàn vào hồ sơ
  const apDungAnhMoi = async (rawDataUrl: string) => {
    setLoadingPhoto(true);
    setAnalysisError(null);
    try {
      const dataUrl = await shrinkImage(rawDataUrl);
      setImagePreview(dataUrl);
      setIsSavedDossierPhoto(true);
      setSelectedPalmPattern(null);
      setSelectedFacePattern(null);
      setSelectedBodyPattern(null);
      stopCamera();
      setAnalysisText(null);

      try {
        const currentPerson = userName.trim() || 'Hữu Duyên Khách';
        const nowStr = new Date().toLocaleString('vi-VN');
        if (activeMode === 'face') {
          upsertUserDossier({
            fullName: currentPerson,
            gender: userGender,
            faceImage: dataUrl,
            faceCapturedAt: nowStr
          });
          setSavedPhotoToast(`✓ Đã lưu ảnh khuôn mặt vào hồ sơ của ${currentPerson}`);
        } else if (activeMode === 'palm') {
          upsertUserDossier({
            fullName: currentPerson,
            gender: userGender,
            palmImage: dataUrl,
            palmCapturedAt: nowStr,
            palmSide: handSide
          });
          setSavedPhotoToast(`✓ Đã lưu ảnh lòng bàn tay (${handSide === 'left' ? 'Tay Trái' : 'Tay Phải'}) vào hồ sơ của ${currentPerson}`);
        } else if (activeMode === 'body') {
          upsertUserDossier({
            fullName: currentPerson,
            gender: userGender,
            bodyImage: dataUrl,
            bodyCapturedAt: nowStr
          });
          setSavedPhotoToast(`✓ Đã lưu ảnh dáng người vào hồ sơ của ${currentPerson}`);
        }
        setTimeout(() => setSavedPhotoToast(null), 4000);
      } catch (storageErr) {
        console.warn('Bộ nhớ đầy khi lưu ảnh vào hồ sơ, vẫn giữ ảnh trên màn hình để xem:', storageErr);
      }
    } catch (err) {
      console.error('Lỗi nạp hoặc thu nhỏ ảnh:', err);
      setAnalysisError('Chưa mở được tấm ảnh này (có thể ảnh chưa tải xong từ đám mây). Bạn đợi ảnh tải về máy rồi chọn lại nhé.');
    } finally {
      setLoadingPhoto(false);
    }
  };

  // Nhận ảnh từ cầu nối Android gốc (hỗ trợ chọn ảnh từ Google Photos đám mây, Drive, Zalo, định dạng HEIC...)
  const apDungAnhMoiRef = useRef(apDungAnhMoi);
  apDungAnhMoiRef.current = apDungAnhMoi;

  useEffect(() => {
    const w = window as any;
    w.__onAndroidPhotoLoading = (dangTai: boolean) => setLoadingPhoto(!!dangTai);
    w.__onAndroidPhotoPicked = (dataUrl: string) => {
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        apDungAnhMoiRef.current(dataUrl);
      } else {
        setLoadingPhoto(false);
        setAnalysisError('Chưa lấy được ảnh bạn vừa chọn. Bạn thử chọn lại tấm khác nhé.');
      }
    };
    w.__onAndroidPhotoError = (msg?: string) => {
      setLoadingPhoto(false);
      setAnalysisError(msg || 'Chưa mở được ảnh này. Bạn thử chọn tấm khác trong máy nhé.');
    };
    return () => {
      w.__onAndroidPhotoLoading = null;
      w.__onAndroidPhotoPicked = null;
      w.__onAndroidPhotoError = null;
    };
  }, []);

  // Chụp ảnh từ video stream (áp dụng cho khuôn mặt, lòng bàn tay hoặc dáng người)
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 640;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (cameraFacing === 'user') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      apDungAnhMoi(dataUrl);
    }
  };

  // Mở thư viện chọn ảnh: trên app Android dùng cầu nối gốc để đọc mượt cả Google Photos đám mây
  const chonAnhCoSan = () => {
    const bridge = (window as any).AndroidPhotoBridge;
    if (bridge && typeof bridge.pickPhoto === 'function') {
      setAnalysisError(null);
      bridge.pickPhoto();
      return;
    }
    fileInputRef.current?.click();
  };

  // Tải ảnh từ ô chọn tệp (trên Web hoặc khi chụp bằng máy ảnh ngoài)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setLoadingPhoto(true);
    setAnalysisError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      input.value = '';
      if (!result) {
        setLoadingPhoto(false);
        setAnalysisError('Không đọc được ảnh vừa chọn. Nếu ảnh nằm trên Google Photos, bạn tải về máy trước rồi chọn lại nhé.');
        return;
      }
      apDungAnhMoi(result);
    };
    reader.onerror = () => {
      input.value = '';
      setLoadingPhoto(false);
      setAnalysisError('Không đọc được ảnh vừa chọn. Nếu ảnh nằm trên Google Photos, bạn tải về máy trước rồi chọn lại nhé.');
    };
    reader.readAsDataURL(file);
  };

  // Chọn loại chỉ tay mẫu từ sách hướng dẫn
  const handleSelectPalmPattern = (pattern: PalmPattern) => {
    stopCamera();
    setSelectedPalmPattern(pattern);
    setImagePreview(palmImageFor(pattern, handSide));
    setAnalysisText(null);
  };

  // Đổi tay trái/phải hoặc khi 4 tranh bàn tay màu nước vừa nạp xong thì làm mới hình mẫu đang xem
  const [, setPalmArtTick] = useState(0);
  const palmWatchRef = useRef({ selectedPalmPattern, imagePreview, handSide, isSavedDossierPhoto, activeMode });
  palmWatchRef.current = { selectedPalmPattern, imagePreview, handSide, isSavedDossierPhoto, activeMode };

  useEffect(() => {
    const capNhatTranhTay = () => {
      setPalmArtTick((t) => t + 1);
      const cur = palmWatchRef.current;
      if (
        cur.activeMode === 'palm' &&
        !cur.isSavedDossierPhoto &&
        cur.selectedPalmPattern &&
        (!cur.imagePreview || cur.imagePreview.startsWith('data:image/svg+xml'))
      ) {
        setImagePreview(palmImageFor(cur.selectedPalmPattern, cur.handSide));
      }
    };
    window.addEventListener('thien_co_cac_palm_images_ready', capNhatTranhTay);
    ensurePalmSampleImagesLoaded();
    return () => window.removeEventListener('thien_co_cac_palm_images_ready', capNhatTranhTay);
  }, []);

  useEffect(() => {
    if (selectedPalmPattern && imagePreview && (isPalmSampleImage(selectedPalmPattern, imagePreview) || (!isSavedDossierPhoto && imagePreview.startsWith('data:image/svg+xml')))) {
      setImagePreview(palmImageFor(selectedPalmPattern, handSide));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handSide]);

  // Chọn loại tướng mặt mẫu từ sách hướng dẫn
  const handleSelectFacePattern = (pattern: FacePattern) => {
    stopCamera();
    setSelectedFacePattern(pattern);
    setImagePreview(pattern.imageUrl);
    setAnalysisText(null);
  };

  // Chọn loại tướng toàn thân mẫu từ sách hướng dẫn
  const handleSelectBodyPattern = (pattern: BodyPattern) => {
    stopCamera();
    setSelectedBodyPattern(pattern);
    setImagePreview(pattern.svgImage);
    setAnalysisText(null);
  };

  // Render khung căn chỉnh lòng bàn tay (Silhouette Guide Overlay)
  const renderPalmGuideOverlay = () => {
    const isLeft = handSide === 'left';
    // Hình gốc dưới đây có ngón cái ở bên trái:
    // - Camera sau (mặc định, không lật gương): ngửa lòng tay TRÁI -> ngón cái bên TRÁI; lòng tay PHẢI -> ngón cái bên PHẢI.
    // - Camera trước (selfie có lật gương): chiều trái/phải đảo ngược lại.
    const thumbOnRight = cameraFacing === 'user' ? isLeft : !isLeft;
    return (
      <div className="absolute inset-0 pointer-events-none select-none z-20">
        {/* Hàng đỉnh: 2 góc và huy hiệu hướng dẫn */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between px-1 z-30">
          <div className="w-5 h-5 border-t-2 border-l-2 border-amber-400 rounded-tl-lg shadow-md" />
          <div className="bg-slate-950/95 border border-amber-400/90 text-amber-300 text-[10px] sm:text-[11px] font-bold px-3 py-1 rounded-full shadow-lg backdrop-blur-md flex items-center gap-1.5">
            <Sparkle className="w-3 h-3 text-amber-400 animate-spin" />
            <span>
              {`Xòe lòng tay ${isLeft ? 'TRÁI' : 'PHẢI'}, ngón cái bên ${thumbOnRight ? 'phải' : 'trái'}`}
            </span>
          </div>
          <div className="w-5 h-5 border-t-2 border-r-2 border-amber-400 rounded-tr-lg shadow-md" />
        </div>

        {/* Khung góc đáy (nằm trên thanh shutter) */}
        <div className="absolute bottom-16 inset-x-2.5 flex justify-between px-1 z-10">
          <div className="w-5 h-5 border-b-2 border-l-2 border-amber-400 rounded-bl-lg shadow-md" />
          <div className="w-5 h-5 border-b-2 border-r-2 border-amber-400 rounded-br-lg shadow-md" />
        </div>

        {/* Silhouette Bàn Tay 5 Ngón Chuẩn Xác & 3 Đại Lộ Chỉ Tay ĐẶT CHÍNH GIỮA TRUNG TÂM */}
        <div className="absolute inset-0 pt-10 pb-16 flex flex-col items-center justify-center">
          <div className="relative w-[78%] h-[82%] flex items-center justify-center">
            <svg
              viewBox="0 0 480 540"
              className="w-full h-full drop-shadow-[0_0_20px_rgba(245,158,11,0.65)]"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g transform={thumbOnRight ? "translate(480, 0) scale(-1, 1)" : undefined}>
                {/* Vòng hào quang cổ thư */}
                <circle cx="240" cy="275" r="195" fill="none" stroke="#d97706" strokeWidth="1" strokeDasharray="5 7" opacity="0.35" />

                {/* Đường viền bàn tay 5 ngón hoàn chỉnh, sắc nét */}
                <path
                  d="M 175 480 
                     C 160 440, 140 370, 140 320
                     C 140 290, 110 260, 95 240
                     C 80 220, 90 200, 110 210
                     C 135 220, 165 260, 175 280
                     C 170 240, 160 170, 170 130
                     C 175 110, 195 110, 200 130
                     C 205 160, 210 230, 215 240
                     C 215 200, 218 120, 230 80
                     C 235 65, 255 65, 260 80
                     C 265 120, 265 210, 268 240
                     C 272 200, 280 140, 295 115
                     C 305 100, 320 105, 322 125
                     C 325 160, 320 225, 322 250
                     C 328 220, 342 180, 355 170
                     C 368 160, 378 175, 372 195
                     C 360 230, 345 320, 340 370
                     C 335 430, 320 480, 300 480
                     Z"
                  fill="rgba(245, 158, 11, 0.12)"
                  stroke="#fbbf24"
                  strokeWidth="3.5"
                  strokeDasharray="7 5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-pulse"
                />

                {/* Điểm định vị 5 đầu ngón tay */}
                <circle cx="100" cy="225" r="4.5" fill="#f59e0b" opacity="0.85" />
                <circle cx="185" cy="120" r="4.5" fill="#f59e0b" opacity="0.85" />
                <circle cx="245" cy="73" r="5" fill="#f59e0b" opacity="0.9" />
                <circle cx="310" cy="112" r="4.5" fill="#f59e0b" opacity="0.85" />
                <circle cx="365" cy="180" r="4.5" fill="#f59e0b" opacity="0.85" />

                {/* Ngấn Cổ Tay */}
                <path
                  d="M 175 480 C 235 495, 275 493, 300 480"
                  stroke="#fbbf24"
                  strokeWidth="2.5"
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 180 492 C 235 505, 270 503, 295 492"
                  stroke="#d97706"
                  strokeWidth="1.8"
                  strokeDasharray="3 3"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* Sinh Đạo (Màu xanh lục - ôm gò Kim Tinh ở gốc ngón cái) */}
                <path
                  d="M 175 280 C 160 330, 165 395, 205 460"
                  stroke="#10b981"
                  strokeWidth="4"
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* Trí Đạo (Màu chàm tím - chạy ngang qua lòng bàn tay) */}
                <path
                  d="M 175 280 C 220 310, 270 345, 320 375"
                  stroke="#818cf8"
                  strokeWidth="4"
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* Tâm Đạo (Màu hồng đào - từ dưới ngón út chạy sang) */}
                <path
                  d="M 345 280 C 300 285, 240 270, 195 260"
                  stroke="#f472b6"
                  strokeWidth="4"
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            </svg>

            {/* Vòng tâm nhắm trung tâm */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-12 h-12 border-2 border-amber-400/60 rounded-full animate-ping" />
              <div className="w-2.5 h-2.5 bg-amber-400 rounded-full shadow-lg" />
            </div>
          </div>

          {/* Chú thích màu sắc 3 đường */}
          <div className="flex items-center gap-2 text-[9px] sm:text-[10px] text-slate-300 bg-slate-950/85 px-3 py-0.5 rounded-full border border-slate-800 backdrop-blur-sm mt-1">
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"/>Đường đời</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-indigo-400 inline-block"/>Trí tuệ</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-pink-400 inline-block"/>Tình cảm</span>
          </div>
        </div>
      </div>
    );
  };

  // Render khung căn chỉnh khuôn mặt (Tam Đình Ngũ Quan)
  const renderFaceGuideOverlay = () => {
    return (
      <div className="absolute inset-0 pointer-events-none select-none z-20">
        {/* Hàng đỉnh: 2 góc và huy hiệu hướng dẫn */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between px-1 z-30">
          <div className="w-5 h-5 border-t-2 border-l-2 border-amber-400 rounded-tl-lg shadow-md" />
          <div className="bg-slate-950/95 border border-amber-400/90 text-amber-300 text-[10px] sm:text-[11px] font-bold px-3 py-1 rounded-full shadow-lg backdrop-blur-md flex items-center gap-1.5">
            <Sparkle className="w-3 h-3 text-amber-400 animate-spin" />
            <span>Nhìn thẳng, đặt mặt vừa khung</span>
          </div>
          <div className="w-5 h-5 border-t-2 border-r-2 border-amber-400 rounded-tr-lg shadow-md" />
        </div>

        {/* Khung góc đáy (nằm trên thanh shutter) */}
        <div className="absolute bottom-16 inset-x-2.5 flex justify-between px-1 z-10">
          <div className="w-5 h-5 border-b-2 border-l-2 border-amber-400 rounded-bl-lg shadow-md" />
          <div className="w-5 h-5 border-b-2 border-r-2 border-amber-400 rounded-br-lg shadow-md" />
        </div>

        {/* Silhouette KHUÔN MẶT ĐẶT CHÍNH GIỮA TRUNG TÂM */}
        <div className="absolute inset-0 pt-10 pb-16 flex flex-col items-center justify-center">
          <div className="relative w-[64%] h-[82%] flex items-center justify-center">
            <svg
              viewBox="0 0 200 240"
              className="w-full h-full drop-shadow-[0_0_15px_rgba(245,158,11,0.6)]"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Elip đầu tỉ lệ chuẩn Tam Đình */}
              <ellipse cx="100" cy="118" rx="58" ry="76" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="6 4" fill="rgba(245, 158, 11, 0.06)" className="animate-pulse" />
              {/* Trục đối xứng */}
              <line x1="100" y1="42" x2="100" y2="194" stroke="#fbbf24" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
              {/* Thượng Đình (Trán) */}
              <line x1="52" y1="88" x2="148" y2="88" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 3" />
              {/* Mắt */}
              <circle cx="78" cy="103" r="3.8" stroke="#fbbf24" strokeWidth="1.5" />
              <circle cx="122" cy="103" r="3.8" stroke="#fbbf24" strokeWidth="1.5" />
              {/* Trung Đình (Mũi) */}
              <line x1="56" y1="133" x2="144" y2="133" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="4 3" />
              {/* Hạ Đình (Miệng & Cằm) */}
              <line x1="66" y1="162" x2="134" y2="162" stroke="#ec4899" strokeWidth="1.5" strokeDasharray="4 3" />
            </svg>
          </div>

          <div className="text-[9px] sm:text-[10px] text-amber-300/80 bg-slate-950/85 px-3 py-0.5 rounded-full border border-slate-800 backdrop-blur-sm mt-1">
            Vạch chia 3 phần mặt: trán • mũi • miệng cằm
          </div>
        </div>
      </div>
    );
  };

  // Render khung căn chỉnh toàn thân
  const renderBodyGuideOverlay = () => {
    return (
      <div className="absolute inset-0 pointer-events-none select-none z-20">
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between px-1 z-30">
          <div className="w-5 h-5 border-t-2 border-l-2 border-emerald-400 rounded-tl-lg shadow-md" />
          <div className="bg-slate-950/95 border border-emerald-400/90 text-emerald-300 text-[10px] sm:text-[11px] font-bold px-3 py-1 rounded-full shadow-lg backdrop-blur-md flex items-center gap-1.5">
            <Sparkle className="w-3 h-3 text-emerald-400 animate-spin" />
            <span>Lùi lại khoảng 2m để toàn thân vào khung</span>
          </div>
          <div className="w-5 h-5 border-t-2 border-r-2 border-emerald-400 rounded-tr-lg shadow-md" />
        </div>

        <div className="absolute bottom-16 inset-x-2.5 flex justify-between px-1 z-10">
          <div className="w-5 h-5 border-b-2 border-l-2 border-emerald-400 rounded-bl-lg shadow-md" />
          <div className="w-5 h-5 border-b-2 border-r-2 border-emerald-400 rounded-br-lg shadow-md" />
        </div>

        <div className="absolute inset-0 pt-10 pb-16 flex flex-col items-center justify-center">
          <div className="relative w-[50%] h-[82%] flex items-center justify-center">
            <svg
              viewBox="0 0 160 260"
              className="w-full h-full drop-shadow-[0_0_15px_rgba(16,185,129,0.6)]"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="80" cy="30" r="15" stroke="#10b981" strokeWidth="2" strokeDasharray="4 3" fill="rgba(16, 185, 129, 0.08)" />
              <path
                d="M 50,55 C 60,50 100,50 110,55 L 105,125 C 105,130 95,140 80,140 C 65,140 55,130 55,125 Z"
                stroke="#10b981"
                strokeWidth="2"
                strokeDasharray="5 4"
                fill="rgba(16, 185, 129, 0.08)"
                className="animate-pulse"
              />
              <path d="M 50,55 L 38,120 L 40,145" stroke="#10b981" strokeWidth="2" strokeDasharray="4 3" strokeLinecap="round" />
              <path d="M 110,55 L 122,120 L 120,145" stroke="#10b981" strokeWidth="2" strokeDasharray="4 3" strokeLinecap="round" />
              <path d="M 68,140 L 65,235" stroke="#10b981" strokeWidth="2.5" strokeDasharray="4 3" strokeLinecap="round" />
              <path d="M 92,140 L 95,235" stroke="#10b981" strokeWidth="2.5" strokeDasharray="4 3" strokeLinecap="round" />
              <line x1="30" y1="240" x2="130" y2="240" stroke="#10b981" strokeWidth="2" strokeDasharray="4 4" />
            </svg>
          </div>

          <div className="text-[9px] sm:text-[10px] text-emerald-300/80 bg-slate-950/85 px-3 py-0.5 rounded-full border border-slate-800 backdrop-blur-sm mt-1">
            Giữ thẳng lưng, hai tay thả lỏng tự nhiên
          </div>
        </div>
      </div>
    );
  };

  // Phát âm giọng đọc lời bình qua bộ quản lý giọng đọc chung.
  const speakVoice = (text: string) => {
    const defaultName = activeMode === 'palm'
      ? (selectedPalmPattern?.name || 'Ba Đường Tam Tài Cát Tướng')
      : activeMode === 'face'
      ? (selectedFacePattern?.name || 'Tướng Mặt Cát Tường')
      : 'Cốt Cách Thanh Quý';
    const parsed = parseAnalysisSections(text, defaultName);
    const voiceScript = `Dạng gần nhất: ${parsed.phanLoai}. Đặc điểm: ${parsed.dacDiem}. Luận bàn: ${parsed.luanBan}. Lời khuyên: ${parsed.loiKhuyen}`;
    const cleanVoiceText = voiceScript
      .replace(/\[\/?(PHAN_LOAI|DAC_DIEM|LUAN_BAN|SUC_KHOE|LOI_KHUYEN|THỦ TƯỚNG HỌC|NHÂN DIỆN HỌC|HÌNH TƯỚNG HỌC|KHẢO CỨU Y HỌC & TƯỚNG PHÁP|KHẢO CỨU DANH NHÂN THẾ GIỚI|KHẢO CỨU CỔ THƯ OXFORD|LUẬN GIẢI|ĐẶC ĐIỂM|CÔNG DANH|TÀI LỘC|CỐT CÁCH|Ý CHÍ|TÀI CHÍNH|ĐIỀN SẢN|VẬN HẠN|SỨC KHỎE|THỌ TRƯỜNG|TÌNH CẢM|GIA ĐẠO|LINH CẢM|TÂM THỨC|SỨ MỆNH|VẬN THẾ|PHÚC PHẬN|LỜI KHUYÊN)\]/gi, ' ')
      .replace(/[*#_~🪙📜👁️🃏🔮✨☯👤🌸👉❓\n]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return speak(cleanVoiceText, {
      lang: 'vi-VN', tone: 'mystic',
      onStart: () => setIsVoiceSpeaking(true),
      onEnd: () => setIsVoiceSpeaking(false),
      onStop: () => setIsVoiceSpeaking(false),
      onError: () => setIsVoiceSpeaking(false)
    });
  };

  const stopVoice = () => {
    stopAppSpeaking();
    setIsVoiceSpeaking(false);
  };

  // Gửi ảnh cho thầy luận (máy chủ lo phần luận, giao diện chỉ gửi ảnh và mã mẫu)
  const handleAnalyze = async () => {
    if (!imagePreview) return;
    setLoading(true);
    cuonToi(ketQuaTuongRef);
    setAnalysisError(null);

    const sample = activeMode === 'palm'
      ? (isPalmSampleImage(selectedPalmPattern, imagePreview) ? selectedPalmPattern : null)
      : activeMode === 'face'
      ? (selectedFacePattern && imagePreview === selectedFacePattern.imageUrl ? selectedFacePattern : null)
      : (selectedBodyPattern && imagePreview === selectedBodyPattern.svgImage ? selectedBodyPattern : null);

    const reply = await xemTuong({
      image: imagePreview,
      type: activeMode,
      name: userName,
      gender: userGender,
      handSide,
      sampleId: sample?.id,
    });

    let result: string;
    if (reply.ok) {
      result = reply.text;
    } else if (sample && reply.reason !== 'unclear') {
      // Đang xem hình mẫu: dùng lời luận soạn sẵn cho mẫu đó.
      result = sample.analysisDetail;
    } else {
      // Ảnh thật của người dùng mà chưa luận được: báo thật, không đưa lời luận soạn sẵn.
      setAnalysisError(reply.message);
      setAnalysisText(null);
      setLoading(false);
      return;
    }
    setAnalysisText(result);
    setLoading(false);
    cuonToi(ketQuaTuongRef);

    // TỰ ĐỘNG LƯU NGAY KẾT QUẢ VÀO HỒ SƠ ĐƯƠNG SỐ & SỔ TAY VẬN MỆNH (AUTO-SAVE 100%)
    const finalPersonName = userName.trim() || 'Hữu Duyên Khách';
    const typeLabel = activeMode === 'face' 
      ? 'Tướng Mặt' 
      : activeMode === 'palm' 
      ? 'Chỉ Tay' 
      : 'Tướng Toàn Thân';

    const patternTitle = activeMode === 'face'
      ? (selectedFacePattern ? selectedFacePattern.name : 'Nhân Diện Cát Tường')
      : activeMode === 'palm'
      ? (selectedPalmPattern ? selectedPalmPattern.name : 'Thủ Tướng Cát Tường')
      : (selectedBodyPattern ? selectedBodyPattern.name : 'Cốt Cách Khí Phách');

    const summaryText = `Luận giải ${activeMode === 'face' ? 'Tam Đình Ngũ Quan' : activeMode === 'palm' ? 'Sinh Đạo, Trí Đạo, Tâm Đạo' : 'Hình tướng cốt cách & tỷ lệ thân vóc'} cho đương số ${finalPersonName}`;

    // Lưu chi tiết kết quả vào UserDossier
    if (activeMode === 'face') {
      upsertUserDossier({
        fullName: finalPersonName,
        faceImage: imagePreview || undefined,
        faceVerdict: summaryText
      });
    } else if (activeMode === 'palm') {
      upsertUserDossier({
        fullName: finalPersonName,
        palmImage: imagePreview || undefined,
        palmSide: handSide,
        palmCategory: selectedPalmPattern?.name,
        palmVerdict: summaryText
      });
    } else {
      upsertUserDossier({
        fullName: finalPersonName,
        bodyImage: imagePreview || undefined,
        bodyVerdict: summaryText
      });
    }

    // Tự động lưu vào danh sách sổ tay records
    onSaveResult({
      title: `Hồ Sơ ${typeLabel}: ${finalPersonName} - ${patternTitle}`,
      personName: finalPersonName,
      capturedImage: imagePreview || undefined,
      summary: summaryText,
      fullContent: donSachNoiDungLuuSo(result),
      type: activeMode
    });
    setSavedSuccess(true);

    // Tự động đọc lời bình tướng pháp
    speakVoice(result);
  };

  // Lưu hồ sơ vào Sổ Tay Vận Mệnh chính xác theo tên người dùng
  const handleSave = () => {
    if (!analysisText) return;
    const finalPersonName = userName.trim() || 'Hữu Duyên Khách';
    upsertUserDossier({ fullName: finalPersonName });
    const typeLabel = activeMode === 'face' 
      ? 'Tướng Mặt' 
      : activeMode === 'palm' 
      ? 'Chỉ Tay' 
      : 'Tướng Toàn Thân';

    const patternTitle = activeMode === 'face'
      ? (selectedFacePattern ? selectedFacePattern.name : 'Nhân Diện Cát Tường')
      : activeMode === 'palm'
      ? (selectedPalmPattern ? selectedPalmPattern.name : 'Thủ Tướng Cát Tường')
      : (selectedBodyPattern ? selectedBodyPattern.name : 'Cốt Cách Khí Phách');

    onSaveResult({
      title: `Hồ Sơ ${typeLabel}: ${finalPersonName} - ${patternTitle}`,
      personName: finalPersonName,
      capturedImage: imagePreview || undefined,
      summary: `Luận giải ${activeMode === 'face' ? 'Tam Đình Ngũ Quan' : activeMode === 'palm' ? 'Sinh Đạo, Trí Đạo, Tâm Đạo' : 'Hình tướng cốt cách & tỷ lệ thân vóc'} cho đương số ${finalPersonName}`,
      fullContent: donSachNoiDungLuuSo(analysisText),
      type: activeMode
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // Danh sách chỉ tay sau khi lọc theo danh mục
  const filteredPalmPatterns = palmCategoryFilter === 'all'
    ? PALM_PATTERNS
    : PALM_PATTERNS.filter(p => p.category === palmCategoryFilter);

  return (
    <div className="space-y-6">
      {/* Hồ Sơ Chủ Sự (Person Name Sync Banner) */}
      <div className="max-w-2xl mx-auto bg-gradient-to-r from-purple-950/80 via-slate-900/90 to-indigo-950/80 border border-amber-400/40 rounded-2xl p-4 shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow">
              <UserCheck className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-amber-300 tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Hồ sơ xem tướng</span>
              </span>
              <p className="text-xs text-slate-300">
                {userName ? (
                  <>Đang xem hồ sơ của: <strong className="text-amber-300">{userName}</strong> <span className="text-emerald-400 font-semibold">(đã lưu)</span></>
                ) : (
                  'Nhập họ tên để app ghi ảnh và lời xem vào đúng hồ sơ'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-60">
              <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                ref={oTenRef}
                value={userName}
                onChange={(e) => handleNameChange(e.target.value)}
                onBlur={luuTen}
                placeholder="Họ tên người xem tướng..."
                className="w-full bg-slate-950/90 border border-amber-500/50 rounded-xl pl-8 pr-3 py-1.5 text-xs text-amber-200 placeholder-slate-500 focus:outline-none focus:border-amber-400 shadow-inner font-semibold"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Thông báo trạng thái ảnh chụp của hồ sơ đương số */}
      {userName.trim() && isSavedDossierPhoto && (
        <div className="max-w-2xl mx-auto bg-emerald-950/40 border border-emerald-400/50 rounded-2xl p-3 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-200 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>✓ Đang nạp ảnh <strong className="text-emerald-300">{activeMode === 'face' ? 'Khuôn mặt' : activeMode === 'palm' ? 'Lòng bàn tay' : 'Toàn thân'}</strong> đã lưu trong hồ sơ của <strong className="text-amber-300">{userName}</strong></span>
          </div>
          <button 
            type="button"
            onClick={chupAnh}
            className="text-[11px] font-bold px-2.5 py-1 bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200 rounded-lg border border-emerald-500/40 transition shrink-0 self-start sm:self-auto"
          >
            Chụp ảnh mới
          </button>
        </div>
      )}

      {userName.trim() && !isSavedDossierPhoto && (
        <div className="max-w-2xl mx-auto bg-amber-950/40 border border-amber-400/50 rounded-2xl p-3 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200 shadow-xl backdrop-blur-md">
          <div className="flex items-start sm:items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 sm:mt-0 animate-pulse" />
            <span>💡 Hồ sơ của <strong className="text-amber-300">{userName}</strong> chưa có ảnh {activeMode === 'face' ? 'khuôn mặt' : activeMode === 'palm' ? 'lòng bàn tay' : 'toàn thân'}. Chụp hoặc chọn một tấm ở dưới để thầy xem.</span>
          </div>
        </div>
      )}

      {/* Mode Switcher: 3 Tướng Pháp (Mặt, Chỉ Tay, Toàn Thân) */}
      <div className="flex justify-center">
        <div className="bg-slate-900/90 p-1.5 rounded-2xl border border-amber-500/30 flex flex-wrap justify-center gap-1.5 shadow-xl">
          <button
            onClick={() => { 
              setActiveMode('face'); 
              const loaded = loadPhotoFromDossier(userName, 'face');
              if (!loaded) {
                setIsSavedDossierPhoto(false);
                setSelectedFacePattern(FACE_PATTERNS[0]);
                setImagePreview(FACE_PATTERNS[0].imageUrl);
              }
              setAnalysisText(null); 
              stopCamera(); 
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeMode === 'face'
                ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-amber-200'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>Tướng mặt</span>
          </button>

          <button
            onClick={() => { 
              setActiveMode('palm'); 
              const loaded = loadPhotoFromDossier(userName, 'palm');
              if (!loaded) {
                setIsSavedDossierPhoto(false);
                setSelectedPalmPattern(PALM_PATTERNS[0]);
                setImagePreview(palmImageFor(PALM_PATTERNS[0], handSide));
              }
              setAnalysisText(null); 
              stopCamera(); 
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeMode === 'palm'
                ? 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow-md font-extrabold'
                : 'text-slate-400 hover:text-purple-200'
            }`}
          >
            <Hand className="w-4 h-4" />
            <span>Chỉ tay</span>
          </button>

          <button
            onClick={() => { 
              setActiveMode('body'); 
              const loaded = loadPhotoFromDossier(userName, 'body');
              if (!loaded) {
                setIsSavedDossierPhoto(false);
                setSelectedBodyPattern(BODY_PATTERNS[0]);
                setImagePreview(BODY_PATTERNS[0].svgImage);
              }
              setAnalysisText(null); 
              stopCamera(); 
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeMode === 'body'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-emerald-200'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Dáng người</span>
          </button>
        </div>
      </div>

      {/* Guide Header */}
      <div className={`bg-slate-900/80 border border-slate-800 rounded-3xl text-center max-w-3xl mx-auto shadow-xl relative overflow-hidden transition-all ${isCameraActive ? 'p-3' : 'p-5 sm:p-6'}`}>
        <div className="flex items-center justify-center gap-2 mb-1">
          <span className="text-amber-400 text-base">☯</span>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 font-bold tracking-wider">
            {activeMode === 'face' ? 'Nhân tướng học Á Đông' : activeMode === 'palm' ? 'Chỉ tay Đông Tây' : 'Xem cốt cách dáng đứng'}
          </span>
        </div>
        <h2 className="font-mystic text-lg sm:text-2xl font-bold text-amber-300">
          {activeMode === 'face' 
            ? 'Xem tướng mặt' 
            : activeMode === 'palm'
            ? 'Xem chỉ tay'
            : 'Xem dáng người'}
        </h2>
        {!isCameraActive && (
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl mx-auto">
            {activeMode === 'face'
              ? 'Chụp hoặc tải ảnh khuôn mặt để thầy luận, hoặc bấm xem các mẫu dạng mặt bên dưới.'
              : activeMode === 'palm'
              ? 'Chụp hoặc tải ảnh lòng bàn tay để thầy luận, hoặc bấm xem 12 mẫu chỉ tay bên dưới.'
              : 'Chụp hoặc tải ảnh đứng cả người để thầy luận, hoặc bấm xem 8 mẫu dáng người bên dưới.'}
          </p>
        )}
      </div>

      {/* Camera / Upload & Preview Section */}
      <div className={`max-w-xl mx-auto bg-slate-950/90 border-2 border-amber-500/40 rounded-3xl shadow-2xl flex flex-col items-center backdrop-blur-xl transition-all ${isCameraActive ? 'p-3 sm:p-4' : 'p-5 sm:p-6'}`}>
        {/* Nam Tả - Nữ Hữu Hand Switcher for Palm */}
        {activeMode === 'palm' && (
          <div className="w-full mb-3 p-2.5 bg-purple-950/70 border border-amber-400/30 rounded-2xl flex flex-col sm:flex-row sm:flex-wrap items-center justify-between gap-2 shadow-md">
            <div className="flex items-center gap-2">
              <span className="text-amber-400 font-bold text-xs flex items-center gap-1">
                <span>☯</span>
                <span>Nam trái, nữ phải:</span>
              </span>
              <span className="text-[11px] text-purple-200">
                {userGender === 'nam' ? 'Nam xem tay trái' : 'Nữ xem tay phải'}
              </span>
            </div>
            <p className="w-full sm:order-last text-[10px] sm:text-[11px] text-purple-300/80 text-center leading-snug">
              Sách phương Tây (Cheiro) xem cả hai tay: tay trái là nết bẩm sinh, tay phải là điều mình tự rèn.
            </p>

            <div className="flex items-center gap-1.5 self-stretch sm:self-auto justify-center">
              <button
                type="button"
                onClick={() => setHandSide('left')}
                className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  handSide === 'left'
                    ? 'bg-amber-400 text-slate-950 shadow-md ring-1 ring-amber-300 font-extrabold'
                    : 'bg-slate-900 text-slate-300 border border-slate-700 hover:text-amber-300'
                }`}
              >
                <Hand className="w-3.5 h-3.5" />
                <span>Tay trái</span>
              </button>

              <button
                type="button"
                onClick={() => setHandSide('right')}
                className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  handSide === 'right'
                    ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md ring-1 ring-pink-300 font-extrabold'
                    : 'bg-slate-900 text-slate-300 border border-slate-700 hover:text-pink-300'
                }`}
              >
                <Hand className="w-3.5 h-3.5 -scale-x-100" />
                <span>Tay phải</span>
              </button>
            </div>
          </div>
        )}

        {/* Viewport Box - Tự căn chỉnh tỷ lệ linh hoạt theo khung hình và màn hình */}
        <div 
          ref={cameraViewportRef}
          className="relative w-full max-w-[320px] sm:max-w-sm aspect-square max-h-[55vh] rounded-2xl overflow-hidden border-2 border-amber-400/60 bg-slate-950 flex items-center justify-center shadow-2xl"
        >
          {isCameraActive ? (
            <>
              <video
                ref={(el) => {
                  videoRef.current = el;
                  if (el && streamRef.current && el.srcObject !== streamRef.current) {
                    el.srcObject = streamRef.current;
                    el.play().catch(e => console.warn("Lỗi phát video:", e));
                  }
                }}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${cameraFacing === 'user' ? '-scale-x-100' : ''}`}
              />

              {/* Khung Mẫu Căn Chỉnh Trên Màn Hình Camera (Silhouette Guide Overlay) */}
              {showOverlayGuide && (
                activeMode === 'palm' 
                  ? renderPalmGuideOverlay() 
                  : activeMode === 'face' 
                  ? renderFaceGuideOverlay() 
                  : renderBodyGuideOverlay()
              )}

              {/* Nút bật/tắt đèn Flash ở góc trên phải khi dùng camera sau có hỗ trợ đèn */}
              {flashSupported && (
                <button
                  type="button"
                  onClick={toggleFlash}
                  aria-label={flashOn ? 'Tắt đèn flash' : 'Bật đèn flash'}
                  className={`absolute top-2.5 right-2.5 z-30 px-3 py-1.5 rounded-xl border text-xs font-bold shadow-lg backdrop-blur-md flex items-center gap-1.5 active:scale-95 transition ${
                    flashOn
                      ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.7)]'
                      : 'bg-slate-950/85 text-amber-200 border-amber-400/50 hover:bg-slate-900'
                  }`}
                >
                  {flashOn ? <Zap className="w-3.5 h-3.5 fill-current" /> : <ZapOff className="w-3.5 h-3.5" />}
                  <span>{flashOn ? 'Đèn: Bật' : 'Bật đèn'}</span>
                </button>
              )}

              {/* THANH ĐIỀU KHIỂN NỔI (FLOATING SHUTTER BAR) NGAY TRÊN CAMERA */}
              <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-2 z-30 pointer-events-auto">
                {/* Nút Đóng */}
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-3 py-2 rounded-xl bg-slate-950/85 hover:bg-slate-900 text-slate-300 border border-slate-700/80 text-xs font-bold flex items-center gap-1 shadow-lg backdrop-blur-md active:scale-95 transition"
                >
                  <X className="w-4 h-4 text-rose-400" />
                  <span className="hidden sm:inline">Hủy</span>
                </button>

                {/* NÚT CHỤP ẢNH LỚN NỔI BẬT Ở TRUNG TÂM */}
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="flex-1 max-w-[210px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_20px_rgba(245,158,11,0.7)] border border-amber-200 flex items-center justify-center gap-1.5 active:scale-95 transition animate-pulse"
                >
                  <Camera className="w-4 h-4 text-slate-950" />
                  <span>CHỤP</span>
                </button>

                {/* Nút đổi camera trước / sau */}
                <button
                  type="button"
                  onClick={() => startCamera(cameraFacing === 'user' ? 'environment' : 'user')}
                  className="px-2.5 py-2 rounded-xl bg-slate-950/85 text-slate-200 border border-slate-700/80 text-xs font-bold shadow-lg backdrop-blur-md flex items-center gap-1 active:scale-95 transition"
                  title="Đổi camera trước / sau"
                >
                  <SwitchCamera className="w-3.5 h-3.5" />
                </button>

                {/* Nút Ẩn/Hiện Khung Mẫu */}
                <button
                  type="button"
                  onClick={() => setShowOverlayGuide(!showOverlayGuide)}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-bold shadow-lg backdrop-blur-md flex items-center gap-1 active:scale-95 transition ${
                    showOverlayGuide
                      ? 'bg-amber-500/25 text-amber-300 border-amber-400/60'
                      : 'bg-slate-950/85 text-slate-400 border-slate-700/80'
                  }`}
                  title={showOverlayGuide ? 'Ẩn khung mẫu' : 'Hiện khung mẫu'}
                >
                  <Scan className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{showOverlayGuide ? 'Ẩn' : 'Hiện'}</span>
                </button>
              </div>
            </>
          ) : loadingPhoto ? (
            <div className="flex flex-col items-center p-6 text-center text-amber-200 gap-2.5">
              <Loader2 className="w-10 h-10 text-amber-400 animate-spin" />
              <span className="text-sm font-semibold">Đang nạp ảnh của bạn...</span>
              <span className="text-xs text-slate-400">Ảnh trên đám mây có thể cần vài giây để tải về</span>
            </div>
          ) : imagePreview ? (
            <img 
              src={imagePreview} 
              alt="Ảnh đang xem" 
              className="w-full h-full object-contain bg-slate-950"
            />
          ) : (
            <div className="flex flex-col items-center p-6 text-center text-slate-500">
              {activeMode === 'face' ? (
                <Eye className="w-16 h-16 text-amber-400/30 mb-2 animate-pulse" />
              ) : activeMode === 'palm' ? (
                <Hand className="w-16 h-16 text-purple-400/30 mb-2 animate-pulse" />
              ) : (
                <Activity className="w-16 h-16 text-emerald-400/30 mb-2 animate-pulse" />
              )}
              <span className="text-sm text-slate-400 font-semibold">Chưa có ảnh nào được nạp</span>
              <span className="text-xs text-slate-500 mt-1">Bấm "Chụp ảnh" hoặc "Chọn ảnh có sẵn" ở dưới</span>
            </div>
          )}

          {/* Golden scanning grid line effect when analyzing */}
          {loading && (
            <div className="absolute inset-0 bg-amber-500/10 pointer-events-none flex flex-col justify-between z-30">
              <div className="w-full h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent animate-bounce shadow-lg shadow-amber-400" />
            </div>
          )}
        </div>

        {/* Chỉ dẫn khung mẫu khi camera đang chạy */}
        {isCameraActive && (
          <div className="flex items-center justify-center w-full px-2 mt-2">
            <span className="text-[11px] text-amber-300/80 font-semibold flex items-center gap-1.5 bg-slate-900/80 px-3 py-1 rounded-full border border-slate-800 shadow">
              <Scan className="w-3.5 h-3.5 text-amber-400" />
              <span>Khung căn chỉnh {activeMode === 'palm' ? (handSide === 'left' ? 'Tay Trái' : 'Tay Phải') : activeMode === 'face' ? 'Khuôn Mặt' : 'Toàn Thân'}</span>
            </span>
          </div>
        )}

        {/* Thông tin mẫu đang xem (nếu chọn mẫu từ sách hướng dẫn) */}
        {activeMode === 'palm' && selectedPalmPattern && isPalmSampleImage(selectedPalmPattern, imagePreview) && (
          <div className="mt-4 p-3.5 rounded-2xl bg-slate-900/90 border border-amber-400/50 w-full space-y-2 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                <span>{selectedPalmPattern.name}</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${selectedPalmPattern.badgeColor}`}>
                {selectedPalmPattern.badge}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-amber-200">Cách nhận ra:</strong> {selectedPalmPattern.keyLines}
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-amber-200">Ý nghĩa:</strong> {selectedPalmPattern.meaning}
            </p>

          </div>
        )}

        {activeMode === 'face' && selectedFacePattern && imagePreview === selectedFacePattern.imageUrl && (
          <div className="mt-4 p-3.5 rounded-2xl bg-slate-900/90 border border-amber-400/50 w-full space-y-2 shadow-lg">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>{selectedFacePattern.name}</span>
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-amber-200">Ý nghĩa:</strong> {selectedFacePattern.meaning}
            </p>
          </div>
        )}

        {activeMode === 'body' && selectedBodyPattern && imagePreview === selectedBodyPattern.svgImage && (
          <div className="mt-4 p-3.5 rounded-2xl bg-slate-900/90 border border-emerald-400/50 w-full space-y-1.5 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                <span>{selectedBodyPattern.name}</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${selectedBodyPattern.badgeColor}`}>
                {selectedBodyPattern.badge}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-emerald-200">Dáng đứng:</strong> {selectedBodyPattern.keyPosture}
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-emerald-200">Ý nghĩa:</strong> {selectedBodyPattern.meaning}
            </p>
          </div>
        )}

        {/* Action Controls: Camera / Upload / Analyze */}
        {!isCameraActive && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={chupAnh}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition active:scale-95"
            >
              <Camera className="w-4 h-4" />
              <span>Chụp ảnh</span>
            </button>

            <button
              type="button"
              onClick={chonAnhCoSan}
              disabled={loadingPhoto}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 text-sm font-semibold transition active:scale-95 disabled:opacity-50"
            >
              <Upload className="w-4 h-4 text-slate-400" />
              <span>{loadingPhoto ? 'Đang nạp ảnh...' : 'Chọn ảnh có sẵn'}</span>
            </button>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <input
              type="file"
              ref={cameraCaptureRef}
              accept="image/*"
              capture={activeMode === 'face' ? 'user' : 'environment'}
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Phân tích luận giải */}
            {imagePreview && (
              <button
                onClick={handleAnalyze}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-xl shadow-amber-500/20 active:scale-95 transition disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                    <span>Thầy đang xem...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-slate-950" />
                    <span>Nhờ thầy xem ({userName.trim() || 'bạn'})</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {analysisError && !isCameraActive && (
          <div className="mt-4 w-full p-3 rounded-2xl bg-rose-950/50 border border-rose-500/50 text-rose-100 text-xs sm:text-sm flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <span>{analysisError}</span>
          </div>
        )}

        {/* Hướng dẫn chụp: hiện cho cả Tướng mặt, Chỉ tay và Dáng người */}
        <PhotoGuide mode={activeMode} compact={isCameraActive} />
      </div>

      {/* Guidebook Archetypes Selection Box */}
      <div id="archetype-guide-section" className="max-w-5xl mx-auto bg-slate-900/90 border border-amber-400/40 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-400 shadow">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-mystic font-bold text-base sm:text-lg text-amber-300 flex items-center gap-2">
                <span>
                  {activeMode === 'palm' 
                    ? 'Bộ 12 Mẫu Chỉ Tay' 
                    : activeMode === 'body'
                    ? 'Các dáng người mẫu'
                    : 'Bộ 8 Mẫu Dạng Mặt'}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                {activeMode === 'palm'
                  ? 'Bấm vào một mẫu để xem hình to và đặc điểm.'
                  : activeMode === 'body'
                  ? 'Bấm vào một dáng người để so với bạn:'
                  : 'Bấm vào một mẫu để xem hình và đặc điểm.'}
              </p>
            </div>
          </div>

          {activeMode !== 'body' && (
            <button
              onClick={() => setShowHistoryDocModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/80 hover:bg-purple-900 text-purple-200 border border-purple-500/40 text-xs font-bold transition shadow self-start sm:self-auto active:scale-95"
            >
              <FileText className="w-3.5 h-3.5 text-purple-300" />
              <span>Tìm hiểu thêm</span>
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMoMau(v => !v)}
          aria-expanded={moMau}
          className="w-full py-2.5 rounded-xl border border-slate-700 bg-slate-950/60 text-sm text-amber-200 font-semibold"
        >
          {moMau ? 'Thu gọn các mẫu' : activeMode === 'palm' ? 'Xem 12 mẫu chỉ tay để so' : activeMode === 'body' ? 'Xem các dáng người để so' : 'Xem 8 mẫu dạng mặt để so'}
        </button>
        {moMau && (<>

        {/* Thanh phân loại danh mục Chỉ Tay (khi xem mode Chỉ tay) */}
        {activeMode === 'palm' && (
          <div className="flex flex-wrap items-center gap-2 bg-slate-950/80 p-2.5 rounded-2xl border border-slate-800">
            <span className="text-xs text-slate-400 font-semibold mr-1">Loại:</span>
            <button
              onClick={() => setPalmCategoryFilter('all')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                palmCategoryFilter === 'all'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'bg-slate-900 text-slate-400 hover:text-amber-200'
              }`}
            >
              Tất cả (12)
            </button>
            <button
              onClick={() => setPalmCategoryFilter('auspicious')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                palmCategoryFilter === 'auspicious'
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow'
                  : 'bg-slate-900 text-slate-400 hover:text-amber-200'
              }`}
            >
              Dân gian & sách (6)
            </button>
            <button
              onClick={() => setPalmCategoryFilter('ranald_temperament')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                palmCategoryFilter === 'ranald_temperament'
                  ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow'
                  : 'bg-slate-900 text-slate-400 hover:text-rose-200'
              }`}
            >
              Khí chất bàn tay (4)
            </button>
            <button
              onClick={() => setPalmCategoryFilter('celebrity')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                palmCategoryFilter === 'celebrity'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow'
                  : 'bg-slate-900 text-slate-400 hover:text-purple-200'
              }`}
            >
              Dáng bàn tay (2)
            </button>
          </div>
        )}

        {/* Danh sách 12 mẫu chỉ tay theo phân loại */}
        {activeMode === 'palm' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {filteredPalmPatterns.map((pattern) => {
              const isSelected = selectedPalmPattern?.id === pattern.id && isPalmSampleImage(pattern, imagePreview);
              return (
                <button
                  key={pattern.id}
                  onClick={() => handleSelectPalmPattern(pattern)}
                  className={`p-2.5 rounded-2xl border text-left flex flex-col justify-between gap-2 transition duration-200 group relative ${
                    isSelected
                      ? 'bg-slate-900 border-amber-400 ring-2 ring-amber-400/50 shadow-xl scale-[1.02]'
                      : 'bg-slate-950/80 border-slate-800 hover:border-amber-400/50 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="w-full aspect-square rounded-xl overflow-hidden border border-slate-800 bg-slate-900 relative">
                    <img 
                      src={palmImageFor(pattern, handSide)} 
                      alt={pattern.name} 
                      className="w-full h-full object-contain"
                    />
                    {isSelected && (
                      <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-xs font-extrabold shadow">
                        ✓
                      </div>
                    )}
                  </div>
                  <div>
                    <span className={`block text-xs font-bold leading-tight ${isSelected ? 'text-amber-300' : 'text-slate-300 group-hover:text-amber-200'}`}>
                      {pattern.name}
                    </span>
                    <span className="block text-[10px] text-amber-400/80 truncate mt-0.5 font-medium">
                      {pattern.badge.split(' ')[0]} {pattern.badge.split(' ')[1] || ''}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Danh sách 8 mẫu tướng cốt cách toàn thân cổ thư */}
        {activeMode === 'body' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {BODY_PATTERNS.map((pattern) => {
              const isSelected = selectedBodyPattern?.id === pattern.id && imagePreview === pattern.svgImage;
              return (
                <button
                  key={pattern.id}
                  onClick={() => handleSelectBodyPattern(pattern)}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition duration-200 ${
                    isSelected
                      ? 'bg-slate-900 border-emerald-400 ring-2 ring-emerald-400/50 shadow-xl'
                      : 'bg-slate-950/80 border-slate-800 hover:border-emerald-400/50 text-slate-300'
                  }`}
                >
                  <img src={pattern.svgImage} alt={pattern.name} className="w-14 h-14 rounded-xl object-cover flex-shrink-0 border border-slate-700 shadow-sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-xs font-bold ${isSelected ? 'text-emerald-300' : 'text-slate-200'}`}>
                        {pattern.name}
                      </span>
                      {isSelected && <span className="text-emerald-400 text-xs font-bold">✓</span>}
                    </div>
                    {pattern.badge && (
                      <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded border my-0.5 ${pattern.badgeColor || 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'}`}>
                        {pattern.badge}
                      </span>
                    )}
                    <span className="block text-[11px] text-slate-400 line-clamp-1">
                      {pattern.meaning}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Danh sách 8 mẫu tướng mặt cổ thư */}
        {activeMode === 'face' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {FACE_PATTERNS.map((pattern) => {
              const isSelected = selectedFacePattern?.id === pattern.id && imagePreview === pattern.imageUrl;
              return (
                <button
                  key={pattern.id}
                  onClick={() => handleSelectFacePattern(pattern)}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition duration-200 ${
                    isSelected
                      ? 'bg-slate-900 border-amber-400 ring-2 ring-amber-400/50 shadow-xl'
                      : 'bg-slate-950/80 border-slate-800 hover:border-purple-400/50 text-slate-300'
                  }`}
                >
                  <img src={pattern.imageUrl} alt={pattern.name} className="w-14 h-14 rounded-xl object-cover flex-shrink-0 border border-slate-700 shadow-sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-xs font-bold ${isSelected ? 'text-amber-300' : 'text-slate-200'}`}>
                        {pattern.name}
                      </span>
                      {isSelected && <span className="text-amber-400 text-xs font-bold">✓</span>}
                    </div>
                    {pattern.badge && (
                      <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded border my-0.5 ${pattern.badgeColor || 'bg-amber-500/10 text-amber-300 border-amber-500/30'}`}>
                        {pattern.badge}
                      </span>
                    )}
                    <span className="block text-[11px] text-slate-400 line-clamp-1">
                      {pattern.meaning}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        </>)}
      </div>

      {/* Analysis Output Result */}
      <div ref={ketQuaTuongRef} className="scroll-mt-20" />
      {loading && (
        <div className="max-w-3xl mx-auto p-5 rounded-2xl bg-purple-950/40 border border-purple-500/30 text-center" role="status">
          <p className="text-base text-amber-200 font-semibold">Thầy đang xem ảnh của bạn...</p>
        </div>
      )}
      {analysisText && (
        <div className="max-w-3xl mx-auto bg-slate-950 border-2 border-amber-400/50 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-400 shadow">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-mystic text-lg sm:text-xl font-bold text-amber-300 flex items-center gap-2">
                  <span>Thầy nói</span>
                  {isVoiceSpeaking && (
                    <span className="text-xs text-emerald-400 font-sans font-semibold animate-pulse flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5 animate-bounce" />
                      <span>Đang đọc...</span>
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-400">
                  {activeMode === 'face' 
                    ? `Lời luận tướng mặt cho: ${userName.trim() || 'Hữu Duyên Khách'}` 
                    : activeMode === 'palm'
                    ? `Lời luận chỉ tay cho: ${userName.trim() || 'Hữu Duyên Khách'}`
                    : `Thầy xem dáng người cho ${userName.trim() || 'bạn'}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isVoiceSpeaking ? (
                <button
                  onClick={stopVoice}
                  className="px-3.5 py-1.5 rounded-xl bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-700 text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Dừng đọc</span>
                </button>
              ) : (
                <button
                  onClick={() => speakVoice(analysisText)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/50 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 shadow"
                >
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Nghe thầy đọc</span>
                </button>
              )}

              <div className="px-3.5 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 shadow">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Đã lưu vào sổ</span>
              </div>
            </div>
          </div>

          {(() => {
            const parsed = parseAnalysisSections(
              analysisText, 
              activeMode === 'palm' ? 'Chỉ Tay Quý Tướng Đặc Biệt' : activeMode === 'body' ? 'Cốt Cách Quý Tướng' : 'Quý Tướng Tam Đình'
            );
            return (
              <div className="space-y-4">
                {/* Bảng Phân Loại Cụ Thể (Archetype Classification Card) */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-950/70 via-purple-950/60 to-slate-900/90 border-2 border-amber-400/60 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-400 shrink-0 shadow-md">
                      <Sparkles className="w-6 h-6 animate-pulse" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 tracking-wider">
                          {activeMode === 'palm' ? 'Dạng chỉ tay gần nhất' : activeMode === 'body' ? 'Dạng cốt cách gần nhất' : 'Dạng mặt gần nhất'}
                        </span>
                        {activeMode === 'palm' && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 inline-flex items-center gap-1">
                            <Hand className={`w-3 h-3 ${handSide === 'right' ? '-scale-x-100' : ''}`} />
                            <span>{handSide === 'left' ? 'Tay trái' : 'Tay phải'}</span>
                          </span>
                        )}
                      </div>
                      <h4 className="text-lg sm:text-xl font-mystic font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-400 mt-1">
                        {parsed.phanLoai}
                      </h4>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setMoMau(true);
                      const el = document.getElementById('archetype-guide-section');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="self-start md:self-auto px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 text-amber-300 border border-amber-400/40 text-xs font-semibold flex items-center gap-2 transition active:scale-95 shadow shrink-0"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                    <span>Xem cẩm nang mẫu &darr;</span>
                  </button>
                </div>

                {/* Khối Đối Chiếu Mẫu Trực Quan (Khi người dùng chụp ảnh/tải ảnh) */}
                {(() => {
                  const matched = findMatchedSample(parsed.phanLoai + ' ' + parsed.dacDiem, activeMode);
                  const isCustomPhoto = !selectedFacePattern && !selectedPalmPattern && !selectedBodyPattern && !!imagePreview;
                  if (!matched) return null;

                  const sampleImg = 'imageUrl' in matched 
                    ? matched.imageUrl 
                    : 'svgImageRight' in matched
                    ? palmImageFor(matched, handSide)
                    : 'svgImage' in matched 
                    ? matched.svgImage 
                    : '';

                  return (
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-slate-900 to-amber-950/60 border-2 border-emerald-400/70 shadow-2xl relative overflow-hidden">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-xs font-black tracking-wider text-emerald-300 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-emerald-400" />
                          <span>Mẫu gần giống nhất</span>
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                          {isCustomPhoto ? 'So với ảnh của bạn' : 'Đang xem hình mẫu'}
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center gap-4">
                        {/* Ảnh đối chiếu trực quan */}
                        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
                          {imagePreview && isCustomPhoto && (
                            <div className="text-center">
                              <span className="block text-[10px] font-semibold text-slate-300 mb-1">Ảnh thực tế của bạn</span>
                              <img 
                                src={imagePreview} 
                                alt="Ảnh của bạn" 
                                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-amber-400/80 shadow-lg" 
                              />
                            </div>
                          )}

                          {isCustomPhoto && (
                            <div className="text-center px-1">
                              <span className="text-emerald-400 font-extrabold text-lg sm:text-2xl animate-pulse">➔</span>
                              <span className="block text-[9px] text-emerald-300 font-bold whitespace-nowrap">gần giống</span>
                            </div>
                          )}

                          {sampleImg && (
                            <div className="text-center">
                              <span className="block text-[10px] font-semibold text-emerald-300 mb-1">Hình mẫu</span>
                              <img 
                                src={sampleImg} 
                                alt={matched.name} 
 className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover bg-slate-950 border-2 border-emerald-400/80 shadow-lg" 
                              />
                            </div>
                          )}
                        </div>

                        {/* Thông tin mẫu chuẩn khớp */}
                        <div className="flex-1 text-center sm:text-left">
                          <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                            <h5 className="text-base sm:text-lg font-bold text-emerald-300 font-serif-title">
                              {matched.name}
                            </h5>
                            {matched.badge && (
                              <span className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold ${matched.badgeColor || 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'}`}>
                                {matched.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                            {matched.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* 4 Khối Chi Tiết */}
                <div className="grid grid-cols-1 gap-3.5">
                  {/* Khối 1: Đặc Điểm Nhận Diện */}
                  <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 transition">
                    <h5 className="font-bold text-amber-300 text-sm flex items-center gap-2 mb-2">
                      <Scan className="w-4 h-4 text-amber-400" />
                      <span>1. Những Nét Thầy Nhìn Thấy</span>
                    </h5>
                    <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line pl-6">
                      {parsed.dacDiem}
                    </p>
                  </div>

                  {/* Khối 2: Luận Bàn Vận Mệnh & Tài Lộc */}
                  <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 transition">
                    <h5 className="font-bold text-amber-300 text-sm flex items-center gap-2 mb-2">
                      <FileText className="w-4 h-4 text-amber-400" />
                      <span>2. Lời Luận</span>
                    </h5>
                    <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line pl-6">
                      {parsed.luanBan}
                    </p>
                  </div>

                  {/* Khối 4: Lời Khuyên Cải Vận */}
                  <div className="p-4 rounded-2xl bg-slate-900/80 border border-purple-900/50 hover:border-purple-500/40 transition">
                    <h5 className="font-bold text-purple-300 text-sm flex items-center gap-2 mb-2">
                      <Award className="w-4 h-4 text-purple-400" />
                      <span>3. Lời Khuyên</span>
                    </h5>
                    <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line pl-6">
                      {parsed.loiKhuyen}
                    </p>
                  </div>
                </div>

              </div>
            );
          })()}
        </div>
      )}

      {/* Mục "Tìm hiểu thêm": lý thuyết và nguồn tham khảo */}
      {showHistoryDocModal && (() => {
        const doc = activeMode === 'face' ? FACE_READING_DOC : PALMISTRY_HISTORICAL_DOC;
        return (
        <div 
          onClick={() => setShowHistoryDocModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fadeIn overflow-y-auto overscroll-contain touch-none"
        >
          <div 
            className="relative max-w-2xl w-full my-auto bg-slate-900 border-2 border-amber-400/60 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto overscroll-contain touch-pan-y"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <span className="text-[11px] font-bold text-amber-400 tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Tìm hiểu thêm</span>
                </span>
                <h3 className="font-mystic text-lg sm:text-xl font-bold text-amber-300 mt-0.5">
                  {doc.title}
                </h3>
              </div>
              <button 
                onClick={() => setShowHistoryDocModal(false)}
                aria-label="Đóng"
                className="text-xs text-slate-400 hover:text-white px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-amber-100/90 bg-amber-500/10 p-3 rounded-xl border border-amber-500/30 leading-relaxed">
              {doc.summary}
            </p>

            <div className="space-y-3">
              {doc.sections.map((sec, idx) => (
                <div key={idx} className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300 text-sm">{sec.title}</h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                    {sec.content}
                  </p>
                </div>
              ))}
            </div>

            {onMoGhiChuNguon && (
              <p className="text-center">
                <button
                  type="button"
                  onClick={() => { setShowHistoryDocModal(false); onMoGhiChuNguon(); }}
                  className="text-[12px] text-slate-400 hover:text-amber-300 underline underline-offset-2"
                >
                  📖 Sách vở và lời dặn: xem ở trang Ghi chú & Dẫn nguồn
                </button>
              </p>
            )}

            <div className="pt-1 text-center">
              <button
                onClick={() => setShowHistoryDocModal(false)}
                className="px-6 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs hover:bg-amber-300 transition shadow active:scale-95"
              >
                Đã hiểu, quay lại
              </button>
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
};
