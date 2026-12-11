import type { RefObject } from 'react';

/**
 * Kéo màn hình tới một khối (thường là chỗ hiện kết quả) sau khi người dùng bấm nút.
 * Chờ một nhịp để khối kịp hiện ra rồi mới kéo.
 */
export function cuonToi(ref: RefObject<HTMLElement | null>, treMs = 80): void {
  if (typeof window === 'undefined') return;
  window.setTimeout(() => {
    const el = ref.current;
    if (!el) return;
    const giam = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: giam ? 'auto' : 'smooth', block: 'start' });
  }, treMs);
}
