import { detectSensitiveType } from "../shared/sensitive-detection.js";

export const MAX_ITEM_LENGTH = 100000;

export const isBlockedSite = (host, blockedSites) =>
  blockedSites.some((site) => host === site || host.endsWith("." + site));

export function addItem(state, text, favorite = false, tags = []) {
  if (text.length > MAX_ITEM_LENGTH || (!state.saveEmpty && !text.trim())) return;
  const sensitiveType = detectSensitiveType(text);
  if (sensitiveType && !state.keepSensitive) return void state.droppedCount++;
  const existing = state.items.find((item) => item.text === text);
  state.items = state.items.filter((item) => item !== existing);
  state.items.unshift({
    id: crypto.randomUUID(),
    text,
    sensitiveType,
    time: Date.now(),
    createdAt: existing?.createdAt ?? existing?.time ?? Date.now(),
    favorite: favorite || !!existing?.favorite,
    useCount: countUse(state, existing),
    tags: cleanTags([...(existing?.tags ?? []), ...tags]),
  });
}

// Adds one use, ignoring duplicate reports of the same copy
export const countUse = (state, item) =>
  (item?.useCount ?? 0) + (state.frequentTab && item && Date.now() - item.time > 2000 ? 1 : 0);

// Favorite or tagged items
export const isKept = (item) => item.favorite || !!item.tags?.length;

export const cleanTags = (tags) => [
  ...new Set(tags.map((tag) => String(tag).trim().replace(/^#+/, "").toLowerCase()).filter(Boolean)),
];

// Applies age and count limits to unkept items
export function pruneItems(state) {
  const oldestAllowed = state.maxAgeDays ? Date.now() - state.maxAgeDays * 864e5 : 0;
  let keptCount = 0;
  state.items = state.items.filter(
    (item) =>
      isKept(item) || (item.time >= oldestAllowed && (!state.historyLimit || ++keptCount <= state.historyLimit)),
  );
}
