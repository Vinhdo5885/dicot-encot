"use strict";
/* Test 1.0.20 Quick Decode bong bong chat: Node + DOM gia lap, du lieu gia.
   Khong phai Firefox/Chrome that. Chay: node tests/quick-113.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const tick = () => new Promise((r) => setImmediate(r));
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const html = read("result.html");
const css = read("result.css");
const js = read("result.js");
const manifest = JSON.parse(read("manifest.json"));

ok("manifest 1.0.20 quyen Chromium",
  manifest.version === "1.0.20" &&
  JSON.stringify(manifest.permissions) === JSON.stringify(["contextMenus", "storage", "sidePanel"]));
ok("bong bong bo 22px, duoi nho, grid ket qua 1fr co gian hai chieu",
  /\.bubble \{[^}]*border-radius: 22px/.test(css) &&
  /\.bubble::after/.test(css) &&
  /grid-template-rows: auto auto minmax\(0, 1fr\)/.test(css) &&
  /#result \{[^}]*height: 100%;[^}]*min-height: 0;[^}]*overflow-x: scroll;[^}]*overflow-y: scroll/.test(css));
ok("khong header/logo/the noi dung chon/chu Ket qua/so dong/footer nut to",
  !/<header/.test(html) && !html.includes("selected-card") &&
  !html.includes(">Kết quả<") && !html.includes("Số dòng") &&
  !/<footer/.test(html) && !html.includes("open-app") &&
  !html.includes("Copy kết quả</button>"));
ok("hang tren dropdown pill + icon decode/encode co aria-label",
  html.includes('id="type"') && html.includes('id="decode"') &&
  html.includes('id="encode"') &&
  html.includes('aria-label="Giải mã"') && html.includes('aria-label="Mã hóa"') &&
  /\.toolbar select \{[^}]*border-radius: 999px/.test(css) &&
  /\.icon-button \{[^}]*width: 36px;[^}]*height: 36px;[^}]*min-width: 32px;[^}]*min-height: 32px/.test(css));
ok("copy/download/dong goc ket qua, hover/focus moi hien, cam ung hien mo",
  html.includes('id="copy"') && html.includes('id="download"') &&
  html.includes('id="close-x"') &&
  /\.result-actions \{[^}]*position: absolute;[^}]*top: 8px;[^}]*right: 18px;[^}]*opacity: 0/.test(css) &&
  css.includes(".result-wrap:hover .result-actions") &&
  css.includes(".result-wrap:focus-within .result-actions") &&
  /@media \(hover: none\) \{\s*\.result-actions \{ opacity: \.88/.test(css));
ok("khong transition all, khong innerHTML/mang trong result",
  !css.includes("transition: all") && !js.includes("innerHTML") &&
  !/fetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(js + html));
ok("hep 460px thu nho khong tran ngang",
  /@media \(max-width: 460px\)/.test(css) &&
  /\.bubble \{[^}]*border-radius: 20px/.test(css) &&
  /\.toolbar select \{[^}]*min-width: 0/.test(css));

function makeEl(id) {
  const classes = new Set();
  const el = { id, value: id === "type" ? "auto" : "", hidden: id === "candidates" || id === "status",
    disabled: false, children: [], handlers: {}, attrs: {}, className: "", title: "",
    classList: {
      add(c) { classes.add(c); }, remove(c) { classes.delete(c); },
      toggle(c, v) { if (v) classes.add(c); else classes.delete(c); },
      contains(c) { return classes.has(c); } },
    addEventListener(e, f) { this.handlers[e] = f; },
    appendChild(c) { this.children.push(c); return c; },
    focus() { this.focused = true; },
    setAttribute(k, v) { this.attrs[k] = v; },
    click() { this.clicked = true; if (this.handlers.click) return this.handlers.click(); },
    remove() { this.removed = true; } };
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

function makeResult({ search = "?id=x", session = {}, clipboard = "ok" } = {}) {
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const el = {};
  const autoOption = { textContent: "Tự nhận diện" };
  for (const id of ids) {
    el[id] = makeEl(id);
    el[id].querySelector = (sel) => sel.includes("auto") ? autoOption : null;
  }
  const state = { clipboard: null, closed: false, blobs: [], anchors: [],
    timers: [], revoked: null, selected: false };
  const body = makeEl("body");
  body.appendChild = (c) => { state.anchors.push(c); return c; };
  const doc = { getElementById: (id) => el[id], body,
    createElement: () => makeEl(""),
    createTextNode: (t) => ({ textContent: t }),
    createRange: () => ({ selectNodeContents() { state.selected = true; } }),
    addEventListener: (e, f) => { state.keydown = f; } };
  class FakeBlob {
    constructor(parts, opts) { this.parts = parts; this.type = opts.type; state.blobs.push(this); }
  }
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto, URLSearchParams,
    Blob: FakeBlob,
    URL: { createObjectURL(blob) { state.urlBlob = blob; return "blob:fake"; },
      revokeObjectURL(u) { state.revoked = u; } },
    setTimeout: (fn, ms) => { state.timers.push({ fn, ms }); return state.timers.length; },
    clearTimeout: () => {},
    document: doc,
    navigator: { clipboard: { async writeText(v) {
      if (clipboard === "fail") throw new Error("denied"); state.clipboard = v; } } },
    location: { search },
    window: { close() { state.closed = true; },
      getSelection: () => ({ removeAllRanges() {}, addRange() {} }) },
    browser: { runtime: { getURL: (x) => "moz-extension://x/" + x },
      storage: { session: {
        async get(k) { return { [k]: session[k] }; },
        async remove(k) { delete session[k]; } } } } };
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of ["html-entities.js", "codec.js", "pretty.js", "quick.js", "result.js"])
    vm.runInContext(read(f), ctx);
  return { el, state, autoOption };
}
function pending(input, output, type, extra = {}) {
  return { "pending:x": { input, output, type, message: "Đã nhận diện",
    isError: false, candidates: null, expiresAt: Date.now() + 60000, ...extra } };
}
const b64 = (s) => Buffer.from(s, "utf8").toString("base64");
const b64url = (s) => Buffer.from(s, "utf8").toString("base64url");

(async () => {
  const xml = "<NHOM><MA>TEST-001</MA><TEN>Du lieu gia</TEN></NHOM>";
  const xmlPretty = "<NHOM>\n  <MA>TEST-001</MA>\n  <TEN>Du lieu gia</TEN>\n</NHOM>";
  let r = makeResult({ session: pending(b64(xml), xml, "base64") });
  await tick(); await tick();
  ok("auto Base64 XML pretty, so dong, dropdown ghi loai",
    r.el.result.textContent === xmlPretty &&
    r.autoOption.textContent.includes("Base64") &&
    r.el.result.children.length === 4 &&
    !r.el.copy.disabled && !r.el.download.disabled);
  await r.el.copy.handlers.click();
  ok("copy chep dung ket qua dang hien + toast",
    r.state.clipboard === xmlPretty && r.el.status.textContent.includes("Đã chép"));
  r.el.download.handlers.click();
  ok("download XML dung ten/mime/noi dung nguyen van",
    r.state.anchors.length === 1 &&
    r.state.anchors[0].download === "dicot-encot-ket-qua.xml" &&
    r.state.blobs[0].type.startsWith("application/xml") &&
    r.state.blobs[0].parts.join("") === xmlPretty &&
    r.state.anchors[0].clicked && r.state.anchors[0].removed);
  r.state.timers.filter((t) => t.ms === 1000).forEach((t) => t.fn());
  ok("download thu hoi object URL", r.state.revoked === "blob:fake");
  await r.el.encode.handlers.click(); await tick();
  ok("icon encode ma hoa ket qua dang hien",
    r.el.result.textContent === b64(xmlPretty));
  await r.el.decode.handlers.click(); await tick();
  ok("icon decode giai ma lai ma goc",
    r.el.result.textContent === xmlPretty);
  r.el["close-x"].handlers.click();
  ok("nut dong X dong cua so", r.state.closed === true);

  r = makeResult({ session: pending(b64("Hello"), "Hello", "base64") });
  await tick(); await tick();
  r.el.type.value = "hex";
  await r.el.type.handlers.change(); await tick();
  ok("doi dropdown loi: khong giu ket qua cu, khoa copy/download/encode",
    r.el.result.classList.contains("error") &&
    r.el.result.textContent !== "Hello" &&
    r.el.copy.disabled && r.el.download.disabled && r.el.encode.disabled);
  r.el.type.value = "base64";
  await r.el.type.handlers.change(); await tick();
  ok("doi lai dung loai giai ma ngay", r.el.result.textContent === "Hello" &&
    !r.el.copy.disabled && !r.el.download.disabled);
  r.el.download.handlers.click();
  ok("download text .txt", r.state.anchors[0].download.endsWith(".txt") &&
    r.state.blobs[0].parts.join("") === "Hello");
  stateKeydownEsc(r);
  ok("Esc dong cua so", r.state.closed === true);

  const json = '{"ma":"TEST-002","so":2}';
  r = makeResult({ session: pending(json, json, "plain-json") });
  await tick(); await tick();
  r.el.download.handlers.click();
  ok("download JSON .json pretty nguyen van dang hien",
    r.state.anchors[0].download.endsWith(".json") &&
    r.state.blobs[0].type.startsWith("application/json") &&
    r.state.blobs[0].parts.join("") === r.el.result.textContent &&
    r.el.result.textContent.includes('\n  "ma": "TEST-002"'));

  r = makeResult({ session: pending(b64("Hello"), "Hello", "base64"), clipboard: "fail" });
  await tick(); await tick();
  await r.el.copy.handlers.click();
  ok("copy loi bao that + chon san de Ctrl+C",
    r.state.selected === true && /Ctrl\+C/.test(r.el.status.textContent) &&
    r.el.status.classList.contains("error"));

  r = makeResult({ session: pending("4141", "", "auto", { candidates: [
    { type: "hex", output: "AA", score: 45, confidence: "thấp", reason: "gia" },
    { type: "rot13", output: "4141", score: 20, confidence: "thấp", reason: "gia" }] }) });
  await tick(); await tick();
  ok("mo ho chi hien chip nho, khoa copy/download",
    r.el.candidates.hidden === false &&
    r.el["candidates-list"].children.length === 2 &&
    r.el["candidates-list"].children[0].className === "candidate" &&
    r.el.copy.disabled && r.el.download.disabled);
  r.el["candidates-list"].children[0].handlers.click();
  ok("chon chip xong an chip, hien ket qua",
    r.el.candidates.hidden === true && r.el.result.textContent === "AA" &&
    r.el.type.value === "hex");

  const jwt = b64url('{"alg":"none","typ":"JWT"}') + "." +
    b64url('{"sub":"test-gia"}') + ".";
  r = makeResult({ session: pending(jwt, "Header gia\nPayload gia", "jwt") });
  await tick(); await tick();
  ok("JWT khoa encode, copy/download van dung",
    r.el.encode.disabled === true && !r.el.copy.disabled && !r.el.download.disabled);

  r = makeResult({ session: pending("", "", "base64") });
  await tick(); await tick();
  ok("ket qua rong khoa copy/download",
    r.el.copy.disabled && r.el.download.disabled);

  r = makeResult({ session: pending("!!!", "", "auto",
    { isError: true, message: "Chưa nhận diện được mã giả này." }) });
  await tick(); await tick();
  ok("loi nhan dien hien trong bong bong, khoa copy/download",
    r.el.result.textContent.includes("Chưa nhận diện") &&
    r.el.copy.disabled && r.el.download.disabled);

  r = makeResult({ search: "", session: {} });
  await tick(); await tick();
  ok("khong co du lieu: khoa toolbar tru dong",
    r.el.type.disabled && r.el.decode.disabled && r.el.encode.disabled &&
    r.el.copy.disabled && r.el.download.disabled && !r.el["close-x"].disabled &&
    r.el.result.classList.contains("error"));

  console.log("\n" + passed + " PASS, 0 FAIL (quick-113)");
})().catch((e) => { console.error(e); process.exit(1); });

function stateKeydownEsc(r) { r.state.keydown({ key: "Escape" }); }
