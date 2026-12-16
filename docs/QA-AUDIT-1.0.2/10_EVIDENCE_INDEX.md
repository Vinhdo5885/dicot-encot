# 10. Chỉ mục bằng chứng

| Bằng chứng | Nội dung |
|---|---|
| `07_TEST_CASES.csv` | 346 test case: ID, mục tiêu, điều kiện, input, kỳ vọng, thực tế, trạng thái, severity, ghi chú. Input dài được rút gọn kèm độ dài và SHA-256 rút gọn |
| `evidence/qa-tests.js` | Script kiểm toán chạy lại được bằng Node, chỉ đọc sản phẩm |
| `evidence/test-output.txt` | Log tổng 346, mọi FAIL và số đo hiệu năng |
| `evidence/results.json` | Kết quả máy đọc được và perf |
| `evidence/existing-mock-test.txt` | Mock cũ 69/69, không tính runtime |
| `evidence/product-hashes-before.txt` | SHA-256 sản phẩm trước kiểm toán |
| `evidence/product-hashes-after.txt` | SHA-256 sau kiểm toán, giống trước |

Chạy lại đúng bối cảnh gốc: đặt thư mục kiểm toán này cạnh thư mục sản phẩm `dicot-encot/` của **bản 1.0.2**, rồi chạy `node <thư-mục-kiểm-toán>/evidence/qa-tests.js`. Script ghi lại CSV và results.json trong thư mục kiểm toán, không ghi vào `dicot-encot/`. Kho này chứa code 1.0.3, nên không chạy script 1.0.2 trực tiếp lên code trong kho để kết luận; bộ QA áp cho 1.0.3 là `dicot-encot/tests/qa-346.js`.

Tham chiếu độc lập: Node Buffer, Node crypto, RFC 4648 test vector, API chuẩn encodeURIComponent và vector thủ công cho HTML/Unicode/ROT13. Không cài package, không gửi dữ liệu ra mạng, JWT hoàn toàn giả.
