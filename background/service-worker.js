import { findFloatingWindow, openFloatingWindow } from "../shared/float-window.js";
import { DEFAULTS } from "../shared/defaults.js";
import { detectSensitiveType } from "../shared/sensitive-detection.js";
import { addItem, cleanTags, countUse, pruneItems } from "./history.js";
import { syncOffscreen, captureText } from "./clipboard.js";
import { broadcastShortcutKeys, runShortcut } from "./shortcuts.js";
import { syncContextMenu } from "./context-menu.js";

chrome.storage.local.setAccessLevel?.({ accessLevel: "TRUSTED_CONTEXTS" });

export // Deletes clips along with shortcuts holding the same text
function deleteItems(state, ids) {
  const deletedTexts = new Set(state.items.filter((entry) => ids.includes(entry.id)).map((entry) => entry.text));
  state.items = state.items.filter((entry) => !ids.includes(entry.id));
  state.items.forEach((entry) => deletedTexts.delete(entry.text));
  state.shortcuts = state.shortcuts.filter((entry) => !deletedTexts.has(entry.text));
}

async function handleMessage(message, sender) {
  const state = await chrome.storage.local.get(DEFAULTS);
  const item = state.items.find((entry) => entry.id === message.id);
  if (message.type === "copy" || message.type === "clipboard") await captureText(state, message, sender);
  if (message.type === "favorite" && item) item.favorite = !item.favorite;
  if (message.type === "favoriteSelected") {
    const selected = state.items.filter((entry) => message.ids.includes(entry.id));
    const favorite = !selected.every((entry) => entry.favorite);
    selected.forEach((entry) => (entry.favorite = favorite));
  }
  if (message.type === "edit" && item) {
    const sensitiveType = detectSensitiveType(message.text);
    if (sensitiveType && !state.keepSensitive) return { refused: true };
    state.shortcuts.filter((entry) => entry.text === item.text).forEach((entry) => (entry.text = message.text));
    Object.assign(item, { text: message.text, sensitiveType });
  }
  if (message.type === "used" && !state.captureAll) {
    const used = state.items.find((entry) => entry.text === message.text);
    if (used) used.useCount = countUse(state, used);
  }
  if (message.type === "tags" && item) item.tags = cleanTags(message.tags);
  if (message.type === "add") {
    if (!state.keepSensitive && detectSensitiveType(message.text)) return { ...state, refused: true };
    addItem(state, message.text, message.favorite);
  }
  if (message.type === "delete") deleteItems(state, message.ids);
  if (message.type === "deleteAll") {
    deleteItems(
      state,
      state.items.map((entry) => entry.id),
    );
    state.droppedCount = 0;
  }
  if (message.type === "settings") Object.assign(state, message.values);
  if (message.type === "import") {
    for (const entry of message.items.filter((entry) => typeof entry?.text === "string").reverse()) {
      addItem(state, entry.text, !!entry.favorite, Array.isArray(entry.tags) ? entry.tags : []);
      const added = state.items[0];
      if (added?.text !== entry.text) continue;
      if (Number.isFinite(entry.time)) added.time = entry.time;
      if (Number.isFinite(entry.createdAt)) added.createdAt = entry.createdAt;
    }
    state.items.sort((first, second) => second.time - first.time);
  }
  pruneItems(state);
  if (!state.frequentTab) state.items.forEach((entry) => delete entry.useCount);
  await chrome.storage.local.set(state);
  if (message.values?.shortcuts || ["edit", "delete", "deleteAll"].includes(message.type))
    await broadcastShortcutKeys(state.shortcuts);
  try {
    await chrome.action.setBadgeText({ text: state.showCount && state.items.length ? String(state.items.length) : "" });
    await syncOffscreen(state.captureAll);
    await syncContextMenu(state);
    await syncToolbarAction(state.displayMode);
  } catch (error) {
    return { ...state, problem: `Update failed: ${error.message}` };
  }
  return state;
}

// Points the toolbar icon at the floating window, side panel or popup
async function syncToolbarAction(displayMode) {
  const isFloating = !!(await findFloatingWindow());
  const usesSidePanel = !isFloating && displayMode === "sidepanel";
  await chrome.sidePanel.setOptions({ path: "ui/index.html?view=sidepanel" });
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: usesSidePanel });
  await chrome.action.setPopup({ popup: isFloating || usesSidePanel ? "" : "ui/index.html" });
}

let queue = Promise.resolve();
export const enqueue = (message, sender = {}) =>
  (queue = queue.catch(() => {}).then(() => handleMessage(message, sender)));

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type === "shortcutKeys") {
    chrome.storage.local
      .get(DEFAULTS)
      .then(({ shortcuts }) => reply(shortcuts.map((entry) => entry.keys).filter(Boolean)));
    return true;
  }
  if (message.type === "runShortcut") {
    queue = queue.catch(() => {}).then(() => runShortcut(message.keys));
    queue.then(reply, () => reply(null));
    return true;
  }
  const fromExtension = sender.url?.startsWith(chrome.runtime.getURL(""));
  if (message.target === "offscreen" || (message.type !== "copy" && !fromExtension)) return;
  enqueue(message, sender).then(
    (state) => reply(message.type === "copy" ? null : state),
    (error) => reply({ problem: error.message }),
  );
  return true;
});

chrome.runtime.onStartup.addListener(() => enqueue({ type: "get" }));
chrome.runtime.onInstalled.addListener(() => enqueue({ type: "get" }));

chrome.action.onClicked.addListener(openFloatingWindow);
chrome.windows.onRemoved.addListener(() => enqueue({ type: "get" }));
