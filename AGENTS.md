# AGENTS.md — Dicot & Encot

Trạng thái 17/12/2026: **1.0.20** cho ba trình duyệt trên main — Firefox ở `dicot-encot/`, Chrome ở `chrome/`, Edge ở `edge/`. Người dùng đã xác nhận Firefox 1.0.20 chạy tốt trên Firefox thật. Chrome/Edge: test mock/Node 502 PASS ngoài QA mỗi bản, QA 346 = 325 PASS / 0 FAIL / 21 BLOCKED; Chrome/Edge thật, clipboard, chuột phải, service worker, console và Network **chưa kiểm chứng**. Nhánh `review/phan-bien` giữ nguyên ở 1.0.3 cho phản biện độc lập, không đồng bộ theo main, không merge khi chủ sở hữu chưa giao.

Quy tắc:

- Không coi mock/Node là bằng chứng trình duyệt thật; ghi rõ mỗi kết luận dựa trên bằng chứng nào, từng bản sao (local/ZIP/GitHub) đang ở phiên bản nào.
- Mỗi lần sửa code addon phải nâng phiên bản trong manifest và mọi nhãn liên quan, cập nhật `CHANGELOG.md` + `HUONG-DAN.txt` của bản đó, chạy lại toàn bộ test trong `tests/` của bản đó.
- Chrome và Edge dùng chung nền Chromium (logic/manifest giống hệt, chỉ khác nhãn/hướng dẫn); sửa một bản Chromium thì đồng bộ bản còn lại cùng lượt. Tính năng dùng chung sửa cả ba bản.
- Không thêm quyền, đường gọi mạng, dependency hay analytics nếu chủ sở hữu chưa duyệt. Quyền hiện tại: Firefox `contextMenus` + `storage`; Chrome/Edge thêm `sidePanel`.
- Không đưa secret, token, dữ liệu thật hay đường dẫn máy cá nhân vào kho. Dữ liệu trong test phải là dữ liệu giả.
- Icon PNG thật có sẵn trong `icons/` của từng bản; clone xong cài ngay theo README, không dùng bản icon mã hóa kèm script tạo lại. LICENSE giữ mọi quyền, kho công khai không phải mã nguồn mở.
- Phản biện ghi trên nhánh `review/phan-bien`, đúng thư mục của bên mình trong `docs/reviews/`; đọc `docs/reviews/YEU-CAU-PHAN-BIEN.md` trên nhánh đó trước. Không sửa code trong vòng phản biện và không merge nếu chủ sở hữu chưa giao.
