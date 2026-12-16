# Phản biện độc lập Dicot & Encot 1.0.3 — ChatGPT

- Ngày: 16/12/2026
- Kho: `Vinhdo5885/dicot-encot`
- Đối tượng source được đọc: commit `bb9248d5e464d03aa9d4f03e261b24a66be18d23`
- Nhánh ghi báo cáo: `review/phan-bien`
- Phạm vi: AUDIT ONLY. Không sửa addon, test, tài liệu gốc, thư mục Muse; không merge.
- Phương pháp: đọc yêu cầu phản biện, README, AGENTS, báo cáo QA 1.0.2, báo cáo sửa 1.0.3, manifest, toàn bộ các file source chính và các test script được chỉ định. Không chạy test script hoặc Chrome runtime trong phiên phản biện này.

## 1. Kết luận điều hành

**Kết luận: CHƯA ĐỦ BẰNG CHỨNG ĐỂ PHÊ DUYỆT PHÁT HÀNH; source 1.0.3 đã xử lý phần lớn 15 lỗi cũ ở mức mã nguồn, nhưng còn một số điểm cần sửa hoặc xác minh.**

Nhận định chính:

1. Các sửa đổi cốt lõi có thật trong source: xử lý chuỗi rỗng, Auto Detect theo điểm, ROT13 điểm thấp, kiểm tra cú pháp JWT, so sánh hash, giới hạn input, thông báo lỗi storage/window, Base64URL, hai chế độ URL, từ chối surrogate đơn, cảnh báo JWT/hash, LICENSE, bảng HTML entities tách riêng và test/changelog trong gói.
2. BUG-05 chỉ đóng một phần: thời điểm hết hạn được kiểm tra và cleanup được gọi khi service worker khởi động hoặc khi bấm menu, nhưng không có cơ chế đảm bảo xóa vật lý đúng hạn 2 phút. Dữ liệu hết hạn có thể còn trong `chrome.storage.session` cho đến lần cleanup tiếp theo hoặc hết phiên.
3. Bộ test có giá trị hồi quy nhưng không phải kiểm thử Chrome thật. Các số 101 PASS, 69 PASS và 325 PASS/21 BLOCKED là kết quả được README/báo cáo ghi nhận; trong phiên này tôi **không thực thi lại** các script.
4. Phát hiện thêm: parser Base64/Base32 đang chuẩn hóa padding quá dễ dãi; JWT có NumericDate quá lớn có thể làm hỏng bước định dạng ngày; test TTL có thể chập chờn vì gọi `Date.now()` hai lần; helper `expectError` của QA chấp nhận bất kỳ exception nào nên có thể PASS sai nguyên nhân.
5. Không thấy bằng chứng về đường gọi mạng chủ động, dependency bên thứ ba hoặc quyền host trong các file source/manifest đã đọc. Đây là kết luận static review, không phải chứng minh offline runtime.

Không phát hiện bằng chứng đủ mạnh về lỗ hổng Critical/High trong phần source đã xem. Điều này **không đồng nghĩa** đã chứng minh an toàn trên Chrome thật.

## 2. Phạm vi, nguồn và độ tin cậy

### Đã đọc

- `docs/reviews/YEU-CAU-PHAN-BIEN.md` trên `review/phan-bien`.
- `README.md`, `AGENTS.md`.
- `docs/BAO-CAO-SUA-1.0.3.md`.
- `docs/QA-AUDIT-1.0.2/08_BUG_REPORT.md`.
- `dicot-encot/manifest.json`, `codec.js`, `background.js`, `popup.js`, `popup.html`, `popup.css`, `html-entities.js`, `LICENSE`, `CHANGELOG.md`.
- `dicot-encot/tests/run-tests.js`, `regression-69.js`, `qa-346.js`.

### Giới hạn về commit

Yêu cầu trong file `YEU-CAU-PHAN-BIEN.md` ghi commit mục tiêu là `224c07e5d99f285169f9c3e9d0175aace99a5157`, trong khi yêu cầu trực tiếp của chủ dự án chỉ định `bb9248d5e464d03aa9d4f03e261b24a66be18d23`.

Tôi giữ đúng commit được chủ dự án chỉ định làm đối tượng review source. Đồng thời kiểm tra rằng `main` hiện đã tiến đến `224c07e5d99f285169f9c3e9d0175aace99a5157`, mới hơn 4 commit. Diff giữa hai commit chỉ gồm cập nhật README/AGENTS, bỏ dữ liệu Base64 icon và script tạo icon, thêm 4 PNG thật; không có file source addon hoặc test nào thay đổi trong diff đó. Vì vậy nhận định về logic addon ở commit `bb9248d...` vẫn áp dụng cho source logic trên `main` tại `224c07e...`; phần đóng gói icon đã được cải thiện ở main.

### Không thực hiện

- Không chạy `node tests/run-tests.js`, `node tests/regression-69.js`, `node tests/qa-346.js`: nguồn được đọc qua GitHub connector, không có checkout cục bộ để thực thi; không tự tạo icon hay thay đổi cây sản phẩm chỉ để chạy test.
- Không cài Load unpacked, không thao tác Chrome, không quan sát DevTools/Network.
- Không có báo cáo Muse trong đường dẫn dự kiến `docs/reviews/muse/PHAN-BIEN-MUSE-1.0.3.md` hoặc `PHAN-BIEN-MUSE.md` trên nhánh review tại thời điểm tra cứu. Vì vậy đây là phản biện độc lập một bên, chưa phải biên bản đồng thuận hai AI.

Độ tin cậy: cao cho sự hiện diện của logic được đọc trực tiếp trong source; trung bình cho đánh giá test design; thấp/chưa có cho hành vi Chrome runtime.

## 3. Tách bằng chứng mock và Chrome thật

| Nhóm | Bằng chứng có | Kết luận được phép |
|---|---|---|
| Codec/hash | Source `codec.js`; test gọi trực tiếp Codec; một số vector đối chiếu Node Buffer/crypto/RFC 4648 | Có thể đánh giá logic và vector được viết trong test; chưa phải kết quả chạy lại độc lập |
| Popup | `run-tests.js` tạo DOM giả và gọi handler | Chỉ xác nhận trong mock |
| Context Menu | `run-tests.js`/ `regression-69.js` dựng Chrome API giả | Chỉ xác nhận trong mock |
| Storage TTL/quota/window | Mock storage/window với lỗi giả lập | Chỉ xác nhận nhánh code theo mô hình giả lập |
| Static security | Đọc manifest/source và regex scan | Chỉ là kiểm tra tĩnh |
| Chrome Load unpacked, popup thật, clipboard thật, context menu trang thật, service worker lifecycle, console, Network, kích thước popup, dark mode | README ghi 21 BLOCKED | BLOCKED, không được tính PASS |
| Offline runtime | Không có quan sát Network DevTools | NOT VERIFIED |

Các số liệu `101 PASS`, `69 PASS`, `346 ca: 325 PASS, 0 FAIL, 21 BLOCKED, 0 NOT TESTED` được ghi trong README và báo cáo sửa 1.0.3. Tôi không xác nhận lại các con số bằng cách chạy script. Không cộng gộp ba bộ test thành một tổng duy nhất vì có phần giao nhau và khác mục tiêu.

## 4. Đối chiếu BUG-01 đến BUG-15

| Bug 1.0.2 | Kết luận | Bằng chứng source/test | Nhận xét |
|---|---|---|---|
| BUG-01 Chuỗi rỗng | **ĐÃ ĐÓNG** | `codec.js`: `convert()` trả chuỗi rỗng cho các codec hỗ trợ; hash xử lý trước nhánh rỗng; `popup.js` có trạng thái kết quả rỗng và `hasResult`; `run-tests.js` có ca codec/hash rỗng và chép chuỗi rỗng | Context Menu vẫn bỏ qua selection rỗng, hợp lý vì không có đoạn được chọn. |
| BUG-02 Auto Detect mơ hồ | **ĐÓNG MỘT PHẦN** | `codec.js`: `detectCandidates()`, ngưỡng 80 và chênh lệch 20; `run-tests.js` có 4141, TWFu, a b, SGVsbG8=%20 | Các ca hồi quy đã nêu được chuyển sang ambiguous. Heuristic vẫn có thể tự chọn sai với chuỗi văn bản tình cờ giống mã và đạt điểm cao. Không thể suy ra ý định người dùng chỉ từ chuỗi. Cần mở rộng corpus false-positive. |
| BUG-03 Auto Detect ROT13 | **ĐÃ ĐÓNG THEO HÀNH VI AN TOÀN** | `detectCandidates()` thêm ROT13 score 20; test yêu cầu không tự chọn | ROT13 có thể xuất hiện như một ứng viên thấp, không tự giải mã. Đây là cách xử lý an toàn hơn tự đoán. |
| BUG-04 JWT chữ ký sai định dạng | **ĐÃ ĐÓNG VỀ CÚ PHÁP** | `decodeJwt()` kiểm tra cả 3 segment bằng bảng chữ Base64URL; test từ chối `###` và ký tự `+` | Không xác minh chữ ký mật mã và source nói rõ điều đó. Chữ ký rỗng vẫn được chấp nhận và nêu rõ; phù hợp viewer, không phải validator JWT đầy đủ. |
| BUG-05 storage.session không TTL | **ĐÓNG MỘT PHẦN** | `background.js`: `PENDING_TTL_MS=2 phút`, `expiresAt`, `cleanupPending()`; `popup.js` từ chối dữ liệu hết hạn và xóa key sau khi đọc; mock kiểm tra cleanup | Hết hạn logic được thực thi, nhưng xóa vật lý là best-effort. Không có alarm/timer đáng tin cậy để đảm bảo key bị xóa đúng phút thứ hai. Gọi cleanup lúc startup và khi click menu không phải cam kết xóa đúng hạn. |
| BUG-06 không giới hạn input | **ĐÃ ĐÓNG Ở LỚP VALIDATION; RUNTIME CHƯA XÁC MINH** | `codec.js`: `LIMITS`, `checkLimit()`; test biên dưới/trên; popup và menu dùng chung Codec | Có giới hạn theo số ký tự. Vẫn chạy đồng bộ trên UI thread; các ngưỡng chưa được chứng minh là an toàn/nhạy trên thiết bị Chrome yếu. Không gọi đây là xác minh hiệu năng Chrome. |
| BUG-07 lỗi quota/window không bắt | **ĐÓNG MỘT PHẦN** | `background.js` bắt lỗi `storage.session.set`, `windows.create`; xóa key nếu mở cửa sổ thất bại; `popup.js` bắt lỗi get/remove; mock có setFail/windowFail/getFail | Nhánh chính đã có xử lý. `flagError()` gọi `chrome.action.setBadgeText/setTitle` trong try/catch nhưng không await Promise; lỗi bất đồng bộ có thể lọt khỏi try/catch. Cần xác minh Chrome API thật. |
| BUG-08 so sánh hash | **ĐÃ ĐÓNG** | `codec.js: compareHash()`; `popup.html` có input2; `popup.js` có nút So sánh; test giống/khác và cảnh báo collision | Tính năng có mặt và cảnh báo rằng hash giống không phải chứng minh tuyệt đối. |
| BUG-09 Base64URL | **ĐÃ ĐÓNG** | Codec riêng `base64url`; popup/menu; test encode/decode và từ chối `+/ ` | Cần bổ sung test padding chuẩn/không chuẩn như phát hiện mới bên dưới. |
| BUG-10 URL component/full URL | **ĐÃ ĐÓNG** | `url` dùng encodeURIComponent/decodeURIComponent; `urlfull` dùng encodeURI/decodeURI; popup/menu và test | Hai chế độ được tách. URL toàn link giữ các ký tự dành riêng theo semantics của encodeURI. |
| BUG-11 lone surrogate | **ĐÃ ĐÓNG** | `assertValidText()`, `decodeUnicode()`, `decodeHtml()`; test surrogate đơn bị từ chối, cặp hợp lệ vẫn chạy | Có kiểm tra đầu vào và các đường decode có thể sinh surrogate đơn. |
| BUG-12 cảnh báo JWT/exp/nbf/iat | **ĐÃ ĐÓNG VỀ UX CƠ BẢN** | `decodeJwt()` cảnh báo payload nhạy cảm, hiển thị exp/nbf/iat và nói rõ chỉ đối chiếu giờ máy, không kết luận token dùng được | Còn edge case NumericDate không hữu hạn/quá giới hạn Date có thể làm viewer báo lỗi; xem phát hiện mới. |
| BUG-13 cảnh báo MD5/SHA-1/password | **ĐÃ ĐÓNG** | `popup.js: hashNote()`, nhãn select, `HUONG-DAN.txt`, LICENSE/changelog | Cảnh báo được đặt ở UI và hướng dẫn. |
| BUG-14 LICENSE/HTML entities | **ĐÓNG MỘT PHẦN** | Có `dicot-encot/LICENSE`; `html-entities.js` tách bảng và ghi chú đối chiếu HTML5/Python; test kiểm tra 2.125 key và một mẫu `Dstrok` | Có tài liệu nguồn gốc ở mức mô tả. Test trong repo không so sánh toàn bộ 2.125 mapping với nguồn chuẩn; claim “khớp toàn bộ” chưa tái lập được chỉ bằng test hiện có. |
| BUG-15 test/changelog trong gói | **ĐÃ ĐÓNG** | Có `tests/run-tests.js`, `regression-69.js`, `qa-346.js`, `CHANGELOG.md` | Bộ test được đưa vào gói và có hướng dẫn chạy. Chất lượng assertion vẫn cần cải thiện theo mục 6. |

## 5. Phát hiện mới

### NEW-01 — Base64 chấp nhận padding sai chuẩn

**Mức: LOW (độ đúng định dạng).**

Trong `codec.js`, `base64ToBytes()` kiểm tra regex, sau đó bỏ toàn bộ dấu `=` cuối và tự thêm padding cần thiết. Vì vậy chuỗi có padding sai nhưng phần dữ liệu hợp lệ vẫn có thể được chấp nhận, ví dụ `YQ=` được chuẩn hóa thành `YQ==`. Điều này làm parser dễ dãi hơn định dạng canonical và khiến test malformed chưa đủ chặt.

**Đề xuất:** kiểm tra số lượng/vị trí padding trước khi chuẩn hóa; nếu cho phép Base64 không padding thì phân biệt rõ hai dạng hợp lệ; thêm test padding thiếu/thừa/sai vị trí, pad bits không canonical và Base64URL tương ứng.

### NEW-02 — Base32 không xác thực số lượng padding

**Mức: LOW (độ đúng định dạng).**

`decodeBase32()` bỏ mọi dấu `=` ở cuối trước khi kiểm tra độ dài. Do đó không kiểm tra số dấu padding có đúng với độ dài dữ liệu hay không. Test hiện có chủ yếu kiểm tra vector hợp lệ, lowercase, no-padding và alphabet sai; chưa chứng minh parser từ chối mọi padding sai.

**Đề xuất:** xác thực độ dài/padding theo RFC 4648 trước khi decode; test các dạng thiếu/thừa padding, padding giữa chuỗi, ký tự dư và pad bits không bằng 0.

### NEW-03 — JWT NumericDate cực lớn có thể làm lỗi định dạng

**Mức: LOW.**

Trong `decodeJwt()`, nếu `exp`, `nbf` hoặc `iat` là number thì gọi `fmt(sec)`, trong đó tạo `new Date(sec * 1000)` rồi format bằng `Intl.DateTimeFormat`. JSON number như `1e309` có thể trở thành Infinity trong JavaScript; giá trị vượt phạm vi Date cũng tạo Invalid Date. Bước format có thể ném RangeError và làm toàn bộ thao tác xem JWT thất bại.

**Tái hiện đề xuất bằng token giả:** Header `{"alg":"none"}`; Payload `{"exp":1e309}`; signature rỗng. Không dùng token thật.

**Đề xuất:** chỉ format khi `Number.isFinite(sec)` và timestamp nằm trong miền Date hợp lệ; nếu không, hiển thị “giá trị thời gian không hợp lệ/ngoài phạm vi” mà vẫn cho xem JSON.

### NEW-04 — Test TTL có thể chập chờn do hai lần gọi Date.now()

**Mức: LOW (độ ổn định test).**

Trong `background.js`, object pending gán `createdAt: Date.now()` và `expiresAt: Date.now() + PENDING_TTL_MS` bằng hai lần đọc đồng hồ. Nếu đồng hồ chuyển mili-giây giữa hai lần gọi, chênh lệch có thể là 120001 thay vì đúng 120000. `regression-69.js` kiểm tra equality chính xác `expiresAt - createdAt === 120000`, nên có thể flaky theo thời điểm thực thi.

**Đề xuất:** lấy `const now = Date.now()` một lần rồi dùng cho cả hai trường; test kiểm tra `expiresAt === now + TTL` hoặc khoảng thời gian theo thiết kế.

### NEW-05 — Test helper expectError chấp nhận mọi exception

**Mức: MEDIUM (độ tin cậy kiểm thử).**

Trong `qa-346.js`, `expectError()` chỉ đánh dấu PASS nếu có bất kỳ `r.error`. Nó không kiểm tra loại lỗi hoặc thông điệp mong đợi. Một lỗi sai nguyên nhân, ví dụ TypeError do bug khác, vẫn có thể được ghi PASS cho ca “Base64 sai định dạng”, “JWT sai JSON” hoặc “Unicode sai”.

**Đề xuất:** thêm tham số regex/mã lỗi bắt buộc; assertion phải kiểm tra đúng loại lỗi và nội dung lỗi. Có test chứng minh helper FAIL khi nhận exception sai loại.

### NEW-06 — Static manifest test trong QA 346 chưa kiểm đủ điều kiện Expected

**Mức: LOW (độ tin cậy kiểm thử).**

Trong `qa-346.js`, case Manifest ghi Expected là MV3 + service_worker + `action.default_popup`, nhưng điều kiện PASS chỉ kiểm tra `manifest_version === 3` và `background.service_worker === "background.js"`; không kiểm `action.default_popup`. Case least-privilege chỉ kiểm `permissions.length === 2` và không có host_permissions/content_scripts, không kiểm đúng hai permission mong đợi hay web_accessible_resources. `run-tests.js` có assertion khác mạnh hơn cho một phần manifest, nhưng không làm assertion yếu của QA 346 trở thành đầy đủ.

**Đề xuất:** kiểm tra chính xác `permissions` bằng tập giá trị kỳ vọng; xác nhận action.default_popup, service_worker, không host_permissions/content_scripts/web_accessible_resources không cần thiết; báo rõ những field được phép tồn tại.

## 6. Chất lượng và phạm vi test

### Điểm tốt

- Test codec trực tiếp gọi source, không chỉ kiểm tra chuỗi source có chứa tên hàm.
- Có đối chiếu Node Buffer/crypto, RFC 4648 và vector thủ công.
- Có ca tiếng Việt, emoji, Unicode kết hợp, dữ liệu dài, empty input, malformed input.
- Test popup/background mock có mô phỏng các nhánh setFail, windowFail, getFail, TTL, candidate UI.
- Bộ QA giữ 21 ca Chrome thật ở BLOCKED thay vì giả vờ PASS.
- Test và changelog nằm trong package.

### Điểm yếu cần sửa

1. `expectError()` cần kiểm tra lỗi cụ thể (NEW-05).
2. Manifest/least-privilege QA assertion cần kiểm đúng Expected (NEW-06).
3. Bổ sung test Base64/Base32 padding sai chuẩn (NEW-01/02).
4. Bổ sung JWT NumericDate Infinity/ngoài miền Date (NEW-03).
5. Sửa đồng hồ TTL để tránh test flaky (NEW-04).
6. Bộ đo `process.memoryUsage().heapUsed` trước/sau không phải peak memory; không được dùng làm kết luận bộ nhớ cực đại. Đo Node không đại diện độ phản hồi popup Chrome.
7. Test mock chỉ kiểm tra logic với API giả. Không thể kiểm chứng permission prompt, hành vi API thật, clipboard, context menu trên trang thật, service worker lifecycle, CSS/popup viewport hoặc network runtime.

### Kết quả test được ghi nhận nhưng chưa chạy lại độc lập

| Bộ | Kết quả README/báo cáo | Phân loại |
|---|---:|---|
| `run-tests.js` | 101 PASS, 0 FAIL | Node + DOM/Chrome mock |
| `regression-69.js` | 69 PASS, 0 FAIL | Node + DOM/Chrome mock |
| `qa-346.js` | 325 PASS, 0 FAIL, 21 BLOCKED, 0 NOT TESTED | Node/static/mock; 21 ca Chrome thật BLOCKED |

Không ghi những số liệu này thành kết quả do ChatGPT trực tiếp chạy.

## 7. Bảo mật, riêng tư và UX

### Quyền và mạng

Manifest MV3 chỉ khai báo `contextMenus` và `storage`; không thấy `host_permissions` hoặc `content_scripts`. Các source được đọc không có fetch/XHR/WebSocket/sendBeacon, CDN, analytics hoặc dependency ngoài. Dữ liệu hiển thị qua `textarea.value`/textContent, không thấy `innerHTML` hay `eval` trong source chính.

Đây là kết quả đọc source/manifest. Regex scan không chứng minh mọi luồng runtime đều offline; cần Network DevTools trên Chrome thật.

### Dữ liệu tạm

Context Menu ghi selection, output, message, candidates vào `chrome.storage.session`. Popup xóa key sau khi đọc; popup từ chối record hết hạn. Đây là thiết kế giảm thời gian tồn tại, nhưng không đảm bảo xóa vật lý đúng 2 phút (BUG-05). Không nên chọn nội dung bí mật/JWT thật trong giai đoạn kiểm thử.

### JWT và hash

Giao diện nêu rõ không xác minh chữ ký; cảnh báo payload có thể chứa dữ liệu nhạy cảm. MD5/SHA-1 được gắn nhãn yếu; có cảnh báo hash thông thường không phải password hashing. Đây là điểm tốt. Không được dùng viewer để kết luận token hợp lệ, và không dùng MD5/SHA-1 cho mục đích bảo mật.

### UX

Popup có label gắn với input, aria-live status, focus-visible, prefers-reduced-motion và màu dark mode theo media query. Chưa có Chrome thật để xác minh chiều cao thực tế, cuộn, tương phản, focus/keyboard và dark mode trên các phiên bản Chrome.

## 8. Kế hoạch sửa để Codex có thể triển khai

Ưu tiên theo thứ tự. Đây là backlog đề xuất, **chưa phải phê duyệt sửa code**.

### P1 — Trước khi chốt bản phát hành

1. **NEW-05:** sửa helper `expectError` để yêu cầu đúng regex/mã lỗi; thêm ca helper tự chứng minh sai exception sẽ FAIL.
2. **BUG-05:** quyết định rõ semantics TTL. Nếu cam kết “xóa sau 2 phút”, cần cơ chế cleanup có bảo đảm phù hợp MV3 và quyền được chủ sở hữu duyệt; nếu không thêm quyền, phải đổi mô tả thành “hết hạn logic sau 2 phút, cleanup vật lý best-effort” và kiểm tra popup luôn từ chối expired data.
3. **NEW-01/02:** siết kiểm tra padding Base64/Base32; bổ sung negative vectors chuẩn RFC.
4. **NEW-03:** bảo vệ formatter NumericDate với Infinity/NaN/out-of-range.
5. **NEW-04:** dùng một timestamp duy nhất khi tạo record pending.

### P2 — Củng cố độ tin cậy

6. **NEW-06:** sửa assertion manifest/permission trong qa-346.
7. **BUG-02:** thêm corpus Auto Detect có chủ ý gồm chuỗi văn bản hợp lệ trùng alphabet mã, chuỗi rất ngắn, whitespace đầu/cuối, mã trộn và dữ liệu decode ra control/replacement char. Kiểm tra false-positive, không chỉ các ví dụ hiện tại.
8. **BUG-06:** ghi rõ giới hạn là số ký tự; bổ sung test biên cho mọi codec/hash và test thời gian/độ trễ trên Chrome thật.
9. **BUG-14:** thêm script kiểm tra toàn bộ bảng 2.125 tên với nguồn chuẩn có phiên bản hoặc lưu artifact đối chiếu tái lập được.

### P0 — Điều kiện xác minh phát hành trên Chrome thật

Chạy trên Chrome ổn định hiện hành và ghi phiên bản Chrome, hệ điều hành, thiết bị, ngày giờ, bước thử và kết quả:

- Load unpacked đúng thư mục addon; xác nhận icon/manifest không lỗi.
- Mở/đóng popup; chạy từng nút Encode, Decode, Hash, Compare, Copy, Reuse, Clear.
- Clipboard thành công và đường fallback khi clipboard bị từ chối.
- Context Menu trên trang thường, trang động, văn bản nhiều dòng, selection lớn, selection rỗng.
- Tạo lỗi storage quota/window failure nếu có cách mô phỏng an toàn; kiểm tra badge/error thực tế.
- Service worker stop/start/restart, browser restart; kiểm tra menu không trùng/mất.
- DevTools Console không có exception/unhandled rejection.
- Network DevTools trong toàn bộ luồng thao tác: không có request ngoài ý muốn.
- Popup chiều cao, scroll, dark mode, keyboard/focus, màn hình nhỏ.
- Kiểm tra expired pending record không được hiển thị; phân biệt hết hạn logic với xóa vật lý.

Không thể thay nhóm P0 bằng test Node/mock.

## 9. Tiêu chí nghiệm thu sau sửa

Chỉ đánh dấu hoàn tất khi:

- Tất cả BUG-01..BUG-15 có trạng thái và test tương ứng; BUG-05 phải có tiêu chí TTL rõ.
- NEW-01..NEW-06 được xử lý hoặc có quyết định chấp nhận rủi ro bằng văn bản.
- Ba lệnh test chạy từ thư mục `dicot-encot/` trên đúng commit ứng viên và lưu output thô; không chỉ lưu số tổng hợp.
- Không có FAIL; BLOCKED được giữ riêng và không tính vào PASS.
- Test lỗi kiểm tra đúng loại lỗi, không phải “có bất kỳ exception là đạt”.
- Chrome thật có biên bản đủ phiên bản, OS, bước thao tác, kết quả, Console và Network.
- Hash/source commit được ghi nhận trước và sau kiểm thử; không thay đổi file ngoài phạm vi được duyệt.
- Không thêm quyền, dependency, mạng hoặc telemetry nếu chưa được chủ sở hữu duyệt.

## 10. Quyết định

**Đề nghị: CHƯA APPROVE RELEASE.**

Có thể chuyển cho Codex xử lý backlog P1/P2 sau khi chủ dự án duyệt phạm vi. Sau đó chạy lại ba bộ test Node/mock, rồi thực hiện P0 Chrome thật trước khi tuyên bố phát hành. Báo cáo này không yêu cầu sửa source ngay và không cấp quyền merge.

---

*Phản biện độc lập dựa trên source và tài liệu tại commit đã nêu. Các kết quả runtime Chrome chưa được thực hiện; không suy diễn mock thành runtime.*
