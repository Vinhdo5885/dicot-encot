"use strict";
/* Test 1.0.20 thanh cuon Quick Decode luon hien, manh, bo tron: doc CSS that,
   du lieu gia. Khong phai Firefox/Chrome that. Chay: node tests/quick-114.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const css = fs.readFileSync(path.join(root, "result.css"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

ok("manifest 1.0.20 quyen Chromium",
  manifest.version === "1.0.20" &&
  JSON.stringify(manifest.permissions) === JSON.stringify(["contextMenus", "storage", "sidePanel"]));
ok("overflow scroll ca hai chieu: thanh cuon luon hien",
  /#result \{[^}]*overflow-x: scroll;[^}]*overflow-y: scroll/.test(css) &&
  !/#result \{[^}]*overflow-[xy]: auto/.test(css));
ok("Firefox: scrollbar-width thin + scrollbar-color",
  /#result \{[^}]*scrollbar-width: thin;[^}]*scrollbar-color: #b9c9dc transparent/.test(css));
ok("WebKit: thanh cuon 8px ca ngang doc",
  /#result::-webkit-scrollbar(, #candidates::-webkit-scrollbar)? \{ width: 8px; height: 8px; \}/.test(css));
ok("track trong suot bo tron, corner trong suot",
  /#result::-webkit-scrollbar-track(, #candidates::-webkit-scrollbar-track)? \{ background: transparent; border-radius: 999px; \}/.test(css) &&
  /#result::-webkit-scrollbar-corner(, #candidates::-webkit-scrollbar-corner)? \{ background: transparent; \}/.test(css));
ok("thumb xam xanh nhat bo 999px, hover dam hon",
  /#result::-webkit-scrollbar-thumb(, #candidates::-webkit-scrollbar-thumb)? \{[^}]*background: #b9c9dc;[^}]*border-radius: 999px/.test(css) &&
  /#result::-webkit-scrollbar-thumb:hover(, #candidates::-webkit-scrollbar-thumb:hover)? \{ background-color: #8fa9c4; \}/.test(css));
ok("cum Copy/Tai/Dong lui khoi thanh cuon doc (right 18px > 8px)",
  /\.result-actions \{[^}]*top: 8px;[^}]*right: 18px/.test(css));
ok("so dong sticky va ket qua co gian giu nguyen",
  /#result \.lineno \{[^}]*position: sticky;[^}]*left: 0/.test(css) &&
  /#result \{[^}]*height: 100%;[^}]*min-height: 0;[^}]*width: 100%/.test(css));
ok("khong transition: all", !css.includes("transition: all"));

console.log("\n" + passed + " PASS, 0 FAIL (quick-114)");
