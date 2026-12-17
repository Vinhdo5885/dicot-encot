"use strict";
/* Test bo cuc Quick Decode bong bong 1.0.20: doc HTML/CSS that, khong phai Firefox that.
   Chay: node tests/layout-108.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const html = fs.readFileSync(path.join(root, "result.html"), "utf8");
const css = fs.readFileSync(path.join(root, "result.css"), "utf8");
const bg = fs.readFileSync(path.join(root, "background.js"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
ok("manifest 1.0.20, Quick Decode bong bong khong version/header",
  manifest.version === "1.0.20" && !html.includes('class="version"') && !html.includes("<header"));
ok("mac dinh popup 560x720, tran 92% cua so hien tai",
  /let width = 560;/.test(bg) && /let height = 720;/.test(bg) &&
  /Math\.min\(width, Math\.floor\(current\.width \* 0\.92\)\)/.test(bg) &&
  /Math\.min\(height, Math\.floor\(current\.height \* 0\.92\)\)/.test(bg));
const order = ["type", "decode", "encode", "candidates", "result", "copy", "download", "close-x"]
  .map((id) => html.indexOf('id="' + id + '"'));
ok("thu tu dropdown/decode/encode/chip/ket qua/copy/download/dong",
  order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1])) &&
  html.includes('<label class="sr-only" for="type">Loại mã</label>'));
ok("toolbar mot hang, dropdown pill co gian, icon 36px",
  /\.toolbar \{[^}]*display: flex;[^}]*flex-wrap: nowrap;[^}]*gap: 6px;/s.test(css) &&
  /\.toolbar select \{[^}]*flex: 1 1 auto;[^}]*min-width: 0;[^}]*border-radius: 999px;/s.test(css) &&
  /\.icon-button \{[^}]*width: 36px;[^}]*height: 36px;/s.test(css));
ok("bong bong bo 22 padding 12, ket qua grid 1fr scale, cuon trong",
  /\.bubble \{[^}]*padding: 12px;[^}]*border-radius: 22px;/s.test(css) &&
  /#result \{[^}]*height: 100%;[^}]*min-height: 0;[^}]*white-space: pre;[^}]*overflow-x: scroll;[^}]*overflow-y: scroll;/s.test(css) &&
  !/#result \{[^}]*height: calc/.test(css));
ok("khong chieu rong co dinh gay tran ngang",
  !/(^|[^-])width:\s*(4[5-9]\d|[5-9]\d\d|\d{4,})px/m.test(css) &&
  /\* \{ box-sizing: border-box; \}/.test(css));
console.log("\nTONG layout-108 (Node, doc HTML/CSS that): " + passed + " PASS, 0 FAIL");
