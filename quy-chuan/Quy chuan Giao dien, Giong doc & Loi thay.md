# QUY CHUẨN GIAO DIỆN, GIỌNG ĐỌC & NHÂN VẬT – THIÊN CƠ CÁC

> Chỉ mở đọc khi sửa giao diện lớn, bố cục điện thoại, giọng đọc hoặc hình ảnh nhân vật.
> (Phần đóng gói APK và phát hành Play Store đặt riêng tại `quy-chuan/Phat hanh Android.md`).
> Phiên bản: 21/12/2026 – v1.2, MÃ GIAO DIỆN R3 (chuyển sang câu khẳng định và tách phần Android sang file phát hành riêng).

---

## 1. BỐ CỤC ƯU TIÊN ĐIỆN THOẠI (MOBILE-FIRST)

- Thiết kế mọi màn hình vừa vặn từ bề ngang 360px trở lên cho trình duyệt di động và Android WebView: vùng chạm nút đủ lớn, ít tầng khung lồng nhau, chữ sáng rõ trên nền tối.
- Giữ trang chính gồm lời chào gọn, thẻ *Nhịp hôm nay*, các ô môn xem lớn dễ chạm và thanh 4 nút cố định dưới đáy màn hình (`Trang chính`, `Sổ của tôi`, `Hỏi thầy`, `Tài khoản`).
- Khi người dùng mới mở app, giữ trang chính thông thoáng để họ tự chọn môn; chỉ mở bảng *"Thầy hỏi bạn một lần thôi"* (`HoiMotLan.tsx`) đúng lúc họ bấm vào mục cần ngày sinh (*Tử Vi, Thần số học, Hợp duyên, La bàn*) hoặc tự bấm *"Thêm ngày sinh"*.
- Luôn hiển thị rõ 3 trạng thái: đang tải (có chữ giải thích ngắn), trống dữ liệu và thông báo nhẹ nhàng khi cần thử lại.

## 2. GIỌNG ĐỌC & ÂM THANH (`VoiceContext.tsx`, `giongThay.ts`)

- Chọn giọng đọc đối ứng với giới tính người xem: người xem **Nam** mặc định nghe giọng **Nữ** (*Nguyệt Cơ Tiên Nương*); người xem **Nữ** hoặc chưa khai giới tính mặc định nghe giọng **Nam** (*Thiên Cơ Chân Nhân*).
- Giữ nút bật/tắt tiếng rõ ràng; khi ở trạng thái tắt tiếng thì dừng và giữ yên mọi luồng âm thanh.
- Mở khóa âm thanh từ cú chạm đầu tiên của người dùng trên điện thoại; trên Android ưu tiên cầu nối `AndroidNativeTTS` (tự chia câu với bài dài để đọc liền mạch), trên Web ưu tiên giọng tiếng Việt tự nhiên của máy và dự phòng bằng luồng đọc trực tuyến.

## 3. NHÂN VẬT & HÌNH MINH HỌA

- Giữ nhất quán tạo hình Á Đông huyền bí của hai nhân vật (`manga_master.jpg`, `nguyet_co_teppi.jpg`) và bộ hình mẫu chỉ tay nét vẽ bút bi có ghi tên đường chỉ ngay trên hình.
- Nén gọn mọi ảnh tĩnh trước khi thêm vào `frontend/public/assets/` để trang mở nhanh trên mạng di động và giữ nhẹ bộ cài.

---

```text
[VERSION – GIAO DIỆN]
MÃ PHIÊN BẢN: TCC-UI-V2026-12-21-R3
```
