# NHẬT KÝ TIẾN ĐỘ – THIÊN CƠ CÁC

> Cập nhật đến: 22/12/2026
> Thư mục chuẩn: `C:\Users\Tidu\StudioProjects\thien-co-cac`
> Nhánh Git chuẩn: `main` (`https://github.com/Tidu84/thien-co-cac`)

---

## CÁC MỐC ĐÃ HOÀN THÀNH

- **24/10/2026 (`3096d5d`):** Hoàn thiện v1.0 (Tử Vi, Tướng Pháp, Đại Tổng Luận) và đóng gói Android Play Store (`versionCode 1`).
- **15/11/2026 (`b9edee4` / `backup-stable-1.0`):** Nén ảnh, dọn file thừa, tách gói tối ưu tốc độ tải.
- **07/12 – 11/12/2026 (`5ec1c14` – Claude):** Chuẩn hóa Tử Vi, 64 quẻ + 384 hào Chu Dịch cho *Kim Quy chỉ lối*, sửa lịch âm Hồ Ngọc Đức, lời đời thường, giọng đọc nam/nữ đối ứng, chạy Vercel + Gemini miễn phí, khóa bảo mật Firebase (giữ nguyên ngăn `players` của app khác).
- **21/12/2026 (Antigravity – đang chờ anh Tidu duyệt trên máy, chưa push Git):**
  1. Kéo bản mới nhất `5ec1c14` về thư mục chuẩn `StudioProjects\thien-co-cac`.
  2. Gom gọn 16 skill cũ rải rác thành bộ quy chuẩn mới trong `quy-chuan/` + cổng `AGENTS.md` / `CLAUDE.md` theo mô hình gọn nhẹ bên truyện tiên hiệp.
  3. Sửa Phần 1 (App tiện hơn): bỏ popup hỏi ngày sinh tự bật đè sau 0,9 giây; xóa triệt để lỗi lọc nhầm người tên "Dũng/Dung" và xóa tên thật tác giả khỏi mã nguồn công khai.
  4. Xây dựng Phần 3 (Nhịp hằng ngày): thẻ *"Nhịp hôm nay của riêng bạn"* đầu trang chủ (lịch âm, Can Chi, đối chiếu mệnh, 2 giờ Hoàng Đạo, lời nhắc đời thường), ghim quẻ *Kim Quy* hôm nay + nút 1 chạm *"Quẻ hôm qua có ứng không?"*, và lời nhắc đặc biệt dịp Mùng 1 / Rằm / đổi tiết khí.
  5. Rà soát & sửa lỗi thực tế trên máy Android (Poco M4 Pro) theo phản hồi của anh Tidu (chưa đóng lại file APK mới, chờ anh nghe báo cáo và duyệt trước):
     - Nối app Android thẳng lên máy chủ `https://thien-co-cac.vercel.app` qua `CapacitorHttp` (`mayChuService.ts`) để xem Tướng mặt, Chỉ tay, Dáng người và Thầy luận các môn chạy AI thật.
     - Thêm cầu nối gốc `AndroidPhotoBridge` trong `MainActivity.java` để chọn ảnh từ **Google Photos (kể cả ảnh đám mây), Drive, Zalo, HEIC** tự xoay đúng chiều EXIF và thu nhỏ về JPEG `<= 1024px` không làm tràn bộ nhớ.
     - Rà soát & sửa luôn Chỉ tay, Dáng người và các mục khác trên điện thoại: sửa mục Dáng người mở nhầm camera trước selfie (đổi sang camera sau), mở khung camera có vạch căn chỉnh ngay trong app, viết lại tiêu đề/hướng dẫn Dáng người sang lời đời thường, tách đoạn dài cho giọng đọc Android TTS không chạm trần 4.000 chữ, sửa xuất bản sao lưu và nút chép bài Đại Tổng Luận trên điện thoại.

- **22/12/2026 (Antigravity + Claude Pro – v1.0.15, nhánh `claude-tu-van`):**
  1. **Lịch Âm & Câu hay mỗi ngày:** 8 ảnh nền cổ phong tươi sáng do Nano Banana vẽ xoay vòng theo Thứ 2–Chủ nhật + ảnh lễ hội cho ngày lễ âm/Mùng 1/Rằm, khung kính trong mờ dễ đọc; kho 64 câu hay có nguồn (Phật giáo, Nho giáo, Đạo giáo, Ca dao–Tục ngữ Việt Nam).
  2. **Kim Quy chỉ lối & Sổ của tôi:** Gỡ sạch chữ Hán khỏi Tầng 2 hiển thị & lời luận (giữ nguyên Tầng 1 ở `haoTu.ts`), Việt hóa toàn bộ nhãn loại hồ sơ, dọn sạch thẻ `[PHAN_LOAI]`/`[DAC_DIEM]`/`[LUAN_BAN]` và cân lại bố cục Sổ của tôi.
  3. **Camera Flash & Đại Tổng Luận:** Thêm nút bật/tắt đèn Flash cho camera sau (tự ẩn khi máy không hỗ trợ); khóa Đại Tổng Luận bắt buộc đủ 5 mục (ngày sinh, giờ sinh, 3 ảnh) kèm bảng hướng dẫn bổ sung; lưu đệm bài Đại Tổng Luận theo dấu vân tay hồ sơ (kèm nút *Luận lại*).
  4. **Tử Vi & Trang chính:** Sửa triệt để mục *Vận hạn sắp tới* bị trống bằng hàm tính tại chỗ theo tuổi âm & Cục; gắn nhãn *Đã xem / Đã có x/3 ảnh / Đã gieo hôm nay* trên từng ô Trang chính. Kiểm thử đạt 57/57 bài (`npm run check`).

## VIỆC ĐỂ DÀNH LÀM SAU (CHƯA LÀM)

- **Phần 2:** Cải thiện trải nghiệm khi máy luận AI hết lượt hoặc mất mạng (lời luận dự phòng mượt hơn).
- **Phần 4:** Nút tạo thẻ ảnh đẹp chia sẻ Zalo/Facebook và chỗ xem nhanh cho bạn bè/người thân không làm loạn hồ sơ chính.
