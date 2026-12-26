import { isBlockedSite, addItem, isKept } from "./history.js";

export async function hashText(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).join(".");
}

// Creates or closes the offscreen clipboard document
export async function syncOffscreen(watching) {
  const [existing] = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] });
  if (existing && existing.documentUrl.endsWith("?watch") === watching) return;
  if (existing) await chrome.offscreen.closeDocument();
  if (watching) await openOffscreen("?watch");
}

export const openOffscreen = (query) =>
  chrome.offscreen.createDocument({
    url: "offscreen/offscreen.html" + query,
    reasons: ["CLIPBOARD"],
    justification: "Read and write clipboard text",
  });

export async function captureText(state, message, sender) {
  const textHash = await hashText(message.text);
  const hosts = [message.host, sender.tab?.url && new URL(sender.tab.url).hostname].filter(Boolean);
  const { lastSeenHash } = await chrome.storage.session.get("lastSeenHash");
  const fromClipboard = message.type === "clipboard";
  if (fromClipboard && (!state.captureAll || textHash === lastSeenHash)) return;
  await chrome.storage.session.set({ lastSeenHash: textHash });
  if (hosts.some((host) => isBlockedSite(host, state.blockedSites))) {
    state.items = state.items.filter((item) => isKept(item) || item.text !== message.text);
  } else if (state.saving) {
    addItem(state, message.text);
  }
}
