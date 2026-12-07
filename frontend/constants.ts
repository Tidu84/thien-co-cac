import { TarotCard, DirectionQuality } from './types';

/**
 * 64 quẻ Kinh Dịch theo thứ tự Văn Vương.
 * meaning: ý nghĩa tên quẻ; judgement: diễn nghĩa ngắn Thoán từ (lời quẻ của Văn Vương), không phải trích nguyên văn.
 * Nguồn đối chiếu: Kinh Dịch (Chu Dịch bản nghĩa), Ngô Tất Tố dịch; Kinh Dịch – Đạo của người quân tử, Nguyễn Hiến Lê.
 */
export const HEXAGRAMS_MAP: Record<number, { name: string; meaning: string; judgement: string }> = {
  1: { name: "Bát Thuần Càn (Càn Vi Thiên)", meaning: "Cương kiện, sáng tạo, tự cường không nghỉ", judgement: "Nguyên, hanh, lợi, trinh: khởi đầu lớn, hanh thông, lợi ở sự giữ chính bền vững." },
  2: { name: "Bát Thuần Khôn (Khôn Vi Địa)", meaning: "Nhu thuận, bao dung, chở che vạn vật", judgement: "Rất hanh thông, lợi giữ chính bền như ngựa cái. Đi trước thì lạc, theo sau thì được chủ; được bạn ở Tây Nam, mất bạn ở Đông Bắc; yên giữ chính thì tốt." },
  3: { name: "Thủy Lôi Truân", meaning: "Gian nan buổi đầu, vạn vật mới sinh", judgement: "Rất hanh thông, lợi giữ chính; chưa nên vội tiến đi đâu, nên dựng người giúp đỡ (lập hầu)." },
  4: { name: "Sơn Thủy Mông", meaning: "Non dại, mờ tối, cần được dạy dỗ", judgement: "Hanh thông. Không phải thầy tìm trò mà trò tìm thầy; hỏi lần đầu thì bảo, hỏi lại hai ba lần là nhờn, nhờn thì không bảo. Lợi giữ chính." },
  5: { name: "Thủy Thiên Nhu", meaning: "Chờ đợi đúng thời", judgement: "Có lòng thành tín thì sáng sủa hanh thông, giữ chính thì tốt, lợi qua sông lớn." },
  6: { name: "Thiên Thủy Tụng", meaning: "Tranh tụng, bất đồng", judgement: "Có thành tín mà bị ngăn trở; biết thận trọng dừng ở giữa chừng thì tốt, theo đuổi đến cùng thì xấu. Lợi gặp đại nhân, không lợi qua sông lớn." },
  7: { name: "Địa Thủy Sư", meaning: "Quân chúng, tổ chức đông người", judgement: "Giữ chính, có bậc lão thành đức độ cầm đầu thì tốt, không lỗi." },
  8: { name: "Thủy Địa Tỷ", meaning: "Thân gần, liên kết, giúp đỡ nhau", judgement: "Tốt. Xét kỹ xem mình có đức lớn, bền, chính thì không lỗi; kẻ chưa yên cũng tìm đến, kẻ đến chậm thì xấu." },
  9: { name: "Phong Thiên Tiểu Súc", meaning: "Chứa nhỏ, kiềm chế nhỏ", judgement: "Hanh thông. Mây dày mà chưa mưa, từ phía Tây kéo tới: việc còn đang tích tụ." },
  10: { name: "Thiên Trạch Lý", meaning: "Lễ, bước đi thận trọng", judgement: "Giẫm lên đuôi hổ mà hổ không cắn người, hanh thông: biết giữ lễ thì qua được chỗ nguy." },
  11: { name: "Địa Thiên Thái", meaning: "Thông suốt, thái bình, âm dương giao hòa", judgement: "Cái nhỏ đi, cái lớn lại; tốt, hanh thông." },
  12: { name: "Thiên Địa Bĩ", meaning: "Bế tắc, trên dưới không giao", judgement: "Bĩ không hợp đạo người; không lợi cho quân tử giữ chính; cái lớn đi, cái nhỏ lại." },
  13: { name: "Thiên Hỏa Đồng Nhân", meaning: "Hòa đồng cùng người", judgement: "Cùng người ở nơi đồng nội (công khai, rộng rãi) thì hanh thông; lợi qua sông lớn, lợi cho quân tử giữ chính." },
  14: { name: "Hỏa Thiên Đại Hữu", meaning: "Có lớn, sở hữu nhiều", judgement: "Rất hanh thông." },
  15: { name: "Địa Sơn Khiêm", meaning: "Khiêm tốn", judgement: "Hanh thông; người quân tử giữ khiêm thì có kết cục tốt." },
  16: { name: "Lôi Địa Dự", meaning: "Vui vẻ, an hòa, dự bị", judgement: "Lợi dựng người giúp (lập hầu) và ra quân." },
  17: { name: "Trạch Lôi Tùy", meaning: "Theo, tùy thời", judgement: "Rất hanh thông, lợi giữ chính, không lỗi." },
  18: { name: "Sơn Phong Cổ", meaning: "Đổ nát, sửa chữa việc hư", judgement: "Rất hanh thông, lợi qua sông lớn; trước ngày Giáp ba ngày, sau ngày Giáp ba ngày: phải xét kỹ trước và sau khi sửa đổi." },
  19: { name: "Địa Trạch Lâm", meaning: "Đến gần, lớn dần", judgement: "Rất hanh thông, lợi giữ chính; đến tháng tám thì có điều xấu (thịnh rồi sẽ suy)." },
  20: { name: "Phong Địa Quán", meaning: "Xem xét, làm gương cho người trông vào", judgement: "Như lúc rửa tay sắp dâng lễ mà chưa dâng: giữ lòng thành kính trang nghiêm thì người dưới tin theo." },
  21: { name: "Hỏa Lôi Phệ Hạp", meaning: "Cắn cho hợp, trừ vật ngăn trở", judgement: "Hanh thông, lợi dùng hình ngục (phân xử, trừ cái gian)." },
  22: { name: "Sơn Hỏa Bí", meaning: "Trang sức, văn vẻ bề ngoài", judgement: "Hanh thông; tiến hành việc nhỏ thì lợi." },
  23: { name: "Sơn Địa Bác", meaning: "Lột bỏ, suy mòn", judgement: "Không lợi có việc đi." },
  24: { name: "Địa Lôi Phục", meaning: "Trở lại, dương khí phục hồi", judgement: "Hanh thông; ra vào không bệnh, bạn đến không lỗi; trở lại theo đạo, bảy ngày thì về; lợi có việc đi." },
  25: { name: "Thiên Lôi Vô Vọng", meaning: "Không càn bậy, chân thành tự nhiên", judgement: "Rất hanh thông, lợi giữ chính; không chính thì có tai họa, không lợi có việc đi." },
  26: { name: "Sơn Thiên Đại Súc", meaning: "Chứa lớn, tích đức tích tài", judgement: "Lợi giữ chính; không ăn ở nhà (ra giúp đời) thì tốt, lợi qua sông lớn." },
  27: { name: "Sơn Lôi Di", meaning: "Nuôi dưỡng", judgement: "Giữ chính thì tốt; xem cách mình nuôi người và cách tự tìm cái nuôi mình." },
  28: { name: "Trạch Phong Đại Quá", meaning: "Quá lớn, quá mức", judgement: "Cột cái cong oằn; lợi có việc đi, hanh thông." },
  29: { name: "Bát Thuần Khảm (Khảm Vi Thủy)", meaning: "Hiểm trở chồng chất", judgement: "Có lòng thành tín, giữ lòng hanh thông, làm thì được trọng." },
  30: { name: "Bát Thuần Ly (Ly Vi Hỏa)", meaning: "Sáng sủa, nương tựa", judgement: "Lợi giữ chính, hanh thông; nuôi đức nhu thuận như bò cái thì tốt." },
  31: { name: "Trạch Sơn Hàm", meaning: "Cảm ứng", judgement: "Hanh thông, lợi giữ chính; lấy vợ thì tốt." },
  32: { name: "Lôi Phong Hằng", meaning: "Lâu bền", judgement: "Hanh thông, không lỗi, lợi giữ chính, lợi có việc đi." },
  33: { name: "Thiên Sơn Độn", meaning: "Lui ẩn, tránh đi", judgement: "Hanh thông; việc nhỏ giữ chính thì lợi." },
  34: { name: "Lôi Thiên Đại Tráng", meaning: "Mạnh lớn", judgement: "Lợi giữ chính." },
  35: { name: "Hỏa Địa Tấn", meaning: "Tiến lên, sáng tỏ", judgement: "Bậc hầu yên dân được ban nhiều ngựa, một ngày được tiếp kiến ba lần." },
  36: { name: "Địa Hỏa Minh Di", meaning: "Ánh sáng bị tổn thương, che lấp", judgement: "Lợi biết gian nan mà giữ chính." },
  37: { name: "Phong Hỏa Gia Nhân", meaning: "Người trong nhà", judgement: "Lợi cho người nữ giữ chính." },
  38: { name: "Hỏa Trạch Khuê", meaning: "Chia lìa, trái nhau", judgement: "Việc nhỏ thì tốt." },
  39: { name: "Thủy Sơn Kiển", meaning: "Gian nan, khó đi", judgement: "Lợi Tây Nam, không lợi Đông Bắc; lợi gặp đại nhân; giữ chính thì tốt." },
  40: { name: "Lôi Thủy Giải", meaning: "Cởi bỏ, giải tán khó khăn", judgement: "Lợi Tây Nam; không có việc phải đi thì trở về là tốt; có việc phải đi thì làm sớm là tốt." },
  41: { name: "Sơn Trạch Tổn", meaning: "Giảm bớt", judgement: "Có lòng thành tín thì rất tốt, không lỗi, giữ được chính, lợi có việc đi; hai bát cơm đạm bạc cũng đủ dâng lễ." },
  42: { name: "Phong Lôi Ích", meaning: "Thêm lên, làm lợi", judgement: "Lợi có việc đi, lợi qua sông lớn." },
  43: { name: "Trạch Thiên Quải", meaning: "Quyết đoán, trừ bỏ", judgement: "Bày tỏ ở sân vua, thành tâm kêu gọi mà vẫn có nguy; báo cho ấp mình, không lợi dùng binh; lợi có việc đi." },
  44: { name: "Thiên Phong Cấu", meaning: "Gặp gỡ bất ngờ", judgement: "Người nữ mạnh, đừng lấy người nữ ấy (cái âm mới sinh, phải đề phòng)." },
  45: { name: "Trạch Địa Tụy", meaning: "Nhóm họp", judgement: "Hanh thông; vua đến miếu; lợi gặp đại nhân, lợi giữ chính; dùng lễ lớn thì tốt, lợi có việc đi." },
  46: { name: "Địa Phong Thăng", meaning: "Đi lên", judgement: "Rất hanh thông; nên gặp đại nhân, đừng lo; đi về phương Nam thì tốt." },
  47: { name: "Trạch Thủy Khốn", meaning: "Khốn cùng", judgement: "Hanh thông; giữ chính, bậc đại nhân thì tốt, không lỗi; có nói cũng không ai tin." },
  48: { name: "Thủy Phong Tỉnh", meaning: "Cái giếng, nguồn nuôi người", judgement: "Đổi ấp mà không đổi giếng, không mất không thêm; kéo nước gần tới miệng giếng mà dây chưa tới, làm vỡ bình thì xấu." },
  49: { name: "Trạch Hỏa Cách", meaning: "Thay đổi, cải cách", judgement: "Đến lúc chín muồi mới được tin; rất hanh thông, lợi giữ chính, hối hận tiêu mất." },
  50: { name: "Hỏa Phong Đỉnh", meaning: "Cái vạc, nuôi người hiền", judgement: "Rất tốt, hanh thông." },
  51: { name: "Bát Thuần Chấn (Chấn Vi Lôi)", meaning: "Sấm động, chấn động", judgement: "Hanh thông; sấm đến thì biết sợ, sau đó cười nói vui vẻ; sấm động trăm dặm mà không đánh rơi muôi rượu cúng." },
  52: { name: "Bát Thuần Cấn (Cấn Vi Sơn)", meaning: "Dừng lại, yên lặng", judgement: "Dừng ở lưng, không thấy thân mình; đi trong sân không thấy người; không lỗi." },
  53: { name: "Phong Sơn Tiệm", meaning: "Tiến dần", judgement: "Con gái về nhà chồng thì tốt, lợi giữ chính." },
  54: { name: "Lôi Trạch Quy Muội", meaning: "Em gái về nhà chồng", judgement: "Tiến đi thì xấu, không có gì lợi." },
  55: { name: "Lôi Hỏa Phong", meaning: "Thịnh lớn", judgement: "Hanh thông, bậc vua đạt tới; đừng lo, nên như mặt trời giữa trưa." },
  56: { name: "Hỏa Sơn Lữ", meaning: "Đi xa, ở đất khách", judgement: "Việc nhỏ hanh thông; đi xa giữ chính thì tốt." },
  57: { name: "Bát Thuần Tốn (Tốn Vi Phong)", meaning: "Thuận theo, gió vào", judgement: "Việc nhỏ hanh thông, lợi có việc đi, lợi gặp đại nhân." },
  58: { name: "Bát Thuần Đoài (Đoài Vi Trạch)", meaning: "Vui đẹp", judgement: "Hanh thông, lợi giữ chính." },
  59: { name: "Phong Thủy Hoán", meaning: "Ly tán, làm tan cái bế tắc", judgement: "Hanh thông; vua đến miếu; lợi qua sông lớn, lợi giữ chính." },
  60: { name: "Thủy Trạch Tiết", meaning: "Tiết chế", judgement: "Hanh thông; tiết chế khắc khổ quá thì không thể giữ lâu." },
  61: { name: "Phong Trạch Trung Phu", meaning: "Thành tín bên trong", judgement: "Lòng tin cảm được cả heo cá thì tốt; lợi qua sông lớn, lợi giữ chính." },
  62: { name: "Lôi Sơn Tiểu Quá", meaning: "Hơi quá", judgement: "Hanh thông, lợi giữ chính; làm việc nhỏ được, việc lớn không được; như chim bay để lại tiếng, không nên lên mà nên xuống thì rất tốt." },
  63: { name: "Thủy Hỏa Ký Tế", meaning: "Đã xong, đã qua sông", judgement: "Hanh thông ở việc nhỏ, lợi giữ chính; ban đầu tốt, cuối cùng rối loạn." },
  64: { name: "Hỏa Thủy Vị Tế", meaning: "Chưa xong, chưa qua sông", judgement: "Hanh thông; con cáo nhỏ sắp qua sông thì ướt đuôi, không có gì lợi." },
};

export const TAROT_DECK: TarotCard[] = [
  {
    id: "fool",
    name: "The Fool",
    vietnameseName: "Kẻ Khờ Khạo (0)",
    image: "/assets/tarot/00_fool.jpg",
    keywords: ["Khởi đầu mới", "Ngây thơ", "Tự do phiêu lưu", "Tiềm năng vô hạn"],
    meaningUpright: "Khởi đầu một hành trình mới đầy hứng khởi, bước đi với niềm tin mãnh liệt vào vũ trụ.",
    meaningReversed: "Sự bất cẩn, ngây thơ thái quá, liều lĩnh không tính toán dẫn đến rủi ro."
  },
  {
    id: "magician",
    name: "The Magician",
    vietnameseName: "Nhà Ảo Thuật (I)",
    image: "/assets/tarot/01_magician.jpg",
    keywords: ["Ý chí mạnh mẽ", "Tài năng", "Hiện thực hóa mục tiêu", "Quyền năng"],
    meaningUpright: "Bạn có đầy đủ tài nguyên và kỹ năng để biến ý tưởng thành hiện thực ngay lúc này.",
    meaningReversed: "Lợi dụng tài năng để thao túng, tài năng bị thui chột hoặc thiếu tự tin."
  },
  {
    id: "high_priestess",
    name: "The High Priestess",
    vietnameseName: "Nữ Tư Tế (II)",
    image: "/assets/tarot/02_high_priestess.jpg",
    keywords: ["Trực giác", "Bí ẩn tiềm thức", "Trí tuệ nội tâm", "Tĩnh lặng"],
    meaningUpright: "Hãy lắng nghe tiếng nói sâu thẳm trong tâm hồn, câu trả lời nằm ở trực giác tĩnh lặng.",
    meaningReversed: "Lờ đi linh cảm, sống quá bề nổi, bí mật giấu kín có thể gây tổn thương."
  },
  {
    id: "empress",
    name: "The Empress",
    vietnameseName: "Nữ Hoàng (III)",
    image: "/assets/tarot/03_empress.jpg",
    keywords: ["Trù phú", "Nuôi dưỡng", "Sáng tạo nghệ thuật", "Tình mẫu tử"],
    meaningUpright: "Thời kỳ thu hoạch phước lành, tình cảm thăng hoa, tài lộc sinh sôi màu mỡ.",
    meaningReversed: "Tắc nghẽn sáng tạo, lệ thuộc cảm xúc hoặc bỏ bê chăm sóc bản thân."
  },
  {
    id: "emperor",
    name: "The Emperor",
    vietnameseName: "Hoàng Đế (IV)",
    image: "/assets/tarot/04_emperor.jpg",
    keywords: ["Kỷ luật", "Quyền lực", "Cấu trúc vững chãi", "Bảo vệ"],
    meaningUpright: "Thiết lập trật tự, lãnh đạo quyết đoán, bảo vệ vững chắc những gì đã gầy dựng.",
    meaningReversed: "Chuyên chế độc đoán, cứng nhắc, bất an trước sự thay đổi."
  },
  {
    id: "hierophant",
    name: "The Hierophant",
    vietnameseName: "Thầy Tế (V)",
    image: "/assets/tarot/05_hierophant.jpg",
    keywords: ["Truyền thống", "Niềm tin tâm linh", "Đạo đức", "Người dẫn đường"],
    meaningUpright: "Tìm về các giá trị truyền thống, tìm kiếm sự chỉ dẫn từ người thầy thông thái hoặc quy chuẩn đạo đức.",
    meaningReversed: "Bảo thủ giáo điều, giáo điều mù quáng hoặc nổi loạn chống lại các chuẩn mực cũ kỹ."
  },
  {
    id: "lovers",
    name: "The Lovers",
    vietnameseName: "Đôi Tình Nhân (VI)",
    image: "/assets/tarot/06_lovers.jpg",
    keywords: ["Tình yêu đích thực", "Sự hòa hợp", "Lựa chọn ngã rẽ", "Gắn kết"],
    meaningUpright: "Tình yêu nồng thắm, sự hòa hợp tâm hồn sâu sắc và đứng trước quyết định mang tính bước ngoặt cuộc đời.",
    meaningReversed: "Bất hòa trong mối quan hệ, xung đột giá trị hoặc đưa ra lựa chọn sai lầm vì cảm xúc nhất thời."
  },
  {
    id: "chariot",
    name: "The Chariot",
    vietnameseName: "Cỗ Xe Chiến Thắng (VII)",
    image: "/assets/tarot/07_chariot.jpg",
    keywords: ["Ý chí kiên định", "Tiến lên phía trước", "Kiểm soát", "Chiến thắng"],
    meaningUpright: "Vượt qua mọi trở ngại bằng ý chí sắt đá, định hướng rõ ràng và giành lấy thắng lợi vẻ vang.",
    meaningReversed: "Mất phương hướng, thiếu tự chủ, hung hăng hiếu chiến hoặc bị hoàn cảnh xô đẩy."
  },
  {
    id: "strength",
    name: "Strength",
    vietnameseName: "Sức Mạnh Nội Tâm (VIII)",
    image: "/assets/tarot/08_strength.jpg",
    keywords: ["Lòng dũng cảm", "Bao dung", "Sức mạnh nhu thắng cương", "Kiên nhẫn"],
    meaningUpright: "Thuần hóa khó khăn bằng sự dịu dàng và lòng kiên định, niềm tin vững chắc vượt qua thử thách.",
    meaningReversed: "Tự ti, nghi ngờ bản thân, dễ bị cảm xúc giận dữ chi phối hoặc cảm thấy bất lực."
  },
  {
    id: "hermit",
    name: "The Hermit",
    vietnameseName: "Ẩn Sĩ (IX)",
    image: "/assets/tarot/09_hermit.jpg",
    keywords: ["Chiêm nghiệm nội tâm", "Trí tuệ cô độc", "Ánh sáng dẫn đường", "Tự vấn"],
    meaningUpright: "Thời gian tĩnh lặng để thấu hiểu bản thân, tìm kiếm chân lý và soi tỏ con đường tâm linh phía trước.",
    meaningReversed: "Cô lập quá mức, xa lánh thực tại, cô đơn lạc lõng hoặc từ chối sự giúp đỡ của người khác."
  },
  {
    id: "wheel_of_fortune",
    name: "Wheel of Fortune",
    vietnameseName: "Bánh Xe Số Phận (X)",
    image: "/assets/tarot/10_wheel_of_fortune.jpg",
    keywords: ["Thời vận", "Định mệnh", "Bước ngoặt lớn", "Cơ duyên"],
    meaningUpright: "Vận may xoay vần đem đến cơ hội hiếm có, bước ngoặt định mệnh đưa bạn lên tầm cao mới.",
    meaningReversed: "Chu kỳ xui rủi tạm thời, cảm giác mất kiểm soát, cần bình tâm nhẫn nại."
  },
  {
    id: "justice",
    name: "Justice",
    vietnameseName: "Công Lý (XI)",
    image: "/assets/tarot/11_justice.jpg",
    keywords: ["Công bằng", "Sự thật", "Nhân quả", "Trực diện"],
    meaningUpright: "Sự thật được phơi bày, quyết định sáng suốt và nhận lại kết quả công minh tương xứng với việc đã làm.",
    meaningReversed: "Bất công, dối trá, chối bỏ trách nhiệm hoặc phán xét phiến diện."
  },
  {
    id: "hanged_man",
    name: "The Hanged Man",
    vietnameseName: "Kẻ Bị Treo (XII)",
    image: "/assets/tarot/12_hanged_man.jpg",
    keywords: ["Đổi góc nhìn", "Hy sinh có ý nghĩa", "Chờ đợi", "Giác ngộ"],
    meaningUpright: "Tạm dừng lại để nhìn đời bằng góc nhìn mới, buông bỏ sự cố chấp để đón nhận sự thức tỉnh sâu sắc.",
    meaningReversed: "Trì hoãn vô ích, hy sinh mù quáng, bế tắc không dám thay đổi góc nhìn."
  },
  {
    id: "death",
    name: "Death",
    vietnameseName: "Tử Thần (XIII)",
    image: "/assets/tarot/13_death.jpg",
    keywords: ["Kết thúc chu kỳ", "Tái sinh", "Chuyển giao", "Lột xác"],
    meaningUpright: "Khép lại một chương cũ đã qua để mở ra sự khởi sắc mới, quá trình lột xác tất yếu của số phận.",
    meaningReversed: "Kháng cự sự thay đổi, níu kéo quá khứ đã tàn, sợ hãi bước sang trang mới."
  },
  {
    id: "temperance",
    name: "Temperance",
    vietnameseName: "Tiết Độ (XIV)",
    image: "/assets/tarot/14_temperance.jpg",
    keywords: ["Cân bằng", "Điều hòa", "Kiên nhẫn", "Hài hòa cảm xúc"],
    meaningUpright: "Tìm lại sự tĩnh lặng và dung hòa các mâu thuẫn, kiên nhẫn tích tiểu thành đại đem lại bình an bền vững.",
    meaningReversed: "Mất cân bằng, thái quá cực đoan, thiếu kiên nhẫn dẫn đến đổ vỡ hòa khí."
  },
  {
    id: "devil",
    name: "The Devil",
    vietnameseName: "Ác Quỷ (XV)",
    image: "/assets/tarot/15_devil.jpg",
    keywords: ["Ràng buộc vật chất", "Cám dỗ", "Mê muội", "Ảo tưởng"],
    meaningUpright: "Cảnh báo về sự lệ thuộc, cám dỗ vật chất hay thói quen tiêu cực đang trói buộc sự tự do của bạn.",
    meaningReversed: "Bẻ gãy xiềng xích, thức tỉnh trước ảo ảnh, tìm lại sự tự chủ và giải thoát bản thân."
  },
  {
    id: "tower",
    name: "The Tower",
    vietnameseName: "Tòa Tháp (XVI)",
    image: "/assets/tarot/16_tower.jpg",
    keywords: ["Biến cố đột ngột", "Sụp đổ ảo tưởng", "Tái thiết", "Thức tỉnh"],
    meaningUpright: "Sự sụp đổ bất ngờ của những nền móng mong manh, giải phóng bạn khỏi sự dối lừa để xây dựng lại vững chắc hơn.",
    meaningReversed: "Cố né tránh khủng hoảng, trì hoãn sự sụp đổ tất yếu hoặc sợ hãi tái thiết."
  },
  {
    id: "the_star",
    name: "The Star",
    vietnameseName: "Ngôi Sao Hy Vọng (XVII)",
    image: "/assets/tarot/17_star.jpg",
    keywords: ["Hy vọng tái sinh", "Bình an tâm hồn", "Ánh sáng dẫn lối", "Chữa lành"],
    meaningUpright: "Ánh sáng chiếu rọi xua tan giông bão, tâm hồn an lạc và niềm tin được tái sinh rạng rỡ.",
    meaningReversed: "Mất niềm tin, thất vọng chán nản, bi quan nhìn nhận vấn đề."
  },
  {
    id: "moon",
    name: "The Moon",
    vietnameseName: "Mặt Trăng (XVIII)",
    image: "/assets/tarot/18_moon.jpg",
    keywords: ["Ảo ảnh tiềm thức", "Mơ hồ", "Nỗi sợ vô hình", "Bí ẩn"],
    meaningUpright: "Thời kỳ sương mù dày đặc, trực giác báo động những điều chưa rõ ràng, cần cẩn trọng trước ảo giác lừa dối.",
    meaningReversed: "Sương mù tan biến, sự thật hé lộ, vượt qua nỗi sợ hãi và bóng tối tâm lý."
  },
  {
    id: "the_sun",
    name: "The Sun",
    vietnameseName: "Mặt Trời (XIX)",
    image: "/assets/tarot/19_sun.jpg",
    keywords: ["Chiến thắng", "Hân hoan", "Rạng rỡ", "Thành công trọn vẹn"],
    meaningUpright: "Thành công vang dội, niềm vui ngập tràn, sức sống rực rỡ và sự công nhận xứng đáng.",
    meaningReversed: "Thành công bị chậm trễ, niềm vui chưa trọn vẹn hoặc tự mãn quá mức."
  },
  {
    id: "judgement",
    name: "Judgement",
    vietnameseName: "Phán Xét (XX)",
    image: "/assets/tarot/20_judgement.jpg",
    keywords: ["Tiếng gọi định mệnh", "Thức tỉnh tâm linh", "Tái sinh", "Phán quyết"],
    meaningUpright: "Nghe theo tiếng gọi sâu thẳm của sứ mệnh, tha thứ cho quá khứ và bước vào một cuộc đời tái sinh đầy ý nghĩa.",
    meaningReversed: "Tự trách móc bản thân, do dự trước tiếng gọi mới hoặc sợ hãi bị phán xét."
  },
  {
    id: "world",
    name: "The World",
    vietnameseName: "Thế Giới (XXI)",
    image: "/assets/tarot/21_world.jpg",
    keywords: ["Viên mãn", "Hoàn thành đại nghiệp", "Chu kỳ hoàn hảo", "Tự do"],
    meaningUpright: "Thành công trọn vẹn của cả một hành trình dài, sự viên mãn cả về vật chất lẫn tinh thần, thế giới mở rộng trước mắt.",
    meaningReversed: "Thiếu một bước cuối để về đích, cảm giác dở dang hoặc tìm đường tắt dẫn đến trì hoãn."
  }
];

export const CELESTIAL_STEMS = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
export const TERRESTRIAL_BRANCHES = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];

export const PALACES = [
  "Mệnh", "Phụ Mẫu", "Phúc Đức", "Điền Trạch", 
  "Quan Lộc", "Nô Bộc", "Thiên Di", "Tật Ách", 
  "Tài Bạch", "Tử Tức", "Phu Thê", "Huynh Đệ"
];

/**
 * CƠ SỞ DỮ LIỆU CHUẨN XÁC TRỌN VẸN 60 LỤC THẬP HOA GIÁP & NẠP ÂM NGŨ HÀNH
 * Năm 1984 khởi điểm chu kỳ Can Chi: Giáp Tý (Hải Trung Kim)
 */
export interface HoaGiapEntry {
  canChi: string;
  napAm: string;
  hanh: 'Kim' | 'Thủy' | 'Mộc' | 'Hỏa' | 'Thổ';
  yNghia: string;
}

export const LUC_THAP_HOA_GIAP: HoaGiapEntry[] = [
  { canChi: "Giáp Tý", napAm: "Hải Trung Kim", hanh: "Kim", yNghia: "Vàng dưới đáy biển sâu, tiềm ẩn ngọc báu, tĩnh tại sâu sắc" },
  { canChi: "Ất Sửu", napAm: "Hải Trung Kim", hanh: "Kim", yNghia: "Vàng dưới biển, nội tâm kiên định, đại khí vãn thành" },
  { canChi: "Bính Dần", napAm: "Lư Trung Hỏa", hanh: "Hỏa", yNghia: "Lửa trong lò, nhiệt huyết dồi dào, ý chí tiên phong" },
  { canChi: "Đinh Mão", napAm: "Lư Trung Hỏa", hanh: "Hỏa", yNghia: "Lửa trong lò, quang minh rực rỡ, tinh anh phát tiết" },
  { canChi: "Mậu Thìn", napAm: "Đại Lâm Mộc", hanh: "Mộc", yNghia: "Cây rừng lớn, râm mát chở che, bản lĩnh vững vàng" },
  { canChi: "Kỷ Tỵ", napAm: "Đại Lâm Mộc", hanh: "Mộc", yNghia: "Gỗ rừng già, sức sống mãnh liệt, tài đức vẹn toàn" },
  { canChi: "Canh Ngọ", napAm: "Lộ Bàng Thổ", hanh: "Thổ", yNghia: "Đất ven đường, tâm tính quảng đại, rộng mở đón nhận" },
  { canChi: "Tân Mùi", napAm: "Lộ Bàng Thổ", hanh: "Thổ", yNghia: "Đất ven đường, nhân hậu thật thà, tích lũy trường cửu" },
  { canChi: "Nhâm Thân", napAm: "Kiếm Phong Kim", hanh: "Kim", yNghia: "Vàng mũi kiếm, sắc bén cương nghị, quyết đoán thành công" },
  { canChi: "Quý Dậu", napAm: "Kiếm Phong Kim", hanh: "Kim", yNghia: "Vàng mũi kiếm, tài năng xuất chúng, dũng cảm đối diện thử thách" },
  { canChi: "Giáp Tuất", napAm: "Sơn Đầu Hỏa", hanh: "Hỏa", yNghia: "Lửa trên đỉnh núi, tầm nhìn cao xa, rực rỡ chân trời" },
  { canChi: "Ất Hợi", napAm: "Sơn Đầu Hỏa", hanh: "Hỏa", yNghia: "Lửa trên núi, nhiệt thành tận tụy, phúc ấm sâu dày" },
  { canChi: "Bính Tý", napAm: "Giản Hạ Thủy", hanh: "Thủy", yNghia: "Nước khe suối, thông minh uyển chuyển, linh hoạt thích ứng" },
  { canChi: "Đinh Sửu", napAm: "Giản Hạ Thủy", hanh: "Thủy", yNghia: "Nước dưới khe, sâu lắng mẫn tiệp, tích tụ tài hoa" },
  { canChi: "Mậu Dần", napAm: "Thành Đầu Thổ", hanh: "Thổ", yNghia: "Đất trên bờ thành, thế vững ngàn thu, thành trì kiên cố" },
  { canChi: "Kỷ Mão", napAm: "Thành Đầu Thổ", hanh: "Thổ", yNghia: "Đất đắp lũy thành, trọng danh dự tín nghĩa, hậu vận bền vững" },
  { canChi: "Canh Thìn", napAm: "Bạch Lạp Kim", hanh: "Kim", yNghia: "Vàng trong sáp trắng, thuần khiết sáng ngời, thanh khiết vô nhiễm" },
  { canChi: "Tân Tỵ", napAm: "Bạch Lạp Kim", hanh: "Kim", yNghia: "Vàng trong sáp, tinh luyện thành khí, quý hiển phong lưu" },
  { canChi: "Nhâm Ngọ", napAm: "Dương Liễu Mộc", hanh: "Mộc", yNghia: "Cây dương liễu, nhu hòa uyển chuyển, ngoại nhu nội cương" },
  { canChi: "Quý Mùi", napAm: "Dương Liễu Mộc", hanh: "Mộc", yNghia: "Cành liễu xanh, khéo léo tinh tế, đắc nhân tâm" },
  { canChi: "Giáp Thân", napAm: "Tuyền Trung Thủy", hanh: "Thủy", yNghia: "Nước trong suối nguồn, trong trẻo bất tận, mưu sự chu toàn" },
  { canChi: "Ất Dậu", napAm: "Tuyền Trung Thủy", hanh: "Thủy", yNghia: "Nước giếng trong, nuôi dưỡng vạn vật, phúc lộc dồi dào" },
  { canChi: "Bính Tuất", napAm: "Ốc Thượng Thổ", hanh: "Thổ", yNghia: "Đất ngói lợp nhà, che chở phong ba, an cư lạc nghiệp" },
  { canChi: "Đinh Hợi", napAm: "Ốc Thượng Thổ", hanh: "Thổ", yNghia: "Ngói trên mái nhà, rèn luyện qua lửa đỏ, vững vàng phong thái" },
  { canChi: "Mậu Tý", napAm: "Tích Lịch Hỏa", hanh: "Hỏa", yNghia: "Lửa sấm sét, uy dũng kinh thiên, tạo lập đại sự" },
  { canChi: "Kỷ Sửu", napAm: "Tích Lịch Hỏa", hanh: "Hỏa", yNghia: "Lửa sấm chớp, thần tốc quyết đoán, chấn hưng cơ nghiệp" },
  { canChi: "Canh Dần", napAm: "Tùng Bách Mộc", hanh: "Mộc", yNghia: "Gỗ tùng bách, kiên cường vượt bão tuyết, phẩm tiết thanh cao" },
  { canChi: "Tân Mão", napAm: "Tùng Bách Mộc", hanh: "Mộc", yNghia: "Cây tùng xanh, sừng sững giữa trời, trường thọ vinh hoa" },
  { canChi: "Nhâm Thìn", napAm: "Trường Lưu Thủy", hanh: "Thủy", yNghia: "Dòng nước sông dài, chảy mãi ra biển lớn, chí hướng bao la" },
  { canChi: "Quý Tỵ", napAm: "Trường Lưu Thủy", hanh: "Thủy", yNghia: "Nước sông dài, bồi đắp phù sa, sinh sôi tài lộc" },
  { canChi: "Giáp Ngọ", napAm: "Sa Trung Kim", hanh: "Kim", yNghia: "Vàng trong cát, ẩn tàng giá trị, tôi luyện thành quý" },
  { canChi: "Ất Mùi", napAm: "Sa Trung Kim", hanh: "Kim", yNghia: "Vàng trong cát trắng, cần cù đãi cát tìm vàng, hậu vận đại phú" },
  { canChi: "Bính Thân", napAm: "Sơn Hạ Hỏa", hanh: "Hỏa", yNghia: "Lửa dưới chân núi, ấm áp soi rọi, tình nghĩa đong đầy" },
  { canChi: "Đinh Dậu", napAm: "Sơn Hạ Hỏa", hanh: "Hỏa", yNghia: "Lửa dưới núi, khiêm nhường tụ tài, bền bỉ tiến bước" },
  { canChi: "Mậu Tuất", napAm: "Bình Địa Mộc", hanh: "Mộc", yNghia: "Cây đồng bằng, xanh tươi sum suê, phúc trạch ấm no" },
  { canChi: "Kỷ Hợi", napAm: "Bình Địa Mộc", hanh: "Mộc", yNghia: "Gỗ bình nguyên, dễ sinh sôi phát triển, đón nhận cơ hội" },
  { canChi: "Canh Tý", napAm: "Bích Thượng Thổ", hanh: "Thổ", yNghia: "Đất trên vách tường, vững chãi tựa núi, bảo bọc bình an" },
  { canChi: "Tân Sửu", napAm: "Bích Thượng Thổ", hanh: "Thổ", yNghia: "Đất tường vách, kiên cố phòng hộ, sự nghiệp vững vàng" },
  { canChi: "Nhâm Dần", napAm: "Kim Bạch Kim", hanh: "Kim", yNghia: "Vàng dát bạc, óng ánh quý phái, thanh tao quyền quý" },
  { canChi: "Quý Mão", napAm: "Kim Bạch Kim", hanh: "Kim", yNghia: "Vàng trang sức, tinh xảo tuyệt mỹ, tài lộc hanh thông" },
  { canChi: "Giáp Thìn", napAm: "Phúc Đăng Hỏa", hanh: "Hỏa", yNghia: "Lửa đèn dầu, tỏa sáng đêm đen, soi đường dẫn lối" },
  { canChi: "Ất Tỵ", napAm: "Phúc Đăng Hỏa", hanh: "Hỏa", yNghia: "Lửa ngọn đèn, ấm áp soi tỏ, trí tuệ mẫn tiệp" },
  { canChi: "Bính Ngọ", napAm: "Thiên Hà Thủy", hanh: "Thủy", yNghia: "Nước mưa trời cao, tưới mát muôn loài, hào hiệp trượng nghĩa" },
  { canChi: "Đinh Mùi", napAm: "Thiên Hà Thủy", hanh: "Thủy", yNghia: "Nước sông ngân hà, thuần khiết vô tận, phúc phận cao dày" },
  { canChi: "Mậu Thân", napAm: "Đại Trạch Thổ", hanh: "Thổ", yNghia: "Đất cồn bãi lớn, nuôi dưỡng vạn vật, đôn hậu bao dung" },
  { canChi: "Kỷ Dậu", napAm: "Đại Trạch Thổ", hanh: "Thổ", yNghia: "Đất đầm lầy lớn, đón nhận dòng nước tài lộc, tích lũy vô biên" },
  { canChi: "Canh Tuất", napAm: "Thoa Xuyến Kim", hanh: "Kim", yNghia: "Vàng trang sức thoa xuyến, cao quý sang trọng, danh giá hiển vinh" },
  { canChi: "Tân Hợi", napAm: "Thoa Xuyến Kim", hanh: "Kim", yNghia: "Vàng trâm cài tóc, tinh tế thanh lịch, quý nhân phù trợ" },
  { canChi: "Nhâm Tý", napAm: "Tang Đố Mộc", hanh: "Mộc", yNghia: "Gỗ cây dâu tằm, dẻo dai kiên nhẫn, thích nghi mọi biến động" },
  { canChi: "Quý Sửu", napAm: "Tang Đố Mộc", hanh: "Mộc", yNghia: "Cây dâu bãi bồi, cần cù nuôi tằm dệt lụa, phúc lộc trường niên" },
  { canChi: "Giáp Dần", napAm: "Đại Khê Thủy", hanh: "Thủy", yNghia: "Nước khe lớn, sóng cuộn nghìn trùng, tung hoành bốn phương" },
  { canChi: "Ất Mão", napAm: "Đại Khê Thủy", hanh: "Thủy", yNghia: "Nước suối nguồn lớn, dạt dào sinh khí, thông tuệ mẫn tiệp" },
  { canChi: "Bính Thìn", napAm: "Sa Trung Thổ", hanh: "Thổ", yNghia: "Đất pha cát, khoáng đạt tự tại, linh hoạt chuyển biến" },
  { canChi: "Đinh Tỵ", napAm: "Sa Trung Thổ", hanh: "Thổ", yNghia: "Đất trong bãi cát, tích chứa mỏ quặng, tiềm năng vô hạn" },
  { canChi: "Mậu Ngọ", napAm: "Thiên Thượng Hỏa", hanh: "Hỏa", yNghia: "Lửa trên trời (ánh dương thái dương), quang minh lỗi lạc, chiếu sáng muôn cõi" },
  { canChi: "Kỷ Mùi", napAm: "Thiên Thượng Hỏa", hanh: "Hỏa", yNghia: "Lửa ánh mặt trời, rực rỡ chan hòa, mang lại sinh khí cát lành" },
  { canChi: "Canh Thân", napAm: "Thạch Lựu Mộc", hanh: "Mộc", yNghia: "Cây thạch lựu, cứng cáp bền bỉ như đá, kết trái sum sê" },
  { canChi: "Tân Dậu", napAm: "Thạch Lựu Mộc", hanh: "Mộc", yNghia: "Cây lựu nở hoa, hoa đỏ quả ngọt, tài lộc trĩu cành" },
  { canChi: "Nhâm Tuất", napAm: "Đại Hải Thủy", hanh: "Thủy", yNghia: "Nước biển mênh mông, khoáng đạt vĩ đại, bao dung vạn sông suối" },
  { canChi: "Quý Hợi", napAm: "Đại Hải Thủy", hanh: "Thủy", yNghia: "Nước đại dương sâu thẳm, trí tuệ vô biên, đại nghiệp ngút ngàn" }
];

/**
 * Tra cứu chính xác Can Chi và Nạp Âm Ngũ Hành theo năm dương lịch
 * Năm 1984 là Giáp Tý (index 0) -> Hải Trung Kim
 */
export function getCanChiNapAm(year: number): HoaGiapEntry {
  const index = ((year - 1984) % 60 + 60) % 60;
  return LUC_THAP_HOA_GIAP[index];
}

/**
 * Tính Cung Mệnh và Cung Thân chuẩn Tử Vi Đẩu Số
 */
export function calculateMenhThanPalaces(month: number, hourBranchIndex: number): { cungMenh: string; cungThan: string; menhBranchIndex: number } {
  const monthDanPos = (2 + (month - 1)) % 12;
  const menhBranchIndex = (monthDanPos - hourBranchIndex + 12) % 12;
  const cungMenh = `Cung ${TERRESTRIAL_BRANCHES[menhBranchIndex]}`;
  const thanBranchIndex = (monthDanPos + hourBranchIndex) % 12;
  const cungThan = `Cung ${TERRESTRIAL_BRANCHES[thanBranchIndex]}`;
  return { cungMenh, cungThan, menhBranchIndex };
}

// ==========================================
// BÁT TRẠCH PHONG THỦY ĐỊA LÝ & LA BÀN SỐ
// ==========================================

export interface DirectionDefinition {
  code: string; // 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'
  name: string;
  vietnameseName: string;
  degreesRange: [number, number];
  centerDegree: number;
  element: string; // Thủy, Thổ, Mộc, Hỏa, Kim
  subMounts: string[]; // 3 sơn hướng trong 24 sơn
}

export const EIGHT_DIRECTIONS: DirectionDefinition[] = [
  { code: 'N', name: 'North', vietnameseName: 'Bắc (Khảm)', degreesRange: [337.5, 22.5], centerDegree: 0, element: 'Thủy', subMounts: ['Nhâm', 'Tý', 'Quý'] },
  { code: 'NE', name: 'North-East', vietnameseName: 'Đông Bắc (Cấn)', degreesRange: [22.5, 67.5], centerDegree: 45, element: 'Thổ', subMounts: ['Sửu', 'Cấn', 'Dần'] },
  { code: 'E', name: 'East', vietnameseName: 'Đông (Chấn)', degreesRange: [67.5, 112.5], centerDegree: 90, element: 'Mộc', subMounts: ['Giáp', 'Mão', 'Ất'] },
  { code: 'SE', name: 'South-East', vietnameseName: 'Đông Nam (Tốn)', degreesRange: [112.5, 157.5], centerDegree: 135, element: 'Mộc', subMounts: ['Thìn', 'Tốn', 'Tỵ'] },
  { code: 'S', name: 'South', vietnameseName: 'Nam (Ly)', degreesRange: [157.5, 202.5], centerDegree: 180, element: 'Hỏa', subMounts: ['Bính', 'Ngọ', 'Đinh'] },
  { code: 'SW', name: 'South-West', vietnameseName: 'Tây Nam (Khôn)', degreesRange: [202.5, 247.5], centerDegree: 225, element: 'Thổ', subMounts: ['Mùi', 'Khôn', 'Thân'] },
  { code: 'W', name: 'West', vietnameseName: 'Tây (Đoài)', degreesRange: [247.5, 292.5], centerDegree: 270, element: 'Kim', subMounts: ['Canh', 'Dậu', 'Tân'] },
  { code: 'NW', name: 'North-West', vietnameseName: 'Tây Bắc (Càn)', degreesRange: [292.5, 337.5], centerDegree: 315, element: 'Kim', subMounts: ['Tuất', 'Càn', 'Hợi'] },
];

/**
 * Ma trận 8 Hướng Phong Thủy theo 8 Cung Phi Bản Mệnh (Bát Cung Phối Hướng)
 * Cung: Càn, Khảm, Cấn, Chấn, Tốn, Ly, Khôn, Đoài
 */
export const BAT_TRACH_MATRIX: Record<string, Record<string, DirectionQuality>> = {
  'Khảm': {
    'N': 'Phục Vị',
    'SE': 'Sinh Khí',
    'E': 'Thiên Y',
    'S': 'Diên Niên',
    'SW': 'Tuyệt Mệnh',
    'NE': 'Ngũ Quỷ',
    'NW': 'Lục Sát',
    'W': 'Họa Hại'
  },
  'Ly': {
    'S': 'Phục Vị',
    'E': 'Sinh Khí',
    'SE': 'Thiên Y',
    'N': 'Diên Niên',
    'NW': 'Tuyệt Mệnh',
    'W': 'Ngũ Quỷ',
    'SW': 'Lục Sát',
    'NE': 'Họa Hại'
  },
  'Chấn': {
    'E': 'Phục Vị',
    'S': 'Sinh Khí',
    'N': 'Thiên Y',
    'SE': 'Diên Niên',
    'W': 'Tuyệt Mệnh',
    'NW': 'Ngũ Quỷ',
    'NE': 'Lục Sát',
    'SW': 'Họa Hại'
  },
  'Tốn': {
    'SE': 'Phục Vị',
    'N': 'Sinh Khí',
    'S': 'Thiên Y',
    'E': 'Diên Niên',
    'NE': 'Tuyệt Mệnh',
    'SW': 'Ngũ Quỷ',
    'W': 'Lục Sát',
    'NW': 'Họa Hại'
  },
  'Càn': {
    'NW': 'Phục Vị',
    'W': 'Sinh Khí',
    'NE': 'Thiên Y',
    'SW': 'Diên Niên',
    'S': 'Tuyệt Mệnh',
    'E': 'Ngũ Quỷ',
    'N': 'Lục Sát',
    'SE': 'Họa Hại'
  },
  'Khôn': {
    'SW': 'Phục Vị',
    'NE': 'Sinh Khí',
    'W': 'Thiên Y',
    'NW': 'Diên Niên',
    'N': 'Tuyệt Mệnh',
    'SE': 'Ngũ Quỷ',
    'S': 'Lục Sát',
    'E': 'Họa Hại'
  },
  'Cấn': {
    'NE': 'Phục Vị',
    'SW': 'Sinh Khí',
    'NW': 'Thiên Y',
    'W': 'Diên Niên',
    'SE': 'Tuyệt Mệnh',
    'N': 'Ngũ Quỷ',
    'E': 'Lục Sát',
    'S': 'Họa Hại'
  },
  'Đoài': {
    'W': 'Phục Vị',
    'NW': 'Sinh Khí',
    'SW': 'Thiên Y',
    'NE': 'Diên Niên',
    'E': 'Tuyệt Mệnh',
    'S': 'Ngũ Quỷ',
    'SE': 'Lục Sát',
    'N': 'Họa Hại'
  }
};

export const DIRECTION_MEANINGS: Record<DirectionQuality, { star: string; isGood: boolean; meaning: string; advice: string }> = {
  'Sinh Khí': {
    star: 'Tham Lang Tinh',
    isGood: true,
    meaning: 'Cực đại cát lợi! Chủ về tài vận hanh thông, danh vọng thăng tiến, vạn sự sinh sôi, con cái đỗ đạt.',
    advice: 'Rất tốt để đặt Cửa Chính, Phòng Khách, Bàn Làm Việc hoặc Hướng Giường Ngủ.'
  },
  'Diên Niên': {
    star: 'Vũ Khúc Tinh',
    isGood: true,
    meaning: 'Thượng cát phước đức! Củng cố tình cảm vợ chồng keo sơn, nhân duyên bền chặt, gia đạo êm ấm trường thọ.',
    advice: 'Rất tốt cho Cửa Chính, Phòng Ngủ Master, Bàn Ăn gia đình.'
  },
  'Thiên Y': {
    star: 'Cự Môn Tinh',
    isGood: true,
    meaning: 'Trung cát quý nhân! Mang lại sức khỏe dồi dào, tiêu trừ bệnh tật, được thần linh và quý nhân che chở.',
    advice: 'Tốt nhất cho Phòng Ngủ người ốm/cao tuổi, Hướng Bếp (tọa hung hướng Thiên Y).'
  },
  'Phục Vị': {
    star: 'Tả Phù Tinh',
    isGood: true,
    meaning: 'Tiểu cát thanh tịnh! Giúp tâm trí an định, thi cử đỗ đạt, tài vận tích lũy đều đặn, bình an trường cửu.',
    advice: 'Thích hợp nhất để đặt Bàn Thờ Gia Tiên, Phòng Đọc Sách, Phòng Thiền định.'
  },
  'Họa Hại': {
    star: 'Lộc Tồn Tinh',
    isGood: false,
    meaning: 'Thứ hung! Dễ vướng vào thị phi khẩu thiệt, kiện tụng nhỏ, bất hòa trong lời ăn tiếng nói.',
    advice: 'Nên đặt Nhà Vệ Sinh, Nhà Kho (để trấn yểm hung khí). Tuyệt đối không đặt Bàn Thờ hay Cửa Chính.'
  },
  'Lục Sát': {
    star: 'Văn Khúc Tinh',
    isGood: false,
    meaning: 'Thứ hung sát khí! Trục trặc tình duyên, xáo trộn quan hệ đối ngoại, dễ bị tiểu nhân gièm pha.',
    advice: 'Nên đặt Bếp Tọa tại hướng này hoặc dùng bể cá / vật phẩm Thổ/Thủy hóa giải.'
  },
  'Ngũ Quỷ': {
    star: 'Liêm Trinh Tinh',
    isGood: false,
    meaning: 'Đại hung hao tài! Dễ sinh hỏa hoạn, mất trộm, hao tài tốn của, sức khỏe bất an hoặc tâm lý nóng nảy.',
    advice: 'Tọa Hung hướng Cát: Có thể đặt Bếp hoặc Nhà Vệ Sinh đè lên hướng này để tiêu trừ hung sát.'
  },
  'Tuyệt Mệnh': {
    star: 'Phá Quân Tinh',
    isGood: false,
    meaning: 'Cực đại hung! Nguy hại sức khỏe, tai ương trắc trở, phá sản hoặc bệnh tật nan giải.',
    advice: 'Cần tránh tuyệt đối mở Cửa Chính hay đặt Đầu Giường. Nếu lỡ hướng nhà, dùng gương Bát Quái lồi hoặc mở cửa phụ hướng Sinh Khí.'
  }
};
