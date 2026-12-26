import { detectSensitiveType } from "../../shared/sensitive-detection.js";
import { createElement, createIconButton, createButton, useText, createActions, maskedText } from "../components/elements.js";
import { createKeysField } from "../components/tag-editor.js";
import { byId, app, saveSettings } from "../app.js";

export function editShortcut(index) {
  const shortcut = app.state.shortcuts[index] ?? { name: "", text: "", keys: "" };
  const nameInput = createElement("input", { className: "wide", placeholder: "Name", value: shortcut.name });
  const textInput = createElement("textarea", {
    placeholder: "Text, with optional {blanks}",
    value: shortcut.text,
    rows: 6,
  });
  const { keysInput, keysNotice } = createKeysField(index, shortcut.keys);
  const saveButton = createButton("Save shortcut", () => {
    if (!textInput.value.trim()) return;
    if (!app.state.keepSensitive && detectSensitiveType(textInput.value))
      return void (saveButton.textContent = "Sensitive text, not saved");
    const shortcuts = [...app.state.shortcuts];
    shortcuts[index] = { name: nameInput.value, text: textInput.value, keys: keysInput.value };
    saveSettings({ shortcuts });
  });
  const deleteButton = createButton(
    "Delete shortcut",
    () => saveSettings({ shortcuts: app.state.shortcuts.toSpliced(index, 1) }),
    { className: "danger" },
  );
  deleteButton.hidden = !app.state.shortcuts[index];
  byId("content").replaceChildren(nameInput, textInput, keysInput, keysNotice, createActions(saveButton, deleteButton));
}

export function renderShortcuts(query) {
  const rows = app.state.shortcuts.map((shortcut, index) => {
    const row = createElement("div", { className: "row" });
    const hint = createElement("div", {
      className: "meta preview",
      textContent: maskedText({ text: shortcut.text, sensitiveType: detectSensitiveType(shortcut.text) }),
    });
    const useButton = createButton("", () => useText(shortcut.text, hint, row), {
      className: "plain grow",
      title: "Copy",
    });
    useButton.append(createElement("strong", { textContent: shortcut.name }), hint);
    row.append(
      useButton,
      createElement("span", { className: "field", textContent: shortcut.keys || "No keys" }),
      createIconButton("Edit", () => editShortcut(index)),
    );
    row.hidden = !(shortcut.name + shortcut.text).toLowerCase().includes(query);
    return row;
  });
  return [
    ...rows,
    createButton("New shortcut", () => editShortcut(app.state.shortcuts.length), { className: "outline" }),
  ];
}
