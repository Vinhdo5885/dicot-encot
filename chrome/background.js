"use strict";

// Chrome: service worker tự nạp mã dùng chung. Firefox: manifest background.scripts
// đã nạp html-entities.js và codec.js trước file này, event page không có importScripts.
if (typeof importScripts === "function") importScripts("html-entities.js", "codec.js", "pretty.js", "quick.js");

// Firefox dùng browser.* (Promise); Chrome MV3 dùng chrome.* (Promise).
const ext = (typeof browser !== "undefined" && browser.runtime) ? browser : chrome;

const LABELS = QuickDetect.LABELS;
// Dữ liệu tạm chuột phải chỉ sống 2 phút (BUG-05).
const PENDING_TTL_MS = 2 * 60 * 1000;

async function cleanupPending() {
  try {
    const all = await ext.storage.session.get(null);
    const now = Date.now();
    const dead = Object.keys(all || {}).filter((key) => (key.startsWith("pending:") || key.startsWith("handoff:")) &&
      (!all[key] || typeof all[key].expiresAt !== "number" || all[key].expiresAt <= now));
    if (dead.length) await ext.storage.session.remove(dead);
  } catch {
    // Dọn dẹp thất bại không được chặn menu; trang kết quả vẫn tự từ chối dữ liệu hết hạn.
  }
}

function flagError(text) {
  // Không xin thêm quyền notifications: dấu ! trên biểu tượng là phản hồi nhìn thấy được.
  try {
    if (ext.action && ext.action.setBadgeText) {
      Promise.resolve(ext.action.setBadgeText({ text: "!" })).catch(() => {});
      Promise.resolve(ext.action.setTitle({ title: "Dicot & Encot — " + text })).catch(() => {});
    }
  } catch { /* không còn đường báo nào khác trong quyền hiện có */ }
}
function clearErrorFlag() {
  try {
    if (ext.action && ext.action.setBadgeText) {
      Promise.resolve(ext.action.setBadgeText({ text: "" })).catch(() => {});
      Promise.resolve(ext.action.setTitle({ title: "Dicot & Encot" })).catch(() => {});
    }
  } catch { /* bỏ qua */ }
}

async function setupMenus() {
  setupSidePanelBehavior();
  try {
    await ext.contextMenus.removeAll();
    // Chỉ một mục bấm được: bấm là Quick Decode chạy ngay, không submenu chọn loại.
    ext.contextMenus.create({ id: "decode",
      title: "Dicot & Encot — Giải mã nhanh", contexts: ["selection"] });
  } catch { /* menu cũ vẫn dùng được; lần khởi động sau sẽ tạo lại */ }
  cleanupPending();
}

ext.runtime.onInstalled.addListener(setupMenus);
ext.runtime.onStartup.addListener(setupMenus);
cleanupPending(); // mỗi lần nền khởi động

async function resultWindowSize() {
  // Popup kết quả nhỏ hẹp mặc định; màn hình/cửa sổ nhỏ thì co theo,
  // không vượt quá 92% kích thước hiện tại. Người dùng vẫn kéo giãn được.
  let width = 560;
  let height = 720;
  try {
    if (ext.windows && ext.windows.getCurrent) {
      const current = await ext.windows.getCurrent({ populate: false });
      if (current && current.width > 0)
        width = Math.min(width, Math.floor(current.width * 0.92));
      if (current && current.height > 0)
        height = Math.min(height, Math.floor(current.height * 0.92));
    }
  } catch { /* dùng kích thước mặc định */ }
  return { width, height };
}

async function openResultWindow(path) {
  const size = await resultWindowSize();
  await ext.windows.create({
    url: ext.runtime.getURL(path),
    type: "popup", width: size.width, height: size.height, focused: true
  });
}

ext.contextMenus.onClicked.addListener(async (info) => {
  const input = info.selectionText || "";
  if (!input || info.menuItemId !== "decode") return;
  await cleanupPending();

  let type = "auto";
  let output = "";
  let message = "";
  let isError = false;
  let candidates = null;
  try {
    const detected = await QuickDetect.detect(input);
    type = detected.type;
    output = detected.output;
    message = detected.message;
    candidates = detected.candidates;
    isError = detected.status === "error";
  } catch (error) {
    message = error.message;
    isError = true;
  }

  const id = crypto.randomUUID();
  const key = "pending:" + id;
  try {
    // Mã gốc giữ trong dữ liệu tạm TTL 2 phút để trang kết quả hiện xem trước
    // rút gọn, đổi loại mã ở dropdown và mang sang giao diện chính khi cần.
    await ext.storage.session.set({
      [key]: { type, input, output, message, isError, candidates,
        createdAt: Date.now(), expiresAt: Date.now() + PENDING_TTL_MS }
    });
  } catch {
    // Quota/lỗi lưu tạm (BUG-07): mở trang kết quả báo lỗi không kèm dữ liệu.
    try {
      await openResultWindow("result.html?error=storage");
    } catch {
      flagError("không lưu tạm và không mở được cửa sổ kết quả");
    }
    return;
  }
  try {
    await openResultWindow("result.html?id=" + encodeURIComponent(id));
    clearErrorFlag();
  } catch {
    try { await ext.storage.session.remove(key); } catch { /* TTL sẽ dọn */ }
    flagError("không mở được cửa sổ kết quả, hãy thử lại");
  }
});

// Bản Chrome (Chromium): giao diện chính mở thành side panel bên phải
// qua side_panel trong manifest + quyền sidePanel. setPanelBehavior
// openPanelOnActionClick để bấm biểu tượng là panel mở (khi đó
// action.onClicked không chạy). Nếu đặt behavior lỗi/thiếu API, handler
// bấm biểu tượng tự gọi sidePanel.open ngay trong handler (giữ user
// gesture); vẫn lỗi thì fallback mở cửa sổ chính 1020×860. Id cửa sổ
// fallback giữ trong session để service worker khởi động lại vẫn tìm được.
let mainWindowId = null;

async function mainWindowSize() {
  let width = 1020;
  let height = 860;
  try {
    if (ext.windows && ext.windows.getCurrent) {
      const current = await ext.windows.getCurrent({ populate: false });
      if (current && current.width > 0)
        width = Math.min(width, Math.floor(current.width * 0.92));
      if (current && current.height > 0)
        height = Math.min(height, Math.floor(current.height * 0.92));
    }
  } catch { /* dùng kích thước mặc định */ }
  return { width, height };
}

async function findMainWindow() {
  let id = mainWindowId;
  if (id === null) {
    try {
      const data = await ext.storage.session.get("mainWindowId");
      id = data && typeof data.mainWindowId === "number" ? data.mainWindowId : null;
    } catch { id = null; }
  }
  if (id === null || !ext.windows || !ext.windows.get) return null;
  try {
    const win = await ext.windows.get(id, { populate: false });
    if (win && win.id === id) { mainWindowId = id; return win; }
  } catch { /* cửa sổ đã đóng */ }
  mainWindowId = null;
  try { await ext.storage.session.remove("mainWindowId"); } catch { /* bỏ qua */ }
  return null;
}

async function openMainWindow(handoff) {
  if (handoff) {
    await ext.storage.session.set({
      "handoff:current": {
        input: typeof handoff.input === "string" ? handoff.input : "",
        output: typeof handoff.output === "string" ? handoff.output : "",
        type: typeof handoff.type === "string" ? handoff.type : "auto",
        createdAt: Date.now(), expiresAt: Date.now() + PENDING_TTL_MS
      }
    });
  }
  const existing = await findMainWindow();
  if (existing) {
    await ext.windows.update(existing.id, { focused: true });
    clearErrorFlag();
    return existing;
  }
  const size = await mainWindowSize();
  const win = await ext.windows.create({
    url: ext.runtime.getURL("popup.html"),
    type: "popup", width: size.width, height: size.height, focused: true
  });
  if (win && typeof win.id === "number") {
    mainWindowId = win.id;
    try { await ext.storage.session.set({ mainWindowId: win.id }); } catch { /* bỏ qua */ }
  }
  clearErrorFlag();
  return win;
}

function setupSidePanelBehavior() {
  try {
    if (ext.sidePanel && ext.sidePanel.setPanelBehavior) {
      const result = ext.sidePanel.setPanelBehavior(
        { openPanelOnActionClick: true });
      if (result && typeof result.catch === "function")
        result.catch(() => { /* handler bấm biểu tượng sẽ tự mở panel */ });
    }
  } catch { /* handler bấm biểu tượng sẽ tự mở panel/fallback cửa sổ */ }
}
setupSidePanelBehavior();

function openSidePanel(tab) {
  if (!ext.sidePanel || typeof ext.sidePanel.open !== "function") return false;
  if (!tab || typeof tab.windowId !== "number") return false;
  try {
    // Gọi đồng bộ trong handler bấm biểu tượng để giữ user gesture.
    const result = ext.sidePanel.open({ windowId: tab.windowId });
    if (result && typeof result.catch === "function") {
      result.then(clearErrorFlag).catch(() => {
        openMainWindow().catch(() =>
          flagError("không mở được thanh bên, hãy thử lại"));
      });
    } else {
      clearErrorFlag();
    }
    return true;
  } catch {
    return false;
  }
}

if (ext.action && ext.action.onClicked) {
  ext.action.onClicked.addListener((tab) => {
    if (!openSidePanel(tab)) {
      openMainWindow().catch(() => flagError("không mở được cửa sổ chính, hãy thử lại"));
    }
  });
}
if (ext.windows && ext.windows.onRemoved) {
  ext.windows.onRemoved.addListener((windowId) => {
    if (windowId === mainWindowId) {
      mainWindowId = null;
      ext.storage.session.remove("mainWindowId").catch(() => {});
    }
  });
}
// Quick Decode bấm "Mở ứng dụng": background mở/đưa cửa sổ chính lên trước
// và mang nội dung qua handoff:current (TTL 2 phút, trang chính đọc xong xóa).
if (ext.runtime && ext.runtime.onMessage) {
  ext.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.type !== "open-main") return false;
    openMainWindow(message.handoff || null)
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  });
}
