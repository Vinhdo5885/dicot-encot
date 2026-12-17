"use strict";
/* Test logo 58/85 ban 1.0.20: PNG that dung kich thuoc, manifest/header/favicon tro dung.
   Chay: node tests/icons-107.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }

const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
ok("manifest 1.0.20", manifest.version === "1.0.20");
for (const size of [16, 32, 48, 128]) {
  const rel = "icons/icon" + size + ".png";
  const buf = fs.readFileSync(path.join(root, rel));
  ok("PNG that " + size + "x" + size,
    buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
    buf.readUInt32BE(16) === size && buf.readUInt32BE(20) === size && buf.length > 500);
  ok("manifest icons " + size, manifest.icons[String(size)] === rel);
  ok("manifest action icon " + size, manifest.action.default_icon[String(size)] === rel);
}
const popup = fs.readFileSync(path.join(root, "popup.html"), "utf8");
const result = fs.readFileSync(path.join(root, "result.html"), "utf8");
ok("popup header gon logo 34x34 trang tri",
  popup.includes('<img src="icons/icon128.png" alt="" width="34" height="34">'));
ok("result bong bong khong header logo, chi favicon",
  !result.includes("<header") && !result.includes('width="35" height="35"'));
ok("popup favicon icon32", popup.includes('<link rel="icon" type="image/png" href="icons/icon32.png">'));
ok("result favicon icon32", result.includes('<link rel="icon" type="image/png" href="icons/icon32.png">'));
ok("popup hien version 1.0.20, Quick Decode bong bong khong version",
  popup.includes('<span class="version">v1.0.20</span>') &&
  !result.includes('class="version"'));
{
  const css = fs.readFileSync(path.join(root, "popup.css"), "utf8");
  ok("popup.css header img khong co gian",
    /header img \{[^}]*flex: 0 0 auto;[^}]*object-fit: cover;/s.test(css));
}
console.log("\nTONG icons-107 (Node, doc file that): " + passed + " PASS, 0 FAIL");
