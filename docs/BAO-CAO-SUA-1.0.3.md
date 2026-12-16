# Dicot & Encot 1.0.3 — báo cáo sửa lỗi kiểm toán

Ngày 16/12/2026. Gốc 1.0.2 giữ nguyên (hash toàn bộ file trước/sau giống nhau).
Bằng chứng: Node + DOM/Chrome giả lập. **Chrome thật chưa kiểm chứng.**

| Lỗi | Cách sửa | Test chứng minh |
|---|---|---|
| BUG-01 Chuỗi rỗng | Codec 10 loại trả chuỗi rỗng, 5 hash ra digest chuẩn, JWT/auto rỗng báo rõ; giao diện nói rõ kết quả rỗng, chép được | run-tests BUG-01; QA ENC/HSH rỗng |
| BUG-02 Tự nhận diện mơ hồ | Chấm điểm khả năng + lý do + tin cậy; chỉ tự chọn khi ≥80/100 và hơn khả năng thứ hai ≥20; mơ hồ hiện nút chọn ở cả popup và chuột phải; không loại khoảng trắng để ép Base64 | 4141, TWFu, a b, SGVsbG8=%20 đều mơ hồ; ca rõ tự chọn |
| BUG-03 ROT13 | Khả năng 20/100, không bao giờ tự chọn | Uryyb Jbeyq |
| BUG-04 JWT chữ ký | Cả 3 phần phải đúng Base64URL, `###` bị từ chối, chữ ký rỗng nêu rõ, vẫn ghi không xác minh mật mã | run-tests BUG-04; QA JWT-015 |
| BUG-05 TTL | Dữ liệu tạm 2 phút có timestamp, dọn khi service worker khởi động/cài/mỗi lần bấm menu, popup từ chối hết hạn | mock SW + popup |
| BUG-06 Giới hạn | Theo loại/chiều: mã hóa Nhị phân 262.144, Unicode 524.288, Hex/HTML/Base32/URL 1.048.576, Base64/ROT13 2.097.152 ký tự; giải mã tới 3.145.728; JWT 100.000; hash 6.291.456. Thông báo rõ giới hạn | biên đúng ngưỡng/trên ngưỡng, popup và chuột phải |
| BUG-07 Quota/cửa sổ | Bắt lỗi storage set/get/remove và windows.create; quota mở cửa sổ báo lỗi, mở cửa sổ hỏng thì xóa tạm + dấu `!` trên biểu tượng. Không thêm quyền | mock quota, cửa sổ hỏng, hỏng cả hai |
| BUG-08 So sánh hash | Mục riêng trong popup, mặc định SHA-256, GIỐNG/KHÁC + hai digest + cảnh báo va chạm | mock UI + codec |
| BUG-09 Base64URL | Loại riêng ở popup, menu, tự nhận diện; từ chối `+/` | run-tests |
| BUG-10 URL hai dạng | Thành phần (encodeURIComponent) và toàn bộ link (encodeURI) ở popup, menu, tự nhận diện link | run-tests |
| BUG-11 Surrogate đơn | Từ chối ở đầu vào, escape Unicode và thực thể HTML số; cặp đúng vẫn chạy | run-tests |
| BUG-12 JWT cảnh báo | Payload nhạy cảm; exp/nbf/iat đối chiếu giờ máy bằng Intl, nói rõ không kết luận token dùng được | run-tests |
| BUG-13 Hash yếu | Nhãn (yếu), trạng thái sau hash, hướng dẫn: MD5/SHA-1 yếu, hash thường không phải cách lưu mật khẩu | mock UI + tài liệu |
| BUG-14 LICENSE/bảng HTML | LICENSE giữ mọi quyền, không phải mã nguồn mở; bảng tách `html-entities.js`, đối chiếu khớp đúng 2.125 tên HTML5 chuẩn (Python html.entities.html5) ngày 16/12/2026 | đối chiếu máy + run-tests |
| BUG-15 Test/changelog | `tests/` 3 bộ chạy lại được + `CHANGELOG.md` trong gói | chạy thật dưới đây |

## Kết quả chạy thật (Node/mock)

- `node tests/run-tests.js`: **101 PASS, 0 FAIL** — mọi nút popup, 12 mục menu chuột phải, TTL, quota, quá lớn, clipboard giả và đường lui.
- `node tests/regression-69.js`: **69 PASS, 0 FAIL** — kỳ vọng chỉ sửa: menu 12 loại, phiên bản 1.0.3, mock có TTL/html-entities.
- `node tests/qa-346.js`: **346 ca — 325 PASS, 0 FAIL, 21 BLOCKED, 0 NOT TESTED.** Kỳ vọng sửa ở chỗ hành vi mới: mơ hồ không tự đoán, ROT13 khả năng thấp, ca hiệu năng vượt giới hạn bị chặn rõ là đạt thiết kế, Binary/Unicode 5 MB nay kiểm được là bị chặn. 21 BLOCKED giữ nguyên: popup/menu/service worker/clipboard/console/mạng trên Chrome thật.
- Quét tĩnh: không fetch/XHR/WebSocket/URL ngoài/innerHTML/eval/console log/dependency/secret; quyền chỉ `contextMenus`, `storage` như 1.0.2.

## Còn chưa kiểm chứng

Chrome thật: cài Load unpacked, mở popup, mọi nút, clipboard thật, menu chuột phải trên trang thật và trang động, service worker khởi động lại, console, Network DevTools (offline runtime), chiều cao popup, dark mode. Mock không thay các ca này.
