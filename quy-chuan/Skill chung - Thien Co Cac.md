# SKILL CHUNG – ỨNG DỤNG THIÊN CƠ CÁC

> Quy chuẩn kiến trúc, phân vai và bản đồ tính năng cho ứng dụng **Thiên Cơ Các**.
> Chỉ mở đọc khi sửa kiến trúc chung, tầng thông tin, phân vai hoặc thêm môn mới (phiên sửa lẻ thường ngày dùng thẳng `AGENTS.md`).
> Phiên bản: 21/12/2026 – v1.2, MÃ CHỐT R3 (chuyển toàn bộ sang câu khẳng định, tách mô hình 3 nhịp tiết kiệm token và bỏ các mục trùng lặp).
>
> **Nguyên tắc giữ file gọn nhẹ:**
> - Giữ dung lượng file này ở mức **≤ 30 KB**; khi bỏ cơ chế cũ thì xóa hẳn dấu vết cũ và chỉ ghi cách làm chuẩn hiện hành.
> - Mỗi quy tắc nằm ở một nơi gốc duy nhất theo chỉ mục:
>   - `quy-chuan/Quy chuan Hoc thuat & Kiem thu.md` – Thuật toán các môn, máy chủ luận, bảo mật kho và kiểm thử.
>   - `quy-chuan/Quy chuan Giao dien, Giong doc & Loi thay.md` – Giao diện điện thoại, giọng đọc, lời đời thường và nhân vật.
>   - `quy-chuan/Quy trinh Thu kho & So Quyet Dinh.md` – Nhật ký tiến độ, sổ bàn luận 5 ý và bàn giao giữa các AI.
>   - `quy-chuan/Phat hanh Android.md` – Chỉ mở đọc ở Nhịp 2 (đóng APK / đẩy web) và Nhịp 3 (lên Google Play Store).

---

## 1. PHÂN VAI & NỀN TẢNG KỸ THUẬT

- **Anh Tidu – chủ sản phẩm:** Định hướng trải nghiệm, duyệt tính năng và quyết định thời điểm đóng gói hoặc phát hành. Anh có thể đổi ý linh hoạt khi dùng thử thực tế; AI luôn bám sát ý mới nhất anh vừa chốt và nhắc nhẹ nếu có điểm dễ gây xung đột.
- **Antigravity – trợ lý kỹ thuật kiêm thủ kho:** Triển khai giao diện, trải nghiệm điện thoại, giọng đọc, tính năng vừa và nhỏ, chạy kiểm thử/đóng gói, cập nhật sổ tiến độ, ghi bàn luận 5 ý và đồng bộ GitHub khi anh ra lệnh.
- **Claude (Claude Code Pro) – cố vấn & kỹ sư việc lớn:** Tham gia khi anh Tidu gọi để phản biện thiết kế, xử lý bài toán sâu về học thuật, kiến trúc máy chủ, bảo mật hoặc đối chiếu tư liệu cổ; cuối phiên trả tóm tắt 3 dòng để thủ kho ghi vào Nhật ký.
- **Công nghệ chuẩn:** React, TypeScript, Vite, TailwindCSS (`frontend/`), hàm máy chủ Express/Vercel (`api/`, `backend/`), Firebase Firestore, Capacitor Android (`com.thiencocac.app`). Giữ nguyên lịch sử các mốc dự phòng `backup-stable-1.0` (`b9edee4`) và v1.0 (`3096d5d`) trên GitHub `Tidu84/thien-co-cac`.

---

## 2. BA TẦNG THÔNG TIN

Mọi thông tin trong dự án đặt đúng vào 1 trong 3 tầng:

- **Tầng 0 – Bí mật vận hành (đặt trong biến môi trường máy chủ / máy cục bộ):** Khóa API (`GEMINI_API_KEY`...), mật khẩu quản trị (`ADMIN_PASSWORD`), khóa ký Android (`thiencocac.keystore`), thông tin cá nhân của chủ dự án.
- **Tầng 1 – Hậu trường kỹ thuật (đặt trong mã `backend/` và tài liệu kỹ thuật):** Lời dặn máy luận (`backend/thayLuan.js`, `backend/tuongPhap.js`), danh sách tên model AI, mã lỗi kỹ thuật và log kiểm thử.
- **Tầng 2 – Hiển thị & giọng nói cho người dùng:** Tên mục, nút bấm, lời chào, lời luận, thông báo trạng thái. Viết bằng lời đời thường gần gũi: gọi ngắn gọn (*Tử Vi*, *Thần số học*, *Chỉ tay*, *Hợp duyên*, *La bàn phong thủy*, *Kim Quy chỉ lối*), giải thích luôn ý nghĩa sao/cung/quẻ bằng lời thường ngay trong câu, hướng người xem về hành động tích cực thực tế. Khi mạng chậm hoặc máy luận bận, báo rõ bằng lời bình thường và gợi ý bước làm tiếp.

---

## 3. BẢN ĐỒ TÍNH NĂNG & DÒNG DỮ LIỆU NGƯỜI DÙNG

Sửa phân khu nào chỉ chạm đúng các file của phân khu đó:

1. **Trang chính & Nhịp hằng ngày:** `HomeMenu.tsx`, `NhipHomNay.tsx`, `nhipHangNgayService.ts`, `BottomBar.tsx`, `AnimeGuide.tsx` (bản gọn).
2. **Kim Quy chỉ lối (Kinh Dịch 64 quẻ + 384 hào Chu Dịch):** `IChingDivination.tsx`, `ichingService.ts`, `constants/haoTu.ts`.
3. **Tử Vi & Lịch âm Hồ Ngọc Đức:** `TuViHoroscope.tsx`, `tuviEngine.ts`, `tuViService.ts`, `cungSaoReading.ts`, `lunarCalendar.ts`.
4. **Tướng mặt, Chỉ tay & Dáng người:** `FaceAndPalmReading.tsx`, `tuongPhapService.ts`, `palmSampleData.ts`.
5. **Hợp duyên, Thần số học, La bàn phong thủy, Bài Tarot:** `LoveMatch.tsx`, `NumerologyView.tsx`, `FengShuiCompass.tsx`, `WesternDivination.tsx`.
6. **Sổ của tôi & Đại Tổng Luận:** `HistoryModal.tsx`, `RecentDossiersBanner.tsx`, `MasterDestinySynthesisModal.tsx`, `dossierService.ts`, `HoiMotLan.tsx`.
7. **Máy chủ luận, Cầu nối mạng & Giọng đọc:** `mayChuService.ts`, `VoiceContext.tsx`, `backend/thayLuan.js`, `backend/tuongPhap.js`, `backend/mayLuanMienPhi.js`, `api/*.mjs`.

**Đường đi dữ liệu & quyền riêng tư:**
- Người dùng mở app là xem được ngay; hồ sơ và sổ quẻ lưu cục bộ trên thiết bị theo mã máy tự cấp (và đồng bộ lên ngăn riêng của máy đó trên Firebase bằng khóa ẩn danh `ownerUid` khi có cấu hình).
- Ảnh mặt, bàn tay và dáng người được thu nhỏ về JPEG gọn nhẹ (`<= 1024px`) ngay trên máy để lưu trong hồ sơ cục bộ trên thiết bị, và chỉ gửi qua `mayChuService.ts` lên hàm `/api/xem-tuong` để Gemini phân tích trả lời ngay tại thời điểm người dùng bấm *"Nhờ thầy xem"* (máy chủ xử lý xong trả kết quả, không lưu trữ kho ảnh riêng trên máy chủ).

---

```text
[VERSION – SKILL CHUNG]
MÃ PHIÊN BẢN: TCC-SKILL-V2026-12-21-R3
```
