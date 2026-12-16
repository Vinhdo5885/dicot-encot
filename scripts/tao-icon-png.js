"use strict";
// Tao lai 4 icon PNG cua Dicot & Encot tu assets/icons-base64.json (repo chi chua file chu).
// Chay tu goc repo: node scripts/tao-icon-png.js
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const root = path.join(__dirname, "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "assets", "icons-base64.json"), "utf8"));
const out = path.join(root, "dicot-encot", "icons");
fs.mkdirSync(out, { recursive: true });
for (const [name, item] of Object.entries(data)) {
  if (!/^icon(16|32|48|128)\.png$/.test(name)) throw new Error("Ten icon khong hop le: " + name);
  const buf = Buffer.from(item.base64, "base64");
  const hash = crypto.createHash("sha256").update(buf).digest("hex");
  if (hash !== item.sha256) throw new Error("SHA-256 khong khop cho " + name);
  fs.writeFileSync(path.join(out, name), buf);
  console.log(name + " " + buf.length + " byte sha256=" + hash);
}
