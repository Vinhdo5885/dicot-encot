"use strict";
/* Test 1.0.20 checkbox "To sang tat ca" thanh tim + huong dan sidebar phai.
   Node + DOM gia lap, du lieu gia. Chay: node tests/search-119.js */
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
const guide = fs.readFileSync(path.join(root, "HUONG-DAN.txt"), "utf8");
const resultHtml = fs.readFileSync(path.join(root, "result.html"), "utf8");

ok("manifest 1.0.20 quyen Chromium, side_panel con",
  man.version === "1.0.20" &&
  JSON.stringify(man.permissions) === '["contextMenus","storage","sidePanel"]' &&
  man.side_panel && man.side_panel.default_path === "popup.html" && !man.sidebar_action);
ok("checkbox To sang tat ca mac dinh checked, nhan bao quanh",
  /<label class="search-highlight-all" for="search-highlight-all">\s*<input type="checkbox" id="search-highlight-all"[^>]*checked>\s*Tô sáng tất cả/.test(html));
ok("CSS hep: checkbox xuong hang hai, khong cat o nhap/dem/nut",
  css.includes("@media (max-width: 460px)") &&
  /\.search-highlight-all \{ flex: 1 1 100%; order: 10;/.test(css) &&
  /\.search-bar \{[^}]*flex-wrap: wrap/.test(css) &&
  /#search-input \{[^}]*min-width: 0/.test(css) &&
  !css.includes("transition: all"));
ok("huong dan Chrome Load unpacked, thanh ben phai, To sang tat ca",
  guide.includes("chrome://extensions") && guide.includes("Load unpacked") &&
  guide.includes("thanh bên phải") && guide.includes("Tô sáng tất cả") &&
  guide.includes("chưa gửi Chrome Web Store"));
ok("bieu tuong Doi ben + hop huong dan 2 cach + chep khoa + dong",
  html.includes('id="side-help-open"') && html.includes('aria-label="Đổi bên thanh bên"') &&
  html.includes('id="side-help"') && html.includes("Customize sidebar") &&
  html.includes("Move sidebar to the right") &&
  html.includes("sidebar.position_start") &&
  html.includes('id="side-help-copy-key"') && html.includes('id="side-help-close"') &&
  html.includes("Firefox không cho addon tự mở") /* 1.0.20: ghi ro khong tu mo about:config */ &&
  html.indexOf('id="side-help"') < html.indexOf('id="search-bar"'));
ok("CSS hop doi ben hep 320, khong che o tim (panel trong luong)",
  /\.side-help \{ max-height: 45%;/.test(css) &&
  /\.side-help-actions \{[^}]*flex-wrap: wrap/.test(css));
ok("Quick Decode khong co checkbox tim, giu nguyen",
  !resultHtml.includes("search-highlight-all"));

function loadMain() {
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const el = {};
  const docHandlers = {};
  for (const id of ids) {
    const e = { id, value: id === "type" ? "auto" : id === "compare-type" ? "sha256" : "",
      hidden: ["candidates", "save-menu", "history-panel", "compare-box"].includes(id),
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
    navigator: { clipboard: { async writeText(v) { state.clipboard = v; } } },
    location: { search: "" },
    browser: { runtime: { getURL: (x) => "moz-extension://x/" + x },
      storage: { session: sess, local: localApi, onChanged: { addListener() {} } } } };
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of ["html-entities.js", "codec.js", "pretty.js", "popup.js"])
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  return { el, state, docHandlers };
}

function marks(node, out = []) {
  for (const c of node.children || []) {
    if (c.tag === "mark") out.push(c);
    marks(c, out);
  }
  return out;
}
const key = (k, opts = {}) => ({ key: k, ctrlKey: false, metaKey: false,
  shiftKey: false, altKey: false, prevented: false,
  preventDefault() { this.prevented = true; }, ...opts });

(async () => {
  const p = loadMain(); await tick();
  const box = p.el["search-highlight-all"];
  ok("mo panel: checkbox mac dinh BAT", box.checked === true);

  p.el.input.value = "<MA>gia</MA>\n<MA>GIA</MA>\n<MA>gia</MA>";
  await p.el.input.handlers.input();
  p.el["search-input"].value = "gia";
  await p.el["search-input"].handlers.input();
  let found = marks(p.el.output);
  ok("bat: to sang tat ca 3 cho, cho chon cam (current)",
    p.el["search-count"].textContent === "1/3" && found.length === 3 &&
    found[0].className.includes("current") &&
    found.slice(1).every((m) => m.className === "find"));

  box.checked = false;
  await box.handlers.change();
  found = marks(p.el.output);
  ok("tat: chi to cho dang chon, dem giu 1/3",
    found.length === 1 && found[0].className.includes("current") &&
    p.el["search-count"].textContent === "1/3");

  await p.el["search-input"].handlers.keydown(key("Enter"));
  found = marks(p.el.output);
  ok("tat + Enter: sang 2/3, chi to cho moi",
    p.el["search-count"].textContent === "2/3" && found.length === 1 &&
    found[0].textContent === "GIA");
  await p.el["search-next"].handlers.click();
  ok("tat + nut xuong: 3/3 van chi 1 mark",
    p.el["search-count"].textContent === "3/3" && marks(p.el.output).length === 1);
  await p.el["search-input"].handlers.keydown(key("Enter", { shiftKey: true }));
  ok("tat + Shift+Enter: ve 2/3", p.el["search-count"].textContent === "2/3");

  box.checked = true;
  await box.handlers.change();
  found = marks(p.el.output);
  ok("bat lai: to tat ca ngay, current dung cho 2",
    found.length === 3 && found[1].className.includes("current") &&
    p.el["search-count"].textContent === "2/3");

  await p.el["search-input"].handlers.keydown(key("Escape"));
  ok("Esc xoa tim, checkbox giu trang thai bat",
    marks(p.el.output).length === 0 && box.checked === true);

  p.el["side-help"].hidden = true;
  await p.el["side-help-open"].handlers.click();
  ok("bam Doi ben: mo hop, aria-expanded true",
    p.el["side-help"].hidden === false &&
    p.el["side-help-open"].attrs["aria-expanded"] === "true");
  await p.el["side-help-copy-key"].handlers.click();
  ok("chep khoa sidebar.position_start",
    p.state.clipboard === "sidebar.position_start" &&
    p.el["side-help-status"].textContent.includes("Đã chép"));
  p.docHandlers.keydown(key("Escape"));
  ok("Esc dong hop doi ben", p.el["side-help"].hidden === true &&
    p.el["side-help-open"].attrs["aria-expanded"] === "false");
  await p.el["side-help-open"].handlers.click();
  await p.el["side-help-open"].handlers.click();
  ok("bam lai bieu tuong dong hop", p.el["side-help"].hidden === true);
  await p.el["side-help-open"].handlers.click();
  await p.el["side-help-close"].handlers.click();
  ok("nut dong hop doi ben", p.el["side-help"].hidden === true);

  console.log("\n" + passed + " PASS, 0 FAIL (search-119)");
})().catch((e) => { console.error(e); process.exit(1); });
