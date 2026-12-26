import { createElement, createIconButton, createButton, maskedText } from "../components/elements.js";
import { byId, selectedIds, send, render } from "../app.js";

export const MERGE_SEPARATORS = {
  "New line": "\n",
  "Blank line": "\n\n",
  Space: " ",
  Comma: ", ",
  "Column (Tab)": "\t",
  Custom: null,
};

export function openMergePanel(items) {
  const panel = byId("mergePanel");
  const orderedItems = [...items];
  let separatorName = "New line";
  const closePanel = () => (panel.hidden = true);
  const customInput = createElement("input", { placeholder: "Custom separator", oninput: () => updateResult() });
  const pills = createElement("div", { className: "pills" });
  const orderList = createElement("div", { className: "order" });
  const result = createElement("div", { className: "result" });
  const notice = createElement("div", { className: "meta" });
  const getSeparator = () => MERGE_SEPARATORS[separatorName] ?? customInput.value;
  const getMergedText = () => orderedItems.map((item) => item.text).join(getSeparator());
  const updateResult = () => (result.textContent = orderedItems.map(maskedText).join(getSeparator()));

  const moveItem = (index, offset) => {
    const [moved] = orderedItems.splice(index, 1);
    orderedItems.splice(index + offset, 0, moved);
    draw();
  };

  function draw() {
    pills.replaceChildren(
      ...Object.keys(MERGE_SEPARATORS).map((name) =>
        createButton(
          name,
          () => {
            separatorName = name;
            draw();
          },
          { className: name === separatorName ? "active" : "" },
        ),
      ),
    );
    customInput.hidden = separatorName !== "Custom";
    orderList.replaceChildren(
      ...orderedItems.map((item, index) => {
        const upButton = createIconButton("Up", () => moveItem(index, -1));
        const downButton = createIconButton("Down", () => moveItem(index, 1));
        upButton.disabled = index === 0;
        downButton.disabled = index === orderedItems.length - 1;
        return createElement(
          "div",
          {},
          createElement("span", { className: "grow preview", textContent: maskedText(item) }),
          upButton,
          downButton,
        );
      }),
    );
    updateResult();
  }

  const saveButton = createButton(
    "Save as new item",
    async () => {
      const mergedText = getMergedText();
      if (mergedText.length > 100000) return void (notice.textContent = "Too long to save. Copy it instead.");
      const response = await send({ type: "add", text: mergedText });
      if (response?.refused) return void (notice.textContent = "Contains sensitive text, not saved.");
      selectedIds.clear();
      closePanel();
      render();
    },
    { className: "outline" },
  );

  panel.replaceChildren(
    createElement(
      "header",
      {},
      createElement("h2", { textContent: `Merge ${items.length} items` }),
      createIconButton("Close", closePanel),
    ),
    createElement("strong", { textContent: "Separate with" }),
    pills,
    customInput,
    createElement("strong", { textContent: "Order" }),
    orderList,
    createElement("strong", { textContent: "Result" }),
    result,
    notice,
    createElement(
      "div",
      { className: "actions end" },
      createButton("Cancel", closePanel),
      saveButton,
      createButton(
        "Copy merged",
        async () => {
          await navigator.clipboard.writeText(getMergedText());
          notice.textContent = "Copied to clipboard.";
        },
        { className: "primary" },
      ),
    ),
  );
  draw();
  panel.hidden = false;
}
