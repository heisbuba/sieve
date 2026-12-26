import "../../shared/key-combos.js";
import { createElement, createButton, createActions } from "./elements.js";
import { app, send, saveSettings } from "../app.js";

export function createKeysField(index, currentKeys = "") {
  const keysInput = createElement("input", {
    className: "wide",
    readOnly: true,
    value: currentKeys,
    placeholder: "Click here, then press your keys (Ctrl or Alt + a key)",
  });
  const keysNotice = createElement("div", { className: "meta", textContent: "Works on web pages. Backspace clears." });
  keysInput.onkeydown = (event) => {
    if (event.key === "Tab") return;
    event.preventDefault();
    if (event.key === "Backspace") return void (keysInput.value = "");
    const keys = describeKeys(event);
    if (!keys) return;
    const owner = app.state.shortcuts.find((entry, position) => position !== index && entry.keys === keys);
    if (RESERVED_KEYS.includes(keys)) keysNotice.textContent = `${keys} is reserved.`;
    else if (owner) keysNotice.textContent = `${keys} is used by “${owner.name}”.`;
    else {
      keysInput.value = keys;
      keysNotice.textContent = `${keys} set. Save to keep it.`;
    }
  };
  return { keysInput, keysNotice };
}

// Opens or closes the editor under a row
export function toggleTagEditor(item, row) {
  if (row.nextElementSibling?.classList.contains("tag-editor")) return row.nextElementSibling.remove();
  const found = app.state.shortcuts.findIndex((entry) => entry.text === item.text);
  const index = found < 0 ? app.state.shortcuts.length : found;
  const tagsInput = createElement("input", {
    className: "wide",
    placeholder: "Tags, separated by commas",
    value: (item.tags ?? []).join(", "),
  });
  const nameInput = createElement("input", {
    className: "wide",
    placeholder: "Shortcut name",
    value: app.state.shortcuts[found]?.name ?? "",
  });
  const { keysInput, keysNotice } = createKeysField(index, app.state.shortcuts[found]?.keys);
  const saveButton = createButton(
    "Save",
    async () => {
      const shortcuts = [...app.state.shortcuts];
      const wantsShortcut = nameInput.value.trim() || keysInput.value;
      if (wantsShortcut) shortcuts[index] = { name: nameInput.value, text: item.text, keys: keysInput.value };
      else if (found >= 0) shortcuts.splice(found, 1);
      await send({ type: "tags", id: item.id, tags: tagsInput.value.split(",") });
      if (wantsShortcut || found >= 0) await saveSettings({ shortcuts });
    },
    { className: "primary" },
  );
  row.after(
    createElement(
      "div",
      { className: "tag-editor" },
      tagsInput,
      nameInput,
      keysInput,
      keysNotice,
      createActions(saveButton),
    ),
  );
  tagsInput.focus();
}
