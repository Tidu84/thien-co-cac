import { Capacitor, CapacitorHttp } from '@capacitor/core';

/**
 * Cầu nối gọi máy chủ Thiên Cơ Các:
 * - Trên Web (Vercel / máy tính dev): gọi đường dẫn tương đối `/api/...` như cũ.
 * - Trên App Android đóng gói (Capacitor): gọi thẳng lên máy chủ `https://thien-co-cac.vercel.app/api/...`
 *   qua lớp mạng gốc của Android (CapacitorHttp) nên không bị vướng rào cản CORS của trình duyệt.
 */

const MAY_CHU_MAC_DINH = (import.meta as any).env?.VITE_API_BASE_URL || 'https://thien-co-cac.vercel.app';
export const APP_PROXY_HEADER = '92Duj0VCLcRcFpuPQ1ywxI33dJsDwGU9';

export function laAppDienThoai(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export interface KetQuaMayChu<T = any> {
  ok: boolean;
  status: number;
  data: T | null;
}

export async function goiMayChuJson<T = any>(
  duongDan: string,
  body: Record<string, unknown>,
  options?: { timeoutMs?: number; signal?: AbortSignal; headers?: Record<string, string> }
): Promise<KetQuaMayChu<T>> {
  const timeoutMs = options?.timeoutMs ?? 90000;
  const headers: Record<string, string> = {
    ...(options?.headers || {}), // vd: Authorization cho màn hình Quản trị
    'Content-Type': 'application/json',
    'X-App-Proxy': APP_PROXY_HEADER,
  };

  if (laAppDienThoai()) {
    const url = `${MAY_CHU_MAC_DINH.replace(/\/$/, '')}${duongDan}`;
    const goiQuaAndroid = async (): Promise<KetQuaMayChu<T> | null> => {
      try {
        const res = await CapacitorHttp.post({
          url,
          headers,
          data: body,
          connectTimeout: 25000,
          readTimeout: timeoutMs,
        });
        let parsed: any = res.data;
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed);
          } catch {
            parsed = null;
          }
        }
        return {
          ok: res.status >= 200 && res.status < 300,
          status: res.status,
          data: (parsed ?? null) as T | null,
        };
      } catch (e) {
        console.warn('[mayChu] CapacitorHttp lỗi:', e);
        return null;
      }
    };

    let kq = await goiQuaAndroid();
    if (!kq || kq.status === 0 || kq.status >= 500) {
      // Mạng chập chờn hoặc máy chủ vừa khởi động: chờ một nhịp rồi thử lại một lần.
      await choMot(700);
      if (options?.signal?.aborted) return kq ?? { ok: false, status: 0, data: null };
      const lanHai = await goiQuaAndroid();
      if (lanHai) kq = lanHai;
      else {
        // Lớp mạng Android vẫn lỗi: thử đường fetch thường.
        try {
          return await goiQuaFetch<T>(url, headers, body, timeoutMs, options?.signal);
        } catch (e) {
          console.warn('[mayChu] fetch dự phòng cũng lỗi:', e);
          return kq ?? { ok: false, status: 0, data: null };
        }
      }
    }
    return kq;
  }

  return goiQuaFetch<T>(duongDan, headers, body, timeoutMs, options?.signal);
}

const choMot = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function goiQuaFetch<T>(
  url: string,
  headers: Record<string, string>,
  body: Record<string, unknown>,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<KetQuaMayChu<T>> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  if (signal) {
    if (signal.aborted) ctrl.abort();
    else signal.addEventListener('abort', () => ctrl.abort(), { once: true });
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const parsed = await res.json().catch(() => null);
    return {
      ok: res.ok,
      status: res.status,
      data: parsed as T | null,
    };
  } finally {
    clearTimeout(timer);
  }
}
