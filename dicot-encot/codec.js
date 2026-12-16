"use strict";

(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Codec = api;
})(typeof self !== "undefined" ? self : this, function (root) {
  const HTML_NAMED = (typeof module === "object" && module.exports)
    ? require("./html-entities.js") : root.HtmlEntities;

  // Giới hạn số ký tự đầu vào theo loại và chiều xử lý (BUG-06).
  // Binary/Unicode nở mạnh khi mã hóa nên giới hạn thấp hơn.
  const LIMITS = {
    base64:    { encode: 2097152, decode: 3145728 },
    base64url: { encode: 2097152, decode: 3145728 },
    url:       { encode: 1048576, decode: 3145728 },
    urlfull:   { encode: 1048576, decode: 3145728 },
    html:      { encode: 1048576, decode: 3145728 },
    unicode:   { encode: 524288,  decode: 3145728 },
    hex:       { encode: 1048576, decode: 3145728 },
    binary:    { encode: 262144,  decode: 2359296 },
    base32:    { encode: 1048576, decode: 2097152 },
    rot13:     { encode: 2097152, decode: 2097152 },
    jwt:       { encode: 100000,  decode: 100000 },
    auto:      { encode: 2359296, decode: 2359296 },
    md5:       { hash: 6291456 }, sha1: { hash: 6291456 },
    sha256:    { hash: 6291456 }, sha384: { hash: 6291456 },
    sha512:    { hash: 6291456 }
  };
  const LABELS = { base64: "Base64", base64url: "Base64URL", url: "URL thành phần",
    urlfull: "URL toàn bộ link", html: "HTML", unicode: "Unicode", hex: "Hex",
    binary: "Nhị phân", base32: "Base32", rot13: "ROT13", jwt: "JWT",
    auto: "Tự nhận diện", md5: "MD5", sha1: "SHA-1", sha256: "SHA-256",
    sha384: "SHA-384", sha512: "SHA-512" };

  function checkLimit(type, direction, input) {
    const table = LIMITS[type];
    if (!table) return;
    const limit = table[direction] || table.decode || table.hash;
    if (limit && input.length > limit) {
      throw new Error("Nội dung quá lớn cho " + (LABELS[type] || type) +
        ": tối đa " + new Intl.NumberFormat("vi-VN").format(limit) +
        " ký tự, bạn đang có " + new Intl.NumberFormat("vi-VN").format(input.length) +
        " ký tự. Hãy chia nhỏ nội dung.");
    }
  }

  function hasLoneSurrogate(text) {
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff) {
        const n = text.charCodeAt(i + 1);
        if (!(n >= 0xdc00 && n <= 0xdfff)) return true;
        i++;
      } else if (c >= 0xdc00 && c <= 0xdfff) return true;
    }
    return false;
  }
  function assertValidText(text) {
    if (hasLoneSurrogate(text)) {
      throw new Error("Nội dung có ký tự Unicode không hợp lệ (surrogate đơn lẻ). Kiểm tra lại mã đã dán.");
    }
    return text;
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder("utf-8", { fatal: true });

  function bytesToText(bytes) {
    try {
      return decoder.decode(bytes);
    } catch {
      throw new Error("Kết quả không phải chữ UTF-8 hợp lệ. Kiểm tra lại mã đã dán.");
    }
  }

  function bytesToBase64(bytes) {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  }

  function base64ToBytes(input, urlOnly) {
    let value = input.trim().replace(/\s+/g, "");
    if (urlOnly && /[+/]/.test(value)) {
      throw new Error("Mã Base64URL không hợp lệ: chỉ dùng chữ, số, - và _. Kiểm tra lại mã đã dán.");
    }
    value = value.replace(/-/g, "+").replace(/_/g, "/");
    if (!value || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) {
      throw new Error("Mã Base64 không hợp lệ. Kiểm tra lại mã đã dán.");
    }
    value = value.replace(/=+$/, "");
    if (!value) throw new Error("Mã Base64 không hợp lệ. Kiểm tra lại mã đã dán.");
    if (value.length % 4 === 1) throw new Error("Mã Base64 bị thiếu ký tự.");
    value += "=".repeat((4 - (value.length % 4)) % 4);
    let binary;
    try {
      binary = atob(value);
    } catch {
      throw new Error("Mã Base64 không hợp lệ. Kiểm tra lại mã đã dán.");
    }
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  }

  const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

  function encodeBase32(text) {
    const bytes = encoder.encode(text);
    let bits = 0;
    let value = 0;
    let output = "";
    for (const byte of bytes) {
      value = (value << 8) | byte;
      bits += 8;
      while (bits >= 5) {
        output += BASE32[(value >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }
    if (bits > 0) output += BASE32[(value << (5 - bits)) & 31];
    while (output.length % 8) output += "=";
    return output;
  }

  function decodeBase32(input) {
    const value = input.trim().toUpperCase().replace(/[\s-]+/g, "").replace(/=+$/, "");
    if (!value || [...value].some((char) => !BASE32.includes(char))) {
      throw new Error("Mã Base32 không hợp lệ. Kiểm tra lại mã đã dán.");
    }
    if ([1, 3, 6].includes(value.length % 8)) {
      throw new Error("Mã Base32 bị thiếu hoặc thừa ký tự.");
    }
    let bits = 0;
    let buffer = 0;
    const bytes = [];
    for (const char of value) {
      buffer = (buffer << 5) | BASE32.indexOf(char);
      bits += 5;
      if (bits >= 8) {
        bytes.push((buffer >>> (bits - 8)) & 255);
        bits -= 8;
      }
    }
    return bytesToText(new Uint8Array(bytes));
  }


  function encodeHtml(text) {
    return [...text].map((char) => {
      if (char === "&") return "&amp;";
      if (char === "<") return "&lt;";
      if (char === ">") return "&gt;";
      if (char === '"') return "&quot;";
      if (char === "'") return "&#39;";
      const code = char.codePointAt(0);
      return code > 127 ? "&#" + code + ";" : char;
    }).join("");
  }

  function decodeHtml(text) {
    return text.replace(/&(#x[0-9a-fA-F]+|#X[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]+);/g, (match, body) => {
      if (body[0] === "#") {
        const code = body[1] === "x" || body[1] === "X"
          ? parseInt(body.slice(2), 16)
          : parseInt(body.slice(1), 10);
        if (!Number.isInteger(code) || code < 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) {
          throw new Error("Mã HTML " + match + " không hợp lệ.");
        }
        return String.fromCodePoint(code);
      }
      return Object.prototype.hasOwnProperty.call(HTML_NAMED, body) ? HTML_NAMED[body] : match;
    });
  }

  function encodeUnicode(text) {
    return [...text].map((char) => {
      const code = char.codePointAt(0);
      if (code <= 0xffff) return "\\u" + code.toString(16).toUpperCase().padStart(4, "0");
      return "\\u{" + code.toString(16).toUpperCase() + "}";
    }).join("");
  }

  function decodeUnicode(text) {
    let found = false;
    const output = text.replace(/\\[uU]\{([0-9a-fA-F]+)\}|\\[uU]([0-9a-fA-F]{4})|\\[xX]([0-9a-fA-F]{2})/g,
      (match, braced, bmp, hex) => {
        found = true;
        const code = parseInt(braced || bmp || hex, 16);
        if (code > 0x10ffff) throw new Error("Mã Unicode " + match + " không hợp lệ.");
        return String.fromCodePoint(code);
      });
    if (!found) throw new Error("Không thấy mã dạng \\uXXXX. Kiểm tra lại nội dung đã dán.");
    return assertValidText(output);
  }

  function decodeHex(input) {
    const value = input.trim().replace(/0x/gi, "").replace(/[\s:,_-]+/g, "");
    if (!value || !/^[0-9a-fA-F]+$/.test(value) || value.length % 2) {
      throw new Error("Mã Hex không hợp lệ hoặc bị thiếu một ký tự.");
    }
    const bytes = new Uint8Array(value.length / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(value.slice(i * 2, i * 2 + 2), 16);
    return bytesToText(bytes);
  }

  function decodeBinary(input) {
    const value = input.trim().replace(/\s+/g, "");
    if (!value || !/^[01]+$/.test(value) || value.length % 8) {
      throw new Error("Mã nhị phân phải chỉ gồm 0 và 1, đủ nhóm 8 số.");
    }
    const bytes = new Uint8Array(value.length / 8);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(value.slice(i * 8, i * 8 + 8), 2);
    return bytesToText(bytes);
  }

  function rot13(text) {
    return text.replace(/[a-zA-Z]/g, (char) => {
      const base = char <= "Z" ? 65 : 97;
      return String.fromCharCode(base + ((char.charCodeAt(0) - base + 13) % 26));
    });
  }

  function decodeJwt(input) {
    const token = input.trim().replace(/^Bearer\s+/i, "");
    if (/\s/.test(token)) throw new Error("JWT có khoảng trắng ở giữa. Kiểm tra lại token đã dán.");
    const parts = token.split(".");
    if (parts.length !== 3 || !parts[0] || !parts[1]) {
      throw new Error("JWT phải có đúng 3 phần ngăn nhau bằng dấu chấm.");
    }
    const names = ["Header", "Payload", "chữ ký"];
    parts.forEach((part, i) => {
      if (!/^[A-Za-z0-9_-]*$/.test(part) || part.length % 4 === 1) {
        throw new Error("Phần " + names[i] + " của JWT không đúng định dạng Base64URL.");
      }
    });
    const readJson = (part, label) => {
      const text = bytesToText(base64ToBytes(part, true));
      try { return JSON.parse(text); }
      catch { throw new Error("Phần " + label + " của JWT không phải JSON hợp lệ."); }
    };
    const header = readJson(parts[0], "Header");
    const payload = readJson(parts[1], "Payload");
    const now = Math.floor(Date.now() / 1000);
    const fmt = (sec) => new Intl.DateTimeFormat("vi-VN",
      { dateStyle: "medium", timeStyle: "medium" }).format(new Date(sec * 1000));
    const times = [];
    if (typeof payload.exp === "number") times.push("exp: " + fmt(payload.exp) +
      (payload.exp <= now ? " (đã hết hạn theo giờ máy này)" : " (chưa hết hạn theo giờ máy này)"));
    if (typeof payload.nbf === "number") times.push("nbf: " + fmt(payload.nbf) +
      (payload.nbf > now ? " (chưa tới lúc dùng theo giờ máy này)" : " (đã tới lúc dùng theo giờ máy này)"));
    if (typeof payload.iat === "number") times.push("iat: " + fmt(payload.iat) + " (lúc cấp)");
    return "Header:\n" + JSON.stringify(header, null, 2) +
      "\n\nPayload:\n" + JSON.stringify(payload, null, 2) +
      "\n\nChữ ký: không kiểm tra" +
      (parts[2] ? " (chỉ kiểm tra đúng định dạng Base64URL, không xác minh mật mã)"
                : " (chữ ký rỗng; không xác minh mật mã)") +
      "\nCảnh báo: Payload có thể chứa thông tin nhạy cảm, đừng chia sẻ token." +
      "\nThời gian: " + (times.length ? times.join("; ") +
        ". Chỉ đối chiếu giờ máy này, không kết luận token còn dùng được."
        : "token không có exp/nbf/iat dạng số để đối chiếu.");
  }

  async function shaHash(algorithm, text) {
    const digest = await crypto.subtle.digest(algorithm, encoder.encode(text));
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  function md5(text) {
    const shifts = [
      7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
      5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
      4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
      6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
    ];
    const constants = Array.from({ length: 64 }, (_, i) =>
      Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);
    const source = encoder.encode(text);
    const bitLength = source.length * 8;
    const paddedLength = Math.ceil((source.length + 9) / 64) * 64;
    const bytes = new Uint8Array(paddedLength);
    bytes.set(source);
    bytes[source.length] = 0x80;
    const view = new DataView(bytes.buffer);
    view.setUint32(paddedLength - 8, bitLength >>> 0, true);
    view.setUint32(paddedLength - 4, Math.floor(bitLength / 4294967296) >>> 0, true);

    let a0 = 0x67452301;
    let b0 = 0xefcdab89;
    let c0 = 0x98badcfe;
    let d0 = 0x10325476;

    for (let offset = 0; offset < paddedLength; offset += 64) {
      const words = Array.from({ length: 16 }, (_, i) => view.getUint32(offset + i * 4, true));
      let a = a0;
      let b = b0;
      let c = c0;
      let d = d0;

      for (let i = 0; i < 64; i++) {
        let f;
        let g;
        if (i < 16) {
          f = (b & c) | (~b & d);
          g = i;
        } else if (i < 32) {
          f = (d & b) | (~d & c);
          g = (5 * i + 1) % 16;
        } else if (i < 48) {
          f = b ^ c ^ d;
          g = (3 * i + 5) % 16;
        } else {
          f = c ^ (b | ~d);
          g = (7 * i) % 16;
        }
        const sum = ((f >>> 0) + a + constants[i] + words[g]) >>> 0;
        const rotated = ((sum << shifts[i]) | (sum >>> (32 - shifts[i]))) >>> 0;
        a = d;
        d = c;
        c = b;
        b = (b + rotated) >>> 0;
      }

      a0 = (a0 + a) >>> 0;
      b0 = (b0 + b) >>> 0;
      c0 = (c0 + c) >>> 0;
      d0 = (d0 + d) >>> 0;
    }

    return [a0, b0, c0, d0].map((word) =>
      [0, 8, 16, 24].map((shift) => ((word >>> shift) & 255).toString(16).padStart(2, "0")).join("")
    ).join("");
  }

  function isReadable(text) {
    return text.length > 0 && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufffd]/.test(text);
  }

  // Tự nhận diện (BUG-02, BUG-03): chấm điểm từng khả năng, chỉ tự chọn khi
  // điểm cao nhất >= 80 và hơn khả năng thứ hai ít nhất 20 điểm. Còn lại trả
  // danh sách để người dùng chọn; chữ thường/mơ hồ không bị tự biến đổi.
  async function detectCandidates(input) {
    const value = input.trim();
    const found = [];
    async function tryType(type, score, reason, text) {
      try {
        const output = await convert(type, "decode", text === undefined ? value : text);
        if (isReadable(output) && output !== value) {
          found.push({ type, output, score, reason,
            confidence: score >= 80 ? "cao" : score >= 55 ? "vừa" : "thấp" });
        }
      } catch { /* khả năng này không đọc được */ }
    }
    if (!value) return { status: "none", candidates: [] };
    const bearer = value.replace(/^Bearer\s+(?=[A-Za-z0-9_-]+\.)/i, "");
    if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(bearer)) {
      await tryType("jwt", 95, "ba phần Base64URL ngăn bằng dấu chấm, Header và Payload là JSON");
    }
    if (/\\[uU](\{|[0-9a-fA-F]{4})|\\[xX][0-9a-fA-F]{2}/.test(value)) {
      await tryType("unicode", 90, "có mã dạng \\uXXXX");
    }
    const entity = value.match(/&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]+);/g) || [];
    if (entity.some((e) => e[1] === "#" ||
        Object.prototype.hasOwnProperty.call(HTML_NAMED, e.slice(1, -1)))) {
      await tryType("html", 90, "có thực thể HTML hợp lệ");
    }
    if (/%[0-9a-fA-F]{2}/.test(value)) {
      const mixed = /[A-Za-z0-9+/]{4,}={1,2}%/.test(value) || /\\[uU][0-9a-fA-F{]/.test(value);
      const full = /^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(value);
      await tryType(full ? "urlfull" : "url", mixed ? 45 : 90,
        mixed ? "có %XX nhưng cũng giống mã khác, có thể bị trộn định dạng"
              : full ? "là link đầy đủ và có mã %XX" : "có mã %XX");
    }
    const noSpace = !/\s/.test(value);
    if (/^[01\s]+$/.test(value)) {
      const compact = value.replace(/\s+/g, "");
      if (compact.length % 8 === 0) {
        await tryType("binary", compact.length >= 16 ? 90 : 55,
          "chỉ gồm 0 và 1, đủ nhóm 8 số");
      }
    }
    if (/^(0x[0-9a-fA-F]{2}[\s:,_-]*)+$/i.test(value)) {
      await tryType("hex", 90, "từng byte bắt đầu bằng 0x");
    } else if (/^([0-9a-fA-F]{2}[\s:,_-]+)+[0-9a-fA-F]{2}$/.test(value)) {
      await tryType("hex", 85, "các cặp Hex ngăn cách rõ ràng");
    } else if (noSpace && /^[0-9a-fA-F]+$/.test(value) && value.length % 2 === 0) {
      await tryType("hex", value.length >= 8 ? 85 : 45,
        value.length >= 8 ? "chỉ gồm ký tự Hex và đọc ra chữ"
                          : "ngắn, cũng có thể là số hoặc chữ thường");
    }
    if (noSpace && /^[A-Z2-7]+={1,6}$/.test(value) && value.length % 8 === 0) {
      await tryType("base32", 90, "bảng chữ Base32 và có dấu = đúng nhóm 8");
    } else if (noSpace && /^[A-Z2-7]+$/.test(value) && value.length >= 8) {
      await tryType("base32", value.length % 8 === 0 ? 82 : 60,
        "chỉ gồm bảng chữ Base32");
    }
    if (noSpace && /^[A-Za-z0-9+/_-]+={0,2}$/.test(value) && value.length >= 4) {
      const urlSafe = /[-_]/.test(value);
      const padded = /=$/.test(value) && value.length % 4 === 0;
      const score = padded && value.length >= 8 ? 88
        : value.length >= 12 ? 85 : value.length >= 8 ? 65 : 50;
      await tryType(urlSafe ? "base64url" : "base64", score,
        score >= 80 ? "đúng bảng chữ và độ dài, đọc ra chữ"
                    : "ngắn, cũng có thể là chữ thường");
    }
    if (/^[A-Za-z][A-Za-z .,'!?-]*$/.test(value) && (value.match(/[A-Za-z]/g) || []).length >= 2) {
      await tryType("rot13", 20, "chữ Latin thường; ROT13 chỉ là khả năng thấp, không tự chọn");
    }
    const best = {};
    for (const c of found) if (!best[c.type] || c.score > best[c.type].score) best[c.type] = c;
    const candidates = Object.values(best).sort((a, b) => b.score - a.score);
    if (!candidates.length) return { status: "none", candidates };
    const clear = candidates[0].score >= 80 &&
      (candidates.length === 1 || candidates[0].score - candidates[1].score >= 20);
    return { status: clear ? "clear" : "ambiguous", candidates };
  }

  async function detectAndDecode(input) {
    const result = await detectCandidates(input);
    if (result.status === "clear") {
      return { type: result.candidates[0].type, output: result.candidates[0].output,
        candidates: result.candidates };
    }
    if (result.status === "ambiguous") {
      const error = new Error("Mã này mơ hồ, có thể là " +
        result.candidates.map((c) => LABELS[c.type]).join(" hoặc ") +
        ". Hãy chọn khả năng đúng, addon không tự đoán.");
      error.candidates = result.candidates;
      error.ambiguous = true;
      throw error;
    }
    throw new Error("Chưa tự nhận diện được mã này. Chọn đúng loại mã rồi bấm Giải mã.");
  }

  async function convert(type, direction, input) {
    if (typeof input !== "string") throw new Error("Nội dung không hợp lệ.");
    checkLimit(type, direction, input);
    assertValidText(input);
    const hashAlgorithms = {
      md5: "MD5", sha1: "SHA-1", sha256: "SHA-256", sha384: "SHA-384", sha512: "SHA-512"
    };
    if (Object.prototype.hasOwnProperty.call(hashAlgorithms, type)) {
      if (direction === "decode") {
        throw new Error(hashAlgorithms[type] + " là hash một chiều, không giải mã ngược lại được.");
      }
      return type === "md5" ? md5(input) : shaHash(hashAlgorithms[type], input);
    }
    if (direction === "hash") throw new Error("Chọn MD5 hoặc SHA để tạo hash.");
    const encode = direction === "encode";
    if (input === "" && type !== "auto" && type !== "jwt" &&
        Object.prototype.hasOwnProperty.call(LIMITS, type)) return "";
    if (input === "" && type === "jwt") throw new Error("JWT rỗng. Dán token có đúng 3 phần ngăn nhau bằng dấu chấm.");
    if (input === "" && type === "auto") throw new Error("Chuỗi rỗng không có gì để tự nhận diện. Chọn loại mã cụ thể nếu muốn xử lý chuỗi rỗng.");

    switch (type) {
      case "auto":
        if (encode) throw new Error("Tự nhận diện chỉ dùng để giải mã. Chọn loại mã để mã hóa.");
        return (await detectAndDecode(input)).output;
      case "base64":
        return encode ? bytesToBase64(encoder.encode(input)) : bytesToText(base64ToBytes(input));
      case "base64url":
        return encode
          ? bytesToBase64(encoder.encode(input)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
          : bytesToText(base64ToBytes(input, true));
      case "url":
        try {
          return encode ? encodeURIComponent(input) : decodeURIComponent(input.trim().replace(/\+/g, " "));
        } catch {
          throw new Error("Mã URL không hợp lệ. Kiểm tra các đoạn bắt đầu bằng %.");
        }
      case "urlfull":
        try {
          return encode ? encodeURI(input) : decodeURI(input.trim());
        } catch {
          throw new Error("Link không hợp lệ. Kiểm tra các đoạn bắt đầu bằng %.");
        }
      case "html":
        return encode ? encodeHtml(input) : decodeHtml(input);
      case "unicode":
        return encode ? encodeUnicode(input) : decodeUnicode(input);
      case "hex":
        return encode
          ? [...encoder.encode(input)].map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join("")
          : decodeHex(input);
      case "binary":
        return encode
          ? [...encoder.encode(input)].map((b) => b.toString(2).padStart(8, "0")).join(" ")
          : decodeBinary(input);
      case "base32":
        return encode ? encodeBase32(input) : decodeBase32(input);
      case "rot13":
        return rot13(input);
      case "jwt":
        if (encode) throw new Error("JWT chỉ giải mã để xem. Addon không tạo chữ ký JWT.");
        return decodeJwt(input);
      default:
        throw new Error("Chưa chọn loại mã.");
    }
  }

  async function compareHash(type, first, second) {
    if (!["md5", "sha1", "sha256", "sha384", "sha512"].includes(type)) {
      throw new Error("Chọn loại hash để so sánh.");
    }
    const hashA = await convert(type, "hash", first);
    const hashB = await convert(type, "hash", second);
    return { type, same: hashA === hashB, hashA, hashB,
      warning: (type === "md5" || type === "sha1")
        ? LABELS[type] + " yếu và có va chạm đã biết; dùng SHA-256 trở lên cho việc quan trọng."
        : "Hash giống nhau là bằng chứng rất mạnh hai nội dung giống nhau, không phải chứng minh tuyệt đối." };
  }

  return { convert, detectAndDecode, detectCandidates, compareHash, LIMITS, LABELS };
});
