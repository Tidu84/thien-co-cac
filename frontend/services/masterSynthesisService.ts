import { docCung, mucCung } from './cungSaoReading';
import { UserDossier, DivinationRecord } from '../types';
import { buildTuViProfileAndLifeDossier, CompleteTuViBundle } from './tuViService';
import { generateNumerologyReport } from './numerologyService';
import { calculateCungPhi } from './loveMatchService';
import { convertSolar2Lunar } from './lunarCalendar';

export type LifeStageKey = 'khoiSinh' | 'tuLuyen' | 'thucChien' | 'hauVan';

export interface DestinyLifeMilestone {
  stageKey: LifeStageKey;
  title: string;
  ageRange: string;
  theme: string;
  icon: string;
  color: string;
  badgeColor: string;
  tuViAspect: string;
  physiognomyAspect: string;
  numerologyAspect: string;
  summary: string;
  remedyAdvice: string;
  isCurrentStage: boolean;
}

export interface CurrentStageAnalysis {
  ageAtCapture: number;
  lunarAge: number;
  captureYear: number;
  captureDateStr: string;
  hasPhoto: boolean;
  stageKey: LifeStageKey;
  stageTitle: string;
  stageAgeRange: string;
  progressPercent: number; // 0 - 100% dòng đời (mốc 0-80 tuổi)
  positionDescription: string;
  facePalmRealtimeReflection: string; // Tướng mạo & chỉ tay thời điểm chụp ảnh phản ánh điều gì
  tuViThanTransition: string; // Sự chuyển giao Mệnh -> Thân trong Tử Vi
  immediateActionAdvice: string; // Lời khuyên hành động ngay ở thời điểm này
  nextStagePreparation: string; // Chuẩn bị cho chặng kế tiếp
}

export interface DestinyDimensionScore {
  category: string;
  score: number;
  level: string;
  icon: string;
  color: string;
  highlight: string;
  deepAnalysis: string;
}

export interface MasterDestinySynthesis {
  personName: string;
  gender: 'nam' | 'nu';
  birthDate: string;
  solarDateStr: string;
  lunarDateStr: string;
  canChiYear: string;
  menhNguHanh: string;
  cuc: string;
  cungMenh: string;
  cungThan: string;
  cungPhi: string;
  cungPhiHanh: string;
  batTrachGroup: string;

  // Tử Vi
  tuViBundle: CompleteTuViBundle;

  // Thần Số Học
  numerology: {
    lifePathNumber: number;
    isMaster22: boolean;
    soulUrgeNumber: number;
    destinyNumber: number;
    personalYear: number;
    coreKeywords: string[];
    brief: string;
  } | null;

  // Phong Thủy Bát Trạch
  fengShui: {
    cung: string;
    hanh: string;
    group: string;
    luckyDirections: string[];
    unluckyDirections: string[];
  };

  // Tướng Pháp & Chỉ Tay
  physiognomy: {
    hasFace: boolean;
    hasPalm: boolean;
    hasBody: boolean;
    faceImage?: string;
    palmImage?: string;
    bodyImage?: string;
    faceVerdict?: string;
    palmVerdict?: string;
    bodyVerdict?: string;
  };

  // Lịch sử bói toán đã lưu
  relatedRecords: {
    total: number;
    tuviCount: number;
    numerologyCount: number;
    facePalmCount: number;
    ichingCount: number;
    tarotCount: number;
    loveMatchCount: number;
    compassCount: number;
  };

  // Đối chiếu tương tác liên ngành (Cross-domain correlation)
  crossDomainInsights: {
    tuViVsPhysiognomy: string;    // Tiên Thiên (Tử Vi) vs Hậu Thiên (Tướng Mạo)
    tuViVsNumerology: string;      // Bản Mệnh vs Con Số Sứ Mệnh Vũ Trụ
    fengShuiHarmonization: string; // Vai trò Địa Khí Bát Trạch hóa giải
    karmaAndFreeWill: string;      // Tướng tùng tâm sinh & Đức năng thắng số
  };

  // 4 Đại Giai Đoạn Vận Mệnh (Khởi Sinh - Tu Luyện - Thực Chiến - Hậu Vận)
  fourLifeStages: DestinyLifeMilestone[];
  currentStageAnalysis: CurrentStageAnalysis;

  // 5 Trục Chỉ Số Vận Mệnh Định Mệnh (0 - 100)
  destinyScores: DestinyDimensionScore[];
  overallDestinyScore: number;
  overallVerdict: string;

  // Toàn văn bài Tổng Luận
  synthesisArticle: string;

  // Tứ Trụ Cải Vận Toàn Thư (Thân - Tâm - Trí - Khí)
  fourPillarsRemedy: {
    tuThan: string;
    duongTam: string;
    luyenTri: string;
    tuKhi: string;
  };
}

/**
 * Xây dựng báo cáo Đại Tổng Luận Vận Mệnh dựa trên tất cả thông tin thu thập được
 */
export function buildMasterDestinySynthesis(
  dossier: UserDossier,
  allRecords: DivinationRecord[] = []
): MasterDestinySynthesis {
  const personName = dossier.fullName.trim() || 'Hữu Duyên Khách';
  const gender = dossier.gender || 'nam';

  // 1. Dữ liệu ngày sinh & Tử Vi
  let y = 1984, m = 10, d = 10;
  if (dossier.birthDate) {
    const parts = dossier.birthDate.split('-');
    if (parts.length === 3) {
      y = parseInt(parts[0], 10) || 1984;
      m = parseInt(parts[1], 10) || 10;
      d = parseInt(parts[2], 10) || 10;
    }
  }

  const birthDateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const solarDateStr = `${d}/${m}/${y}`;

  const conv = convertSolar2Lunar(d, m, y);
  const lunarDateStr = `${conv.lunarDay}/${conv.lunarMonth}/${conv.lunarYear}${conv.isLeap ? ' (Nhuận)' : ''} Âm Lịch`;

  // Xây dựng gói Tử Vi Đẩu Số hoàn chỉnh (bắt buộc phải có ngày sinh hợp lệ)
  const tuViBundle = buildTuViProfileAndLifeDossier(dossier);
  if (!tuViBundle) {
    throw new Error(`Hồ sơ của ${dossier.fullName} chưa có ngày tháng năm sinh hợp lệ. Vui lòng bổ sung ngày sinh trước khi lập Đại Tổng Luận.`);
  }
  const canChiYear = tuViBundle.profile.canChiYear;
  const menhNguHanh = tuViBundle.profile.menhNguHanh;
  const cuc = tuViBundle.profile.cuc;
  const cungMenh = tuViBundle.profile.cungMenh;
  const cungThan = tuViBundle.profile.cungThan;

  // 2. Thần Số Học Pitago
  let numerologyData: MasterDestinySynthesis['numerology'] = null;
  try {
    const numReport = generateNumerologyReport(personName, birthDateStr);
    numerologyData = {
      lifePathNumber: numReport.lifePathNumber,
      isMaster22: numReport.isMaster22,
      soulUrgeNumber: numReport.soulUrgeNumber,
      destinyNumber: numReport.destinyNumber,
      personalYear: numReport.personalYear,
      coreKeywords: numReport.coreKeywords,
      brief: numReport.summaryBrief
    };
  } catch (e) {
    console.warn("Lỗi tính Thần số học trong Đại tổng luận:", e);
  }

  // 3. Phong Thủy Bát Trạch
  const cungPhiRes = calculateCungPhi(conv.lunarYear, gender);
  const tayTu = ['Càn', 'Khôn', 'Cấn', 'Đoài'];
  const isTayTu = tayTu.includes(cungPhiRes.cung);
  const batTrachGroup = isTayTu ? 'Tây Tứ Mệnh' : 'Đông Tứ Mệnh';

  const luckyDirections = isTayTu
    ? ['Tây (Sinh Khí / Đoài)', 'Tây Nam (Diên Niên / Khôn)', 'Đông Bắc (Thiên Y / Cấn)', 'Tây Bắc (Phục Vị / Càn)']
    : ['Đông Nam (Sinh Khí / Tốn)', 'Nam (Diên Niên / Ly)', 'Đông (Phục Vị / Chấn)', 'Bắc (Thiên Y / Khảm)'];

  const unluckyDirections = isTayTu
    ? ['Nam (Tuyệt Mệnh)', 'Bắc (Lục Sát)', 'Đông (Ngũ Quỷ)', 'Đông Nam (Họa Hại)']
    : ['Tây Nam (Tuyệt Mệnh)', 'Tây Bắc (Lục Sát)', 'Đông Bắc (Ngũ Quỷ)', 'Tây (Họa Hại)'];

  // 4. Nhân Tướng Học & Thủ Tướng Chỉ Tay
  const hasFace = !!dossier.faceImage;
  const hasPalm = !!dossier.palmImage;
  const hasBody = !!dossier.bodyImage;

  // 5. Thống kê lịch sử bói toán của đương số
  const personRecords = allRecords.filter(r => 
    (r.personName && r.personName.trim().toLowerCase() === personName.toLowerCase()) ||
    (r.title && r.title.toLowerCase().includes(personName.toLowerCase()))
  );

  const relatedRecords = {
    total: personRecords.length,
    tuviCount: personRecords.filter(r => r.type === 'tuvi').length,
    numerologyCount: personRecords.filter(r => r.type === 'numerology').length,
    facePalmCount: personRecords.filter(r => r.type === 'face' || r.type === 'palm' || r.type === 'body').length,
    ichingCount: personRecords.filter(r => r.type === 'iching').length,
    tarotCount: personRecords.filter(r => r.type === 'tarot' || r.type === 'crystal').length,
    loveMatchCount: personRecords.filter(r => r.type === 'love_match').length,
    compassCount: personRecords.filter(r => r.type === 'compass').length
  };

  // 6. Luận giải tương tác liên ngành (Cross-domain correlations)
  let tuViVsPhysiognomy = '';
  if (hasFace || hasPalm) {
    tuViVsPhysiognomy = `Người xưa nói "tướng do tâm sinh": nét mặt, đường tay đổi theo cách mình sống. Bạn đã lưu ảnh ${hasFace ? 'khuôn mặt' : ''}${hasFace && hasPalm ? ' và ' : ''}${hasPalm ? 'bàn tay' : ''}. Lá số Tử Vi nói về cái gốc lúc sinh ra, còn tướng mạo cho thấy bạn đang sống thế nào. Hai bên khớp nhau thì vận dễ đi, lệch nhau thì nên tự xem lại mình.`;
  } else {
    tuViVsPhysiognomy = `Bạn chưa lưu ảnh khuôn mặt hay bàn tay. Người xưa coi lá số Tử Vi là cái gốc trời cho lúc sinh ra, còn tướng mạo là cái mình tự rèn về sau. Chụp thêm ảnh mặt và tay để thầy xem hai bên có khớp nhau không.`;
  }

  const lifePathNum = numerologyData ? numerologyData.lifePathNumber : 8;
  const tuViVsNumerology = `Con số của bạn trong thần số học là ${lifePathNum}${numerologyData?.isMaster22 ? ' (số đặc biệt 22)' : ''}, gắn với ${numerologyData?.coreKeywords.slice(0, 3).join(', ') || 'sự bền bỉ và tự lập'}. Tử Vi cho biết lúc nào thuận, lúc nào nghịch; thần số học gợi ý bạn nên sống và làm việc theo cách nào. Đọc hai thứ cùng nhau cho dễ hình dung.`;

  const fengShuiHarmonization = `Theo phong thủy, tuổi bạn thuộc cung ${cungPhiRes.cung} (${cungPhiRes.hanh}), nhóm ${batTrachGroup}. Kê bàn làm việc, cửa chính hay đầu giường về hướng ${luckyDirections[0]} hoặc ${luckyDirections[1]} được coi là hợp tuổi, làm việc dễ thuận, ngủ cũng yên hơn.`;

  const karmaAndFreeWill = `"Đức năng thắng số": số mệnh chỉ là cái khung, sống ra sao là do mình. Giữ lòng tốt, nói thật làm thật, sống có nề nếp thì vận xấu cũng nhẹ đi, vận tốt càng bền.`;

  // 7. Xác định thời điểm chụp ảnh & Tính tuổi tại thời khắc chụp ảnh
  const captureRawStr = dossier.faceCapturedAt || dossier.palmCapturedAt || dossier.bodyCapturedAt || dossier.lastUpdated || dossier.createdDate;
  let captureYear = 2026;
  let formattedCaptureDate = 'Thời điểm lưu hồ sơ';
  if (captureRawStr) {
    try {
      const dObj = new Date(captureRawStr);
      if (!isNaN(dObj.getTime())) {
        captureYear = dObj.getFullYear();
        formattedCaptureDate = `${dObj.getDate()}/${dObj.getMonth() + 1}/${dObj.getFullYear()} ${String(dObj.getHours()).padStart(2, '0')}:${String(dObj.getMinutes()).padStart(2, '0')}`;
      }
    } catch {
      captureYear = 2026;
    }
  } else {
    const now = new Date();
    captureYear = 2026;
    formattedCaptureDate = `${now.getDate()}/${now.getMonth() + 1}/2026`;
  }

  // Tuổi dương và tuổi mụ (tuổi ta)
  const ageAtCapture = Math.max(1, captureYear - y);
  const lunarAge = ageAtCapture + 1;

  // Xác định giai đoạn hiện tại trong 4 chặng đường
  let currentStageKey: LifeStageKey = 'thucChien';
  if (ageAtCapture <= 18) {
    currentStageKey = 'khoiSinh';
  } else if (ageAtCapture <= 30) {
    currentStageKey = 'tuLuyen';
  } else if (ageAtCapture <= 50) {
    currentStageKey = 'thucChien';
  } else {
    currentStageKey = 'hauVan';
  }

  // Tiến trình dòng đời (0 - 100%, lấy mốc 80 tuổi làm thước đo hành trình)
  const progressPercent = Math.min(100, Math.max(5, Math.round((ageAtCapture / 80) * 100)));

  // Bốn đại giai đoạn định mệnh
  const fourLifeStages: DestinyLifeMilestone[] = [
    {
      stageKey: 'khoiSinh',
      title: 'Tuổi nhỏ • Lớn lên và học hành',
      ageRange: '0 – 18 tuổi',
      theme: 'Lớn lên nhờ cha mẹ, nhờ phúc ông bà',
      icon: '🌱',
      color: 'from-sky-500 to-blue-600',
      badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
      tuViAspect: `Lúc này xem cung Mệnh (ở ${cungMenh}) và cung cha mẹ là chính. Tính nết gốc của người mệnh ${menhNguHanh} hình thành từ đây.`,
      physiognomyAspect: `Người xem tướng nhìn vầng trán và đôi tai để đoán thời thơ ấu, nhìn đầu đường đời trên bàn tay để đoán sức khỏe lúc nhỏ.`,
      numerologyAspect: `Con số ${lifePathNum} của bạn bắt đầu lộ ra qua cách học, cách chơi từ nhỏ.`,
      summary: `Quãng xây nền móng. Bình an lúc nhỏ là nhờ gia đình che chở.`,
      remedyAdvice: `Thương cha mẹ, chịu khó tập thể dục, chăm học.`,
      isCurrentStage: currentStageKey === 'khoiSinh'
    },
    {
      stageKey: 'tuLuyen',
      title: 'Tuổi trẻ • Va vấp và rèn bản lĩnh',
      ageRange: '19 – 30 tuổi',
      theme: 'Học nghề, gặp thử thách đầu đời, rèn ý chí',
      icon: '⚔️',
      color: 'from-amber-500 to-orange-600',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
      tuViAspect: `Cung Mệnh (ở ${cungMenh}) đi cùng cung bạn bè và anh em: lúc quen nhiều người, học cách nhận ra ai tốt ai xấu.`,
      physiognomyAspect: `Người xem tướng nhìn khoảng giữa hai chân mày và ánh mắt; trên bàn tay thì nhìn chỗ đường đời và đường trí tuệ tách nhau để đoán đường nghề.`,
      numerologyAspect: `Lúc học bài học của con số ${lifePathNum}: tự lập, tự chịu trách nhiệm.`,
      summary: `"Ngọc không mài không sáng". Va vấp lúc này giúp bạn cứng cáp hơn.`,
      remedyAdvice: `Thất bại thì đứng dậy. Tìm thầy giỏi, người tốt để học, giữ một nghề cho thật chắc.`,
      isCurrentStage: currentStageKey === 'tuLuyen'
    },
    {
      stageKey: 'thucChien',
      title: 'Trung niên • Dồn sức làm ăn',
      ageRange: '31 – 50 tuổi',
      theme: 'Lúc gánh vác nhiều nhất, cũng là lúc dễ thành công nhất',
      icon: '⚡',
      color: 'from-purple-500 to-indigo-600',
      badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
      tuViAspect: `Người xưa nói qua 30 tuổi thì xem thêm cung Thân (ở ${cungThan}), cùng với cung công việc và cung tiền bạc.`,
      physiognomyAspect: `Người xem tướng nhìn mũi, gò má và ánh mắt; trên bàn tay thì nhìn ba đường chỉ chính và mấy gò thịt dưới ngón tay.`,
      numerologyAspect: `Cái mạnh của con số ${lifePathNum} lúc này dễ đem ra dùng nhất.`,
      summary: `Những gì học được lúc trẻ giờ đem ra làm, gây dựng cơ nghiệp.`,
      remedyAdvice: `Có dịp tốt thì mạnh dạn, nhưng giữ chữ tín, đừng tham, đối xử công bằng với người cùng làm.`,
      isCurrentStage: currentStageKey === 'thucChien'
    },
    {
      stageKey: 'hauVan',
      title: 'Về già • Giữ của, giữ sức',
      ageRange: 'Từ 51 tuổi trở đi',
      theme: 'Hưởng thành quả, vui với con cháu',
      icon: '👑',
      color: 'from-emerald-500 to-teal-600',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
      tuViAspect: `Xem cung Thân (ở ${cungThan}) cùng cung nhà cửa và cung con cái.`,
      physiognomyAspect: `Người xem tướng nhìn cằm và hai nếp nhăn bên khóe miệng để đoán tuổi già.`,
      numerologyAspect: `Lúc đem kinh nghiệm cả đời dạy lại cho con cháu.`,
      summary: `Sống tốt cả đời thì về già được thong thả, nhà cửa êm ấm.`,
      remedyAdvice: `Bớt tranh hơn thua, ăn ngủ điều độ, làm điều tốt cho con cháu nhờ.`,
      isCurrentStage: currentStageKey === 'hauVan'
    }
  ];

  // Chi tiết nhận định vị trí tại thời điểm chụp ảnh
  let stageTitle = '';
  let stageAgeRange = '';
  let positionDescription = '';
  let tuViThanTransition = '';
  let facePalmRealtimeReflection = '';
  let immediateActionAdvice = '';
  let nextStagePreparation = '';

  const hasPhoto = hasFace || hasPalm;

  // Nhìn tướng lúc chụp: chỉ nhắc lại lời đã xem thật (nếu có), không tự tả ảnh.
  const loiTuongDaLuu = [dossier.faceVerdict && `tướng mặt: "${dossier.faceVerdict}"`, dossier.palmVerdict && `chỉ tay: "${dossier.palmVerdict}"`].filter(Boolean).join('; ');
  facePalmRealtimeReflection = hasPhoto
    ? (loiTuongDaLuu ? `Lời xem lúc chụp, ${loiTuongDaLuu}.` : `Đã có ảnh. Bấm xem tướng mặt hoặc chỉ tay để thầy luận kỹ.`)
    : `Chưa có ảnh. Chụp khuôn mặt và lòng bàn tay để thầy xem thêm.`;

  if (currentStageKey === 'khoiSinh') {
    stageTitle = 'Tuổi nhỏ • Lớn lên và học hành';
    stageAgeRange = '0 – 18 tuổi';
    positionDescription = `Lúc chụp ảnh (${formattedCaptureDate}), bạn ${ageAtCapture} tuổi (${lunarAge} tuổi mụ), đang ở chặng tuổi nhỏ.`;
    tuViThanTransition = `Người xưa nói trước 30 tuổi xem cung Mệnh (ở ${cungMenh}) là chính, sau 30 xem thêm cung Thân (ở ${cungThan}). Lúc này cung Mệnh còn dẫn đường.`;
    immediateActionAdvice = `Chăm học, nghe lời cha mẹ, tập nề nếp từ sớm.`;
    nextStagePreparation = `Tập tự lập dần, để bước vào tuổi trẻ (từ 19) cho vững.`;
  } else if (currentStageKey === 'tuLuyen') {
    stageTitle = 'Tuổi trẻ • Va vấp và rèn bản lĩnh';
    stageAgeRange = '19 – 30 tuổi';
    positionDescription = `Lúc chụp ảnh (${formattedCaptureDate}), bạn ${ageAtCapture} tuổi (${lunarAge} tuổi mụ), đang ở chặng tuổi trẻ, lúc học nghề và tự đứng trên đôi chân mình.`;
    tuViThanTransition = `Người xưa nói trước 30 tuổi xem cung Mệnh (ở ${cungMenh}) là chính. Gần 30, cung Thân (ở ${cungThan}) bắt đầu lên tiếng, bạn sẽ thấy mình muốn khẳng định công việc hơn.`;
    immediateActionAdvice = `Đừng sợ vấp ngã. Đây là lúc gom kinh nghiệm, quen thêm người tốt và học cho giỏi một nghề.`;
    nextStagePreparation = `Để dành một ít tiền và tính đường đi cho công việc, để từ tuổi 31 dồn sức làm ăn.`;
  } else if (currentStageKey === 'thucChien') {
    stageTitle = 'Trung niên • Dồn sức làm ăn';
    stageAgeRange = '31 – 50 tuổi';
    positionDescription = `Lúc chụp ảnh (${formattedCaptureDate}), bạn ${ageAtCapture} tuổi (${lunarAge} tuổi mụ), đang ở chặng trung niên, quãng gánh vác nhiều nhất của đời người.`;
    tuViThanTransition = `Người xưa nói qua 30 tuổi thì cung Thân (ở ${cungThan}) nói nhiều hơn về vận của bạn. Việc mình chọn làm lúc này ảnh hưởng lâu dài.`;
    immediateActionAdvice = `Thấy việc đáng làm thì làm cho tới, nhưng tính kỹ đường lui, đừng liều. Giữ sức khỏe và giữ lòng bình tĩnh.`;
    nextStagePreparation = `Dành dụm của cải chắc chắn, dạy dỗ người kế tiếp, để về sau được nhàn.`;
  } else {
    stageTitle = 'Về già • Giữ của, giữ sức';
    stageAgeRange = 'Từ 51 tuổi trở đi';
    positionDescription = `Lúc chụp ảnh (${formattedCaptureDate}), bạn ${ageAtCapture} tuổi (${lunarAge} tuổi mụ), đã sang chặng về già, lúc hái quả của cả một đời.`;
    tuViThanTransition = `Lúc này cung Thân (ở ${cungThan}) nói nhiều về vận của bạn, cùng với cung nhà cửa và cung con cái.`;
    immediateActionAdvice = `Bớt lo việc bên ngoài, giữ sức khỏe, vui với con cháu và kể lại kinh nghiệm cho người sau.`;
    nextStagePreparation = `Sống thong thả, làm điều tốt khi còn sức, để lại tiếng thơm.`;
  }

  const currentStageAnalysis: CurrentStageAnalysis = {
    ageAtCapture,
    lunarAge,
    captureYear,
    captureDateStr: formattedCaptureDate,
    hasPhoto,
    stageKey: currentStageKey,
    stageTitle,
    stageAgeRange,
    progressPercent,
    positionDescription,
    facePalmRealtimeReflection,
    tuViThanTransition,
    immediateActionAdvice,
    nextStagePreparation
  };

  // 8. Năm mặt cuộc đời: đọc theo sao thực có ở từng cung của lá số (không chấm điểm)
  const palacesForCards = tuViBundle.palaces;
  const theCung = (ten: string, duPhong: string) => {
    const d = docCung(palacesForCards, ten);
    return { text: d ? d.loiDoc : duPhong, level: mucCung(d) };
  };
  const cMenh = theCung('Mệnh', `Cung Mệnh tại ${cungMenh}.`);
  const cTai = theCung('Tài Bạch', 'Chưa đọc được cung Tài Bạch.');
  const cQuan = theCung('Quan Lộc', 'Chưa đọc được cung Quan Lộc.');
  const cPhu = theCung('Phu Thê', 'Chưa đọc được cung Phu Thê.');
  const cDi = theCung('Thiên Di', 'Chưa đọc được cung Thiên Di.');
  const destinyScores: DestinyDimensionScore[] = [
    {
      category: 'Tính Cách & Căn Cơ (cung Mệnh)',
      score: 0,
      level: cMenh.level,
      icon: '🛡️',
      color: 'from-amber-400 to-yellow-500',
      highlight: `Cung Mệnh tại ${cungMenh} • Cung Thân tại ${cungThan}`,
      deepAnalysis: cMenh.text
    },
    {
      category: 'Tiền Bạc (cung Tài Bạch)',
      score: 0,
      level: cTai.level,
      icon: '💰',
      color: 'from-emerald-400 to-teal-500',
      highlight: `Nạp âm ${menhNguHanh}`,
      deepAnalysis: cTai.text
    },
    {
      category: 'Công Việc (cung Quan Lộc)',
      score: 0,
      level: cQuan.level,
      icon: '👑',
      color: 'from-purple-400 to-indigo-500',
      highlight: numerologyData ? `Thần số học: số chủ đạo ${lifePathNum}${numerologyData.coreKeywords?.length ? ` (${numerologyData.coreKeywords.slice(0, 2).join(', ')})` : ''}` : '',
      deepAnalysis: cQuan.text
    },
    {
      category: 'Hôn Nhân (cung Phu Thê)',
      score: 0,
      level: cPhu.level,
      icon: '❤️',
      color: 'from-rose-400 to-pink-500',
      highlight: `Hướng nhà: cung ${cungPhiRes.cung}`,
      deepAnalysis: cPhu.text
    },
    {
      category: 'Ra Ngoài & Giao Tiếp (cung Thiên Di)',
      score: 0,
      level: cDi.level,
      icon: '🧭',
      color: 'from-cyan-400 to-blue-500',
      highlight: `Hướng hợp tuổi: ${luckyDirections[0]}`,
      deepAnalysis: cDi.text
    }
  ];

  // Không chấm điểm tổng: giữ trường cho tương thích dữ liệu cũ
  const overallDestinyScore = 0;
  const overallVerdict = '';

  // 9. Toàn văn bài Tổng Luận Vận Mệnh (Offline Synthesis Text)
  const synthesisArticle = `📜 LỜI BÀN CHUNG VỀ VẬN SỐ
Người xem: ${personName} (${gender === 'nam' ? 'Nam' : 'Nữ'})
Sinh ngày: ${solarDateStr} (dương lịch), tức ${lunarDateStr}
Tuổi ${canChiYear}, mệnh ${menhNguHanh}
Lá số Tử Vi: Mệnh ở cung ${cungMenh}, Thân ở cung ${cungThan}, ${cuc}
Hướng nhà hợp tuổi: cung ${cungPhiRes.cung} (${cungPhiRes.hanh}, ${batTrachGroup})
${numerologyData ? `Con số thần số học: ${numerologyData.lifePathNumber}${numerologyData.isMaster22 ? ' (số đặc biệt 22)' : ''}` : ''}

━━━ 1. CÁI GỐC LÚC SINH RA ━━━
Bạn sinh năm ${canChiYear}, mệnh ${menhNguHanh}. Trên lá số, Mệnh nằm ở cung ${cungMenh}, Thân ở cung ${cungThan}. Muốn biết tính nết, tiền bạc, công việc cụ thể ra sao, bạn xem các thẻ đọc theo sao ở phía trên.
${numerologyData ? `\nTheo thần số học, con số ${lifePathNum} của bạn gắn với ${numerologyData.coreKeywords.join(', ')}.` : ''}

━━━ 2. TƯỚNG MẶT VÀ CHỈ TAY ━━━
${tuViVsPhysiognomy}

${dossier.faceVerdict ? `• Lời xem tướng mặt đã lưu: "${dossier.faceVerdict}"` : ''}
${dossier.palmVerdict ? `• Lời xem chỉ tay đã lưu: "${dossier.palmVerdict}"` : ''}
${dossier.bodyVerdict ? `• Lời xem dáng người đã lưu: "${dossier.bodyVerdict}"` : ''}

━━━ 3. HƯỚNG NHÀ HỢP TUỔI ━━━
• Hướng tốt: ${luckyDirections.join(', ')}.
• Hướng nên tránh: ${unluckyDirections.join(', ')}.
Bàn làm việc nên quay về hướng ${luckyDirections[0]}, đầu giường về hướng ${luckyDirections[1]}.

━━━ 4. BỐN CHẶNG ĐỜI ━━━
1. Tuổi nhỏ (0 đến 18): lớn lên, học hành, nhờ phúc ông bà cha mẹ.
2. Tuổi trẻ (19 đến 30): va vấp, học nghề, rèn bản lĩnh.
3. Trung niên (31 đến 50): lúc dồn sức làm ăn, gây dựng.
4. Về già (từ 51): giữ của, giữ sức, vui với con cháu.

━━━ 5. LÚC CHỤP ẢNH ━━━
• Ngày chụp: ${formattedCaptureDate}
• Tuổi lúc chụp: ${ageAtCapture} tuổi (${lunarAge} tuổi mụ), đang ở chặng ${stageTitle.toLowerCase()}.
• Theo Tử Vi: ${tuViThanTransition}
• Nhìn tướng lúc chụp: ${facePalmRealtimeReflection}
• Nên làm ngay: ${immediateActionAdvice}
• Chuẩn bị cho chặng sau: ${nextStagePreparation}

━━━ 6. BỐN VIỆC ĐỂ ĐỔI VẬN ━━━
1. Giữ mình: đi đứng đàng hoàng, giữ chữ tín, hay cười.
2. Giữ lòng: làm điều tốt không cần ai biết, thương cha mẹ.
3. Giữ trí: chọn bạn làm ăn tử tế, giấy tờ rõ ràng.
4. Giữ nhà: nhà cửa thoáng, sáng, gọn gàng.

Lời kết: "Tâm còn chưa thiện, phong thủy vô ích." Sống tốt là gốc, rồi mọi việc sẽ dần thuận.

(Đây là lời bàn soạn sẵn theo lá số, chỉ để tham khảo.)`;

  // 10. Tứ Trụ Cải Mệnh Pháp
  const fourPillarsRemedy = {
    tuThan: `Đi đứng đàng hoàng, hay cười, lúc giận thì bớt lớn tiếng.`,
    duongTam: `Thương cha mẹ, giúp người khó khăn khi mình giúp được.`,
    luyenTri: `Dùng cái mạnh của con số ${lifePathNum}, chịu khó đọc sách cho rộng tầm mắt.`,
    tuKhi: `Kê bàn làm việc về hướng ${luckyDirections[0]}, đầu giường về hướng ${luckyDirections[1]}; nhà cửa thoáng, sáng, gọn.`
  };

  return {
    personName,
    gender,
    birthDate: birthDateStr,
    solarDateStr,
    lunarDateStr,
    canChiYear,
    menhNguHanh,
    cuc,
    cungMenh,
    cungThan,
    cungPhi: cungPhiRes.cung,
    cungPhiHanh: cungPhiRes.hanh,
    batTrachGroup,
    tuViBundle,
    numerology: numerologyData,
    fengShui: {
      cung: cungPhiRes.cung,
      hanh: cungPhiRes.hanh,
      group: batTrachGroup,
      luckyDirections,
      unluckyDirections
    },
    physiognomy: {
      hasFace,
      hasPalm,
      hasBody,
      faceImage: dossier.faceImage,
      palmImage: dossier.palmImage,
      bodyImage: dossier.bodyImage,
      faceVerdict: dossier.faceVerdict,
      palmVerdict: dossier.palmVerdict,
      bodyVerdict: dossier.bodyVerdict
    },
    relatedRecords,
    crossDomainInsights: {
      tuViVsPhysiognomy,
      tuViVsNumerology,
      fengShuiHarmonization,
      karmaAndFreeWill
    },
    fourLifeStages,
    currentStageAnalysis,
    destinyScores,
    overallDestinyScore,
    overallVerdict,
    synthesisArticle,
    fourPillarsRemedy
  };
}

// ==========================================
// KIỂM TRA ĐỦ DỮ LIỆU TRƯỚC KHI MỞ ĐẠI TỔNG LUẬN
// ==========================================

export type MucDaiTongLuan = 'ngay_sinh' | 'gio_sinh' | 'tuong_mat' | 'chi_tay' | 'toan_than';
export type ManHinhBoSung = 'ho_so' | 'face' | 'palm' | 'body';

export interface MucKiemTraDaiTongLuan {
  muc: MucDaiTongLuan;
  nhan: string;
  moTa: string;
  daCo: boolean;
  manHinh: ManHinhBoSung;
}

export interface KetQuaKiemTraDaiTongLuan {
  duDieuKien: boolean;
  daHoanThanh: number;
  tongSoMuc: number;
  cacMuc: MucKiemTraDaiTongLuan[];
  thieu: MucKiemTraDaiTongLuan[];
}

/** Ngày dạng YYYY-MM-DD và là ngày có thật trên lịch (không nhận 2026-02-30) */
function laNgaySinhHopLe(value?: string): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return false;
  const [y, m, d] = value.trim().split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return y >= 1900 && date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

const coChu = (value?: string): boolean => typeof value === 'string' && value.trim().length > 0;

/**
 * Đại Tổng Luận cần đủ 5 mục: ngày sinh, giờ sinh, ảnh tướng mặt, ảnh chỉ tay, ảnh toàn thân.
 * Trả về danh sách từng mục (đã có hay còn thiếu) kèm màn hình cần mở để bổ sung.
 */
export function kiemTraDuLieuDaiTongLuan(dossier: UserDossier | null | undefined): KetQuaKiemTraDaiTongLuan {
  const cacMuc: MucKiemTraDaiTongLuan[] = [
    {
      muc: 'ngay_sinh',
      nhan: 'Ngày sinh',
      moTa: 'Ngày tháng năm sinh dương lịch, để lập lá số và tính số mệnh.',
      daCo: laNgaySinhHopLe(dossier?.birthDate),
      manHinh: 'ho_so',
    },
    {
      muc: 'gio_sinh',
      nhan: 'Giờ sinh',
      moTa: 'Giờ sinh theo 12 con giáp, để an đúng cung Mệnh trên lá số.',
      daCo: coChu(dossier?.birthHour),
      manHinh: 'ho_so',
    },
    {
      muc: 'tuong_mat',
      nhan: 'Ảnh tướng mặt',
      moTa: 'Một tấm ảnh chụp thẳng khuôn mặt, đủ sáng.',
      daCo: coChu(dossier?.faceImage),
      manHinh: 'face',
    },
    {
      muc: 'chi_tay',
      nhan: 'Ảnh chỉ tay',
      moTa: 'Một tấm ảnh lòng bàn tay mở rộng, thấy rõ các đường chỉ.',
      daCo: coChu(dossier?.palmImage),
      manHinh: 'palm',
    },
    {
      muc: 'toan_than',
      nhan: 'Ảnh toàn thân',
      moTa: 'Một tấm ảnh đứng thẳng từ đầu đến chân.',
      daCo: coChu(dossier?.bodyImage),
      manHinh: 'body',
    },
  ];

  const thieu = cacMuc.filter((m) => !m.daCo);
  return {
    duDieuKien: thieu.length === 0,
    daHoanThanh: cacMuc.length - thieu.length,
    tongSoMuc: cacMuc.length,
    cacMuc,
    thieu,
  };
}

// ==========================================
// LƯU BÀI ĐẠI TỔNG LUẬN ĐÃ VIẾT (KHÔNG LUẬN LẠI KHI HỒ SƠ KHÔNG ĐỔI)
// ==========================================

const KHO_DAI_TONG_LUAN_KEY = 'thien_co_cac_dai_tong_luan_v1';
const SO_BAI_GIU_TOI_DA = 12;

export interface BaiDaiTongLuanDaLuu {
  dauVanTay: string;
  baiLuan: string;
  luuLuc: string;
}

/** Mã băm ngắn (FNV-1a) cho ảnh base64: lấy độ dài + mẫu ký tự rải đều, đủ nhận ra ảnh đã đổi mà không tốn máy */
export function bamNgan(value?: string): string {
  if (!value) return '0';
  const buoc = Math.max(1, Math.floor(value.length / 4000));
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i += buoc) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= value.length;
  h = Math.imul(h, 0x01000193);
  return (h >>> 0).toString(36);
}

/** Dấu vân tay dữ liệu: đổi ngày/giờ sinh hay chụp ảnh mới là dấu đổi, bài cũ không dùng nữa */
export function taoDauVanTayDaiTongLuan(dossier: UserDossier): string {
  return [
    (dossier.birthDate || '').trim(),
    (dossier.birthHour || '').trim(),
    `${dossier.faceCapturedAt || ''}:${bamNgan(dossier.faceImage)}`,
    `${dossier.palmCapturedAt || ''}:${bamNgan(dossier.palmImage)}`,
    `${dossier.bodyCapturedAt || ''}:${bamNgan(dossier.bodyImage)}`,
  ].join('|');
}

const khoaHoSo = (dossier: UserDossier) => dossier.id || `ten:${(dossier.fullName || '').trim().toLowerCase()}`;

function docKhoDaiTongLuan(): Record<string, BaiDaiTongLuanDaLuu> {
  try {
    const raw = localStorage.getItem(KHO_DAI_TONG_LUAN_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/** Lấy bài Đại Tổng Luận đã lưu, chỉ khi hồ sơ chưa đổi gì so với lúc viết */
export function docBaiDaiTongLuanDaLuu(dossier: UserDossier): BaiDaiTongLuanDaLuu | null {
  const bai = docKhoDaiTongLuan()[khoaHoSo(dossier)];
  if (!bai || typeof bai.baiLuan !== 'string' || !bai.baiLuan.trim()) return null;
  return bai.dauVanTay === taoDauVanTayDaiTongLuan(dossier) ? bai : null;
}

/** Lưu bài vừa viết (giữ tối đa 12 hồ sơ gần nhất cho nhẹ máy) */
export function luuBaiDaiTongLuan(dossier: UserDossier, baiLuan: string, now: Date = new Date()): void {
  if (!baiLuan || !baiLuan.trim()) return;
  try {
    const kho = docKhoDaiTongLuan();
    kho[khoaHoSo(dossier)] = { dauVanTay: taoDauVanTayDaiTongLuan(dossier), baiLuan, luuLuc: now.toISOString() };
    const gon = Object.entries(kho)
      .sort((a, b) => (b[1].luuLuc || '').localeCompare(a[1].luuLuc || ''))
      .slice(0, SO_BAI_GIU_TOI_DA);
    localStorage.setItem(KHO_DAI_TONG_LUAN_KEY, JSON.stringify(Object.fromEntries(gon)));
  } catch {}
}
