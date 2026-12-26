import { render } from "../app.js";

export function createElement(tag, properties = {}, ...children) {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children);
  return element;
}

export const ICON_PATHS = {
  Tag: "M3 12V4h8l10 10-8 8zM7.5 8h.01",
  Float: "M4 5h16v14H4zM12 12h6v5h-6z",
  Favorite: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z",
  Edit: "M4 20h4L19 9l-4-4L4 16z",
  Delete: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  Settings:
    "M10.3 2h3.4l.5 2.7 1.7.7 2.3-1.6 2.4 2.4-1.6 2.3.7 1.7 2.8.5v3.4l-2.8.5-.7 1.7 1.6 2.3-2.4 2.4-2.3-1.6-1.7.7-.5 2.8h-3.4l-.5-2.8-1.7-.7-2.3 1.6-2.4-2.4 1.6-2.3-.7-1.7-2.8-.5v-3.4l2.8-.5.7-1.7-1.6-2.3 2.4-2.4 2.3 1.6 1.7-.7zM12 9a3 3 0 100 6 3 3 0 000-6z",
  Back: "M19 12H5M11 6l-6 6 6 6",
  Add: "M12 5v14M5 12h14",
  Copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  Merge: "M12 21v-8M12 13L6 5M12 13l6-8M6 9V5h4M18 9V5h-4",
  Up: "M6 15l6-6 6 6",
  Down: "M6 9l6 6 6-6",
  Close: "M6 6l12 12M18 6L6 18",
};
export const iconMarkup = (name) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${ICON_PATHS[name]}"/></svg>`;

export function createIconButton(name, onclick, extraClass = "") {
  const button = createElement("button", { onclick, title: name, ariaLabel: name, className: `icon ${extraClass}` });
  button.innerHTML = iconMarkup(name);
  return button;
}

export function formatAge(time) {
  const minutes = Math.floor((Date.now() - time) / 60000);
  if (minutes < 1) return "Just copied";
  if (minutes < 60) return `${minutes}m ago`;
  return minutes < 1440 ? `${Math.floor(minutes / 60)}h ago` : `${Math.floor(minutes / 1440)}d ago`;
}

export const createButton = (label, onclick, properties = {}) =>
  createElement("button", { textContent: label, onclick, title: label, ...properties });

export const maskedText = (item) =>
  item.sensitiveType ? "•••• •••• " + (item.text.trim().length >= 12 ? item.text.trim().slice(-4) : "") : item.text;

export async function copyText(text, button) {
  await navigator.clipboard.writeText(text);
  chrome.runtime.sendMessage({ type: "used", text });
  button.textContent = "Copied";
}

// Copies text, asking for {blank} values first
export function useText(text, button, container) {
  const blanks = [...new Set(text.match(/\{\w+\}/g))];
  if (!blanks.length) return copyText(text, button);
  const inputs = blanks.map((blank) => createElement("input", { className: "wide", placeholder: blank.slice(1, -1) }));
  const fillButton = createButton("Copy filled text", () =>
    copyText(
      blanks.reduce((filled, blank, index) => filled.replaceAll(blank, () => inputs[index].value), text),
      fillButton,
    ),
  );
  button.disabled = true;
  container.after(createElement("div", {}, ...inputs, fillButton));
}

export const createActions = (...buttons) =>
  createElement("div", { className: "actions" }, ...buttons, createButton("Cancel", render));
