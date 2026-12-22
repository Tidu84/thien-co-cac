# PHÁT HÀNH ANDROID & GOOGLE PLAY STORE – THIÊN CƠ CÁC

> Tài liệu dành riêng cho các mốc chốt. Các phiên sửa lẻ thường ngày (Nhịp 1) bỏ qua file này để tiết kiệm token.
> - Khi anh Tidu bảo **đóng gói APK cài thử hoặc đẩy lên GitHub/Vercel (Nhịp 2)**: chỉ đọc **Phần A**.
> - Khi anh Tidu bảo **chuẩn bị đưa lên Google Play Store (Nhịp 3)**: đọc **cả Phần A và Phần B**.
> Phiên bản: 21/12/2026 – v1.1, MÃ PHÁT HÀNH R2 (tăng số phiên bản và gắn số bản vào tên file APK mỗi lần đóng gói để tránh cài nhầm bản cũ).

---

## PHẦN A – TRƯỚC KHI ĐÓNG GÓI APK THỬ MÁY HOẶC ĐẨY WEB (NHỊP 2)

1. **Rà các mục dùng chung khung vừa sửa:** Nếu vừa sửa một thành phần dùng cho nhiều chế độ (như khung Tướng mặt / Chỉ tay / Dáng người, hoặc hộp nhập ngày sinh `HoiMotLan`, hoặc bộ đọc giọng `VoiceContext`), kiểm nhanh các chế độ anh em trong cùng khung đó để đảm bảo đồng bộ.
2. **Kiểm cầu nối giữa Web và Android (khi đóng APK):**
   - Lời gọi máy chủ `/api/*` đi qua `mayChuService.ts` (trỏ đúng về `https://thien-co-cac.vercel.app` trên Android).
   - Chọn ảnh/camera, giọng đọc (`AndroidNativeTTS`), sao lưu tệp và sao chép văn bản đều có nhánh xử lý dành cho Android WebView (`MainActivity.java`).
3. **Chạy cổng kiểm tra tự động trên máy:**
   - Chạy `npm run check` tại thư mục gốc dự án (tự kiểm kiểu TypeScript `tsc --noEmit`, chạy toàn bộ bài kiểm thử Vitest và dựng `vite build`).
4. **Đóng gói APK cài thử (khi anh Tidu yêu cầu xuất APK):**
   - **Tăng số phiên bản trước khi đóng gói:** Mở `frontend/android/app/build.gradle`, tăng `versionCode` thêm `1` và cập nhật `versionName` tương ứng (ví dụ `1.0.12`, `1.0.13`...) để trình cài đặt Android nhận diện rõ bản nâng cấp mới và làm mới bộ nhớ đệm.
   - Đồng bộ tài nguyên Web sang Android: `npx cap copy android` trong `frontend/` (kiểm tra `frontend/android/capacitor.settings.gradle` trỏ đúng `../../node_modules/@capacitor/android/capacitor`).
   - Biên dịch bản ký số: `.\gradlew.bat assembleRelease` trong `frontend/android/`.
   - Xóa các file `.apk` cũ trong `release/` và chép duy nhất 1 file thành phẩm mang số phiên bản mới vào `release/ThienCoCac-<versionName>.apk` (ví dụ `release/ThienCoCac-1.0.12.apk`) để khi chép sang điện thoại không bao giờ bị trùng tên với bản cũ.

---

## PHẦN B – KHI CHUẨN BỊ ĐƯA LÊN GOOGLE PLAY STORE (NHỊP 3)

1. **Định danh & Mã phiên bản (`frontend/android/app/build.gradle`):**
   - Giữ nguyên `applicationId "com.thiencocac.app"`.
   - Tăng `versionCode` lên số nguyên kế tiếp cao hơn bản đã tải lên Play Console gần nhất và cập nhật `versionName` tương ứng.
   - Kiểm tra `targetSdkVersion` và `compileSdkVersion` trong `frontend/android/variables.gradle` đáp ứng mức tối thiểu Google Play quy định tại thời điểm nộp bản mới.
2. **Quyền ứng dụng tối giản (`AndroidManifest.xml`):**
   - Chỉ giữ các quyền tính năng thực sự đang dùng (`INTERNET`, `CAMERA`, `MODIFY_AUDIO_SETTINGS`); lấy ảnh có sẵn thông qua bộ chọn ảnh hệ thống từng tấm (`ACTION_GET_CONTENT`) để người dùng chủ động chọn mà không cần xin quyền quét toàn bộ bộ nhớ ảnh của máy.
3. **Chính sách quyền riêng tư & Tờ khai An toàn dữ liệu (Data Safety):**
   - Đảm bảo đường dẫn Chính sách quyền riêng tư hoạt động công khai và khớp với tờ khai Data Safety trên Google Play Console: nêu rõ tên/ngày sinh và ảnh mặt/bàn tay lưu cục bộ trên máy người dùng (hoặc đồng bộ ngăn riêng theo thiết bị trên Firebase), ảnh xem tướng chỉ gửi qua kết nối mã hóa HTTPS tới máy chủ luận tại thời điểm người dùng bấm xem và không lưu trữ làm kho ảnh riêng trên máy chủ.
4. **Nội dung hiển thị chuẩn chính sách Play Store:**
   - Rà các câu chữ hiển thị và lời nhắc chân trang giữ rõ tính chất văn hóa truyền thống, tham khảo và tự chiêm nghiệm tích cực (không khẳng định chẩn đoán sức khỏe/y khoa, tuổi thọ hay thu phí giải hạn).
5. **Xuất gói `.aab` nộp cửa hàng:**
   - Chạy `.\gradlew.bat bundleRelease` trong `frontend/android/`, ký bằng đúng khóa `thiencocac.keystore` của dự án, và lưu thành phẩm tại `release/XemBoi-NhanDuyen-TienCan-HeQua.aab`.

---

```text
[VERSION – PHÁT HÀNH]
MÃ PHIÊN BẢN: TCC-RELEASE-V2026-12-21-R2
```
