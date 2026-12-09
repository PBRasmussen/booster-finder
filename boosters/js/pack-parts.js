// Pieces shared by the simple sheet list and the Jumpstart theme list.

import { byRarity, esc, perPack, scryfallLink } from "./format.js";
import { humanize } from "./labels.js";

/** Stacked rarity bar; omitted when there is only one rarity. */
export const rarityBar = (rs) =>
  Object.keys(rs).length > 1
    ? `<div class="rb">${byRarity(rs)
        .map(([k, x]) => `<i class="r-${k}" style="width:${x * 100}%"></i>`)
        .join("")}</div>`
    : "";

export const rarityKey = (rs) =>
  byRarity(rs)
    .map(
      ([k, x]) =>
        `<span class="rk"><i class="r-${k}"></i>${Object.keys(rs).length == 1 ? k : Math.round(x * 100) + "% " + k}</span>`,
    )
    .join("");

/** One MTGJSON sheet as a list item: cards per pack, name (linked), foil tag, size and rarities. */
export const sheetItem = (s) =>
  `<li${s.foil ? ' class="foil"' : ""}><span class="ct">${perPack(s.perPack)}</span><span>` +
  `${scryfallLink(s.untraced >= s.size ? null : s.query, esc(humanize(s.name)))}` +
  `${s.foil && !/foil/i.test(s.name) ? '<span class="fo">FOIL</span>' : ""}` +
  `<br><span class="rr">${s.size} card${s.size == 1 ? "" : "s"}</span>${rarityBar(s.rarity)}<span class="rr rkl">${rarityKey(s.rarity)}</span></span></li>`;
