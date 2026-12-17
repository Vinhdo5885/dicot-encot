"use strict";
/* Test 1.0.20 Fluent UI giao dien chinh + Quick Decode: Node + DOM GIA LAP,
   du lieu gia. Khong phai Firefox that. Chay: node tests/fluent-quick-109.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const Codec = require(path.join(root, "codec.js"));
const QuickDetect = require(path.join(root, "quick.js"));
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const tick = () => new Promise((r) => setImmediate(r));

function makeEl(id) {
  const el = { id, value: id === "type" ? "auto" : id === "compare-type" ? "sha256" : "",
    hidden: id === "candidates", disabled: false, children: [], handlers: {}, attrs: {},
    className: "", type: "",
    classList: { _set: new Set(), add(c) { this._set.add(c); this[c] = true; }, remove(c) { this._set.delete(c); this[c] = false; }, toggle(c, v) { this[c] = v; if (v) this._set.add(c); else this._set.delete(c); }, contains(c) { return this._set.has(c); } },
    addEventListener(e, f) { this.handlers[e] = f; },
    appendChild(c) { this.children.push(c); return c; },
    focus() {}, select() { this.selected = true; },
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    click() { this.clicked = true; if (this.handlers.click) return this.handlers.click(); },
    remove() { this.removed = true; },
    querySelector(sel) { return sel.includes("auto") ? this.autoOption : null; } };
  el.autoOption = { textContent: "Tự nhận diện" };
  let own = "";
  Object.defineProperty(el, "textContent", {
    get() {
      const parts = this.children.filter((c) => c.className !== "lineno")
        .map((c) => c.textContent || "");
      return own + (this.children.some((c) => c.className === "line")
        ? parts.join("\n") : parts.join(""));
    },
    set(v) { own = String(v); if (v === "") this.children = []; } });
  return el;
}

function loadPage(page, { search = "", session = {}, clipboard = "ok" } = {}) {
  const html = fs.readFileSync(path.join(root, page), "utf8");
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const el = {};
  for (const id of ids) el[id] = makeEl(id);
  const state = { clipboard: null, session, closed: false, windows: [], selected: false };
  const typeLabel = { hidden: false };
  const document = {
    getElementById: (id) => el[id],
    body: makeEl("body"),
    createElement: () => makeEl(""),
    createTextNode: (t) => ({ textContent: t }),
    createRange: () => ({ selectNodeContents() { state.selected = true; } }),
    querySelector: (sel) => sel === 'label[for="type"]' ? typeLabel : null,
    execCommand: () => false,
    addEventListener: (e, f) => { state.keydown = f; }
  };
  const sess = {
    async get(k) { return k === null ? { ...session } : { [k]: session[k] }; },
    async set(d) { Object.assign(session, d); },
    async remove(k) { (Array.isArray(k) ? k : [k]).forEach((x) => delete session[x]); }
  };
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto, URLSearchParams,
    URL, Blob, setTimeout, clearTimeout, document,
    window: { close() { state.closed = true; },
      getSelection: () => ({ removeAllRanges() {}, addRange() {} }) },
    navigator: clipboard === "missing" ? {} : { clipboard: { async writeText(v) {
      if (clipboard === "fail") throw new Error("denied"); state.clipboard = v; } } },
    location: { search },
    browser: { runtime: { getURL: (x) => "moz-extension://x/" + x },
      windows: { async create(o) { state.windows.push(o); return {}; } },
      storage: { session: sess } } };
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]))
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  return { el, state, html, document };
}

function hasClass(el, cls) {
  if (el.className === cls) return true;
  return (el.children || []).some((c) => hasClass(c, cls));
}

(async () => {
  /* Tinh: Fluent chinh + Quick, khong Lich su, quyen Chromium */
  const popupHtml = fs.readFileSync(path.join(root, "popup.html"), "utf8");
  const popupCss = fs.readFileSync(path.join(root, "popup.css"), "utf8");
  const resultHtml = fs.readFileSync(path.join(root, "result.html"), "utf8");
  const resultCss = fs.readFileSync(path.join(root, "result.css"), "utf8");
  const bg = fs.readFileSync(path.join(root, "background.js"), "utf8");
  const man = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  ok("chinh bong bong dong bo Quick, xanh #1677F2, Segoe/Cascadia, bo 22",
    popupCss.includes("border-radius: 22px") && popupCss.includes("font-size: 19px") &&
    popupCss.includes("#1677f2") && popupCss.includes('"Segoe UI"') &&
    popupCss.includes('"Cascadia Code"') && popupCss.includes(".result-wrap"));
  ok("header gon logo 34 + bieu tuong Decode/Encode aria-pressed",
    popupHtml.includes('width="34" height="34"') && !popupHtml.includes("An toàn") &&
    ["mode-decode", "mode-encode"].every((id) => popupHtml.includes('id="' + id + '"')) &&
    popupHtml.includes('aria-pressed="true"'));
  ok("nut Lich su co nhu anh nhung mac dinh tat, khong localStorage",
    popupHtml.includes('id="history"') && popupHtml.includes("Lịch sử đang tắt") &&
    !/localStorage/.test(
      ["popup.js", "result.js", "background.js", "quick.js"]
        .map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n")));
  ok("Quick 560x720 Fluent + menu Giai ma nhanh mot muc",
    bg.includes("let width = 560;") && bg.includes("let height = 720;") &&
    bg.includes('title: "Dicot & Encot — Giải mã nhanh"') &&
    resultCss.includes("#1677f2") && resultHtml.includes("Quick Decode") &&
    !resultHtml.includes("Nội dung đã chọn") && resultHtml.includes('class="bubble"'));
  ok("quyen contextMenus+storage+sidePanel, version 1.0.20",
    man.version === "1.0.20" &&
    JSON.stringify(man.permissions) === '["contextMenus","storage","sidePanel"]');

  /* QuickDetect 6 truong hop + rong/khong hop le/mo ho */
  const xml = "<root><item>Gia</item></root>";
  const json = '{"ten":"Gia","diem":[1,2]}';
  const cases = [
    ["Base64 thuong", await Codec.convert("base64", "encode", "Xin chao"), "base64", "Xin chao"],
    ["XML thuan", xml, "plain-xml", xml],
    ["JSON thuan", json, "plain-json", json],
    ["van ban thuong", "Xin chào bạn, đây là dữ liệu giả.", "text", "Xin chào bạn, đây là dữ liệu giả."],
    ["Base64 chua XML", await Codec.convert("base64", "encode", xml), "base64", xml],
    ["Base64 chua JSON", await Codec.convert("base64", "encode", json), "base64", json]
  ];
  for (const [name, input, type, output] of cases) {
    const r = await QuickDetect.detect(input);
    ok("QuickDetect " + name, r.status === "clear" && r.type === type && r.output === output);
  }
  ok("QuickDetect Base64 chua XML/JSON ghi ro trong thong bao",
    /Base64 chứa XML/.test((await QuickDetect.detect(cases[4][1])).message) &&
    /Base64 chứa JSON/.test((await QuickDetect.detect(cases[5][1])).message));
  ok("QuickDetect rong/khong hop le bao loi ro",
    (await QuickDetect.detect("   ")).status === "error" &&
    (await QuickDetect.detect("!!!")).status === "error");
  const amb = await QuickDetect.detect("Uryyb Jbeyq");
  ok("QuickDetect mo ho co ung vien ROT13 + giu nguyen van ban",
    amb.status === "ambiguous" && amb.candidates.some((c) => c.type === "rot13") &&
    amb.candidates.some((c) => c.type === "text"));
  ok("QuickDetect tieng Viet dai giu nguyen",
    (await QuickDetect.detect("Dữ liệu giả ".repeat(500))).type === "text");

  /* Giao dien chinh: decode XML, highlight, dem, copy, luu file */
  let p = loadPage("popup.html"); await tick();
  ok("chinh mac dinh Decode dang chon, bieu tuong ket qua khoa khi chua co",
    p.el["mode-decode"].attrs["aria-pressed"] === "true" && p.el.copy.disabled === true &&
    p.el.save.disabled === true && p.el.format.disabled === true);
  p.el.type.value = "base64";
  p.el.input.value = await Codec.convert("base64", "encode", xml);
  await p.el["mode-decode"].handlers.click();
  const xmlPretty = "<root>\n  <item>Gia</item>\n</root>";
  ok("chinh Decode XML pretty + so dong/so ky tu + to mau the",
    p.el.output.textContent === xmlPretty &&
    p.el["counts-text"].textContent.includes("Số dòng: 3") &&
    hasClass(p.el.output, "tok-tag") && p.el.output.children.length === 3 && p.el.gutter.textContent === "1\n2\n3");
  await p.el.copy.handlers.click();
  ok("chinh Copy dung nguyen van pretty", p.state.clipboard === xmlPretty);
  await p.el.save.handlers.click(); await p.el["save-xml"].handlers.click();
  const link = p.document.body.children[p.document.body.children.length - 1];
  ok("chinh Luu file .xml ten an toan", link.download === "dicot-encot-ket-qua.xml" && link.clicked);
  await p.el["mode-encode"].handlers.click();
  ok("bieu tuong Encode dang chon + aria-pressed",
    p.el["mode-encode"].classList.contains("is-active") &&
    p.el["mode-encode"].attrs["aria-pressed"] === "true" &&
    p.el["mode-decode"].attrs["aria-pressed"] === "false");
  p.el.input.value = json;
  await p.el.format.handlers.click();
  ok("Dinh dang chay tren noi dung dang hien trong editor",
    p.el.output.textContent === '{\n  "ten": "Gia",\n  "diem": [\n    1,\n    2\n  ]\n}');
  ok("editor hai chieu: ket qua nam ngay trong vung ma", p.el.input.value === p.el.output.textContent && !p.el.copy.disabled);
  p.el.type.value = "auto"; p.el.input.value = json;
  await p.el["mode-decode"].handlers.click();
  ok("chinh JSON thuan qua Tu nhan dien khong ep decode sai hoac bao ro",
    p.el.output.textContent === "" || /JSON|Chưa/.test(p.el.status.textContent));
  p.el.type.value = "base64";
  p.el.input.value = await Codec.convert("base64", "encode", json);
  await p.el["mode-decode"].handlers.click();
  ok("chinh Base64 JSON pretty + to mau khoa",
    p.el.output.textContent === '{\n  "ten": "Gia",\n  "diem": [\n    1,\n    2\n  ]\n}' &&
    hasClass(p.el.output, "tok-key"));
  p.el.type.value = "html";
  p.el.input.value = "&lt;script&gt;alert(1)&lt;/script&gt;";
  await p.el["mode-decode"].handlers.click();
  ok("XSS text hien dang chu, khong innerHTML",
    p.el.output.textContent === "<script>alert(1)</script>" &&
    !/innerHTML/.test(fs.readFileSync(path.join(root, "popup.js"), "utf8")));
  await p.el.clear.handlers.click();
  ok("Xoa sach ca nhap/ket qua/dem",
    p.el.input.value === "" && p.el.output.textContent === "" &&
    p.el["counts-text"].textContent.includes("Số dòng: 0"));

  /* Quick: XML thuan, encode/decode, copy/download */
  let r = loadPage("result.html", { search: "?id=x", session: { "pending:x": {
    type: "plain-xml", input: xml, output: xml,
    message: "Đã nhận diện: XML thuần", isError: false,
    expiresAt: Date.now() + 60000 } } });
  await tick();
  ok("Quick XML thuan pretty bong bong, khong preview/badge",
    r.el.result.textContent === xmlPretty && hasClass(r.el.result, "tok-tag") &&
    !("selected-preview" in r.el) && !("badge" in r.el));
  await r.el.encode.handlers.click(); await tick();
  ok("Quick XML thuan Encode mac dinh Base64",
    r.el.result.textContent === await Codec.convert("base64", "encode", xmlPretty));
  await r.el.decode.handlers.click(); await tick();
  ok("Quick Decode lai ra XML pretty", r.el.result.textContent === xmlPretty);
  await r.el.copy.handlers.click();
  ok("Quick Copy dung nguyen van", r.state.clipboard === xmlPretty);
  ok("Quick bong bong khong con nut Mo ung dung", !("open-app" in r.el) && "download" in r.el);
  await r.el["close-x"].handlers.click();
  ok("Quick nut X dong", r.state.closed === true);

  /* Quick van ban thuong + loi + mo ho ung vien */
  r = loadPage("result.html", { search: "?id=x", session: { "pending:x": {
    type: "text", input: "Xin chào bạn", output: "Xin chào bạn",
    message: "Đã nhận diện: Văn bản thường", isError: false,
    expiresAt: Date.now() + 60000 } } });
  await tick();
  ok("Quick van ban thuong nguyen van",
    r.el.result.textContent === "Xin chào bạn");
  await r.el.encode.handlers.click(); await tick();
  ok("Quick van ban thuong Encode Base64 duoc",
    r.el.result.textContent === await Codec.convert("base64", "encode", "Xin chào bạn"));

  r = loadPage("result.html", { search: "?id=x", session: { "pending:x": {
    type: "auto", input: "!!!", output: "",
    message: "Chưa tự nhận diện được mã này. Chọn loại mã ở dropdown để giải mã thủ công.",
    isError: true, expiresAt: Date.now() + 60000 } } });
  await tick();
  ok("Quick khong hop le: loi ro, khoa Copy/Download/Encode",
    /Chưa tự nhận diện/.test(r.el.result.textContent) && r.el.copy.disabled === true &&
    r.el.download.disabled === true && r.el.encode.disabled === true);

  r = loadPage("result.html", { search: "?id=x", session: { "pending:x": {
    type: "auto", input: "Uryyb Jbeyq", output: "",
    message: "Mã này mơ hồ — chọn khả năng đúng hoặc loại mã ở dropdown, addon không tự đoán.",
    isError: false, expiresAt: Date.now() + 60000,
    candidates: [
      { type: "rot13", output: "Hello World", score: 20, confidence: "thấp", reason: "khả năng thấp" },
      { type: "text", output: "Uryyb Jbeyq", score: 0, confidence: "thấp", reason: "giữ nguyên" }
    ] } } });
  await tick();
  ok("Quick mo ho hien ung vien, chua chep duoc",
    r.el.candidates.hidden === false &&
    r.el["candidates-list"].children.length === 2 && r.el.copy.disabled === true);
  await r.el["candidates-list"].children[1].handlers.click();
  ok("Quick chon giu nguyen van ban", r.el.result.textContent === "Uryyb Jbeyq" &&
    r.el.copy.disabled === false);
  await r.el["close-x"].handlers.click();
  ok("Quick nut Dong footer", r.state.closed === true);

  console.log("\nTONG fluent-quick-109 (mock/Node, KHONG phai Firefox that): " +
    passed + " PASS, 0 FAIL");
})().catch((e) => { console.error(e); process.exit(1); });
