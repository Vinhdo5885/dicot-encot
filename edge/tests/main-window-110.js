"use strict";
/* Test 1.0.20 cua so chinh lon bam anh Fluent + Quick Decode giu popup nho.
   Node + mock browser/chrome, du lieu gia. Khong phai Firefox/Chrome that.
   Chay: node tests/main-window-110.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const tick = () => new Promise((r) => setImmediate(r));

function loadBackground(kind, currentSize) {
  const state = { windows: [], updates: [], session: {}, nextId: 100,
    actionClick: null, message: null, removed: null, menus: [] };
  const sess = {
    async get(k) { return k === null ? { ...state.session } : { [k]: state.session[k] }; },
    async set(d) { Object.assign(state.session, d); },
    async remove(k) { (Array.isArray(k) ? k : [k]).forEach((x) => delete state.session[x]); }
  };
  const api = {
    runtime: {
      getURL: (x) => "ext://x/" + x,
      onInstalled: { addListener() {} },
      onStartup: { addListener() {} },
      onMessage: { addListener(fn) { state.message = fn; } }
    },
    contextMenus: {
      async removeAll() {}, create(o) { state.menus.push(o); },
      onClicked: { addListener() {} }
    },
    storage: { session: sess },
    action: {
      onClicked: { addListener(fn) { state.actionClick = fn; } },
      async setBadgeText() {}, async setTitle() {}
    },
    windows: {
      async getCurrent() { return currentSize; },
      async create(o) { const w = { id: state.nextId++, ...o }; state.windows.push(w); return w; },
      async get(id) {
        const w = state.windows.find((x) => x.id === id);
        if (!w) throw new Error("no window");
        return w;
      },
      async update(id, o) { state.updates.push({ id, ...o }); return { id }; },
      onRemoved: { addListener(fn) { state.removed = fn; } }
    }
  };
  const ctx = { console, crypto, setTimeout, TextEncoder, TextDecoder, atob, btoa };
  if (kind === "firefox") ctx.browser = api;
  else {
    ctx.chrome = api;
    ctx.importScripts = (...files) => files.forEach((f) =>
      vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx));
  }
  ctx.self = ctx;
  vm.createContext(ctx);
  if (kind === "firefox") {
    for (const f of ["html-entities.js", "codec.js", "pretty.js", "quick.js"])
      vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  }
  vm.runInContext(fs.readFileSync(path.join(root, "background.js"), "utf8"), ctx);
  return state;
}

function loadMain(local = {}) {
  const html = fs.readFileSync(path.join(root, "popup.html"), "utf8");
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const el = {};
  for (const id of ids) {
    const e = { id, value: id === "type" ? "auto" : id === "compare-type" ? "sha256" : "",
      hidden: ["candidates", "save-menu", "history-panel", "compare-box"].includes(id),
      disabled: false, checked: false, children: [], handlers: {}, attrs: {}, className: "",
      classList: { toggle(c, v) { this[c] = v; } },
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
      createElement: () => { const a = { children: [], className: "",
        appendChild(c) { this.children.push(c); return c; },
        addEventListener() {},
        click() { if (a.download) state.downloads.push(a.download); }, remove() {} };
        let own = "";
        Object.defineProperty(a, "textContent", {
          get() { return own + this.children.map((c) => c.textContent || "").join(""); },
          set(v) { own = String(v); if (v === "") this.children = []; } });
        return a; },
      createTextNode: (t) => ({ textContent: t }),
      addEventListener() {} },
    window: { getSelection: () => ({ removeAllRanges() {}, addRange() {} }) },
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
  const man = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const html = fs.readFileSync(path.join(root, "popup.html"), "utf8");
  const css = fs.readFileSync(path.join(root, "popup.css"), "utf8");
  const bg = fs.readFileSync(path.join(root, "background.js"), "utf8");
  const resultHtml = fs.readFileSync(path.join(root, "result.html"), "utf8");
  const resultCss = fs.readFileSync(path.join(root, "result.css"), "utf8");
  const resultJs = fs.readFileSync(path.join(root, "result.js"), "utf8");

  ok("manifest 1.0.20 khong default_popup, quyen Chromium",
    man.version === "1.0.20" && !("default_popup" in man.action) &&
    JSON.stringify(man.permissions) === '["contextMenus","storage","sidePanel"]');
  ok("header gon mot hang: logo 34, tieu de 19, khong phu de/song",
    html.includes('width="34" height="34"') && css.includes("font-size: 19px") &&
    !html.includes("Base64 Encoder / Decoder") && !html.includes("header-wave") &&
    !html.includes("An toàn") && html.includes("v1.0.20"));
  ok("hang cong cu bieu tuong: dropdown pill 36px, khong nut chu du",
    css.includes(".toolbar select") && css.includes("height: 36px") &&
    html.includes('aria-label="Giải mã (Decode)"') && html.includes('aria-label="Xóa sạch"') &&
    !html.includes("Decode ngay") && !html.includes("segmented"));
  ok("editor hai chieu overlay trong suot, placeholder dan ma, khong the nhap rieng",
    !html.includes("Nội dung nhập") && html.includes('id="input"') &&
    html.includes("Dán mã vào đây") && css.includes("color: transparent") &&
    css.includes("caret-color: var(--text)") && css.includes(".editor-wrap"));
  ok("ket qua lon nhat: so dong, 14.5px/1.55, xuong dong mem",
    css.includes(".result-wrap") && css.includes("font-size: 14.5px") &&
    css.includes("line-height: 1.55") && css.includes("white-space: pre-wrap") &&
    css.includes("flex: 1 1 auto"));
  ok("khong footer nut to/Copy trung, cum hover Copy/Tai/Dinh dang",
    !html.includes('id="copy-main"') && !html.includes("Lưu file") &&
    (html.match(/id="copy"/g) || []).length === 1 &&
    html.includes('aria-label="Tải kết quả về file"') &&
    html.includes('aria-label="Định dạng XML hoặc JSON"'));
  ok("khong footer, trang thai mot dong nho",
    !html.includes("footer-wave") && css.includes(".status-row") &&
    html.includes('id="status-wrap"') && html.includes('id="counts-text"'));
  ok("responsive 560, focus-visible, khong transition all, icon SVG",
    css.includes("@media (max-width: 560px)") &&
    css.includes(":focus-visible") && !css.includes("transition: all") &&
    !html.includes("🕐") && css.includes("overflow-x: hidden"));
  ok("Quick giu 560x720, chinh 1020x860 cap 92%",
    bg.includes("let width = 560;") && bg.includes("let height = 720;") &&
    bg.includes("let width = 1020;") && bg.includes("let height = 860;") &&
    (bg.match(/0\.92/g) || []).length >= 4);

  ok("Quick bong bong bo 22, dropdown pill, icon decode/encode",
    resultCss.includes("border-radius: 22px") &&
    resultCss.includes(".bubble::after") &&
    /\.toolbar select \{[^}]*border-radius: 999px/.test(resultCss) &&
    resultHtml.includes('aria-label="Giải mã"') &&
    resultHtml.includes('aria-label="Mã hóa"'));
  ok("Quick khong header/preview/chu Ket qua/footer, mau the giu nguyen",
    !resultHtml.includes("<header") && !resultHtml.includes("selected-preview") &&
    !resultHtml.includes(">Kết quả<") && !resultHtml.includes("<footer") &&
    resultCss.includes("--tag: #145fd7") && resultCss.includes("--tag-parent: #a51f2d") &&
    resultCss.includes("--value: #111827"));
  ok("Quick copy/download/dong hover goc ket qua, Esc dong",
    resultHtml.includes('id="copy"') && resultHtml.includes('id="download"') &&
    resultHtml.includes('id="close-x"') &&
    resultCss.includes(".result-wrap:hover .result-actions") &&
    resultCss.includes(".result-wrap:focus-within .result-actions") &&
    resultJs.includes('event.key === "Escape"'));
  ok("Quick ket qua grid 1fr scale theo khung",
    /grid-template-rows: auto auto minmax\(0, 1fr\)/.test(resultCss) &&
    /#result \{[^}]*height: 100%;[^}]*min-height: 0/.test(resultCss) &&
    resultHtml.includes('id="type"') && resultHtml.includes('id="decode"') &&
    resultHtml.includes('id="encode"'));

  for (const kind of ["firefox", "chrome"]) {
    const st = loadBackground(kind, { width: 1920, height: 1080 });
    await tick();
    ok(kind + " action.onClicked da dang ky", typeof st.actionClick === "function");
    st.actionClick(); await tick(); await tick();
    ok(kind + " bam bieu tuong mo cua so chinh 1020x860",
      st.windows.length === 1 && st.windows[0].width === 1020 &&
      st.windows[0].height === 860 && st.windows[0].type === "popup" &&
      /popup\.html$/.test(st.windows[0].url) && st.windows[0].focused === true);
    st.actionClick(); await tick(); await tick();
    ok(kind + " bam lai khong mo trung, dua len truoc",
      st.windows.length === 1 && st.updates.length === 1 &&
      st.updates[0].id === st.windows[0].id && st.updates[0].focused === true);
    // Mo ung dung tu Quick Decode khi cua so chinh dang mo
    const reply = await new Promise((resolve) => {
      const keep = st.message(
        { type: "open-main", handoff: { input: "R0lB", output: "<DEMO/>", type: "base64" } },
        {}, resolve);
      assert.strictEqual(keep, true);
    });
    await tick();
    ok(kind + " Mo ung dung focus cua so cu + handoff:current TTL",
      reply.ok === true && st.windows.length === 1 &&
      st.session["handoff:current"].input === "R0lB" &&
      st.session["handoff:current"].expiresAt > Date.now());
    // Dong cua so roi bam lai: mo cua so moi
    const oldId = st.windows[0].id;
    st.windows = st.windows.filter((w) => w.id !== oldId);
    st.removed(oldId); await tick();
    st.actionClick(); await tick(); await tick();
    ok(kind + " dong cua so xong bam lai mo cua so moi",
      st.windows.length === 1 && st.windows[0].id !== oldId);
  }

  const small = loadBackground("firefox", { width: 800, height: 700 });
  await tick();
  small.actionClick(); await tick(); await tick();
  ok("man hinh nho: cua so chinh cap 92% (736x644)",
    small.windows[0].width === 736 && small.windows[0].height === 644);


  /* Editor hai chieu + Hash dropdown + Lich su mac dinh tat */
  {
    const local = {};
    const p = loadMain(local); await tick(); await tick();
    ok("bieu tuong chi Decode/Encode, khong o Hash",
      !html.includes('id="mode-hash"') && html.includes('id="mode-decode"') &&
      html.includes('id="mode-encode"'));
    p.el.type.value = "base64"; p.el.input.value = "R0lB"; // dan ma truc tiep vao vung Ket qua
    await p.el.input.handlers.input();
    ok("editor go/dan cap nhat highlight + dem dong",
      p.el.output.textContent === "R0lB" &&
      p.el["counts-text"].textContent.includes("Số dòng: 1"));
    await p.el["mode-decode"].handlers.click(); await tick();
    ok("editor Decode thay the tai cho",
      p.el.input.value === "GIA" && p.el.output.textContent === "GIA");
    ok("Lich su mac dinh tat: khong ghi noi dung vao storage",
      !("historyEntries" in local) && local.historyEnabled !== true &&
      p.el["history-status"].textContent.includes("đang tắt"));
    p.el.type.value = "sha256"; p.el.input.value = "abc";
    await p.el.type.handlers.change();
    ok("chon hash trong dropdown: khoa mo tao hash, Encode khoa",
      p.el["mode-decode"].title === "Tạo hash" &&
      p.el["mode-decode"].attrs["aria-pressed"] === "true" &&
      p.el["mode-encode"].disabled === true);
    await p.el["mode-decode"].handlers.click(); await tick();
    ok("Hash ngay ra SHA-256 dung",
      p.el.input.value ===
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    // Bat lich su moi ghi, xoa sach
    p.el["history-toggle"].checked = true;
    await p.el["history-toggle"].handlers.change(); await tick();
    p.el.type.value = "base64"; await p.el.type.handlers.change();
    p.el.input.value = "R0lB"; await p.el["mode-decode"].handlers.click(); await tick(); await tick();
    ok("bat Lich su moi ghi local",
      local.historyEnabled === true && Array.isArray(local.historyEntries) &&
      local.historyEntries.length === 1 && local.historyEntries[0].output === "GIA");
    await p.el["history-clear"].handlers.click(); await tick();
    ok("Xoa lich su sach", !("historyEntries" in local));
    // Menu Luu file + So sanh hash
    p.el.input.value = "<DEMO><MA>001</MA></DEMO>"; await p.el.input.handlers.input();
    await p.el.save.handlers.click();
    ok("menu Tai ve mo ra", p.el["save-menu"].hidden === false);
    await p.el["save-xml"].handlers.click();
    ok("Luu .xml dung ten file", p.state.downloads.includes("dicot-encot-ket-qua.xml"));
    await p.el.save.handlers.click();
    await p.el["compare-open"].handlers.click();
    ok("bieu tuong So sanh hash mo panel", p.el["compare-box"].hidden === false);
  }

  console.log("\nTONG main-window-110 (mock/Node, KHONG phai Firefox that): " +
    passed + " PASS, 0 FAIL");
})().catch((e) => { console.error(e); process.exit(1); });
