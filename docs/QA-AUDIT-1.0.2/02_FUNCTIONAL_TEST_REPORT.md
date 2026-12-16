# 02. Encode / Decode / Auto Detect

Bằng chứng: `07_TEST_CASES.csv` (ENC 162, DEC 44, AUT 16), script `evidence/qa-tests.js`, log `evidence/test-output.txt`.

## Phương pháp độc lập

Không chỉ round-trip bằng chính addon. Base64, Hex, Binary đối chiếu Node Buffer; Base32 đối chiếu test vector RFC 4648; HTML, Unicode, ROT13 dùng vector thủ công; URL đối chiếu `encodeURIComponent` chuẩn, với lưu ý addon dùng chính API đó nên đây là đối chiếu API chứ không phải một cài đặt độc lập thứ hai.

## Kết quả

- Round-trip: 8 thuật toán nhân 16 bộ dữ liệu đều đúng, gồm Hello World, Dicot & Encot, tiếng Việt có dấu, emoji 😀🚀❤️, Trung, Nhật, Hàn, Unicode kết hợp, `< > & " '`, `+ / = % ? # & =`, xuống dòng, tab, nhiều khoảng trắng, một ký tự và văn bản lặp dài.
- Chuỗi rỗng: FAIL cả 8 thuật toán (ENC-017, 034, 051, 068, 085, 102, 119, 136), Medium. Addon báo "Dán code hoặc nội dung vào ô nhập trước." thay vì trả chuỗi rỗng.
- Base64: padding, không padding, Base64URL khi giải, xuống dòng đều đúng; sai định dạng và chỉ dấu `=` báo lỗi. Chỉ xuất Base64 chuẩn, không lựa chọn Base64URL (ENC-162, Low).
- URL: %20, %2F, %25, UTF-8, dấu `+` đúng; `%ZZ` và `%2` cụt báo lỗi. Không phân biệt encodeURIComponent và encodeURI, nên dán cả URL sẽ mã hóa cả `://?=` (DEC-020, Low).
- HTML: named, numeric, hex entity, `&` không hoàn chỉnh giữ nguyên, entity lồng nhau giải một lớp, tên lạ giữ nguyên.
- Unicode: surrogate pair, emoji, ký tự kết hợp đúng; escape sai và vượt U+10FFFF báo lỗi. Lone surrogate `\uD83D` trả surrogate đơn không hợp lệ (DEC-031, Low).
- Hex: hoa/thường, dấu cách, `0x` từng byte đúng; lẻ ký tự, ký tự lạ, không phải UTF-8 báo lỗi.
- Binary: 8-bit và dấu cách đúng; độ dài sai và ký tự 2 báo lỗi.
- Base32: RFC 4648 hai chiều, chữ thường, không padding đúng; ngoài bảng chữ báo lỗi.
- ROT13: hoa, thường, số, ký tự đặc biệt và hai lần về gốc đúng.

## Auto Detect

Đúng: Base64, URL, Unicode, HTML, Hex, Binary, Base32 có và không padding, văn bản tiếng Việt thường và `!!!` bị từ chối.

FAIL:
- AUT-009 ROT13 `Uryyb Jbeyq` không nhận diện. Từ chối an toàn, nhưng không đạt danh sách chức năng kiểm thử.
- AUT-012 `4141` tự thành `AA`; AUT-013 `TWFu` tự thành `Man`; AUT-014 `a b` tự thành `i` vì khoảng trắng bị loại trước khi xét Base64.
- AUT-015 `SGVsbG8=%20` bị giải một phần theo URL thành `SGVsbG8= `.

Thuật toán ưu tiên cứng: JWT, Unicode, HTML, URL, Binary, Base32 có padding, Hex, Base64, Base32; lấy kết quả đọc được đầu tiên và chỉ nêu tên loại đã chọn. Không điểm tin cậy, không cảnh báo mơ hồ, không cho xem ứng viên khác. Đây là lỗi Medium về biến đổi dữ liệu, dù người dùng vẫn chọn tay được.
