import { describe, it, expect, beforeEach } from 'vitest';
import {
  kiemTraDuLieuDaiTongLuan,
  docBaiDaiTongLuanDaLuu,
  luuBaiDaiTongLuan,
  taoDauVanTayDaiTongLuan,
} from '../services/masterSynthesisService';
import { UserDossier } from '../types';

const hoSoDu: UserDossier = {
  id: 'hs1',
  fullName: 'Lan',
  birthDate: '1990-05-17',
  birthHour: 'Thìn (07h00 - 09h00)',
  faceImage: 'data:image/jpeg;base64,abc',
  palmImage: 'data:image/jpeg;base64,def',
  bodyImage: 'data:image/jpeg;base64,ghi',
  createdDate: '2026-01-01',
  lastUpdated: '2026-01-01',
};

describe('Kiểm tra đủ dữ liệu trước khi mở Đại Tổng Luận', () => {
  it('đủ 5 mục thì được mở', () => {
    const kq = kiemTraDuLieuDaiTongLuan(hoSoDu);
    expect(kq.duDieuKien).toBe(true);
    expect(kq.daHoanThanh).toBe(5);
    expect(kq.tongSoMuc).toBe(5);
    expect(kq.thieu).toHaveLength(0);
    expect(kq.cacMuc.map((m) => m.muc)).toEqual(['ngay_sinh', 'gio_sinh', 'tuong_mat', 'chi_tay', 'toan_than']);
  });

  it('chưa có hồ sơ thì thiếu cả 5 mục', () => {
    for (const hs of [null, undefined]) {
      const kq = kiemTraDuLieuDaiTongLuan(hs);
      expect(kq.duDieuKien).toBe(false);
      expect(kq.daHoanThanh).toBe(0);
      expect(kq.thieu).toHaveLength(5);
    }
  });

  it('báo đúng mục thiếu và màn hình cần mở để bổ sung', () => {
    const kq = kiemTraDuLieuDaiTongLuan({ ...hoSoDu, birthHour: '  ', palmImage: undefined, bodyImage: '' });
    expect(kq.duDieuKien).toBe(false);
    expect(kq.daHoanThanh).toBe(2);
    expect(kq.thieu.map((m) => [m.muc, m.manHinh])).toEqual([
      ['gio_sinh', 'ho_so'],
      ['chi_tay', 'palm'],
      ['toan_than', 'body'],
    ]);
    expect(kq.thieu.every((m) => m.nhan.length > 0 && m.moTa.length > 0 && !m.daCo)).toBe(true);
  });

  it('ngày sinh sai dạng hoặc không có thật thì coi như thiếu', () => {
    for (const ngay of ['17/05/1990', '1990-02-30', '1990-13-01', '', 'abc']) {
      const kq = kiemTraDuLieuDaiTongLuan({ ...hoSoDu, birthDate: ngay });
      expect(kq.thieu.map((m) => m.muc)).toEqual(['ngay_sinh']);
      expect(kq.thieu[0].manHinh).toBe('ho_so');
    }
  });
});

describe('Lưu bài Đại Tổng Luận: hồ sơ không đổi thì không luận lại', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as any).localStorage = {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => { store.set(k, String(v)); },
      removeItem: (k: string) => { store.delete(k); },
      clear: () => { store.clear(); },
    };
  });

  it('mở lại khi hồ sơ không đổi thì lấy đúng bài đã lưu', () => {
    expect(docBaiDaiTongLuanDaLuu(hoSoDu)).toBeNull();
    luuBaiDaiTongLuan(hoSoDu, 'Bài luận của Lan');
    expect(docBaiDaiTongLuanDaLuu({ ...hoSoDu })?.baiLuan).toBe('Bài luận của Lan');
  });

  it('đổi giờ sinh hoặc chụp ảnh mới thì bài cũ không còn dùng', () => {
    luuBaiDaiTongLuan(hoSoDu, 'Bài luận của Lan');
    expect(docBaiDaiTongLuanDaLuu({ ...hoSoDu, birthHour: 'Tý (23h00 - 01h00)' })).toBeNull();
    expect(docBaiDaiTongLuanDaLuu({ ...hoSoDu, palmImage: 'data:image/jpeg;base64,anhMoi' })).toBeNull();
    expect(docBaiDaiTongLuanDaLuu({ ...hoSoDu, faceCapturedAt: '2026-12-22T09:00:00' })).toBeNull();
  });

  it('mỗi hồ sơ một bài riêng và dấu vân tay ổn định', () => {
    const minh = { ...hoSoDu, id: 'hs2', fullName: 'Minh' };
    luuBaiDaiTongLuan(hoSoDu, 'Bài của Lan');
    luuBaiDaiTongLuan(minh, 'Bài của Minh');
    expect(docBaiDaiTongLuanDaLuu(hoSoDu)?.baiLuan).toBe('Bài của Lan');
    expect(docBaiDaiTongLuanDaLuu(minh)?.baiLuan).toBe('Bài của Minh');
    expect(taoDauVanTayDaiTongLuan(hoSoDu)).toBe(taoDauVanTayDaiTongLuan({ ...hoSoDu }));
  });
});
