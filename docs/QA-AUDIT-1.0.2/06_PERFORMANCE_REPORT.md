# 06. Hiệu năng và ổn định

Đo trong Node v24.22.1 bằng `evidence/qa-tests.js`, input ASCII `a` lặp. Heap là chênh lệch `heapUsed` trước/sau, bị garbage collector làm nhiễu, có ca âm; chỉ đọc như dấu hiệu, không phải đỉnh bộ nhớ. Số này không phải độ phản hồi popup Chrome.

| Ca | Thời gian | Heap Δ | Ký tự ra |
|---|---:|---:|---:|
| Base64 1 MB | 16,1 ms | 11,5 MB | 1.398.104 |
| Hex 1 MB | 287,6 ms | 71,5 MB | 2.097.152 |
| Binary 1 MB | 357,5 ms | 17,6 MB | 9.437.183 |
| Base32 1 MB | 147,3 ms | 14,4 MB | 1.677.728 |
| Unicode 1 MB | 297,1 ms | 59,5 MB | 6.291.456 |
| HTML 1 MB | 61,0 ms | 17,3 MB | 1.048.576 |
| SHA-256 1 MB | 12,1 ms | 0 MB | 64 |
| MD5 tự cài 1 MB | 81,4 ms | nhiễu GC | 32 |
| Base64 5 MB | 83,9 ms | 57,4 MB | 6.990.508 |
| SHA-256 5 MB | 14,8 ms | 0 MB | 64 |

1 KB và 100 KB của cùng các thuật toán đều hoàn thành, chi tiết trong `evidence/test-output.txt` và PER case ở CSV. Binary/Unicode 5 MB là NOT TESTED có chủ ý: Binary dự kiến khoảng 47 MB ký tự và popup đồng bộ, cần đo có kiểm soát trên Chrome thật thay vì ép trong kiểm toán này.

Ổn định codec: 200 vòng đổi thuật toán, mỗi vòng input khác nhau và một input lỗi xen kẽ, 200/200 đúng, không trộn kết quả cũ. Mở/đóng popup, xóa/nhập lại và phục hồi giao diện sau lỗi là BLOCKED vì không có Chrome.

Nhận xét: lõi đủ nhanh cho văn bản thường. Rủi ro nằm ở hiển thị chuỗi hàng chục MB trong textarea và không có giới hạn hay xử lý nền, không nằm ở hash.
