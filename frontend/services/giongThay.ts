import { getActiveDossier } from './dossierService';

export type GiongThay = 'male' | 'female';

export const PERSONA_KEY = 'thien_co_cac_selected_persona';

/** Giới tính của người đang xem: 'nam' | 'nu' | null (chưa biết). */
export function gioiNguoiXem(value?: unknown): 'nam' | 'nu' | null {
  if (value === undefined) {
    try { value = getActiveDossier()?.gender; } catch { value = undefined; }
  }
  if (value === undefined || value === null) return null;
  const g = String(value).trim().toLocaleLowerCase('vi-VN');
  if (['nam', 'male', 'm', '1', 'trai'].includes(g)) return 'nam';
  if (['nu', 'nữ', 'female', 'f', '0', '2', 'gai', 'gái'].includes(g)) return 'nu';
  return null;
}

/** Giọng theo giới người xem: người xem nam thì Tiên Nương (nữ) đọc, còn lại Chân Nhân (nam) đọc. */
export function giongTheoNguoiXem(gioi: 'nam' | 'nu' | null): GiongThay {
  return gioi === 'nam' ? 'female' : 'male';
}

/** Giọng đọc chung cho cả app: ưu tiên nhân vật người dùng tự chọn, nếu chưa chọn thì theo giới người xem. */
export function chonGiongThay(): GiongThay {
  try {
    const saved = localStorage.getItem(PERSONA_KEY);
    if (saved === 'male' || saved === 'female') return saved;
  } catch {}
  return giongTheoNguoiXem(gioiNguoiXem());
}
