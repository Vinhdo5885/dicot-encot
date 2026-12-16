"use strict";

const type = document.getElementById("type");
const input = document.getElementById("input");
const input2 = document.getElementById("input2");
const compareType = document.getElementById("compare-type");
const output = document.getElementById("output");
const status = document.getElementById("status");
const candidatesBox = document.getElementById("candidates");
const candidatesList = document.getElementById("candidates-list");
const HASH_TYPES = ["md5", "sha1", "sha256", "sha384", "sha512"];
let hasResult = false;

function showStatus(message, isError) {
  status.textContent = message;
  status.classList.toggle("error", Boolean(isError));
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

function showCandidates(candidates) {
  hideCandidates();
  for (const candidate of candidates) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "candidate";
    button.textContent = Codec.LABELS[candidate.type] + " — tin cậy " +
      candidate.confidence + " (" + candidate.score + "/100): " + candidate.reason;
    button.addEventListener("click", () => {
      type.value = candidate.type;
      output.value = candidate.output;
      hasResult = true;
      hideCandidates();
      showStatus("Đã giải mã theo lựa chọn của bạn: " + Codec.LABELS[candidate.type] + ".");
    });
    candidatesList.appendChild(button);
  }
  candidatesBox.hidden = false;
}

async function run(direction) {
  hideCandidates();
  if (direction === "hash" && !HASH_TYPES.includes(type.value)) type.value = "sha256";
  try {
    if (type.value === "auto" && direction === "decode") {
      const result = await Codec.detectCandidates(input.value);
      if (result.status === "clear") {
        type.value = result.candidates[0].type;
        output.value = result.candidates[0].output;
        hasResult = true;
        showStatus("Đã tự nhận diện: " + Codec.LABELS[type.value] + " (tin cậy " +
          result.candidates[0].confidence + ", " + result.candidates[0].score + "/100).");
      } else if (result.status === "ambiguous") {
        output.value = "";
        hasResult = false;
        showCandidates(result.candidates);
        showStatus("Mã này mơ hồ. Chọn khả năng đúng ở trên, addon không tự đoán.");
      } else {
        throw new Error(input.value === ""
          ? "Chuỗi rỗng không có gì để tự nhận diện. Chọn loại mã cụ thể nếu muốn xử lý chuỗi rỗng."
          : "Chưa tự nhận diện được mã này. Chọn đúng loại mã rồi bấm Giải mã.");
      }
      return;
    }
    output.value = await Codec.convert(type.value, direction, input.value);
    hasResult = true;
    if (HASH_TYPES.includes(type.value)) {
      showStatus((input.value === "" ? "Đã tạo hash của chuỗi rỗng." : "Đã tạo hash.") +
        hashNote(type.value));
    } else if (input.value === "" || output.value === "") {
      showStatus("Chuỗi rỗng: kết quả cũng là chuỗi rỗng.");
    } else {
      showStatus(direction === "encode" ? "Đã mã hóa." : "Đã giải mã.");
    }
  } catch (error) {
    output.value = "";
    hasResult = false;
    showStatus(error.message, true);
    input.focus();
  }
}

document.getElementById("encode").addEventListener("click", () => run("encode"));
document.getElementById("decode").addEventListener("click", () => run("decode"));
document.getElementById("hash").addEventListener("click", () => run("hash"));

document.getElementById("compare").addEventListener("click", async () => {
  hideCandidates();
  try {
    const result = await Codec.compareHash(compareType.value, input.value, input2.value);
    output.value = (result.same ? "GIỐNG NHAU" : "KHÁC NHAU") +
      " (" + Codec.LABELS[result.type] + ")\nNội dung 1: " + result.hashA +
      "\nNội dung 2: " + result.hashB;
    hasResult = true;
    showStatus((result.same ? "Hai nội dung giống nhau." : "Hai nội dung khác nhau.") +
      " " + result.warning);
  } catch (error) {
    output.value = "";
    hasResult = false;
    showStatus(error.message, true);
  }
});

document.getElementById("copy").addEventListener("click", async () => {
  if (!hasResult) {
    showStatus("Chưa có kết quả để chép.", true);
    return;
  }
  try {
    await navigator.clipboard.writeText(output.value);
    showStatus(output.value === "" ? "Đã chép chuỗi rỗng." : "Đã chép kết quả.");
  } catch {
    output.select();
    showStatus("Đã chọn kết quả. Bấm Cmd+C hoặc Ctrl+C để chép.", true);
  }
});

document.getElementById("reuse").addEventListener("click", () => {
  if (!hasResult) {
    showStatus("Chưa có kết quả để đưa lên trên.", true);
    return;
  }
  input.value = output.value;
  output.value = "";
  hasResult = false;
  hideCandidates();
  showStatus("Đã đưa kết quả lên trên.");
  input.focus();
});

document.getElementById("clear").addEventListener("click", () => {
  input.value = "";
  input2.value = "";
  output.value = "";
  hasResult = false;
  hideCandidates();
  showStatus("");
  input.focus();
});

async function loadContextResult() {
  const params = new URLSearchParams(location.search);
  if (params.get("error") === "storage") {
    showStatus("Không lưu tạm được kết quả chuột phải (có thể đoạn chọn quá lớn). " +
      "Hãy chọn đoạn ngắn hơn, hoặc dán thẳng vào ô nhập ở đây.", true);
    return;
  }
  if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.session) return;
  const id = params.get("id");
  if (!id) return;
  const key = "pending:" + id;
  let data;
  try {
    data = await chrome.storage.session.get(key);
  } catch {
    showStatus("Không đọc được kết quả chuột phải. Hãy thử chọn lại đoạn mã.", true);
    return;
  }
  const pending = data && data[key];
  try { await chrome.storage.session.remove(key); } catch { /* TTL sẽ dọn */ }
  if (!pending) {
    showStatus("Kết quả chuột phải không còn nữa. Hãy chọn lại đoạn mã.", true);
    return;
  }
  if (typeof pending.expiresAt !== "number" || pending.expiresAt <= Date.now()) {
    showStatus("Kết quả chuột phải đã hết hạn (dữ liệu tạm chỉ giữ 2 phút). Hãy chọn lại đoạn mã.", true);
    return;
  }
  type.value = pending.type;
  input.value = pending.input;
  output.value = pending.output || "";
  hasResult = !pending.isError && !pending.candidates;
  if (pending.candidates && pending.candidates.length) showCandidates(pending.candidates);
  showStatus(pending.message, pending.isError);
}

loadContextResult().finally(() => input.focus());
