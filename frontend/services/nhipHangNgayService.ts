import { LUC_THAP_HOA_GIAP } from '../constants';
import { convertSolar2Lunar, getSolarTermIndex, LunarDateResult } from './lunarCalendar';
import { CAU_HAY_MOI_NGAY, CauHay } from '../constants/cauHayMoiNgay';

export type { CauHay, NhomCauHay } from '../constants/cauHayMoiNgay';

export type NguHanh = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';

export type QuanHeMenh =
  | 'ngay_sinh_menh'
  | 'binh_hoa'
  | 'menh_sinh_ngay'
  | 'menh_khac_ngay'
  | 'ngay_khac_menh'
  | 'chua_co_menh';

export interface KhungGioTot {
  chi: string;
  khung: string;
  gioBatDau: number;
  gioKetThuc: number;
}

export interface MocDacBiet {
  loai: 'mung_mot' | 'ram' | 'tiet_khi';
  nhan: string;
  loiNhac: string;
}

export interface ThongTinNhipHomNay {
  ngayDuongKey: string;
  ngayDuongHienThi: string;
  ngayAmHienThi: string;
  canChiNgay: string;
  hanhNgay: NguHanh;
  lunar: LunarDateResult;
  tenNguoiDung?: string;
  hanhMenh?: NguHanh;
  quanHeMenh: QuanHeMenh;
  dongMenh: string;
  haiGioTot: KhungGioTot[];
  tatCaGioHoangDao: KhungGioTot[];
  loiNhac: string;
  goiYMau: string;
  mocDacBiet: MocDacBiet | null;
  /** Dữ liệu tờ lịch Hoàng Lịch */
  toLich: ToLichAm;
  /** Câu hay của ngày (cùng một ngày luôn ra cùng một câu) */
  cauHayMoiNgay: CauHay;
  /** Đường dẫn ảnh nền tờ lịch (xoay theo Thứ 2–Chủ nhật và ngày lễ âm lịch) */
  anhNenLich: string;
}

const ANH_NEN_THEO_THU: readonly string[] = [
  '/assets/lich_chu_nhat.jpg', // 0: Chủ nhật
  '/assets/lich_thu_2.jpg',    // 1: Thứ hai
  '/assets/lich_thu_3.jpg',    // 2: Thứ ba
  '/assets/lich_thu_4.jpg',    // 3: Thứ tư
  '/assets/lich_thu_5.jpg',    // 4: Thứ năm
  '/assets/lich_thu_6.jpg',    // 5: Thứ sáu
  '/assets/lich_thu_7.jpg',    // 6: Thứ bảy
];

const NGAY_LE_AM_LICH = new Set([
  '1-1', '2-1', '3-1', // Tết Nguyên Đán
  '15-1',              // Tết Nguyên Tiêu
  '3-3',               // Tết Hàn Thực
  '10-3',              // Giỗ Tổ Hùng Vương
  '15-4',              // Lễ Phật Đản
  '5-5',               // Tết Đoan Ngọ
  '15-7',              // Lễ Vu Lan
  '15-8',              // Tết Trung Thu
  '23-12',             // Ông Công Ông Táo
  '29-12', '30-12',    // Tất Niên / Giao Thừa
]);

/** Chọn ảnh nền tờ lịch: ưu tiên ảnh lễ hội vào ngày lễ âm/Mùng 1/Rằm, ngày thường xoay theo Thứ 2 – Chủ nhật */
export function chonAnhNenLich(
  date: Date,
  lunar: LunarDateResult,
  mocDacBiet: MocDacBiet | null
): string {
  const khoaAm = `${lunar.lunarDay}-${lunar.lunarMonth}`;
  if (
    NGAY_LE_AM_LICH.has(khoaAm) ||
    lunar.lunarDay === 1 ||
    lunar.lunarDay === 15 ||
    mocDacBiet?.loai === 'mung_mot' ||
    mocDacBiet?.loai === 'ram'
  ) {
    return '/assets/lich_le_am.jpg';
  }
  return ANH_NEN_THEO_THU[date.getDay()] || '/assets/lich_chu_nhat.jpg';
}

/** Chọn câu hay theo ngày dương lịch: ổn định trong ngày, ngày kế tiếp sang câu khác */
export function chonCauHayTheoNgay(date: Date = new Date()): CauHay {
  const soNgay = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const n = CAU_HAY_MOI_NGAY.length;
  return CAU_HAY_MOI_NGAY[((soNgay % n) + n) % n];
}

/** Thông tin trình bày một tờ lịch âm (Hoàng Lịch) cho một ngày */
export interface ToLichAm {
  thu: string;               // "Thứ ba"
  ngayDuong: number;         // 22
  thangDuong: number;        // 12
  namDuong: number;          // 2026
  ngayAm: number;            // 3
  thangAm: number;           // 11
  tenThangAm: string;        // "Tháng Một"
  thangDu: boolean;          // tháng đủ (30 ngày) hay thiếu (29 ngày)
  thangNhuan: boolean;
  namAm: number;
  canChiNgay: string;
  canChiThang: string;
  canChiNam: string;
  napAmNgay: string;
  tietKhi: string;           // tiết khí đang ở (vd "Đông Chí")
}

const TEN_THANG_AM = ['', 'Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Một', 'Chạp'];

/** Tên gọi tháng âm theo lối Việt: Giêng, Hai, ..., Mười, Một (tháng 11), Chạp */
export function tenThangAm(thang: number): string {
  return `Tháng ${TEN_THANG_AM[thang] || thang}`;
}

/** Nạp âm của một ngày theo Can Chi (Lục Thập Hoa Giáp) */
export function traNapAmTheoCanChi(canChi: string): string {
  return LUC_THAP_HOA_GIAP.find((item) => item.canChi === canChi)?.napAm || '';
}

/** Tháng âm chứa ngày này là tháng đủ (30 ngày) hay thiếu (29 ngày) */
export function laThangAmDu(date: Date, lunar: LunarDateResult): boolean {
  const ngay30 = new Date(date.getFullYear(), date.getMonth(), date.getDate() + (30 - lunar.lunarDay));
  return convertSolar2Lunar(ngay30.getDate(), ngay30.getMonth() + 1, ngay30.getFullYear()).lunarDay === 30;
}

/** Tạo dữ liệu tờ lịch âm cho một ngày (chạy hoàn toàn trên máy) */
export function taoToLichAm(date: Date = new Date(), lunarSan?: LunarDateResult): ToLichAm {
  const d = date.getDate();
  const m = date.getMonth() + 1;
  const y = date.getFullYear();
  const lunar = lunarSan || convertSolar2Lunar(d, m, y);
  return {
    thu: TEN_THU[date.getDay()],
    ngayDuong: d,
    thangDuong: m,
    namDuong: y,
    ngayAm: lunar.lunarDay,
    thangAm: lunar.lunarMonth,
    tenThangAm: tenThangAm(lunar.lunarMonth),
    thangDu: laThangAmDu(date, lunar),
    thangNhuan: lunar.isLeap,
    namAm: lunar.lunarYear,
    canChiNgay: lunar.canChiDay,
    canChiThang: lunar.canChiMonth,
    canChiNam: lunar.canChiYear,
    napAmNgay: traNapAmTheoCanChi(lunar.canChiDay),
    tietKhi: TEN_TIET_KHI[getSolarTermIndex(d, m, y)] || '',
  };
}

export interface NhatKyQueNgay {
  ngay: string; // YYYY-MM-DD (giờ địa phương)
  soQue: number;
  tenQue: string;
  yNgan: string;
  cauHoi: string;
  thoiGianGieo: string;
  ungNghiem?: 'co' | 'chua';
}

const NHAT_KY_QUE_KEY = 'thien_co_cac_nhat_ky_que_v1';

// 24 Tiết khí ứng với kinh độ Mặt Trời 0°..345° (mỗi 15°)
export const TEN_TIET_KHI: readonly string[] = [
  'Xuân Phân', 'Thanh Minh', 'Cốc Vũ', 'Lập Hạ', 'Tiểu Mãn', 'Mang Chủng',
  'Hạ Chí', 'Tiểu Thử', 'Đại Thử', 'Lập Thu', 'Xử Thử', 'Bạch Lộ',
  'Thu Phân', 'Hàn Lộ', 'Sương Giáng', 'Lập Đông', 'Tiểu Tuyết', 'Đại Tuyết',
  'Đông Chí', 'Tiểu Hàn', 'Đại Hàn', 'Lập Xuân', 'Vũ Thủy', 'Kinh Trập',
];

const CHI_GIO_MAP: Record<string, KhungGioTot> = {
  'Tý': { chi: 'Tý', khung: '23h–01h', gioBatDau: 23, gioKetThuc: 1 },
  'Sửu': { chi: 'Sửu', khung: '01h–03h', gioBatDau: 1, gioKetThuc: 3 },
  'Dần': { chi: 'Dần', khung: '03h–05h', gioBatDau: 3, gioKetThuc: 5 },
  'Mão': { chi: 'Mão', khung: '05h–07h', gioBatDau: 5, gioKetThuc: 7 },
  'Thìn': { chi: 'Thìn', khung: '07h–09h', gioBatDau: 7, gioKetThuc: 9 },
  'Tỵ': { chi: 'Tỵ', khung: '09h–11h', gioBatDau: 9, gioKetThuc: 11 },
  'Ngọ': { chi: 'Ngọ', khung: '11h–13h', gioBatDau: 11, gioKetThuc: 13 },
  'Mùi': { chi: 'Mùi', khung: '13h–15h', gioBatDau: 13, gioKetThuc: 15 },
  'Thân': { chi: 'Thân', khung: '15h–17h', gioBatDau: 15, gioKetThuc: 17 },
  'Dậu': { chi: 'Dậu', khung: '17h–19h', gioBatDau: 17, gioKetThuc: 19 },
  'Tuất': { chi: 'Tuất', khung: '19h–21h', gioBatDau: 19, gioKetThuc: 21 },
  'Hợi': { chi: 'Hợi', khung: '21h–23h', gioBatDau: 21, gioKetThuc: 23 },
};

// 6 giờ Hoàng Đạo chuẩn cổ truyền theo Địa Chi ngày
const GIO_HOANG_DAO_THEO_CHI: Record<string, string[]> = {
  'Tý': ['Tý', 'Sửu', 'Mão', 'Ngọ', 'Thân', 'Dậu'],
  'Ngọ': ['Tý', 'Sửu', 'Mão', 'Ngọ', 'Thân', 'Dậu'],
  'Sửu': ['Dần', 'Mão', 'Tỵ', 'Thân', 'Tuất', 'Hợi'],
  'Mùi': ['Dần', 'Mão', 'Tỵ', 'Thân', 'Tuất', 'Hợi'],
  'Dần': ['Tý', 'Sửu', 'Thìn', 'Tỵ', 'Mùi', 'Tuất'],
  'Thân': ['Tý', 'Sửu', 'Thìn', 'Tỵ', 'Mùi', 'Tuất'],
  'Mão': ['Tý', 'Dần', 'Mão', 'Ngọ', 'Mùi', 'Dậu'],
  'Dậu': ['Tý', 'Dần', 'Mão', 'Ngọ', 'Mùi', 'Dậu'],
  'Thìn': ['Dần', 'Thìn', 'Tỵ', 'Thân', 'Dậu', 'Hợi'],
  'Tuất': ['Dần', 'Thìn', 'Tỵ', 'Thân', 'Dậu', 'Hợi'],
  'Tỵ': ['Sửu', 'Thìn', 'Ngọ', 'Mùi', 'Tuất', 'Hợi'],
  'Hợi': ['Sửu', 'Thìn', 'Ngọ', 'Mùi', 'Tuất', 'Hợi'],
};

const TUONG_SINH: Record<NguHanh, NguHanh> = {
  'Kim': 'Thủy',
  'Thủy': 'Mộc',
  'Mộc': 'Hỏa',
  'Hỏa': 'Thổ',
  'Thổ': 'Kim',
};

const TUONG_KHAC: Record<NguHanh, NguHanh> = {
  'Kim': 'Mộc',
  'Mộc': 'Thổ',
  'Thổ': 'Thủy',
  'Thủy': 'Hỏa',
  'Hỏa': 'Kim',
};

const MAU_THEO_HANH: Record<NguHanh, string> = {
  'Kim': 'trắng, xám bạc hoặc vàng nhạt',
  'Mộc': 'xanh lá hoặc xanh ngọc',
  'Thủy': 'xanh dương hoặc đen',
  'Hỏa': 'đỏ dịu, cam ấm hoặc tím',
  'Thổ': 'vàng đất, nâu ấm hoặc be',
};

const LOI_NHAC_THEO_QUAN_HE: Record<QuanHeMenh, string[]> = {
  ngay_sinh_menh: [
    'Hôm nay thuận đà, việc gì cần mở lời hay chốt hẹn cứ mạnh dạn làm trong giờ tốt.',
    'Khí ngày đang nâng đỡ bạn, gặp người cần gặp hoặc bắt đầu việc mới sẽ dễ xuôi tay.',
    'Hôm nay hợp để giải quyết chuyện đang treo dở, nói chuyện chân thành sẽ dễ được ủng hộ.',
  ],
  binh_hoa: [
    'Nhịp hôm nay êm đều, cứ làm chắc từng việc quen tay là đã có kết quả tốt.',
    'Ngày bình ổn, hợp sắp xếp lại công việc, thu chi và giữ nhịp sống thong thả.',
    'Không cần làm gì quá lớn, giữ đều nhịp và hoàn thành gọn việc trước mắt là đủ đẹp.',
  ],
  menh_sinh_ngay: [
    'Hôm nay dễ phải lo nhiều đầu việc, làm vừa sức và nhớ dành chút lúc nghỉ giữa ngày.',
    'Bạn dễ cho đi nhiều năng lượng hôm nay, ưu tiên 1–2 việc chính thay vì ôm hết.',
    'Cứ chậm rãi lo phần việc quan trọng trước, đừng để sự mệt mỏi khiến mình mất vui.',
  ],
  menh_khac_ngay: [
    'Hôm nay bạn dễ nắm thế chủ động, nhưng nhớ nghe thêm một nhịp trước khi quyết chuyện tiền bạc.',
    'Có sức để xoay chuyển việc khó, chỉ cần giữ lời nói mềm mỏng để khỏi mất lòng người quanh mình.',
    'Mạnh tay xử lý việc tồn đọng thì tốt, nhưng chuyện lớn vẫn nên kiểm tra kỹ hai lần.',
  ],
  ngay_khac_menh: [
    'Hôm nay nên đi chậm lại một nhịp, gặp chuyện trái ý cứ bình tĩnh nghe hết rồi hãy đáp.',
    'Tránh tranh cãi hay quyết vội trong lúc nóng lòng; lùi một bước hôm nay là giữ lợi cho ngày mai.',
    'Ngày hợp giữ mình an tĩnh, làm việc quen và tránh đặt cược hay chi tiêu theo cảm hứng.',
  ],
  chua_co_menh: [
    'Sáng sớm giữ lòng nhẹ nhàng, chọn 1 việc quan trọng nhất để làm gọn trong khung giờ tốt.',
    'Hôm nay cứ điềm tĩnh từng bước, việc nào chắc tay thì chốt, việc còn mờ thì khoan vội.',
    'Một ngày thuận lợi bắt đầu từ lời nói tử tế và giữ nhịp làm việc đều đặn.',
  ],
};

/** Chuẩn hóa khóa ngày dương địa phương YYYY-MM-DD */
export function taoKhoaNgay(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Rút ra 1 trong 5 hành gốc từ chuỗi Nạp âm (vd "Hải Trung Kim" -> "Kim") */
export function tachNguHanh(chuoiMenh?: string): NguHanh | undefined {
  if (!chuoiMenh) return undefined;
  const s = chuoiMenh.toLowerCase();
  if (s.includes('kim')) return 'Kim';
  if (s.includes('mộc') || s.includes('moc')) return 'Mộc';
  if (s.includes('thủy') || s.includes('thuy')) return 'Thủy';
  if (s.includes('hỏa') || s.includes('hoa')) return 'Hỏa';
  if (s.includes('thổ') || s.includes('tho')) return 'Thổ';
  return undefined;
}

/** Tra Ngũ hành của ngày dựa trên Can Chi ngày trong bảng Lục Thập Hoa Giáp */
export function traHanhTheoCanChi(canChi: string): NguHanh {
  const entry = LUC_THAP_HOA_GIAP.find((item) => item.canChi === canChi);
  return (entry?.hanh as NguHanh) || 'Thổ';
}

/** Tính quan hệ giữa hành của ngày và hành bản mệnh người dùng */
export function tinhQuanHeMenh(hanhNgay: NguHanh, hanhMenh?: NguHanh): QuanHeMenh {
  if (!hanhMenh) return 'chua_co_menh';
  if (hanhNgay === hanhMenh) return 'binh_hoa';
  if (TUONG_SINH[hanhNgay] === hanhMenh) return 'ngay_sinh_menh';
  if (TUONG_SINH[hanhMenh] === hanhNgay) return 'menh_sinh_ngay';
  if (TUONG_KHAC[hanhMenh] === hanhNgay) return 'menh_khac_ngay';
  return 'ngay_khac_menh';
}

/** Lấy toàn bộ 6 giờ Hoàng Đạo theo Địa Chi của ngày */
export function layGioHoangDao(canChiNgay: string): KhungGioTot[] {
  const chi = canChiNgay.trim().split(/\s+/).pop() || 'Tý';
  const danhSach = GIO_HOANG_DAO_THEO_CHI[chi] || GIO_HOANG_DAO_THEO_CHI['Tý'];
  return danhSach.map((c) => CHI_GIO_MAP[c]).filter(Boolean);
}

/**
 * Chọn 2 khung giờ Hoàng Đạo dễ áp dụng nhất trong ngày (ưu tiên khung giờ ban ngày từ 5h–21h
 * và còn sắp tới theo giờ hiện tại; nếu đã tối muộn thì giữ 2 khung giờ ban ngày tiêu biểu).
 */
export function chonHaiGioTotNhat(tatCa: KhungGioTot[], gioHienTai: number): KhungGioTot[] {
  const gioBanNgay = tatCa.filter((g) => g.gioBatDau >= 5 && g.gioBatDau <= 20);
  const sapToi = gioBanNgay.filter((g) => g.gioKetThuc > gioHienTai);
  if (sapToi.length >= 2) return sapToi.slice(0, 2);
  if (sapToi.length === 1) {
    const khac = gioBanNgay.find((g) => g.chi !== sapToi[0].chi);
    return khac ? [sapToi[0], khac] : sapToi;
  }
  return (gioBanNgay.length >= 2 ? gioBanNgay : tatCa).slice(0, 2);
}

/** Kiểm tra hôm nay có rơi vào Mùng 1, Ngày Rằm hoặc ngày đổi Tiết khí không */
export function kiemTraMocDacBiet(date: Date, lunar: LunarDateResult): MocDacBiet | null {
  const tenThang = lunar.lunarMonth === 1 ? 'Giêng' : lunar.lunarMonth === 12 ? 'Chạp' : `${lunar.lunarMonth}`;
  if (lunar.lunarDay === 1) {
    return {
      loai: 'mung_mot',
      nhan: `Mùng 1 tháng ${tenThang}`,
      loiNhac: `Hôm nay Mùng 1 tháng ${tenThang} âm lịch — mở đầu nhẹ nhàng, gieo một quẻ Kim Quy xem nhịp cả tháng này nhé.`,
    };
  }
  if (lunar.lunarDay === 15) {
    return {
      loai: 'ram',
      nhan: `Rằm tháng ${tenThang}`,
      loiNhac: `Hôm nay Rằm tháng ${tenThang} âm lịch — dừng lại nhìn nửa tháng vừa qua và xem nhịp nửa tháng tới nhé.`,
    };
  }

  const homQua = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  const tietHomNay = getSolarTermIndex(date.getDate(), date.getMonth() + 1, date.getFullYear());
  const tietHomQua = getSolarTermIndex(homQua.getDate(), homQua.getMonth() + 1, homQua.getFullYear());
  if (tietHomNay !== tietHomQua) {
    const tenTiet = TEN_TIET_KHI[tietHomNay] || 'tiết khí mới';
    return {
      loai: 'tiet_khi',
      nhan: `Tiết ${tenTiet}`,
      loiNhac: `Hôm nay bước sang tiết ${tenTiet} — trời đất đổi nhịp, nhớ giữ sức khỏe và gieo một quẻ xem vận giai đoạn mới nhé.`,
    };
  }
  return null;
}

const TEN_THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

/** Tính trọn bộ dữ liệu thẻ "Nhịp hôm nay của riêng bạn" (100% chạy trên máy) */
export function tinhNhipHomNay(
  date: Date = new Date(),
  hoSo?: { fullName?: string; menhNguHanh?: string } | null
): ThongTinNhipHomNay {
  const d = date.getDate();
  const m = date.getMonth() + 1;
  const y = date.getFullYear();
  const lunar = convertSolar2Lunar(d, m, y);
  const hanhNgay = traHanhTheoCanChi(lunar.canChiDay);
  const hanhMenh = tachNguHanh(hoSo?.menhNguHanh);
  const quanHeMenh = tinhQuanHeMenh(hanhNgay, hanhMenh);

  const tatCaGioHoangDao = layGioHoangDao(lunar.canChiDay);
  const haiGioTot = chonHaiGioTotNhat(tatCaGioHoangDao, date.getHours());
  const mocDacBiet = kiemTraMocDacBiet(date, lunar);

  const nhanQuanHe: Record<QuanHeMenh, string> = {
    ngay_sinh_menh: `Ngày nâng đỡ mệnh ${hanhMenh}`,
    binh_hoa: `Ngày êm nhịp với mệnh ${hanhMenh}`,
    menh_sinh_ngay: `Ngày dễ tốn sức hơn chút với mệnh ${hanhMenh}`,
    menh_khac_ngay: `Ngày chủ động cho mệnh ${hanhMenh}`,
    ngay_khac_menh: `Ngày nên đi chậm lại một nhịp với mệnh ${hanhMenh}`,
    chua_co_menh: `Ngày hành ${hanhNgay}`,
  };

  const danhSachLoi = LOI_NHAC_THEO_QUAN_HE[quanHeMenh];
  const chiSoLoi = (d + m + lunar.lunarDay) % danhSachLoi.length;
  const loiNhac = mocDacBiet ? mocDacBiet.loiNhac : danhSachLoi[chiSoLoi];

  // Gợi ý màu hợp: nếu có mệnh thì ưu tiên màu hành tương sinh mệnh hoặc hành mệnh; chưa có thì dùng hành ngày
  const hanhGoiY: NguHanh = hanhMenh
    ? (Object.keys(TUONG_SINH) as NguHanh[]).find((k) => TUONG_SINH[k] === hanhMenh) || hanhMenh
    : hanhNgay;

  return {
    ngayDuongKey: taoKhoaNgay(date),
    ngayDuongHienThi: `${TEN_THU[date.getDay()]}, ${d}/${m}`,
    ngayAmHienThi: `${lunar.lunarDay}/${lunar.lunarMonth}${lunar.isLeap ? ' nhuận' : ''} âm lịch`,
    canChiNgay: lunar.canChiDay,
    hanhNgay,
    lunar,
    tenNguoiDung: hoSo?.fullName?.trim() || undefined,
    hanhMenh,
    quanHeMenh,
    dongMenh: nhanQuanHe[quanHeMenh],
    haiGioTot,
    tatCaGioHoangDao,
    loiNhac,
    goiYMau: MAU_THEO_HANH[hanhGoiY],
    mocDacBiet,
    toLich: taoToLichAm(date, lunar),
    cauHayMoiNgay: chonCauHayTheoNgay(date),
    anhNenLich: chonAnhNenLich(date, lunar, mocDacBiet),
  };
}

// ==========================================
// NHẬT KÝ QUẺ KIM QUY HẰNG NGÀY & CHẤM ỨNG NGHIỆM
// ==========================================

function docNhatKyQue(): NhatKyQueNgay[] {
  try {
    const raw = localStorage.getItem(NHAT_KY_QUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function ghiNhatKyQue(ds: NhatKyQueNgay[]): void {
  try {
    localStorage.setItem(NHAT_KY_QUE_KEY, JSON.stringify(ds.slice(0, 30)));
    window.dispatchEvent(new Event('thien_co_cac_nhat_ky_que_updated'));
  } catch {}
}

/** Lưu quẻ Kim Quy vừa gieo cho ngày hôm nay (giữ tối đa 30 ngày gần nhất) */
export function luuQueHomNay(
  que: { soQue: number; tenQue: string; yNgan: string; cauHoi: string },
  date: Date = new Date()
): NhatKyQueNgay {
  const ngay = taoKhoaNgay(date);
  const banMoi: NhatKyQueNgay = {
    ngay,
    soQue: que.soQue,
    tenQue: que.tenQue,
    yNgan: que.yNgan,
    cauHoi: que.cauHoi || 'Hôm nay tôi nên làm gì?',
    thoiGianGieo: date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
  };
  const cu = docNhatKyQue().filter((item) => item.ngay !== ngay);
  ghiNhatKyQue([banMoi, ...cu]);
  return banMoi;
}

/** Lấy quẻ Kim Quy đã gieo trong ngày hôm nay (nếu có) */
export function layQueHomNay(date: Date = new Date()): NhatKyQueNgay | null {
  const ngay = taoKhoaNgay(date);
  return docNhatKyQue().find((item) => item.ngay === ngay) || null;
}

/** Lấy quẻ của ngày hôm qua chưa được người dùng chấm ứng nghiệm */
export function layQueHomQuaChuaCham(date: Date = new Date()): NhatKyQueNgay | null {
  const homQua = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  const khoaHomQua = taoKhoaNgay(homQua);
  const ban = docNhatKyQue().find((item) => item.ngay === khoaHomQua);
  if (!ban || ban.ungNghiem) return null;
  return ban;
}

/** Ghi nhận phản hồi 1 chạm "Có ứng" / "Chưa thấy" cho quẻ của một ngày */
export function chamUngNghiemQue(ngay: string, ketQua: 'co' | 'chua'): void {
  const ds = docNhatKyQue().map((item) =>
    item.ngay === ngay ? { ...item, ungNghiem: ketQua } : item
  );
  ghiNhatKyQue(ds);
}
