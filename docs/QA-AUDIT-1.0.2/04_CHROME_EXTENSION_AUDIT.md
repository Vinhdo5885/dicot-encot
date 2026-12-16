# 04. Chrome Extension: popup, Context Menu, Manifest

## Giới hạn môi trường

Không có Chrome/Chromium trong workspace; Chrome trên Mac đang offline lúc kiểm toán. Vì vậy UI-001 tới UI-010 và CTX-001 tới CTX-009 đều BLOCKED: mở/đóng popup, mọi nút, clipboard, lỗi trên giao diện, nội dung dài, chiều cao, dark mode, menu chuột phải, trang động, service worker khởi động lại, menu sau khởi động lại và console errors chưa được chạy thật. Mock cũ 69/69 ở `evidence/existing-mock-test.txt` chỉ chứng minh logic với DOM/Chrome giả, không được tính runtime.

## Manifest đã đọc

- `manifest_version: 3`, tên Dicot & Encot, version 1.0.2.
- `permissions: [contextMenus, storage]`.
- Không `host_permissions`, `content_scripts`, `web_accessible_resources`, `clipboardRead`, `clipboardWrite`.
- `background.service_worker: background.js`, `action.default_popup: popup.html`, icon 16/32/48/128 có thật.
- CSP không khai báo riêng, dùng mặc định MV3.

Least Privilege đạt ở mức tĩnh: hai quyền đều có đường dùng thật, contextMenus cho menu chuột phải và storage cho chuyển kết quả sang cửa sổ. Không quyền đọc trang web; đoạn tô đen do Chrome cấp qua sự kiện menu.

## Rủi ro cần chạy Chrome mới chốt được

- `navigator.clipboard.writeText` không có `clipboardWrite`; có đường lui chọn chữ rồi Cmd/Ctrl+C, nhưng hành vi thật BLOCKED.
- Cửa sổ kết quả cố định 460x680 (background.js:71-77), có thể vượt màn hình thấp.
- Đoạn chọn lớn có thể vượt quota `chrome.storage.session`; lỗi không được bắt.
- Popup action cao tối đa theo Chrome, textarea còn cho kéo giãn dọc; chiều cao thật và cuộn chưa đo.
- Tương thích MV3 chỉ đúng cấu trúc tĩnh, chưa có kết luận tương thích runtime.
