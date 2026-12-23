// Các lệnh của màn hình Quản trị: xem tổng quan, xem/sửa/xóa hồ sơ và quẻ của mọi người dùng.
// Dùng chung cho Vercel (api/quan-tri-du-lieu.mjs) và máy chủ chạy thử (server.js).
// Mỗi lần gọi đều phải có vé phiên hợp lệ (Authorization: Bearer <vé>).
import { kiemVePhien, layVeTuDauThu } from './quanTriPhien.js';
import {
  LoiChuaCauHinh,
  LoiFirestore,
  docTaiKhoanDichVu,
  layTaiLieu,
  lietKeTaiLieu,
  timTheoTruong,
  suaTaiLieu,
  xoaTaiLieu,
  taoTaiLieu,
} from './firestoreAdmin.js';

const HO_SO = 'dossiers';
const QUE = 'divination_records';
const NHAT_KY = 'admin_audit_logs';

const TRUONG_DANH_SACH = [
  'fullName', 'relation', 'gender', 'birthDate', 'birthHour', 'lunarDate', 'canChiYear', 'menhNguHanh',
  'notes', 'deviceId', 'userId', 'recordsCount', 'createdDate', 'lastUpdated',
  'faceCapturedAt', 'palmCapturedAt', 'bodyCapturedAt', 'faceVerdict', 'palmVerdict', 'bodyVerdict',
];

const loi = (status, error, message, them = {}) => ({ status, json: { ok: false, error, message, ...them } });
const xong = (data) => ({ status: 200, json: { ok: true, data } });

const ngayVN = (iso) => {
  const t = Date.parse(iso || '');
  return Number.isNaN(t) ? '' : new Date(t + 7 * 3600 * 1000).toISOString().slice(0, 10);
};

/** Hồ sơ gọn cho danh sách: bỏ ảnh, thay bằng hasFace/hasPalm/hasBody */
export function hoSoTomTat(d) {
  const {
    faceImage, palmImage, bodyImage, faceVerdict, palmVerdict, bodyVerdict, ownerUid,
    updatedAt, _taoLuc, _suaLuc, ...con
  } = d;
  return {
    ...con,
    hasFace: !!(faceImage || d.faceCapturedAt || faceVerdict),
    hasPalm: !!(palmImage || d.palmCapturedAt || palmVerdict),
    hasBody: !!(bodyImage || d.bodyCapturedAt || bodyVerdict),
    capNhatLuc: _suaLuc || null,
  };
}

/** Quẻ cho màn hình chi tiết: bỏ ảnh đính kèm cho nhẹ, chỉ báo có ảnh hay không */
export function queGon(r) {
  const { capturedImage, ownerUid, createdAt, _taoLuc, _suaLuc, ...con } = r;
  return { ...con, coAnh: !!capturedImage, taoLuc: _taoLuc || (typeof createdAt === 'string' ? createdAt : null) };
}

function nhatKyGon(n) {
  const { _taoLuc, _suaLuc, ...con } = n;
  return con;
}

const laNgayHopLe = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return y >= 1900 && t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
};

/**
 * Lọc phần sửa: chỉ nhận fullName, relation, gender, birthDate, birthHour, notes.
 * Trả về { thayDoi } hoặc { loi: 'lời báo' }.
 */
export function locPhanSua(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return { loi: 'Thiếu nội dung cần sửa.' };
  const thayDoi = {};
  const chu = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : null);

  if ('fullName' in patch) {
    const v = chu(patch.fullName, 80);
    if (!v) return { loi: 'Họ tên không được để trống.' };
    thayDoi.fullName = v;
  }
  if ('relation' in patch) {
    const v = chu(patch.relation, 40);
    if (v === null) return { loi: 'Quan hệ không hợp lệ.' };
    thayDoi.relation = v;
  }
  if ('gender' in patch) {
    if (patch.gender !== 'nam' && patch.gender !== 'nu') return { loi: 'Giới tính chỉ nhận "nam" hoặc "nu".' };
    thayDoi.gender = patch.gender;
  }
  if ('birthDate' in patch) {
    const v = typeof patch.birthDate === 'string' ? patch.birthDate.trim() : null;
    if (v === null || (v !== '' && !laNgayHopLe(v))) return { loi: 'Ngày sinh phải có dạng YYYY-MM-DD.' };
    thayDoi.birthDate = v;
  }
  if ('birthHour' in patch) {
    const v = chu(patch.birthHour, 40);
    if (v === null) return { loi: 'Giờ sinh không hợp lệ.' };
    thayDoi.birthHour = v;
  }
  if ('notes' in patch) {
    if (typeof patch.notes !== 'string') return { loi: 'Ghi chú không hợp lệ.' };
    thayDoi.notes = patch.notes.trim().slice(0, 2000);
  }
  if (Object.keys(thayDoi).length === 0) return { loi: 'Không có trường nào được phép sửa.' };
  return { thayDoi };
}

async function ghiNhatKy(taiKhoan, muc) {
  try {
    await taoTaiLieu(NHAT_KY, { thoiGian: new Date(), nguon: 'app', ...muc }, taiKhoan);
  } catch (e) {
    console.warn('[quan-tri] Không ghi được nhật ký:', e?.message || e);
  }
}

// ---------- Từng lệnh ----------

async function tongQuan(taiKhoan) {
  const [hoSo, que, nhatKy] = await Promise.all([
    lietKeTaiLieu(HO_SO, { truong: ['deviceId', 'userId'] }, taiKhoan),
    lietKeTaiLieu(QUE, { truong: ['deviceId', 'userId', 'type'], gioiHan: 20000 }, taiKhoan),
    lietKeTaiLieu(NHAT_KY, { sapXep: 'thoiGian desc', gioiHan: 5 }, taiKhoan),
  ]);

  const may = new Set();
  const nguoiDung = new Set();
  for (const x of [...hoSo, ...que]) {
    if (x.deviceId) may.add(x.deviceId);
    if (x.userId && x.userId !== 'guest') nguoiDung.add(x.userId);
  }

  const queTheoLoai = {};
  for (const r of que) {
    const loai = r.type || 'khac';
    queTheoLoai[loai] = (queTheoLoai[loai] || 0) + 1;
  }

  const thongKe7Ngay = [];
  const bangNgay = new Map();
  for (let i = 6; i >= 0; i--) {
    const ngay = ngayVN(new Date(Date.now() - i * 86400000).toISOString());
    const muc = { ngay, soQue: 0, soHoSoCapNhat: 0 };
    thongKe7Ngay.push(muc);
    bangNgay.set(ngay, muc);
  }
  for (const r of que) {
    const muc = bangNgay.get(ngayVN(r._taoLuc));
    if (muc) muc.soQue++;
  }
  for (const d of hoSo) {
    const muc = bangNgay.get(ngayVN(d._suaLuc));
    if (muc) muc.soHoSoCapNhat++;
  }

  return xong({
    tongHoSo: hoSo.length,
    tongQue: que.length,
    soMay: may.size,
    soNguoiDung: nguoiDung.size,
    queTheoLoai,
    thongKe7Ngay,
    nhatKyMoiNhat: nhatKy.map(nhatKyGon),
  });
}

async function danhSachHoSo(taiKhoan) {
  const ds = await lietKeTaiLieu(HO_SO, { truong: TRUONG_DANH_SACH }, taiKhoan);
  ds.sort((a, b) => String(b._suaLuc || '').localeCompare(String(a._suaLuc || '')));
  return xong(ds.map(hoSoTomTat));
}

async function chiTietHoSo(taiKhoan, dossierId) {
  const d = await layTaiLieu(HO_SO, dossierId, taiKhoan);
  if (!d) return loi(404, 'khong_tim_thay', 'Không tìm thấy hồ sơ này (có thể đã bị xóa).');

  const [theoMa, theoTen] = await Promise.all([
    timTheoTruong(QUE, 'dossierId', dossierId, {}, taiKhoan),
    d.fullName ? timTheoTruong(QUE, 'personName', d.fullName, {}, taiKhoan) : Promise.resolve([]),
  ]);
  // Quẻ chỉ ghi tên người: chỉ nhận khi cùng máy hoặc cùng tài khoản với hồ sơ, tránh lẫn người trùng tên
  const cungChu = (r) =>
    (d.deviceId && r.deviceId === d.deviceId) || (d.userId && d.userId !== 'guest' && r.userId === d.userId);
  const gop = new Map();
  for (const r of theoMa) gop.set(r.id, r);
  for (const r of theoTen) if (cungChu(r)) gop.set(r.id, r);
  const cacQue = [...gop.values()]
    .sort((a, b) => String(b._taoLuc || '').localeCompare(String(a._taoLuc || '')))
    .map(queGon);

  const { ownerUid, updatedAt, _taoLuc, _suaLuc, ...hoSo } = d;
  return xong({ hoSo: { ...hoSoTomTat(d), ...hoSo, capNhatLuc: _suaLuc || null }, cacQue });
}

async function suaHoSo(taiKhoan, dossierId, patch) {
  const loc = locPhanSua(patch);
  if (loc.loi) return loi(400, 'du_lieu_sai', loc.loi);
  const cu = await layTaiLieu(HO_SO, dossierId, taiKhoan);
  if (!cu) return loi(404, 'khong_tim_thay', 'Không tìm thấy hồ sơ này (có thể đã bị xóa).');

  const thayDoi = { ...loc.thayDoi };
  // Đổi ngày sinh thì xóa các phần tính từ ngày sinh cũ để app tự tính lại, khỏi lệch
  if ('birthDate' in thayDoi && thayDoi.birthDate !== (cu.birthDate || '')) {
    thayDoi.lunarDate = '';
    thayDoi.canChiYear = '';
    thayDoi.menhNguHanh = '';
  }
  const banGhiThayDoi = {};
  for (const [k, v] of Object.entries(thayDoi)) {
    if ((cu[k] ?? '') !== v) banGhiThayDoi[k] = { truoc: cu[k] ?? null, sau: v };
  }
  if (Object.keys(banGhiThayDoi).length === 0) {
    return xong({ hoSo: hoSoTomTat(cu), khongDoi: true });
  }

  const sau = await suaTaiLieu(HO_SO, dossierId, {
    ...thayDoi,
    lastUpdated: new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
    updatedAt: new Date(),
  }, taiKhoan);
  await ghiNhatKy(taiKhoan, {
    hanhDong: 'sua_ho_so', boSuuTap: HO_SO, doiTuongId: dossierId,
    tenHoSo: sau.fullName || cu.fullName || '', thayDoi: banGhiThayDoi,
  });
  return xong({ hoSo: hoSoTomTat(sau), khongDoi: false });
}

async function xoaHoSo(taiKhoan, dossierId, xacNhanLan2) {
  if (xacNhanLan2 !== true) return loi(400, 'can_xac_nhan', 'Cần xác nhận lần 2 trước khi xóa hồ sơ.');
  const cu = await layTaiLieu(HO_SO, dossierId, taiKhoan);
  if (!cu) return loi(404, 'khong_tim_thay', 'Không tìm thấy hồ sơ này (có thể đã bị xóa).');
  await xoaTaiLieu(HO_SO, dossierId, taiKhoan);
  await ghiNhatKy(taiKhoan, {
    hanhDong: 'xoa_ho_so', boSuuTap: HO_SO, doiTuongId: dossierId,
    tenHoSo: cu.fullName || '', thayDoi: null,
  });
  return xong({ daXoa: dossierId });
}

async function xoaQue(taiKhoan, recordId, xacNhanLan2) {
  if (xacNhanLan2 !== true) return loi(400, 'can_xac_nhan', 'Cần xác nhận lần 2 trước khi xóa quẻ.');
  const cu = await layTaiLieu(QUE, recordId, taiKhoan);
  if (!cu) return loi(404, 'khong_tim_thay', 'Không tìm thấy quẻ này (có thể đã bị xóa).');
  await xoaTaiLieu(QUE, recordId, taiKhoan);
  await ghiNhatKy(taiKhoan, {
    hanhDong: 'xoa_que', boSuuTap: QUE, doiTuongId: recordId,
    tenHoSo: cu.personName || '', thayDoi: { tieuDe: { truoc: cu.title || '', sau: null } },
  });
  return xong({ daXoa: recordId });
}

async function nhatKy(taiKhoan, gioiHan) {
  const n = Math.min(Math.max(Number(gioiHan) || 50, 1), 200);
  const ds = await lietKeTaiLieu(NHAT_KY, { sapXep: 'thoiGian desc', gioiHan: n }, taiKhoan);
  return xong(ds.map(nhatKyGon));
}

const laMa = (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 300 && !v.includes('/');

/**
 * Xử lý một yêu cầu. Trả về { status, json } để Vercel hoặc Express gửi đi.
 * than: { action, dossierId?, recordId?, patch?, xacNhanLan2?, gioiHan? }
 * @param {any} than
 * @param {any} headers
 * @param {{ docTaiKhoan?: () => any }} [deps] chỉ dùng khi kiểm thử
 */
export async function xuLyQuanTriDuLieu(than, headers, deps = {}) {
  const ve = kiemVePhien(layVeTuDauThu(headers));
  if (!ve.hopLe) {
    return loi(401, 'het_phien', 'Phiên quản trị đã hết hạn hoặc không hợp lệ, anh đăng nhập lại nhé.', { lyDo: ve.lyDo });
  }

  const { action, dossierId, recordId, patch, xacNhanLan2, gioiHan } = than || {};
  try {
    const taiKhoan = (deps.docTaiKhoan || docTaiKhoanDichVu)();
    switch (action) {
      case 'tong_quan':
        return await tongQuan(taiKhoan);
      case 'danh_sach_ho_so':
        return await danhSachHoSo(taiKhoan);
      case 'chi_tiet_ho_so':
        if (!laMa(dossierId)) return loi(400, 'du_lieu_sai', 'Thiếu mã hồ sơ.');
        return await chiTietHoSo(taiKhoan, dossierId);
      case 'sua_ho_so':
        if (!laMa(dossierId)) return loi(400, 'du_lieu_sai', 'Thiếu mã hồ sơ.');
        return await suaHoSo(taiKhoan, dossierId, patch);
      case 'xoa_ho_so':
        if (!laMa(dossierId)) return loi(400, 'du_lieu_sai', 'Thiếu mã hồ sơ.');
        return await xoaHoSo(taiKhoan, dossierId, xacNhanLan2);
      case 'xoa_que':
        if (!laMa(recordId)) return loi(400, 'du_lieu_sai', 'Thiếu mã quẻ.');
        return await xoaQue(taiKhoan, recordId, xacNhanLan2);
      case 'nhat_ky':
        return await nhatKy(taiKhoan, gioiHan);
      default:
        return loi(400, 'du_lieu_sai', 'Lệnh không hợp lệ.');
    }
  } catch (e) {
    if (e instanceof LoiChuaCauHinh || e?.chuaCauHinh) {
      return loi(503, 'chua_cau_hinh', e.message, { chuaCauHinh: true });
    }
    if (e instanceof LoiFirestore && e.status === 400) {
      return loi(400, 'du_lieu_sai', e.message);
    }
    console.error('[quan-tri-du-lieu] Lỗi:', e?.message || e);
    return loi(502, 'loi_may_chu', 'Kho dữ liệu đang trục trặc, anh thử lại sau ít phút.');
  }
}
