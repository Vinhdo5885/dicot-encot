"use strict";
/* Test 1.0.20 thanh ben Firefox: manifest sidebar_action, bam bieu tuong
   toggle/open, fallback cua so khi API thieu/loi, CSS hep, Quick Decode
   khong doi. Node + mock, du lieu gia. Chay: node tests/sidepanel-117.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const oldRoot = path.join(root, "..", "..", "dicot-encot-1.0.16", "dicot-encot");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const tick = () => new Promise((r) => setImmediate(r));
const man = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const css = fs.readFileSync(path.join(root, "popup.css"), "utf8");
const guide = fs.readFileSync(path.join(root, "HUONG-DAN.txt"), "utf8");

ok("manifest 1.0.20 sidebar_action popup.html du icon",
  man.version === "1.0.20" &&
  man.sidebar_action.default_title === "Dicot & Encot" &&
  man.sidebar_action.default_panel === "popup.html" &&
  man.sidebar_action.open_at_install === false &&
  ["16", "32", "48", "128"].every((s) =>
    man.sidebar_action.default_icon[s] === "icons/icon" + s + ".png" &&
    fs.existsSync(path.join(root, man.sidebar_action.default_icon[s]))));
ok("khong them quyen, khong side_panel/sidePanel Chrome trong ban Firefox",
  JSON.stringify(man.permissions) === '["contextMenus","storage"]' &&
  !("side_panel" in man) && !man.permissions.includes("sidePanel"));
ok("CSS thanh ben hep 460, toolbar khong vo, ket qua flex",
  css.includes("@media (max-width: 460px)") &&
  /\.toolbar \{[^}]*flex-wrap: nowrap/.test(css) &&
  /\.toolbar select[^{]*\{[^}]*min-width: 0/.test(css) &&
  /\.result-wrap \{[^}]*flex: 1 1 auto;[^}]*min-height: 0/.test(css) &&
  /\.panel \{[^}]*max-height: 45%/.test(css));
ok("huong dan mo panel, bam lai dong, chuyen sang phai mot lan",
  guide.includes("Move sidebar to the right") && guide.includes("Customize sidebar") /* 1.0.20 huong dan Firefox moi */ &&
  guide.includes("bấm lại biểu tượng để đóng") &&
  guide.includes("không cho addon tự ép thanh bên sang phải"));
ok("Quick Decode khong doi so 1.0.16",
  ["result.html", "result.css", "result.js"].every((f) =>
    fs.readFileSync(path.join(root, f), "utf8") ===
    fs.readFileSync(path.join(oldRoot, f), "utf8")));

function makeBackground(sidebarAction) {
  const st = { windows: [], menus: [], badge: null };
  let actionClick, menuClick;
  const session = {};
  const ctx = { console, TextEncoder, TextDecoder, atob, btoa, crypto,
    browser: {
      contextMenus: { async removeAll() {}, create(i) { st.menus.push(i); },
        onClicked: { addListener(f) { menuClick = f; } } },
      runtime: { onInstalled: { addListener() {} }, onStartup: { addListener() {} },
        onMessage: { addListener() {} },
        getURL: (p) => "moz-extension://x/" + p },
      storage: { session: {
        async get(k) { return k === null ? { ...session } : { [k]: session[k] }; },
        async set(d) { Object.assign(session, d); },
        async remove(k) { (Array.isArray(k) ? k : [k]).forEach((x) => delete session[x]); } } },
      windows: { async create(o) { st.windows.push(o); return { id: 7 }; },
        async get() { throw new Error("closed"); },
        async update() {}, onRemoved: { addListener() {} } },
      action: { onClicked: { addListener(f) { actionClick = f; } },
        async setBadgeText(o) { st.badge = o.text; }, async setTitle() {} },
      ...(sidebarAction ? { sidebarAction } : {}) } };
  ctx.self = ctx; vm.createContext(ctx);
  for (const f of man.background.scripts)
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx);
  return { st, actionClick: () => actionClick(), menuClick };
}

(async () => {
  let toggles = 0;
  let bg = makeBackground({ async toggle() { toggles++; } });
  bg.actionClick();
  ok("bam bieu tuong goi sidebarAction.toggle dong bo, khong mo cua so",
    toggles === 1 && bg.st.windows.length === 0);
  bg.actionClick(); await tick();
  ok("bam lai toggle tiep (dong/mo), van khong cua so",
    toggles === 2 && bg.st.windows.length === 0);

  let opens = 0;
  bg = makeBackground({ async open() { opens++; } });
  bg.actionClick(); await tick();
  ok("chi co open thi dung open", opens === 1 && bg.st.windows.length === 0);

  bg = makeBackground(null);
  bg.actionClick(); await tick(); await tick();
  ok("thieu sidebarAction fallback cua so chinh popup.html",
    bg.st.windows.length === 1 && bg.st.windows[0].url.endsWith("popup.html"));

  bg = makeBackground({ async toggle() { throw new Error("no gesture"); } });
  bg.actionClick(); await tick(); await tick(); await tick();
  ok("toggle reject fallback cua so chinh",
    bg.st.windows.length === 1 && bg.st.windows[0].url.endsWith("popup.html"));

  bg = makeBackground({ toggle() { throw new Error("sync fail"); } });
  bg.actionClick(); await tick(); await tick();
  ok("toggle nem loi dong bo fallback cua so chinh",
    bg.st.windows.length === 1 && bg.st.windows[0].url.endsWith("popup.html"));

  console.log("sidepanel-117:", passed, "PASS");
})().catch((e) => { console.error(e); process.exit(1); });
