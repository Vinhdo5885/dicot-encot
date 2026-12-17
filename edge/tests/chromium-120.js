"use strict";
/* Test 1.0.20 ban Chromium (Chrome/Edge): manifest side_panel, bam bieu
   tuong mo side panel phai, fallback cua so, an Doi ben, huong dan cai.
   Node + mock chrome.*, du lieu gia, KHONG phai Chrome/Edge that.
   Chay: node tests/chromium-120.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const tick = () => new Promise((r) => setImmediate(r));
const man = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const guide = fs.readFileSync(path.join(root, "HUONG-DAN.txt"), "utf8");
const bgSrc = fs.readFileSync(path.join(root, "background.js"), "utf8");
const popupSrc = fs.readFileSync(path.join(root, "popup.js"), "utf8");
const popupCss = fs.readFileSync(path.join(root, "popup.css"), "utf8");
const isEdge = guide.includes("BẢN EDGE");
const label = isEdge ? "Edge" : "Chrome";
const page = isEdge ? "edge://extensions" : "chrome://extensions";
const store = isEdge ? "Edge Add-ons" : "Chrome Web Store";

ok("manifest MV3 1.0.20 side_panel popup.html, khong sidebar_action/gecko",
  man.manifest_version === 3 && man.version === "1.0.20" &&
  man.side_panel.default_path === "popup.html" &&
  !("sidebar_action" in man) && !("browser_specific_settings" in man));
ok("quyen contextMenus+storage+sidePanel, khong host/content script",
  JSON.stringify(man.permissions) === '["contextMenus","storage","sidePanel"]' &&
  !man.host_permissions && !man.content_scripts);
ok("background service_worker, action icon/title khong popup, min 114",
  man.background.service_worker === "background.js" && !man.background.scripts &&
  man.action.default_title === "Dicot & Encot" && !man.action.default_popup &&
  man.minimum_chrome_version === "114" &&
  ["16", "32", "48", "128"].every((s) =>
    man.icons[s] === "icons/icon" + s + ".png" &&
    man.action.default_icon[s] === "icons/icon" + s + ".png" &&
    fs.existsSync(path.join(root, man.icons[s]))));
ok("huong dan " + label + " Load unpacked, chua gui store, panel phai",
  guide.includes(page) && guide.includes("Developer mode") &&
  guide.includes("Load unpacked") && guide.includes("chưa gửi " + store) &&
  guide.includes("thanh bên phải") && guide.includes("Tô sáng tất cả"));
ok("code an Doi ben khi co sidePanel, CSS hidden that su an",
  popupSrc.includes("if (ext && ext.sidePanel)") &&
  popupSrc.includes("sideHelpOpen.hidden = true") &&
  popupCss.includes(".icon-button[hidden] { display: none; }"));
ok("background khong con sidebarAction Firefox",
  !bgSrc.includes("sidebarAction") && bgSrc.includes("setPanelBehavior") &&
  bgSrc.includes("openPanelOnActionClick: true") &&
  bgSrc.includes("ext.sidePanel.open({ windowId: tab.windowId })"));

function makeBackground(sidePanel) {
  const st = { windows: [], menus: [], behaviors: [], opens: [] };
  let actionClick;
  const session = {};
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto,
    chrome: {
      contextMenus: { async removeAll() {}, create(i) { st.menus.push(i); },
        onClicked: { addListener() {} } },
      runtime: { onInstalled: { addListener() {} }, onStartup: { addListener() {} },
        onMessage: { addListener() {} },
        getURL: (p) => "chrome-extension://x/" + p },
      storage: { session: {
        async get(k) { return k === null ? { ...session } : { [k]: session[k] }; },
        async set(d) { Object.assign(session, d); },
        async remove(k) { (Array.isArray(k) ? k : [k]).forEach((x) => delete session[x]); } } },
      windows: { async create(o) { st.windows.push(o); return { id: 7 }; },
        async get() { throw new Error("closed"); },
        async getCurrent() { return { width: 1600, height: 1000 }; },
        async update() {}, onRemoved: { addListener() {} } },
      action: { onClicked: { addListener(f) { actionClick = f; } },
        async setBadgeText() {}, async setTitle() {} },
      ...(sidePanel ? { sidePanel: typeof sidePanel === "function" ? sidePanel(st) : sidePanel } : {}) } };
  ctx.self = ctx;
  ctx.importScripts = (...files) => {
    for (const f of files)
      vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  };
  vm.createContext(ctx);
  vm.runInContext(bgSrc, ctx);
  return { st, click: (tab) => actionClick(tab) };
}

(async () => {
  let bg = makeBackground((st) => ({
    async setPanelBehavior(o) { st.behaviors.push(o); },
    async open(o) { st.opens.push(o); } }));
  ok("khoi dong dat openPanelOnActionClick",
    bg.st.behaviors.length >= 1 &&
    bg.st.behaviors[0].openPanelOnActionClick === true);
  bg.click({ windowId: 42 }); await tick();
  ok("handler mo sidePanel dung windowId, khong mo cua so",
    bg.st.opens.length === 1 && bg.st.opens[0].windowId === 42 &&
    bg.st.windows.length === 0);

  bg = makeBackground({
    async setPanelBehavior() { throw new Error("no behavior"); },
    async open() { throw new Error("no gesture"); } });
  bg.click({ windowId: 42 });
  await tick(); await tick(); await tick();
  ok("sidePanel.open loi fallback cua so chinh popup.html",
    bg.st.windows.length === 1 && bg.st.windows[0].url.endsWith("popup.html"));

  bg = makeBackground(null);
  bg.click({ windowId: 42 }); await tick(); await tick();
  ok("thieu sidePanel fallback cua so chinh",
    bg.st.windows.length === 1 && bg.st.windows[0].url.endsWith("popup.html"));

  bg = makeBackground((st) => ({
    async setPanelBehavior() {},
    async open(o) { st.opens.push(o); } }));
  bg.click(undefined); await tick(); await tick();
  ok("khong co tab/windowId fallback cua so, khong goi open sai",
    bg.st.opens.length === 0 && bg.st.windows.length === 1);


  // Popup Chromium: co chrome.sidePanel thi bieu tuong/hop Doi ben an han.
  const html = fs.readFileSync(path.join(root, "popup.html"), "utf8");
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const el = {};
  for (const id of ids) {
    const e = { id, value: id === "type" ? "auto" : id === "compare-type" ? "sha256" : "",
      hidden: ["candidates", "save-menu", "history-panel", "compare-box", "side-help"].includes(id),
      disabled: false, checked: false, children: [], handlers: {}, attrs: {}, className: "",
      scrollTop: 0, scrollLeft: 0, clientHeight: 300,
      classList: { _s: new Set(),
        toggle(c, v) { v ? this._s.add(c) : this._s.delete(c); },
        contains(c) { return this._s.has(c); } },
      addEventListener(ev, f) { this.handlers[ev] = f; },
      appendChild(c) { this.children.push(c); return c; },
      focus() {}, select() {}, setAttribute(k, v) { this.attrs[k] = v; },
      click() {}, remove() {}, contains() { return false; } };
    let own = "";
    Object.defineProperty(e, "textContent", {
      get() { return own + this.children.map((c) => c.textContent || "").join("\n"); },
      set(v) { own = String(v); if (v === "") this.children = []; } });
    el[id] = e;
  }
  const sess = { async get() { return {}; }, async set() {}, async remove() {} };
  const pctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto,
    URLSearchParams, URL, Blob, setTimeout, Intl,
    document: { getElementById: (id) => el[id], body: el.copy,
      createElement: (tag) => { const a = { tag, children: [], className: "",
        handlers: {}, appendChild(c) { this.children.push(c); return c; },
        addEventListener(ev, f) { this.handlers[ev] = f; }, click() {}, remove() {} };
        let own = "";
        Object.defineProperty(a, "textContent", {
          get() { return own + this.children.map((c) => c.textContent || "").join(""); },
          set(v) { own = String(v); if (v === "") this.children = []; } });
        return a; },
      createTextNode: (t) => ({ textContent: t }), addEventListener() {} },
    navigator: { clipboard: { async writeText() {} } },
    location: { search: "" },
    chrome: { runtime: { getURL: (x) => "chrome-extension://x/" + x },
      sidePanel: { async open() {}, async setPanelBehavior() {} },
      storage: { session: sess, local: sess, onChanged: { addListener() {} } } } };
  pctx.self = pctx; vm.createContext(pctx);
  for (const f of ["html-entities.js", "codec.js", "pretty.js", "popup.js"])
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), pctx);
  await tick();
  ok("popup Chromium an bieu tuong + hop Doi ben, thanh tim con",
    el["side-help-open"].hidden === true && el["side-help"].hidden === true &&
    el["search-highlight-all"].checked === true);

  console.log("\nchromium-120 (" + label + ", mock chrome.*, KHONG phai " +
    label + " that): " + passed + " PASS, 0 FAIL");
})().catch((e) => { console.error(e); process.exit(1); });
