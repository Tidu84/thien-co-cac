import { describe, it, expect, beforeEach } from 'vitest';
import {
  layGioHoangDao,
  chonHaiGioTotNhat,
  tinhQuanHeMenh,
  tinhNhipHomNay,
  tachNguHanh,
  taoKhoaNgay,
  luuQueHomNay,
  layQueHomNay,
  layQueHomQuaChuaCham,
  chamUngNghiemQue,
  chonCauHayTheoNgay,
} from '../services/nhipHangNgayService';
import { CAU_HAY_MOI_NGAY } from '../constants/cauHayMoiNgay';

// Giả lập localStorage gọn cho môi trường node của vitest
const makeStorage = () => {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
};

describe('Nhịp hằng ngày: giờ Hoàng Đạo, đối chiếu mệnh và mốc lịch âm', () => {
  it('tính đúng đủ 6 giờ Hoàng Đạo theo Địa Chi ngày', () => {
    const ty = layGioHoangDao('Giáp Tý').map((g) => g.chi);
    expect(ty).toEqual(['Tý', 'Sửu', 'Mão', 'Ngọ', 'Thân', 'Dậu']);

    const dan = layGioHoangDao('Bính Dần').map((g) => g.chi);
    expect(dan).toEqual(['Tý', 'Sửu', 'Thìn', 'Tỵ', 'Mùi', 'Tuất']);
  });

  it('ưu tiên chọn 2 khung giờ ban ngày còn sắp tới', () => {
    const tatCa = layGioHoangDao('Giáp Tý'); // Mão (5-7), Ngọ (11-13), Thân (15-17), Dậu (17-19)
    const sang8h = chonHaiGioTotNhat(tatCa, 8);
    expect(sang8h.map((g) => g.chi)).toEqual(['Ngọ', 'Thân']);
  });

  it('tách đúng Ngũ hành từ Nạp âm và tính đủ 5 quan hệ mệnh', () => {
    expect(tachNguHanh('Hải Trung Kim')).toBe('Kim');
    expect(tachNguHanh('Đại Hải Thủy')).toBe('Thủy');
    expect(tinhQuanHeMenh('Kim', 'Thủy')).toBe('ngay_sinh_menh');
    expect(tinhQuanHeMenh('Thủy', 'Thủy')).toBe('binh_hoa');
    expect(tinhQuanHeMenh('Mộc', 'Thủy')).toBe('menh_sinh_ngay');
    expect(tinhQuanHeMenh('Hỏa', 'Thủy')).toBe('menh_khac_ngay');
    expect(tinhQuanHeMenh('Thổ', 'Thủy')).toBe('ngay_khac_menh');
    expect(tinhQuanHeMenh('Thổ', undefined)).toBe('chua_co_menh');
  });

  it('nhận diện đúng Mùng 1, Rằm và Tiết khí Đông Chí', () => {
    // 17/02/2026 là Mùng 1 Tết Bính Ngọ
    const mung1 = tinhNhipHomNay(new Date(2026, 1, 17, 9, 0), { fullName: 'Lan', menhNguHanh: 'Hải Trung Kim' });
    expect(mung1.mocDacBiet?.loai).toBe('mung_mot');
    expect(mung1.tenNguoiDung).toBe('Lan');
    expect(mung1.haiGioTot).toHaveLength(2);

    // 03/03/2026 là Rằm tháng Giêng năm Bính Ngọ
    const ram = tinhNhipHomNay(new Date(2026, 2, 3, 9, 0));
    expect(ram.mocDacBiet?.loai).toBe('ram');

    // 22/12/2026 (hoặc 21/12/2026 tùy giờ) nằm quanh tiết Đông Chí
    const d21 = tinhNhipHomNay(new Date(2026, 11, 21, 9, 0));
    const d22 = tinhNhipHomNay(new Date(2026, 11, 22, 9, 0));
    const coDongChi =
      (d21.mocDacBiet?.loai === 'tiet_khi' && d21.mocDacBiet.nhan.includes('Đông Chí')) ||
      (d22.mocDacBiet?.loai === 'tiet_khi' && d22.mocDacBiet.nhan.includes('Đông Chí'));
    expect(coDongChi).toBe(true);
  });

  it('tờ lịch âm có đủ Can Chi năm/tháng/ngày, nạp âm ngày, tháng âm và tiết khí', () => {
    // 17/02/2026: Mùng 1 Tết Bính Ngọ, tháng Giêng
    const t = tinhNhipHomNay(new Date(2026, 1, 17, 9, 0)).toLich;
    expect(t.ngayDuong).toBe(17);
    expect(t.thangDuong).toBe(2);
    expect(t.ngayAm).toBe(1);
    expect(t.tenThangAm).toBe('Tháng Giêng');
    expect(t.canChiNam).toBe('Bính Ngọ');
    expect(t.canChiThang).toBe('Canh Dần');
    expect(t.canChiNgay.split(' ')).toHaveLength(2);
    expect(t.napAmNgay.length).toBeGreaterThan(0);
    expect(t.tietKhi.length).toBeGreaterThan(0);
    expect(typeof t.thangDu).toBe('boolean');
  });
});

describe('Câu hay mỗi ngày', () => {
  it('kho có khoảng 60 câu, đủ 4 nhóm, câu nào cũng có nguồn, không trùng, không chữ Hán', () => {
    expect(CAU_HAY_MOI_NGAY.length).toBeGreaterThanOrEqual(55);
    const nhom = new Set(CAU_HAY_MOI_NGAY.map((c) => c.nhom));
    expect([...nhom].sort()).toEqual(['Ca dao - Tục ngữ', 'Nho giáo', 'Phật giáo', 'Đạo giáo'].sort());
    for (const c of CAU_HAY_MOI_NGAY) {
      expect(c.noiDung.trim().length).toBeGreaterThan(0);
      expect(c.nguon.trim().length).toBeGreaterThan(0);
      expect(/[㐀-鿿豈-﫿]/.test(c.noiDung + c.nguon)).toBe(false);
    }
    expect(new Set(CAU_HAY_MOI_NGAY.map((c) => c.noiDung)).size).toBe(CAU_HAY_MOI_NGAY.length);
  });

  it('cùng một ngày luôn ra cùng một câu, dù mở lúc sáng hay tối', () => {
    const sang = tinhNhipHomNay(new Date(2026, 11, 22, 6, 0)).cauHayMoiNgay;
    const toi = tinhNhipHomNay(new Date(2026, 11, 22, 23, 30)).cauHayMoiNgay;
    expect(toi).toEqual(sang);
    expect(chonCauHayTheoNgay(new Date(2026, 11, 22, 12, 0))).toEqual(sang);
  });

  it('ngày kế tiếp sang câu khác và đi hết kho mới lặp lại', () => {
    const batDau = new Date(2026, 0, 1, 9, 0);
    const n = CAU_HAY_MOI_NGAY.length;
    const daGap = new Set<string>();
    for (let i = 0; i < n; i++) {
      const ngay = new Date(batDau.getFullYear(), batDau.getMonth(), batDau.getDate() + i, 9, 0);
      daGap.add(chonCauHayTheoNgay(ngay).noiDung);
    }
    expect(daGap.size).toBe(n);
  });
});

describe('Nhật ký quẻ Kim Quy hằng ngày và chấm ứng nghiệm hôm qua', () => {
  beforeEach(() => {
    const storage = makeStorage();
    (globalThis as any).localStorage = storage;
    (globalThis as any).window = { dispatchEvent: () => true };
  });

  it('lưu quẻ hôm nay và hiện câu hỏi chấm ứng nghiệm cho quẻ hôm qua rồi ẩn sau khi chấm', () => {
    const homQua = new Date(2026, 11, 20, 8, 30);
    const homNay = new Date(2026, 11, 21, 9, 0);

    luuQueHomNay(
      { soQue: 11, tenQue: 'Địa Thiên Thái', yNgan: 'Thông suốt, hanh thông', cauHoi: 'Hôm nay thế nào?' },
      homQua
    );

    expect(layQueHomNay(homNay)).toBeNull();
    const canCham = layQueHomQuaChuaCham(homNay);
    expect(canCham?.tenQue).toBe('Địa Thiên Thái');

    chamUngNghiemQue(taoKhoaNgay(homQua), 'co');
    expect(layQueHomQuaChuaCham(homNay)).toBeNull();

    luuQueHomNay(
      { soQue: 14, tenQue: 'Hỏa Thiên Đại Hữu', yNgan: 'Có lớn, đủ đầy', cauHoi: 'Công việc hôm nay?' },
      homNay
    );
    expect(layQueHomNay(homNay)?.tenQue).toBe('Hỏa Thiên Đại Hữu');
  });
});
