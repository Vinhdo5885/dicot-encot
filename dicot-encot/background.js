"use strict";

importScripts("html-entities.js", "codec.js");

const LABELS = {
  auto: "Tự nhận diện", base64: "Base64", base64url: "Base64URL",
  url: "URL — thành phần", urlfull: "URL — toàn bộ link", html: "HTML",
  unicode: "Unicode", hex: "Hex", binary: "Nhị phân", base32: "Base32",
  rot13: "ROT13", jwt: "JWT"
};
const DECODE_TYPES = ["auto", "base64", "base64url", "url", "urlfull", "html",
  "unicode", "hex", "binary", "base32", "rot13", "jwt"];
// Dữ liệu tạm chuột phải chỉ sống 2 phút (BUG-05).
const PENDING_TTL_MS = 2 * 60 * 1000;

async function cleanupPending() {
  try {
    const all = await chrome.storage.session.get(null);
    const now = Date.now();
    const dead = Object.keys(all || {}).filter((key) => key.startsWith("pending:") &&
      (!all[key] || typeof all[key].expiresAt !== "number" || all[key].expiresAt <= now));
    if (dead.length) await chrome.storage.session.remove(dead);
  } catch {
    // Dọn dẹp thất bại không được chặn menu; popup vẫn tự từ chối dữ liệu hết hạn.
  }
}

function flagError(text) {
  // Không xin thêm quyền notifications: dấu ! trên biểu tượng là phản hồi nhìn thấy được.
  try {
    if (chrome.action && chrome.action.setBadgeText) {
      chrome.action.setBadgeText({ text: "!" });
      chrome.action.setTitle({ title: "Dicot & Encot — " + text });
    }
  } catch { /* không còn đường báo nào khác trong quyền hiện có */ }
}
function clearErrorFlag() {
  try {
    if (chrome.action && chrome.action.setBadgeText) {
      chrome.action.setBadgeText({ text: "" });
      chrome.action.setTitle({ title: "Dicot & Encot" });
    }
  } catch { /* bỏ qua */ }
}

function setupMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "decode", title: "Giải mã", contexts: ["selection"] });
    for (const type of DECODE_TYPES) {
      chrome.contextMenus.create({
        id: "decode:" + type, parentId: "decode",
        title: LABELS[type], contexts: ["selection"]
      });
    }
  });
  cleanupPending();
}

chrome.runtime.onInstalled.addListener(setupMenus);
chrome.runtime.onStartup.addListener(setupMenus);
cleanupPending(); // mỗi lần service worker khởi động

chrome.contextMenus.onClicked.addListener(async (info) => {
  const input = info.selectionText || "";
  const parts = String(info.menuItemId).split(":");
  if (!input || parts.length !== 2 || parts[0] !== "decode") return;
  await cleanupPending();

  let type = parts[1];
  let output = "";
  let message = "";
  let isError = false;
  let candidates = null;
  try {
    if (type === "auto") {
      const result = await Codec.detectCandidates(input);
      if (result.status === "clear") {
        type = result.candidates[0].type;
        output = result.candidates[0].output;
        message = "Đã tự nhận diện: " + LABELS[type] + " (tin cậy " +
          result.candidates[0].confidence + ", " + result.candidates[0].score + "/100).";
      } else if (result.status === "ambiguous") {
        candidates = result.candidates;
        message = "Mã này mơ hồ. Chọn khả năng đúng ở dưới, addon không tự đoán.";
      } else {
        throw new Error("Chưa tự nhận diện được mã này. Chọn đúng loại mã rồi bấm Giải mã.");
      }
    } else {
      output = await Codec.convert(type, "decode", input);
      message = "Đã giải mã.";
    }
  } catch (error) {
    message = error.message;
    isError = true;
  }

  const id = crypto.randomUUID();
  const key = "pending:" + id;
  try {
    await chrome.storage.session.set({
      [key]: { type, input, output, message, isError, candidates,
        createdAt: Date.now(), expiresAt: Date.now() + PENDING_TTL_MS }
    });
  } catch {
    // Quota/lỗi lưu tạm (BUG-07): mở cửa sổ báo lỗi không kèm dữ liệu.
    try {
      await chrome.windows.create({
        url: chrome.runtime.getURL("popup.html?error=storage"),
        type: "popup", width: 460, height: 680, focused: true
      });
    } catch {
      flagError("không lưu tạm và không mở được cửa sổ kết quả");
    }
    return;
  }
  try {
    await chrome.windows.create({
      url: chrome.runtime.getURL("popup.html?id=" + encodeURIComponent(id)),
      type: "popup", width: 460, height: 680, focused: true
    });
    clearErrorFlag();
  } catch {
    try { await chrome.storage.session.remove(key); } catch { /* TTL sẽ dọn */ }
    flagError("không mở được cửa sổ kết quả, hãy thử lại");
  }
});
