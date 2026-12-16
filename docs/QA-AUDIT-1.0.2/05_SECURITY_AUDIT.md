# 05. Bảo mật và quyền riêng tư

## Đã thực thi

Quét tĩnh toàn bộ codec.js, popup.js, background.js, popup.html, manifest.json cho 0 kết quả với fetch, XMLHttpRequest, WebSocket, sendBeacon, URL http/https, CDN, innerHTML, outerHTML, document.write, eval, new Function, dynamic import, localStorage, sessionStorage, IndexedDB, cookie, console log, analytics và telemetry (SEC-001 tới SEC-007).

Kết quả hiển thị bằng `textarea.value` và `textContent` (SEC-008). Giải mã `&lt;script&gt;alert(1)&lt;/script&gt;` chỉ trả chuỗi; không có đường dựng DOM từ input trong mã nguồn. XSS runtime vẫn BLOCKED vì không có Chrome.

Input sai định dạng, JSON JWT sai, Unicode vượt phạm vi và byte không phải UTF-8 đều báo lỗi ở các ca đã chạy. Không dependency, không code từ xa, không API key, không host permission.

## Lỗi và giới hạn

- SEC-009 Medium: đường chuột phải lưu nguyên input và output vào `chrome.storage.session` (background.js:68-70). Popup đọc xong xóa ngay (popup.js:69), nhưng không TTL; cửa sổ không mở hoặc không đọc được thì dữ liệu, kể cả JWT, còn trong phiên Chrome.
- SEC-010 Medium: không giới hạn kích thước, thuật toán đồng bộ trên luồng giao diện. Binary 1 MB thành 9.437.183 ký tự trong Node; popup thật có thể treo lâu hơn số đo Node.
- SEC-011 Medium: `storage.session.set` và `windows.create` ngoài try; lỗi quota thành unhandled rejection, không cửa sổ, không thông báo.
- SEC-012 BLOCKED: không quan sát được lưu lượng mạng khi mở popup, encode, decode, Auto Detect, JWT, hash và Context Menu.

Phân biệt offline: mã nguồn không có khả năng gọi mạng trong các API đã quét và không có luồng gọi mạng; lưu lượng runtime chưa quan sát. Kết luận đúng là **OFFLINE NOT VERIFIED**, không phải OFFLINE VERIFIED.

Dependency và license: không thư viện đáng ngờ hay lỗi thời vì không có dependency. Không LICENSE và bảng HTML5 không ghi nguồn trong code (LIC-001, Low). Logo do người dùng cung cấp theo lịch sử chat; kiểm toán không xác minh quyền sở hữu logo.
