# Dicot & Encot

Addon Chrome (Manifest V3) tiếng Việt để mã hóa, giải mã và tạo hash ngay trong trình duyệt. **Phiên bản hiện tại: 1.0.3.**

- Tô đen đoạn mã trên trang web > chuột phải > **Giải mã** > Tự nhận diện hoặc chọn đúng loại.
- Popup có ô nhập code để Mã hóa, Giải mã, Hash và so sánh hai nội dung bằng hash.
- Loại mã: Base64, Base64URL, URL thành phần, URL toàn bộ link, HTML, Unicode, Hex, Nhị phân, Base32, ROT13; đọc Header/Payload JWT (chỉ kiểm tra định dạng, **không xác minh chữ ký**).
- Hash: MD5 (yếu), SHA-1 (yếu), SHA-256, SHA-384, SHA-512. Hash là một chiều; hash thường không phải cách lưu mật khẩu.
- Tự nhận diện chấm điểm các khả năng: mã mơ hồ như `4141` sẽ hiện lựa chọn kèm mức tin cậy, không tự đoán; ROT13 luôn là khả năng thấp.
- Quyền trong manifest chỉ gồm `contextMenus` và `storage`. Mã nguồn không có đường gọi mạng, dependency hay analytics; tuy vậy **offline trên Chrome thật chưa được chứng minh bằng Network DevTools**.

Addon không phá mật khẩu, không giải ngược hash, không đọc QR và không giải dữ liệu cần khóa bí mật như AES.

## Cấu trúc

```text
dicot-encot/          mã nguồn addon 1.0.3 (kèm tests/, CHANGELOG.md, LICENSE)
assets/               icon dạng chữ (Base64 + SHA-256)
scripts/              lệnh tạo lại icon PNG
docs/                 báo cáo sửa 1.0.3 và kiểm toán QA của bản 1.0.2
AGENTS.md             trạng thái và quy tắc cho AI/người phản biện
```

Kho này chỉ chứa file chữ, nên **không có PNG trực tiếp**. ZIP phát hành mới có PNG thật.

## Cài từ bản clone

1. Clone kho này.
2. Ở thư mục gốc kho, chạy `node scripts/tao-icon-png.js` để tạo 4 icon PNG vào `dicot-encot/icons/` (lệnh tự kiểm tra SHA-256).
3. Mở `chrome://extensions`, bật **Developer mode**, bấm **Load unpacked**, chọn thư mục `dicot-encot`.
4. Ghim biểu tượng Dicot & Encot. Nếu đã cài bản cũ thì gỡ bản cũ trước.

## Cài từ ZIP

Giải nén ZIP phát hành (đã có PNG thật, không cần chạy lệnh tạo icon), rồi Load unpacked thư mục `dicot-encot` như trên. Chi tiết trong `dicot-encot/HUONG-DAN.txt`.

## Chạy test

Cần Node.js, không cần cài package. Từ thư mục `dicot-encot/` (bản clone nên tạo icon trước):

```bash
node tests/run-tests.js
node tests/regression-69.js
node tests/qa-346.js
```

Kết quả lần chạy 16/12/2026, **Node + DOM/Chrome giả lập**:

- `run-tests.js`: **101 PASS, 0 FAIL**
- `regression-69.js`: **69 PASS, 0 FAIL**
- `qa-346.js`: **346 ca — 325 PASS, 0 FAIL, 21 BLOCKED, 0 NOT TESTED** (bộ này ghi `qa-results.csv` và `qa-results.json` cạnh script khi chạy)

## Chưa kiểm chứng

21 ca BLOCKED là Chrome thật: cài Load unpacked, mở/đóng popup và mọi nút, clipboard thật, menu chuột phải trên trang thật và trang động, service worker khởi động lại, console, Network DevTools, chiều cao popup và dark mode. **Test giả lập không thay các ca này**, và bản 1.0.3 chưa được kết luận đạt trên Chrome thật.

Kiểm toán trong `docs/QA-AUDIT-1.0.2/` là của bản 1.0.2, không phải kết luận cho 1.0.3. Đối chiếu cách sửa BUG-01 đến BUG-15 ở `docs/BAO-CAO-SUA-1.0.3.md`.

## Bản quyền

Kho công khai để đọc và phản biện, nhưng phần mềm **không phải mã nguồn mở**: `dicot-encot/LICENSE` giữ mọi quyền (all rights reserved).
