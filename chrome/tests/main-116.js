"use strict";
/* Test 1.0.20 giao dien chinh dong bo bong bong chat: bieu tuong thay nut chu,
   o ket qua lon nhat, bo nut du/trung. Node + DOM gia lap, du lieu gia.
   Chay: node tests/main-116.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const tick = () => new Promise((r) => setImmediate(r));
const html = fs.readFileSync(path.join(root, "popup.html"), "utf8");
const css = fs.readFileSync(path.join(root, "popup.css"), "utf8");
const man = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

ok("manifest 1.0.20 quyen Chromium", man.version === "1.0.20" &&
  JSON.stringify(man.permissions) === '["contextMenus","storage","sidePanel"]');
ok("header gon, khong subtitle/song/footer/segmented",
  html.includes('width="34" height="34"') && !html.includes("Base64 Encoder") &&
  !html.includes("header-wave") && !html.includes("<footer") &&
  !html.includes("segmented"));
const buttons = [...html.matchAll(/<button[^>]*id="([^"]+)"/g)].map((m) => m[1]);
ok("dem nut: dung 20 nut, khong trung id", /* 1.0.20: +nut chep dia chi mo san khoa */
  buttons.length === 20 && new Set(buttons).size === 20);
ok("khong nut du: run/copy-main/Decode ngay/Luu file/Xoa sach chu",
  !buttons.includes("run") && !buttons.includes("copy-main") &&
  !html.includes("Decode ngay") && !html.includes("Lưu file") &&
  !/>Xóa sạch</.test(html) && (html.match(/id="copy"/g) || []).length === 1);
ok("hang cong cu 6 bieu tuong co aria-label",
  ["mode-decode", "mode-encode", "compare-open", "history", "side-help-open", "clear"].every((id) =>
    new RegExp('id="' + id + '" class="icon-button[^"]*"[^>]*aria-label=').test(html)));
ok("cum hover Copy/Tai ve/Dinh dang bieu tuong",
  ["copy", "save", "format"].every((id) =>
    new RegExp('id="' + id + '" class="icon-button"').test(html)) &&
  /\.result-wrap:hover \.result-actions/.test(css) &&
  /@media \(hover: none\)/.test(css));
ok("o ket qua flex lon nhat, trang thai mot dong khong chong",
  /\.result-wrap \{[^}]*flex: 1 1 auto;[^}]*min-height: 0/.test(css) &&
  /\.status-row \{[^}]*min-height: 20px/.test(css) &&
  /#status-wrap \{[^}]*text-overflow: ellipsis/.test(css));
ok("scroll dong bo luon hien manh bo tron",
  /#input \{[^}]*overflow-y: scroll/.test(css) &&
  css.includes("scrollbar-width: thin") && css.includes("width: 8px; height: 8px") &&
  css.includes("border-radius: 999px") && !/overflow(-[xy])?: auto/.test(css));
ok("hep 560 toolbar khong vo, dropdown co",
  css.includes("@media (max-width: 560px)") &&
  /\.toolbar select[^{]*\{[^}]*min-width: 0/.test(css));
ok("khong transition: all, focus-visible",
  !css.includes("transition: all") && css.includes(":focus-visible"));

function loadMain(local = {}) {
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const el = {};
  for (const id of ids) {
    const e = { id, value: id === "type" ? "auto" : id === "compare-type" ? "sha256" : "",
      hidden: ["candidates", "save-menu", "history-panel", "compare-box"].includes(id),
      disabled: false, checked: false, children: [], handlers: {}, attrs: {}, className: "",
      classList: { _s: new Set(),
        toggle(c, v) { v ? this._s.add(c) : this._s.delete(c); },
        contains(c) { return this._s.has(c); } },
      addEventListener(ev, f) { this.handlers[ev] = f; },
      appendChild(c) { this.children.push(c); return c; },
      focus() {}, select() { this.selected = true; },
      setAttribute(k, v) { this.attrs[k] = v; },
      click() { if (this.handlers.click) return this.handlers.click(); },
      remove() {}, contains() { return false; } };
    let own = "";
    Object.defineProperty(e, "textContent", {
      get() { return own + this.children.map((c) => c.textContent || "").join("\n"); },
      set(v) { own = String(v); if (v === "") this.children = []; } });
    el[id] = e;
  }
  const state = { local, clipboard: null, downloads: [] };
  const sess = { async get() { return {}; }, async set() {}, async remove() {} };
  const localApi = {
    async get(keys) { const out = {}; for (const k of [].concat(keys)) out[k] = local[k]; return out; },
    async set(d) { Object.assign(local, d); },
    async remove(k) { (Array.isArray(k) ? k : [k]).forEach((x) => delete local[x]); }
  };
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto, URLSearchParams,
    URL, Blob, setTimeout, Intl,
    document: { getElementById: (id) => el[id], body: el.copy,
      createElement: () => { const a = { children: [], className: "", handlers: {},
        appendChild(c) { this.children.push(c); return c; },
        addEventListener(ev, f) { this.handlers[ev] = f; },
        click() { if (a.download) state.downloads.push(a.download); }, remove() {} };
        let own = "";
        Object.defineProperty(a, "textContent", {
          get() { return own + this.children.map((c) => c.textContent || "").join(""); },
          set(v) { own = String(v); if (v === "") this.children = []; } });
        return a; },
      createTextNode: (t) => ({ textContent: t }),
      addEventListener() {} },
    navigator: { clipboard: { async writeText(v) { state.clipboard = v; } } },
    location: { search: "" },
    browser: { runtime: { getURL: (x) => "moz-extension://x/" + x },
      storage: { session: sess, local: localApi, onChanged: { addListener() {} } } } };
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of ["html-entities.js", "codec.js", "pretty.js", "popup.js"])
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  return { el, state };
}

(async () => {
  const p = loadMain(); await tick();
  ok("mac dinh Decode dang chon xanh, copy/tai/format khoa",
    p.el["mode-decode"].classList.contains("is-active") &&
    p.el.copy.disabled && p.el.save.disabled && p.el.format.disabled);
  p.el.type.value = "base64"; p.el.input.value = "R0lB";
  await p.el["mode-decode"].handlers.click();
  ok("bam bieu tuong Decode xu ly ngay tai cho", p.el.input.value === "GIA");
  await p.el["mode-encode"].handlers.click();
  ok("bam bieu tuong Encode xu ly ngay + dang chon",
    p.el.input.value === "R0lB" && p.el["mode-encode"].classList.contains("is-active") &&
    !p.el["mode-decode"].classList.contains("is-active"));
  await p.el.copy.handlers.click();
  ok("copy mot cho duy nhat dung noi dung", p.state.clipboard === "R0lB");
  await p.el.save.handlers.click();
  ok("menu Tai ve mo", p.el["save-menu"].hidden === false);
  await p.el["save-txt"].handlers.click();
  ok("tai .txt dung ten", p.state.downloads.includes("dicot-encot-ket-qua.txt"));
  p.el.input.value = '{"a":1}'; await p.el.input.handlers.input();
  await p.el.format.handlers.click();
  ok("dinh dang JSON", p.el.input.value === '{\n  "a": 1\n}');
  p.el.type.value = "jwt"; await p.el.type.handlers.change();
  ok("JWT khoa bieu tuong Encode", p.el["mode-encode"].disabled === true);
  p.el.type.value = "sha256"; p.el.input.value = "abc";
  await p.el.type.handlers.change();
  ok("hash: khoa mo thanh Tao hash, Encode khoa",
    p.el["mode-decode"].title === "Tạo hash" && p.el["mode-encode"].disabled === true);
  await p.el["mode-decode"].handlers.click();
  ok("hash SHA-256 dung", p.el.input.value ===
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  p.el.type.value = "auto"; p.el.input.value = "4141";
  await p.el["mode-decode"].handlers.click();
  ok("mo ho hien chip, khong tu doan",
    p.el.candidates.hidden === false && p.el["candidates-list"].children.length >= 1);
  p.el.type.value = "base64"; p.el.input.value = "!!!";
  await p.el["mode-decode"].handlers.click();
  ok("loi ro rang mot dong trang thai", p.el.status.textContent.length > 0 &&
    p.el["status-wrap"].title === p.el.status.textContent);
  await p.el["compare-open"].handlers.click();
  ok("bieu tuong so sanh mo panel", p.el["compare-box"].hidden === false);
  p.el.input.value = "giong"; p.el.input2.value = "giong";
  await p.el.compare.handlers.click();
  ok("so sanh hash GIONG NHAU", /GIỐNG NHAU/.test(p.el.input.value));
  await p.el.history.handlers.click(); await tick();
  ok("bieu tuong lich su mo panel, mac dinh tat",
    p.el["history-panel"].hidden === false &&
    /đang tắt/.test(p.el["history-status"].textContent));
  await p.el.clear.handlers.click();
  ok("bieu tuong xoa sach", p.el.input.value === "" && p.el.input2.value === "");
  console.log("\n" + passed + " PASS, 0 FAIL (main-116)");
})().catch((e) => { console.error(e); process.exit(1); });
