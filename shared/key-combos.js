globalThis.RESERVED_KEYS = [
  "Ctrl+C",
  "Ctrl+X",
  "Ctrl+V",
  "Ctrl+N",
  "Ctrl+T",
  "Ctrl+Z",
  "Ctrl+W",
  "Ctrl+Shift+N",
  "Ctrl+Shift+T",
  "Ctrl+Shift+W",
  "Alt+Shift+V",
];

// Returns a name like "Alt+Shift+K", or null without Ctrl or Alt
globalThis.describeKeys = function (event) {
  if (!(event.ctrlKey || event.altKey) || /^(Control|Alt|Shift|Meta)/.test(event.code)) return null;
  const keyName = event.code.replace(/^(Key|Digit)/, "");
  return [event.ctrlKey && "Ctrl", event.altKey && "Alt", event.shiftKey && "Shift", keyName].filter(Boolean).join("+");
};
