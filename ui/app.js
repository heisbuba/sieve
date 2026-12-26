import { openFloatingWindow } from "../shared/float-window.js";
import { DEFAULTS } from "../shared/defaults.js";
import { iconMarkup, createButton } from "./components/elements.js";
import { renderItems } from "./views/history-list.js";
import { renderShortcuts } from "./views/shortcut-list.js";
import { renderSettings } from "./views/settings.js";
import { renderSearchBar, setupSearchBar } from "./components/search-bar.js";

export const byId = (id) => document.getElementById(id);
export const HISTORY_TABS = ["All", "Favorites", "Frequent", "Shortcuts"];
export const SETTINGS_TABS = ["General", "Interface", "Privacy", "Storage"];
export const selectedIds = new Set();
export const app = { state: null, activeTab: "All", tagFilter: new Set() };

export function showProblem(text) {
  byId("problem").textContent = `${text} Check chrome://extensions for errors.`;
  byId("problem").hidden = false;
}

export async function send(message) {
  const response = await chrome.runtime.sendMessage(message);
  if (response?.items) {
    app.state = response;
    render();
  }
  if (!response || response.problem) showProblem(response?.problem ?? "Background worker did not respond.");
  return response;
}
export const saveSettings = (values) => send({ type: "settings", values });

export function openTab(tab) {
  app.activeTab = tab;
  selectedIds.clear();
  byId("searchBox").value = "";
  render();
}

export function render() {
  const inSettings = SETTINGS_TABS.includes(app.activeTab);
  const query = byId("searchBox").value.toLowerCase();
  document.documentElement.style.colorScheme = app.state.theme === "system" ? "light dark" : app.state.theme;
  byId("title").textContent = inSettings ? "Settings" : "Sieve";
  byId("settingsButton").hidden = inSettings;
  byId("backButton").hidden = !inSettings;
  document.querySelector(".logo").toggleAttribute("hidden", inSettings);
  byId("savingSwitch").hidden = inSettings;
  byId("savingSwitch").checked = app.state.saving;
  byId("searchBar").hidden = inSettings;
  byId("tagButton").hidden = app.activeTab === "Shortcuts";
  byId("tagChips").hidden = app.activeTab === "Shortcuts";
  if (app.activeTab === "Shortcuts") byId("tagMenu").hidden = true;
  if (inSettings) byId("tagMenu").hidden = true;
  renderSearchBar();
  byId("tabs").replaceChildren(
    ...(inSettings ? SETTINGS_TABS : HISTORY_TABS.filter((tab) => tab !== "Frequent" || app.state.frequentTab)).map(
      (tab) => createButton(tab, () => openTab(tab), { className: tab === app.activeTab ? "active" : "" }),
    ),
  );
  byId("content").replaceChildren(
    ...(inSettings ? renderSettings() : app.activeTab === "Shortcuts" ? renderShortcuts(query) : renderItems(query)),
  );
}

setupSearchBar();
byId("version").textContent = `v${chrome.runtime.getManifest().version}`;
const view = new URLSearchParams(location.search).get("view");
document.body.classList.toggle("fluid", !!view);
byId("floatButton").innerHTML = iconMarkup("Float");
byId("floatButton").hidden = view === "float";
byId("floatButton").onclick = async () => {
  await openFloatingWindow();
  window.close();
};
// Refreshes open windows unless something is being edited
chrome.storage.onChanged.addListener((changes, area) => {
  if (
    area !== "local" ||
    !app.state ||
    document.querySelector(".tag-editor, #content textarea, #content input:focus, #content select:focus")
  )
    return;
  chrome.storage.local.get(DEFAULTS).then((stored) => {
    app.state = stored;
    render();
  });
});
byId("settingsButton").innerHTML = iconMarkup("Settings");
byId("settingsButton").ariaLabel = byId("settingsButton").title = "Settings";
byId("backButton").innerHTML = iconMarkup("Back");
byId("settingsButton").onclick = () => openTab("General");
byId("backButton").onclick = () => openTab("All");
byId("savingSwitch").onchange = (event) => saveSettings({ saving: event.target.checked });
byId("importFile").onchange = async (event) => {
  try {
    const items = JSON.parse(await event.target.files[0].text());
    if (!Array.isArray(items)) throw new Error("Not a backup");
    await send({ type: "import", items });
  } catch {
    alert("That file isn’t a Sieve backup.");
  }
  event.target.value = "";
};
window.addEventListener("error", (event) => showProblem(event.message));

chrome.storage.local.get(DEFAULTS).then((stored) => {
  app.state = stored;
  if (stored.defaultTab !== "Frequent" || stored.frequentTab) app.activeTab = stored.defaultTab;
  render();
  send({ type: "get" });
});
