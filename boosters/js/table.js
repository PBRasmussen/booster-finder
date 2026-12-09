// The main booster table and the header stats.

import { COUNTRIES, ICONS } from "./config.js";
import { cardmarketBoosterUrl, cardmarketUserUrl, esc, extLink, gbp, scryfallSearchUrl } from "./format.js";
import { ukIsBest } from "./pricing.js";

export function statsHtml(visible, n, capOn) {
  const stat = (num, text, cls = "") =>
    `<div class="stat"><b${cls ? ` class="${cls}"` : ""}>${num}</b><span>${text}</span></div>`;
  return (
    stat(visible.length, `boosters${capOn ? " under £10 a pack" : ""}`) +
    stat(visible.filter((r) => r.ukPerPack != null).length, `have a UK seller with ${n}+`, "uk") +
    stat(visible.filter(ukIsBest).length, "where UK is cheapest incl. postage", "uk")
  );
}

export const sellerLink = (name, cls = "") =>
  extLink(cardmarketUserUrl(name), esc(name), `class="sln ${cls}" title="${esc(name)} on Cardmarket"`);

/** Cheapest seller for one side (UK or EU), with the runner-up. */
function offerCell(offers, hasMore, side, n) {
  if (!offers.length) return `<span class="none">No seller with ${n}+</span>`;
  const x = offers[0];
  const next = offers[1] ? `next: ${sellerLink(offers[1].seller, "sm")} ${gbp(offers[1].total / n)}/pack` : "";
  return (
    `<div class="p ${side}">${gbp(x.total / n)}<span class="vat">a pack, buying ${n}</span></div>` +
    `<div class="who">${sellerLink(x.seller)}<span class="wm">${side === "eu" ? esc(COUNTRIES[x.countryId]) + " · " : ""}${x.qty} in stock</span></div>` +
    (n > 1
      ? `<div class="one">1 pack: <b>${x.postForOne != null ? gbp(x.price + x.postForOne) : "—"}</b> incl. post</div>`
      : "") +
    `<div class="s">${gbp(x.price)} a pack${x.vat ? " (incl. 20% VAT)" : ""} · ${n} for ${gbp(x.total)} (${gbp(x.post)} post)</div>` +
    `<div class="more">${offers.length}${hasMore ? "+" : ""} seller${offers.length == 1 && !hasMore ? "" : "s"} with ${n}+${next ? " · " + next : ""}</div>`
  );
}

/** Scryfall link for a booster: its exact card pool if known, else the set. */
function scryfallBoosterUrl(data, slug) {
  const pack = data.packs[slug];
  if (pack && pack.allQuery) return scryfallSearchUrl(pack.allQuery);
  const set = data.scryfallSets[slug];
  if (!set) return null;
  return set.boosterOnly
    ? scryfallSearchUrl("e:" + set.setCode + " is:booster", "cards")
    : `https://scryfall.com/sets/${encodeURIComponent(set.setCode)}`;
}

function nameCell(data, r, isOpen) {
  const tag = ukIsBest(r)
    ? '<span class="best u">UK best</span>'
    : r.euPerPack != null && r.ukPerPack != null
      ? '<span class="best e">EU best</span>'
      : "";
  const prefixed = r.name.match(/^(Magic: The Gathering\s*\|\s*)(.*)$/);
  const pack = data.packs[r.slug];
  const sf = scryfallBoosterUrl(data, r.slug);
  const packBtn = pack
    ? `<button class="chipb pkt" data-s="${esc(r.slug)}" aria-expanded="${isOpen}">${ICONS.pack}What's in this pack</button>`
    : "";
  const sfTitle = pack && pack.allQuery ? "Every card this pack can contain" : "Cards from " + esc(data.scryfallSets[r.slug]?.setName);
  const sfBtn = sf ? extLink(sf, `${ICONS.scryfall}Scryfall`, `class="chipb" title="${sfTitle}"`) : "";
  return (
    `<td class="nm">${prefixed ? '<span class="pre">Magic: The Gathering</span>' : ""}` +
    extLink(cardmarketBoosterUrl(r.slug), esc(prefixed ? prefixed[2] : r.name), 'class="bn"') +
    ` ${tag}<div class="acts">${packBtn}${sfBtn}</div></td>`
  );
}

function gapCell(g) {
  if (g == null) return '<td class="gap" data-l="UK vs EU"><span class="none">—</span></td>';
  const sign = g > 0 ? "+" : g < 0 ? "−" : "";
  const note = g > 0 ? "UK dearer" : g < 0 ? "UK cheaper" : "same";
  return `<td class="gap" data-l="UK vs EU"><span class="gp g ${g <= 0 ? "uk" : "eu"}">${sign}${gbp(Math.abs(g))}</span><div class="s">${note}</div></td>`;
}

/** One booster row, plus its pack panel row when expanded. */
export function rowHtml(data, r, n, isOpen, packPanel) {
  return (
    `<tr>${nameCell(data, r, isOpen)}` +
    `<td data-l="Cheapest UK seller"><div class="sell uk">${offerCell(r.uk, r.ukHasMore, "uk", n)}</div></td>` +
    `<td data-l="Cheapest EU seller"><div class="sell eu">${offerCell(r.eu, r.euHasMore, "eu", n)}</div></td>` +
    `${gapCell(r.gap)}</tr>` +
    (isOpen ? packPanel(r.slug) : "")
  );
}

const SORT_VALUE = {
  name: (r) => r.name.toLowerCase(),
  uk: (r) => r.ukPerPack,
  eu: (r) => r.euPerPack,
  gap: (r) => r.gap,
  best: (r) => r.best,
};

/** Sort rows by `key` in direction `dir` (1 or -1); missing values go last, ties by best price. */
export function sortRows(rows, key, dir) {
  const val = SORT_VALUE[key] || SORT_VALUE.best;
  return rows.sort((a, b) => {
    const x = val(a),
      y = val(b);
    if (x == null && y == null) return a.best - b.best;
    if (x == null) return 1;
    if (y == null) return -1;
    return (x < y ? -1 : x > y ? 1 : 0) * dir || a.best - b.best;
  });
}
