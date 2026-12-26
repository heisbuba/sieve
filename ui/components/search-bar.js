import { parseSearch } from "../../shared/search-query.js";
import { createElement, iconMarkup, createButton } from "./elements.js";
import { byId, app, render } from "../app.js";

export const matchesSearch = (item, rawQuery) => {
  const { text: query, isInRange } = parseSearch(rawQuery);
  return (
    isInRange(item.time) &&
    (!app.tagFilter.size || !!item.tags?.some((tag) => app.tagFilter.has(tag))) &&
    (item.text.toLowerCase().includes(query) ||
      !!item.tags?.some((tag) => `#${tag}`.includes(query) && query.startsWith("#")))
  );
};

function renderAgePills() {
  const searchBox = byId("searchBox");
  byId("agePills").hidden = searchBox.hidden || !searchBox.value.includes("age:");
  byId("agePills").replaceChildren(
    ...["0m-24h", "7d-30d", "3mo-6mo"].map((range) =>
      createButton(
        range,
        () => {
          searchBox.value = searchBox.value.replace(/age:\S*/, `age:${range}`);
          render();
        },
        { className: "chip" },
      ),
    ),
  );
}

export function toggleTag(tag) {
  if (!app.tagFilter.delete(tag)) app.tagFilter.add(tag);
  render();
}

export function renderSearchBar() {
  renderAgePills();
  const tags = [...new Set(app.state.items.flatMap((item) => item.tags ?? []))].sort();
  app.tagFilter.forEach((tag) => tags.includes(tag) || app.tagFilter.delete(tag));
  byId("tagChips").replaceChildren(
    ...[...app.tagFilter].map((tag) => createButton(`#${tag} ×`, () => toggleTag(tag), { className: "chip" })),
  );
  byId("tagMenu").replaceChildren(
    ...(tags.length
      ? tags.map((tag) =>
          createElement(
            "label",
            {},
            createElement("input", {
              type: "checkbox",
              checked: app.tagFilter.has(tag),
              onchange: () => toggleTag(tag),
            }),
            ` #${tag}`,
          ),
        )
      : ["No tags yet."]),
  );
}

export function setupSearchBar() {
  byId("tagButton").innerHTML = iconMarkup("Tag");
  byId("tagButton").onclick = () => (byId("tagMenu").hidden = !byId("tagMenu").hidden);
  byId("searchBox").oninput = render;
  document.addEventListener("click", (event) => {
    if (event.target.isConnected && !event.target.closest("#searchBar")) byId("tagMenu").hidden = true;
  });
}
