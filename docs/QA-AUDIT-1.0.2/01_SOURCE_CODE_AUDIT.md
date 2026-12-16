# 01. Kiểm toán mã nguồn và kiến trúc

## Inventory

Thư mục sản phẩm: thư mục sản phẩm `dicot-encot/` của bản 1.0.2 (bản gốc lúc kiểm toán, không nằm trong kho này), 11 file, 82.684 byte.

```text
dicot-encot/
├── manifest.json      MV3, Dicot & Encot 1.0.2
├── codec.js           339 dòng, 45.715 byte, toàn bộ thuật toán
├── background.js      78 dòng, Context Menu + cửa sổ kết quả
├── popup.html         62 dòng
├── popup.js           76 dòng
├── popup.css          139 dòng, sáng/tối
├── HUONG-DAN.txt
└── icons/             16, 32, 48, 128 px
```

Không content script, không package.json, không thư viện bên thứ ba, không CDN, không script build. Dependency audit: không có dependency để kiểm tra phiên bản, license hay lỗ hổng; chỉ dùng API Chrome, TextEncoder/TextDecoder và Web Crypto. Test hiện có là `../test.js` ngoài gói sản phẩm, mock 69/69 khi chạy lại.

Runtime có sẵn: Node v24.22.1, Bun 1.4.4, Python 3.12.3. Không có Chrome/Chromium; Chrome Mac offline.

## Kiến trúc

- `codec.js` là module UMD dùng chung cho popup và service worker, nên hai đường không lệch thuật toán. Hàm chính: Base64 dòng 19-45, Base32 47-85, HTML 89-114, Unicode 116-135, Hex 137, Binary 147, ROT13 157, JWT 164, SHA 182, MD5 tự cài 187-251, Auto Detect 257-286, điều phối `convert` 288.
- Giải mã byte dùng TextDecoder UTF-8 `fatal: true`, nên dữ liệu không phải UTF-8 bị báo lỗi thay vì ra ký tự thay thế. Hệ quả: addon chỉ xử lý văn bản, không dữ liệu nhị phân tùy ý.
- Lỗi thuật toán ném Error tiếng Việt; popup hiện thông báo và xóa kết quả cũ. Ngoại lệ chưa bắt: `chrome.storage.session.set` và `chrome.windows.create` ở background.js:68-77, và `loadContextResult()` ở popup.js:62-76 nếu storage lỗi.
- `convert` chặn input rỗng ở dòng 289 trước mọi thuật toán: nguyên nhân chung của 13 FAIL.
- Auto Detect là danh sách ứng viên theo regex rồi lấy kết quả đọc được đầu tiên (codec.js:257-286), không điểm tin cậy, không danh sách khả năng, không ROT13.
- MD5 tự cài thay vì Web Crypto (Web Crypto không có MD5); đã khớp Node crypto ở ca thường, tiếng Việt, emoji, xuống dòng và 100.000 ký tự.
- Bảng `HTML_NAMED` 2.125 tên nằm trên một dòng 32.998 ký tự (dòng 87), không ghi nguồn. Khó rà soát và diff.
- Không giới hạn input, không worker riêng cho dữ liệu lớn, không hủy tác vụ. Codec không giữ trạng thái giữa các lần gọi; 200 vòng đổi thuật toán kèm lỗi xen kẽ không trộn kết quả.
- MV3: service worker đăng ký menu ở onInstalled và onStartup, mỗi lần removeAll rồi tạo lại. Hai sự kiện gần nhau có thể đua nhau về lý thuyết; chưa tái hiện vì không có Chrome.
- Không LICENSE, không changelog trong gói, không test trong gói.
