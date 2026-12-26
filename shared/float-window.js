const floatingUrl = () => chrome.runtime.getURL("ui/index.html?view=float");

export async function findFloatingWindow() {
  const [existing] = await chrome.runtime.getContexts({ documentUrls: [floatingUrl()] });
  return existing;
}

// Focuses the floating window, or opens one inside the current window's bounds
export async function openFloatingWindow() {
  const existing = await findFloatingWindow();
  if (existing) return chrome.windows.update(existing.windowId, { focused: true });
  const current = await chrome.windows.getLastFocused();
  await chrome.windows.create({
    url: floatingUrl(),
    type: "popup",
    width: 456,
    height: Math.min(600, current.height),
    left: Math.max(0, current.left + current.width - 456),
    top: current.top,
  });
}
