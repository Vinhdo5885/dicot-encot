"use strict";
/* Test 1.0.20 duong Chromium: chi co chrome.* (Promise), KHONG browser, co importScripts.
   Nap background service worker + importScripts. Day la MOCK, khong phai Chromium that.
   Chay: node tests/chromium-mock.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const Codec = require(path.join(root, "codec.js"));
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const tick = () => new Promise((r) => setImmediate(r));

function makeEl(id) {
  const el = { id, value: id === "type" ? "auto" : id === "compare-type" ? "sha256" : "",
    hidden: id === "candidates", disabled: false, children: [], handlers: {}, attrs: {},
    className: "", type: "",
    classList: { _set: new Set(), add(c) { this._set.add(c); }, remove(c) { this._set.delete(c); }, toggle(c, v) { this.error = v; if (v) this._set.add(c); else this._set.delete(c); }, contains(c) { return this._set.has(c); } },
    addEventListener(e, f) { this.handlers[e] = f; },
    appendChild(c) { this.children.push(c); return c; },
    focus() {}, select() { this.selected = true; },
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    click() { this.clicked = true; if (this.handlers.click) return this.handlers.click(); },
    remove() { this.removed = true; } };
  let own = "";
  Object.defineProperty(el, "textContent", {
    get() { const parts = this.children.filter((c) => c.className !== "lineno")
        .map((c) => c.textContent || "");
        return own + (this.children.some((c) => c.className === "line")
          ? parts.join("\n") : parts.join("")); },
    set(v) { own = String(v); if (v === "") this.children = []; } });
  return el;
}
function popupDocument(el, state) {
  return { getElementById: (id) => el[id], body: makeEl("body"),
    createElement: () => makeEl(""),
    createTextNode: (t) => ({ textContent: t }),
    createRange: () => ({ selectNodeContents() { state.selected = true; } }),
    execCommand: () => false,
    addEventListener: (e, f) => { state.keydown = f; } };
}


function sessionApi(session, setFail) {
  return {
    async get(k) { return k === null ? { ...session } : { [k]: session[k] }; },
    async set(d) { if (setFail) throw new Error("quota"); Object.assign(session, d); },
    async remove(k) { (Array.isArray(k) ? k : [k]).forEach((x) => delete session[x]); } };
}

function makeBackground({ session = {}, setFail = false, windowFail = false, currentWindow = null } = {}) {
  const st = { menus: [], windows: [], badge: null, title: "", session };
  let clicked, installed, startup;
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto,
    chrome: {
      contextMenus: { async removeAll() { st.menus = []; },
        create(i) { st.menus.push(i); return i.id; },
        onClicked: { addListener(f) { clicked = f; } } },
      runtime: { onInstalled: { addListener(f) { installed = f; } },
        onStartup: { addListener(f) { startup = f; } },
        getURL: (p) => "chrome-extension://x/" + p },
      storage: { session: sessionApi(session, setFail) },
      windows: { async create(o) { if (windowFail) throw new Error("no window"); st.windows.push(o); return {}; },
        ...(currentWindow ? { async getCurrent() { return currentWindow; } } : {}) },
      action: { async setBadgeText(o) { st.badge = o.text; },
        async setTitle(o) { st.title = o.title; } } } };
  ctx.self = ctx; vm.createContext(ctx);
  ctx.importScripts = (...files) => {
    for (const f of files)
      vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  };
  vm.runInContext(fs.readFileSync(path.join(root, "background.js"), "utf8"), ctx);
  return { st, click: (...a) => clicked(...a), install: () => installed(), startup: () => startup() };
}

function makePopup({ search = "", session = {}, clipboard = "ok", execCopy = false } = {}) {
  const html = fs.readFileSync(path.join(root, "popup.html"), "utf8");
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const el = {};
  for (const id of ids) el[id] = makeEl(id);
  const state = { clipboard: null, session };
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto, URLSearchParams,
    URL, Blob, setTimeout, clearTimeout,
    window: { getSelection: () => ({ removeAllRanges() {}, addRange() {} }) },
    document: popupDocument(el, state),
    navigator: clipboard === "missing" ? {} : { clipboard: { async writeText(v) {
      if (clipboard === "fail") throw new Error("denied"); state.clipboard = v; } } },
    location: { search },
    chrome: { runtime: { getURL: (p) => "chrome-extension://x/" + p },
      sidePanel: { async open() {}, async setPanelBehavior() {} },
      storage: { session: sessionApi(session, false), local: sessionApi({}, false), onChanged: { addListener() {} } } } };
  ctx.self = ctx; vm.createContext(ctx);
  for (const f of [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]))
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  return { el, state };
}

function makeResult({ search = "", session = {}, clipboard = "ok", execCopy = false, getFail = false } = {}) {
  const html = fs.readFileSync(path.join(root, "result.html"), "utf8");
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const el = {};
  const autoOption = { textContent: "Tự nhận diện" };
  for (const id of ids) {
    el[id] = makeEl(id);
    el[id].querySelector = (sel) => sel.includes("auto") ? autoOption : null;
  }
  const label = { hidden: false };
  const typeLabel = { hidden: false };
  const state = { clipboard: null, session, closed: false, windows: [] };
  const sess = sessionApi(session, false);
  if (getFail) sess.get = async () => { throw new Error("get fail"); };
  const doc = popupDocument(el, state);
  doc.querySelector = (sel) => sel === 'label[for="type"]' ? typeLabel : null;
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto, URLSearchParams, setTimeout, clearTimeout,
    document: doc,
    navigator: clipboard === "missing" ? {} : { clipboard: { async writeText(v) {
      if (clipboard === "fail") throw new Error("denied"); state.clipboard = v; } } },
    location: { search },
    window: { close() { state.closed = true; },
      getSelection: () => ({ removeAllRanges() {}, addRange() {} }) },
    chrome: { runtime: { getURL: (x) => "chrome-extension://x/" + x },
      windows: { async create(o) { state.windows.push(o); return {}; } },
      sidePanel: { async open() {}, async setPanelBehavior() {} },
      storage: { session: sess, local: sessionApi({}, false), onChanged: { addListener() {} } } } };
  ctx.self = ctx; vm.createContext(ctx);
  for (const f of [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]))
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  return { el, state, label, typeLabel, html, autoOption };
}

(async () => {
  const man = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  ok("manifest 1.0.20 MV3", man.version === "1.0.20" && man.manifest_version === 3);
  ok("background service_worker Chromium, khong scripts/gecko/sidebar_action",
    man.background.service_worker === "background.js" && !man.background.scripts &&
    !man.browser_specific_settings && !man.sidebar_action &&
    man.side_panel.default_path === "popup.html");
  ok("quyen contextMenus+storage+sidePanel",
    JSON.stringify(man.permissions) === '["contextMenus","storage","sidePanel"]' &&
    !man.host_permissions && !man.content_scripts);

  /* Background: khong chrome, khong importScripts */
  const expired = { "pending:cu": { expiresAt: Date.now() - 1 }, khac: 1 };
  let bg = makeBackground({ session: expired }); await tick(); await tick();
  ok("CR nen khoi dong don TTL het han", !expired["pending:cu"] && expired.khac === 1);
  await bg.install();
  ok("CR menu chi 1 muc Giai ma, khong submenu", bg.st.menus.length === 1 &&
    bg.st.menus[0].id === "decode" && bg.st.menus[0].title === "Dicot & Encot — Giải mã nhanh" &&
    bg.st.menus[0].contexts[0] === "selection" && !bg.st.menus[0].parentId);
  await bg.startup();
  ok("CR onStartup tao lai menu khong trung", bg.st.menus.length === 1);
  const text = "Xin chào Việt Nam! 123";
  const xmlGia = '<root><item id="1">Du lieu gia</item><item id="2">Xin chao</item></root>';
  await bg.click({ menuItemId: "decode",
    selectionText: await Codec.convert("base64", "encode", xmlGia) });
  let pend = Object.values(bg.st.session).find((v) => v && v.output === xmlGia);
  ok("CR chuot phai Giai ma tu nhan dien Base64 XML gia + TTL, ma goc giu noi bo",
    pend && pend.type === "base64" && typeof pend.input === "string" &&
    pend.expiresAt - pend.createdAt === 120000 && /Base64/.test(pend.message));
  ok("CR mo popup ket qua nho hep mac dinh 560x720",
    /^chrome-extension:\/\/x\/result\.html\?id=/.test(bg.st.windows[0].url) &&
    bg.st.windows[0].type === "popup" && bg.st.windows[0].width === 560 &&
    bg.st.windows[0].height === 720);
  for (const [cur, wantW, wantH, label] of [
    [{ width: 1920, height: 1080 }, 560, 720, "man hinh lon giu 560x720"],
    [{ width: 400, height: 700 }, 368, 644, "cua so nho co theo 92%"],
    [{ width: 360, height: 600 }, 331, 552, "cua so 360 co theo 92%"]]) {
    const small = makeBackground({ session: {}, currentWindow: cur });
    await small.click({ menuItemId: "decode", selectionText: "48656c6c6f" });
    ok("CR kich thuoc popup " + label,
      small.st.windows[0].width === wantW && small.st.windows[0].height === wantH &&
      small.st.windows[0].width <= Math.floor(cur.width * 0.92) &&
      small.st.windows[0].height <= Math.floor(cur.height * 0.92));
  }
  await bg.click({ menuItemId: "decode", selectionText: "4141" });
  ok("CR chuot phai mo ho khong tu doan",
    Object.values(bg.st.session).some((v) => v && v.candidates && v.output === ""));
  await bg.click({ menuItemId: "decode", selectionText: "0".repeat(2359297) });
  ok("CR chuot phai qua lon bao loi",
    Object.values(bg.st.session).some((v) => v && v.isError && /quá lớn/.test(v.message)));
  await bg.click({ menuItemId: "decode", selectionText: "Tiếng Việt" });
  ok("CR chuot phai van ban thuong giu nguyen van",
    Object.values(bg.st.session).some((v) => v && v.type === "text" && v.output === "Tiếng Việt"));

  bg = makeBackground({ session: {}, setFail: true });
  await bg.click({ menuItemId: "decode", selectionText: "48656c6c6f" });
  ok("CR quota mo trang ket qua bao loi", bg.st.windows.length === 1 && /result\.html\?error=storage/.test(bg.st.windows[0].url));
  const sess3 = {}; bg = makeBackground({ session: sess3, windowFail: true });
  await bg.click({ menuItemId: "decode", selectionText: "48656c6c6f" }); await tick();
  ok("CR mo cua so hong: badge ! + title + xoa tam",
    bg.st.badge === "!" && /không mở được/.test(bg.st.title) && Object.keys(sess3).length === 0);

  /* Popup: chi chrome.* */
  let p = makePopup({ search: "?id=x", session: { "pending:x": { type: "hex",
    output: "Hi", message: "Hex", isError: false, expiresAt: Date.now() + 60000 } } });
  await tick();
  ok("CR popup bieu tuong day du, khong nap ket qua chuot phai",
    p.el.input.value === "" && p.el.output.textContent === "" && p.el["mode-decode"] && p.el.compare);
  p.el.type.value = "base64";
  p.el.input.value = await Codec.convert("base64", "encode", '{"a":[1,2]}');
  await p.el["mode-decode"].handlers.click();
  ok("CR popup Decode JSON tu pretty print",
    p.el.output.textContent === '{\n  "a": [\n    1,\n    2\n  ]\n}');
  p.el.type.value = "base64"; p.el.input.value = text;
  await p.el["mode-encode"].handlers.click();
  ok("CR nut Ma hoa", p.el.output.textContent === await Codec.convert("base64", "encode", text));
  await p.el["mode-decode"].handlers.click();
  ok("CR editor hai chieu + Giai ma", p.el.output.textContent === text);
  await p.el.copy.handlers.click();
  ok("CR clipboard writeText", p.state.clipboard === text);
  p.el.type.value = "sha256"; p.el.input.value = text;
  await p.el.type.handlers.change(); await p.el["mode-decode"].handlers.click();
  ok("CR Hash qua dropdown SHA-256, bieu tuong khoa mo tao hash", p.el["mode-decode"].title === "Tạo hash" && /^[0-9a-f]{64}$/.test(p.el.output.textContent));
  p.el.input.value = "abc"; p.el.input2.value = "abd";
  await p.el.compare.handlers.click();
  ok("CR so sanh hai noi dung", /KHÁC NHAU/.test(p.el.output.textContent));
  await p.el.clear.handlers.click();
  ok("CR nut Xoa", p.el.input.value === "" && p.el.output.textContent === "" && p.el.input2.value === "");
  p.el.type.value = "auto"; p.el.input.value = "4141";
  await p.el["mode-decode"].handlers.click();
  ok("CR mo ho hien kha nang", p.el.candidates.hidden === false &&
    p.el["candidates-list"].children.length >= 1);
  await p.el["candidates-list"].children[0].handlers.click();
  ok("CR bam kha nang ra ket qua", p.el.output.textContent !== "" && p.el.candidates.hidden === true);

  p = makePopup({ clipboard: "fail", execCopy: true }); await tick();
  p.el.type.value = "hex"; p.el.input.value = "Hi"; await p.el["mode-encode"].handlers.click();
  await p.el.copy.handlers.click();
  ok("CR clipboard bi chan -> chon san + Cmd/Ctrl+C", p.el.input.selected && /Ctrl\+C/.test(p.el.status.textContent));
  p = makePopup({ clipboard: "missing", execCopy: false }); await tick();
  p.el.type.value = "hex"; p.el.input.value = "Hi"; await p.el["mode-encode"].handlers.click();
  await p.el.copy.handlers.click();
  ok("CR khong clipboard -> chon san + Cmd/Ctrl+C",
    p.el.input.selected && /Ctrl\+C/.test(p.el.status.textContent));
  /* Trang ket qua rieng: chi ket qua da decode */
  const xmlB64 = await Codec.convert("base64", "encode", xmlGia);
  const xmlPretty = '<root>\n  <item id="1">Du lieu gia</item>\n' +
    '  <item id="2">Xin chao</item>\n</root>';
  let r = makeResult({ search: "?id=x", session: { "pending:x": { type: "base64",
    input: xmlB64, output: xmlGia, message: "Base64 · tin cậy cao (85/100)", isError: false,
    expiresAt: Date.now() + 60000 } } }); await tick();
  ok("CR trang ket qua hien XML da decode tu pretty print + loai ma, xoa pending",
    r.el.result.textContent === xmlPretty &&
    Object.keys(r.state.session).length === 0 && r.el.copy.hidden === false &&
    r.el.type.value === "auto" && r.autoOption.textContent === "Tự nhận diện (Base64)");
  const resultTypes = [...r.html.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
  ok("CR Quick Decode bong bong: dropdown + icon Decode/Encode + Copy/Tai ve/Dong",
    !/<input/.test(r.html) && (r.html.match(/<select/g) || []).length === 1 &&
    !r.html.includes("Nội dung đã chọn") && r.html.includes("Quick Decode") &&
    r.html.includes('aria-label="Giải mã"') && r.html.includes('aria-label="Mã hóa"') &&
    r.html.includes('id="download"') && !/Mở ứng dụng/.test(r.html) && r.html.includes('id="close-x"') &&
    JSON.stringify(resultTypes) === JSON.stringify(["auto", "base64", "base64url", "url",
      "urlfull", "html", "unicode", "hex", "binary", "base32", "rot13", "jwt"]) &&
    !/Hash|Đưa kết quả|So sánh|>Xóa</.test(r.html) && !r.html.includes(xmlB64));
  await r.el.encode.handlers.click(); await tick();
  ok("CR nut Encode ma hoa dung ban pretty dang hien",
    r.el.result.textContent === await Codec.convert("base64", "encode", xmlPretty) &&
    r.el.copy.disabled === false && r.el.encode.disabled === false);
  await r.el.decode.handlers.click(); await tick();
  ok("CR nut Decode giai ma lai ma goc da to den, ra ban pretty",
    r.el.result.textContent === xmlPretty);
  r.el.type.value = "rot13"; await r.el.type.handlers.change(); await tick();
  ok("CR dropdown doi sang ROT13 giai ma lai ngay",
    r.el.result.textContent === await Codec.convert("rot13", "decode", xmlB64) &&
    r.el.result.textContent !== xmlGia &&
    r.el.copy.disabled === false);
  r.el.type.value = "hex"; await r.el.type.handlers.change(); await tick();
  ok("CR dropdown doi sang Hex khong hop le hien loi, khong chep duoc",
    /Hex không hợp lệ/.test(r.el.result.textContent) && r.el.copy.disabled === true &&
    r.el.encode.disabled === true && r.el.decode.disabled === false);
  r.el.type.value = "jwt"; await r.el.type.handlers.change(); await tick();
  ok("CR dropdown chon sai JWT hien loi, khong chep ket qua cu",
    /JWT/.test(r.el.result.textContent) && r.el.copy.disabled === true &&
    r.el.encode.disabled === true);
  r.el.type.value = "auto"; await r.el.type.handlers.change(); await tick();
  ok("CR dropdown quay ve Tu nhan dien ra ket qua tu dong",
    r.el.result.textContent === xmlPretty && r.el.copy.disabled === false);
  await r.el.copy.handlers.click();
  ok("CR trang ket qua chep dung ban pretty", r.state.clipboard === xmlPretty);
  await r.el["close-x"].handlers.click();
  ok("CR trang ket qua nut Dong", r.state.closed === true);
  for (const t of ["base64", "base64url", "url", "urlfull", "html", "unicode",
      "hex", "binary", "base32", "rot13"]) {
    const plain = t === "urlfull" ? "https://x.vn/a b?x=1" : "Xin chao 123";
    const coded = await Codec.convert(t, "encode", plain);
    r = makeResult({ search: "?id=x", session: { "pending:x": { type: t,
      input: coded, output: plain, message: t, isError: false,
      expiresAt: Date.now() + 60000 } } }); await tick();
    r.el.type.value = t; await r.el.type.handlers.change(); await tick();
    await r.el.encode.handlers.click(); await tick();
    const encodedOk = r.el.result.textContent === coded;
    await r.el.decode.handlers.click(); await tick();
    ok("CR Encode/Decode vong tron loai " + t,
      encodedOk && r.el.result.textContent === plain && r.el.encode.disabled === false);
  }
  r = makeResult({ search: "?id=x", session: { "pending:x": { type: "binary",
    input: "01000001", output: "a".repeat(262145), message: "Nhị phân",
    isError: false, expiresAt: Date.now() + 60000 } } }); await tick();
  r.el.type.value = "binary";
  await r.el.encode.handlers.click(); await tick();
  ok("CR Encode qua lon hien loi, khoa Chep/Encode, Decode lai duoc",
    /quá lớn/.test(r.el.result.textContent) && r.el.copy.disabled === true &&
    r.el.encode.disabled === true && r.el.decode.disabled === false);
  await r.el.decode.handlers.click(); await tick();
  ok("CR sau loi Encode bam Decode ra lai ket qua goc", r.el.result.textContent === "A");
  const jsonGia = '{"ten":"Gia","diem":[1,2]}';
  const jsonPretty = '{\n  "ten": "Gia",\n  "diem": [\n    1,\n    2\n  ]\n}';
  r = makeResult({ search: "?id=x", session: { "pending:x": { type: "base64",
    input: await Codec.convert("base64", "encode", jsonGia), output: jsonGia,
    message: "Base64", isError: false, expiresAt: Date.now() + 60000 } } }); await tick();
  ok("CR trang ket qua JSON tu pretty print", r.el.result.textContent === jsonPretty);
  await r.el.copy.handlers.click();
  ok("CR chep dung ban JSON pretty", r.state.clipboard === jsonPretty);
  await r.el.encode.handlers.click(); await tick();
  ok("CR Encode JSON pretty theo Base64",
    r.el.result.textContent === await Codec.convert("base64", "encode", jsonPretty));
  await r.el.decode.handlers.click(); await tick();
  ok("CR Decode sau Encode quay ve JSON pretty", r.el.result.textContent === jsonPretty);
  const b64u = (x) => Buffer.from(x).toString("base64url");
  const jwtGia = b64u('{"alg":"HS256"}') + "." + b64u('{"ten":"Gia"}') + ".chu_ky_gia";
  const jwtOut = await Codec.convert("jwt", "decode", jwtGia);
  r = makeResult({ search: "?id=x", session: { "pending:x": { type: "jwt",
    input: jwtGia, output: jwtOut, message: "JWT", isError: false,
    expiresAt: Date.now() + 60000 } } }); await tick();
  ok("CR JWT giu dinh dang codec, nut Encode khoa kem ly do",
    r.el.result.textContent === jwtOut && r.el.encode.disabled === true &&
    /JWT chỉ giải mã/.test(r.el.encode.title) && r.el.copy.disabled === false);
  await r.el.decode.handlers.click(); await tick();
  ok("CR JWT bam Decode van ra ket qua, Encode van khoa",
    r.el.result.textContent === jwtOut && r.el.encode.disabled === true);
  r = makeResult({ search: "?id=x", clipboard: "fail", execCopy: true,
    session: { "pending:x": { type: "hex", output: "Hello", message: "Hex",
      isError: false, expiresAt: Date.now() + 60000 } } }); await tick();
  await r.el.copy.handlers.click();
  ok("CR trang ket qua clipboard chan -> chon san + Cmd/Ctrl+C", r.state.selected && /Ctrl\+C/.test(r.el.status.textContent));
  r = makeResult({ search: "?id=x", clipboard: "missing", execCopy: false,
    session: { "pending:x": { type: "hex", output: "Hello", message: "Hex",
      isError: false, expiresAt: Date.now() + 60000 } } }); await tick();
  await r.el.copy.handlers.click();
  ok("CR trang ket qua khong clipboard -> chon san + Cmd/Ctrl+C",
    r.state.selected && /Ctrl\+C/.test(r.el.status.textContent));
  r = makeResult({ search: "?id=x", session: { "pending:x": { type: "auto", input: "4141",
    output: "", message: "Mã này mơ hồ — chọn loại mã ở dropdown, addon không tự đoán.",
    isError: false, expiresAt: Date.now() + 60000,
    candidates: [{ type: "hex", output: "AA", score: 45, confidence: "thấp", reason: "ngắn" },
      { type: "base64", output: "éY", score: 40, confidence: "thấp", reason: "ngắn" }] } } });
  await tick();
  ok("CR trang ket qua mo ho dung dropdown, chua chep duoc",
    /mơ hồ/.test(r.el.status.textContent) && r.el["candidates-list"].children.length === 2 &&
    r.el.result.textContent === "" && r.el.copy.disabled === true &&
    r.el.encode.disabled === true && r.el.decode.disabled === false &&
    r.el.type.value === "auto");
  await r.el.decode.handlers.click(); await tick();
  ok("CR mo ho bam Decode Tu nhan dien van khong tu doan",
    r.el.result.textContent === "" && r.el.encode.disabled === true);
  r.el.type.value = "hex"; await r.el.type.handlers.change(); await tick();
  ok("CR trang ket qua mo ho chon Hex o dropdown ra ket qua",
    r.el.result.textContent === "AA" && r.el.copy.disabled === false);
  await r.el.encode.handlers.click(); await tick();
  ok("CR mo ho chon Hex roi Encode ket qua dang hien",
    r.el.result.textContent === await Codec.convert("hex", "encode", "AA"));
  await r.el.decode.handlers.click(); await tick();
  ok("CR mo ho Decode lai ma goc theo Hex", r.el.result.textContent === "AA");
  r.el.type.value = "auto"; await r.el.type.handlers.change(); await tick();
  ok("CR trang ket qua mo ho quay ve Tu nhan dien lai trong",
    r.el.result.textContent === "" && r.el.copy.disabled === true);
  r = makeResult({ search: "?id=x", session: { "pending:x": { type: "auto",
    input: "Uryyb Jbeyq", output: "",
    message: "Chưa tự nhận diện được mã này. Chọn loại mã ở dropdown để giải mã thủ công.",
    isError: true, expiresAt: Date.now() + 60000 } } }); await tick();
  ok("CR trang ket qua chua nhan dien hien loi + dropdown de sua",
    /Chưa tự nhận diện/.test(r.el.result.textContent) && r.el.copy.disabled === true &&
    r.el.type.hidden === false && r.el.decode.hidden === false);
  r.el.type.value = "rot13"; await r.el.type.handlers.change(); await tick();
  ok("CR dropdown chon ROT13 sua duoc ma chua nhan dien",
    r.el.result.textContent === "Hello World" && r.el.copy.disabled === false &&
    r.el.encode.disabled === false);
  await r.el.encode.handlers.click(); await tick();
  ok("CR Encode ROT13 ket qua dang hien", r.el.result.textContent === "Uryyb Jbeyq");
  await r.el.decode.handlers.click(); await tick();
  ok("CR Decode ROT13 lai ma goc", r.el.result.textContent === "Hello World");
  r = makeResult({ search: "?id=x", session: { "pending:x": { type: "auto",
    input: "0".repeat(100), output: "",
    message: "Nội dung quá lớn cho Tự nhận diện.", isError: true,
    expiresAt: Date.now() + 60000 } } }); await tick();
  ok("CR trang ket qua loi qua lon: loi trong vung ket qua, khong chep duoc",
    /quá lớn/.test(r.el.result.textContent) && r.el.result.hidden === false &&
    r.el.copy.disabled === true && r.el["close-x"].hidden !== true);
  r = makeResult({ search: "?error=storage" }); await tick();
  ok("CR trang ket qua quota bao loi trong bong bong, khoa tru nut Dong",
    /Không lưu tạm được/.test(r.el.result.textContent) &&
    r.el.copy.disabled === true && r.el.download.disabled === true &&
    r.el.type.disabled === true &&
    r.el.decode.disabled === true && r.el.encode.disabled === true &&
    r.el["close-x"].disabled === false);
  r = makeResult({ search: "?id=x", session: { "pending:x": { type: "hex",
    output: "A", message: "Hex", isError: false, expiresAt: Date.now() - 1 } } }); await tick();
  ok("CR trang ket qua tu choi het han", /hết hạn/.test(r.el.result.textContent) &&
    r.el.copy.disabled === true);
  r = makeResult({ search: "?id=khong-co", session: {} }); await tick();
  ok("CR trang ket qua thieu pending bao loi", /không còn nữa/.test(r.el.result.textContent));
  r = makeResult({ search: "?id=x", session: {}, getFail: true }); await tick();
  ok("CR trang ket qua doc hong bao loi", /Không đọc được/.test(r.el.result.textContent));

  console.log("\nTONG chromium-mock (MOCK chrome.*, KHONG phai Chromium that): " + passed + " PASS, 0 FAIL");
})().catch((e) => { console.error(e); process.exit(1); });
