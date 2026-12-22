/**
 * Kho câu hay mỗi ngày (Tầng 2: lời Việt, ghi rõ nguồn).
 * Chỉ chọn câu có xuất xứ rõ ràng; lời dịch theo ý quen thuộc trong tiếng Việt, không bịa thêm.
 */

export type NhomCauHay = 'Phật giáo' | 'Nho giáo' | 'Đạo giáo' | 'Ca dao - Tục ngữ';

export interface CauHay {
  noiDung: string;
  nguon: string;
  nhom: NhomCauHay;
}

const PHAT_GIAO: CauHay[] = [
  { noiDung: 'Tâm dẫn đầu mọi việc. Nói và làm với tâm trong sạch, an vui sẽ theo ta như bóng không rời hình.', nguon: 'Kinh Pháp Cú, câu 2' },
  { noiDung: 'Hận thù không bao giờ dập tắt được hận thù. Chỉ có lòng thương mới làm tan hận thù.', nguon: 'Kinh Pháp Cú, câu 5' },
  { noiDung: 'Nhờ siêng năng, tỉnh thức và biết giữ mình, người khôn tự dựng cho mình hòn đảo mà nước lũ không nhấn chìm được.', nguon: 'Kinh Pháp Cú, câu 25' },
  { noiDung: 'Như ong hút mật nơi hoa, không làm hư sắc, chẳng làm hại hương.', nguon: 'Kinh Pháp Cú, câu 49' },
  { noiDung: 'Đừng nhìn lỗi người, đừng soi việc người làm hay không làm. Hãy nhìn lại chính mình, việc gì đã làm, việc gì chưa làm.', nguon: 'Kinh Pháp Cú, câu 50' },
  { noiDung: 'Hương hoa không bay ngược gió, nhưng hương của người có đức thì bay khắp muôn phương.', nguon: 'Kinh Pháp Cú, câu 54' },
  { noiDung: 'Gặp người hiền chỉ ra lỗi mình, hãy quý như được chỉ chỗ chôn vàng.', nguon: 'Kinh Pháp Cú, câu 76' },
  { noiDung: 'Như tảng đá vững chắc không gió nào lay, người trí không dao động trước lời khen hay tiếng chê.', nguon: 'Kinh Pháp Cú, câu 81' },
  { noiDung: 'Nói ngàn lời vô ích, không bằng một lời có ích, nghe xong lòng được yên.', nguon: 'Kinh Pháp Cú, câu 100' },
  { noiDung: 'Thắng ngàn quân giặc ngoài trận mạc, không bằng tự thắng được chính mình.', nguon: 'Kinh Pháp Cú, câu 103' },
  { noiDung: 'Chớ coi thường việc thiện nhỏ. Nước nhỏ từng giọt rồi bình cũng đầy.', nguon: 'Kinh Pháp Cú, câu 122' },
  { noiDung: 'Chính mình là chỗ nương tựa của mình.', nguon: 'Kinh Pháp Cú, câu 160' },
  { noiDung: 'Không làm điều ác, siêng làm điều lành, giữ lòng trong sạch. Đó là lời chư Phật dạy.', nguon: 'Kinh Pháp Cú, câu 183' },
  { noiDung: 'Vui thay ta sống không hận thù giữa những người còn hận thù.', nguon: 'Kinh Pháp Cú, câu 197' },
  { noiDung: 'Không bệnh là lợi lớn nhất, biết đủ là giàu nhất.', nguon: 'Kinh Pháp Cú, câu 204' },
  { noiDung: 'Lấy hiền thắng giận, lấy thiện thắng ác, lấy rộng rãi thắng keo kiệt, lấy chân thật thắng dối trá.', nguon: 'Kinh Pháp Cú, câu 223' },
  { noiDung: 'Mình phải tự mình cố gắng. Các bậc giác ngộ chỉ là người chỉ đường.', nguon: 'Kinh Pháp Cú, câu 276' },
].map((c) => ({ ...c, nhom: 'Phật giáo' as const }));

const NHO_GIAO: CauHay[] = [
  { noiDung: 'Học rồi thường ôn lại, chẳng phải vui lắm sao? Có bạn từ phương xa đến, chẳng phải vui lắm sao?', nguon: 'Luận Ngữ, thiên Học Nhi' },
  { noiDung: 'Đừng lo người không biết mình, chỉ lo mình không hiểu người.', nguon: 'Luận Ngữ, thiên Học Nhi' },
  { noiDung: 'Ôn cái cũ mà hiểu ra cái mới, thì có thể làm thầy người khác.', nguon: 'Luận Ngữ, thiên Vi Chính' },
  { noiDung: 'Biết thì nói là biết, không biết thì nói là không biết, thế mới thật là biết.', nguon: 'Luận Ngữ, thiên Vi Chính' },
  { noiDung: 'Thấy người hiền thì mong được như người. Thấy người chưa hiền thì tự xét lại mình.', nguon: 'Luận Ngữ, thiên Lý Nhân' },
  { noiDung: 'Người có đức không bao giờ lẻ loi, ắt có người gần gũi.', nguon: 'Luận Ngữ, thiên Lý Nhân' },
  { noiDung: 'Ba người cùng đi, ắt có một người là thầy ta.', nguon: 'Luận Ngữ, thiên Thuật Nhi' },
  { noiDung: 'Người quân tử lòng thanh thản rộng rãi, kẻ tiểu nhân lúc nào cũng lo âu.', nguon: 'Luận Ngữ, thiên Thuật Nhi' },
  { noiDung: 'Điều gì mình không muốn, đừng làm cho người khác.', nguon: 'Luận Ngữ, thiên Nhan Uyên' },
  { noiDung: 'Muốn nhanh thì không tới. Ham lợi nhỏ thì việc lớn không thành.', nguon: 'Luận Ngữ, thiên Tử Lộ' },
  { noiDung: 'Người quân tử hòa hợp mà không a dua, kẻ tiểu nhân a dua mà không hòa hợp.', nguon: 'Luận Ngữ, thiên Tử Lộ' },
  { noiDung: 'Người không lo xa, ắt có buồn gần.', nguon: 'Luận Ngữ, thiên Vệ Linh Công' },
  { noiDung: 'Có lỗi mà không sửa, đó mới thật là lỗi.', nguon: 'Luận Ngữ, thiên Vệ Linh Công' },
  { noiDung: 'Kính người già nhà mình, rồi kính đến người già nhà người. Thương con trẻ nhà mình, rồi thương đến con trẻ nhà người.', nguon: 'Mạnh Tử, thiên Lương Huệ Vương' },
  { noiDung: 'Từ bậc vua chúa đến người dân thường, ai cũng lấy việc sửa mình làm gốc.', nguon: 'Sách Đại Học' },
].map((c) => ({ ...c, nhom: 'Nho giáo' as const }));

const DAO_GIAO: CauHay[] = [
  { noiDung: 'Điều thiện cao nhất giống như nước. Nước làm lợi cho muôn vật mà không tranh giành.', nguon: 'Đạo Đức Kinh, chương 8' },
  { noiDung: 'Không tự phô mình nên được sáng tỏ, không tự cho mình đúng nên được rõ ràng.', nguon: 'Đạo Đức Kinh, chương 22' },
  { noiDung: 'Kiễng chân thì không đứng vững, bước quá dài thì không đi xa.', nguon: 'Đạo Đức Kinh, chương 24' },
  { noiDung: 'Biết người là khôn, biết mình là sáng. Thắng người là có sức, thắng mình mới là mạnh.', nguon: 'Đạo Đức Kinh, chương 33' },
  { noiDung: 'Biết đủ là giàu.', nguon: 'Đạo Đức Kinh, chương 33' },
  { noiDung: 'Biết đủ thì không nhục, biết dừng thì không nguy.', nguon: 'Đạo Đức Kinh, chương 44' },
  { noiDung: 'Làm việc khó, bắt đầu từ chỗ dễ. Làm việc lớn, bắt đầu từ chỗ nhỏ.', nguon: 'Đạo Đức Kinh, chương 63' },
  { noiDung: 'Cây lớn một ôm mọc lên từ mầm nhỏ. Đường xa ngàn dặm bắt đầu từ một bước chân.', nguon: 'Đạo Đức Kinh, chương 64' },
  { noiDung: 'Ta có ba báu vật: một là lòng thương, hai là sống tằn tiện, ba là không dám tranh đứng trước người.', nguon: 'Đạo Đức Kinh, chương 67' },
  { noiDung: 'Trong thiên hạ không gì mềm yếu bằng nước, vậy mà phá được vật cứng thì không gì hơn nước.', nguon: 'Đạo Đức Kinh, chương 78' },
  { noiDung: 'Lời thật thì không hoa mỹ, lời hoa mỹ thì không thật.', nguon: 'Đạo Đức Kinh, chương 81' },
  { noiDung: 'Càng giúp người, mình càng có. Càng cho người, mình càng nhiều.', nguon: 'Đạo Đức Kinh, chương 81' },
  { noiDung: 'Tình bạn của người quân tử nhạt như nước, mà bền lâu.', nguon: 'Trang Tử, thiên Sơn Mộc' },
].map((c) => ({ ...c, nhom: 'Đạo giáo' as const }));

const CA_DAO_TUC_NGU: CauHay[] = [
  { noiDung: 'Đức năng thắng số.', nguon: 'Thành ngữ' },
  { noiDung: 'Ở hiền gặp lành.', nguon: 'Tục ngữ' },
  { noiDung: 'Uống nước nhớ nguồn.', nguon: 'Tục ngữ' },
  { noiDung: 'Ăn quả nhớ kẻ trồng cây.', nguon: 'Tục ngữ' },
  { noiDung: 'Lá lành đùm lá rách.', nguon: 'Tục ngữ' },
  { noiDung: 'Thương người như thể thương thân.', nguon: 'Tục ngữ' },
  { noiDung: 'Có công mài sắt, có ngày nên kim.', nguon: 'Tục ngữ' },
  { noiDung: 'Một điều nhịn, chín điều lành.', nguon: 'Tục ngữ' },
  { noiDung: 'Đói cho sạch, rách cho thơm.', nguon: 'Tục ngữ' },
  { noiDung: 'Tốt gỗ hơn tốt nước sơn.', nguon: 'Tục ngữ' },
  { noiDung: 'Gần mực thì đen, gần đèn thì rạng.', nguon: 'Tục ngữ' },
  { noiDung: 'Thua keo này, ta bày keo khác.', nguon: 'Tục ngữ' },
  { noiDung: 'Lời nói chẳng mất tiền mua, lựa lời mà nói cho vừa lòng nhau.', nguon: 'Ca dao' },
  { noiDung: 'Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.', nguon: 'Ca dao' },
  { noiDung: 'Bầu ơi thương lấy bí cùng, tuy rằng khác giống nhưng chung một giàn.', nguon: 'Ca dao' },
  { noiDung: 'Nhiễu điều phủ lấy giá gương, người trong một nước phải thương nhau cùng.', nguon: 'Ca dao' },
  { noiDung: 'Công cha như núi Thái Sơn, nghĩa mẹ như nước trong nguồn chảy ra.', nguon: 'Ca dao' },
  { noiDung: 'Dù xây chín bậc phù đồ, không bằng làm phúc cứu cho một người.', nguon: 'Ca dao' },
  { noiDung: 'Ai ơi giữ chí cho bền, dù ai xoay hướng đổi nền mặc ai.', nguon: 'Ca dao' },
].map((c) => ({ ...c, nhom: 'Ca dao - Tục ngữ' as const }));

/** Xếp xen kẽ 4 nhóm để các ngày liền nhau không trùng một nhóm */
function xepXenKe(...cacNhom: CauHay[][]): CauHay[] {
  const ketQua: CauHay[] = [];
  const dai = Math.max(...cacNhom.map((n) => n.length));
  for (let i = 0; i < dai; i++) {
    for (const nhom of cacNhom) if (nhom[i]) ketQua.push(nhom[i]);
  }
  return ketQua;
}

export const CAU_HAY_MOI_NGAY: readonly CauHay[] = xepXenKe(PHAT_GIAO, NHO_GIAO, DAO_GIAO, CA_DAO_TUC_NGU);
