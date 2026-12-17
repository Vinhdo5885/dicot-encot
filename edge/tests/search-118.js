"use strict";
/* Test 1.0.20 thanh tim kiem day sidepanel: Ctrl+F, dem/to sang, Enter vong,
   Esc xoa, khong khop 0/0, noi dung doi tinh lai. Node + DOM gia lap.
   Chay: node tests/search-118.js */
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

ok("manifest 1.0.20 quyen Chromium", man.version === "1.0.20" &&
  JSON.stringify(man.permissions) === '["contextMenus","storage","sidePanel"]');
ok("thanh tim o day: o nhap + dem + len/xuong/xoa co aria-label",
  html.includes('id="search-bar"') && html.includes('id="search-input"') &&
  html.indexOf('id="search-bar"') > html.indexOf('id="compare-box"') &&
  ["search-prev", "search-next", "search-clear"].every((id) =>
    new RegExp('id="' + id + '" class="icon-button"[^>]*aria-label=').test(html)) &&
  html.includes("Tìm trong kết quả… (Ctrl+F)"));
ok("CSS thanh tim bo tron, mark vang/cam, hep 320 vua",
  /\.search-bar \{[^}]*border-radius: 22px/.test(css) /* 1.0.20: bo 22px de hang hai checkbox */ &&
  /#output mark\.find \{[^}]*background: #fff0a6/.test(css) &&
  /#output mark\.find\.current \{[^}]*background: #ffb020/.test(css) &&
  /\.search-bar\.no-match \{[^}]*border-color: var\(--error\)/.test(css) &&
  css.includes("@media (max-width: 460px)") && !css.includes("transition: all"));
ok("huong dan ghi Ctrl+F", guide.includes("Ctrl+F") && guide.includes("Shift+Enter"));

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
  p.el.input.value = "<MA>gia</MA>\n<MA>GIA</MA>\n<MA>gia</MA>";
  await p.el.input.handlers.input();

  const ctrlF = key("f", { ctrlKey: true });
  p.docHandlers.keydown(ctrlF);
  ok("Ctrl+F chan mac dinh, focus + chon san o tim",
    ctrlF.prevented && p.el["search-input"].focused && p.el["search-input"].selected);
  const cmdF = key("F", { metaKey: true });
  p.el["search-input"].focused = false;
  p.docHandlers.keydown(cmdF);
  ok("Cmd+F cung focus o tim", cmdF.prevented && p.el["search-input"].focused);

  p.el["search-input"].value = "gia";
  await p.el["search-input"].handlers.input();
  let found = marks(p.el.output);
  ok("go tim: dem 1/3 khong phan biet hoa thuong, to sang 3 cho",
    p.el["search-count"].textContent === "1/3" && found.length === 3 &&
    found[0].className.includes("current") && !found[1].className.includes("current"));
  ok("to mau the XML giu nguyen ben ngoai mark",
    p.el.output.textContent.includes("<MA>gia</MA>"));

  await p.el["search-input"].handlers.keydown(key("Enter"));
  ok("Enter sang ket qua 2/3", p.el["search-count"].textContent === "2/3" &&
    marks(p.el.output)[1].className.includes("current"));
  await p.el["search-next"].handlers.click();
  ok("bieu tuong xuong sang 3/3", p.el["search-count"].textContent === "3/3");
  await p.el["search-input"].handlers.keydown(key("Enter"));
  ok("Enter vong ve 1/3", p.el["search-count"].textContent === "1/3");
  await p.el["search-input"].handlers.keydown(key("Enter", { shiftKey: true }));
  ok("Shift+Enter vong nguoc ve 3/3", p.el["search-count"].textContent === "3/3");
  await p.el["search-prev"].handlers.click();
  ok("bieu tuong len ve 2/3", p.el["search-count"].textContent === "2/3");

  await p.el.copy.handlers.click();
  ok("copy khong dinh highlight, dung noi dung goc",
    p.state.clipboard === "<MA>gia</MA>\n<MA>GIA</MA>\n<MA>gia</MA>");

  p.el.input.value = "<MA>gia</MA>";
  await p.el.input.handlers.input();
  ok("noi dung doi tinh lai ket qua tim",
    p.el["search-count"].textContent === "1/1" && marks(p.el.output).length === 1);

  p.el["search-input"].value = "khong-co";
  await p.el["search-input"].handlers.input();
  ok("khong khop: 0/0, vien do, khoa len/xuong",
    p.el["search-count"].textContent === "0/0" &&
    p.el["search-bar"].classList.contains("no-match") &&
    p.el["search-prev"].disabled && p.el["search-next"].disabled &&
    marks(p.el.output).length === 0);

  p.el["search-input"].value = "gia";
  await p.el["search-input"].handlers.input();
  p.el.input.focused = false;
  await p.el["search-input"].handlers.keydown(key("Escape"));
  ok("Esc xoa tim/highlight, tra focus ve editor",
    p.el["search-input"].value === "" &&
    p.el["search-count"].textContent === "0/0" &&
    marks(p.el.output).length === 0 && p.el.input.focused);

  p.el["search-input"].value = "gia";
  await p.el["search-input"].handlers.input();
  await p.el["search-clear"].handlers.click();
  ok("bieu tuong xoa tim", p.el["search-input"].value === "" &&
    marks(p.el.output).length === 0);

  p.el.input.value = "a".repeat(20000);
  await p.el.input.handlers.input();
  p.el["search-input"].value = "a";
  await p.el["search-input"].handlers.input();
  ok("nhieu ket qua: dem cap 10000+, highlight cap 1000, khong treo",
    p.el["search-count"].textContent === "1/10.000+" &&
    marks(p.el.output).length === 1000);

  console.log("\n" + passed + " PASS, 0 FAIL (search-118)");
})().catch((e) => { console.error(e); process.exit(1); });
