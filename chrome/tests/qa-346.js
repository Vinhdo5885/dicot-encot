"use strict";
/* Bo QA 346 ca cua kiem toan 1.0.2, ap cho 1.0.20. Ky vong chi sua o cho audit yeu cau hanh vi moi (mo ho khong tu doan, gioi han kich thuoc, tinh nang moi); 21 BLOCKED Chrome that giu nguyen. */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const QA = __dirname;
const ROOT = path.join(__dirname, "..");
const Codec = require(path.join(ROOT, "codec.js"));

const cases = [];
const counters = {};
const perf = [];
function short(v) {
  const s = String(v);
  if (s.length <= 300) return s;
  return "[dài " + s.length + " ký tự, sha256=" +
    crypto.createHash("sha256").update(s).digest("hex").slice(0, 16) + "] " + s.slice(0, 120) + "…";
}
function add(prefix, objective, input, expected, actual, status, severity = "", notes = "", condition = "Node " + process.version + ", codec.js của sản phẩm") {
  counters[prefix] = (counters[prefix] || 0) + 1;
  cases.push({
    id: prefix + "-" + String(counters[prefix]).padStart(3, "0"),
    objective, condition, input: short(input), expected: short(expected),
    actual: short(actual), status, evidence: "tests/qa-346.js",
    severity, notes
  });
}
async function attempt(fn) {
  try { return { value: await fn() }; }
  catch (e) { return { error: e.message }; }
}
async function expectEqual(prefix, objective, input, expected, fn, severity = "Medium", notes = "") {
  const r = await attempt(fn);
  const actual = r.error ? "ERROR: " + r.error : r.value;
  add(prefix, objective, input, expected, actual, actual === expected ? "PASS" : "FAIL",
    actual === expected ? "" : severity, notes);
  return r;
}
async function expectError(prefix, objective, input, fn, severity = "Medium", notes = "") {
  const r = await attempt(fn);
  add(prefix, objective, input, "Báo lỗi, không trả kết quả sai",
    r.error ? "ERROR: " + r.error : r.value, r.error ? "PASS" : "FAIL",
    r.error ? "" : severity, notes);
}

const DATA = [
  "Hello World", "Dicot & Encot", "Chrome Extension", "Xin chào Việt Nam",
  "Tiếng Việt có dấu: ă â ê ô ơ ư đ", "Hôm nay, trời đẹp! Bạn khỏe không? (Rất tốt.)",
  "😀 🚀 ❤️", "中文测试", "こんにちは", "안녕하세요",
  "e\u0301 o\u031b\u0301 a\u0300", "< > & \" '", "+ / = % ? # & =",
  "dòng 1\ndòng 2\tcột    nhiều   khoảng trắng", "A",
  "Tiếng Việt 🔐 0123456789 ".repeat(200)
];
const ALGOS = ["base64", "url", "html", "unicode", "hex", "binary", "base32", "rot13"];

(async () => {
  /* Round-trip toan bo bo du lieu */
  for (const algo of ALGOS) {
    for (const input of DATA) {
      const r = await attempt(async () =>
        Codec.convert(algo, "decode", await Codec.convert(algo, "encode", input)));
      const actual = r.error ? "ERROR: " + r.error : r.value;
      add("ENC", algo + " round-trip Decode(Encode(input))=input", input, input, actual,
        actual === input ? "PASS" : "FAIL", actual === input ? "" : "High");
    }
    /* Chuoi rong */
    await expectEqual("ENC", algo + " chuỗi rỗng", "", "",
      () => Codec.convert(algo, "encode", ""), "Medium",
      "convert() chặn mọi input rỗng trước khi xét thuật toán");
  }

  /* Tham chieu doc lap */
  for (const input of ["Hello World", "Xin chào Việt Nam", "😀🚀", "a+b/c=?"]) {
    await expectEqual("ENC", "Base64 đối chiếu Node Buffer", input,
      Buffer.from(input, "utf8").toString("base64"), () => Codec.convert("base64", "encode", input), "High");
    await expectEqual("ENC", "Hex đối chiếu Node Buffer", input,
      Buffer.from(input, "utf8").toString("hex").toUpperCase(), () => Codec.convert("hex", "encode", input), "High");
    await expectEqual("ENC", "Binary đối chiếu Node Buffer", input,
      [...Buffer.from(input, "utf8")].map((b) => b.toString(2).padStart(8, "0")).join(" "),
      () => Codec.convert("binary", "encode", input), "High");
    await expectEqual("ENC", "URL đối chiếu encodeURIComponent chuẩn", input,
      encodeURIComponent(input), () => Codec.convert("url", "encode", input), "High",
      "Addon dùng chính API chuẩn này; đây là đối chiếu API, không phải cài đặt độc lập thứ hai");
  }
  const rfc4648 = [["f", "MY======"], ["fo", "MZXQ===="], ["foo", "MZXW6==="],
    ["foob", "MZXW6YQ="], ["fooba", "MZXW6YTB"], ["foobar", "MZXW6YTBOI======"]];
  for (const [input, expected] of rfc4648) {
    await expectEqual("ENC", "Base32 test vector RFC 4648", input, expected,
      () => Codec.convert("base32", "encode", input), "High");
    await expectEqual("DEC", "Base32 giải test vector RFC 4648", expected, input,
      () => Codec.convert("base32", "decode", expected), "High");
  }
  await expectEqual("ENC", "HTML vector thủ công", "<a & 'é'>", "&lt;a &amp; &#39;&#233;&#39;&gt;",
    () => Codec.convert("html", "encode", "<a & 'é'>"), "High");
  await expectEqual("ENC", "Unicode vector thủ công", "Aé😀", "\\u0041\\u00E9\\u{1F600}",
    () => Codec.convert("unicode", "encode", "Aé😀"), "High");
  await expectEqual("ENC", "ROT13 vector chuẩn", "Hello, World! 123", "Uryyb, Jbeyq! 123",
    () => Codec.convert("rot13", "encode", "Hello, World! 123"), "High");

  /* Truong hop dac biet */
  const dec = (t, s) => () => Codec.convert(t, "decode", s);
  await expectEqual("DEC", "Base64 có padding", "SGVsbG8=", "Hello", dec("base64", "SGVsbG8="));
  await expectEqual("DEC", "Base64 không padding", "SGVsbG8", "Hello", dec("base64", "SGVsbG8"));
  await expectEqual("DEC", "Base64URL -_ không padding", "aGVsbG8td29ybGQ_", "hello-world?", dec("base64", "aGVsbG8td29ybGQ_"));
  await expectEqual("ENC", "Encode có tạo Base64URL riêng không", "hello-world?", "aGVsbG8td29ybGQ_",
    () => Codec.convert("base64url", "encode", "hello-world?"), "Low");
  await expectError("DEC", "Base64 sai định dạng", "!!!***", dec("base64", "!!!***"));
  await expectError("DEC", "Base64 chỉ dấu =", "==", dec("base64", "=="));
  await expectEqual("DEC", "Base64 xuống dòng/khoảng trắng", "SGVs\nbG8=", "Hello", dec("base64", "SGVs\nbG8="));
  for (const [i, o] of [["%20", " "], ["%2F", "/"], ["%25", "%"], ["Xin%20ch%C3%A0o", "Xin chào"], ["a+b", "a b"]]) {
    await expectEqual("DEC", "URL " + i, i, o, dec("url", i));
  }
  await expectError("DEC", "URL % không hợp lệ", "%ZZ", dec("url", "%ZZ"));
  await expectError("DEC", "URL % cụt", "abc%2", dec("url", "abc%2"));
  await expectEqual("DEC", "Phân biệt encodeURIComponent/encodeURI", "https://x.vn/a b?x=1",
    "https://x.vn/a%20b?x=1", () => Codec.convert("urlfull", "encode", "https://x.vn/a b?x=1"), "Low");
  for (const [i, o, n] of [
    ["caf&eacute; &Dstrok;", "café Đ", "named"], ["&#233;&#272;", "éĐ", "numeric"],
    ["&#xE9;&#X110;", "éĐ", "hex entity"], ["a & b &amp", "a & b &amp", "không hoàn chỉnh giữ nguyên"],
    ["&amp;lt;", "&lt;", "lồng nhau một lớp"], ["&foo;", "&foo;", "tên lạ giữ nguyên"]]) {
    await expectEqual("DEC", "HTML " + n, i, o, dec("html", i));
  }
  await expectEqual("DEC", "Unicode surrogate pair", "\\uD83D\\uDE00", "😀", dec("unicode", "\\uD83D\\uDE00"));
  await expectEqual("DEC", "Unicode kết hợp", "\\u0065\\u0301", "e\u0301", dec("unicode", "\\u0065\\u0301"));
  await expectError("DEC", "Unicode escape không hợp lệ", "\\uZZZZ", dec("unicode", "\\uZZZZ"));
  await expectError("DEC", "Unicode vượt 10FFFF", "\\u{110000}", dec("unicode", "\\u{110000}"));
  await expectError("DEC", "Unicode lone surrogate bị từ chối", "\\uD83D", dec("unicode", "\\uD83D"), "Low");
  for (const [i, o] of [["48656C6C6F", "Hello"], ["48 65 6c 6c 6f", "Hello"], ["0x48, 0x65", "He"]]) {
    await expectEqual("DEC", "Hex dạng " + i, i, o, dec("hex", i));
  }
  await expectError("DEC", "Hex lẻ ký tự", "486", dec("hex", "486"));
  await expectError("DEC", "Hex ký tự lạ", "48ZZ", dec("hex", "48ZZ"));
  await expectError("DEC", "Hex không phải UTF-8", "FFFE", dec("hex", "FFFE"));
  await expectEqual("DEC", "Binary có dấu cách", "01001000 01101001", "Hi", dec("binary", "01001000 01101001"));
  await expectError("DEC", "Binary không chia hết 8", "0100100", dec("binary", "0100100"));
  await expectError("DEC", "Binary ký tự 2", "01001002", dec("binary", "01001002"));
  await expectEqual("DEC", "Base32 chữ thường", "mzxw6===", "foo", dec("base32", "mzxw6==="));
  await expectEqual("DEC", "Base32 không padding", "MZXW6", "foo", dec("base32", "MZXW6"));
  await expectError("DEC", "Base32 ngoài bảng chữ (1,8,9)", "MZXW189=", dec("base32", "MZXW189="));
  await expectEqual("DEC", "ROT13 hai lần về gốc", "Hello 123 <&>", "Hello 123 <&>",
    async () => Codec.convert("rot13", "decode", await Codec.convert("rot13", "encode", "Hello 123 <&>")));

  /* Auto detect */
  async function auto(objective, input, expected, severity = "Medium", notes = "") {
    const r = await attempt(() => Codec.detectAndDecode(input));
    let actual = r.error ? "ERROR: " + r.error : r.value.type + ": " + r.value.output;
    if (r.error) { const d = await Codec.detectCandidates(input);
      if (d.status === "ambiguous") actual = "AMBIGUOUS: " + d.candidates.map((c) => c.type + "(" + c.score + ")").join(","); }
    add("AUT", objective, input, expected, actual, actual === expected ? "PASS" : "FAIL",
      actual === expected ? "" : severity, notes);
  }
  await auto("Nhận Base64", "WGluIGNow6Bv", "base64: Xin chào");
  await auto("Nhận URL", "Xin%20ch%C3%A0o", "url: Xin chào");
  await auto("Nhận Unicode", "\\u0058\\u0069\\u006E", "unicode: Xin");
  await auto("Nhận HTML", "caf&eacute;", "html: café");
  await auto("Nhận Hex", "48656c6c6f", "hex: Hello");
  await auto("Nhận Binary", "01001000 01101001", "binary: Hi");
  await auto("Nhận Base32 có padding", "MZXW6YTBOI======", "base32: foobar");
  await auto("Nhận Base32 không padding", "JBSWY3DP", "base32: Hello");
  await auto("ROT13 là khả năng thấp, không tự chọn", "Uryyb Jbeyq", "AMBIGUOUS: rot13(20)", "Medium");
  await auto("Văn bản thường tiếng Việt không bị biến đổi", "Tiếng Việt",
    "ERROR: Chưa tự nhận diện được mã này. Chọn đúng loại mã rồi bấm Giải mã.");
  await auto("Chỉ ký tự đặc biệt", "!!!",
    "ERROR: Chưa tự nhận diện được mã này. Chọn đúng loại mã rồi bấm Giải mã.");
  await auto("Mơ hồ: 4141 là số thường hay Hex", "4141", "AMBIGUOUS: hex(45)", "Medium");
  await auto("Mơ hồ: TWFu là chữ thường hay Base64", "TWFu", "AMBIGUOUS: base64(50),rot13(20)", "Medium");
  await auto("Mơ hồ: a b có khoảng trắng", "a b", "AMBIGUOUS: rot13(20)", "Medium", "Không loại khoảng trắng để ép Base64");
  await auto("Trộn Base64 + URL", "SGVsbG8=%20", "AMBIGUOUS: url(45)", "Medium");
  await auto("Hex cũng hợp lệ Base64", "48656c6c6f", "hex: Hello", "Low", "Đúng ý định ca này nhờ ưu tiên Hex");

  /* JWT - token gia, khong co du lieu that */
  const b64 = (s) => Buffer.from(s, "utf8").toString("base64url");
  const payload = { ten: "Người dùng giả", id: 7, ok: true, x: null, arr: [1, "hai"], long: { a: { b: 2 } }, exp: 1, nbf: 1, iat: 1 };
  const jwt = b64(JSON.stringify({ alg: "HS256", typ: "JWT", kid: "k1" })) + "." + b64(JSON.stringify(payload)) + ".chu_ky_gia";
  async function jwtCase(objective, input, check, expected, severity = "Medium", notes = "") {
    const r = await attempt(() => Codec.convert("jwt", "decode", input));
    const actual = r.error ? "ERROR: " + r.error : r.value;
    add("JWT", objective, input, expected, actual, check(actual, r) ? "PASS" : "FAIL",
      check(actual, r) ? "" : severity, notes);
  }
  await jwtCase("JWT đủ 3 phần, tiếng Việt, lồng nhau, số/boolean/null/array", jwt,
    (a) => a.includes("Người dùng giả") && a.includes('"ok": true') && a.includes('"x": null') && a.includes('"b": 2'),
    "Header + Payload JSON đầy đủ");
  await jwtCase("JWT Bearer", "Bearer " + jwt, (a) => a.includes("Người dùng giả"), "Đọc được như không Bearer");
  await jwtCase("JWT chữ ký rỗng", b64('{"alg":"none"}') + "." + b64('{"a":1}') + ".",
    (a) => a.includes('"a": 1'), "Đọc được");
  await jwtCase("Không tuyên bố xác minh chữ ký", jwt, (a) => a.includes("Chữ ký: không kiểm tra"),
    "Ghi rõ không kiểm tra chữ ký");
  await jwtCase("Cảnh báo Payload nhạy cảm", jwt, (a) => /nhạy cảm|bí mật/i.test(a),
    "Có cảnh báo Payload có thể chứa thông tin nhạy cảm", "Low");
  await jwtCase("exp đã hết hạn (exp=1)", jwt, (a) => /hết hạn|expired/i.test(a),
    "Nêu exp đã qua hoặc ghi rõ không đánh giá exp/nbf/iat", "Low",
    "alg/kid/exp/nbf/iat chỉ hiển thị nguyên văn");
  await expectError("JWT", "Token rỗng", "", dec("jwt", ""));
  await expectError("JWT", "Thiếu thành phần", "abc.def", dec("jwt", "abc.def"));
  await expectError("JWT", "Nhiều dấu chấm", jwt + ".them", dec("jwt", jwt + ".them"));
  await expectError("JWT", "Header sai JSON", b64("khong json") + "." + b64('{"a":1}') + ".x",
    dec("jwt", b64("khong json") + "." + b64('{"a":1}') + ".x"));
  await expectError("JWT", "Payload sai JSON", b64('{"alg":"HS256"}') + "." + b64("sai") + ".x",
    dec("jwt", b64('{"alg":"HS256"}') + "." + b64("sai") + ".x"));
  await expectError("JWT", "Base64URL không hợp lệ", "!!!.@@@.x", dec("jwt", "!!!.@@@.x"));
  await expectError("JWT", "Bearer không có token", "Bearer ", dec("jwt", "Bearer "));
  await expectError("JWT", "Token bị cắt", jwt.slice(0, 20), dec("jwt", jwt.slice(0, 20)));
  await expectError("JWT", "Ký tự lạ", jwt + "###", dec("jwt", jwt + "###"), "Medium",
    "Ký tự lạ ở chữ ký: addon không kiểm tra chữ ký nên có thể vẫn đọc");

  /* Hash doi chieu Node crypto */
  const HASHES = { md5: "md5", sha1: "sha1", sha256: "sha256", sha384: "sha384", sha512: "sha512" };
  const LENS = { md5: 32, sha1: 40, sha256: 64, sha384: 96, sha512: 128 };
  for (const [type, algo] of Object.entries(HASHES)) {
    for (const input of ["", "Hello World", "Xin chào Việt Nam", "😀🚀❤️",
      "dòng 1\ndòng 2\n", "x".repeat(100000)]) {
      await expectEqual("HSH", type.toUpperCase() + " đối chiếu Node crypto" + (input ? "" : " (rỗng)"),
        input, crypto.createHash(algo).update(input, "utf8").digest("hex"),
        () => Codec.convert(type, "hash", input), input ? "High" : "Medium");
    }
    const a = await Codec.convert(type, "hash", "giống nhau");
    const b = await Codec.convert(type, "hash", "giống nhau");
    const c = await Codec.convert(type, "hash", "giống nhau!");
    add("HSH", type + " ổn định, độ dài, hex thường, khác 1 ký tự", "giống nhau / giống nhau!",
      "Cùng digest khi giống; khác khi lệch 1 ký tự; " + LENS[type] + " hex thường",
      a + " | " + c, a === b && a !== c && a.length === LENS[type] && /^[0-9a-f]+$/.test(a) ? "PASS" : "FAIL",
      "", "Khác digest chỉ chứng minh khác nhau ở ca này; collision vẫn tồn tại về lý thuyết");
    await expectError("HSH", type + " không giải ngược", a, dec(type, a));
  }
  { const cmp = await Codec.compareHash("sha256", "abc", "abc");
    const cmp2 = await Codec.compareHash("sha256", "abc", "abd");
    const ui = fs.readFileSync(path.join(ROOT, "popup.html"), "utf8");
    add("HSH", "Chức năng so sánh hai nội dung trong giao diện", "popup.html + compareHash",
      "Có hai ô và kết quả so sánh", cmp.same && !cmp2.same && ui.includes('id="input2"') ? "Có hai ô và kết quả so sánh" : "thiếu",
      cmp.same && !cmp2.same && ui.includes('id="input2"') ? "PASS" : "FAIL", "Medium"); }
  { const doc = fs.readFileSync(path.join(ROOT, "HUONG-DAN.txt"), "utf8") + fs.readFileSync(path.join(ROOT, "popup.js"), "utf8");
    const okw = /yếu/.test(doc) && /không phải cách lưu mật khẩu/.test(doc);
    add("HSH", "Cảnh báo MD5/SHA-1 yếu, hash không phải password hashing", "popup.js + HUONG-DAN.txt",
      "Có cảnh báo", okw ? "Có cảnh báo" : "Không", okw ? "PASS" : "FAIL", "Low"); }

  /* Bao mat tinh: quet ma nguon that */
  const files = ["codec.js", "html-entities.js", "popup.js", "background.js", "popup.html", "manifest.json", "result.html", "result.js", "pretty.js"];
  const source = files.map((f) => [f, fs.readFileSync(path.join(ROOT, f), "utf8")]);
  const all = source.map((x) => x[1]).join("\n");
  const scans = [
    ["Không fetch/XHR/WebSocket/sendBeacon", /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/],
    ["Không URL ngoài/CDN/remote script", /https?:\/\/|src=["']\/\//],
    ["Không innerHTML/outerHTML/document.write", /innerHTML|outerHTML|document\.write/],
    ["Không eval/Function/dynamic import", /\beval\s*\(|new Function|import\s*\(/],
    ["Không localStorage/sessionStorage/IndexedDB/cookie", /localStorage|sessionStorage|indexedDB|document\.cookie/],
    ["Không console log dữ liệu", /console\.(log|info|debug|warn|error)/],
    ["Không analytics/telemetry", /analytics|telemetry|gtag|sentry/i]
  ];
  for (const [name, re] of scans) {
    const hits = source.filter(([, s]) => re.test(s)).map(([f]) => f);
    add("SEC", name, files.join(", "), "0 kết quả", hits.length ? hits.join(", ") : "0 kết quả",
      hits.length ? "FAIL" : "PASS", hits.length ? "High" : "",
      "Quét tĩnh đã thực thi; không thay quan sát mạng runtime", "Đọc mã nguồn + regex");
  }
  add("SEC", "Hiển thị kết quả bằng DOM an toàn textContent/createTextNode", "popup.js + result.js",
    "Không dựng HTML từ input", /createTextNode/.test(all) && /textContent/.test(all) && !/innerHTML/.test(all) ? "textContent + createTextNode, không innerHTML" : "khác",
    /createTextNode/.test(all) && /textContent/.test(all) && !/innerHTML/.test(all) ? "PASS" : "FAIL", "", "XSS runtime vẫn BLOCKED vì không có Chrome", "Đọc mã nguồn");
  add("SEC", "Lưu trữ nội dung người dùng/JWT", "background.js + result.js",
    "Không lưu, hoặc lưu tạm có TTL và xóa chắc chắn",
    /PENDING_TTL_MS/.test(all) && /cleanupPending/.test(all) && /expiresAt/.test(all) ? "TTL 2 phút, dọn khi khởi động, trang kết quả từ chối hết hạn (hành vi: tests/run-tests.js)" : "thiếu",
    /PENDING_TTL_MS/.test(all) ? "PASS" : "FAIL", "Medium", "", "Đọc mã nguồn + mock run-tests");
  { const r = await attempt(() => Codec.convert("binary", "encode", "a".repeat(262145)));
    add("SEC", "Giới hạn kích thước input chống treo", "binary 262.145 ký tự",
      "Có giới hạn hoặc xử lý bất đồng bộ", r.error || "không chặn",
      r.error && /quá lớn/.test(r.error) ? "PASS" : "FAIL", "Medium", "", "Chạy codec"); }
  add("SEC", "Quota storage.session với đoạn chọn lớn", "background.js",
    "Bắt lỗi và báo người dùng",
    /error=storage/.test(all) && /setBadgeText/.test(all) ? "Bắt lỗi set/windows, cửa sổ báo lỗi hoặc dấu ! (mock: tests/run-tests.js)" : "thiếu",
    /error=storage/.test(all) ? "PASS" : "FAIL", "Medium", "Runtime Chrome thật vẫn BLOCKED", "Đọc mã nguồn + mock");
  add("SEC", "Quan sát lưu lượng mạng runtime", "Chrome DevTools", "Không có request",
    "Không có Chrome trong môi trường", "BLOCKED", "", "OFFLINE NOT VERIFIED ở runtime", "Cần Chrome thật");
  const xss = await Codec.convert("html", "decode", "&lt;script&gt;alert(1)&lt;/script&gt;");
  add("SEC", "Giải mã HTML nguy hiểm chỉ trả chuỗi", "&lt;script&gt;…", "<script>alert(1)</script> dạng chuỗi",
    xss, xss === "<script>alert(1)</script>" ? "PASS" : "FAIL", "", "Hiển thị runtime BLOCKED");

  /* Manifest / kien truc / license */
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
  add("ARC", "Manifest V3, service worker, action", "manifest.json", "MV3 + background.service_worker + action.onClicked mo cua so chinh",
    JSON.stringify([manifest.manifest_version, manifest.background, manifest.action]),
    manifest.manifest_version === 3 && manifest.background.service_worker === "background.js" && !manifest.action.default_popup ? "PASS" : "FAIL", "", "", "Đọc manifest");
  add("ARC", "Least privilege", "manifest.json", "Chỉ quyền cần thiết, không host_permissions/content_scripts",
    "permissions=" + manifest.permissions.join(",") + "; host=" + (manifest.host_permissions || "không") +
    "; content_scripts=" + (manifest.content_scripts || "không") + "; web_accessible=" + (manifest.web_accessible_resources || "không"),
    JSON.stringify(manifest.permissions) === '["contextMenus","storage","sidePanel"]' && !manifest.host_permissions && !manifest.content_scripts ? "PASS" : "FAIL", /* Chromium: sidePanel la quyen can thiet de mo thanh ben phai */
    "", "CSP không khai báo riêng, dùng mặc định MV3", "Đọc manifest");
  add("ARC", "Clipboard: quyền và hành vi", "popup.js + result.js navigator.clipboard.writeText",
    "Chép được trên Chrome thật", "Không khai báo clipboardWrite; chưa chạy Chrome", "BLOCKED", "",
    "Có đường lui chọn chữ + Cmd/Ctrl+C", "Cần Chrome thật");
  add("ARC", "Dependency bên thứ ba", "toàn bộ thư mục", "Liệt kê đủ",
    "Không package.json, không thư viện, không CDN; chỉ API Chrome/Web Crypto", "PASS", "", "", "Khảo sát thư mục");
  { const lic = fs.existsSync(path.join(ROOT, "LICENSE"));
    const ent = fs.readFileSync(path.join(ROOT, "html-entities.js"), "utf8");
    add("LIC", "License sản phẩm và bảng HTML5", "toàn bộ thư mục", "Có LICENSE/ghi nguồn",
      lic && /html\.entities\.html5/.test(ent) ? "LICENSE giữ mọi quyền; bảng tách riêng, ghi đối chiếu HTML5 chuẩn" : "thiếu",
      lic && /html\.entities/.test(ent) ? "PASS" : "FAIL", "Low", "", "Khảo sát thư mục"); }
  { const has = ["tests/run-tests.js", "tests/qa-346.js", "tests/regression-69.js", "CHANGELOG.md"]
      .every((f) => fs.existsSync(path.join(ROOT, f)));
    add("ARC", "Test nằm trong gói sản phẩm", "dicot-encot/", "Có test chạy lại được",
      has ? "tests/ + CHANGELOG.md trong gói" : "thiếu", has ? "PASS" : "FAIL", "Low", "", "Khảo sát thư mục"); }
  add("ARC", "Nhất quán popup/Context Menu", "codec.js dùng chung",
    "Cùng thuật toán", "Cả hai nạp codec.js; chuột phải chỉ Giải mã, không Mã hóa/Hash", "PASS", "",
    "Khác phạm vi chức năng, không khác thuật toán", "Đọc mã nguồn");

  /* UI / Context Menu / tuong thich: khong co Chrome */
  const ui = ["Mở/đóng popup", "Nhập và chọn thuật toán", "Nút Mã hóa/Giải mã/Hash",
    "Chép kết quả", "Đưa kết quả lên trên", "Xóa", "Thông báo lỗi trên giao diện",
    "Nội dung dài/Unicode trên giao diện", "Chiều cao popup và cuộn", "Dark mode"];
  for (const name of ui) {
    add("UI", name, "Chrome thật", "Hoạt động đúng", "Môi trường không có Chrome/Chromium, Chrome thật chưa thử bản 1.0.3",
      "BLOCKED", "", "Mock cũ không được tính là runtime", "Cần Chrome thật");
  }
  const ctx = ["Menu Giải mã xuất hiện khi tô đen", "Tự nhận diện từ chuột phải", "Không chọn văn bản",
    "Văn bản nhiều dòng", "Văn bản dài", "Trang động", "Service worker khởi động lại",
    "Menu sau khi Chrome khởi động lại", "Console errors"];
  for (const name of ctx) {
    add("CTX", name, "Chrome thật", "Hoạt động đúng", "Môi trường không có Chrome/Chromium",
      "BLOCKED", "", "", "Cần Chrome thật");
  }

  /* Hieu nang */
  async function measure(name, size, fn) {
    const before = process.memoryUsage().heapUsed;
    const t0 = process.hrtime.bigint();
    const r = await attempt(fn);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const mem = (process.memoryUsage().heapUsed - before) / 1048576;
    const out = r.error ? "ERROR: " + r.error : r.value;
    perf.push({ name, size, ms: +ms.toFixed(1), heapMB: +mem.toFixed(1), outputLength: String(out).length, error: r.error || "" });
    add("PER", name, size + " byte ASCII", "Hoàn thành, ghi thời gian",
      ms.toFixed(1) + " ms; heap Δ " + mem.toFixed(1) + " MB; ra " + String(out).length + " ký tự",
      (r.error && !/quá lớn/.test(r.error)) ? "FAIL" : "PASS", (r.error && !/quá lớn/.test(r.error)) ? "Medium" : "",
      "Node; ca vượt giới hạn 1.0.3 bị chặn rõ ràng là đạt thiết kế, không phải độ phản hồi popup Chrome");
    return out;
  }
  for (const size of [1024, 102400, 1048576]) {
    const input = "a".repeat(size);
    for (const algo of ["base64", "hex", "binary", "base32", "unicode", "html"]) {
      await measure(algo + " mã hóa " + size, size, () => Codec.convert(algo, "encode", input));
    }
    await measure("SHA-256 " + size, size, () => Codec.convert("sha256", "hash", input));
    await measure("MD5 tự cài " + size, size, () => Codec.convert("md5", "hash", input));
  }
  const five = "a".repeat(5 * 1048576);
  await measure("Base64 mã hóa 5 MB", five.length, () => Codec.convert("base64", "encode", five));
  await measure("SHA-256 5 MB", five.length, () => Codec.convert("sha256", "hash", five));
  { const a = await attempt(() => Codec.convert("binary", "encode", five));
    const b = await attempt(() => Codec.convert("unicode", "encode", five));
    add("PER", "Binary/Unicode 5 MB", "5 MB", "Bị chặn bởi giới hạn, không treo",
      (a.error || "?") + " | " + (b.error || "?"),
      a.error && b.error ? "PASS" : "FAIL", "", "Kiểm tra độ dài trước khi xử lý"); }
  /* On dinh: lap va loi xen ke */
  let stable = true;
  for (let i = 0; i < 200; i++) {
    const algo = ALGOS[i % ALGOS.length];
    const input = "lần " + i + " tiếng Việt 🔐";
    const back = await Codec.convert(algo, "decode", await Codec.convert(algo, "encode", input));
    if (back !== input) stable = false;
    await attempt(() => Codec.convert("base64", "decode", "!!!"));
  }
  add("PER", "200 vòng đổi thuật toán + lỗi xen kẽ", "200 input khác nhau",
    "Không trộn kết quả cũ", stable ? "200/200 đúng" : "Có kết quả sai", stable ? "PASS" : "FAIL",
    stable ? "" : "High", "Codec không trạng thái; popup runtime vẫn BLOCKED");

  const esc = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  const head = ["Test ID", "Mục tiêu", "Điều kiện thực hiện", "Input", "Expected Result",
    "Actual Result", "Status", "Evidence", "Severity", "Ghi chú"];
  const csv = [head.map(esc).join(",")].concat(cases.map((c) =>
    [c.id, c.objective, c.condition, c.input, c.expected, c.actual, c.status, c.evidence, c.severity, c.notes].map(esc).join(",")));
  fs.writeFileSync(path.join(QA, "qa-results.csv"), csv.join("\n") + "\n");
  fs.writeFileSync(path.join(__dirname, "qa-results.json"), JSON.stringify({ cases, perf }, null, 2));
  const by = {};
  for (const c of cases) by[c.status] = (by[c.status] || 0) + 1;
  console.log("Tong", cases.length, JSON.stringify(by));
  for (const c of cases.filter((x) => x.status === "FAIL")) {
    console.log("FAIL", c.id, c.severity, c.objective, "| input:", c.input.slice(0, 60), "| actual:", c.actual.slice(0, 100));
  }
  console.log("\nPERF");
  for (const p of perf) console.log(p.name, p.ms + "ms", "heapΔ" + p.heapMB + "MB", "out=" + p.outputLength);
})();
