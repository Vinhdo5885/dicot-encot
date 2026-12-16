# Yêu cầu phản biện Dicot & Encot 1.0.3

## Đối tượng

- Kho: `Vinhdo5885/dicot-encot`
- Phiên bản: Dicot & Encot **1.0.3**
- Commit `main` được phản biện: `bb9248d5e464d03aa9d4f03e261b24a66be18d23`
- Nhánh ghi báo cáo: `review/phan-bien`
- Mã nguồn addon: `dicot-encot/`
- Kiểm toán bản 1.0.2: `docs/QA-AUDIT-1.0.2/`
- Đối chiếu cách sửa 1.0.3: `docs/BAO-CAO-SUA-1.0.3.md`

Trước khi phản biện, đọc `README.md` và `AGENTS.md` ở thư mục gốc. Nếu `main` đã có commit mới hơn commit trên, ghi rõ commit thực tế đã đọc và phần chênh lệch; không lặng lẽ đổi đối tượng phản biện.

## Phạm vi phản biện độc lập

Phản biện bằng bằng chứng trong mã nguồn và test, không chép lại kết luận có sẵn:

1. **Code và tính đúng:** codec, Tự nhận diện, JWT, hash, so sánh hash, popup, menu chuột phải, service worker, xử lý lỗi và các trường hợp biên.
2. **Bảo mật và riêng tư:** quyền Chrome, đường gọi mạng, dữ liệu tạm trong `storage.session`, TTL, JWT/nội dung nhạy cảm, hiển thị dữ liệu người dùng, giới hạn kích thước, dependency và chuỗi cung ứng.
3. **UX tiếng Việt:** luồng dùng, nhãn, trạng thái rỗng/lỗi/mơ hồ, khả năng tiếp cận, nút thừa hoặc trùng, nguy cơ người dùng hiểu nhầm JWT/hash.
4. **Test:** test có chứng minh đúng điều đã tuyên bố không, kỳ vọng có bị nới để đạt không, phần mock nào có thể che lỗi Chrome thật, ca còn thiếu và test nên bổ sung.
5. **Đối chiếu BUG-01 đến BUG-15:** với từng lỗi trong `docs/QA-AUDIT-1.0.2/08_BUG_REPORT.md`, kết luận riêng là đã đóng, đóng một phần, chưa đóng hay chưa đủ bằng chứng, kèm file/dòng hoặc test chứng minh.
6. **Lỗi mới:** lỗi do đợt sửa 1.0.3 tạo ra và lỗi cũ kiểm toán trước chưa thấy, xếp mức độ và nêu cách tái hiện.

## Bằng chứng phải tách rõ

- Kết quả hiện có là Node + DOM/Chrome giả lập: 101 + 69 test đạt; QA 346 ca gồm 325 PASS, 0 FAIL, **21 BLOCKED**, 0 NOT TESTED.
- 21 ca BLOCKED gồm Chrome thật, cài Load unpacked, popup và mọi nút, clipboard thật, menu chuột phải trên trang thật/trang động, service worker khởi động lại, console, Network DevTools, chiều cao popup và dark mode.
- Không biến mock, đọc mã nguồn hay test Node thành bằng chứng Chrome thật. Chỉ ghi Chrome thật đạt khi đã thực sự chạy trên Chrome và nêu phiên bản Chrome, hệ điều hành, các bước cùng kết quả.
- Kho chỉ có file chữ, không có PNG trực tiếp. Nêu rõ nếu điều này ảnh hưởng việc kiểm tra.

## Chạy test và tạo icon

Cần Node.js, không cần cài package. Ở thư mục gốc kho:

```bash
node scripts/tao-icon-png.js
```

Lệnh này tạo 4 icon PNG vào `dicot-encot/icons/` và tự kiểm tra SHA-256. Sau đó, từ thư mục `dicot-encot/`:

```bash
node tests/run-tests.js
node tests/regression-69.js
node tests/qa-346.js
```

`qa-346.js` ghi `qa-results.csv` và `qa-results.json` cạnh script khi chạy. Chỉ dùng dữ liệu giả; không đưa secret, token thật, JWT thật hay dữ liệu thật vào báo cáo.

## Quy tắc ghi báo cáo

- Muse ghi trong `docs/reviews/muse/`.
- ChatGPT ghi trong `docs/reviews/chatgpt/`.
- Mỗi bên chỉ ghi thư mục của mình, không sửa hay xóa báo cáo của bên kia.
- **Không sửa code addon, test, tài liệu gốc hay cấu hình trong vòng phản biện. Không merge.**
- Báo cáo nên có: commit đã đọc, môi trường, lệnh đã chạy, bảng BUG-01 đến BUG-15, phát hiện mới theo mức độ, bằng chứng, phần chưa kiểm chứng và đề xuất sửa theo thứ tự ưu tiên.
- Nếu không chạy được phần nào, ghi BLOCKED hoặc NOT TESTED cùng lý do; không đoán kết quả.
