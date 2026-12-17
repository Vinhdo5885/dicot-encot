"use strict";

// Pretty print ket qua decode: XML hop le thi thut le, JSON hop le thi indent 2.
// Nguyen tac an toan: chi doi khoang trang trinh bay; khong chac parse dung thi
// giu nguyen van ban goc. Khong dung DOM de tranh bien doi du lieu.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PrettyPrint = api;
})(typeof self !== "undefined" ? self : this, function () {
  const NAME_RE = /^[A-Za-z_][A-Za-z0-9_.:-]*$/;

  function prettyJson(text) {
    const trimmed = text.trim();
    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return null;
    try { JSON.parse(trimmed); } catch { return null; }
    // Dinh dang lai khoang trang, giu nguyen chuoi/so/token goc.
    let out = "";
    let indent = 0;
    let inString = false;
    let escaped = false;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (inString) {
        out += ch;
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') { inString = true; out += ch; continue; }
      if (ch === "{" || ch === "[") {
        const close = ch === "{" ? "}" : "]";
        let j = i + 1;
        while (j < trimmed.length && /\s/.test(trimmed[j])) j++;
        if (trimmed[j] === close) { out += ch + close; i = j; continue; }
        indent++;
        out += ch + "\n" + "  ".repeat(indent);
        continue;
      }
      if (ch === "}" || ch === "]") {
        indent--;
        if (indent < 0) return null;
        out += "\n" + "  ".repeat(indent) + ch;
        continue;
      }
      if (ch === ",") { out += ",\n" + "  ".repeat(indent); continue; }
      if (ch === ":") { out += ": "; continue; }
      if (/\s/.test(ch)) continue;
      out += ch;
    }
    return inString || indent !== 0 ? null : out;
  }

  // Tach XML thanh token, giu nguyen raw cua tung token. Tra null neu gap
  // cau truc khong chac chan (DOCTYPE co subset, comment hong, the hong...).
  function tokenizeXml(text) {
    const tokens = [];
    let i = 0;
    while (i < text.length) {
      if (text[i] !== "<") {
        const next = text.indexOf("<", i);
        const end = next === -1 ? text.length : next;
        const raw = text.slice(i, end);
        if (raw.includes("]]>")) return null;
        tokens.push({ kind: "text", raw });
        i = end;
        continue;
      }
      if (text.startsWith("<!--", i)) {
        const end = text.indexOf("-->", i + 4);
        if (end === -1) return null;
        const raw = text.slice(i, end + 3);
        if (raw.slice(4, -3).includes("--")) return null;
        tokens.push({ kind: "comment", raw });
        i = end + 3;
        continue;
      }
      if (text.startsWith("<![CDATA[", i)) {
        const end = text.indexOf("]]>", i + 9);
        if (end === -1) return null;
        tokens.push({ kind: "cdata", raw: text.slice(i, end + 3) });
        i = end + 3;
        continue;
      }
      if (text.startsWith("<?", i)) {
        const end = text.indexOf("?>", i + 2);
        if (end === -1) return null;
        const raw = text.slice(i, end + 2);
        const target = raw.slice(2).match(/^[A-Za-z_][A-Za-z0-9_.:-]*/);
        if (!target) return null;
        tokens.push({ kind: "pi", raw, name: target[0].toLowerCase() });
        i = end + 2;
        continue;
      }
      if (text.startsWith("<!", i)) {
        // Chi nhan DOCTYPE don gian khong internal subset; con lai giu nguyen.
        if (!/^<!DOCTYPE[\s>]/.test(text.slice(i, i + 10))) return null;
        let j = i + 2;
        let quote = null;
        while (j < text.length) {
          const ch = text[j];
          if (quote) { if (ch === quote) quote = null; }
          else if (ch === '"' || ch === "'") quote = ch;
          else if (ch === "[") return null;
          else if (ch === ">") break;
          j++;
        }
        if (j >= text.length) return null;
        tokens.push({ kind: "doctype", raw: text.slice(i, j + 1) });
        i = j + 1;
        continue;
      }
      // The mo/dong/tu dong: quet den > ngoai ngoac kep cua thuoc tinh.
      let j = i + 1;
      let quote = null;
      while (j < text.length) {
        const ch = text[j];
        if (quote) { if (ch === quote) quote = null; }
        else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === "<") return null;
        else if (ch === ">") break;
        j++;
      }
      if (j >= text.length || quote) return null;
      const raw = text.slice(i, j + 1);
      const closing = raw.startsWith("</");
      const selfClosing = !closing && /\/\s*>$/.test(raw);
      const nameMatch = raw.match(/^<\/?([^\s/>]+)/);
      if (!nameMatch || !NAME_RE.test(nameMatch[1])) return null;
      if (closing && !/^<\/[^\s/>]+\s*>$/.test(raw)) return null;
      if (!closing && !validAttributes(raw, nameMatch[1], selfClosing)) return null;
      tokens.push({
        kind: closing ? "close" : selfClosing ? "selfclose" : "open",
        raw, name: nameMatch[1]
      });
      i = j + 1;
    }
    return tokens;
  }

  function validAttributes(raw, name, selfClosing) {
    let rest = raw.slice(1 + name.length, selfClosing ? raw.lastIndexOf("/") : -1);
    const seen = new Set();
    while (rest.trim() !== "") {
      const m = rest.match(/^\s+([^\s=/>]+)\s*=\s*("[^"]*"|'[^']*')/);
      if (!m || !NAME_RE.test(m[1]) || seen.has(m[1])) return false;
      if (m[2].includes("<")) return false;
      seen.add(m[1]);
      rest = rest.slice(m[0].length);
    }
    return true;
  }

  // Dung cay; chi chap nhan dung mot root, the dong khop the mo.
  function parseXml(text) {
    const tokens = tokenizeXml(text);
    if (!tokens) return null;
    const rootNode = { kind: "document", children: [] };
    const stack = [rootNode];
    let rootCount = 0;
    for (const token of tokens) {
      const parent = stack[stack.length - 1];
      if (token.kind === "open" || token.kind === "selfclose") {
        const node = { kind: "element", name: token.name, openRaw: token.raw,
          closeRaw: null, selfClosing: token.kind === "selfclose", children: [] };
        parent.children.push(node);
        if (parent === rootNode) rootCount++;
        if (token.kind === "open") stack.push(node);
      } else if (token.kind === "close") {
        if (stack.length === 1 || parent.name !== token.name) return null;
        parent.closeRaw = token.raw;
        stack.pop();
      } else {
        if (parent === rootNode && token.kind === "cdata") return null;
        if (parent === rootNode && token.kind === "text" && token.raw.trim() !== "") return null;
        parent.children.push(token);
      }
    }
    if (stack.length !== 1 || rootCount !== 1) return null;
    // Khai bao XML neu co phai dung dau tien; DOCTYPE phai truoc root.
    const meaningful = rootNode.children.filter(
      (c) => !(c.kind === "text" && c.raw.trim() === ""));
    let seenRoot = false;
    for (let k = 0; k < meaningful.length; k++) {
      const c = meaningful[k];
      if (c.kind === "element") seenRoot = true;
      if (c.kind === "pi" && c.name === "xml" && k !== 0) return null;
      if (c.kind === "doctype" && seenRoot) return null;
    }
    return rootNode;
  }

  function renderNode(node, depth) {
    const pad = "  ".repeat(depth);
    if (node.kind !== "element") return pad + node.raw.trim();
    if (node.selfClosing) return pad + node.openRaw;
    const children = node.children;
    const hasText = children.some(
      (c) => (c.kind === "text" && c.raw.trim() !== "") || c.kind === "cdata");
    if (!children.length || hasText) {
      // Noi dung chu/hon hop/CDATA: giu nguyen phan trong tung ky tu.
      const inner = children.map((c) => c.kind === "element"
        ? renderInline(c) : c.raw).join("");
      return pad + node.openRaw + inner + node.closeRaw;
    }
    const inner = children
      .filter((c) => !(c.kind === "text" && c.raw.trim() === ""))
      .map((c) => renderNode(c, depth + 1)).join("\n");
    return pad + node.openRaw + "\n" + inner + "\n" + pad + node.closeRaw;
  }

  function renderInline(node) {
    if (node.selfClosing) return node.openRaw;
    const inner = node.children.map((c) => c.kind === "element"
      ? renderInline(c) : c.raw).join("");
    return node.openRaw + inner + node.closeRaw;
  }

  function prettyXml(text) {
    const trimmed = text.trim();
    if (!trimmed.startsWith("<")) return null;
    const doc = parseXml(trimmed);
    if (!doc) return null;
    return doc.children
      .filter((c) => !(c.kind === "text" && c.raw.trim() === ""))
      .map((c) => renderNode(c, 0)).join("\n");
  }

  function kind(text) {
    if (typeof text !== "string" || text.trim() === "") return null;
    if (prettyXml(text) !== null) return "xml";
    if (prettyJson(text) !== null) return "json";
    return null;
  }

  function pretty(text) {
    if (typeof text !== "string" || text === "") return text;
    return prettyJson(text) ?? prettyXml(text) ?? text;
  }

  return { pretty, prettyJson, prettyXml, kind };
});
