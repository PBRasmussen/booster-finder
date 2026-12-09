// The "What's in this pack" panel shown under a booster row.

import { BOOSTER_KINDS, SET_NAMES } from "./config.js";
import { esc, extLink, joinAnd, scryfallSearchUrl } from "./format.js";
import { jumpstartList } from "./jumpstart.js";
import { sheetItem } from "./pack-parts.js";
import { slotView } from "./slots.js";

const SOURCE = (code) => `Source: MTGJSON booster data (${esc(code)}).`;

/** Link to every card the pack can contain, plus a line about The List if relevant. */
function headerLinks(pack) {
  const { allQuery, extra } = pack;
  const listSize = extra ? extra.listSize : 0;
  const listQueries = extra ? extra.listQueries : null;
  let list = "";
  if (listSize && !listQueries)
    list = `<span class="pkl">The other ${listSize.toLocaleString()} possible cards are reprints from The List; each colour slot below links to its own.</span>`;
  else if (listQueries)
    list = `<span class="pkl">The List cards this booster can contain (${listSize}): ${listQueries
      .map((q, i) => extLink(scryfallSearchUrl(q), listQueries.length > 1 ? "part " + (i + 1) : "open"))
      .join(" · ")}</span>`;
  const btnText =
    listSize && !listQueries
      ? "Cards exclusive to this booster"
      : "Every card this pack can contain" + (listSize ? " (except The List)" : "");
  const btn = allQuery ? extLink(scryfallSearchUrl(allQuery), `${btnText}, on Scryfall ↗`, 'class="pka"') : "";
  return btn + list;
}

/** Explanatory notes shown above the slot list. */
function packNotes(pack, isJumpstart) {
  const { kind, approximate, layouts, extra, sheets } = pack;
  const notes = [];
  if (approximate)
    notes.push(
      `MTGJSON has no data for this exact booster, so this shows the ${esc(BOOSTER_KINDS[kind] || kind)} from the same set. Treat it as approximate.`,
    );
  if (isJumpstart)
    notes.push('Each pack is one themed half-deck; "3.3%" means about 3.3% of packs are that theme (any version of it).');
  else if (!pack.slots)
    notes.push(
      layouts > 1
        ? `${layouts} possible pack layouts; counts are averages per pack, so "1 in 4" means about one pack in four has it.`
        : "Counts are cards per pack.",
    );
  if (extra) {
    const setName = (c) => SET_NAMES[c] || c.toUpperCase();
    const others = extra.fullSets.filter((c) => c !== "plst");
    const bits = [];
    if (others.length)
      bits.push(
        `it shows every card in ${joinAnd(others.map(setName))}, ${others.length > 1 ? "and this booster only draws on part of each" : "including some that don't come in this booster"}`,
      );
    if (extra.partialSets.length)
      bits.push(`it may show a handful of ${joinAnd(extra.partialSets.map(setName))} cards that aren't in this booster`);
    if (bits.length)
      notes.push(
        'Scryfall limits how long a search can be, so the "every card" link is approximate: ' +
          joinAnd(bits) +
          ". The links on individual slots are more precise.",
      );
  }
  const untraced = sheets.reduce((x, s) => x + (s.untraced || 0), 0);
  if (untraced)
    notes.push(
      `${untraced} card${untraced == 1 ? "" : "s"} in MTGJSON's list for this pack couldn't be traced to a set, so ${untraced == 1 ? "it isn't" : "they aren't"} in the Scryfall links.`,
    );
  return notes;
}

/** Panel HTML for a booster, or "" if there is no MTGJSON data for it. */
export function packPanelHtml(data, slug) {
  const pack = data.packs[slug];
  if (!pack) return "";
  const isJumpstart = /^jumpstart/.test(pack.kind);
  const notes = packNotes(pack, isJumpstart);
  const head = (n) => `<div class="pkh">${headerLinks(pack)}<p>${n.join(" ")}</p></div>`;

  if (pack.slots)
    return head(notes) + slotView(pack, data.showcaseOdds[slug]) + `<p class="src">${SOURCE(pack.setCode)}</p>`;

  let items;
  if (isJumpstart) {
    const j = jumpstartList(pack);
    items = j.html;
    if (j.note) notes.push(j.note);
  } else {
    items = pack.sheets
      .slice()
      .sort((a, b) => b.perPack - a.perPack)
      .map(sheetItem)
      .join("");
  }
  return head(notes) + `<ol>${items}</ol><p class="src">${SOURCE(pack.setCode)} Click a slot to see just its cards.</p>`;
}

/** Table row wrapping the panel. */
export const packRowHtml = (data, slug) =>
  `<tr class="pkr"><td colspan="4"><div class="pkb">${packPanelHtml(data, slug)}</div></td></tr>`;
