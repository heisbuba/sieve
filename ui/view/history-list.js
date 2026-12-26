import { createElement, createIconButton, createButton, createActions } from "../components/elements.js";
import { createItemRow } from "../components/item-row.js";
import { openMergePanel } from "./merge-panel.js";
import { matchesSearch } from "../components/search-bar.js";
import { byId, selectedIds, app, send, render } from "../app.js";

export function addNewItem() {
  const editor = createElement("textarea", { placeholder: "Type or paste text", rows: 6 });
  const saveButton = createButton("Save", async () => {
    if (!editor.value.trim()) return;
    const response = await send({ type: "add", text: editor.value, favorite: app.activeTab === "Favorites" });
    if (response?.refused) saveButton.textContent = "Sensitive text, not saved";
  });
  byId("content").replaceChildren(editor, createActions(saveButton));
  editor.focus();
}

export function createToolbar(visibleItems) {
  const selected = visibleItems.filter((item) => selectedIds.has(item.id));
  const ids = selected.map((item) => item.id);
  const selectAll = createElement("input", {
    type: "checkbox",
    ariaLabel: "Select all",
    title: "Select all",
    checked: !!selected.length && selected.length === visibleItems.length,
    indeterminate: !!selected.length && selected.length < visibleItems.length,
    onchange: () => {
      visibleItems.forEach((item) => (selectAll.checked ? selectedIds.add(item.id) : selectedIds.delete(item.id)));
      render();
    },
  });
  const createTool = (icon, label, onclick, minimum = 1) => {
    const button = createIconButton(icon, onclick);
    Object.assign(button, { title: label, ariaLabel: label, disabled: selected.length < minimum });
    return button;
  };
  const copyButton = createTool("Copy", "Copy selected", async () => {
    await navigator.clipboard.writeText(selected.map((item) => item.text).join("\n"));
    copyButton.title = "Copied";
    countLabel.textContent = `${selected.length} copied`;
  });
  const countLabel = createElement("span", {
    className: "count",
    textContent: `${selected.length} of ${visibleItems.length} selected`,
  });
  return createElement(
    "div",
    { className: "toolbar" },
    selectAll,
    createTool("Favorite", "Favorite selected", () => send({ type: "favoriteSelected", ids })),
    copyButton,
    createTool("Merge", "Merge selected", () => openMergePanel(selected), 2),
    createTool("Delete", "Delete selected", () => {
      selectedIds.clear();
      send({ type: "delete", ids });
    }),
    countLabel,
    Object.assign(createIconButton("Add", addNewItem), { title: "New item", ariaLabel: "New item" }),
  );
}

export function renderItems(query) {
  const isFrequent = app.activeTab === "Frequent";
  const sortValue = (item) =>
    isFrequent ? item.useCount : app.state.sortBy === "created" ? (item.createdAt ?? item.time) : item.time;
  const items = app.state.items
    .filter(
      (item) =>
        (app.activeTab !== "Favorites" || item.favorite) &&
        (!isFrequent || (item.useCount && !item.sensitiveType)) &&
        matchesSearch(item, query),
    )
    .sort((first, second) => sortValue(second) - sortValue(first));
  const rows = items.map(createItemRow);
  if (rows.length && app.activeTab === "Favorites") {
    rows.push(
      createElement("p", {
        className: "meta",
        textContent: "Favorites and tagged items are never removed by the history limit or age rules.",
      }),
    );
  }
  if (!rows.length)
    rows.push(createElement("p", { textContent: query ? "No matches." : "Nothing here yet. Copy some text." }));
  return [createToolbar(items), ...rows];
}
