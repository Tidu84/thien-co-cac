# Bàn luận – 21/12/2026 (2) – Gọt bộ quy chuẩn 3 nhịp tiết kiệm token cùng Claude Pro

## Chủ đề: Viết quy chuẩn bằng câu khẳng định & chia 3 nhịp đúng mốc chốt
1. **Anh Tidu yêu cầu gì:** Viết quy chuẩn bằng câu khẳng định (bỏ các câu lệnh cấm), không bắt phiên sửa nhỏ nào cũng làm thủ tục nặng gây tốn token, và gọi Claude Pro cùng bàn luận cho chặt chẽ.
2. **AI đề xuất / làm gì:** Antigravity và Claude Pro đối chiếu và chốt 5 điểm:
   - Rút gọn `AGENTS.md` còn ~25 dòng câu khẳng định chứa đủ luật sống còn và bảng chỉ đường để phiên sửa thường ngày (Nhịp 1) không phải đọc thêm file.
   - Tách riêng `quy-chuan/Phat hanh Android.md` (Phần A cho Nhịp 2 đóng APK/đẩy web; Phần B cho Nhịp 3 lên Play Store) để bình thường tốn 0 token.
   - Bỏ toàn bộ câu cấm và chỗ viết lặp trong 4 file `quy-chuan/`, thêm mẫu bàn giao 3 dòng của Claude.
   - Thêm kiểm tra kiểu dữ liệu TypeScript (`tsc --noEmit`) vào cổng `npm run check` và chặn `*.apk`, `*.aab` trong `.gitignore`.
3. **Tại sao anh Tidu chưa chọn hướng khác:** Bản đề xuất đầu của Antigravity còn dùng câu cấm và bắt kiểm tra quá nhiều ở mỗi phiên làm tốn token.
4. **Tại sao anh Tidu đồng ý:** Bản chốt chung giữa Antigravity và Claude vừa chặt chẽ ở các mốc đóng gói/phát hành vừa nhẹ tối đa cho 90% phiên sửa thường ngày.
5. **Phương án chốt:** Áp dụng `AGENTS.md` gọn 25 dòng, bộ `quy-chuan/` viết 100% câu khẳng định, tách `Phat hanh Android.md`, chặn `.apk/.aab` trong `.gitignore` và gắn cổng `npm run check`.
