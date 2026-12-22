# QUY CHUẨN HỌC THUẬT, MÁY CHỦ & KIỂM THỬ – THIÊN CƠ CÁC

> Chỉ mở đọc khi sửa thuật toán các môn xem, nguồn dữ liệu, máy chủ luận, bảo mật hoặc kiểm thử.
> Phiên bản: 21/12/2026 – v1.1, MÃ HỌC THUẬT R2 (chuyển toàn bộ sang câu khẳng định và phân rõ mức chạy kiểm thử theo Nhịp 1 / Nhịp 2).

---

## 1. TÁCH BẠCH PHÉP TÍNH XÁC ĐỊNH & LỜI LUẬN AI

- Thực hiện mọi phép tính cốt lõi (đổi lịch âm, Can Chi, Nạp âm, giờ Hoàng Đạo, tiết khí, an sao Tử Vi, lập quẻ Kinh Dịch, tính số Thần số học, tính Cung phi) bằng hàm xác định trên máy để cùng đầu vào luôn trả ra đúng một kết quả.
- Truyền kết quả đã tính xong sang máy luận AI (`backend/thayLuan.js`, `backend/tuongPhap.js`) để thầy diễn giải bằng lời đời thường dựa đúng trên dữ liệu đó.
- Cập nhật mục nguồn tương ứng trong `NguonThamKhao.tsx` khi bổ sung hoặc đổi tài liệu tham chiếu học thuật.

## 2. CHUẨN TỪNG MÔN ĐANG ÁP DỤNG

1. **Lịch âm dương & Nhịp hằng ngày (`lunarCalendar.ts`, `nhipHangNgayService.ts`):**
   - Tính ngày Sóc, tháng nhuận và 24 Tiết khí theo thuật toán Hồ Ngọc Đức (Jean Meeus), múi giờ Việt Nam UTC+7.
   - Tính 6 giờ Hoàng Đạo theo Địa Chi ngày và chọn 2 khung giờ thuận tiện trong ngày để gợi ý.
2. **Kim Quy chỉ lối / Kinh Dịch (`ichingService.ts`, `constants/haoTu.ts`):**
   - Gieo 3 đồng xu 6 lần (ngửa = 3, sấp = 2 → tổng 6, 7, 8, 9), tra đủ 64 quẻ theo quẻ thượng + quẻ hạ.
   - Tra đủ 384 hào Chu Dịch và hào Dụng của quẻ Càn/Khôn (tư liệu thô lưu riêng tại nhánh `claude/nguon-kinh-dich`); gửi kèm quẻ biến và lời hào đổi khi nhờ thầy bàn.
3. **Tử Vi (`tuviEngine.ts`, `tuViService.ts`, `cungSaoReading.ts`):**
   - Giữ nhất quán quy tắc an Thiên Phủ, can cung Tý/Sửu, phụ tinh và đại vận hiện hành; chỉ đổi quy tắc phái khi có lá số mẫu anh Tidu chốt.
4. **Cung phi & Hợp duyên (`loveMatchService.ts`, `FengShuiCompass.tsx`):**
   - Dùng một công thức Cung phi thống nhất xuyên suốt các năm sinh.
5. **Thần số học (`NumerologyView.tsx`, `numerologyService.ts`):**
   - Chuẩn hóa dấu tiếng Việt sang chữ cái Latin trước khi quy đổi số; giữ rõ quy tắc rút gọn và các số đặc biệt (11, 22, 33).
6. **Tướng pháp & Tarot (`FaceAndPalmReading.tsx`, `WesternDivination.tsx`):**
   - Xin quyền camera đúng lúc người dùng bấm chụp và luôn giữ nút chọn ảnh có sẵn bên cạnh.
   - Giữ cố định lá bài Tarot và chiều xuôi/ngược ngay từ lúc người dùng rút xong.

## 3. MÁY CHỦ LUẬN, CẦU NỐI MẠNG & BẢO MẬT

- Mọi lời gọi từ giao diện lên `/api/*` đều đi qua `frontend/services/mayChuService.ts` (trên Web dùng `fetch` tương đối; trên App Android dùng `CapacitorHttp` gọi thẳng lên máy chủ Vercel).
- Hàm máy luận dùng Gemini miễn phí (`backend/mayLuanMienPhi.js`) với `GEMINI_API_KEY` trên máy chủ và tự chuyển sang model kế tiếp trong danh sách khi model đầu bận hoặc hết lượt.
- Mật khẩu quản trị kiểm qua `/api/quan-tri`; mật khẩu tài khoản người dùng băm bằng PBKDF2 kèm muối; dữ liệu trên Firestore phân quyền theo `ownerUid` ẩn danh của từng thiết bị (và giữ nguyên quy tắc ngăn `players` của app khác theo `AGENTS.md`).

## 4. CHẠY KIỂM THỬ ĐÚNG NHỊP

- **Ở Nhịp 1 (sửa lẻ phép tính hoặc dịch vụ):** Chạy đúng file test liên quan (ví dụ `npx vitest run tests/lichVaSo.test.ts` trong `frontend/`) và thêm test đơn vị khi viết hàm tính toán mới.
- **Ở Nhịp 2 (trước khi đóng gói APK hoặc đẩy Git):** Chạy `npm run check` tại thư mục gốc dự án (tự kiểm tra kiểu TypeScript `tsc --noEmit`, chạy toàn bộ Vitest và `vite build`).

---

```text
[VERSION – HỌC THUẬT]
MÃ PHIÊN BẢN: TCC-CORE-V2026-12-21-R2
```
