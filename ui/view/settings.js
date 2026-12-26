import { detectSensitiveType } from "../../shared/sensitive-detection.js";
import { createElement, createButton } from "../components/elements.js";
import { byId, app, send, saveSettings } from "../app.js";

export const createSetting = (title, description, ...controls) =>
  createElement(
    "div",
    { className: "row" },
    createElement(
      "div",
      { className: "grow" },
      createElement("strong", { textContent: title }),
      createElement("div", { className: "meta", textContent: description }),
    ),
    ...controls,
  );

export function createToggle(key, title, description) {
  const toggle = createElement("input", {
    type: "checkbox",
    checked: app.state[key],
    ariaLabel: title,
    onchange: () => saveSettings({ [key]: toggle.checked }),
  });
  toggle.setAttribute("role", "switch");
  return createSetting(title, description, toggle);
}

export function createSelect(key, title, description, options) {
  const select = createElement(
    "select",
    { ariaLabel: title, onchange: () => saveSettings({ [key]: select.value }) },
    ...Object.entries(options).map(([value, label]) => new Option(label, value)),
  );
  select.value = app.state[key] in options ? app.state[key] : Object.keys(options)[0];
  return createSetting(title, description, select);
}

function createNumber(key) {
  const input = createElement("input", {
    type: "number",
    min: 0,
    value: app.state[key],
    ariaLabel: key,
    onchange: () => saveSettings({ [key]: Math.max(0, Math.floor(Number(input.value))) }),
  });
  return input;
}

// Downloads history without sensitive items
export function exportHistory() {
  const backup = JSON.stringify(
    app.state.items.filter((item) => !detectSensitiveType(item.text)).map(({ useCount, ...item }) => item),
    null,
    2,
  );
  createElement("a", { href: URL.createObjectURL(new Blob([backup])), download: "sieve-backup.json" }).click();
}

export function renderSettings() {
  if (app.activeTab === "General") {
    return [
      createToggle("captureAll", "Capture from all apps", "Read the clipboard while the browser is running."),
      createToggle("saveEmpty", "Empty items", "Save copies that are only spaces."),
      createSetting(
        "Your data",
        "Sensitive items are left out of backups.",
        createButton("Export", exportHistory),
        createButton("Import", () => byId("importFile").click()),
      ),
    ];
  }
  if (app.activeTab === "Interface") {
    return [
      createSelect("displayMode", "Display mode", "Where the toolbar icon opens Sieve.", {
        popup: "Popup",
        sidepanel: "Side panel",
      }),
      createSelect("theme", "Theme", "Follow the system or pick one.", {
        system: "System",
        light: "Light",
        dark: "Dark",
      }),
      createSelect(
        "defaultTab",
        "Default tab",
        "Shown when Sieve opens.",
        Object.fromEntries(
          ["All", "Favorites", ...(app.state.frequentTab ? ["Frequent"] : []), "Shortcuts"].map((tab) => [tab, tab]),
        ),
      ),
      createToggle("showCount", "Total items badge", "Show the number of history items on the icon."),
      createToggle("contextPaste", "Right-click paste", "Paste history into text fields."),
      createSelect("sortBy", "Sort items by", "Order of All and Favorites.", {
        copied: "Last copied",
        created: "Date created",
      }),
      createToggle("frequentTab", "Frequent tab", "Count re-copies on this device only."),
    ];
  }
  if (app.activeTab === "Privacy") {
    const sitesInput = createElement("textarea", {
      rows: 6,
      value: app.state.blockedSites.join("\n"),
      placeholder: "example.com",
    });
    sitesInput.onchange = () =>
      saveSettings({
        blockedSites: sitesInput.value
          .split("\n")
          .map(
            (site) =>
              site
                .trim()
                .toLowerCase()
                .replace(/^[a-z]+:\/\//, "")
                .split(/[/:?#]/)[0],
          )
          .filter(Boolean),
      });
    sitesInput.hidden = true;
    const chips = createElement(
      "div",
      { className: "chips" },
      ...[
        "Passwords",
        "Private keys",
        "Seed phrases",
        "Card numbers",
        "Bank details",
        "API keys and tokens",
        "One-time codes",
        "Recovery codes",
      ].map((name) => createElement("span", { className: "tag", textContent: name })),
    );
    return [
      createSetting(
        "Sensitive copies dropped",
        "Not saved to history.",
        createElement("span", { className: "field", textContent: app.state.droppedCount }),
      ),
      createToggle(
        "keepSensitive",
        "Keep sensitive items",
        "Off: new ones are dropped. On: saved unencrypted and shown masked.",
      ),
      createElement(
        "div",
        { className: "row" },
        createElement("div", {}, createElement("strong", { textContent: "What Sieve detects" }), chips),
      ),
      createSetting(
        "Blocked sites",
        "Nothing is saved from these. One per line.",
        createButton("Edit list", () => (sitesInput.hidden = !sitesInput.hidden), { className: "outline" }),
      ),
      sitesInput,
    ];
  }
  const spaceUsed = createElement("span", { className: "field" });
  chrome.storage.local.getBytesInUse().then((bytes) => (spaceUsed.textContent = `${Math.ceil(bytes / 1024)} KB`));
  const deleteAllButton = createButton(
    "Delete all",
    () => {
      if (deleteAllButton.textContent === "Confirm delete") send({ type: "deleteAll" });
      else deleteAllButton.textContent = "Confirm delete";
    },
    { className: "danger" },
  );
  return [
    createSetting(
      "History limit",
      "Favorites and tagged items don’t count. 0 means no limit.",
      createNumber("historyLimit"),
    ),
    createSetting(
      "Delete old items",
      "Age in days. 0 means never.",
      createNumber("maxAgeDays"),
      createElement("span", { className: "field", textContent: "Days" }),
    ),
    createSetting("Space used", `${app.state.items.length} items on this device.`, spaceUsed),
    createSetting("Delete all history", "This can’t be undone.", deleteAllButton),
  ];
}
