# AGENTS.md — Dicot & Encot

Trạng thái 16/12/2026: addon **1.0.3** ở `dicot-encot/`, sửa BUG-01 đến BUG-15 của kiểm toán 1.0.2 (`docs/QA-AUDIT-1.0.2/`, đối chiếu ở `docs/BAO-CAO-SUA-1.0.3.md`). Test Node/mock: 101 + 69 đạt; QA 346 = 325 PASS / 0 FAIL / 21 BLOCKED. Chrome thật, clipboard, chuột phải, service worker, console và Network **chưa kiểm chứng**.

Quy tắc:

- Không coi mock/Node là bằng chứng Chrome thật; ghi rõ mỗi kết luận dựa trên bằng chứng nào.
- Mỗi lần sửa code addon phải nâng phiên bản trong manifest và mọi nhãn liên quan, cập nhật `dicot-encot/CHANGELOG.md`, chạy lại 3 bộ test.
- Không thêm quyền Chrome, đường gọi mạng, dependency hay analytics nếu chủ sở hữu chưa duyệt. Quyền hiện tại chỉ `contextMenus` và `storage`.
- Không đưa secret, token, dữ liệu thật hay đường dẫn máy cá nhân vào kho. JWT trong test phải là JWT giả.
- Icon PNG thật có sẵn trong `dicot-encot/icons/`; clone xong Load unpacked thư mục `dicot-encot` ngay. LICENSE giữ mọi quyền, kho công khai không phải mã nguồn mở.
- Phản biện ghi trên nhánh `review/phan-bien`, đúng thư mục của bên mình trong `docs/reviews/`; đọc `docs/reviews/YEU-CAU-PHAN-BIEN.md` trên nhánh đó trước. Không sửa code trong vòng phản biện và không merge nếu chủ sở hữu chưa giao.
