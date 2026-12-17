"use strict";
/* Test 1.0.20 nut "Chep dia chi mo san khoa" doi ben: Node + DOM gia lap,
   du lieu gia. Firefox chan addon mo about:config nen chi chep san dia chi.
   Chay: node tests/side-120.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const tick = () => new Promise((r) => setImmediate(r));
const html = fs.readFileSync(path.join(root, "popup.html"), "utf8");
const js = fs.readFileSync(path.join(root, "popup.js"), "utf8");
const man = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const guide = fs.readFileSync(path.join(root, "HUONG-DAN.txt"), "utf8");
const resultHtml = fs.readFileSync(path.join(root, "result.html"), "utf8");
const ADDRESS = "about:config?filter=sidebar.position_start";

ok("manifest 1.0.20 quyen giu nguyen, khong clipboardWrite",
  man.version === "1.0.20" &&
  JSON.stringify(man.permissions) === '["contextMenus","storage"]' &&
  man.sidebar_action && man.sidebar_action.default_panel === "popup.html");
ok("nut chinh chep dia chi, giu nut chep rieng khoa",
  html.includes('id="side-help-copy-address"') &&
  html.includes("Chép địa chỉ mở sẵn khóa") &&
  html.includes('id="side-help-copy-key"') &&
  html.includes("Chép riêng khóa") &&
  html.indexOf('id="side-help-copy-address"') < html.indexOf('id="side-help-copy-key"'));
ok("hop ghi ro Firefox khong cho tu mo/tu dan, 3 buoc ngan",
  html.includes("Firefox không cho addon tự mở") &&
  html.includes("tự dán") && html.includes("cách ít bước nhất") &&
  html.includes("Dán vào thanh địa chỉ Firefox (Ctrl+V)") &&
  html.includes("Chấp nhận rủi ro và tiếp tục") &&
  html.includes("nút chuyển đổi hai mũi tên cạnh khóa") &&
  html.includes("<strong>false</strong>") &&
  html.includes("Customize sidebar") && html.includes("Move sidebar to the right"));
ok("JS chep dung chuoi dia chi, khong mo about: bang API",
  js.includes('"' + ADDRESS + '"') &&
  !/tabs\.create|windows\.create|location\.href\s*=\s*"about:/.test(js));
ok("HUONG-DAN 1.0.20 cach it buoc nhat, khong hua tu dong",
  guide.includes("1.0.20") && guide.includes("Chép địa chỉ mở sẵn khóa") &&
  guide.includes("Firefox không cho addon tự mở about:config"));
ok("Quick Decode giu nguyen, khong nut doi ben",
  !resultHtml.includes("side-help-copy-address"));

function loadMain(clipboardImpl) {
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const el = {};
  const docHandlers = {};
  for (const id of ids) {
    const e = { id, value: id === "type" ? "auto" : id === "compare-type" ? "sha256" : "",
      hidden: ["candidates", "save-menu", "history-panel", "compare-box", "side-help"].includes(id),
      disabled: false, checked: false, children: [], handlers: {}, attrs: {}, className: "",
      scrollTop: 0, scrollLeft: 0, clientHeight: 300, focused: false, selected: false,
      classList: { _s: new Set(),
        toggle(c, v) { v ? this._s.add(c) : this._s.delete(c); },
        contains(c) { return this._s.has(c); } },
      addEventListener(ev, f) { this.handlers[ev] = f; },
      appendChild(c) { this.children.push(c); return c; },
      focus() { this.focused = true; }, select() { this.selected = true; },
      setAttribute(k, v) { this.attrs[k] = v; },
      click() { if (this.handlers.click) return this.handlers.click(); },
      remove() {}, contains() { return false; } };
    let own = "";
    Object.defineProperty(e, "textContent", {
      get() { return own + this.children.map((c) => c.textContent || "").join("\n"); },
      set(v) { own = String(v); if (v === "") this.children = []; } });
    el[id] = e;
  }
  const state = { clipboard: null };
  const sess = { async get() { return {}; }, async set() {}, async remove() {} };
  const localApi = { async get() { return {}; }, async set() {}, async remove() {} };
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto, URLSearchParams,
    URL, Blob, setTimeout, Intl,
    document: { getElementById: (id) => el[id], body: el.copy,
      createElement: (tag) => { const a = { tag, children: [], className: "", handlers: {},
        appendChild(c) { this.children.push(c); return c; },
        addEventListener(ev, f) { this.handlers[ev] = f; },
        click() {}, remove() {} };
        let own = "";
        Object.defineProperty(a, "textContent", {
          get() { return own + this.children.map((c) => c.textContent || "").join(""); },
          set(v) { own = String(v); if (v === "") this.children = []; } });
        return a; },
      createTextNode: (t) => ({ textContent: t }),
      addEventListener(ev, f) { docHandlers[ev] = f; } },
    navigator: { clipboard: clipboardImpl(state) },
    location: { search: "" },
    browser: { runtime: { getURL: (x) => "moz-extension://x/" + x },
      storage: { session: sess, local: localApi, onChanged: { addListener() {} } } } };
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of ["html-entities.js", "codec.js", "pretty.js", "popup.js"])
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  return { el, state, docHandlers };
}
const key = (k) => ({ key: k, ctrlKey: false, metaKey: false, shiftKey: false,
  altKey: false, preventDefault() {} });

(async () => {
  const p = loadMain((state) => ({ async writeText(v) { state.clipboard = v; } }));
  await tick();
  await p.el["side-help-open"].handlers.click();
  ok("bam Doi ben mo hop", p.el["side-help"].hidden === false);
  await p.el["side-help-copy-address"].handlers.click();
  ok("chep dung dia chi mo san khoa + thong bao dan Enter",
    p.state.clipboard === ADDRESS &&
    p.el["side-help-status"].textContent.includes("Đã chép") &&
    p.el["side-help-status"].textContent.includes("thanh địa chỉ") &&
    p.el["side-help-status"].textContent.includes("Enter"));
  await p.el["side-help-copy-key"].handlers.click();
  ok("nut chep rieng khoa van dung",
    p.state.clipboard === "sidebar.position_start" &&
    p.el["side-help-status"].textContent.includes("Đã chép khóa"));
  p.docHandlers.keydown(key("Escape"));
  ok("Esc dong hop", p.el["side-help"].hidden === true);

  const q = loadMain(() => ({ async writeText() { throw new Error("blocked"); } }));
  await tick();
  await q.el["side-help-open"].handlers.click();
  await q.el["side-help-copy-address"].handlers.click();
  ok("clipboard loi: hien chuoi dia chi de chep tay",
    q.el["side-help-status"].textContent.includes("Chưa chép được") &&
    q.el["side-help-status"].textContent.includes(ADDRESS));
  await q.el["side-help-copy-key"].handlers.click();
  ok("clipboard loi nut khoa: hien khoa de chep tay",
    q.el["side-help-status"].textContent.includes("sidebar.position_start"));

  const r = loadMain(() => undefined);
  await tick();
  await r.el["side-help-copy-address"].handlers.click();
  ok("khong co clipboard API: fallback chep tay, khong vo",
    r.el["side-help-status"].textContent.includes(ADDRESS));

  console.log("\n" + passed + " PASS, 0 FAIL (side-120)");
})().catch((e) => { console.error(e); process.exit(1); });
