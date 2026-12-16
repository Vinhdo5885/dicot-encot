# Dicot & Encot — thay đổi

## 1.0.3 — 16/12/2026
Sửa 15 lỗi của kiểm toán QA 1.0.2 (BUG-01 đến BUG-15):
- Chuỗi rỗng chạy được ở mọi thuật toán và mọi hash; giao diện nói rõ kết quả rỗng.
- Tự nhận diện chấm điểm từng khả năng, chỉ tự chọn khi rõ (≥80/100 và hơn khả năng
  thứ hai ≥20 điểm); mã mơ hồ hiện danh sách cho người dùng chọn, ROT13 là khả năng thấp.
- JWT kiểm tra định dạng Base64URL cả 3 phần, cảnh báo Payload nhạy cảm, đối chiếu
  exp/nbf/iat với giờ máy, vẫn ghi rõ không xác minh chữ ký.
- Dữ liệu tạm chuột phải hết hạn sau 2 phút, được dọn khi service worker khởi động;
  lỗi lưu tạm/mở cửa sổ đều có thông báo nhìn thấy được.
- Giới hạn kích thước theo loại mã và chiều xử lý, thông báo rõ giới hạn.
- So sánh hai nội dung bằng hash, mặc định SHA-256.
- Thêm Base64URL; URL tách thành phần và toàn bộ link; từ chối surrogate đơn lẻ;
  cảnh báo MD5/SHA-1 yếu và hash thường không phải cách lưu mật khẩu.
- LICENSE giữ mọi quyền, bảng HTML5 tách riêng có ghi nguồn đối chiếu, test trong gói.
Chưa kiểm chứng trên Chrome thật (popup, menu, clipboard, mạng runtime).

## 1.0.2 — 16/12/2026
Tên Dicot & Encot, logo, tự rà và sửa lỗi Base64/Base32/HTML/URL/Hex/JWT/tự nhận diện.

## 1.0.1 — 16/12/2026
Việt hóa giao diện.

## 1.0.0 — 16/12/2026
Bản đầu: chuột phải giải mã, ô nhập code, hash.
