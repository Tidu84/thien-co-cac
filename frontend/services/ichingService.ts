import { IChingLine } from '../types';

/**
 * Tra số quẻ Kinh Dịch (thứ tự Văn Vương) từ 6 hào.
 * Hào được đọc từ dưới lên: hào 1–3 là quẻ hạ (nội quái), hào 4–6 là quẻ thượng (ngoại quái).
 * Mã quẻ đơn = hào dưới ×1 + hào giữa ×2 + hào trên ×4 (dương = 1, âm = 0):
 * Khôn 0, Chấn 1, Khảm 2, Đoài 3, Cấn 4, Ly 5, Tốn 6, Càn 7.
 */
export const TRIGRAM_NAMES = ['Khôn', 'Chấn', 'Khảm', 'Đoài', 'Cấn', 'Ly', 'Tốn', 'Càn'];

// KING_WEN[thượng][hạ], theo mã quẻ đơn ở trên
const KING_WEN: number[][] = [
  /* thượng Khôn */ [2, 24, 7, 19, 15, 36, 46, 11],
  /* thượng Chấn */ [16, 51, 40, 54, 62, 55, 32, 34],
  /* thượng Khảm */ [8, 3, 29, 60, 39, 63, 48, 5],
  /* thượng Đoài */ [45, 17, 47, 58, 31, 49, 28, 43],
  /* thượng Cấn */ [23, 27, 4, 41, 52, 22, 18, 26],
  /* thượng Ly   */ [35, 21, 64, 38, 56, 30, 50, 14],
  /* thượng Tốn  */ [20, 42, 59, 61, 53, 37, 57, 9],
  /* thượng Càn  */ [12, 25, 6, 10, 33, 13, 44, 1],
];

const trigramCode = (yang: boolean[]) => (yang[0] ? 1 : 0) + (yang[1] ? 2 : 0) + (yang[2] ? 4 : 0);

/** yangFromBottom: 6 giá trị dương/âm, phần tử 0 là hào sơ (dưới cùng). */
export function hexagramNumberFromYang(yangFromBottom: boolean[]): number {
  if (yangFromBottom.length !== 6) throw new Error('Quẻ Kinh Dịch cần đủ 6 hào.');
  const lower = trigramCode(yangFromBottom.slice(0, 3));
  const upper = trigramCode(yangFromBottom.slice(3, 6));
  return KING_WEN[upper][lower];
}

/** Quẻ chủ và quẻ biến (hào động đổi âm dương). Không có hào động thì changedNumber = null. */
export function castHexagram(lines: IChingLine[]): { primaryNumber: number; changedNumber: number | null; changingLines: number[] } {
  const primaryNumber = hexagramNumberFromYang(lines.map((l) => l.isYang));
  const changingLines = lines.map((l, i) => (l.isChanging ? i + 1 : 0)).filter(Boolean);
  const changedNumber = changingLines.length
    ? hexagramNumberFromYang(lines.map((l) => (l.isChanging ? !l.isYang : l.isYang)))
    : null;
  return { primaryNumber, changedNumber, changingLines };
}
