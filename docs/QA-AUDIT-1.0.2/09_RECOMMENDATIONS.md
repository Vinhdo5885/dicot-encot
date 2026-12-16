# 09. Đề xuất khắc phục

Kiểm toán không sửa sản phẩm. Thứ tự đề xuất:

## Trước khi phát hành rộng

1. Chạy toàn bộ UI-001 tới UI-010, CTX-001 tới CTX-009 trên Chrome thật, gồm service worker khởi động lại, console và Network DevTools với dữ liệu giả. Chỉ sau đó mới xét OFFLINE VERIFIED và APPROVED.
2. Bắt lỗi storage/windows và báo rõ cho người dùng; đặt TTL ngắn hoặc xóa khóa pending mồ côi khi service worker khởi động.
3. Giới hạn kích thước theo thuật toán hoặc cảnh báo trước dữ liệu lớn, nhất là Binary và Unicode.
4. Auto Detect: trả danh sách khả năng kèm lý do, không tự chọn khi nhiều ứng viên đọc được; không loại khoảng trắng trong chữ thường; xét ROT13 chỉ như khả năng có điểm thấp.

## Đúng chức năng

5. Cho phép chuỗi rỗng ở codec, để giao diện quyết định nhắc nhập; ít nhất hash rỗng phải chạy.
6. Kiểm tra định dạng Base64URL của chữ ký JWT dù không xác minh mật mã; thêm dòng Payload có thể nhạy cảm và exp/nbf/iat không được đánh giá, hoặc đánh giá thời gian rõ ràng.
7. Thêm so sánh hai nội dung bằng SHA-256 nếu đây là nhu cầu sản phẩm; ghi rõ collision và không dùng MD5/SHA-1 cho bảo mật.

## Hoàn thiện

8. Lựa chọn Base64URL và encodeURI riêng; từ chối lone surrogate.
9. Đưa test vào repo, thêm LICENSE, ghi nguồn bảng HTML5, tách bảng khỏi codec.js và có changelog.
10. Kiểm tra clipboard, chiều cao popup, màn hình thấp và dark mode trên Chrome thật.

Rủi ro còn lại lớn nhất không phải thuật toán mà là toàn bộ runtime extension chưa được chứng minh.
