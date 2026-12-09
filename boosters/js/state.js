// Remembers the user's search, filters and sort between visits.

import { STORAGE_KEY } from "./config.js";

export function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); filters just won't persist.
  }
}
