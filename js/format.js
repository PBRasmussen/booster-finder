// Small formatting and HTML helpers shared by every view.

import { RARITY_ORDER } from "./config.js";

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escape text for use in HTML content or attributes. */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESCAPES[c]);

export const gbp = (n) => "£" + n.toFixed(2);

/** "a" / "an" + lower-cased noun. */
export const withArticle = (s) => (/^[aeiou]/i.test(s) ? "an " : "a ") + s.toLowerCase();

/** ["a","b","c"] → "a, b and c". */
export const joinAnd = (a) =>
  a.length <= 2 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];

/** A probability as a percentage, with more precision for small values. */
export const percent = (p) =>
  p >= 0.1
    ? Math.round(p * 100) + "%"
    : p >= 0.01
      ? Math.round(p * 1000) / 10 + "%"
      : +(p * 100).toPrecision(2) + "%";

/** "every pack" or "12% of packs". */
export const ofPacks = (p) => (p >= 0.995 ? "every pack" : percent(p) + " of packs");

/** Average cards per pack: "×5.8" when common, "1 in 5" when rare. */
export const perPack = (a) => (a >= 0.5 ? "×" + Math.round(a * 10) / 10 : "1 in " + Math.round(1 / a));

/** Entries of a {rarity: share} object, rarest first. */
export const byRarity = (o) =>
  Object.entries(o).sort((x, y) => RARITY_ORDER.indexOf(x[0]) - RARITY_ORDER.indexOf(y[0]));

/** External link that opens in a new tab. */
export const extLink = (href, html, attrs = "") =>
  `<a${attrs ? " " + attrs : ""} href="${href}" target="_blank" rel="noopener">${html}</a>`;

export const scryfallSearchUrl = (query, unique = "prints") =>
  `https://scryfall.com/search?q=${encodeURIComponent(query)}&unique=${unique}&order=set`;

/** Link to a Scryfall search, or plain text when there is no query. */
export const scryfallLink = (query, html) => (query ? extLink(scryfallSearchUrl(query), html) : html);

export const cardmarketBoosterUrl = (slug) =>
  `https://www.cardmarket.com/en/Magic/Products/Boosters/${encodeURIComponent(slug)}?language=1`;

export const cardmarketUserUrl = (name) =>
  `https://www.cardmarket.com/en/Magic/Users/${encodeURIComponent(name)}`;

/** Split a search box value into lower-case words. */
export const searchTerms = (s) => s.trim().toLowerCase().split(/\s+/).filter(Boolean);
