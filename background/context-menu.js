import { DEFAULTS } from "../shared/defaults.js";
import { openFloatingWindow } from "../shared/float-window.js";

let builtSignature;
const menuTitle = (text) => text.replace(/\s+/g, " ").trim().slice(0, 40).replaceAll("%s", "% s") || "(blank)";

// Rebuilds the right-click menu when its entries change
export async function syncContextMenu(state) {
  const safeItems = state.contextPaste ? state.items.filter((item) => !item.sensitiveType) : [];
  const entries = safeItems
    .slice(0, 10)
    .map((item) => ({ id: `recent|${item.id}`, parentId: "sieve", title: menuTitle(item.text) }));
  const tags = [...new Set(safeItems.flatMap((item) => item.tags ?? []))].sort();
  if (tags.length) entries.push({ id: "tags", parentId: "sieve", title: "By tag" });
  for (const tag of tags) {
    entries.push({ id: `tag|${tag}`, parentId: "tags", title: `#${tag}` });
    safeItems
      .filter((item) => item.tags?.includes(tag))
      .slice(0, 10)
      .forEach((item) =>
        entries.push({ id: `${tag}|${item.id}`, parentId: `tag|${tag}`, title: menuTitle(item.text) }),
      );
  }
  const signature = JSON.stringify([state.contextPaste, entries]);
  if (signature === builtSignature) return;
  builtSignature = signature;
  await chrome.contextMenus.removeAll();
  if (!state.contextPaste) return;
  const create = (entry) => chrome.contextMenus.create({ contexts: ["editable"], ...entry });
  create({ id: "sieve", title: "Sieve" });
  entries.forEach(create);
  create({ id: "open", parentId: "sieve", title: "Open Sieve" });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "open") return openFloatingWindow();
  const { items } = await chrome.storage.local.get(DEFAULTS);
  const item = items.find((entry) => entry.id === String(info.menuItemId).split("|")[1]);
  if (item)
    chrome.tabs.sendMessage(tab.id, { type: "paste", text: item.text }, { frameId: info.frameId }).catch(() => {});
});
