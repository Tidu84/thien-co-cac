# QUY TRÌNH THỦ KHO & SỔ QUYẾT ĐỊNH – THIÊN CƠ CÁC

> Chỉ mở đọc khi đổi AI giữa chừng, nối tiếp việc đang dở, ghi biên bản bàn luận 5 ý hoặc đồng bộ GitHub.
> Phiên bản: 21/12/2026 – v1.1, MÃ THỦ KHO R2 (gọt nhẹ theo đúng mốc cần dùng và thêm mẫu bàn giao ngắn của Claude).

---

## 1. NỐI TIẾP TIẾN ĐỘ & BÀN GIAO GIỮA CÁC AI

- Khi bắt đầu làm tiếp một việc đang dở hoặc vừa chuyển từ AI khác sang, đọc mục mới nhất ở đầu `quy-chuan/Nhat Ky Tien Do.md` và chạy `git status -sb` (chỉ chạy thêm `git log -n 5` khi thấy có commit mới chưa ghi sổ).
- **Bàn giao nhanh từ Claude sang Antigravity:** Khi Claude được anh Tidu gọi làm một phần việc, cuối lượt Claude trả kèm 3 dòng tóm tắt: *(1) Việc vừa làm & các file đã chạm; (2) Kết quả kiểm tra; (3) Việc còn để lại*. Antigravity cập nhật mục đó vào `Nhat Ky Tien Do.md` ở cuối đợt.

## 2. GHI NHẬT KÝ TIẾN ĐỘ & SỔ BÀN LUẬN 5 Ý

- **Nhật ký tiến độ (`quy-chuan/Nhat Ky Tien Do.md`):** Cập nhật gọn ở cuối một đợt làm tính năng lớn hoặc trước khi đóng gói / đẩy Git (gồm ngày, việc đã xong, kết quả kiểm tra và trạng thái Git).
- **Sổ bàn luận (`quy-chuan/ban-luan/Ban luan - YYYY-MM-DD - <chu-de>.md`):** Khi anh Tidu chốt xong một quyết định thiết kế sản phẩm quan trọng, ghi gọn đúng **5 ý**:
  1. **Anh Tidu yêu cầu gì**
  2. **AI đề xuất / làm gì**
  3. **Tại sao anh Tidu chưa chọn hướng khác** (nếu có)
  4. **Tại sao anh Tidu đồng ý**
  5. **Phương án chốt**

## 3. ĐỒNG BỘ GITHUB (CHỈ KHI CÓ LỆNH CỦA ANH TIDU)

1. Thực hiện bước kiểm tra ở **Phần A** file `quy-chuan/Phat hanh Android.md` (`npm run check`) và báo kết quả gọn để anh Tidu duyệt trên máy.
2. Sau khi anh Tidu ra lệnh đẩy Git cho bản sửa mới nhất, kiểm tra `git status` để chắc chắn chỉ đưa mã nguồn và tài liệu sạch lên nhánh `main` của `https://github.com/Tidu84/thien-co-cac`, rồi chạy `git add`, `git commit`, `git push origin main`.
3. Nếu gặp xung đột khi kéo/đẩy Git, dừng lại và nêu gọn hai phương án để anh Tidu chọn bản giữ lại.

---

```text
[VERSION – THỦ KHO]
MÃ PHIÊN BẢN: TCC-ARCHIVIST-V2026-12-21-R2
```
