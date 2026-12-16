# 00. Tổng quan kiểm toán Dicot & Encot 1.0.2

Ngày: 16/12/2026. Đối tượng: thư mục sản phẩm `dicot-encot/` của bản 1.0.2 (bản gốc lúc kiểm toán, không nằm trong kho này) (Dicot & Encot, version 1.0.2, Manifest V3). Chế độ: AUDIT ONLY, không sửa sản phẩm. Hash SHA-256 toàn bộ file sản phẩm trước và sau kiểm toán giống nhau (`evidence/product-hashes-before.txt`, `evidence/product-hashes-after.txt`).

Lưu ý độc lập: kiểm toán do cùng hệ Muse đã xây addon thực hiện, bằng test script và tham chiếu độc lập riêng, nhưng không phải độc lập tổ chức. Kết luận cần được đọc với giới hạn đó.

## Kết quả

| Trạng thái | Số test case |
|---|---:|
| PASS | 293 |
| FAIL | 31 |
| BLOCKED | 21 |
| NOT TESTED | 1 |
| Tổng | 346 |

FAIL gồm 23 Medium, 8 Low; không có Critical hay High trong phạm vi đã thực thi. 31 FAIL gom thành 8 lỗi Medium và 7 vấn đề Low (xem `08_BUG_REPORT.md`); riêng lỗi chuỗi rỗng chiếm 13 test case.

Môi trường: Node v24.22.1, Bun 1.4.4, Python 3.12.3. Không có Chrome/Chromium trong workspace và Chrome trên Mac của người dùng đang offline lúc kiểm toán, nên toàn bộ popup, Context Menu, service worker, clipboard, console và quan sát mạng runtime là BLOCKED. Mock cũ 69/69 được chạy lại để lưu bằng chứng nhưng không tính là runtime PASS.

## Điểm đạt đã thực thi

- Round-trip 8 thuật toán với 16 bộ dữ liệu (tiếng Việt, emoji, Trung/Nhật/Hàn, Unicode kết hợp, ký tự đặc biệt, xuống dòng/tab, một ký tự, văn bản dài): đúng toàn bộ, trừ chuỗi rỗng tách riêng.
- Base64/Hex/Binary khớp Node Buffer; Base32 khớp test vector RFC 4648; MD5 và SHA khớp Node crypto ở mọi ca không rỗng.
- JWT giả đọc đúng tiếng Việt, dữ liệu lồng nhau và đủ kiểu JSON; ghi rõ chữ ký không kiểm tra.
- Quét tĩnh: không fetch/XHR/WebSocket/sendBeacon, không URL ngoài, không innerHTML/eval, không analytics, không dependency.
- Manifest chỉ xin `contextMenus` và `storage`; không host_permissions, content script hay web_accessible_resources.

## Vấn đề chính

1. Chuỗi rỗng bị chặn cho mọi thuật toán và mọi hash (codec.js:289).
2. Tự nhận diện biến đổi dữ liệu mơ hồ không cảnh báo: `4141` thành `AA`, `a b` thành `i`, chuỗi trộn bị giải một phần; không nhận ROT13.
3. Đường chuột phải lưu nguyên input/output, kể cả JWT, vào `chrome.storage.session` không TTL; lỗi quota ngoài try nên có thể im lặng không mở cửa sổ.
4. Không giới hạn kích thước input, xử lý đồng bộ; không có chức năng so sánh hai nội dung bằng hash.
5. Offline mới có bằng chứng mã nguồn, chưa có bằng chứng runtime: **OFFLINE NOT VERIFIED**.

## Đánh giá năm nhóm

| Nhóm | Đánh giá |
|---|---|
| Functional Correctness | Lõi thuật toán tốt; chuỗi rỗng, Auto Detect mơ hồ và thiếu so sánh hash là lỗi thật |
| Security & Privacy | Bề mặt tấn công nhỏ, không mạng trong mã nguồn; lưu tạm dữ liệu nhạy cảm và runtime chưa kiểm chứng |
| Code Quality & Architecture | Nhỏ, dùng chung codec; bảng HTML 32.998 ký tự một dòng, không test/license trong gói |
| Performance & Stability | Node nhanh tới 1 MB, 200 vòng ổn định; popup Chrome chưa đo, không giới hạn input |
| Compatibility & Maintainability | MV3 đúng cấu trúc tĩnh; tương thích Chrome thật chưa có bằng chứng |

## Kết luận

**INCONCLUSIVE.** Lõi đã kiểm chứng không có lỗi Critical/High, nhưng popup, Context Menu, service worker và hành vi mạng runtime chưa chạy được lần nào trong môi trường kiểm toán, nên không đủ bằng chứng để APPROVED hay APPROVED WITH CONDITIONS cho toàn bộ extension.
