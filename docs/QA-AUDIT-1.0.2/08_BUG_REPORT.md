# 08. Báo cáo lỗi

Không có Critical hay High trong phạm vi đã thực thi. Bằng chứng từng ca ở `07_TEST_CASES.csv` và `evidence/test-output.txt`.

## Medium

### BUG-01 Chuỗi rỗng bị chặn toàn bộ
13 case: 8 thuật toán và 5 hash. `codec.js:289` chặn trước khi xét loại. Hash chuỗi rỗng là nhu cầu thật và có digest chuẩn.

### BUG-02 Auto Detect biến đổi dữ liệu mơ hồ
AUT-012 tới AUT-015. `4141` thành `AA`, `TWFu` thành `Man`, `a b` thành `i`, chuỗi trộn giải một phần. Không điểm tin cậy hay cảnh báo.

### BUG-03 Auto Detect không có ROT13
AUT-009. Từ chối an toàn nhưng thiếu một loại trong danh sách.

### BUG-04 JWT không kiểm tra định dạng chữ ký
JWT-015. Thêm `###` vào chữ ký vẫn đọc. Addon có ghi không kiểm tra chữ ký, nên không phải lỗ hổng xác thực, nhưng trình bày dễ gây hiểu nhầm token nguyên vẹn.

### BUG-05 Dữ liệu nhạy cảm trong storage.session không TTL
SEC-009, background.js:68-70. Chỉ xóa khi popup đọc được.

### BUG-06 Không giới hạn kích thước input
SEC-010. Xử lý đồng bộ, Binary và Unicode nở lớn, nguy cơ treo popup.

### BUG-07 Lỗi quota/cửa sổ không được bắt
SEC-011, background.js:68-77. Có thể im lặng không mở kết quả. Chưa tái hiện runtime.

### BUG-08 Không có so sánh hai nội dung bằng hash
HSH-041. Người dùng phải hash hai lần và tự so.

## Low

- BUG-09 Không xuất Base64URL riêng (ENC-162).
- BUG-10 Không phân biệt encodeURIComponent và encodeURI (DEC-020).
- BUG-11 Lone surrogate được trả nguyên (DEC-031).
- BUG-12 JWT không cảnh báo Payload nhạy cảm và không nêu exp/nbf/iat không được đánh giá (JWT-005, JWT-006).
- BUG-13 Không cảnh báo MD5/SHA-1 yếu và hash thường không phải password hashing (HSH-042).
- BUG-14 Không LICENSE, bảng HTML5 một dòng không ghi nguồn (LIC-001).
- BUG-15 Không test và changelog trong gói sản phẩm (ARC-005).

## BLOCKED không phải lỗi đã chứng minh

21 case Chrome runtime và mạng, cộng clipboard. Không được đọc thành đạt hay hỏng.
