"use strict";

// Giao diện chính đồng bộ bong bóng chat Quick Decode: một hàng biểu tượng,
// vùng mã hai chiều là vùng lớn nhất (dán/gõ mã vào, bấm biểu tượng ổ khóa
// Decode/Encode, kết quả thay thế tại chỗ). Editor là textarea trong suốt phủ trên lớp
// highlight + gutter số dòng, cuộn đồng bộ. Hash chọn qua dropdown Loại mã.
// Lịch sử mặc định TẮT không lưu nội dung; người dùng bật mới lưu local.
// Quick Decode chuột phải là result.html riêng, popup nhỏ 560×720.

const ext = (typeof browser !== "undefined" && browser.runtime) ? browser
  : (typeof chrome !== "undefined" ? chrome : null);

const type = document.getElementById("type");
const input = document.getElementById("input"); // editor hai chiều
const input2 = document.getElementById("input2");
const compareType = document.getElementById("compare-type");
const output = document.getElementById("output"); // lớp highlight dưới editor
const gutter = document.getElementById("gutter");
const counts = document.getElementById("counts-text");
const status = document.getElementById("status");
const statusWrap = document.getElementById("status-wrap");
const candidatesBox = document.getElementById("candidates");
const searchBar = document.getElementById("search-bar");
const searchInput = document.getElementById("search-input");
const searchCount = document.getElementById("search-count");
const searchPrev = document.getElementById("search-prev");
const searchNext = document.getElementById("search-next");
const searchClear = document.getElementById("search-clear");
const searchHighlightAll = document.getElementById("search-highlight-all");
const candidatesList = document.getElementById("candidates-list");
const modeButtons = {
  decode: document.getElementById("mode-decode"),
  encode: document.getElementById("mode-encode")
};
const actionButtons = ["copy", "save", "format"]
  .map((id) => document.getElementById(id));
const HASH_TYPES = ["md5", "sha1", "sha256", "sha384", "sha512"];
const numberFormat = new Intl.NumberFormat("vi-VN");
let mode = "decode"; // decode | encode; hash suy ra từ dropdown Loại mã
let hasResult = false;
// Tìm trong kết quả: đếm tối đa 10.000 chỗ khớp (hơn thì hiện dấu +),
// tô sáng tối đa 1.000 chỗ đầu để nội dung dài không treo giao diện;
// điều hướng vẫn đi qua mọi chỗ đã đếm.
const MAX_FIND_MATCHES = 10000;
const MAX_FIND_HIGHLIGHT = 1000;
let searchMatches = [];
let searchTotal = 0;
let searchTruncated = false;
let searchIndex = -1;

function isHashType() { return HASH_TYPES.includes(type.value); }

function showStatus(message, isError) {
  status.textContent = message;
  statusWrap.title = message;
  statusWrap.classList.toggle("error", Boolean(isError));
  statusWrap.classList.toggle("has-status", Boolean(message));
}
function hideCandidates() {
  candidatesBox.hidden = true;
  candidatesList.textContent = "";
}
function hashNote(kind) {
  return (kind === "md5" || kind === "sha1")
    ? " " + Codec.LABELS[kind] + " yếu, không dùng cho bảo mật; hash thường cũng không phải cách lưu mật khẩu."
    : " Hash thường không phải cách lưu mật khẩu.";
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

// Thêm một đoạn chữ (kèm lớp tô màu cú pháp) vào hàng, cắt theo các chỗ
// khớp tìm kiếm chồng lên đoạn: chỗ khớp bọc <mark> bằng text node thuần,
// giữ nguyên lớp cú pháp bên trong.
function appendSegment(parent, text, className, segmentStart, findState) {
  const segmentEnd = segmentStart + text.length;
  let pos = segmentStart;
  while (findState.index < findState.ranges.length &&
      findState.ranges[findState.index].end <= pos) findState.index++;
  let i = findState.index;
  while (i < findState.ranges.length && findState.ranges[i].start < segmentEnd) {
    const range = findState.ranges[i];
    const matchStart = Math.max(range.start, segmentStart);
    const matchEnd = Math.min(range.end, segmentEnd);
    if (matchStart > pos) {
      appendToken(parent, text.slice(pos - segmentStart, matchStart - segmentStart), className);
    }
    const mark = document.createElement("mark");
    mark.className = "find" + (range.matchIndex === searchIndex ? " current" : "");
    appendToken(mark, text.slice(matchStart - segmentStart, matchEnd - segmentStart), className);
    parent.appendChild(mark);
    pos = matchEnd;
    i++;
  }
  if (pos < segmentEnd) {
    appendToken(parent, text.slice(pos - segmentStart), className);
  }
}

// Tô màu thẻ XML / khóa JSON bằng text node thuần trên lớp dưới editor:
// dữ liệu không bao giờ được hiểu là HTML.
function renderHighlighted(text) {
  output.textContent = "";
  const whole = text.trimStart();
  const lines = text === "" ? [""] : text.split("\n");
  const findState = {
    index: 0,
    // Bật "Tô sáng tất cả": tô mọi chỗ khớp; tắt: chỉ chỗ đang chọn.
    ranges: searchHighlightAll.checked
      ? searchMatches.slice(0, MAX_FIND_HIGHLIGHT)
          .map((m, matchIndex) => ({ start: m.start, end: m.end, matchIndex }))
      : (searchIndex >= 0 && searchMatches[searchIndex]
          ? [{ start: searchMatches[searchIndex].start,
               end: searchMatches[searchIndex].end, matchIndex: searchIndex }]
          : [])
  };
  let lineStart = 0;
  lines.forEach((line) => {
    const row = document.createElement("div");
    row.className = "line";
    const segments = [];
    if (whole.startsWith("<")) {
      const tagPattern = /<!--.*?-->|<!\[CDATA\[.*?\]\]>|<\?.*?\?>|<![^>]*>|<\/?[A-Za-z_][\w:.-]*(?:\s+[^<>]*?)?\/?>/g;
      let last = 0;
      for (const match of line.matchAll(tagPattern)) {
        segments.push({ text: line.slice(last, match.index), className: "", start: lineStart + last });
        segments.push({ text: match[0], className: "tok-tag", start: lineStart + match.index });
        last = match.index + match[0].length;
      }
      segments.push({ text: line.slice(last), className: "", start: lineStart + last });
    } else if (whole.startsWith("{") || whole.startsWith("[")) {
      const keyPattern = /"(?:\\.|[^"\\])*"(?=\s*:)/g;
      let last = 0;
      for (const match of line.matchAll(keyPattern)) {
        segments.push({ text: line.slice(last, match.index), className: "", start: lineStart + last });
        segments.push({ text: match[0], className: "tok-key", start: lineStart + match.index });
        last = match.index + match[0].length;
      }
      segments.push({ text: line.slice(last), className: "", start: lineStart + last });
    } else {
      segments.push({ text: line, className: "", start: lineStart });
    }
    for (const segment of segments) {
      if (segment.text) appendSegment(row, segment.text, segment.className, segment.start, findState);
    }
    output.appendChild(row);
    lineStart += line.length + 1;
  });
  gutter.textContent = lines.map((_, i) => String(i + 1)).join("\n");
  syncScroll();
}

function syncScroll() {
  output.scrollTop = input.scrollTop;
  output.scrollLeft = input.scrollLeft;
  gutter.scrollTop = input.scrollTop;
}
input.addEventListener("scroll", syncScroll);

// Cập nhật highlight/đếm/nút theo nội dung editor hiện tại.
function refreshEditor(result) {
  const value = input.value;
  hasResult = Boolean(result) || value !== "";
  computeSearch();
  renderHighlighted(value);
  const lines = value === "" ? 0 : value.split("\n").length;
  counts.textContent = "Số dòng: " + numberFormat.format(lines) +
    " · Số ký tự: " + numberFormat.format(value.length);
  for (const button of actionButtons) button.disabled = !hasResult;
}

// Đặt kết quả thay thế tại chỗ trong editor hai chiều.
function setOutput(value, result) {
  input.value = value;
  refreshEditor(result);
}

function refreshMode() {
  const hash = isHashType();
  for (const [name, button] of Object.entries(modeButtons)) {
    const active = hash ? name === "decode" : name === mode;
    button.setAttribute("aria-pressed", String(active));
    button.classList.toggle("is-active", active);
  }
  // JWT chỉ giải mã, hash chỉ tạo: khóa biểu tượng Encode.
  modeButtons.encode.disabled = hash || type.value === "jwt";
  modeButtons.decode.title = hash ? "Tạo hash" : "Giải mã (Decode)";
  modeButtons.decode.setAttribute("aria-label", hash ? "Tạo hash" : "Giải mã (Decode)");
}

function setMode(next) {
  mode = next;
  // Hash: bấm ổ khóa mở là tạo hash, giữ nguyên loại hash đang chọn.
  // Encode bị khóa khi hash/JWT nên không tới được nhánh đổi loại này.
  if (isHashType() && next === "encode") type.value = "auto";
  refreshMode();
}

function showCandidates(candidates) {
  hideCandidates();
  for (const candidate of candidates) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "candidate";
    button.textContent = Codec.LABELS[candidate.type] + " — tin cậy " +
      candidate.confidence + " (" + candidate.score + "/100): " + candidate.reason;
    button.addEventListener("click", () => {
      const original = input.value;
      type.value = candidate.type;
      refreshMode();
      setOutput(candidate.type === "jwt" ? candidate.output
        : PrettyPrint.pretty(candidate.output), true);
      hideCandidates();
      showStatus("Đã giải mã theo lựa chọn của bạn: " + Codec.LABELS[candidate.type] + ".");
      recordHistory("decode", candidate.type, original, input.value);
    });
    candidatesList.appendChild(button);
  }
  candidatesBox.hidden = false;
}

async function run() {
  hideCandidates();
  const original = input.value;
  const direction = isHashType() ? "hash" : mode;
  try {
    if (type.value === "auto" && direction === "decode") {
      const result = await Codec.detectCandidates(original);
      if (result.status === "clear") {
        type.value = result.candidates[0].type;
        refreshMode();
        setOutput(type.value === "jwt" ? result.candidates[0].output
          : PrettyPrint.pretty(result.candidates[0].output), true);
        showStatus("Đã giải mã thành công! Tự nhận diện: " + Codec.LABELS[type.value] +
          " (tin cậy " + result.candidates[0].confidence + ", " +
          result.candidates[0].score + "/100).");
        recordHistory(direction, type.value, original, input.value);
      } else if (result.status === "ambiguous") {
        showCandidates(result.candidates);
        showStatus("Mã này mơ hồ. Chọn khả năng đúng ở trên, addon không tự đoán.");
      } else {
        throw new Error(original === ""
          ? "Chuỗi rỗng không có gì để tự nhận diện. Chọn loại mã cụ thể nếu muốn xử lý chuỗi rỗng."
          : "Chưa tự nhận diện được mã này. Chọn đúng loại mã rồi bấm biểu tượng Decode.");
      }
      return;
    }
    const converted = await Codec.convert(type.value, direction, original);
    setOutput(direction === "decode" && type.value !== "jwt"
      ? PrettyPrint.pretty(converted) : converted, true);
    if (direction === "hash") {
      showStatus((original === "" ? "Đã tạo hash của chuỗi rỗng." : "Đã tạo hash.") +
        hashNote(type.value));
    } else if (original === "" || input.value === "") {
      showStatus("Chuỗi rỗng: kết quả cũng là chuỗi rỗng.");
    } else {
      showStatus(direction === "encode" ? "Đã mã hóa thành công!" : "Đã giải mã thành công!");
    }
    recordHistory(direction, type.value, original, input.value);
  } catch (error) {
    showStatus(error.message, true);
    input.focus();
  }
}

for (const [name, button] of Object.entries(modeButtons)) {
  button.addEventListener("click", () => { setMode(name); return run(); });
}
type.addEventListener("change", refreshMode);
input.addEventListener("input", () => { hideCandidates(); refreshEditor(false); });

document.getElementById("compare").addEventListener("click", async () => {
  hideCandidates();
  const original = input.value;
  try {
    const result = await Codec.compareHash(compareType.value, original, input2.value);
    setOutput((result.same ? "GIỐNG NHAU" : "KHÁC NHAU") +
      " (" + Codec.LABELS[result.type] + ")\nNội dung 1: " + result.hashA +
      "\nNội dung 2: " + result.hashB, true);
    showStatus((result.same ? "Hai nội dung giống nhau." : "Hai nội dung khác nhau.") +
      " " + result.warning);
  } catch (error) {
    showStatus(error.message, true);
  }
});

async function copyResult() {
  if (input.value === "" && !hasResult) {
    showStatus("Chưa có kết quả để chép.", true);
    return;
  }
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("no clipboard");
    await navigator.clipboard.writeText(input.value);
    showStatus(input.value === "" ? "Đã chép chuỗi rỗng." : "Đã chép kết quả.");
  } catch {
    input.focus();
    input.select();
    showStatus("Đã chọn kết quả. Bấm Cmd+C hoặc Ctrl+C để chép.", true);
  }
}
document.getElementById("copy").addEventListener("click", copyResult);

// Menu Tải về: lưu đúng định dạng chọn.
const saveButton = document.getElementById("save");
const saveMenu = document.getElementById("save-menu");
function closeSaveMenu() {
  saveMenu.hidden = true;
  saveButton.setAttribute("aria-expanded", "false");
}
saveButton.addEventListener("click", () => {
  const open = saveMenu.hidden;
  saveMenu.hidden = !open;
  saveButton.setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", (event) => {
  if (!saveMenu.hidden && !saveMenu.contains(event.target) &&
      event.target !== saveButton && !saveButton.contains(event.target)) {
    closeSaveMenu();
  }
});

function saveAs(extension) {
  closeSaveMenu();
  if (input.value === "" && !hasResult) {
    showStatus("Chưa có kết quả để lưu.", true);
    return;
  }
  const mime = extension === "xml" ? "application/xml;charset=utf-8"
    : extension === "json" ? "application/json;charset=utf-8"
    : "text/plain;charset=utf-8";
  const url = URL.createObjectURL(new Blob([input.value], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "dicot-encot-ket-qua." + extension;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showStatus("Đã lưu file dicot-encot-ket-qua." + extension + ".");
}
document.getElementById("save-xml").addEventListener("click", () => saveAs("xml"));
document.getElementById("save-json").addEventListener("click", () => saveAs("json"));
document.getElementById("save-txt").addEventListener("click", () => saveAs("txt"));

// Đổi bên thanh bên chỉ có ở bản Firefox. Bản Chrome: side panel mặc
// định bên phải nên ẩn hẳn biểu tượng/hộp Đổi bên, không để nút chết hay
// hướng dẫn Firefox sai trình duyệt.
const sideHelp = document.getElementById("side-help");
const sideHelpOpen = document.getElementById("side-help-open");
if (ext && ext.sidePanel) {
  sideHelpOpen.hidden = true;
  sideHelp.hidden = true;
}
const sideHelpStatus = document.getElementById("side-help-status");
function setSideHelp(open) {
  sideHelp.hidden = !open;
  sideHelpOpen.setAttribute("aria-expanded", String(open));
  sideHelpOpen.classList.toggle("is-active", open);
}
sideHelpOpen.addEventListener("click", () => setSideHelp(sideHelp.hidden));
document.getElementById("side-help-close")
  .addEventListener("click", () => setSideHelp(false));
// Firefox chan addon mo about:config (trang dac quyen), nen chi chep san
// dia chi loc dung khoa de nguoi dung dan vao thanh dia chi + Enter.
async function copySideHelp(text, doneMessage) {
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      throw new Error("no clipboard");
    }
    await navigator.clipboard.writeText(text);
    sideHelpStatus.textContent = doneMessage;
  } catch {
    sideHelpStatus.textContent = "Chưa chép được, chép tay: " + text;
  }
}
document.getElementById("side-help-copy-address")
  .addEventListener("click", () => copySideHelp(
    "about:config?filter=sidebar.position_start",
    "Đã chép. Dán vào thanh địa chỉ Firefox rồi bấm Enter."));
document.getElementById("side-help-copy-key")
  .addEventListener("click", () => copySideHelp(
    "sidebar.position_start", "Đã chép khóa."));

const compareBox = document.getElementById("compare-box");
const compareOpenButton = document.getElementById("compare-open");
compareOpenButton.addEventListener("click", () => {
  const open = compareBox.hidden;
  compareBox.hidden = !open;
  compareOpenButton.setAttribute("aria-expanded", String(open));
  compareOpenButton.classList.toggle("is-active", open);
  if (open) input2.focus();
});

document.getElementById("format").addEventListener("click", () => {
  if (input.value === "") {
    showStatus("Chưa có kết quả để định dạng.", true);
    return;
  }
  const formatted = PrettyPrint.pretty(input.value);
  if (formatted === input.value) {
    const trimmed = input.value.trimStart();
    showStatus(trimmed.startsWith("<") || trimmed.startsWith("{") || trimmed.startsWith("[")
      ? "Kết quả đã ở dạng định dạng đẹp rồi."
      : "Kết quả không phải XML/JSON nên giữ nguyên.", false);
    return;
  }
  setOutput(formatted, true);
  showStatus("Đã định dạng kết quả.");
});

document.getElementById("clear").addEventListener("click", () => {
  input.value = "";
  input2.value = "";
  refreshEditor(false);
  hideCandidates();
  showStatus("");
  input.focus();
});

// Lịch sử: mặc định TẮT, không ghi nội dung vào storage. Chỉ khi người dùng
// bật công tắc mới lưu local trên máy này (tối đa 20 mục), có Xóa lịch sử.
const historyPanel = document.getElementById("history-panel");
const historyButton = document.getElementById("history");
const historyToggle = document.getElementById("history-toggle");
const historyStatus = document.getElementById("history-status");
const historyList = document.getElementById("history-list");
let historyEnabled = false;
let historyEntries = [];

function renderHistory() {
  historyToggle.checked = historyEnabled;
  historyStatus.textContent = historyEnabled
    ? "Lịch sử đang bật: chỉ lưu trên máy này, không gửi mạng."
    : "Lịch sử đang tắt, không lưu nội dung.";
  historyList.textContent = "";
  if (!historyEnabled) return;
  if (!historyEntries.length) {
    const empty = document.createElement("p");
    empty.textContent = "Chưa có mục lịch sử nào.";
    historyList.appendChild(empty);
    return;
  }
  historyEntries.forEach((entry) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "history-item";
    const when = new Intl.DateTimeFormat("vi-VN", {
      hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit"
    }).format(new Date(entry.at));
    button.textContent = when + " · " + entry.mode + " · " +
      (Codec.LABELS[entry.type] || entry.type) + " · " +
      String(entry.output || "").slice(0, 80);
    button.addEventListener("click", () => {
      if (entry.type) type.value = entry.type;
      if (entry.mode === "decode" || entry.mode === "encode") mode = entry.mode;
      refreshMode();
      setOutput(entry.output || "", true);
      showStatus("Đã mở lại mục lịch sử.");
    });
    historyList.appendChild(button);
  });
}

async function loadHistory() {
  if (!ext || !ext.storage || !ext.storage.local) { renderHistory(); return; }
  try {
    const data = await ext.storage.local.get(["historyEnabled", "historyEntries"]);
    historyEnabled = data.historyEnabled === true;
    historyEntries = historyEnabled && Array.isArray(data.historyEntries)
      ? data.historyEntries : [];
  } catch { historyEnabled = false; historyEntries = []; }
  renderHistory();
}

async function recordHistory(entryMode, entryType, entryInput, entryOutput) {
  if (!historyEnabled || !ext || !ext.storage || !ext.storage.local) return;
  historyEntries = [{ at: Date.now(), mode: entryMode, type: entryType,
    input: entryInput, output: entryOutput }, ...historyEntries].slice(0, 20);
  try {
    await ext.storage.local.set({ historyEntries });
  } catch { /* đầy quota: bỏ qua, không chặn xử lý */ }
  renderHistory();
}

historyButton.addEventListener("click", () => {
  const open = historyPanel.hidden;
  historyPanel.hidden = !open;
  historyButton.setAttribute("aria-expanded", String(open));
  historyButton.classList.toggle("is-active", open);
  if (open) loadHistory();
});
historyToggle.addEventListener("change", async () => {
  historyEnabled = historyToggle.checked;
  if (!historyEnabled) historyEntries = historyEntries; // giữ đến khi bấm Xóa
  if (ext && ext.storage && ext.storage.local) {
    try {
      await ext.storage.local.set(historyEnabled
        ? { historyEnabled: true, historyEntries }
        : { historyEnabled: false });
    } catch { /* bỏ qua */ }
  }
  renderHistory();
});
document.getElementById("history-clear").addEventListener("click", async () => {
  historyEntries = [];
  if (ext && ext.storage && ext.storage.local) {
    try { await ext.storage.local.remove("historyEntries"); } catch { /* bỏ qua */ }
  }
  renderHistory();
  historyStatus.textContent = historyEnabled
    ? "Đã xóa lịch sử. Lịch sử vẫn đang bật trên máy này."
    : "Đã xóa lịch sử. Lịch sử đang tắt, không lưu nội dung.";
});

// ---- Tìm trong kết quả (thanh ở đáy sidepanel, Ctrl+F) ----
function updateSearchUI() {
  const query = searchInput.value;
  searchCount.textContent = searchMatches.length
    ? (searchIndex + 1) + "/" + numberFormat.format(searchTotal) +
      (searchTruncated ? "+" : "")
    : "0/0";
  searchBar.classList.toggle("no-match", Boolean(query) && searchTotal === 0);
  searchPrev.disabled = !searchMatches.length;
  searchNext.disabled = !searchMatches.length;
  searchClear.disabled = !query;
}

function computeSearch() {
  const query = searchInput.value;
  searchMatches = [];
  searchTotal = 0;
  searchTruncated = false;
  if (query) {
    const haystack = input.value.toLowerCase();
    const needle = query.toLowerCase();
    let at = haystack.indexOf(needle);
    while (at !== -1) {
      searchTotal++;
      if (searchMatches.length < MAX_FIND_MATCHES) {
        searchMatches.push({ start: at, end: at + needle.length });
      }
      if (searchTotal >= MAX_FIND_MATCHES) { searchTruncated = true; break; }
      at = haystack.indexOf(needle, at + Math.max(1, needle.length));
    }
  }
  if (!searchMatches.length) searchIndex = -1;
  else if (searchIndex < 0) searchIndex = 0;
  else if (searchIndex >= searchMatches.length) searchIndex = searchMatches.length - 1;
  updateSearchUI();
}

function scrollToMatch() {
  if (searchIndex < 0 || !searchMatches[searchIndex]) return;
  const line = input.value.slice(0, searchMatches[searchIndex].start).split("\n").length - 1;
  const lineHeight = 22.5;
  const viewHeight = input.clientHeight || 400;
  input.scrollTop = Math.max(0, line * lineHeight - viewHeight / 3);
  syncScroll();
}

function gotoMatch(delta) {
  if (!searchMatches.length) return;
  searchIndex = (searchIndex + delta + searchMatches.length) % searchMatches.length;
  updateSearchUI();
  renderHighlighted(input.value);
  scrollToMatch();
}

function clearSearch(focusEditor) {
  searchInput.value = "";
  searchIndex = -1;
  computeSearch();
  renderHighlighted(input.value);
  if (focusEditor) input.focus();
}

searchInput.addEventListener("input", () => {
  searchIndex = 0;
  computeSearch();
  renderHighlighted(input.value);
  scrollToMatch();
});
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    gotoMatch(event.shiftKey ? -1 : 1);
  } else if (event.key === "Escape") {
    event.preventDefault();
    clearSearch(true);
  }
});
searchPrev.addEventListener("click", () => gotoMatch(-1));
searchNext.addEventListener("click", () => gotoMatch(1));
searchClear.addEventListener("click", () => clearSearch(true));
// Mặc định bật như thanh tìm Firefox; nhớ trong phiên mở panel, không lưu storage.
searchHighlightAll.checked = true;
searchHighlightAll.addEventListener("change", () => {
  renderHighlighted(input.value);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !sideHelp.hidden) {
    setSideHelp(false);
    return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.altKey &&
      String(event.key).toLowerCase() === "f") {
    event.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
});

refreshMode();
refreshEditor(false);
loadHistory();
input.focus();

// Mở từ Quick Decode: nhận nội dung qua session tạm TTL ngắn, đọc xong xóa
// ngay. Hai đường: tham số ?handoff=<id> và khóa "handoff:current" khi cửa
// sổ chính đang mở sẵn (background đưa lên trước, nghe storage.onChanged).
(function initHandoff() {
  if (!ext || !ext.storage || !ext.storage.session) return;

  function applyHandoff(handoff) {
    if (!handoff || typeof handoff.expiresAt !== "number" || handoff.expiresAt <= Date.now()) {
      showStatus("Nội dung chuyển sang đã hết hạn. Hãy chọn lại đoạn mã.", true);
      return;
    }
    if (handoff.type && handoff.type !== "auto") type.value = handoff.type;
    refreshMode();
    setOutput(typeof handoff.output === "string" && handoff.output !== ""
      ? handoff.output
      : (typeof handoff.input === "string" ? handoff.input : ""), true);
    showStatus("Đã mang nội dung từ Quick Decode sang. Xử lý tiếp ở đây.");
  }

  async function consume(key) {
    let data;
    try { data = await ext.storage.session.get(key); } catch { return false; }
    const handoff = data && data[key];
    if (!handoff) return false;
    try { await ext.storage.session.remove(key); } catch { /* TTL sẽ dọn */ }
    applyHandoff(handoff);
    return true;
  }

  (async () => {
    const id = new URLSearchParams(location.search).get("handoff");
    if (id) await consume("handoff:" + id);
    else await consume("handoff:current");
  })();

  if (ext.storage.onChanged) {
    ext.storage.onChanged.addListener((changes, area) => {
      if (area !== "session" || !changes["handoff:current"]) return;
      if (!changes["handoff:current"].newValue) return;
      consume("handoff:current");
    });
  }
})();
