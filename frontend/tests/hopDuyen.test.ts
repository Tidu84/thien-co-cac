import { describe, it, expect } from 'vitest';
import { findIdealPartnerAdvice, moTaChenhTuoi, calculateLoveMatch } from '../services/loveMatchService';
import type { PersonLoveInput } from '../types';

const nguoi = (gender: 'nam' | 'nu', year: number): PersonLoveInput => ({
  name: 'Thử',
  gender,
  calendarMode: 'solar',
  day: 10,
  month: 10,
  year,
  isLeapMonth: false,
});

describe('Hợp duyên: chữ Hơn/Kém tuổi luôn đúng chiều', () => {
  it('sinh trước là Hơn tuổi, sinh sau là Kém tuổi, cùng năm là Bằng tuổi', () => {
    expect(moTaChenhTuoi(1975, 1984)).toBe('Hơn 9 tuổi');
    expect(moTaChenhTuoi(1976, 1984)).toBe('Hơn 8 tuổi');
    expect(moTaChenhTuoi(1996, 1984)).toBe('Kém 12 tuổi');
    expect(moTaChenhTuoi(1984, 1984)).toBe('Bằng tuổi');
  });

  it('mọi ứng viên gợi ý đều ghi đúng Hơn/Kém theo năm sinh (cả Nam và Nữ)', () => {
    for (const p1 of [nguoi('nam', 1984), nguoi('nu', 1995)]) {
      const kq = findIdealPartnerAdvice(p1);
      for (const c of kq.topCandidateYears) {
        expect(c.ageDiffText).toBe(moTaChenhTuoi(c.year, p1.year));
      }
    }
  });
});

describe('Hợp duyên: gợi ý Tuổi Vàng theo lẽ thường', () => {
  it('Nam 1984: Top 5 có ít nhất 4 tuổi Nữ kém hoặc bằng tuổi, không gợi ý Nữ hơn quá 2 tuổi', () => {
    const kq = findIdealPartnerAdvice(nguoi('nam', 1984));
    expect(kq.topCandidateYears).toHaveLength(5);
    const kemHoacBang = kq.topCandidateYears.filter((c) => c.year >= 1984);
    expect(kemHoacBang.length).toBeGreaterThanOrEqual(4);
    for (const c of kq.topCandidateYears) {
      expect(c.year).toBeGreaterThanOrEqual(1982);
      expect(c.year).toBeLessThanOrEqual(1996);
    }
  });

  it('Nữ 1995: Top 5 có ít nhất 4 tuổi Nam hơn hoặc bằng tuổi, không gợi ý Nam kém quá 2 tuổi', () => {
    const kq = findIdealPartnerAdvice(nguoi('nu', 1995));
    expect(kq.topCandidateYears).toHaveLength(5);
    const honHoacBang = kq.topCandidateYears.filter((c) => c.year <= 1995);
    expect(honHoacBang.length).toBeGreaterThanOrEqual(4);
    for (const c of kq.topCandidateYears) {
      expect(c.year).toBeGreaterThanOrEqual(1983);
      expect(c.year).toBeLessThanOrEqual(1997);
    }
  });

  it('không còn ngoặc lồng "))" trong tiêu đề Cung Phi và lý do', () => {
    for (let y = 1970; y <= 2005; y++) {
      const kq = calculateLoveMatch(nguoi('nam', 1984), nguoi('nu', y));
      expect(kq.factors.cungPhi.title).not.toContain('))');
    }
    for (const p1 of [nguoi('nam', 1984), nguoi('nu', 1995)]) {
      for (const c of findIdealPartnerAdvice(p1).topCandidateYears) {
        for (const r of c.reasons) expect(r).not.toContain('))');
      }
    }
  });
});
