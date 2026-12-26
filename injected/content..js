function reportCopy(event) {
  if (!chrome.runtime?.id) return;
  const focused = document.activeElement;
  if (focused?.type === "password") return;
  let text = event.defaultPrevented ? event.clipboardData.getData("text/plain") : "";
  if (!text && /^(INPUT|TEXTAREA)$/.test(focused?.tagName) && focused.selectionStart != null) {
    text = focused.value.slice(focused.selectionStart, focused.selectionEnd);
  }
  text ||= String(document.getSelection());
  if (text) chrome.runtime.sendMessage({ type: "copy", text, host: location.hostname }).catch(() => {});
}
window.addEventListener("copy", reportCopy);
window.addEventListener("cut", reportCopy);

let shortcutKeys = [];
const loadShortcutKeys = () =>
  chrome.runtime?.id &&
  chrome.runtime
    .sendMessage({ type: "shortcutKeys" })
    .then((keys) => (shortcutKeys = keys ?? []))
    .catch(() => {});

function showNotice(text) {
  const notice = document.createElement("div");
  notice.textContent = text;
  notice.style.cssText =
    "position:fixed;right:16px;bottom:16px;z-index:2147483647;padding:10px 14px;border-radius:8px;background:#171a2b;color:#fff;font:13px system-ui";
  document.documentElement.append(notice);
  setTimeout(() => notice.remove(), 2000);
}

window.addEventListener(
  "keydown",
  async (event) => {
    const keys = describeKeys(event);
    if (!event.isTrusted || event.repeat || !shortcutKeys.includes(keys)) return;
    event.preventDefault();
    event.stopPropagation();
    const shortcut = await chrome.runtime.sendMessage({ type: "runShortcut", keys });
    if (!shortcut) return;
    const pasted = document.execCommand("insertText", false, shortcut.text);
    showNotice(pasted ? `Pasted “${shortcut.name}”` : `Copied “${shortcut.name}”. Press Ctrl+V to paste.`);
  },
  true,
);
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "paste" && !document.execCommand("insertText", false, message.text))
    showNotice("Couldn’t paste here.");
  if (message.type === "shortcutKeys") shortcutKeys = message.keys;
});
window.addEventListener("focus", loadShortcutKeys);
loadShortcutKeys();
