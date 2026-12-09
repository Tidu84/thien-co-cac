// Kiểm thử tự động cho phần tính toán (không gọi máy luận, không cần mạng).
// Chạy: npm test (trong thư mục frontend).
import { describe, expect, it } from 'vitest';
import { convertSolar2Lunar, convertLunar2Solar } from '../services/lunarCalendar';
import { calculateCungPhi } from '../services/loveMatchService';
import { calculateLifePathNumber } from '../services/numerologyService';
import { calculateTuViChart } from '../services/tuviEngine';
import { giongTheoNguoiXem, gioiNguoiXem } from '../services/giongThay';

describe('Lịch âm (múi giờ Việt Nam)', () => {
  // Ngày mùng 1 Tết theo lịch Việt Nam đã công bố.
  const tet: Array<[number, number, number]> = [
    [22, 1, 2023], [10, 2, 2024], [29, 1, 2025], [17, 2, 2026],
  ];
  it('tháng nhuận: năm 2023 nhuận tháng 2, năm 2025 nhuận tháng 6', () => {
    // 22/3/2023 là mùng 1 tháng 2 nhuận; 25/7/2025 là mùng 1 tháng 6 nhuận.
    expect(convertSolar2Lunar(22, 3, 2023, 7)).toMatchObject({ lunarDay: 1, lunarMonth: 2, isLeap: true });
    expect(convertSolar2Lunar(25, 7, 2025, 7)).toMatchObject({ lunarDay: 1, lunarMonth: 6, isLeap: true });
    // Tháng sau tháng nhuận phải lùi lại đúng một tháng.
    expect(convertSolar2Lunar(21, 3, 2023, 7)).toMatchObject({ lunarDay: 30, lunarMonth: 2, isLeap: false });
    expect(convertSolar2Lunar(20, 4, 2023, 7)).toMatchObject({ lunarDay: 1, lunarMonth: 3, isLeap: false });
    expect(convertSolar2Lunar(23, 8, 2025, 7)).toMatchObject({ lunarDay: 1, lunarMonth: 7, isLeap: false });
    expect(() => convertLunar2Solar(1, 3, 2023, true, 7)).toThrow();
  });

  it.each(tet)('%i/%i/%i là mùng 1 tháng Giêng', (d, m, y) => {
    const am = convertSolar2Lunar(d, m, y, 7);
    expect([am.lunarDay, am.lunarMonth, am.lunarYear]).toEqual([1, 1, y]);
  });

  it('đổi qua đổi lại âm dương ra đúng ngày cũ (mỗi ngày trong 2019 đến 2026)', () => {
    const ngay: Array<[number, number, number]> = [];
    for (let t = Date.UTC(2019, 0, 1); t <= Date.UTC(2026, 11, 31); t += 86400000) {
      const x = new Date(t); ngay.push([x.getUTCDate(), x.getUTCMonth() + 1, x.getUTCFullYear()]);
    }
    for (const [d, m, y] of [[15, 8, 1990], [1, 1, 2000], [29, 2, 2028], ...ngay]) {
      const am = convertSolar2Lunar(d, m, y, 7);
      const duong = convertLunar2Solar(am.lunarDay, am.lunarMonth, am.lunarYear, am.isLeap, 7);
      expect([duong.day, duong.month, duong.year]).toEqual([d, m, y]);
    }
  });
});

describe('Cung phi theo năm sinh âm lịch', () => {
  it.each([
    [1984, 'nam', 'Đoài'], [1984, 'nu', 'Cấn'],
    [1990, 'nam', 'Khảm'], [1990, 'nu', 'Cấn'],
    [2000, 'nam', 'Ly'], [2000, 'nu', 'Càn'],
    [2005, 'nam', 'Tốn'], [2005, 'nu', 'Khôn'],
  ] as const)('%i %s là %s', (nam, gioi, cung) => {
    expect(calculateCungPhi(nam, gioi).cung).toContain(cung);
  });
});

describe('Thần số học', () => {
  it('cộng dồn ngày sinh ra con số chủ đạo', () => {
    // 25/12/1990: 2+5+1+2+1+9+9+0 = 29 → 11 (số kép giữ nguyên)
    expect(calculateLifePathNumber(25, 12, 1990).number).toBe(11);
    // 1/1/2000: 1+1+2 = 4
    expect(calculateLifePathNumber(1, 1, 2000).number).toBe(4);
  });
});

describe('Lá số Tử Vi', () => {
  const viTri = (chart: ReturnType<typeof calculateTuViChart>, sao: string) =>
    chart.palaces.find(p => p.stars.some(s => s.startsWith(sao)))?.branchIndex;

  it('Thiên Phủ luôn đối xứng với Tử Vi qua trục Dần Thân', () => {
    for (let thang = 1; thang <= 12; thang++) {
      for (const ngay of [1, 9, 17, 25]) {
        const chart = calculateTuViChart({ calendarType: 'lunar', day: ngay, month: thang, year: 1990, birthHour: 3, gender: 'nam' });
        const tuVi = viTri(chart, 'Tử Vi');
        const thienPhu = viTri(chart, 'Thiên Phủ');
        expect(tuVi).toBeDefined();
        expect(thienPhu).toBe((4 - tuVi! + 12) % 12);
      }
    }
  });

  it('có đủ 12 cung, mỗi cung một địa chi', () => {
    const chart = calculateTuViChart({ calendarType: 'solar', day: 15, month: 8, year: 1990, birthHour: 5, gender: 'nu' });
    expect(chart.palaces).toHaveLength(12);
    expect(new Set(chart.palaces.map(p => p.branchIndex)).size).toBe(12);
  });
});

describe('Giọng đọc theo người xem', () => {
  it('người xem nam thì giọng nữ, nữ hoặc chưa rõ thì giọng nam', () => {
    expect(giongTheoNguoiXem('nam')).toBe('female');
    expect(giongTheoNguoiXem('nu')).toBe('male');
    expect(giongTheoNguoiXem(null)).toBe('male');
  });
  it('hiểu các cách ghi giới tính thường gặp', () => {
    expect(gioiNguoiXem('Nữ')).toBe('nu');
    expect(gioiNguoiXem('male')).toBe('nam');
    expect(gioiNguoiXem(null)).toBeNull();
  });
});
