"use strict";

// Quick Decode (chuột phải trong trình duyệt): bong bóng chat đơn giản gồm
// dropdown Tự nhận diện + biểu tượng Decode/Encode + kết quả số dòng/tô màu,
// Copy/Tải về/Đóng hiện khi rê chuột vào kết quả. Decode luôn từ đoạn gốc đã
// tô đen; Encode mã hóa kết quả đang hiện (XML/JSON/văn bản thuần mặc định
// Base64, JWT khóa Encode).
// Dữ liệu chỉ ở session tạm TTL 2 phút, không lưu lịch sử, không gửi mạng.

// Firefox dùng browser.* (Promise); Chrome MV3 dùng chrome.* (Promise).
const ext = (typeof browser !== "undefined" && browser.runtime) ? browser
  : (typeof chrome !== "undefined" ? chrome : null);

const LABELS = QuickDetect.LABELS;
const HANDOFF_TTL_MS = 2 * 60 * 1000;

const typeSelect = document.getElementById("type");
const decodeButton = document.getElementById("decode");
const encodeButton = document.getElementById("encode");
const result = document.getElementById("result");
const status = document.getElementById("status");
const copyButton = document.getElementById("copy");
const downloadButton = document.getElementById("download");
const closeXButton = document.getElementById("close-x");
const candidatesBox = document.getElementById("candidates");
const candidatesList = document.getElementById("candidates-list");
let hasResult = false;
let currentValue = "";
let currentType = null;
let originalInput = null;
let autoState = null; // { output, message, isError, candidates, type }
let toastTimer = null;

function showStatus(message, isError, sticky) {
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  status.textContent = message || "";
  status.classList.toggle("error", Boolean(isError));
  status.hidden = !message;
  if (message && !sticky) {
    toastTimer = setTimeout(() => { status.hidden = true; toastTimer = null; }, 2400);
  }
}

function effectiveType() {
  if (typeSelect.value !== "auto") return typeSelect.value;
  return currentType;
}

function refreshButtons() {
  const type = effectiveType();
  const encodeType = QuickDetect.encodeTypeFor(type);
  decodeButton.disabled = originalInput === null;
  copyButton.disabled = !hasResult || currentValue === "";
  downloadButton.disabled = !hasResult || currentValue === "";
  if (!hasResult) {
    encodeButton.disabled = true;
    encodeButton.title = "Chưa có kết quả để mã hóa";
  } else if (type === "jwt") {
    encodeButton.disabled = true;
    encodeButton.title = "JWT chỉ giải mã để xem, không tạo chữ ký";
  } else if (!encodeType) {
    encodeButton.disabled = true;
    encodeButton.title = "Chọn loại mã trước khi Encode";
  } else {
    encodeButton.disabled = false;
    encodeButton.title = "Mã hóa kết quả đang hiện theo " + (LABELS[encodeType] || encodeType);
  }
}

function appendToken(parent, text, className) {
  if (!text) return;
  if (!className) {
    parent.appendChild(document.createTextNode(text));
    return;
  }
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  parent.appendChild(span);
}

// Quy tắc màu XML: thẻ cha/nhóm có thẻ con = đỏ sẫm (nhấn mạnh nghiệp vụ),
// thẻ lá = xanh dương, giá trị = đen. Xác định theo từng lần xuất hiện bằng
// ngăn xếp thẻ trên toàn bộ văn bản, thẻ đóng lấy màu của thẻ mở tương ứng.
function xmlTagClasses(value) {
  const classes = new Map();
  const tagPattern = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<\/?[A-Za-z_][\w:.-]*(?:\s+[^<>]*?)?\/?>/g;
  const stack = [];
  for (const match of value.matchAll(tagPattern)) {
    const text = match[0];
    const nameMatch = text.match(/^<\/?([A-Za-z_][\w:.-]*)/);
    if (!nameMatch) { classes.set(match.index, "tok-tag"); continue; }
    const name = nameMatch[1];
    const isClosing = text.startsWith("</");
    const isSelfClosing = /\/>$/.test(text);
    if (isClosing) {
      let cls = "tok-tag";
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].name === name) {
          cls = stack[i].hasChild ? "tok-parent" : "tok-tag";
          classes.set(stack[i].index, cls);
          stack.length = i;
          break;
        }
      }
      classes.set(match.index, cls);
    } else {
      if (stack.length) stack[stack.length - 1].hasChild = true;
      if (isSelfClosing) classes.set(match.index, "tok-tag");
      else stack.push({ name, index: match.index, hasChild: false });
    }
  }
  for (const open of stack) classes.set(open.index, open.hasChild ? "tok-parent" : "tok-tag");
  return classes;
}

function renderLine(content, line, lineStart, tagClasses) {
  const kind = PrettyPrint.kind(currentValue);
  if (kind === "xml") {
    const tagPattern = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<\/?[A-Za-z_][\w:.-]*(?:\s+[^<>]*?)?\/?>/g;
    let last = 0;
    for (const match of line.matchAll(tagPattern)) {
      appendToken(content, line.slice(last, match.index), "");
      appendToken(content, match[0], tagClasses.get(lineStart + match.index) || "tok-tag");
      last = match.index + match[0].length;
    }
    appendToken(content, line.slice(last), "");
  } else if (kind === "json") {
    const keyPattern = /"(?:\\.|[^"\\])*"(?=\s*:)/g;
    let last = 0;
    for (const match of line.matchAll(keyPattern)) {
      appendToken(content, line.slice(last, match.index), "");
      appendToken(content, match[0], "tok-key");
      last = match.index + match[0].length;
    }
    appendToken(content, line.slice(last), "");
  } else {
    appendToken(content, line, "");
  }
}

function renderResult(value) {
  currentValue = value;
  result.textContent = "";
  const lines = value === "" ? [] : value.split("\n");
  const tagClasses = PrettyPrint.kind(value) === "xml" ? xmlTagClasses(value) : new Map();
  let lineStart = 0;
  lines.forEach((line, index) => {
    const row = document.createElement("div");
    row.className = "line";
    const number = document.createElement("span");
    number.className = "lineno";
    number.textContent = String(index + 1);
    const content = document.createElement("span");
    content.className = "line-content";
    renderLine(content, line, lineStart, tagClasses);
    lineStart += line.length + 1;
    row.appendChild(number);
    row.appendChild(content);
    result.appendChild(row);
  });
}

function setToolbarEnabled(enabled) {
  typeSelect.disabled = !enabled;
  if (!enabled) {
    decodeButton.disabled = true;
    encodeButton.disabled = true;
    copyButton.disabled = true;
    downloadButton.disabled = true;
  }
}

function hideCandidates() {
  candidatesBox.hidden = true;
  candidatesList.textContent = "";
}

function showError(message) {
  // Lỗi không có mã để xử lý tiếp (quota/hết hạn/không đọc được): một dòng
  // ngắn ngay trong bong bóng, khóa mọi nút trừ Đóng.
  hideCandidates();
  hasResult = false;
  currentType = null;
  renderResult("");
  result.textContent = message;
  result.classList.add("error");
  setToolbarEnabled(false);
  showStatus("", false);
  closeXButton.focus();
}

function showDecoded(output, metaText, type) {
  setToolbarEnabled(true);
  result.classList.remove("error");
  hideCandidates();
  currentType = type;
  // JWT/văn bản thường giữ nguyên; còn lại XML/JSON tự pretty print.
  renderResult(type === "jwt" || type === "text" ? output : PrettyPrint.pretty(output));
  hasResult = true;
  refreshButtons();
  showStatus("");
}

function showEncoded(output, metaText) {
  setToolbarEnabled(true);
  result.classList.remove("error");
  hideCandidates();
  renderResult(output); // dạng mã giữ nguyên, không pretty print
  hasResult = true;
  refreshButtons();
  showStatus("Đã mã hóa" + (metaText ? " (" + metaText + ")" : "") + ".");
}

function showProcessError(message, metaText) {
  // Lỗi ở thao tác đang chọn: hiện ngay trong bong bóng, không giữ kết quả cũ,
  // khóa Copy/Tải về/Encode để không dùng nhầm kết quả trước đó.
  setToolbarEnabled(true);
  hideCandidates();
  hasResult = false;
  renderResult("");
  result.textContent = message;
  result.classList.add("error");
  refreshButtons();
  showStatus("Đổi loại mã rồi thử lại.", true, true);
}

function showCandidates(candidates) {
  hideCandidates();
  for (const candidate of candidates) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "candidate";
    button.textContent = (LABELS[candidate.type] || candidate.type) +
      " · " + candidate.confidence;
    button.title = "Tin cậy " + candidate.confidence + " (" + candidate.score +
      "/100): " + candidate.reason;
    button.addEventListener("click", () => {
      if (candidate.type !== "text") typeSelect.value = candidate.type;
      showDecoded(candidate.output,
        "Đã nhận diện: " + (LABELS[candidate.type] || candidate.type), candidate.type);
    });
    candidatesList.appendChild(button);
  }
  candidatesBox.hidden = false;
}

function renderAuto() {
  if (!autoState) return;
  if (autoState.isError) {
    currentType = null;
    showProcessError(autoState.message, "Tự nhận diện");
    return;
  }
  if (autoState.candidates && autoState.candidates.length) {
    setToolbarEnabled(true);
    result.classList.remove("error");
    currentType = null;
    renderResult("");
    hasResult = false;
    refreshButtons();
    showCandidates(autoState.candidates);
    showStatus("Mã mơ hồ — chọn khả năng đúng.", false, true);
    return;
  }
  showDecoded(autoState.output || "", autoState.message, autoState.type);
}

async function decodeManual(type) {
  if (originalInput === null) return;
  try {
    const output = await Codec.convert(type, "decode", originalInput);
    showDecoded(output, "Đã nhận diện: " + (LABELS[type] || type) + " · chọn tay", type);
  } catch (error) {
    currentType = type;
    showProcessError(error.message, (LABELS[type] || type) + " · chọn tay");
  }
}

async function decodeAuto() {
  const detected = await QuickDetect.detect(originalInput);
  autoState = {
    output: detected.output, type: detected.type,
    isError: detected.status === "error",
    candidates: detected.candidates, message: detected.message
  };
  const autoOption = typeSelect.querySelector('option[value="auto"]');
  if (autoOption) {
    autoOption.textContent = (detected.status === "clear" && LABELS[detected.type])
      ? "Tự nhận diện (" + LABELS[detected.type] + ")"
      : "Tự nhận diện";
  }
  renderAuto();
}

async function decodeCurrent() {
  // Decode luôn từ đoạn mã gốc đã tô đen, kể cả sau khi đã Encode.
  if (originalInput === null) return;
  if (typeSelect.value === "auto") await decodeAuto();
  else await decodeManual(typeSelect.value);
}

async function encodeCurrent() {
  const type = effectiveType();
  const encodeType = QuickDetect.encodeTypeFor(type);
  if (!hasResult || !encodeType) { refreshButtons(); return; }
  try {
    const output = await Codec.convert(encodeType, "encode", currentValue);
    showEncoded(output, (LABELS[encodeType] || encodeType) + " · Encode");
  } catch (error) {
    showProcessError(error.message, (LABELS[encodeType] || encodeType) + " · Encode");
  }
}

typeSelect.addEventListener("change", () => { decodeCurrent(); });
decodeButton.addEventListener("click", () => { decodeCurrent(); });
encodeButton.addEventListener("click", () => { encodeCurrent(); });

copyButton.addEventListener("click", async () => {
  if (!hasResult || currentValue === "") {
    showStatus("Chưa có kết quả để chép.", true);
    return;
  }
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("no clipboard");
    await navigator.clipboard.writeText(currentValue);
    showStatus("Đã chép kết quả.");
  } catch {
    let selected = false;
    try {
      const range = document.createRange();
      range.selectNodeContents(result);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      selected = true;
    } catch { selected = false; }
    showStatus(selected
      ? "Đã chọn kết quả. Bấm Cmd+C hoặc Ctrl+C để chép."
      : "Không chép tự động được. Chọn kết quả rồi bấm Cmd+C hoặc Ctrl+C.", true);
  }
});

downloadButton.addEventListener("click", () => {
  if (!hasResult || currentValue === "") {
    showStatus("Chưa có kết quả để tải về.", true);
    return;
  }
  const kind = PrettyPrint.kind(currentValue);
  const extension = kind === "xml" ? "xml" : kind === "json" ? "json" : "txt";
  const mime = kind === "xml" ? "application/xml;charset=utf-8"
    : kind === "json" ? "application/json;charset=utf-8"
    : "text/plain;charset=utf-8";
  let url = null;
  try {
    const blob = new Blob([currentValue], { type: mime });
    url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dicot-encot-ket-qua." + extension;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showStatus("Đã tải file ." + extension + ".");
  } catch {
    showStatus("Không tải file được. Hãy chép kết quả rồi lưu thủ công.", true);
  } finally {
    if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
});

closeXButton.addEventListener("click", () => window.close());
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") window.close();
});

async function loadResult() {
  const params = new URLSearchParams(location.search);
  if (params.get("error") === "storage") {
    showError("Không lưu tạm được kết quả (có thể đoạn chọn quá lớn). Hãy chọn đoạn ngắn hơn.");
    return;
  }
  if (!ext || !ext.storage || !ext.storage.session) {
    showError("Không đọc được kết quả. Hãy chọn lại đoạn mã.");
    return;
  }
  const id = params.get("id");
  if (!id) {
    showError("Không có kết quả để hiện. Hãy tô đen đoạn mã rồi chuột phải, bấm Dicot & Encot — Giải mã nhanh.");
    return;
  }
  const key = "pending:" + id;
  let data;
  try {
    data = await ext.storage.session.get(key);
  } catch {
    showError("Không đọc được kết quả. Hãy chọn lại đoạn mã.");
    return;
  }
  const pending = data && data[key];
  try { await ext.storage.session.remove(key); } catch { /* TTL sẽ dọn */ }
  if (!pending) {
    showError("Kết quả không còn nữa. Hãy chọn lại đoạn mã.");
    return;
  }
  if (typeof pending.expiresAt !== "number" || pending.expiresAt <= Date.now()) {
    showError("Kết quả đã hết hạn (dữ liệu tạm chỉ giữ 2 phút). Hãy chọn lại đoạn mã.");
    return;
  }
  originalInput = typeof pending.input === "string" ? pending.input : null;
  autoState = {
    output: pending.output || "", message: pending.message,
    isError: Boolean(pending.isError), candidates: pending.candidates || null,
    type: pending.type
  };
  const autoOption = typeSelect.querySelector('option[value="auto"]');
  if (autoOption) {
    autoOption.textContent = (!autoState.isError && !autoState.candidates &&
      LABELS[autoState.type])
      ? "Tự nhận diện (" + LABELS[autoState.type] + ")"
      : "Tự nhận diện";
  }
  typeSelect.value = "auto";
  renderAuto();
  result.focus();
}

refreshButtons();
loadResult();
