import {
  createElement,
  createIconButton,
  formatAge,
  createButton,
  maskedText,
  useText,
  createActions,
} from "./elements.js";
import { toggleTagEditor } from "./tag-editor.js";
import { selectedIds, app, send, render } from "../app.js";

export function editItem(item, row) {
  const editor = createElement("textarea", { value: item.text, rows: 5 });
  const saveButton = createButton("Save changes", async () => {
    const response = await send({ type: "edit", id: item.id, text: editor.value });
    if (response?.refused) saveButton.textContent = "Sensitive text, not saved";
  });
  row.replaceWith(createElement("div", {}, editor, createActions(saveButton)));
}

export function createItemRow(item) {
  const preview = maskedText(item);
  const meta = createElement("div", { className: "meta" });
  if (item.sensitiveType) meta.append(createElement("span", { className: "tag", textContent: item.sensitiveType }));
  meta.append(`${formatAge(item.time)}, ${item.text.length} characters`);
  if (app.activeTab === "Frequent") meta.append(`, used ${item.useCount} times`);
  item.tags?.forEach((tag) => meta.append(createElement("span", { className: "label", textContent: `#${tag}` })));
  const shortcut = app.state.shortcuts.find((entry) => entry.text === item.text);
  if (shortcut?.keys) meta.append(createElement("span", { className: "keycap", textContent: shortcut.keys }));
  const row = createElement("div", { className: selectedIds.has(item.id) ? "row selected" : "row" });
  const textButton = createButton("", () => useText(item.text, meta, row), { className: "plain grow", title: "Copy" });
  textButton.append(createElement("div", { className: "preview", textContent: preview }), meta);
  const checkbox = createElement("input", {
    type: "checkbox",
    checked: selectedIds.has(item.id),
    ariaLabel: "Select item",
    onchange: () => {
      checkbox.checked ? selectedIds.add(item.id) : selectedIds.delete(item.id);
      render();
    },
  });
  row.append(
    checkbox,
    textButton,
    createIconButton("Favorite", () => send({ type: "favorite", id: item.id }), item.favorite ? "favorite" : ""),
    Object.assign(
      createIconButton("Tag", () => toggleTagEditor(item, row)),
      { title: "Tags and shortcut", ariaLabel: "Tags and shortcut" },
    ),
    createIconButton("Edit", () => editItem(item, row)),
    createIconButton("Delete", () => send({ type: "delete", ids: [item.id] })),
  );
  return row;
}
