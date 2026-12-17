"use strict";
/* Test Quick Decode bong bong (ke thua kiem mau 1.1x): kich thuoc, mau the,
   khong wrap gay the, icon/Esc. Node + doc file that, du lieu gia.
   Chay: node tests/quick-111.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const bg = read("background.js"), html = read("result.html"),
  css = read("result.css"), js = read("result.js"),
  manifest = JSON.parse(read("manifest.json"));
ok("manifest 1.0.20 quyen Chromium", manifest.version === "1.0.20" &&
  JSON.stringify(manifest.permissions) === JSON.stringify(["contextMenus", "storage", "sidePanel"]));
ok("popup mac dinh 560x720 cap 92%",
  bg.includes("let width = 560;") && bg.includes("let height = 720;") &&
  bg.includes("current.width * 0.92") && bg.includes("current.height * 0.92"));
ok("bong bong khong header/preview/chu Ket qua/so dong/footer",
  html.includes('class="bubble"') && !html.includes("<header") &&
  !html.includes("selected-preview") && !html.includes(">Kết quả<") &&
  !html.includes("Số dòng") && !html.includes("<footer"));
ok("dropdown pill + icon decode/encode/copy/download/dong aria",
  ['id="type"','id="decode"','id="encode"','id="copy"','id="download"','id="close-x"']
    .every((x) => html.includes(x)) &&
  html.includes('aria-label="Giải mã"') && html.includes('aria-label="Tải kết quả về"'));
ok("ket qua khong wrap gay the, cuon ngang, so dong dinh trai",
  /#result \{[^}]*white-space: pre;/.test(css) &&
  /#result \{[^}]*overflow-x: scroll/.test(css) &&
  !/#result \{[^}]*pre-wrap/.test(css) &&
  /#result \.lineno \{[^}]*position: sticky/.test(css));
ok("mau xanh the la, do the cha, den gia tri",
  css.includes("--tag: #145fd7") && css.includes("--tag-parent: #a51f2d") &&
  css.includes("--value: #111827"));
ok("hover/focus hien cum icon, cam ung hien mo, Esc dong",
  css.includes(".result-wrap:hover .result-actions") &&
  css.includes(".result-wrap:focus-within .result-actions") &&
  /@media \(hover: none\)/.test(css) && js.includes('event.key === "Escape"'));
const start = js.indexOf("function xmlTagClasses");
const end = js.indexOf("function renderLine");
const xmlTagClasses = eval("(" + js.slice(start, end).trim().replace(/^function xmlTagClasses/, "function") + ")");
const xml = "<NHOM>\n  <MA>TEST-001</MA>\n  <TRONG/>\n  <CON><LA>1</LA></CON>\n</NHOM>";
const classes = xmlTagClasses(xml);
const at = (needle, from) => classes.get(xml.indexOf(needle, from || 0));
ok("the cha NHOM do, the la MA xanh, the rong xanh",
  at("<NHOM>") === "tok-parent" && at("</NHOM>") === "tok-parent" &&
  at("<MA>") === "tok-tag" && at("</MA>") === "tok-tag" && at("<TRONG/>") === "tok-tag");
ok("the cha long nhau CON do, LA xanh",
  at("<CON>") === "tok-parent" && at("</CON>") === "tok-parent" &&
  at("<LA>") === "tok-tag" && at("</LA>") === "tok-tag");
console.log("\n" + passed + " PASS, 0 FAIL (quick-111)");
