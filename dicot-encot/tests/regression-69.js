"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const cryptoNode = require("node:crypto");

const root = path.join(__dirname, ".."); // hoi quy 69 ca cua 1.0.2, ky vong 1.0.20: menu 1 muc Giai ma tu nhan dien, phien ban 1.0.20, mock co TTL/html-entities
const Codec = require(path.join(root, "codec.js"));
let passed = 0;
function ok(name, condition) {
  assert.ok(condition, name);
  passed++;
  console.log("PASS", name);
}

function makeEl(id) {
  const el = { id, value: id === "type" ? "auto" : id === "compare-type" ? "sha256" : "",
    hidden: id === "candidates", disabled: false, children: [], handlers: {}, attrs: {},
    className: "", type: "",
    classList: { toggle(c, v) { this.error = v; } },
    addEventListener(e, f) { this.handlers[e] = f; },
    appendChild(c) { this.children.push(c); return c; },
    focus() {}, select() { this.selected = true; },
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    click() { this.clicked = true; if (this.handlers.click) return this.handlers.click(); },
    remove() { this.removed = true; } };
  let own = "";
  Object.defineProperty(el, "textContent", {
    get() { const parts = this.children.filter((c) => c.className !== "lineno")
        .map((c) => c.textContent || "");
        return own + (this.children.some((c) => c.className === "line")
          ? parts.join("\n") : parts.join("")); },
    set(v) { own = String(v); if (v === "") this.children = []; } });
  return el;
}
function popupDocument(el, state) {
  return { getElementById: (id) => el[id], body: makeEl("body"),
    createElement: () => makeEl(""),
    createTextNode: (t) => ({ textContent: t }),
    createRange: () => ({ selectNodeContents() { state.selected = true; } }),
    execCommand: () => false, addEventListener: (e, f) => { state.docClick = f; } };
}



(async () => {
  const text = "Xin chào Việt Nam! <A&B> 123";
  for (const type of ["base64", "url", "html", "unicode", "hex", "binary", "base32", "rot13"]) {
    const encoded = await Codec.convert(type, "encode", text);
    const decoded = await Codec.convert(type, "decode", encoded);
    // ROT13 chi doi chu cai Latin, van phai quay ve dung ban goc
    ok(type + " roundtrip tieng Viet", decoded === text);
  }

  for (const type of ["base64", "url", "html", "unicode", "hex", "binary", "base32"]) {
    const encoded = await Codec.convert(type, "encode", text);
    const detected = await Codec.detectAndDecode(encoded);
    ok("auto " + type + " -> " + detected.type, detected.output === text);
  }

  const b64 = (s) => Buffer.from(s).toString("base64url");
  const jwt = b64('{"alg":"HS256","typ":"JWT"}') + "." + b64('{"ten":"An","id":7}') + ".chu_ky";
  const jwtOut = await Codec.convert("jwt", "decode", jwt);
  ok("JWT decode", jwtOut.includes('"ten": "An"') && jwtOut.includes("không kiểm tra"));
  ok("auto JWT", (await Codec.detectAndDecode(jwt)).type === "jwt");

  const hashes = { md5: "md5", sha1: "sha1", sha256: "sha256", sha384: "sha384", sha512: "sha512" };
  for (const [type, algo] of Object.entries(hashes)) {
    const expected = cryptoNode.createHash(algo).update(text, "utf8").digest("hex");
    ok("hash " + type, await Codec.convert(type, "hash", text) === expected);
    ok("hash " + type + " abc", await Codec.convert(type, "hash", "abc") ===
      cryptoNode.createHash(algo).update("abc").digest("hex"));
  }
  await assert.rejects(() => Codec.convert("sha256", "decode", "abc"), /một chiều/);
  passed++; console.log("PASS hash khong decode nguoc");
  await assert.rejects(() => Codec.convert("base64", "decode", "!!!"), /Base64/);
  passed++; console.log("PASS Base64 sai bao loi");

  // --- Gia lap menu chuot phai (background.js) ---
  const menus = [];
  let installed, clicked, pending = null, pendingKey = "", windowCreated = null;
  const bg = {
    console, TextEncoder, TextDecoder, atob, btoa, crypto,
    chrome: {
      contextMenus: {
        async removeAll() { menus.length = 0; },
        create(item) { menus.push(item); },
        onClicked: { addListener(fn) { clicked = fn; } }
      },
      runtime: {
        onInstalled: { addListener(fn) { installed = fn; } },
        onStartup: { addListener() {} },
        getURL(p) { return "chrome-extension://x/" + p; }
      },
      storage: { session: { async set(data) { pending = Object.values(data)[0]; pendingKey = Object.keys(data)[0]; }, async get() { return {}; }, async remove() {} } },
      action: { setBadgeText() {}, setTitle() {} },
      windows: { async create(opts) { windowCreated = opts; } }
    }
  };
  bg.self = bg;
  bg.importScripts = (...files) => files.forEach((f) => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), bg));
  vm.createContext(bg);
  vm.runInContext(fs.readFileSync(path.join(root, "background.js"), "utf8"), bg);
  await installed();
  const top = menus.filter((m) => !m.parentId);
  ok("menu chuot phai chi 1 muc Decode", top.length === 1 && top[0].title === "Dicot & Encot — Giải mã nhanh" && top[0].contexts[0] === "selection");
  ok("menu Decode khong submenu", menus.length === 1 && !menus.some((m) => m.parentId));
  const selection = await Codec.convert("base64", "encode", text);
  await clicked({ menuItemId: "decode", selectionText: selection });
  ok("to den > Giai ma tu nhan dien Base64", pending.output === text && pending.type === "base64" && pending.input === selection && windowCreated.type === "popup" && /result\.html\?id=/.test(windowCreated.url));
  await clicked({ menuItemId: "decode", selectionText: await Codec.convert("hex", "encode", text) });
  ok("to den > Giai ma tu nhan dien Hex", pending.output === text && pending.type === "hex");

  // --- Gia lap o nhap va bam moi nut (popup.js) ---
  const html = fs.readFileSync(path.join(root, "popup.html"), "utf8");
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  ok("popup du o nhap/nut", ["type", "input", "output", "mode-decode", "mode-encode", "copy", "save", "format", "history", "clear", "status"].every((id) => ids.includes(id)));
  const elements = {};
  for (const id of ids) elements[id] = makeEl(id);
  let clipboard = "";
  const popup = {
    console, TextEncoder, TextDecoder, atob, btoa, crypto,
    URL, Blob, setTimeout,
    window: { getSelection: () => ({ removeAllRanges() {}, addRange() {} }) },
    document: popupDocument(elements, {}),
    navigator: { clipboard: { async writeText(v) { clipboard = v; } } },
    location: { search: "?id=test1" },
    URLSearchParams,
    chrome: { storage: { session: {
      async get(key) { if (key === "handoff:current") return {}; return { [key]: { type: "base64", input: selection, output: text, message: "Đã giải mã.", isError: false, expiresAt: Date.now() + 60000 } }; },
      async remove() {}
    } } }
  };
  popup.self = popup;
  vm.createContext(popup);
  vm.runInContext(fs.readFileSync(path.join(root, "html-entities.js"), "utf8"), popup);
  vm.runInContext(fs.readFileSync(path.join(root, "codec.js"), "utf8"), popup);
  vm.runInContext(fs.readFileSync(path.join(root, "pretty.js"), "utf8"), popup);
  vm.runInContext(fs.readFileSync(path.join(root, "popup.js"), "utf8"), popup);
  await new Promise((r) => setImmediate(r));
  ok("popup bieu tuong day du, khong nap ket qua chuot phai", elements.input.value === "" && elements.output.textContent === "");

  elements.type.value = "base64"; elements.input.value = text;
  await elements["mode-encode"].handlers.click();
  ok("nut Encode", elements.output.textContent === selection);
  /* editor hai chieu: ket qua nam ngay trong vung ma */
  ok("editor hai chieu ket qua tai cho", elements.input.value === selection && elements.output.textContent === selection);
  await elements["mode-decode"].handlers.click();
  ok("nut Decode", elements.output.textContent === text);
  await elements.copy.handlers.click();
  ok("nut Chep ket qua", clipboard === text);
  elements.type.value = "sha256"; elements.input.value = "abc";
  await elements.type.handlers.change(); await elements["mode-decode"].handlers.click();
  ok("Hash qua dropdown SHA-256", elements.type.value === "sha256" &&
    elements.output.textContent === cryptoNode.createHash("sha256").update("abc").digest("hex"));
  elements.type.value = "md5"; elements.input.value = "abc";
  await elements.type.handlers.change(); await elements["mode-decode"].handlers.click();
  ok("nut Hash MD5", elements.output.textContent === "900150983cd24fb0d6963f7d28e17f72");
  await elements.clear.handlers.click();
  ok("nut Xoa", elements.input.value === "" && elements.output.textContent === "");

  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  ok("manifest MV3 + contextMenus", manifest.manifest_version === 3 && manifest.permissions.includes("contextMenus") && manifest.background.service_worker === "background.js");
  for (const file of ["popup.html", "popup.css", "popup.js", "codec.js", "background.js",
    ...Object.values(manifest.icons)]) {
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
  passed++; console.log("PASS du file manifest tham chieu");
  const allCode = ["codec.js", "pretty.js", "popup.js", "background.js", "popup.html", "result.js", "result.html"].map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
  ok("khong gui mang", !/fetch\(|XMLHttpRequest|https?:\/\//.test(allCode));

  ok("nhan tieng Viet + bieu tuong Decode/Encode", html.includes('aria-label="Xóa sạch"') && html.includes('aria-label="Lịch sử"') && html.includes('aria-label="Giải mã (Decode)"'));
  ok("ten addon tieng Viet", manifest.name === "Dicot & Encot" && manifest.version === "1.0.20");

  // --- Hoi quy cac loi tu kiem tra 1.0.2 ---
  await assert.rejects(() => Codec.convert("base64", "decode", "=="), /Base64/);
  passed++; console.log("PASS Base64 chi dau = bao loi");
  await assert.rejects(() => Codec.convert("base32", "decode", "A"), /Base32/);
  passed++; console.log("PASS Base32 thieu ky tu bao loi");
  ok("HTML ten day du + &#X", await Codec.convert("html", "decode", "caf&eacute; &#X41; &Dstrok;") === "café A Đ");
  ok("URL dau + la khoang trang", await Codec.convert("url", "decode", "xin+ch%C3%A0o") === "xin chào");
  ok("Hex 0x tung byte", await Codec.convert("hex", "decode", "0x58, 0x69, 0x6e") === "Xin");
  ok("auto Hex 0x", (await Codec.detectAndDecode("0x58, 0x69, 0x6e")).output === "Xin");
  ok("Unicode chu hoa + emoji", await Codec.convert("unicode", "decode", "\\U0058\\u{1F510}") === "X\u{1F510}");
  const noneJwt = "Bearer " + b64('{"alg":"none"}') + "." + b64('{"a":1}') + ".";
  ok("JWT Bearer chu ky rong", (await Codec.convert("jwt", "decode", noneJwt)).includes('"a": 1'));
  ok("auto JWT Bearer", (await Codec.detectAndDecode(noneJwt)).type === "jwt");
  await assert.rejects(() => Codec.detectAndDecode("&foo;"), /Chưa tự nhận diện/);
  passed++; console.log("PASS auto khong nhan ma gia");
  const longText = ("Tiếng Việt 🔐 0123456789 ".repeat(400));
  for (const type of ["base64", "base32", "hex", "binary", "unicode", "html", "url"]) {
    const enc = await Codec.convert(type, "encode", longText);
    ok("van ban dai " + type, await Codec.convert(type, "decode", enc) === longText);
  }
  ok("MD5 van ban dai", await Codec.convert("md5", "hash", longText) ===
    cryptoNode.createHash("md5").update(longText, "utf8").digest("hex"));
  ok("khoa chuot phai rieng tung lan", pendingKey.startsWith("pending:") &&
    windowCreated.url.includes(encodeURIComponent(pendingKey.slice(8))));
  ok("popup co logo + ten Dicot", html.includes("Dicot &amp; Encot") && html.includes('src="icons/icon128.png"'));
  ok("cua so chinh bong bong dong bo, khong con popup 740x600", fs.readFileSync(path.join(root, "popup.css"), "utf8").includes("border-radius: 22px") && !fs.readFileSync(path.join(root, "popup.css"), "utf8").includes("width: 740px"));
  const icon = fs.readFileSync(path.join(root, "icons/icon128.png"));
  ok("icon logo 128 that", icon.length > 3000 && icon.readUInt32BE(16) === 128 && icon.readUInt32BE(20) === 128);


  console.log("\nTONG: " + passed + " PASS, 0 FAIL");
})().catch((error) => { console.error(error); process.exit(1); });
