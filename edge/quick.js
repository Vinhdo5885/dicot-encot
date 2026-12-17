"use strict";

// Nhận diện thông minh cho Quick Decode: mã đã biết (Codec), XML/JSON thuần,
// văn bản thường. Dùng chung cho background và trang kết quả để không lệch nhau.
// Không lưu trữ, không mạng; chỉ phân loại đoạn người dùng đã chọn.
(function (root, factory) {
  const api = factory(
    typeof module === "object" && module.exports ? require("./codec.js") : root.Codec,
    typeof module === "object" && module.exports ? require("./pretty.js") : root.PrettyPrint);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.QuickDetect = api;
})(typeof self !== "undefined" ? self : this, function (Codec, PrettyPrint) {
  const LABELS = {
    auto: "Tự nhận diện", base64: "Base64", base64url: "Base64URL",
    url: "URL — thành phần", urlfull: "URL — toàn bộ link", html: "HTML",
    unicode: "Unicode", hex: "Hex", binary: "Nhị phân", base32: "Base32",
    rot13: "ROT13", jwt: "JWT",
    "plain-xml": "XML thuần", "plain-json": "JSON thuần", text: "Văn bản thường"
  };

  function looksLikeText(input) {
    // Câu chữ tự nhiên: có khoảng trắng/dấu câu/chữ có dấu và có chữ cái.
    // Chuỗi ký hiệu trơ trọi kiểu "!!!" không phải văn bản thường.
    return /[A-Za-zÀ-ỹ]/.test(input) &&
      (/\s/.test(input.trim()) || /[^\x00-\x7F]/.test(input));
  }

  function contentSuffix(output) {
    const kind = PrettyPrint.kind(output);
    return kind === "xml" ? " chứa XML" : kind === "json" ? " chứa JSON" : "";
  }

  async function detect(input) {
    if (typeof input !== "string" || input.trim() === "") {
      return { status: "error", type: "auto", output: "", candidates: null,
        message: "Nội dung đã chọn đang trống. Hãy tô đen đoạn mã hoặc văn bản rồi thử lại." };
    }
    if (input.length > Codec.LIMITS.auto.decode) {
      return { status: "error", type: "auto", output: "", candidates: null,
        message: "Nội dung quá lớn cho Tự nhận diện (tối đa " +
          Codec.LIMITS.auto.decode.toLocaleString("vi-VN") +
          " ký tự). Hãy chọn đoạn ngắn hơn." };
    }
    const plainKind = PrettyPrint.kind(input);
    if (plainKind) {
      const type = "plain-" + plainKind;
      return { status: "clear", type, output: input, candidates: null,
        message: "Đã nhận diện: " + LABELS[type] };
    }
    const result = await Codec.detectCandidates(input);
    if (result.status === "clear") {
      const best = result.candidates[0];
      return { status: "clear", type: best.type, output: best.output, candidates: null,
        message: "Đã nhận diện: " + LABELS[best.type] + contentSuffix(best.output) +
          " · tin cậy " + best.confidence + " (" + best.score + "/100)" };
    }
    if (result.status === "ambiguous") {
      const candidates = result.candidates.slice();
      if (looksLikeText(input)) {
        candidates.push({ type: "text", output: input, score: 0,
          confidence: "thấp", reason: "giữ nguyên văn bản thường, không giải mã" });
      }
      return { status: "ambiguous", type: "auto", output: "", candidates,
        message: "Mã này mơ hồ — chọn khả năng đúng hoặc loại mã ở dropdown, addon không tự đoán." };
    }
    if (looksLikeText(input)) {
      return { status: "clear", type: "text", output: input, candidates: null,
        message: "Đã nhận diện: Văn bản thường (không phải mã, giữ nguyên văn)" };
    }
    return { status: "error", type: "auto", output: "", candidates: null,
      message: "Chưa tự nhận diện được mã này. Chọn loại mã ở dropdown để giải mã thủ công." };
  }

  // Loại dùng khi bấm Encode kết quả đang hiện: XML/JSON/văn bản thuần
  // mặc định mã hóa Base64; JWT không Encode.
  function encodeTypeFor(type) {
    if (!type || type === "jwt") return null;
    if (type === "plain-xml" || type === "plain-json" || type === "text") return "base64";
    return type;
  }

  return { detect, encodeTypeFor, LABELS };
});
