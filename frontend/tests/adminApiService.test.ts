import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false },
  CapacitorHttp: { post: vi.fn() },
}));
vi.mock('../services/firebaseService', () => ({ pushProfileToFirebaseAsync: vi.fn() }));

import {
  layTongQuanAdmin,
  layDanhSachHoSoAdmin,
  suaHoSoAdmin,
  xoaHoSoAdmin,
  xoaQueAdmin,
} from '../services/adminApiService';
import {
  luuAdminSessionToken,
  getAdminSessionToken,
  clearAdminSessionToken,
  logoutUser,
} from '../services/authService';

const traVe = (status: number, data: unknown) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: status >= 200 && status < 300, status, json: async () => data } as any);

describe('Vé phiên Admin trên máy', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as any).localStorage = {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => { store.set(k, String(v)); },
      removeItem: (k: string) => { store.delete(k); },
      clear: () => { store.clear(); },
    };
    (globalThis as any).window = { dispatchEvent: () => true };
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lưu vé còn hạn thì đọc được; hết hạn thì tự xóa', () => {
    luuAdminSessionToken('ve-1', Date.now() + 60_000);
    expect(getAdminSessionToken()).toBe('ve-1');
    luuAdminSessionToken('ve-2', Date.now() - 1);
    expect(getAdminSessionToken()).toBeNull();
    expect(localStorage.getItem('thien_co_cac_admin_phien_v1')).toBeNull();
  });

  it('đăng xuất thì xóa vé', () => {
    luuAdminSessionToken('ve-1', Date.now() + 60_000);
    logoutUser();
    expect(getAdminSessionToken()).toBeNull();
  });

  it('chưa có vé thì không gọi máy chủ, báo het_phien', async () => {
    clearAdminSessionToken();
    const fetchSpy = traVe(200, { ok: true, data: {} });
    const kq = await layTongQuanAdmin();
    expect(kq).toMatchObject({ ok: false, loi: 'het_phien' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('gửi kèm vé Bearer và đúng lệnh, trả về data', async () => {
    luuAdminSessionToken('ve-1', Date.now() + 60_000);
    const ds = [{ id: 'hs1', fullName: 'Lan', hasFace: true, hasPalm: false, hasBody: false, capNhatLuc: null }];
    const fetchSpy = traVe(200, { ok: true, data: ds });

    const kq = await layDanhSachHoSoAdmin();
    expect(kq).toEqual({ ok: true, data: ds });
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/quan-tri-du-lieu');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer ve-1');
    expect(JSON.parse(String(init.body))).toEqual({ action: 'danh_sach_ho_so' });
  });

  it('xóa hồ sơ/quẻ luôn gửi xacNhanLan2, sửa gửi đúng patch', async () => {
    luuAdminSessionToken('ve-1', Date.now() + 60_000);
    const fetchSpy = traVe(200, { ok: true, data: { daXoa: 'x' } });

    await xoaHoSoAdmin('hs1');
    await xoaQueAdmin('q1');
    await suaHoSoAdmin('hs1', { fullName: 'Lan Anh', gender: 'nu' });
    const than = fetchSpy.mock.calls.map((c) => JSON.parse(String((c[1] as RequestInit).body)));
    expect(than[0]).toEqual({ action: 'xoa_ho_so', dossierId: 'hs1', xacNhanLan2: true });
    expect(than[1]).toEqual({ action: 'xoa_que', recordId: 'q1', xacNhanLan2: true });
    expect(than[2]).toEqual({ action: 'sua_ho_so', dossierId: 'hs1', patch: { fullName: 'Lan Anh', gender: 'nu' } });
  });

  it('máy chủ báo 401 thì xóa vé trên máy và báo het_phien', async () => {
    luuAdminSessionToken('ve-1', Date.now() + 60_000);
    traVe(401, { ok: false, error: 'het_phien', message: 'Phiên hết hạn' });
    const kq = await layTongQuanAdmin();
    expect(kq).toMatchObject({ ok: false, loi: 'het_phien' });
    expect(getAdminSessionToken()).toBeNull();
  });

  it('máy chủ chưa nối Firebase thì báo chua_cau_hinh kèm lời rõ ràng', async () => {
    luuAdminSessionToken('ve-1', Date.now() + 60_000);
    traVe(503, { ok: false, error: 'chua_cau_hinh', message: 'Thiếu FIREBASE_SERVICE_ACCOUNT', chuaCauHinh: true });
    const kq = await layDanhSachHoSoAdmin();
    expect(kq).toEqual({ ok: false, loi: 'chua_cau_hinh', thongBao: 'Thiếu FIREBASE_SERVICE_ACCOUNT', chuaCauHinh: true });
    expect(getAdminSessionToken()).toBe('ve-1');
  });

  it('mất mạng thì báo loi_mang', async () => {
    luuAdminSessionToken('ve-1', Date.now() + 60_000);
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    const kq = await layTongQuanAdmin();
    expect(kq).toMatchObject({ ok: false, loi: 'loi_mang' });
  });
});
