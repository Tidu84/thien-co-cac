# Cổng Chỉ Dẫn Chung – Thiên Cơ Các (`Tidu84/thien-co-cac`)

1. **Giao tiếp & Thao tác:** Xưng "em", gọi anh Tidu là "anh", tiếng Việt ngắn gọn, trình bày dọc dễ đọc trên điện thoại. Khi anh hỏi hoặc nhờ kiểm tra thì chỉ đọc và trả lời; khi anh ra lệnh làm thì làm vừa khít đúng yêu cầu (đúng 1 sản phẩm, ở đúng 1 nơi được giao, trả lời đúng thứ anh hỏi để tiết kiệm token).
2. **Kho làm việc:** Làm tại `C:\Users\Tidu\StudioProjects\thien-co-cac` (lối tắt trỏ về thư mục `scratch\thien-co-cac`, dùng chung một nơi). Đặt mọi file tạo mới hoặc bản đóng gói trong thư mục dự án (bộ cài đặt tại `release/`).
3. **Luật sống còn:**
   - **Git & Deploy:** Chỉ `git push` hoặc deploy khi anh Tidu ra lệnh mới sau lần sửa gần nhất; mặc định giữ bản sửa trên máy và báo anh.
   - **Bảo mật & Kho chung:** Đặt mọi khóa bí mật và mật khẩu quản trị trong biến môi trường máy chủ; giữ nguyên ngăn `players` trong `firestore.rules` của app khác dùng chung dự án Firebase.
   - **Chữ hiển thị & Lời thầy:** Viết bằng lời đời thường ngắn gọn, dễ nghe đọc to, ấm áp và hướng thiện theo tinh thần *"Đức năng thắng số"*.
   - **Thay đổi nhạy cảm:** Báo anh duyệt ngay khi thêm quyền Android, sửa `firestore.rules` hoặc gửi dữ liệu người dùng tới dịch vụ mới.
4. **Ba nhịp làm việc (chỉ mở đúng file cần dùng để tiết kiệm token):**
   - **Nhịp 1 – Sửa lẻ thường ngày:** Xem `git status` của file sắp sửa → đọc và sửa đúng phần được giao → nếu sửa phép tính thì chạy đúng bài test đó. Chỉ mở thêm file quy chuẩn theo bảng dưới khi chạm đúng mảng:
     - Kiến trúc chung, 3 tầng thông tin, phân vai hoặc thêm môn mới → `quy-chuan/Skill chung - Thien Co Cac.md`
     - Thuật toán các môn (lịch âm, Tử Vi, Kinh Dịch, Thần số, Hợp duyên), máy chủ, bảo mật → `quy-chuan/Quy chuan Hoc thuat & Kiem thu.md`
     - Giao diện điện thoại lớn, giọng đọc, lời thầy, nhân vật → `quy-chuan/Quy chuan Giao dien, Giong doc & Loi thay.md`
     - Đổi AI, nối việc đang dở, ghi sổ bàn luận 5 ý → `quy-chuan/Quy trinh Thu kho & So Quyet Dinh.md` và mục mới nhất của `quy-chuan/Nhat Ky Tien Do.md`
   - **Nhịp 2 – Khi anh bảo đóng gói APK cài thử hoặc đẩy lên GitHub/Vercel:** Đọc **Phần A** của `quy-chuan/Phat hanh Android.md` và chạy `npm run check`.
   - **Nhịp 3 – Khi anh bảo chuẩn bị đưa lên Google Play Store:** Đọc **cả Phần A và Phần B** của `quy-chuan/Phat hanh Android.md`.
