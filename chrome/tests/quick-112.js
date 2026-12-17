"use strict";
/* Test Quick Decode bong bong scale theo khung (ke thua 1.1x).
   Node + doc file that, du lieu gia. Chay: node tests/quick-112.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const html = read("result.html"), css = read("result.css"),
  manifest = JSON.parse(read("manifest.json"));
ok("manifest 1.0.20 quyen Chromium", manifest.version === "1.0.20" &&
  JSON.stringify(manifest.permissions) === JSON.stringify(["contextMenus", "storage", "sidePanel"]));
ok("bong bong bo 22, duoi nho, padding 12 gap 10",
  /\.bubble \{[^}]*padding: 12px;[^}]*gap: 10px;[^}]*border-radius: 22px/.test(css) &&
  /\.bubble::after/.test(css));
ok("toolbar dropdown pill 36 + icon 36, vung bam toi thieu 32",
  /\.toolbar select \{[^}]*height: 36px;[^}]*border-radius: 999px/.test(css) &&
  /\.icon-button \{[^}]*width: 36px;[^}]*height: 36px;[^}]*min-width: 32px;[^}]*min-height: 32px/.test(css));
ok("grid 100dvh hang ket qua 1fr, ket qua height 100% min-height 0",
  /body \{[^}]*height: 100vh;[^}]*height: 100dvh/.test(css) &&
  /\.bubble \{[^}]*display: grid;[^}]*grid-template-rows: auto auto minmax\(0, 1fr\);[^}]*height: 100%;[^}]*min-height: 0/.test(css) &&
  /#result \{[^}]*height: 100%;[^}]*min-height: 0/.test(css));
ok("khong chieu cao calc co dinh cho ket qua",
  !/#result \{[^}]*height: calc/.test(css) && !/#result \{[^}]*max-height:/.test(css));
ok("ket qua cuon doc+ngang, so dong dinh trai, mau giu nguyen",
  /#result \{[^}]*overflow-x: scroll;[^}]*overflow-y: scroll/.test(css) &&
  /#result \.lineno \{[^}]*position: sticky/.test(css) &&
  css.includes("--tag-parent: #a51f2d") && css.includes("--tag: #145fd7"));
ok("hep 460px bong bong/toolbar thu nho khong chong",
  /@media \(max-width: 460px\)/.test(css) &&
  /\.bubble \{ padding: 10px; gap: 8px; border-radius: 20px; \}/.test(css) &&
  /\.toolbar \.icon-button \{ width: 34px; height: 34px; \}/.test(css));
console.log("\n" + passed + " PASS, 0 FAIL (quick-112)");
