# Dicot & Encot — thay đổi

## 1.0.20 — bản Chrome (17/12/2026)
- Bản Chrome đầu tiên đồng bộ tính năng Firefox 1.0.20: side panel bên
  phải (side_panel + quyền sidePanel, bấm biểu tượng mở panel, lỗi thì
  fallback cửa sổ chính), Quick Decode chuột phải, thanh tìm + Tô sáng
  tất cả, hash/JWT giữ nguyên. Ẩn biểu tượng/hộp Đổi bên vì panel
  Chrome mặc định bên phải. Cài thử Load unpacked, chưa gửi Chrome Web Store.

## 1.0.20 — 17/12/2026 (chép sẵn địa chỉ mở khóa đổi bên)
- Hộp "Đổi bên" thêm nút chính "Chép địa chỉ mở sẵn khóa": chép đúng
  about:config?filter=sidebar.position_start, rồi dán vào thanh địa chỉ
  Firefox, Enter, bấm nút chuyển đổi cạnh khóa thành false (3 bước).
  Firefox chặn addon tự mở about:config/tự dán/tự đổi bên nên không hứa
  tự động; đây là cách ít bước nhất. Giữ nút "Chép riêng khóa", clipboard
  lỗi thì hiện chuỗi để chép tay. Không thêm quyền, Quick Decode giữ nguyên.

## 1.0.19 — 17/12/2026 (Tô sáng tất cả trong thanh tìm)
- Thanh tìm ở đáy giao diện chính/thanh bên thêm ô tích "Tô sáng tất cả"
  như thanh tìm Firefox, mặc định bật: mọi chỗ khớp tô vàng nhạt, chỗ
  đang chọn cam. Bỏ tích thì chỉ tô chỗ đang chọn; đếm, Enter/
  Shift+Enter và cuộn tới kết quả giữ nguyên. Panel hẹp thì ô tích
  xuống hàng hai của thanh tìm.
- Thêm biểu tượng "Đổi bên" (hai mũi tên) trên hàng công cụ: bấm mở
  hộp hướng dẫn ngay trong panel, có nút chép khóa
  sidebar.position_start. Addon không tự đổi bên được.
- Sửa hướng dẫn chuyển thanh bên sang phải cho đúng Firefox mới: chuột
  phải nút sidebar trên thanh công cụ > Customize sidebar > tích "Move
  sidebar to the right"; dự phòng about:config sidebar.position_start
  = false. Không thêm quyền, Quick Decode giữ nguyên.

## 1.0.18 — 17/12/2026 (ô tìm kiếm ở đáy sidepanel)
- Thêm thanh tìm kiếm cố định ở đáy giao diện chính/thanh bên: kính lúp,
  ô "Tìm trong kết quả…", số kết quả dạng 3/12, biểu tượng lên/xuống,
  biểu tượng xóa tìm. Ctrl+F (Cmd+F trên Mac) focus vào ô tìm.
- Tìm không phân biệt hoa/thường, tô sáng mọi chỗ khớp, chỗ đang chọn
  nổi bật và tự cuộn tới; Enter kết quả tiếp, Shift+Enter kết quả trước,
  Esc xóa tìm. Đếm tối đa 10.000 chỗ khớp, tô sáng tối đa 1.000 chỗ đầu
  để nội dung dài không treo. Không thêm quyền, Quick Decode giữ nguyên.

## 1.0.17 — 17/12/2026 (giao diện chính thành thanh bên)
- Bấm biểu tượng addon mở giao diện chính thành thanh bên (sidebar) trên
  Firefox qua sidebar_action, bấm lại đóng; không còn mở cửa sổ riêng.
  Vị trí trái/phải theo cài đặt sidebar của người dùng, addon không ép
  được sang phải (xem HUONG-DAN.txt cách chuyển một lần).
- Không thêm quyền: sidebar_action không cần permission. Không khai
  side_panel/quyền sidePanel của Chrome trong bản Firefox này để tránh
  Firefox cảnh báo quyền lạ; Chrome chưa đồng bộ sidepanel, bấm biểu
  tượng vẫn mở cửa sổ chính như cũ. Sidebar lỗi/thiếu API cũng fallback
  mở cửa sổ chính, không mất thao tác.
- Giao diện chính co vừa thanh bên hẹp 320–420px: hàng dropdown + biểu
  tượng không vỡ, ô kết quả vẫn cao nhất, panel lịch sử/so sánh gọn.
  Quick Decode chuột phải giữ nguyên.

## 1.0.16 — 17/12/2026 (giao diện chính đồng bộ bong bóng chat)
- Giao diện chính đồng bộ Quick Decode: header gọn một hàng, một hàng công cụ
  biểu tượng (dropdown loại mã, ổ khóa mở Decode, ổ khóa đóng Encode, so
  sánh hash, lịch sử, xóa sạch), trạng thái Decode/Encode đang chọn màu xanh.
- Bỏ segmented Decode/Encode to, nút Decode ngay, Xóa sạch chữ, tiêu đề Kết
  quả, Copy trùng hai chỗ và footer nút to. Copy/Tải về/Định dạng là biểu
  tượng hiện khi rê chuột vào ô kết quả như Quick Decode.
- Ô kết quả/editor là vùng lớn nhất, giãn theo cửa sổ, số dòng/tô màu/thanh
  cuộn luôn hiện mảnh bo tròn; số dòng/số ký tự và trạng thái một dòng nhỏ
  dưới ô, không chồng lên ô. Lịch sử/so sánh hash mở bằng biểu tượng, panel
  gọn; lịch sử mặc định tắt như cũ. Quick Decode giữ nguyên.

## 1.0.15 — 17/12/2026 (scroll đồng bộ toàn addon)
- Thanh cuộn đồng bộ toàn addon: kết quả và chip khả năng ở Quick Decode;
  cửa sổ chính, vùng nhập/editor và ô nội dung thứ hai ở giao diện chính —
  cùng kiểu luôn hiện, mảnh, bo tròn (Firefox thin; WebKit 8px, thumb bo
  999px, hover đậm, góc trong suốt). Cửa sổ chính chỉ cuộn dọc; cột số dòng
  cuộn theo editor bằng JS nên không hiện thanh riêng.
- Biểu tượng Quick Decode giữ nguyên như 1.0.14.

## 1.0.14 — 17/12/2026 (thanh cuộn luôn hiện)
- Khối kết quả Quick Decode luôn hiện thanh cuộn dọc và ngang, mảnh và bo
  tròn (Firefox: scrollbar-width thin; Chrome/WebKit: 8px, thumb bo 999px,
  hover đậm hơn). Cụm Copy/Tải/Đóng lùi khỏi mép phải để không bị che.
- Không đổi chức năng hay giao diện khác.

## 1.0.13 — 17/12/2026 (Quick Decode dạng bong bóng chat)
- Thiết kế lại riêng popup Quick Decode khi chuột phải thành bong bóng chat
  mềm bo góc 22px: bỏ header logo/tiêu đề, thẻ Nội dung đã chọn, chữ Kết
  quả, dòng số dòng/số ký tự và footer nút to.
- Hàng trên chỉ còn dropdown pill Tự nhận diện/loại mã và hai biểu tượng ổ
  khóa mở (giải mã) / ổ khóa đóng (mã hóa). Đổi dropdown vẫn giải mã lại
  ngay, Decode từ mã gốc, Encode kết quả đang hiện, JWT vẫn khóa Encode.
- Kết quả là khối code bo tròn có số dòng, tô màu XML/JSON và pretty print;
  kéo co giãn cửa sổ thì kết quả giãn theo cả ngang/dọc. Mã mơ hồ chỉ hiện
  chip khả năng nhỏ khi cần, lỗi hiện ngắn trong bong bóng và không giữ kết
  quả cũ.
- Rê chuột hoặc focus vào kết quả hiện biểu tượng chép dạng copyblock, tải
  file .xml/.json/.txt theo định dạng và đóng X; cảm ứng không hover thì
  cụm biểu tượng luôn hiện mờ. Esc vẫn đóng. Tải file bằng Blob cục bộ,
  không thêm quyền.
- Giao diện chính giữ nguyên chức năng, chỉ tăng version. Quyền giữ nguyên
  contextMenus + storage, không mạng, không framework.

## 1.0.12 — 17/12/2026 (Quick Decode nút nhỏ, kết quả scale theo khung)
- Sửa theo ảnh Firefox thật 1.0.11: header gọn lại (logo 35px, tiêu đề 17px,
  huy hiệu 12.5px, nút X 30px) để hiện đủ "Dicot & Encot – Quick Decode",
  không bị cắt chữ.
- Nút bấm nhỏ lại: thanh Loại mã/Decode/Encode cao 38px, nút rộng 92px;
  footer Copy kết quả/Mở ứng dụng cao 44px; nút Mở rộng 68×24px.
- Khung kết quả cao hơn: padding popup 15px, khoảng cách 9px, hộp Nội dung
  đã chọn 66px vẫn 2 dòng. Bố cục grid 100dvh với hàng kết quả 1fr: co/kéo
  giãn cửa sổ thì riêng hộp kết quả giãn/co theo khung, footer luôn sát đáy,
  bỏ chiều cao calc cố định.
- Giao diện chính giữ nguyên, chỉ tăng version. Quyền giữ nguyên
  contextMenus + storage, không mạng, không framework.

## 1.0.11 — 17/12/2026 (Quick Decode tái tạo chính xác theo ảnh tham chiếu)
- Popup Quick Decode mở rộng 560×720 (không vượt 92% cửa sổ hiện tại) để hết
  lỗi 1.0.10: header một dòng, bỏ version khỏi header, huy hiệu "Đã nhận
  diện" hiện đủ chữ; hộp Nội dung đã chọn cố định 76px đúng 2 dòng + dấu …;
  thanh dropdown Loại mã + Decode + Encode cao 44px một hàng.
- Màu XML đúng chuẩn ảnh: thẻ cha/nhóm có thẻ con màu đỏ sẫm nhấn mạnh,
  thẻ lá xanh dương, giá trị đen; JSON khóa xanh. Dòng XML dài cuộn ngang,
  không xuống dòng gãy thẻ đóng; số dòng dính trái, thanh cuộn rõ,
  "Số dòng · Số ký tự" dưới hộp kết quả, footer Copy kết quả/Mở ứng dụng
  52px, đóng bằng X/Esc.
- Công nghệ popup: HTML5 + CSS3 (biến CSS, khối header/selected/controls/
  result/footer chỉnh độc lập) + Vanilla JavaScript, không framework/thư
  viện giao diện. Tô màu XML bằng CSS + DOM (textContent/createTextNode),
  Copy bằng Clipboard API (fallback chọn văn bản/Ctrl+C khi bị chặn),
  nhận diện Base64/XML/JSON bằng JavaScript, menu chuột phải bằng Context
  Menus API, giao tiếp nền bằng Runtime Messaging; giữ lớp tương thích
  Firefox/Chrome cho contextMenus/runtime/storage/windows.
- Giao diện chính 1.0.10 giữ nguyên, chỉ tăng version. Quyền giữ nguyên
  contextMenus+storage, không lịch sử nội dung trong popup, không mạng.

## 1.0.10 — 17/12/2026 (giao diện y chang ảnh: cửa sổ chính lớn + Quick Decode cận cảnh)
- Bấm biểu tượng addon mở CỬA SỔ CHÍNH RIÊNG khoảng 1020×860 (không vượt
  92% cửa sổ hiện tại), kéo giãn/thu phóng được, thay cho popup 740×600 bị
  Firefox giới hạn. Bấm lại khi cửa sổ đang mở thì đưa lên trước, không mở
  trùng. Bỏ default_popup, dùng action.onClicked; quyền giữ nguyên
  contextMenus+storage.
- Giao diện chính bám sát ảnh mẫu: header khoảng 118px gradient trắng→xanh
  nhạt, sóng xanh mềm bên phải, logo 58/85 khoảng 72px, tiêu đề đậm 34px,
  phụ đề "Base64 Encoder / Decoder", biểu tượng </> xanh, huy hiệu An toàn.
  Thẻ chức năng bo 14px: segmented chỉ Decode | Encode y chang ảnh nền #EEF2F8, mục
  chọn xanh #1677F2, hàng Loại mã + dropdown "Tự nhận diện (Base64)" cao
  52px + nút xanh play "Decode ngay"/"Encode ngay" + vạch ngăn + Xóa sạch.
  Hash chọn qua dropdown Loại mã, nút chính đổi thành "Hash ngay". Không có
  thẻ nhập riêng: vùng mã dưới tiêu đề Kết quả dùng hai chiều, dán/gõ trực
  tiếp vào đó rồi bấm Decode/Encode, kết quả thay thế tại chỗ (editor textarea
  trong suốt phủ lớp highlight, số dòng + cuộn đồng bộ, placeholder hướng
  dẫn khi trống).
- Thẻ Kết quả chiếm phần cao còn lại: số dòng từng dòng đồng bộ khi xuống
  dòng mềm, thẻ XML/khóa JSON xanh dương, font Cascadia Code/Consolas 15px,
  dòng đầu nền xanh rất nhạt, đếm số dòng/số ký tự + trạng thái thành công.
  Hàng 4 nút lớn cao 56px y chang ảnh: Copy, Lưu file ▾ (menu lưu
  .xml/.json/.txt + So sánh hash), Định dạng XML, Lịch sử. Lịch sử mặc định
  TẮT không lưu nội dung; panel có công tắc "Cho phép lưu lịch sử nội dung
  trên máy này" kèm cảnh báo dữ liệu HIS, bật mới lưu local tối đa 20 mục,
  có Xóa lịch sử, không gửi mạng. Footer sóng xanh "Dicot & Encot · Công cụ
  xử lý dữ liệu nội bộ". Responsive khi kéo nhỏ 760×640 và 560px rộng.
- Quick Decode chuột phải giữ popup nhỏ 440×760, chỉnh y chang ảnh cận cảnh:
  thẻ trắng bo 16px padding 18px, logo 40px, tiêu đề "Dicot & Encot – Quick
  Decode", pill xanh lá "Đã nhận diện" đổi theo trạng thái/lỗi, nút X.
  Nhãn hoa NỘI DUNG ĐÃ CHỌN, hộp xám xanh xem trước 2–3 dòng kèm "…" và nút
  Mở rộng/Thu gọn; nhãn KẾT QUẢ + badge pill xanh lá đậm XML/JSON/loại mã;
  hộp kết quả thẻ XML đỏ sẫm, giá trị đen, mono 15px, số dòng cột trái,
  cuộn dọc, xuống dòng mềm. Dropdown Loại mã + Decode + Encode một hàng gọn
  40px giữa nội dung đã chọn và kết quả. Footer hai nút lớn 52px: Copy kết
  quả xanh, Mở ứng dụng trắng/xanh nhạt. Bỏ nút Đóng chữ, đóng bằng X hoặc
  phím Esc.
- Mở ứng dụng từ Quick Decode mở/đưa cửa sổ chính lên trước (không mở trùng)
  và mang nội dung qua session tạm TTL 2 phút, đọc xong xóa. Giữ nguyên mọi
  chức năng/thuật toán 1.0.9, lịch sử mặc định tắt, không mạng, chỉ addon trình
  duyệt, không app Windows. Chưa gửi Mozilla/AMO, chưa ký.

## 1.0.9 — 17/12/2026 (Fluent UI giao diện chính + Quick Decode)
- Giao diện chính khi bấm biểu tượng thiết kế lại Modern Fluent UI: rộng
  khoảng 740px, cao tối đa 600px, trắng/xanh #1677F2/xám nhạt, Segoe UI,
  dữ liệu Cascadia Code/Consolas, bo góc 8–12px, header logo 58/85 +
  Encoder/Decoder + huy hiệu An toàn xử lý nội bộ.
- Segmented Decode | Encode | Hash, hàng Loại mã + nút Decode/Encode/Hash
  ngay + Xóa sạch, ô nhập riêng, kết quả thẻ có số dòng đồng bộ, tô màu thẻ
  XML/khóa JSON bằng DOM an toàn, đếm số dòng/số ký tự, Copy, Lưu file
  (.xml/.json/.txt), Định dạng XML/JSON, Đưa kết quả lên trên; so sánh hash
  giữ trong mục mở rộng. Giữ nguyên mọi loại mã/thuật toán/giới hạn/cảnh báo.
- Không làm Lịch sử: dữ liệu HIS nhạy cảm nên addon không lưu input/output,
  chỉ dữ liệu tạm chuột phải/handoff trong session TTL 2 phút rồi xóa.
- Chuột phải trong trình duyệt đổi nhãn một mục duy nhất
  "Dicot & Encot — Giải mã nhanh", bấm là chạy ngay. Quick Decode popup nhỏ
  440×760 Fluent: header logo + trạng thái nhận diện + nút X, khu Nội dung
  đã chọn xem trước tối đa 3 dòng (mở rộng được), dropdown Loại mã +
  Decode/Encode, kết quả pretty print + số dòng + tô màu + badge
  XML/JSON/loại mã, footer Copy kết quả/Mở ứng dụng/Đóng.
- Nhận diện thông minh: Base64, XML thuần, JSON thuần, văn bản thường,
  Base64 chứa XML, Base64 chứa JSON; mơ hồ hiện ứng viên (kèm giữ nguyên
  văn bản), rỗng/không hợp lệ báo rõ và khóa Copy. XML/JSON/văn bản thuần
  Encode mặc định Base64, JWT vẫn khóa Encode.
- Mở ứng dụng mở giao diện chính cửa sổ riêng 760×600, mang nội dung
  gốc/kết quả/loại mã qua session tạm TTL 2 phút, đọc xong xóa.
- Ranh giới: addon chỉ lấy vùng chọn trong trình duyệt; Excel/Notepad/HIS
  desktop/clipboard toàn hệ thống không có trong bản này. Quyền giữ nguyên
  contextMenus+storage, chạy local không mạng. Chưa gửi Mozilla/AMO, chưa ký.

## 1.0.8 — 17/12/2026 (popup kết quả nhỏ hẹp)
- Cửa sổ kết quả sau chuột phải mặc định 440×760 thay cho 980×740, không vượt
  quá 92% chiều rộng/chiều cao cửa sổ hiện tại; màn hình nhỏ thì tự co xuống,
  người dùng vẫn kéo giãn được.
- Bố cục gọn: header logo 58/85, hàng Loại mã + dropdown + Decode, hàng
  Encode + Chép kết quả + Đóng, vùng kết quả cao cuộn dọc và tự xuống dòng mềm
  để đọc XML dài trong popup hẹp mà không cuộn ngang.
- Không đổi tính năng 1.0.7: tự nhận diện, dropdown, Decode/Encode, pretty
  print XML/JSON, JWT khóa Encode, Chép/Đóng, popup biểu tượng, logo, TTL và
  quyền contextMenus+storage giữ nguyên. Chưa gửi Mozilla/AMO, chưa ký.

## 1.0.7 — 17/12/2026 (logo 58/85 mới)
- Thay toàn bộ icon addon bằng logo xanh/đỏ 58/85 và ổ khóa ở giữa do người dùng
  gửi: icon16/32/48/128 PNG đúng kích thước, cắt vuông 1440×1440 quanh biểu
  tượng, giữ đủ viền và nền xanh/đỏ. Logo mới hiện ở biểu tượng addon, header
  popup và header cửa sổ kết quả.
- Không đổi tính năng 1.0.6: menu Giải mã, dropdown Loại mã, Decode/Encode,
  pretty print XML/JSON, Chép/Đóng, popup đầy đủ, TTL 2 phút và quyền
  contextMenus+storage giữ nguyên. Chưa gửi Mozilla/AMO, chưa ký.

## 1.0.6 — 17/12/2026 (Decode/Encode + pretty print ở cửa sổ kết quả)
- Cửa sổ kết quả chuột phải thật đơn giản, chỉ 5 điều khiển: dropdown Loại mã,
  nút Decode, nút Encode, nút Chép kết quả, nút Đóng. Không ô mã gốc, không
  Hash/so sánh/nút thừa.
- Decode giải mã lại đoạn mã gốc đã tô đen theo loại đang chọn (Tự nhận diện
  thì chạy tự động); đổi dropdown vẫn giải mã lại ngay để sửa nhận diện sai.
  Encode mã hóa kết quả đang hiện theo loại đang chọn (Tự nhận diện thì dùng
  loại đã nhận diện); sau Encode bấm Decode quay về kết quả decode của mã gốc.
- JWT chỉ decode: nút Encode bị khóa kèm lý do, không tạo chữ ký. Các loại
  còn lại Encode theo codec hiện có.
- Kết quả decode tự pretty print: XML hợp lệ thụt lề (giữ khai báo, comment,
  CDATA, thuộc tính, thẻ tự đóng, nội dung hỗn hợp), JSON hợp lệ indent 2,
  JWT giữ định dạng codec, văn bản thường giữ nguyên; không chắc parse an toàn
  thì giữ nguyên. Chép chép đúng bản pretty đang hiện, Encode mã hóa đúng bản
  đang hiện. Popup biểu tượng cũng pretty print kết quả Decode XML/JSON.
- Lỗi decode/encode hiện trong vùng kết quả và khóa Chép/Encode khi không có
  kết quả hợp lệ. Thuật toán codec, TTL 2 phút, giới hạn kích thước và quyền
  contextMenus+storage giữ nguyên. Chưa gửi Mozilla/AMO, chưa ký.

## 1.0.5 — 17/12/2026 (chuột phải chỉ hiện kết quả đã decode)
- Menu chuột phải khi tô đen mã chỉ còn một mục bấm được "Giải mã", không submenu
  chọn loại mã. Bấm là tự nhận diện ngay.
- Cửa sổ kết quả riêng result.html: tiêu đề nhỏ, một dòng loại mã/độ tin cậy,
  dropdown nhỏ Loại mã ở đầu cửa sổ (mặc định Tự nhận diện kèm loại đã nhận diện,
  gồm đủ loại decode hiện có), vùng kết quả cuộn được chiếm phần lớn cửa sổ
  (chữ monospace, giữ nguyên văn bản decode, không định dạng lại), nút Chép kết quả
  và Đóng. Đổi dropdown là giải mã lại ngay từ mã giữ nội bộ; chọn lại Tự nhận diện
  thì quay về kết quả tự động; loại chọn tay lỗi thì hiện lỗi trong vùng kết quả và
  không cho chép kết quả cũ. Không hiện mã gốc, ô nhập, nút Mã hóa/Giải mã/Hash,
  đưa lên trên, Xóa hay so sánh hash.
- Cửa sổ kết quả rộng/cao hơn (mặc định 980×740, co theo cửa sổ hiện tại) để đọc XML dài.
- Mã mơ hồ/chưa nhận diện: dùng chính dropdown Loại mã để chọn tay, không tự đoán.
  Quota/hết hạn/không đọc được: thông báo ngắn và nút Đóng.
- Popup khi bấm biểu tượng addon giữ bản đầy đủ như cũ. Thuật toán, TTL 2 phút,
  giới hạn kích thước và quyền contextMenus+storage giữ nguyên; mã dùng chung
  Chrome/Firefox như 1.0.4. Chưa gửi Mozilla/AMO, chưa ký.

## 1.0.4 — 17/12/2026 (bản Firefox, mã nguồn dùng chung Chrome/Firefox)
- Manifest: background.scripts (Firefox event page) đồng thời service_worker (Chrome);
  browser_specific_settings.gecko.id cố định, strict_min_version 115.0
  (Firefox 115 là bản đầu có storage.session). Quyền giữ nguyên: contextMenus, storage.
- Lớp tương thích ext: Firefox dùng browser.* (Promise), Chrome MV3 dùng chrome.*;
  contextMenus.removeAll chuyển từ callback sang Promise; badge/title bắt lỗi Promise.
- background.js chỉ gọi importScripts khi có (service worker Chrome); Firefox nạp
  html-entities.js và codec.js qua background.scripts.
- Clipboard popup: thử navigator.clipboard.writeText, bị chặn thì thử đường chép cũ,
  vẫn không được thì chọn sẵn kết quả để bấm Cmd+C/Ctrl+C. Không xin thêm quyền.
- Không đổi thuật toán/kết quả so với 1.0.3 (codec.js, html-entities.js giữ nguyên).
- Gói Firefox cài tạm qua about:debugging; chưa gửi Mozilla/AMO, chưa ký, chưa phát hành.
  Máy đóng gói không có Firefox nên Firefox thật chưa kiểm chứng; test là Node/mock
  (gồm tests/firefox-mock.js chỉ có browser.*, không chrome, không importScripts).

## 1.0.3 — 16/12/2026
Sửa 15 lỗi của kiểm toán QA 1.0.2 (BUG-01 đến BUG-15):
- Chuỗi rỗng chạy được ở mọi thuật toán và mọi hash; giao diện nói rõ kết quả rỗng.
- Tự nhận diện chấm điểm từng khả năng, chỉ tự chọn khi rõ (≥80/100 và hơn khả năng
  thứ hai ≥20 điểm); mã mơ hồ hiện danh sách cho người dùng chọn, ROT13 là khả năng thấp.
- JWT kiểm tra định dạng Base64URL cả 3 phần, cảnh báo Payload nhạy cảm, đối chiếu
  exp/nbf/iat với giờ máy, vẫn ghi rõ không xác minh chữ ký.
- Dữ liệu tạm chuột phải hết hạn sau 2 phút, được dọn khi service worker khởi động;
  lỗi lưu tạm/mở cửa sổ đều có thông báo nhìn thấy được.
- Giới hạn kích thước theo loại mã và chiều xử lý, thông báo rõ giới hạn.
- So sánh hai nội dung bằng hash, mặc định SHA-256.
- Thêm Base64URL; URL tách thành phần và toàn bộ link; từ chối surrogate đơn lẻ;
  cảnh báo MD5/SHA-1 yếu và hash thường không phải cách lưu mật khẩu.
- LICENSE giữ mọi quyền, bảng HTML5 tách riêng có ghi nguồn đối chiếu, test trong gói.
Chưa kiểm chứng trên Chrome thật (popup, menu, clipboard, mạng runtime).

## 1.0.2 — 16/12/2026
Tên Dicot & Encot, logo, tự rà và sửa lỗi Base64/Base32/HTML/URL/Hex/JWT/tự nhận diện.

## 1.0.1 — 16/12/2026
Việt hóa giao diện.

## 1.0.0 — 16/12/2026
Bản đầu: chuột phải giải mã, ô nhập code, hash.
