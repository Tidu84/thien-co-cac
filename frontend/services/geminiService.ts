import { LoveMatchSummary, NumerologyReport, TuViPalace, TuViProfile } from '../types';
import { interpretTuViChartAuthentic } from './tuviInterpretationEngine';
import { goiMayChuJson } from './mayChuService';

// Lời dặn cho thầy luận nằm ở máy chủ (backend/thayLuan.js). Trang chỉ gửi loại môn + dữ liệu người xem.

/** Câu báo thẳng khi thầy chưa luận được, đặt trên lời soạn sẵn để người xem không nhầm là lời luận riêng. */
export const LOI_BAO_CHUA_LUAN = 'Thầy chưa luận riêng cho bạn được lúc này (mạng chập chờn hoặc thầy đang bận). Dưới đây chỉ là lời soạn sẵn theo sách, bạn thử lại sau ít phút để có lời luận riêng nhé.';
const kemLoiBao = (text: string) => `⚠️ ${LOI_BAO_CHUA_LUAN}\n\n${text}`;

async function goiThayLuan(kind: string, data: unknown): Promise<string> {
  // Không để nút "đang luận" quay mãi: quá 90 giây thì dừng và dùng lời có sẵn.
  const res = await goiMayChuJson<{ text?: string }>('/api/thay-luan', { kind, data }, { timeoutMs: 90000 });
  if (!res.ok) throw new Error(`thay-luan ${res.status}`);
  const text = typeof res.data?.text === 'string' ? res.data.text.trim() : '';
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
    // Chưa nối được máy chủ: thầy vẫn đáp đúng câu hỏi bằng lời soạn sẵn tại chỗ.
    return traLoiThayTaiCho(userMessage, persona, userGender);
  }
}

type ThayTab = 'iching' | 'tuvi' | 'love_match' | 'numerology' | 'facepalm' | 'western';
type ThayMood = 'mysterious' | 'happy' | 'thoughtful' | 'divine' | 'concerned';

/** Bỏ dấu tiếng Việt để dò từ khóa (gõ có dấu hay không dấu đều hiểu). */
const boDau = (s: string) => s
  .toLocaleLowerCase('vi-VN')
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/đ/g, 'd')
  .replace(/\s+/g, ' ')
  .trim();

const coTu = (cau: string, ...tu: string[]) => tu.some((t) => new RegExp(`(^|[^a-z])${t}([^a-z]|$)`).test(cau));

/**
 * Thầy trả lời tại chỗ theo ý câu hỏi, dùng khi máy chủ chưa kết nối được
 * (mất mạng, máy chủ chưa cập nhật...). Không báo lỗi cứng, đáp ấm áp và chỉ đúng mục nên xem.
 */
export function traLoiThayTaiCho(
  userMessage: string,
  persona: 'male' | 'female' = 'male',
  userGender?: 'nam' | 'nu'
): { reply: string; mood: ThayMood; suggestedTab?: ThayTab } {
  const nu = persona === 'female';
  const ta = nu ? 'thiếp' : 'bần đạo';
  const Ta = nu ? 'Thiếp' : 'Bần đạo';
  const ten = nu ? 'Nguyệt Cơ Tiên Nương' : 'Thiên Cơ Chân Nhân';
  const ban = nu
    ? (userGender === 'nam' ? 'tiên sinh' : userGender === 'nu' ? 'nữ thí chủ' : 'bạn hữu')
    : (userGender === 'nam' ? 'thiện nam' : userGender === 'nu' ? 'nữ thí chủ' : 'bạn hữu');
  const Ban = ban.charAt(0).toUpperCase() + ban.slice(1);
  const q = boDau(userMessage || '');

  // 1. Hỏi về chính thầy
  if (
    (coTu(q, 'ong', 'thay', 'ba', 'co', 'ban', 'tien nuong', 'chan nhan') &&
      coTu(q, 'la ai', 'ten gi', 'ten la gi', 'tinh cach', 'bao nhieu tuoi', 'den tu dau', 'la nguoi', 'gioi thieu')) ||
    coTu(q, 'ban la ai', 'co la ai', 'thay la ai', 'ong la ai', 'ba la ai')
  ) {
    return {
      reply: nu
        ? `Ta là ${ten}, người giữ đèn trăng ở Thiên Cơ Các. Tính thiếp hiền, thích nghe chuyện lòng hơn là phán chuyện số. Thiếp xem theo sách xưa, nhưng luôn tin "Đức năng thắng số": số chỉ là cái nền, còn sống tử tế mới là thứ đổi vận. ${Ban} có điều gì trăn trở, cứ kể thiếp nghe.`
        : `Bần đạo là ${ten}, ông thầy già giữ Thiên Cơ Các. Tính bần đạo thẳng mà hiền, nói thật nhưng không dọa ai. Bần đạo xem theo sách xưa, song vẫn tin "Đức năng thắng số": số cho mình cái nền, còn sống tử tế mới là thứ đổi vận. ${Ban} có điều gì trăn trở, cứ hỏi.`,
      mood: 'happy',
    };
  }

  // 2. Cảm ơn
  if (coTu(q, 'cam on', 'cam ta', 'thank', 'thanks', 'tks')) {
    return {
      reply: `Không có gì đâu ${ban}. ${Ta} chỉ mong ${ban} bình an, sống vui và giữ lòng thiện. Khi nào cần, cứ ghé lại nhé.`,
      mood: 'happy',
    };
  }

  // 3. Tình duyên
  if (coTu(q, 'tinh duyen', 'tinh yeu', 'nguoi yeu', 'yeu', 'vo chong', 'lay vo', 'lay chong', 'vo toi', 'chong toi', 'vo em', 'chong em', 'ban gai', 'ban trai', 'cuoi xin', 'dam cuoi', 'ket hon', 'hop tuoi', 'hop nhau', 'chia tay', 'crush', 'nhan duyen', 'duyen')) {
    return {
      reply: `Chuyện duyên phận là chuyện của hai tấm lòng, ${ban} ạ. Hợp tuổi giúp dễ thuận, nhưng giữ được nhau là nhờ thương và nhường. ${Ta} mời ${ban} vào mục Hợp Duyên, khai năm sinh hai người để xem hai mệnh nâng đỡ nhau ra sao.`,
      mood: 'happy',
      suggestedTab: 'love_match',
    };
  }

  // 4. Chỉ tay / tướng mặt
  if (coTu(q, 'chi tay', 'ban tay', 'tuong mat', 'tuong mao', 'khuon mat', 'not ruoi', 'xem tuong', 'tuong so', 'dang nguoi')) {
    return {
      reply: `Tướng do tâm sinh, ${ban} ạ. Nét mặt, đường tay chỉ kể một phần, sống hiền thì tướng cũng hiền theo. ${Ban} mở mục Tướng Mặt & Chỉ Tay, chụp một tấm ảnh rõ là ${ta} xem giúp.`,
      mood: 'mysterious',
      suggestedTab: 'facepalm',
    };
  }

  // 5. Thần số
  if (coTu(q, 'than so', 'con so', 'so chu dao', 'so may man', 'so dep', 'pythagoras')) {
    return {
      reply: `Mỗi người mang một con số chủ đạo từ ngày sinh, như một nốt nhạc riêng. ${Ban} vào mục Thần Số Học, ${ta} sẽ chỉ con số ấy nói gì về điểm mạnh và điều nên rèn.`,
      mood: 'thoughtful',
      suggestedTab: 'numerology',
    };
  }

  // 6. Tarot / quả cầu
  if (coTu(q, 'tarot', 'la bai', 'rut bai', 'qua cau', 'pha le')) {
    return {
      reply: `Lá bài chỉ là tấm gương soi lòng mình, ${ban} ạ. ${Ban} vào mục Tarot, nghĩ thầm điều muốn hỏi rồi rút bài, ${ta} giảng cho nghe.`,
      mood: 'mysterious',
      suggestedTab: 'western',
    };
  }

  // 7. Tiền bạc, công danh, làm ăn
  if (coTu(q, 'tien bac', 'kiem tien', 'tien tai', 'nhieu tien', 'het tien', 'tai chinh', 'tai loc', 'giau', 'cong danh', 'cong viec', 'viec lam', 'lam an', 'kinh doanh', 'su nghiep', 'thang chuc', 'doi viec', 'nghe nghiep','buon ban', 'dau tu', 'no nan')) {
    return {
      reply: `Tiền bạc công danh như nước, có lúc lên lúc xuống, ${ban} ạ. Giữ chữ tín, chăm chỉ và biết chia sẻ thì lộc tự tìm về. Muốn biết vận mình mạnh ở năm nào, cung nào, ${ban} lập lá số Tử Vi để ${ta} xem kỹ.`,
      mood: 'thoughtful',
      suggestedTab: 'tuvi',
    };
  }

  // 8. Lá số Tử Vi
  if (coTu(q, 'tu vi', 'la so', 'cung menh', 'ban menh', 'menh gi', 'sao chieu', 'chieu menh', 'van menh', 'so phan')) {
    return {
      reply: `Lá số Tử Vi là tấm bản đồ đời người theo ngày giờ sinh. Bản đồ chỉ đường, còn bước đi là ở mình. ${Ban} vào mục Tử Vi, khai ngày giờ sinh để ${ta} lập lá số nhé.`,
      mood: 'mysterious',
      suggestedTab: 'tuvi',
    };
  }

  // 9. Vận hạn, buồn chán, xui xẻo
  if (coTu(q, 'xui', 'den doi', 'buon', 'chan qua', 'chan nan', 'met', 'kho khan', 'kho qua', 'lo lang', 'lo qua', 'stress', 'that vong', 'co don', 'tuyet vong')) {
    return {
      reply: `${Ta} nghe mà thương ${ban}. Ai cũng có quãng tối, nhưng trời không mưa mãi. Hôm nay ${ban} cứ nghỉ ngơi, làm một việc tốt nhỏ cho mình hay cho ai đó, lòng sẽ nhẹ hơn. Nếu muốn, gieo một quẻ Kim Quy để xem nên giữ mình thế nào.`,
      mood: 'concerned',
      suggestedTab: 'iching',
    };
  }
  if (coTu(q, 'van han', 'han', 'nam nay', 'nam sau', 'thang nay', 'hom nay', 'ngay mai', 'tuan nay', 'sap toi', 'tuong lai', 'cat hung', 'gieo que', 'que', 'kinh dich', 'kim quy')) {
    return {
      reply: `Vận như mùa, có lúc gió thuận có lúc gió ngược. Biết trước để giữ mình chứ không phải để lo. ${Ban} nghĩ thầm điều muốn hỏi rồi gieo một quẻ Kim Quy, ${ta} giảng cho nghe.`,
      mood: 'mysterious',
      suggestedTab: 'iching',
    };
  }

  // 10. Đồng ý xem
  if (coTu(q, 'co', 'xem giup', 'xem di', 'xem ngay', 'dong y', 'ok', 'duoc', 'muon xem')) {
    return {
      reply: `Lòng thành ắt ứng. ${Ban} nghĩ thầm điều đang trăn trở, rồi gieo một quẻ Kim Quy, ${ta} sẽ cùng ${ban} xem.`,
      mood: 'divine',
      suggestedTab: 'iching',
    };
  }

  // 11. Chào hỏi
  if (coTu(q, 'chao', 'xin chao', 'hello', 'hi', 'alo', 'kinh chao')) {
    return {
      reply: `Chào ${ban}! ${Ta} là ${ten}. Hôm nay ${ban} muốn hỏi chuyện gì: tình duyên, công việc hay vận hạn sắp tới?`,
      mood: 'happy',
    };
  }

  // 12. Câu khác
  return {
    reply: `${Ta} đã nghe điều ${ban} hỏi. Chuyện gì cũng có lối ra, cứ giữ lòng bình thản và làm điều thiện thì vận sẽ thuận dần. Nếu muốn ${ta} xem kỹ, ${ban} gieo một quẻ Kim Quy hoặc nói rõ hơn là hỏi về tình duyên, công việc hay sức khỏe nhé.`,
    mood: 'thoughtful',
    suggestedTab: 'iching',
  };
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

