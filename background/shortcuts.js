import { DEFAULTS } from "../shared/defaults.js";
import { syncOffscreen, openOffscreen } from "./clipboard.js";

// Sends the current shortcut keys to open tabs
export async function broadcastShortcutKeys(shortcuts) {
  const keys = shortcuts.map((entry) => entry.keys).filter(Boolean);
  for (const tab of await chrome.tabs.query({})) {
    chrome.tabs.sendMessage(tab.id, { type: "shortcutKeys", keys }).catch(() => {});
  }
}

// Copies the matching shortcut and returns its name
export async function runShortcut(keys) {
  const { shortcuts, captureAll } = await chrome.storage.local.get(DEFAULTS);
  const shortcut = shortcuts.find((entry) => entry.keys === keys);
  if (!shortcut) return null;
  if (captureAll) await syncOffscreen(true);
  else await openOffscreen("");
  await chrome.runtime.sendMessage({ target: "offscreen", text: shortcut.text });
  if (!captureAll) await chrome.offscreen.closeDocument();
  return { name: shortcut.name || "shortcut", text: shortcut.text };
}
