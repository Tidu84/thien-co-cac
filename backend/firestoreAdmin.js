// Đọc/sửa/xóa Firestore bằng tài khoản dịch vụ (service account) qua REST API của Google.
// Chỉ chạy ở máy chủ. Khóa nằm trong biến môi trường FIREBASE_SERVICE_ACCOUNT (nội dung file JSON
// tải từ Firebase Console, dán nguyên văn hoặc mã hóa base64). Không cần cài thêm gói npm.
// Tài khoản dịch vụ đi vòng qua firestore.rules, nên firestore.rules và ngăn "players" giữ nguyên.
import { createSign } from 'node:crypto';

const PHAM_VI = 'https://www.googleapis.com/auth/datastore';
const DIA_CHI_LAY_VE = 'https://oauth2.googleapis.com/token';

/** Lỗi khi máy chủ chưa có FIREBASE_SERVICE_ACCOUNT hoặc nội dung sai */
export class LoiChuaCauHinh extends Error {
  constructor(message) {
    super(message);
    this.name = 'LoiChuaCauHinh';
    this.chuaCauHinh = true;
  }
}

/** Lỗi khi Firestore trả về lỗi */
export class LoiFirestore extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'LoiFirestore';
    this.status = status;
  }
}

/** Đọc tài khoản dịch vụ từ biến môi trường (JSON thẳng hoặc base64 của JSON) */
export function docTaiKhoanDichVu(env = process.env) {
  const tho = (env.FIREBASE_SERVICE_ACCOUNT || '').trim();
  if (!tho) {
    throw new LoiChuaCauHinh('Máy chủ chưa có biến FIREBASE_SERVICE_ACCOUNT. Vào Vercel > Settings > Environment Variables để thêm.');
  }
  let json;
  try {
    json = JSON.parse(tho.startsWith('{') ? tho : Buffer.from(tho, 'base64').toString('utf8'));
  } catch {
    throw new LoiChuaCauHinh('Biến FIREBASE_SERVICE_ACCOUNT không đọc được. Dán lại nguyên nội dung file JSON tải từ Firebase.');
  }
  const privateKey = typeof json.private_key === 'string' ? json.private_key.replace(/\\n/g, '\n') : '';
  if (!json.client_email || !privateKey || !json.project_id) {
    throw new LoiChuaCauHinh('Biến FIREBASE_SERVICE_ACCOUNT thiếu client_email, private_key hoặc project_id.');
  }
  return { clientEmail: json.client_email, privateKey, projectId: json.project_id };
}

// ---------- Vé truy cập OAuth2 (giữ lại dùng tiếp đến gần hết hạn) ----------

let veTam = null; // { email, token, hetHanLuc }

function kyJwt(taiKhoan, nowGiay) {
  const b64 = (o) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64url');
  const dau = b64({ alg: 'RS256', typ: 'JWT' });
  const than = b64({ iss: taiKhoan.clientEmail, scope: PHAM_VI, aud: DIA_CHI_LAY_VE, iat: nowGiay, exp: nowGiay + 3600 });
  const ky = createSign('RSA-SHA256');
  ky.update(`${dau}.${than}`);
  return `${dau}.${than}.${ky.sign(taiKhoan.privateKey).toString('base64url')}`;
}

export async function layVeTruyCap(taiKhoan = docTaiKhoanDichVu()) {
  const now = Date.now();
  if (veTam && veTam.email === taiKhoan.clientEmail && veTam.hetHanLuc - 5 * 60 * 1000 > now) return veTam.token;

  let assertion;
  try {
    assertion = kyJwt(taiKhoan, Math.floor(now / 1000));
  } catch {
    throw new LoiChuaCauHinh('Khóa private_key trong FIREBASE_SERVICE_ACCOUNT không hợp lệ.');
  }
  const res = await fetch(DIA_CHI_LAY_VE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }).toString(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    if (res.status === 400 || res.status === 401) {
      throw new LoiChuaCauHinh('Google không nhận tài khoản dịch vụ này (khóa đã bị xóa hoặc sai dự án).');
    }
    throw new LoiFirestore(res.status || 502, 'Không lấy được vé truy cập Google.');
  }
  veTam = { email: taiKhoan.clientEmail, token: data.access_token, hetHanLuc: now + (Number(data.expires_in) || 3600) * 1000 };
  return veTam.token;
}

export function _xoaVeTam() { veTam = null; }

// ---------- Đổi kiểu dữ liệu Firestore <-> JavaScript ----------

export function tuGiaTriFirestore(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('referenceValue' in v) return v.referenceValue;
  if ('bytesValue' in v) return v.bytesValue;
  if ('geoPointValue' in v) return { lat: v.geoPointValue.latitude ?? 0, lng: v.geoPointValue.longitude ?? 0 };
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(tuGiaTriFirestore);
  if ('mapValue' in v) return tuTruongFirestore(v.mapValue.fields);
  return null;
}

export function tuTruongFirestore(fields) {
  const kq = {};
  for (const [k, v] of Object.entries(fields || {})) kq[k] = tuGiaTriFirestore(v);
  return kq;
}

export function sangGiaTriFirestore(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(sangGiaTriFirestore) } };
  if (typeof v === 'object') return { mapValue: { fields: sangTruongFirestore(v) } };
  return { stringValue: String(v) };
}

export function sangTruongFirestore(obj) {
  const kq = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (v !== undefined) kq[k] = sangGiaTriFirestore(v);
  }
  return kq;
}

/** Giấy tờ Firestore -> đối tượng thường; id luôn là mã giấy tờ thật (dùng để xem/sửa/xóa), kèm mốc tạo/sửa */
export function tuTaiLieu(doc) {
  return {
    ...tuTruongFirestore(doc.fields),
    id: decodeURIComponent(String(doc.name || '').split('/').pop()),
    _taoLuc: doc.createTime || null,
    _suaLuc: doc.updateTime || null,
  };
}

// ---------- Gọi REST ----------

const maHoaId = (id) => {
  if (typeof id !== 'string' || !id || id.length > 300 || id.includes('/') || id === '.' || id === '..') {
    throw new LoiFirestore(400, 'Mã giấy tờ không hợp lệ.');
  }
  return encodeURIComponent(id);
};

function goc(taiKhoan) {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(taiKhoan.projectId)}/databases/(default)/documents`;
}

async function goi(method, url, body, taiKhoan) {
  const token = await layVeTruyCap(taiKhoan);
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 404 && method === 'GET') return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      _xoaVeTam();
      throw new LoiChuaCauHinh('Tài khoản dịch vụ chưa được quyền đọc/ghi Firestore của dự án này.');
    }
    throw new LoiFirestore(res.status, data?.error?.message || `Firestore lỗi ${res.status}`);
  }
  return data;
}

/** Đọc một giấy tờ; không có thì trả null */
export async function layTaiLieu(boSuuTap, id, taiKhoan = docTaiKhoanDichVu()) {
  const data = await goi('GET', `${goc(taiKhoan)}/${boSuuTap}/${maHoaId(id)}`, undefined, taiKhoan);
  return data ? tuTaiLieu(data) : null;
}

/**
 * Liệt kê giấy tờ trong một ngăn, tự lật trang.
 * truong: chỉ lấy các trường này (nhẹ mạng, không kéo ảnh). sapXep: vd 'thoiGian desc'.
 */
export async function lietKeTaiLieu(boSuuTap, { truong, sapXep, gioiHan = 5000 } = {}, taiKhoan = docTaiKhoanDichVu()) {
  const ketQua = [];
  let pageToken = '';
  do {
    const q = new URLSearchParams();
    q.set('pageSize', String(Math.min(300, gioiHan - ketQua.length)));
    if (pageToken) q.set('pageToken', pageToken);
    if (sapXep) q.set('orderBy', sapXep);
    for (const t of truong || []) q.append('mask.fieldPaths', t);
    const data = await goi('GET', `${goc(taiKhoan)}/${boSuuTap}?${q.toString()}`, undefined, taiKhoan);
    for (const d of data?.documents || []) ketQua.push(tuTaiLieu(d));
    pageToken = data?.nextPageToken || '';
  } while (pageToken && ketQua.length < gioiHan);
  return ketQua;
}

/** Tìm giấy tờ có truong == giaTri */
export async function timTheoTruong(boSuuTap, truong, giaTri, { gioiHan = 500 } = {}, taiKhoan = docTaiKhoanDichVu()) {
  const data = await goi('POST', `${goc(taiKhoan)}:runQuery`, {
    structuredQuery: {
      from: [{ collectionId: boSuuTap }],
      where: { fieldFilter: { field: { fieldPath: truong }, op: 'EQUAL', value: sangGiaTriFirestore(giaTri) } },
      limit: gioiHan,
    },
  }, taiKhoan);
  return (Array.isArray(data) ? data : []).filter((r) => r.document).map((r) => tuTaiLieu(r.document));
}

/** Sửa một số trường của giấy tờ đã có (không tạo mới) */
export async function suaTaiLieu(boSuuTap, id, thayDoi, taiKhoan = docTaiKhoanDichVu()) {
  const q = new URLSearchParams();
  for (const k of Object.keys(thayDoi)) q.append('updateMask.fieldPaths', k);
  q.set('currentDocument.exists', 'true');
  const data = await goi('PATCH', `${goc(taiKhoan)}/${boSuuTap}/${maHoaId(id)}?${q.toString()}`, { fields: sangTruongFirestore(thayDoi) }, taiKhoan);
  return tuTaiLieu(data);
}

export async function xoaTaiLieu(boSuuTap, id, taiKhoan = docTaiKhoanDichVu()) {
  await goi('DELETE', `${goc(taiKhoan)}/${boSuuTap}/${maHoaId(id)}`, undefined, taiKhoan);
}

/** Tạo giấy tờ mới với mã tự sinh */
export async function taoTaiLieu(boSuuTap, duLieu, taiKhoan = docTaiKhoanDichVu()) {
  const data = await goi('POST', `${goc(taiKhoan)}/${boSuuTap}`, { fields: sangTruongFirestore(duLieu) }, taiKhoan);
  return tuTaiLieu(data);
}
