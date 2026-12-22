import { describe, it, expect, vi } from 'vitest';

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false },
  CapacitorHttp: { post: vi.fn() },
}));

import { traLoiThayTaiCho, chatWithLinhNhi } from '../services/geminiService';

describe('Thầy trả lời tại chỗ khi chưa nối được máy chủ', () => {
  it('hỏi về thầy thì thầy tự giới thiệu, không báo lỗi mạng', () => {
    const nam = traLoiThayTaiCho('ông là người như thế nào?', 'male');
    expect(nam.reply).toContain('Thiên Cơ Chân Nhân');
    expect(nam.reply).not.toMatch(/chập chờn/);
    const nu = traLoiThayTaiCho('cô tên gì vậy', 'female', 'nam');
    expect(nu.reply).toContain('Nguyệt Cơ Tiên Nương');
  });

  it('chỉ đúng mục theo ý câu hỏi (có dấu hay không dấu đều hiểu)', () => {
    expect(traLoiThayTaiCho('Tôi có hợp tuổi với người yêu không?').suggestedTab).toBe('love_match');
    expect(traLoiThayTaiCho('cong viec lam an nam nay the nao').suggestedTab).toBe('tuvi');
    expect(traLoiThayTaiCho('Xem giúp tôi chỉ tay').suggestedTab).toBe('facepalm');
    expect(traLoiThayTaiCho('Con số chủ đạo của tôi là gì').suggestedTab).toBe('numerology');
    expect(traLoiThayTaiCho('Dạo này xui quá, buồn lắm').suggestedTab).toBe('iching');
    expect(traLoiThayTaiCho('rút bài tarot cho tôi').suggestedTab).toBe('western');
  });

  it('xưng hô đúng theo thầy và người hỏi', () => {
    expect(traLoiThayTaiCho('chào', 'male', 'nu').reply).toContain('nữ thí chủ');
    expect(traLoiThayTaiCho('chào', 'female', 'nam').reply).toContain('tiên sinh');
    // Đầu câu viết hoa và có dấu cách đúng chỗ
    expect(traLoiThayTaiCho('ok xem giúp', 'female', 'nam').reply).toContain('Tiên sinh nghĩ thầm');
  });

  it('máy chủ lỗi thì chatWithLinhNhi trả lời tại chỗ thay vì câu báo lỗi cứng', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 502, json: async () => ({}) } as any);
    const kq = await chatWithLinhNhi([], 'ông là ai?', 'male');
    expect(kq.reply).toContain('Thiên Cơ Chân Nhân');
    expect(kq.reply).not.toMatch(/chưa nghe rõ/);
    spy.mockRestore();
  });
});
