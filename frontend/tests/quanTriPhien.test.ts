import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { kyVePhien, kiemVePhien, layVeTuDauThu, HAN_PHIEN_MS } from '../../backend/quanTriPhien.js';
import { xuLyQuanTriDuLieu, locPhanSua, hoSoTomTat } from '../../backend/quanTriDuLieu.js';
import { docTaiKhoanDichVu, sangTruongFirestore, tuTruongFirestore } from '../../backend/firestoreAdmin.js';

const envCu = { ...process.env };

describe('Vé phiên quản trị (HMAC-SHA256, hạn 2 giờ)', () => {
  beforeEach(() => {
    process.env.ADMIN_SESSION_SECRET = 'khoa-thu-nghiem-dai-hon-16-ky-tu';
  });
  afterEach(() => {
    process.env = { ...envCu };
  });

  it('vé vừa ký thì hợp lệ, hạn đúng 2 giờ', () => {
    const now = 1_800_000_000_000;
    const { token, expiresAt } = kyVePhien(now);
    expect(expiresAt).toBe(now + HAN_PHIEN_MS);
    expect(kiemVePhien(token, now + 1000)).toEqual({ hopLe: true, expiresAt });
  });

  it('quá 2 giờ thì báo hết hạn', () => {
    const now = 1_800_000_000_000;
    const { token } = kyVePhien(now);
    expect(kiemVePhien(token, now + HAN_PHIEN_MS + 1)).toEqual({ hopLe: false, lyDo: 'het_han' });
  });

  it('sửa nội dung vé hoặc đổi khóa ký thì vé không còn dùng được', () => {
    const { token } = kyVePhien();
    const [noiDung, chuKy] = token.split('.');
    const giaMao = Buffer.from(JSON.stringify({ sub: 'admin', exp: Date.now() + 10 * HAN_PHIEN_MS }), 'utf8').toString('base64url');
    expect(kiemVePhien(`${giaMao}.${chuKy}`)).toEqual({ hopLe: false, lyDo: 'sai_chu_ky' });

    process.env.ADMIN_SESSION_SECRET = 'mot-khoa-khac-hoan-toan-1234567';
    expect(kiemVePhien(`${noiDung}.${chuKy}`)).toEqual({ hopLe: false, lyDo: 'sai_chu_ky' });
  });

  it('vé trống hoặc sai dạng thì bị từ chối', () => {
    expect(kiemVePhien('')).toEqual({ hopLe: false, lyDo: 'thieu' });
    expect(kiemVePhien(undefined)).toEqual({ hopLe: false, lyDo: 'thieu' });
    expect(kiemVePhien('abc')).toEqual({ hopLe: false, lyDo: 'hong' });
  });

  it('chưa đặt ADMIN_SESSION_SECRET thì rút khóa từ ADMIN_PASSWORD, vẫn ký và kiểm được', () => {
    delete process.env.ADMIN_SESSION_SECRET;
    process.env.ADMIN_PASSWORD = 'mat-khau-thu';
    const { token } = kyVePhien();
    expect(kiemVePhien(token)).toMatchObject({ hopLe: true });
  });

  it('đọc vé từ đầu thư Authorization: Bearer', () => {
    expect(layVeTuDauThu({ authorization: 'Bearer abc.def' })).toBe('abc.def');
    expect(layVeTuDauThu({ authorization: 'Basic xyz' })).toBe('');
    expect(layVeTuDauThu({})).toBe('');
  });
});

describe('Lệnh dữ liệu quản trị (không cần mạng)', () => {
  beforeEach(() => {
    process.env.ADMIN_SESSION_SECRET = 'khoa-thu-nghiem-dai-hon-16-ky-tu';
  });
  afterEach(() => {
    process.env = { ...envCu };
  });

  it('không có vé hoặc vé sai thì trả 401 het_phien', async () => {
    const kq = await xuLyQuanTriDuLieu({ action: 'tong_quan' }, {});
    expect(kq.status).toBe(401);
    expect(kq.json).toMatchObject({ ok: false, error: 'het_phien' });

    const kq2 = await xuLyQuanTriDuLieu({ action: 'tong_quan' }, { authorization: 'Bearer gia.mao' });
    expect(kq2.status).toBe(401);
  });

  it('vé đúng nhưng máy chủ chưa có FIREBASE_SERVICE_ACCOUNT thì báo chuaCauHinh', async () => {
    delete process.env.FIREBASE_SERVICE_ACCOUNT;
    const { token } = kyVePhien();
    const kq = await xuLyQuanTriDuLieu({ action: 'danh_sach_ho_so' }, { authorization: `Bearer ${token}` });
    expect(kq.status).toBe(503);
    expect(kq.json).toMatchObject({ ok: false, error: 'chua_cau_hinh', chuaCauHinh: true });
  });

  it('xóa mà chưa xác nhận lần 2 thì không làm gì', async () => {
    const { token } = kyVePhien();
    const kq = await xuLyQuanTriDuLieu(
      { action: 'xoa_ho_so', dossierId: 'hs1' },
      { authorization: `Bearer ${token}` },
      { docTaiKhoan: () => ({ clientEmail: 'a@b', privateKey: 'x', projectId: 'p' }) }
    );
    expect(kq.status).toBe(400);
    expect(kq.json).toMatchObject({ error: 'can_xac_nhan' });
  });

  it('chỉ cho sửa 6 trường, kiểm ngày sinh và giới tính', () => {
    expect(locPhanSua({ fullName: '  Lan   Anh ', ownerUid: 'hack', faceImage: 'x' })).toEqual({ thayDoi: { fullName: 'Lan Anh' } });
    expect(locPhanSua({ birthDate: '1990-02-30' })).toHaveProperty('loi');
    expect(locPhanSua({ gender: 'khac' })).toHaveProperty('loi');
    expect(locPhanSua({ fullName: '   ' })).toHaveProperty('loi');
    expect(locPhanSua({ ownerUid: 'hack' })).toHaveProperty('loi');
    expect(locPhanSua({ birthDate: '', notes: 'ghi chú', gender: 'nu' })).toEqual({ thayDoi: { birthDate: '', notes: 'ghi chú', gender: 'nu' } });
  });

  it('danh sách hồ sơ không kèm ảnh, chỉ báo có ảnh hay không', () => {
    const gon = hoSoTomTat({ id: 'hs1', fullName: 'Lan', faceImage: 'data:...', palmCapturedAt: '2026-01-01', ownerUid: 'u', _suaLuc: '2026-12-23T00:00:00Z' });
    expect(gon).toMatchObject({ id: 'hs1', hasFace: true, hasPalm: true, hasBody: false, capNhatLuc: '2026-12-23T00:00:00Z' });
    expect(gon).not.toHaveProperty('faceImage');
    expect(gon).not.toHaveProperty('ownerUid');
  });

  it('đọc tài khoản dịch vụ dạng JSON hoặc base64, thiếu thì báo chuaCauHinh', () => {
    const json = JSON.stringify({ client_email: 'sa@p.iam', private_key: '-----BEGIN\\nabc', project_id: 'du-an' });
    expect(docTaiKhoanDichVu({ FIREBASE_SERVICE_ACCOUNT: json })).toEqual({ clientEmail: 'sa@p.iam', privateKey: '-----BEGIN\nabc', projectId: 'du-an' });
    expect(docTaiKhoanDichVu({ FIREBASE_SERVICE_ACCOUNT: Buffer.from(json).toString('base64') }).projectId).toBe('du-an');
    expect(() => docTaiKhoanDichVu({})).toThrow(/FIREBASE_SERVICE_ACCOUNT/);
  });

  it('đổi qua lại kiểu dữ liệu Firestore', () => {
    const goc = { ten: 'Lan', tuoi: 36, diem: 7.5, co: true, rong: null, ds: ['a', 1], con: { x: 'y' } };
    expect(tuTruongFirestore(sangTruongFirestore(goc))).toEqual(goc);
  });
});
