# 03. JWT và Hash

Chỉ dùng token giả tự tạo trong script, không dữ liệu thật. Bằng chứng: JWT 15 case, HSH 42 case trong `07_TEST_CASES.csv`.

## JWT

Đạt: đủ ba phần, Bearer, chữ ký rỗng, Header/Payload hợp lệ, tiếng Việt, object lồng nhau, số, boolean, null, array. Rỗng, thiếu phần, nhiều dấu chấm, Header/Payload sai JSON, Base64URL sai, Bearer không token và token bị cắt đều báo lỗi. Kết quả ghi rõ `Chữ ký: không kiểm tra`, không tuyên bố token hợp lệ, không thực thi nội dung, không log.

FAIL:
- JWT-005 Low: không cảnh báo Payload có thể chứa thông tin nhạy cảm.
- JWT-006 Low: `exp=1` vẫn chỉ hiển thị nguyên văn; alg, kid, exp, nbf, iat không được đánh giá và cũng không ghi rõ là không đánh giá.
- JWT-015 Medium theo tiêu chí test: thêm `###` vào chữ ký vẫn đọc được vì chữ ký không được kiểm tra cả định dạng. Không phải lỗ hổng xác thực vì addon đã ghi không kiểm tra chữ ký, nhưng dễ làm người dùng tưởng token nguyên vẹn.

Riêng tư: token dán trong popup không bị lưu bởi popup; token tô đen chuột phải bị lưu nguyên văn trong `chrome.storage.session` tới khi cửa sổ kết quả đọc, không TTL (SEC-009).

## Hash

MD5, SHA-1, SHA-256, SHA-384, SHA-512 khớp Node crypto với Hello World, tiếng Việt, emoji, xuống dòng và 100.000 ký tự. Độ dài 32/40/64/96/128, hex chữ thường, ổn định, lệch một ký tự cho digest khác ở các ca đã chạy, và giải ngược bị từ chối. Khác digest ở một ca không phải khẳng định tuyệt đối cho mọi cặp dữ liệu vì collision tồn tại về lý thuyết.

FAIL:
- Chuỗi rỗng cả năm thuật toán (HSH-001, 009, 017, 025, 033), Medium. Ví dụ kỳ vọng MD5 rỗng là digest chuẩn, thực tế addon báo chưa dán nội dung.
- HSH-041 Medium: không có chức năng so sánh hai nội dung; chỉ một ô nhập.
- HSH-042 Low: không cảnh báo MD5/SHA-1 không phù hợp bảo mật mật mã hiện đại, và SHA-256/384/512 không thay password hashing chuyên dụng như Argon2/bcrypt/scrypt. Hash không phải mã hóa; addon đúng ở chỗ không có khôi phục từ hash.
