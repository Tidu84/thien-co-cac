import { LoveMatchSummary, NumerologyReport, TuViPalace, TuViProfile } from '../types';
import { interpretTuViChartAuthentic } from './tuviInterpretationEngine';

// Lời dặn cho thầy luận nằm ở máy chủ (backend/thayLuan.js). Trang chỉ gửi loại môn + dữ liệu người xem.
// Trùng giá trị với vertex-ai-proxy-interceptor.js để máy chủ nhận biết yêu cầu từ app.
const APP_PROXY_HEADER = '92Duj0VCLcRcFpuPQ1ywxI33dJsDwGU9';

/** Câu báo thẳng khi thầy chưa luận được, đặt trên lời soạn sẵn để người xem không nhầm là lời luận riêng. */
export const LOI_BAO_CHUA_LUAN = 'Thầy chưa luận riêng cho bạn được lúc này (mạng chập chờn hoặc thầy đang bận). Dưới đây chỉ là lời soạn sẵn theo sách, bạn thử lại sau ít phút để có lời luận riêng nhé.';
const kemLoiBao = (text: string) => `⚠️ ${LOI_BAO_CHUA_LUAN}\n\n${text}`;

async function goiThayLuan(kind: string, data: unknown): Promise<string> {
  // Không để nút "đang luận" quay mãi: quá 2 phút thì dừng và dùng lời có sẵn.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 120000);
  let res: Response;
  try {
    res = await fetch('/api/thay-luan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App-Proxy': APP_PROXY_HEADER },
      body: JSON.stringify({ kind, data }),
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new Error(`thay-luan ${res.status}`);
  const out = await res.json();
  const text = typeof out?.text === 'string' ? out.text.trim() : '';
  if (!text) throw new Error('thay-luan empty');
  return text;
}



/**
 * Trò chuyện trực tiếp cùng Thầy Bói Giang Hồ (Xem tướng đoán mệnh)
 */
export async function chatWithLinhNhi(
  chatHistory: { role: 'user' | 'model'; text: string }[],
  userMessage: string,
  persona: 'male' | 'female' = 'male',
  userGender?: 'nam' | 'nu'
): Promise<{ reply: string; mood: 'mysterious' | 'happy' | 'thoughtful' | 'divine' | 'concerned'; suggestedTab?: 'iching' | 'tuvi' | 'love_match' | 'numerology' | 'facepalm' | 'western' }> {
  try {
    const response = { text: await goiThayLuan('chat', { persona, userGender, history: chatHistory.slice(-8), userMessage }) };

    const rawText = response.text || "Vận mệnh biến hóa, lòng thành ắt ứng quẻ cát tường!";
    
    let mood: 'mysterious' | 'happy' | 'thoughtful' | 'divine' | 'concerned' = 'happy';
    let suggestedTab: 'iching' | 'tuvi' | 'love_match' | 'numerology' | 'facepalm' | 'western' | undefined = undefined;
    let cleanReply = rawText;

    const moodMatch = rawText.match(/\[MOOD:\s*(\w+)\s*\|\s*TAB:\s*(\w+)\]/i);
    if (moodMatch) {
      const parsedMood = moodMatch[1].toLowerCase();
      if (['happy', 'mysterious', 'thoughtful', 'divine', 'concerned'].includes(parsedMood)) {
        mood = parsedMood as any;
      }
      const parsedTab = moodMatch[2].toLowerCase();
      if (['iching', 'tuvi', 'love_match', 'numerology', 'facepalm', 'western'].includes(parsedTab)) {
        suggestedTab = parsedTab as any;
      }
      cleanReply = rawText.replace(/\[MOOD:.*?\]/i, '').trim();
    }

    return {
      reply: cleanReply,
      mood,
      suggestedTab
    };
  } catch (error) {
    console.error("Chat error:", error);
    return {
      reply: persona === 'female'
        ? "Thiếp chưa nghe rõ, mạng đang chập chờn. Bạn hữu hỏi lại sau ít phút nhé. Trong lúc chờ, bạn vẫn có thể gieo một quẻ hay xem Tử Vi ở trang chính."
        : "Bần đạo chưa nghe rõ, mạng đang chập chờn. Bạn hữu hỏi lại sau ít phút nhé. Trong lúc chờ, bạn vẫn có thể gieo một quẻ hay xem Tử Vi ở trang chính.",
      mood: 'thoughtful',
      suggestedTab: 'iching'
    };
  }
}

/**
 * AI giải quẻ Kinh Dịch chi tiết dựa trên câu hỏi của người dùng
 */
export async function explainIChingWithGemini(
  question: string,
  hexagramName: string,
  lines: number[],
  meaning: string
): Promise<string> {
  try {
    const response = { text: await goiThayLuan('iching', { question, hexagramName, lines, meaning }) };

    return response.text || kemLoiBao("Quẻ này cho thấy thời vận đang xoay vần, nên thủ chính giữ tâm an định.");
  } catch (error) {
    console.error("Gemini I Ching error:", error);
    return kemLoiBao(`Quẻ ${hexagramName} mang điềm ${meaning}. Trong giai đoạn này, lấy tĩnh chế động, tích đức hành thiện là thượng sách để đón lành tránh dữ.`);
  }
}

/**
 * Luận giải Tử Vi Lý Số / Bát Tự chia thành 6 phần nhỏ ngắn gọn, súc tích với phong thái Thầy Bói Giang Hồ phán và nhận xét
 */
export async function analyzeTuViWithGemini(
  name: string,
  gender: string,
  solarDate: string,
  lunarDate: string,
  birthHour: string,
  cungMenh: string,
  cungThan: string,
  menhNguHanh: string,
  cuc: string,
  canChiDay: string,
  canChiMonth: string,
  canChiYear: string,
  palaceSummary = '',
  palacesData?: TuViPalace[]
): Promise<string> {
  const profile: TuViProfile = {
    fullName: name || 'Đương số',
    gender: (gender === 'nu' ? 'nu' : 'nam'),
    solarDate: solarDate || '1990-01-01',
    lunarDate: lunarDate || '',
    birthHour: birthHour || 'Thìn (07h00 - 08h59)',
    calendarType: 'solar',
    canChiYear: canChiYear || 'Canh Ngọ',
    canChiMonth: canChiMonth || '',
    canChiDay: canChiDay || '',
    menhNguHanh: menhNguHanh || 'Lộ Bàng Thổ',
    cuc: cuc || 'Thổ Ngũ Cục',
    cungMenh: cungMenh || 'Thìn',
    cungThan: cungThan || 'Tuất'
  };

  const getAuthenticFallback = () => {
    const interp = interpretTuViChartAuthentic(profile, palacesData);
    return `[THAY_PHAN]
${interp.thayPhan}
[/THAY_PHAN]
[BAN_MENH]
${interp.banMenh}
[/BAN_MENH]
[CONG_DANH]
${interp.congDanh}
[/CONG_DANH]
[TINH_DUYEN]
${interp.tinhDuyen}
[/TINH_DUYEN]
[VAN_HAN]
${interp.vanHan}
[/VAN_HAN]
[DAI_VAN_TIEN]
${interp.daiVanTien}
[/DAI_VAN_TIEN]
[DAI_VAN_DUONG_THOI]
${interp.daiVanDuongThoi}
[/DAI_VAN_DUONG_THOI]
[DAI_VAN_BUOC_NGOAT]
${interp.daiVanBuocNgoat}
[/DAI_VAN_BUOC_NGOAT]
[TIEU_VAN]
${interp.tieuVan}
[/TIEU_VAN]
[HOA_GIAI]
${interp.hoaGiai}
[/HOA_GIAI]
[NHAN_XET]
${interp.nhanXet}
[/NHAN_XET]`;
  };

  try {
    const response = { text: await goiThayLuan('tuvi', { name, gender, solarDate, lunarDate, birthHour, cungMenh, cungThan, menhNguHanh, cuc, canChiDay, canChiMonth, canChiYear, palaceSummary }) };

    return response.text || getAuthenticFallback().replace('[THAY_PHAN]\n', `[THAY_PHAN]\n⚠️ ${LOI_BAO_CHUA_LUAN}\n\n`);
  } catch (error) {
    console.error("Gemini TuVi error, switching to authentic ancient TuVi engine:", error);
    return getAuthenticFallback().replace('[THAY_PHAN]\n', `[THAY_PHAN]\n⚠️ ${LOI_BAO_CHUA_LUAN}\n\n`);
  }
}

/**
 * Hỏi Thầy Bói Giang Hồ chuyên sâu về lá số Tử Vi (vận hạn 10 năm, việc cụ thể, hóa giải sao...)
 */
export async function askTuViDeepDiveQuestion(
  profileSummary: {
    fullName: string;
    gender: string;
    canChiYear: string;
    menhNguHanh: string;
    cuc: string;
    cungMenh: string;
    cungThan: string;
  },
  question: string
): Promise<string> {
  try {
    const response = { text: await goiThayLuan('tuviAsk', { profileSummary, question }) };

    return response.text || kemLoiBao(generateOfflineTuViAnswer(profileSummary, question));
  } catch (error) {
    console.error("Gemini TuVi Deep Dive error:", error);
    return kemLoiBao(generateOfflineTuViAnswer(profileSummary, question));
  }
}

function generateOfflineTuViAnswer(
  profileSummary: {
    fullName: string;
    gender: string;
    canChiYear: string;
    menhNguHanh: string;
    cuc: string;
    cungMenh: string;
    cungThan: string;
  },
  question: string
): string {
  const qLower = question.toLowerCase();

  if (qLower.includes('việc') || qLower.includes('công việc') || qLower.includes('đổi việc') || qLower.includes('thăng tiến') || qLower.includes('sự nghiệp')) {
    return `Chiếu theo cung Quan Lộc và bản mệnh ${profileSummary.menhNguHanh} (${profileSummary.canChiYear}), năm nay đương số có thời vận chuyển động. Nếu đổi việc hay khởi sự mới, nên chọn tháng 8 hoặc tháng 10 âm lịch khi quý nhân tương trợ. Tránh nóng vội hấp tấp giữa năm kẻo dính khẩu thiệt thị phi. Vững tâm giữ chữ tín, ắt có công danh rực rỡ!`;
  }

  if (qLower.includes('tiền') || qLower.includes('tài chính') || qLower.includes('đầu tư') || qLower.includes('kinh doanh') || qLower.includes('làm ăn') || qLower.includes('giàu')) {
    return `Cung Tài Bạch của đương số đắc cách tích lũy, tiền vào như nước nhưng cũng dễ hao tán do chi tiêu rộng rãi. Đầu tư năm nay cần chọn tài sản thực chất, tránh lướt sóng mạo hiểm. Người mang mệnh ${profileSummary.menhNguHanh} nên hợp tác cùng người mệnh Thổ hoặc Kim để giữ vững kho tiền tài, hậu vận điền sản dư dả!`;
  }

  if (qLower.includes('tình') || qLower.includes('duyên') || qLower.includes('hôn nhân') || qLower.includes('người yêu') || qLower.includes('vợ') || qLower.includes('chồng')) {
    return `Cung Phu Thê và Thân cư ${profileSummary.cungThan} cho thấy duyên phận của bạn tiền định sâu đậm nhưng cần vượt qua giai đoạn tôi luyện cái tôi. Người bạn đời là người có tài, cá tính rõ ràng. Lời khuyên của thầy: "Lạt mềm buộc chặt", bớt một câu tranh cãi là thêm mười phần phúc khí, gia đạo ắt êm ấm hạnh phúc!`;
  }

  if (qLower.includes('sức khỏe') || qLower.includes('bệnh') || qLower.includes('tai ương') || qLower.includes('hạn')) {
    return `Cung Tật Ách của tuổi ${profileSummary.canChiYear} chủ yếu lưu ý hệ tiêu hóa và áp lực tinh thần do suy nghĩ quá nhiều. Hạn chế thức khuya và chú ý đi lại sông nước vào tháng 5 âm lịch. Tâm bình thì khí hòa, năng phóng sinh hoặc làm việc thiện sẽ giải trừ mọi hung tinh quấy phá!`;
  }

  return `Thầy bói bấm đốt ngón tay soi lá số của bạn (${profileSummary.canChiYear} - ${profileSummary.menhNguHanh}): Thời vận đang trong chu kỳ tích lũy để bùng nổ. Về việc "${question}", thiên cơ mách bảo hãy hành sự cẩn trọng nhưng quyết đoán, tin vào trực giác và đạo đức bản thân. Đức năng thắng số, thời cơ chín muồi ắt vạn sự hanh thông!`;
}

/**
 * AI Luận Giải Chi Tiết Thần Số Học Pythagoras (Numerology)
 */
export async function analyzeNumerologyWithGemini(report: NumerologyReport): Promise<string> {
  try {
    const response = { text: await goiThayLuan('numerology', { report }) };

    return response.text || kemLoiBao("Bộ chỉ số của bạn sở hữu trường năng lượng mạnh mẽ và độc đáo. Hãy tự tin bước đi trên hành trình sứ mệnh của riêng mình.");
  } catch (error) {
    console.error("Gemini Numerology error:", error);
    return kemLoiBao(`Con số chủ đạo ${report.isMaster22 ? '22/4' : report.lifePathNumber} mang năng lượng độc đáo của ${report.coreKeywords.join(', ')}. Năm nay bạn bước vào Năm Cá Nhân số ${report.personalYear}, là thời điểm thuận lợi để bạn tập trung phát triển kỹ năng, mở rộng tầm nhìn và đón nhận những cơ hội thăng tiến vượt bậc.`);
  }
}

/**
 * AI Luận Giải Chi Tiết Tương Hợp Tình Duyên Hôn Nhân & Hóa Giải Xung Khắc
 */
export async function analyzeLoveMatchWithGemini(summary: LoveMatchSummary): Promise<string> {
  try {
    const response = { text: await goiThayLuan('love', { summary }) };

    return response.text || kemLoiBao("Đôi lứa hữu duyên tương ngộ, thuận vợ thuận chồng tát biển Đông cũng cạn.");
  } catch (error) {
    console.error("Gemini Love Match error:", error);
    return kemLoiBao(`Đôi lứa ${summary.person1.name} (${summary.person1.canChiYear}) và ${summary.person2.name} (${summary.person2.canChiYear}) có chỗ hợp, có chỗ khắc. Bản mệnh ${summary.factors.nguHanh.title}, Cung Phi ${summary.factors.cungPhi.title}. Hai người chỉ cần thấu hiểu, nhường nhịn và đồng lòng thì gia đạo ắt hưng long đại cát.`);
  }
}

/**
 * Luận giải bài Tarot 3 lá (Quá Khứ - Hiện Tại - Tương Lai)
 */
export async function explainTarotWithGemini(
  question: string,
  cards: { name: string; position: string; meaning: string }[]
): Promise<string> {
  try {
    const response = { text: await goiThayLuan('tarot', { question, cards }) };

    return response.text || kemLoiBao("Những lá bài khuyên bạn hãy dũng cảm lắng nghe trực giác để mở ra cánh cửa mới.");
  } catch (error) {
    console.error("Gemini Tarot error:", error);
    return kemLoiBao("Trải bài cho thấy một giai đoạn chuyển giao mạnh mẽ. Hãy buông bỏ những điều cũ kỹ để đón nhận những cơ hội tươi sáng đang chờ đợi phía trước.");
  }
}

/**
 * Quả cầu thủy tinh thần dụ (Crystal Ball Scrying)
 */
export async function scryCrystalBallWithGemini(userQuestion: string): Promise<string> {
  try {
    const response = { text: await goiThayLuan('crystal', { userQuestion }) };

    return response.text || kemLoiBao("Trong làn sương pha lê, ta nhìn thấy một ngọn lửa hy vọng đang bùng cháy rực rỡ sau đám mây u tối.");
  } catch (error) {
    console.error("Gemini Crystal ball error:", error);
    return kemLoiBao("Làn sương trong quả cầu từ từ hé lộ: Ngôi sao bản mệnh của bạn đang chuyển động vào cung cát lợi. Mọi sự chờ đợi và kiên trì thời gian qua sắp đơm hoa kết trái.");
  }
}


/**
 * Đại Tổng Luận Vận Mệnh Toàn Thư (Master Destiny Synthesis with Gemini 2.5 Flash)
 */
export async function generateMasterDestinySynthesisWithGemini(
  synthesisData: {
    personName: string;
    gender: 'nam' | 'nu';
    solarDateStr: string;
    lunarDateStr: string;
    canChiYear: string;
    menhNguHanh: string;
    cuc: string;
    cungMenh: string;
    cungThan: string;
    cungPhi: string;
    batTrachGroup: string;
    lifePathNumber?: number;
    hasFace: boolean;
    hasPalm: boolean;
    faceVerdict?: string;
    palmVerdict?: string;
    bodyVerdict?: string;
    currentAge?: number;
    lunarAge?: number;
    captureDateStr?: string;
    currentStageTitle?: string;
    stageProgressPercent?: number;
    tuViThanTransition?: string;
    facePalmRealtimeReflection?: string;
    immediateActionAdvice?: string;
    overallScore: number;
    offlineFallback: string;
  }
): Promise<string> {
  try {
    const response = { text: await goiThayLuan('synthesis', { synthesisData }) };

    return response.text || kemLoiBao(synthesisData.offlineFallback);
  } catch (err) {
    console.error("Gemini Master Synthesis error:", err);
    return kemLoiBao(synthesisData.offlineFallback);
  }
}

