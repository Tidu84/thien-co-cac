import { describe, it, expect, beforeEach } from 'vitest';

const kho = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (kho.has(k) ? kho.get(k)! : null),
  setItem: (k: string, v: string) => { kho.set(k, String(v)); },
  removeItem: (k: string) => { kho.delete(k); },
};

const auth = await import('../services/authService');

describe('Mã máy', () => {
  beforeEach(() => kho.clear());
  it('tạo mã dạng TCC-XXXX-XXXX và giữ nguyên ở lần sau', () => {
    const a = auth.getOrCreateDeviceId();
    expect(a).toMatch(/^TCC-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
    expect(auth.getOrCreateDeviceId()).toBe(a);
  });
  it('máy đã có mã cũ thì giữ mã cũ', () => {
    kho.set('thien_co_cac_device_id', 'dev_abc_123');
    expect(auth.getOrCreateDeviceId()).toBe('dev_abc_123');
  });
});

describe('Mật khẩu', () => {
  it('băm rồi kiểm đúng/sai', async () => {
    const b = await auth.taoBanBamMatKhau('mat-khau-thu');
    expect(b.startsWith('pbkdf2$')).toBe(true);
    expect(b).not.toContain('mat-khau-thu');
    expect((await auth.kiemMatKhau('mat-khau-thu', b)).dung).toBe(true);
    expect((await auth.kiemMatKhau('sai', b)).dung).toBe(false);
  });
  it('không có mật khẩu lưu thì không cho vào', async () => {
    expect((await auth.kiemMatKhau('gi-cung-duoc', null)).dung).toBe(false);
  });
  it('bản cũ base64 vẫn nhận và báo cần đổi', async () => {
    const r = await auth.kiemMatKhau('abc123', btoa('abc123'));
    expect(r).toEqual({ dung: true, canDoi: true });
  });
});
