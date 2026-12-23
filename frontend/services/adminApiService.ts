// Cầu nối màn hình Quản trị với máy chủ (/api/quan-tri-du-lieu).
// Chạy được cả Web lẫn App Android (đi qua mayChuService -> CapacitorHttp).
// Mỗi lần gọi gửi kèm vé phiên; máy chủ báo vé hết hạn thì tự xóa vé trên máy.
import { goiMayChuJson } from './mayChuService';
import { getAdminSessionToken, clearAdminSessionToken } from './authService';

// ---------- Kiểu dữ liệu ----------

export type MaLoiAdmin =
  | 'het_phien'      // chưa đăng nhập Admin hoặc vé hết hạn -> mở lại màn đăng nhập
  | 'chua_cau_hinh'  // máy chủ chưa có FIREBASE_SERVICE_ACCOUNT
  | 'khong_tim_thay' // hồ sơ/quẻ không còn
  | 'du_lieu_sai'    // nội dung gửi lên không hợp lệ (thongBao nói rõ)
  | 'can_xac_nhan'   // xóa mà chưa xác nhận lần 2
  | 'loi_may_chu'
  | 'loi_mang';

export type KetQuaAdmin<T> =
  | { ok: true; data: T }
  | { ok: false; loi: MaLoiAdmin; thongBao: string; chuaCauHinh?: boolean };

/** Hồ sơ trong danh sách (không kèm ảnh) */
export interface HoSoAdminTomTat {
  id: string;
  fullName: string;
  relation?: string;
  gender?: 'nam' | 'nu';
  birthDate?: string;   // YYYY-MM-DD
  birthHour?: string;
  lunarDate?: string;
  canChiYear?: string;
  menhNguHanh?: string;
  notes?: string;
  deviceId?: string;
  userId?: string;
  recordsCount?: number;
  createdDate?: string;
  lastUpdated?: string;
  faceCapturedAt?: string | null;
  palmCapturedAt?: string | null;
  bodyCapturedAt?: string | null;
  hasFace: boolean;
  hasPalm: boolean;
  hasBody: boolean;
  /** Mốc Firestore ghi lần cuối (ISO) */
  capNhatLuc: string | null;
}

/** Hồ sơ đầy đủ, kèm 3 ảnh (base64/URL) và lời luận tóm tắt */
export interface HoSoAdminChiTiet extends HoSoAdminTomTat {
  faceImage?: string | null;
  faceVerdict?: string | null;
  palmImage?: string | null;
  palmSide?: 'left' | 'right' | null;
  palmCategory?: string | null;
  palmVerdict?: string | null;
  bodyImage?: string | null;
  bodyVerdict?: string | null;
}

/** Một quẻ/kết quả xem trong Sổ của người dùng (không kèm ảnh, chỉ báo coAnh) */
export interface QueAdmin {
  id: string;
  type: string; // 'iching' | 'tuvi' | 'love_match' | 'numerology' | 'compass' | 'face' | 'palm' | 'body' | 'tarot' | 'crystal'
  title: string;
  summary: string;
  fullContent: string;
  personName?: string;
  dossierId?: string | null;
  deviceId?: string;
  userId?: string;
  date?: string;
  coAnh: boolean;
  /** Mốc tạo (ISO) */
  taoLuc: string | null;
}

export interface ChiTietHoSoAdmin {
  hoSo: HoSoAdminChiTiet;
  cacQue: QueAdmin[];
}

export type HanhDongNhatKy = 'sua_ho_so' | 'xoa_ho_so' | 'xoa_que';

export interface NhatKyAdmin {
  id: string;
  thoiGian: string | null; // ISO
  hanhDong: HanhDongNhatKy;
  boSuuTap: 'dossiers' | 'divination_records';
  doiTuongId: string;
  tenHoSo?: string;
  thayDoi?: Record<string, { truoc: unknown; sau: unknown }> | null;
  nguon?: string;
}

export interface ThongKeNgayAdmin {
  ngay: string; // YYYY-MM-DD (giờ Việt Nam)
  soQue: number;
  soHoSoCapNhat: number;
}

export interface TongQuanAdmin {
  tongHoSo: number;
  tongQue: number;
  soMay: number;
  soNguoiDung: number;
  queTheoLoai: Record<string, number>;
  thongKe7Ngay: ThongKeNgayAdmin[]; // 7 phần tử, cũ -> mới
  nhatKyMoiNhat: NhatKyAdmin[];     // tối đa 5
}

/** Các trường được phép sửa */
export interface PatchHoSoAdmin {
  fullName?: string;
  relation?: string;
  gender?: 'nam' | 'nu';
  birthDate?: string; // YYYY-MM-DD hoặc '' để xóa
  birthHour?: string;
  notes?: string;
}

export interface KetQuaSuaHoSoAdmin {
  hoSo: HoSoAdminTomTat;
  /** true nếu nội dung gửi lên giống hệt cũ (không ghi gì) */
  khongDoi: boolean;
}

// ---------- Gọi máy chủ ----------

const DUONG_DAN = '/api/quan-tri-du-lieu';

const LOI_BAO: Record<MaLoiAdmin, string> = {
  het_phien: 'Phiên quản trị đã hết hạn, anh đăng nhập lại nhé.',
  chua_cau_hinh: 'Máy chủ chưa được nối với kho Firebase (thiếu FIREBASE_SERVICE_ACCOUNT).',
  khong_tim_thay: 'Không tìm thấy dữ liệu này (có thể đã bị xóa).',
  du_lieu_sai: 'Thông tin gửi lên chưa đúng.',
  can_xac_nhan: 'Cần xác nhận lần 2 trước khi xóa.',
  loi_may_chu: 'Máy chủ đang trục trặc, anh thử lại sau ít phút.',
  loi_mang: 'Không kết nối được máy chủ, anh kiểm tra mạng rồi thử lại.',
};

const MA_HOP_LE = new Set<string>(Object.keys(LOI_BAO));

export async function goiQuanTri<T>(than: Record<string, unknown>, timeoutMs = 45000): Promise<KetQuaAdmin<T>> {
  const token = getAdminSessionToken();
  if (!token) return { ok: false, loi: 'het_phien', thongBao: LOI_BAO.het_phien };

  let res;
  try {
    res = await goiMayChuJson<any>(DUONG_DAN, than, { timeoutMs, headers: { Authorization: `Bearer ${token}` } });
  } catch {
    return { ok: false, loi: 'loi_mang', thongBao: LOI_BAO.loi_mang };
  }

  if (res.ok && res.data?.ok) return { ok: true, data: res.data.data as T };

  if (res.status === 0) return { ok: false, loi: 'loi_mang', thongBao: LOI_BAO.loi_mang };
  const maTuMayChu = String(res.data?.error || '');
  const loi: MaLoiAdmin = res.status === 401
    ? 'het_phien'
    : MA_HOP_LE.has(maTuMayChu) ? (maTuMayChu as MaLoiAdmin) : 'loi_may_chu';
  if (loi === 'het_phien') clearAdminSessionToken();

  return {
    ok: false,
    loi,
    thongBao: (typeof res.data?.message === 'string' && res.data.message) || LOI_BAO[loi],
    ...(res.data?.chuaCauHinh ? { chuaCauHinh: true } : {}),
  };
}

/** Số liệu tổng quan: tổng hồ sơ, quẻ, số máy, người dùng, 7 ngày gần nhất, 5 nhật ký mới nhất */
export const layTongQuanAdmin = () => goiQuanTri<TongQuanAdmin>({ action: 'tong_quan' }, 60000);

/** Tất cả hồ sơ trên kho (không kèm ảnh), mới sửa xếp trước */
export const layDanhSachHoSoAdmin = () => goiQuanTri<HoSoAdminTomTat[]>({ action: 'danh_sach_ho_so' }, 60000);

/** Hồ sơ đầy đủ kèm 3 ảnh + các quẻ liên quan */
export const layChiTietHoSoAdmin = (dossierId: string) =>
  goiQuanTri<ChiTietHoSoAdmin>({ action: 'chi_tiet_ho_so', dossierId });

/** Sửa fullName, relation, gender, birthDate, birthHour, notes (có ghi nhật ký) */
export const suaHoSoAdmin = (dossierId: string, patch: PatchHoSoAdmin) =>
  goiQuanTri<KetQuaSuaHoSoAdmin>({ action: 'sua_ho_so', dossierId, patch: { ...patch } });

/** Xóa hồ sơ; chỉ gọi sau khi người dùng đã bấm xác nhận lần 2 */
export const xoaHoSoAdmin = (dossierId: string) =>
  goiQuanTri<{ daXoa: string }>({ action: 'xoa_ho_so', dossierId, xacNhanLan2: true });

/** Xóa một quẻ; chỉ gọi sau khi người dùng đã bấm xác nhận lần 2 */
export const xoaQueAdmin = (recordId: string) =>
  goiQuanTri<{ daXoa: string }>({ action: 'xoa_que', recordId, xacNhanLan2: true });

/** Nhật ký sửa/xóa gần nhất (mặc định 50, tối đa 200) */
export const layNhatKyAdmin = (gioiHan = 50) => goiQuanTri<NhatKyAdmin[]>({ action: 'nhat_ky', gioiHan });
