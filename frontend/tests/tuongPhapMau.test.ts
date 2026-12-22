import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { PALM_PATTERNS, BODY_PATTERNS, palmImageFor } from '../constants/palmSampleData';

const publicDir = path.resolve(import.meta.dirname, '..', 'public');

describe('Bộ hình mẫu Chỉ tay (Trái/Phải) và 8 mẫu Dáng người', () => {
  it('12 mẫu chỉ tay đúng chiều giải phẫu: tay trái giữ gốc ngón cái bên trái, tay phải lật ngang sang bên phải', () => {
    expect(PALM_PATTERNS).toHaveLength(12);
    for (const p of PALM_PATTERNS) {
      const leftSvg = decodeURIComponent(palmImageFor(p, 'left').replace('data:image/svg+xml;charset=utf-8,', ''));
      const rightSvg = decodeURIComponent(palmImageFor(p, 'right').replace('data:image/svg+xml;charset=utf-8,', ''));

      expect(leftSvg).toContain('viewBox="0 0 540 540"');
      expect(leftSvg).toContain('Lòng bàn tay trái');
      expect(leftSvg).toContain('<g transform="">');

      expect(rightSvg).toContain('viewBox="0 0 540 540"');
      expect(rightSvg).toContain('Lòng bàn tay phải');
      expect(rightSvg).toContain('translate(540 0) scale(-1 1)');
    }
  });

  it('đủ 4 tranh bàn tay gốc và 8 tranh dáng người mực nho màu nước trong public/assets', () => {
    for (const f of ['tay_nen_chuan.jpg', 'tay_nen_vuong.jpg', 'tay_nen_cai_bay.jpg', 'tay_nen_thon.jpg']) {
      const full = path.join(publicDir, 'assets', f);
      expect(fs.existsSync(full), `Thiếu file ${f}`).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(10_000);
    }

    expect(BODY_PATTERNS).toHaveLength(8);
    for (const b of BODY_PATTERNS) {
      expect(b.svgImage).toMatch(/^\/assets\/tuong_than_[a-z_]+\.jpg$/);
      const full = path.join(publicDir, b.svgImage.replace(/^\//, ''));
      expect(fs.existsSync(full), `Thiếu file ${b.svgImage}`).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(15_000);
      expect(b.analysisDetail).toContain('[PHAN_LOAI]');
      expect(b.analysisDetail).toContain('[DAC_DIEM]');
      expect(b.analysisDetail).toContain('[LUAN_BAN]');
      expect(b.analysisDetail).toContain('[LOI_KHUYEN]');
    }
  });
});
