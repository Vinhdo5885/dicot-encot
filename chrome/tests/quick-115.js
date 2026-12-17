"use strict";
/* Test 1.0.20: giu bieu tuong Quick Decode nhu 1.0.13/1.0.14 (khong nut chu),
   scroll dong bo toan addon. Doc HTML/CSS that, du lieu gia.
   Khong phai Firefox/Chrome that. Chay: node tests/quick-115.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
const resultHtml = fs.readFileSync(path.join(root, "result.html"), "utf8");
const resultCss = fs.readFileSync(path.join(root, "result.css"), "utf8");
const popupHtml = fs.readFileSync(path.join(root, "popup.html"), "utf8");
const popupCss = fs.readFileSync(path.join(root, "popup.css"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

ok("manifest 1.0.20 quyen Chromium",
  manifest.version === "1.0.20" &&
  JSON.stringify(manifest.permissions) === JSON.stringify(["contextMenus", "storage", "sidePanel"]));
ok("Quick Decode giu bieu tuong don doc, khong nut chu/pill",
  (resultHtml.match(/class="icon-button"/g) || []).length === 5 &&
  !resultHtml.includes("pill-button") &&
  !/<span>(Decode|Encode|Copy|Tải về)<\/span>/.test(resultHtml));
ok("dropdown Tu nhan dien + 2 o khoa giu nguyen",
  resultHtml.includes('<option value="auto">Tự nhận diện</option>') &&
  resultHtml.includes('id="decode"') && resultHtml.includes('id="encode"'));
ok("result.css: ket qua + candidates scroll luon hien",
  /#result \{[^}]*overflow-x: scroll;[^}]*overflow-y: scroll/.test(resultCss) &&
  /#candidates \{[^}]*overflow-y: scroll;[^}]*scrollbar-width: thin/.test(resultCss));
ok("result.css: webkit scrollbar dung chung result+candidates 8px bo tron",
  resultCss.includes("#result::-webkit-scrollbar, #candidates::-webkit-scrollbar { width: 8px; height: 8px; }") &&
  resultCss.includes("#result::-webkit-scrollbar-thumb, #candidates::-webkit-scrollbar-thumb {"));
ok("popup.css: editor/panel/input2 scroll luon hien dong bo",
  /#input \{[^}]*overflow-y: scroll;[^}]*overflow-x: hidden/.test(popupCss) &&
  /#input2 \{[^}]*overflow-y: scroll;[^}]*overflow-x: hidden/.test(popupCss) &&
  popupCss.includes("scrollbar-width: thin") &&
  popupCss.includes("scrollbar-color: #b9c9dc transparent"));
ok("popup.css: webkit 8px thumb bo 999px hover dam corner trong suot",
  popupCss.includes("#input::-webkit-scrollbar") &&
  popupCss.includes("width: 8px; height: 8px") &&
  popupCss.includes("border-radius: 999px") &&
  popupCss.includes("background-color: #8fa9c4") &&
  popupCss.includes("::-webkit-scrollbar-corner"));
ok("khong con overflow auto o vung noi dung hai file",
  !/overflow(-[xy])?: auto/.test(resultCss) && !/overflow(-[xy])?: auto/.test(popupCss));
ok("giao dien chinh bieu tuong dong bo, version v1.0.20",
  popupHtml.includes('<span class="version">v1.0.20</span>') &&
  !popupHtml.includes("Decode ngay") && !popupHtml.includes("Lưu file") &&
  popupHtml.includes('aria-label="Lịch sử"'));
ok("khong transition: all hai file",
  !resultCss.includes("transition: all") && !popupCss.includes("transition: all"));

console.log("\n" + passed + " PASS, 0 FAIL (quick-115)");
