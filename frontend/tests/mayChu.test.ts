import { describe, it, expect, vi, afterEach } from 'vitest';

const mockIsNative = vi.fn(() => false);
const mockHttpPost = vi.fn();

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => mockIsNative(),
  },
  CapacitorHttp: {
    post: (...args: any[]) => mockHttpPost(...args),
  },
}));

import { goiMayChuJson, APP_PROXY_HEADER } from '../services/mayChuService';

describe('Cầu nối máy chủ (Web và App Android)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    mockIsNative.mockReset();
    mockHttpPost.mockReset();
  });

  it('trên Web dùng fetch gọi đường dẫn tương đối /api/...', async () => {
    mockIsNative.mockReturnValue(false);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ text: 'Lời luận thử' }),
    } as any);

    const kq = await goiMayChuJson<{ text: string }>('/api/thay-luan', { kind: 'chat' });
    expect(kq.ok).toBe(true);
    expect(kq.data?.text).toBe('Lời luận thử');
    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(fetchSpy.mock.calls[0][0]).toBe('/api/thay-luan');
  });

  it('trên App Android dùng CapacitorHttp gọi thẳng máy chủ Vercel', async () => {
    mockIsNative.mockReturnValue(true);
    mockHttpPost.mockResolvedValue({
      status: 200,
      headers: {},
      url: 'https://thien-co-cac.vercel.app/api/xem-tuong',
      data: { text: '[PHAN_LOAI]Mặt chữ Điền[/PHAN_LOAI]' },
    });

    const kq = await goiMayChuJson<{ text: string }>('/api/xem-tuong', { type: 'face', image: 'data:image/jpeg;base64,AA==' });
    expect(kq.ok).toBe(true);
    expect(kq.data?.text).toContain('Mặt chữ Điền');
    expect(mockHttpPost).toHaveBeenCalledOnce();
    expect(mockHttpPost.mock.calls[0][0].url).toBe('https://thien-co-cac.vercel.app/api/xem-tuong');
    expect(mockHttpPost.mock.calls[0][0].headers?.['X-App-Proxy']).toBe(APP_PROXY_HEADER);
  });

  it('trên App Android: máy chủ báo lỗi 503 thì tự thử lại một lần', async () => {
    mockIsNative.mockReturnValue(true);
    mockHttpPost
      .mockResolvedValueOnce({ status: 503, headers: {}, url: '', data: { error: 'upstream' } })
      .mockResolvedValueOnce({ status: 200, headers: {}, url: '', data: { text: 'Thầy đây' } });

    const kq = await goiMayChuJson<{ text: string }>('/api/thay-luan', { kind: 'chat' });
    expect(kq.ok).toBe(true);
    expect(kq.data?.text).toBe('Thầy đây');
    expect(mockHttpPost).toHaveBeenCalledTimes(2);
  });

  it('trên App Android: lớp mạng Android lỗi hai lần thì chuyển sang fetch', async () => {
    mockIsNative.mockReturnValue(true);
    mockHttpPost.mockRejectedValue(new Error('mất mạng'));
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ text: 'Qua đường dự phòng' }),
    } as any);

    const kq = await goiMayChuJson<{ text: string }>('/api/thay-luan', { kind: 'chat' });
    expect(kq.ok).toBe(true);
    expect(kq.data?.text).toBe('Qua đường dự phòng');
    expect(mockHttpPost).toHaveBeenCalledTimes(2);
    expect(fetchSpy.mock.calls[0][0]).toBe('https://thien-co-cac.vercel.app/api/thay-luan');
  });
});
