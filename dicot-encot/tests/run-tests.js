"use strict";
/* Test 1.0.3: Node + DOM/Chrome GIA LAP. Khong phai Chrome that.
   Chay: node tests/run-tests.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const cryptoNode = require("node:crypto");
const root = path.join(__dirname, "..");
const Codec = require(path.join(root, "codec.js"));
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
async function rejects(name, fn, re) { await assert.rejects(fn, re); passed++; console.log("PASS", name); }
const tick = () => new Promise((r) => setImmediate(r));

function makePopup({ search = "", session = {}, clipboardFail = false } = {}) {
  const html = fs.readFileSync(path.join(root, "popup.html"), "utf8");
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const el = {};
  for (const id of ids) el[id] = { id, value: id === "type" ? "auto" : id === "compare-type" ? "sha256" : "",
    textContent: "", hidden: id === "candidates", children: [], handlers: {},
    classList: { toggle(c, v) { this.error = v; } },
    addEventListener(e, f) { this.handlers[e] = f; },
    appendChild(c) { this.children.push(c); }, focus() {}, select() { this.selected = true; } };
  // textContent="" trong DOM that xoa con; mo phong
  Object.defineProperty(el["candidates-list"], "textContent",
    { get() { return ""; }, set(v) { if (v === "") this.children = []; } });
  const state = { clipboard: null, session };
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto, URLSearchParams,
    document: { getElementById: (id) => el[id],
      createElement: () => ({ handlers: {}, textContent: "", className: "", type: "",
        addEventListener(e, f) { this.handlers[e] = f; } }) },
    navigator: { clipboard: { async writeText(v) {
      if (clipboardFail) throw new Error("denied"); state.clipboard = v; } } },
    location: { search },
    chrome: { storage: { session: {
      async get(k) { if (session.__getFail) throw new Error("get fail");
        return k === null ? { ...session } : { [k]: session[k] }; },
      async remove(k) { (Array.isArray(k) ? k : [k]).forEach((x) => delete session[x]); },
      async set(d) { Object.assign(session, d); } } } } };
  ctx.self = ctx; vm.createContext(ctx);
  for (const f of ["html-entities.js", "codec.js", "popup.js"])
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  return { el, state };
}

function makeBackground({ session = {}, setFail = false, windowFail = false } = {}) {
  const st = { menus: [], windows: [], badge: null, title: "", session };
  let clicked, installed;
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto,
    chrome: {
      contextMenus: { removeAll(cb) { st.menus = []; cb(); },
        create(i) { st.menus.push(i); }, onClicked: { addListener(f) { clicked = f; } } },
      runtime: { onInstalled: { addListener(f) { installed = f; } },
        onStartup: { addListener() {} }, getURL: (p) => "chrome-extension://x/" + p },
      storage: { session: {
        async get(k) { return k === null ? { ...session } : { [k]: session[k] }; },
        async set(d) { if (setFail) throw new Error("QUOTA_BYTES"); Object.assign(session, d); },
        async remove(k) { (Array.isArray(k) ? k : [k]).forEach((x) => delete session[x]); } } },
      windows: { async create(o) { if (windowFail) throw new Error("no window"); st.windows.push(o); } },
      action: { setBadgeText(o) { st.badge = o.text; }, setTitle(o) { st.title = o.title; } } } };
  ctx.self = ctx;
  ctx.importScripts = (...f) => f.forEach((x) =>
    vm.runInContext(fs.readFileSync(path.join(root, x), "utf8"), ctx));
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, "background.js"), "utf8"), ctx);
  return { st, click: (...a) => clicked(...a), install: () => installed() };
}

(async () => {
  /* BUG-01 chuoi rong */
  for (const t of ["base64", "base64url", "url", "urlfull", "html", "unicode", "hex", "binary", "base32", "rot13"]) {
    ok("BUG-01 rong " + t, await Codec.convert(t, "encode", "") === "" &&
      await Codec.convert(t, "decode", "") === "");
  }
  for (const [t, a] of Object.entries({ md5: "md5", sha1: "sha1", sha256: "sha256", sha384: "sha384", sha512: "sha512" }))
    ok("BUG-01 hash rong " + t, await Codec.convert(t, "hash", "") ===
      cryptoNode.createHash(a).update("").digest("hex"));
  await rejects("BUG-01 JWT rong bao ro", () => Codec.convert("jwt", "decode", ""), /JWT rỗng/);
  await rejects("BUG-01 auto rong bao ro", () => Codec.convert("auto", "decode", ""), /Chuỗi rỗng/);

  /* BUG-02/03 tu nhan dien */
  for (const x of ["4141", "TWFu", "a b", "SGVsbG8=%20", "Uryyb Jbeyq"]) {
    const r = await Codec.detectCandidates(x);
    ok("BUG-02 mo ho khong tu doan: " + x, r.status === "ambiguous" && r.candidates.length >= 1 &&
      r.candidates.every((c) => c.reason && c.confidence && typeof c.score === "number"));
  }
  ok("BUG-03 ROT13 diem thap", (await Codec.detectCandidates("Uryyb Jbeyq")).candidates[0].score === 20);
  ok("BUG-02 a b khong ep Base64", !(await Codec.detectCandidates("a b")).candidates.some((c) => c.type === "base64"));
  for (const [x, t] of [["WGluIGNow6Bv", "base64"], ["48656c6c6f", "hex"], ["JBSWY3DP", "base32"],
      ["Xin%20ch%C3%A0o", "url"], ["https://x.vn/a%20b?x=1", "urlfull"], ["caf&eacute;", "html"]]) {
    const r = await Codec.detectCandidates(x);
    ok("BUG-02 ro thi tu chon " + t, r.status === "clear" && r.candidates[0].type === t && r.candidates[0].score >= 80);
  }
  ok("BUG-02 chu Viet thuong khong bien doi", (await Codec.detectCandidates("Tiếng Việt")).status === "none");

  /* BUG-04/12 JWT */
  const b64 = (s) => Buffer.from(s).toString("base64url");
  const jwt = b64('{"alg":"HS256"}') + "." + b64(JSON.stringify({ ten: "Giả", exp: 1, nbf: 9999999999, iat: 1 })) + ".chu_ky_gia";
  const out = await Codec.convert("jwt", "decode", jwt);
  ok("BUG-12 JWT canh bao + thoi gian", /nhạy cảm/.test(out) && /đã hết hạn/.test(out) &&
    /chưa tới lúc dùng/.test(out) && /không kiểm tra/.test(out) && /giờ máy/.test(out));
  await rejects("BUG-04 chu ky ### bi tu choi", () => Codec.convert("jwt", "decode", jwt + "###"), /Base64URL/);
  await rejects("BUG-04 header sai dinh dang", () => Codec.convert("jwt", "decode", "a+b." + b64("{}") + ".x"), /Base64URL/);
  ok("BUG-04 chu ky rong neu ro", /chữ ký rỗng/.test(await Codec.convert("jwt", "decode",
    b64('{"alg":"none"}') + "." + b64('{"a":1}') + ".")));

  /* BUG-06 gioi han, bien duoi/tren */
  for (const [t, d, lim] of [["binary", "encode", 262144], ["unicode", "encode", 524288],
      ["base64", "encode", 2097152], ["jwt", "decode", 100000], ["sha256", "hash", 6291456]]) {
    ok("BUG-06 bang gioi han " + t, (Codec.LIMITS[t][d] || Codec.LIMITS[t].hash) === lim);
    await rejects("BUG-06 tren nguong " + t, () => Codec.convert(t, d, "a".repeat(lim + 1)), /quá lớn/);
  }
  ok("BUG-06 dung nguong binary chay", (await Codec.convert("binary", "encode", "a".repeat(262144))).length > 0);
  ok("BUG-06 dung nguong unicode chay", (await Codec.convert("unicode", "encode", "a".repeat(524288))).length > 0);

  /* BUG-08/09/10/11/13 */
  const c1 = await Codec.compareHash("sha256", "Xin chào", "Xin chào");
  const c2 = await Codec.compareHash("sha256", "Xin chào", "Xin chào!");
  ok("BUG-08 so sanh giong/khac", c1.same && !c2.same && /không phải chứng minh tuyệt đối/.test(c1.warning));
  ok("BUG-08 MD5 canh bao va cham", /va chạm/.test((await Codec.compareHash("md5", "a", "a")).warning));
  ok("BUG-09 Base64URL", await Codec.convert("base64url", "encode", "hello-world?") === "aGVsbG8td29ybGQ_" &&
    await Codec.convert("base64url", "decode", "aGVsbG8td29ybGQ_") === "hello-world?");
  await rejects("BUG-09 Base64URL tu choi +/", () => Codec.convert("base64url", "decode", "aGVs+G8="), /Base64URL/);
  ok("BUG-10 URL toan link giu ://?=", await Codec.convert("urlfull", "encode", "https://x.vn/a b?x=1&y=é") ===
    "https://x.vn/a%20b?x=1&y=%C3%A9");
  ok("BUG-10 URL thanh phan ma hoa het", (await Codec.convert("url", "encode", "a b?x=1")) === "a%20b%3Fx%3D1");
  ok("BUG-10 giai toan link", await Codec.convert("urlfull", "decode", "https://x.vn/a%20b?x=1") === "https://x.vn/a b?x=1");
  await rejects("BUG-11 lone surrogate escape", () => Codec.convert("unicode", "decode", "\\uD83D"), /surrogate/);
  await rejects("BUG-11 lone surrogate HTML", () => Codec.convert("html", "decode", "&#55296;"), /HTML/);
  await rejects("BUG-11 lone surrogate dau vao", () => Codec.convert("base64", "encode", "\uD83D"), /surrogate/);
  ok("BUG-11 cap surrogate dung van chay", await Codec.convert("unicode", "decode", "\\uD83D\\uDE00") === "😀");
  const doc = fs.readFileSync(path.join(root, "HUONG-DAN.txt"), "utf8");
  ok("BUG-13 canh bao trong huong dan", /MD5 và SHA-1 yếu/.test(doc) && /không phải cách lưu mật khẩu/.test(doc));
  ok("BUG-14 LICENSE giu moi quyen", /Giữ mọi quyền/.test(fs.readFileSync(path.join(root, "LICENSE"), "utf8")) &&
    /không phải mã nguồn mở/.test(fs.readFileSync(path.join(root, "LICENSE"), "utf8")));
  const ents = require(path.join(root, "html-entities.js"));
  ok("BUG-14 bang HTML5 2125 ten tach rieng", Object.keys(ents).length === 2125 && ents.Dstrok === "Đ");
  ok("BUG-15 changelog + test trong goi", fs.existsSync(path.join(root, "CHANGELOG.md")) &&
    fs.existsSync(path.join(__dirname, "qa-346.js")) && fs.existsSync(path.join(__dirname, "regression-69.js")));

  /* Mock popup: bam moi nut */
  let p = makePopup(); await tick();
  p.el.type.value = "base64"; p.el.input.value = "";
  await p.el.encode.handlers.click();
  ok("mock UI chuoi rong noi ro", /Chuỗi rỗng/.test(p.el.status.textContent) && p.el.output.value === "");
  await p.el.copy.handlers.click();
  ok("mock UI chep chuoi rong", p.state.clipboard === "");
  p.el.type.value = "auto"; p.el.input.value = "TWFu";
  await p.el.decode.handlers.click();
  ok("mock UI mo ho hien lua chon, khong ra ket qua", p.el.output.value === "" &&
    p.el.candidates.hidden === false && p.el["candidates-list"].children.length === 2);
  await p.el["candidates-list"].children[0].handlers.click();
  ok("mock UI chon kha nang Base64", p.el.output.value === "Man" && p.el.type.value === "base64");
  p.el.type.value = "md5"; p.el.input.value = "abc";
  await p.el.hash.handlers.click();
  ok("mock UI hash MD5 kem canh bao yeu", p.el.output.value === "900150983cd24fb0d6963f7d28e17f72" &&
    /yếu/.test(p.el.status.textContent));
  p.el.input.value = "giống"; p.el.input2.value = "giống";
  await p.el.compare.handlers.click();
  ok("mock UI so sanh mac dinh SHA-256 GIONG", /GIỐNG NHAU \(SHA-256\)/.test(p.el.output.value));
  p.el.input2.value = "khác"; await p.el.compare.handlers.click();
  ok("mock UI so sanh KHAC", /KHÁC NHAU/.test(p.el.output.value));
  p.el.type.value = "binary"; p.el.input.value = "a".repeat(262145);
  await p.el.encode.handlers.click();
  ok("mock UI qua lon bao gioi han", /quá lớn/.test(p.el.status.textContent) && /262/.test(p.el.status.textContent));
  p.el.type.value = "base64url"; p.el.input.value = "hello-world?";
  await p.el.encode.handlers.click(); await p.el.reuse.handlers.click();
  ok("mock UI dua len tren", p.el.input.value === "aGVsbG8td29ybGQ_");
  await p.el.decode.handlers.click(); await p.el.copy.handlers.click();
  ok("mock UI giai + chep", p.state.clipboard === "hello-world?");
  await p.el.clear.handlers.click();
  ok("mock UI xoa ca hai o", p.el.input.value === "" && p.el.input2.value === "" && p.el.output.value === "");
  p = makePopup({ clipboardFail: true }); await tick();
  p.el.type.value = "hex"; p.el.input.value = "Hi"; await p.el.encode.handlers.click();
  await p.el.copy.handlers.click();
  ok("mock UI clipboard hong co duong lui", /Cmd\+C/.test(p.el.status.textContent) && p.el.output.selected);
  p = makePopup({ search: "?error=storage" }); await tick();
  ok("mock UI loi luu tam nhin thay", /Không lưu tạm được/.test(p.el.status.textContent));

  /* BUG-05/07 mock background + popup TTL */
  const expired = { "pending:cu": { type: "hex", input: "41", output: "A", expiresAt: Date.now() - 1 },
    "pending:mo-coi": { type: "hex" }, khac: 1 };
  let bg = makeBackground({ session: expired }); await tick(); await tick();
  ok("BUG-05 SW khoi dong don het han/mo coi", !expired["pending:cu"] && !expired["pending:mo-coi"] && expired.khac === 1);
  bg.install(); await tick();
  ok("mock menu 1 muc goc + 12 loai", bg.st.menus.filter((m) => !m.parentId).length === 1 &&
    bg.st.menus.filter((m) => m.parentId).length === 12);
  const text = "Xin chào Việt Nam! 123";
  for (const t of ["base64", "base64url", "url", "html", "unicode", "hex", "binary", "base32", "rot13"]) {
    const enc = await Codec.convert(t, "encode", text);
    await bg.click({ menuItemId: "decode:" + t, selectionText: enc });
    const pend = Object.values(bg.st.session).find((v) => v && v.type === t && v.input === enc);
    ok("mock chuot phai " + t + " + TTL", pend && pend.output === text &&
      pend.expiresAt - pend.createdAt === 120000);
  }
  await bg.click({ menuItemId: "decode:urlfull", selectionText: "https://x.vn/a%20b?x=1" });
  ok("mock chuot phai urlfull", Object.values(bg.st.session).some((v) => v.output === "https://x.vn/a b?x=1"));
  await bg.click({ menuItemId: "decode:jwt", selectionText: jwt });
  ok("mock chuot phai JWT", Object.values(bg.st.session).some((v) => v.type === "jwt" && /nhạy cảm/.test(v.output || "")));
  await bg.click({ menuItemId: "decode:auto", selectionText: "4141" });
  const amb = Object.values(bg.st.session).find((v) => v.candidates);
  ok("mock chuot phai mo ho kem kha nang", amb && amb.output === "" && amb.candidates[0].type === "hex");
  await bg.click({ menuItemId: "decode:binary", selectionText: "0".repeat(2359297) });
  ok("mock chuot phai qua lon bao loi", Object.values(bg.st.session).some((v) => v.isError && /quá lớn/.test(v.message)));

  const sess2 = {}; bg = makeBackground({ session: sess2, setFail: true });
  await bg.click({ menuItemId: "decode:hex", selectionText: "4869" });
  ok("BUG-07 quota mo cua so bao loi", bg.st.windows.length === 1 && /error=storage/.test(bg.st.windows[0].url));
  const sess3 = {}; bg = makeBackground({ session: sess3, windowFail: true });
  await bg.click({ menuItemId: "decode:hex", selectionText: "4869" });
  ok("BUG-07 mo cua so hong: dau ! + xoa tam", bg.st.badge === "!" && Object.keys(sess3).length === 0);
  bg = makeBackground({ session: {}, setFail: true, windowFail: true });
  await bg.click({ menuItemId: "decode:hex", selectionText: "4869" });
  ok("BUG-07 hong ca hai van co dau !", bg.st.badge === "!");

  p = makePopup({ search: "?id=x", session: { "pending:x": { type: "hex", input: "41", output: "A",
    message: "Đã giải mã.", isError: false, expiresAt: Date.now() - 1 } } }); await tick();
  ok("BUG-05 popup tu choi het han", p.el.output.value === "" && /hết hạn/.test(p.el.status.textContent));
  p = makePopup({ search: "?id=x", session: { "pending:x": { type: "auto", input: "4141", output: "",
    message: "Mã này mơ hồ.", isError: false, expiresAt: Date.now() + 60000,
    candidates: [{ type: "hex", output: "AA", score: 45, confidence: "thấp", reason: "ngắn" }] } } }); await tick();
  ok("mock popup kha nang tu chuot phai", p.el.candidates.hidden === false &&
    p.el["candidates-list"].children.length === 1);
  p = makePopup({ search: "?id=x", session: { __getFail: true } }); await tick();
  ok("BUG-07 popup doc hong bao ro", /Không đọc được/.test(p.el.status.textContent));

  /* Quet tinh */
  const files = ["codec.js", "html-entities.js", "popup.js", "background.js", "popup.html", "manifest.json", "popup.css"];
  const all = files.map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
  ok("khong mang/innerHTML/eval/log", !/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|innerHTML|\beval\s*\(|console\.(log|info|debug|warn|error)|https?:\/\//.test(all));
  const man = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  ok("manifest 1.0.3 quyen toi thieu nhu cu", man.version === "1.0.3" &&
    JSON.stringify(man.permissions) === '["contextMenus","storage"]' && !man.host_permissions && !man.content_scripts);
  ok("khong transition all / div onClick", !/transition:\s*all/.test(all) && !/onclick/i.test(fs.readFileSync(path.join(root, "popup.html"), "utf8")));
  const html = fs.readFileSync(path.join(root, "popup.html"), "utf8");
  ok("label day du", ["type", "input", "output", "compare-type", "input2"].every((id) => html.includes('for="' + id + '"')));
  ok("thu tu nap entities truoc codec", html.indexOf("html-entities.js") < html.indexOf("codec.js") &&
    fs.readFileSync(path.join(root, "background.js"), "utf8").includes('importScripts("html-entities.js", "codec.js")'));

  console.log("\nTONG run-tests (mock/Node, KHONG phai Chrome that): " + passed + " PASS, 0 FAIL");
})().catch((e) => { console.error(e); process.exit(1); });
