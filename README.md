# Dicot & Encot

Addon tiếng Việt để mã hóa, giải mã và tạo hash ngay trong trình duyệt, chạy cục bộ trên máy. **Phiên bản hiện tại: 1.0.20** cho cả ba trình duyệt.

| Bản | Thư mục | Cách mở giao diện chính | Trạng thái kiểm chứng |
|---|---|---|---|
| Firefox | `dicot-encot/` | Bấm biểu tượng mở thanh bên (sidebar), bấm lại để đóng | Người dùng đã xác nhận chạy tốt trên Firefox thật 17/12/2026 |
| Chrome | `chrome/` | Bấm biểu tượng mở side panel bên phải | Test mock/Node đạt; Chrome thật chưa kiểm chứng |
| Edge | `edge/` | Bấm biểu tượng mở side panel bên phải | Test mock/Node đạt; Edge thật chưa kiểm chứng |

Tính năng chung:

- Tô đen đoạn mã trên trang web > chuột phải > **Dicot & Encot — Giải mã nhanh**: tự nhận diện Base64/XML/JSON/văn bản, kết quả pretty print có số dòng và tô màu trong bong bóng chat nhỏ, dropdown đổi loại mã, biểu tượng Decode/Encode, Copy/Tải về khi rê chuột.
- Giao diện chính ở thanh bên: dán/gõ mã vào ô lớn, biểu tượng ổ khóa mở Decode, ổ khóa đóng Encode, so sánh hai nội dung bằng hash, lịch sử (mặc định tắt, không lưu nội dung), thanh tìm ở đáy với Ctrl+F, đếm kết quả dạng 3/12 và ô tích **Tô sáng tất cả**.
- Loại mã: Base64, Base64URL, URL thành phần, URL toàn bộ link, HTML, Unicode, Hex, Nhị phân, Base32, ROT13; đọc Header/Payload JWT (chỉ kiểm tra định dạng, **không xác minh chữ ký**).
- Hash: MD5 (yếu), SHA-1 (yếu), SHA-256, SHA-384, SHA-512. Hash là một chiều; hash thường không phải cách lưu mật khẩu.
- Tự nhận diện chấm điểm: mã mơ hồ hiện lựa chọn kèm mức tin cậy, không tự đoán.
- Quyền: Firefox `contextMenus` + `storage`; Chrome/Edge thêm `sidePanel` để mở thanh bên phải. Không có host permission, content script, đường gọi mạng, dependency hay analytics trong mã nguồn.

Addon không phá mật khẩu, không giải ngược hash, không đọc QR và không giải dữ liệu cần khóa bí mật như AES.

## Cấu trúc

```text
dicot-encot/   mã nguồn Firefox 1.0.20 (kèm icons/ PNG thật, tests/, CHANGELOG.md, LICENSE)
chrome/        mã nguồn Chrome 1.0.20 (icons/ PNG thật, tests/, CHANGELOG.md, LICENSE)
edge/          mã nguồn Edge 1.0.20 (icons/ PNG thật, tests/, CHANGELOG.md, LICENSE)
docs/          báo cáo sửa 1.0.3 và kiểm toán QA của bản 1.0.2 (lịch sử)
AGENTS.md      trạng thái và quy tắc cho AI/người phản biện
```

Chrome và Edge dùng chung nền Chromium: logic và manifest giống hệt nhau, chỉ khác nhãn/hướng dẫn cài đặt trong `HUONG-DAN.txt` và `CHANGELOG.md`.

Nhánh `review/phan-bien` vẫn giữ nguyên ở bản **1.0.3** để phản biện độc lập, không đồng bộ theo main.

## Cài từ bản clone

- **Firefox** (bản chưa ký, cài tạm, tắt Firefox là mất): mở `about:debugging` > **This Firefox** > **Load Temporary Add-on…**, chọn file ZIP Firefox hoặc `dicot-encot/manifest.json`. Cần Firefox 115+. Chi tiết và cách chuyển thanh bên sang phải trong `dicot-encot/HUONG-DAN.txt`.
- **Chrome**: mở `chrome://extensions`, bật **Developer mode**, bấm **Load unpacked**, chọn thư mục `chrome/`. Chưa gửi Chrome Web Store.
- **Edge**: mở `edge://extensions`, bật **Developer mode**, bấm **Load unpacked**, chọn thư mục `edge/`. Chưa gửi Edge Add-ons.

Icon PNG thật có sẵn trong thư mục `icons/` của từng bản, không cần tạo thêm. Nếu đã cài bản cũ thì gỡ bản cũ trước.

## Chạy test

Cần Node.js, không cần cài package. Trong từng thư mục bản (`dicot-encot/`, `chrome/`, `edge/`), chạy các file trong `tests/` bằng `node tests/<tên>.js`. Bộ `qa-346.js` ghi `qa-results.csv`/`qa-results.json` cạnh script khi chạy.

Kết quả 17/12/2026, **Node + mock** (không phải trình duyệt thật):

- Firefox 1.0.20: **515 PASS** ngoài QA; QA 346 = **325 PASS, 0 FAIL, 21 BLOCKED**. Người dùng đã xác nhận bản này chạy tốt trên Firefox thật.
- Chrome 1.0.20: **502 PASS** ngoài QA (gồm `chromium-120.js` 12 PASS và `chromium-mock.js` 73 PASS); QA 346 = **325 PASS, 0 FAIL, 21 BLOCKED**.
- Edge 1.0.20: **502 PASS** ngoài QA; QA 346 = **325 PASS, 0 FAIL, 21 BLOCKED**.

21 ca BLOCKED là runtime trình duyệt thật (clipboard, menu chuột phải trên trang thật, service worker, console, Network). Với Chrome/Edge, các ca này **chưa kiểm chứng**; test giả lập không thay thế được.

Kiểm toán trong `docs/QA-AUDIT-1.0.2/` là của bản 1.0.2. Đối chiếu cách sửa BUG-01 đến BUG-15 ở `docs/BAO-CAO-SUA-1.0.3.md`.

## Bản quyền

Kho công khai để đọc và phản biện, nhưng phần mềm **không phải mã nguồn mở**: file `LICENSE` trong từng thư mục bản giữ mọi quyền (all rights reserved).
