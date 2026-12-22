# Bàn luận – 21/12/2026 – Đánh giá app, gom bộ quy chuẩn và làm Nhịp hằng ngày

## Chủ đề 1: Tổ chức lại bộ Skill cho Thiên Cơ Các
1. **Anh Tidu yêu cầu gì:** Tham khảo bộ skill bên kho truyện tiên hiệp, đề xuất các skill cần thiết cho app Thiên Cơ Các rồi làm trước cho anh xem.
2. **AI đề xuất / làm gì:** Gom 16 file skill rời rạc kiểu cũ (đã lỗi thời) thành 1 Cổng vào (`AGENTS.md` + `CLAUDE.md`), 1 `Skill chung - Thien Co Cac.md` có `MÃ CHỐT`, 3 file quy chuẩn con tách theo vai (Học thuật & Kiểm thử / Giao diện, Giọng đọc & Lời thầy / Thủ kho & Sổ Quyết Định) và `Nhat Ky Tien Do.md`.
3. **Tại sao anh Tidu không đồng ý:** Không có điểm phản đối.
4. **Tại sao anh Tidu đồng ý:** Gọn nhẹ, đồng nhất giữa nhiều AI (Antigravity, Claude, Gemini), tránh phình ngữ cảnh và giữ đúng thói quen làm việc đã quen bên truyện.
5. **Phương án chốt:** Áp dụng bộ quy chuẩn mới trong `quy-chuan/`, xóa 16 thư mục skill cũ trong `.agents/skills/`.

## Chủ đề 2: Cải thiện độ tiện dụng (Phần 1) và Nhịp quay lại hằng ngày (Phần 3)
1. **Anh Tidu yêu cầu gì:** Đánh giá app từ góc nhìn người dùng thật; sửa ngay Phần 1, đề xuất rồi làm Phần 3 trước; để Phần 2 và Phần 4 làm sau.
2. **AI đề xuất / làm gì:**
   - Phần 1: Bỏ popup hỏi ngày sinh bật đè sau 0,9 giây (chỉ hỏi đúng lúc bấm vào mục cần ngày sinh); xóa triệt để lỗi lọc nhầm tên "Dũng/Dung" và xóa tên thật tác giả khỏi code giao diện.
   - Phần 3: Thêm thẻ *"Nhịp hôm nay của riêng bạn"* đầu trang chủ (tính offline 100% theo lịch âm Hồ Ngọc Đức, giờ Hoàng Đạo, đối chiếu mệnh), ghim quẻ *Kim Quy* trong ngày + nút chấm 1 chạm *"Quẻ hôm qua có ứng không?"*, và lời nhắc đặc biệt dịp Mùng 1 / Rằm / đổi tiết khí.
3. **Tại sao anh Tidu không đồng ý:** Không có điểm phản đối.
4. **Tại sao anh Tidu đồng ý:** Đánh đúng nhu cầu mở app mỗi sáng của người dùng mà không tốn lượt AI, giao diện vẫn gọn nhẹ.
5. **Phương án chốt:** Triển khai trọn Phần 1 và Phần 3 trên máy trước để anh duyệt; giữ Phần 2 và Phần 4 sang đợt sau.
