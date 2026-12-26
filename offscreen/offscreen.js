const clipboardBox = document.getElementById("clipboardBox");
let lastText;

function readClipboard() {
  clipboardBox.value = "";
  clipboardBox.select();
  document.execCommand("paste");
  return clipboardBox.value;
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.target !== "offscreen") return;
  clipboardBox.value = message.text;
  clipboardBox.select();
  document.execCommand("copy");
  reply(true);
});

// Polls the clipboard for new text
if (location.search === "?watch") {
  // Skips text already on the clipboard
  lastText = readClipboard();
  setInterval(() => {
    const text = readClipboard();
    if (!text || text === lastText) return;
    lastText = text;
    chrome.runtime.sendMessage({ type: "clipboard", text });
  }, 800);
}
