// Jumpstart packs: each pack is one themed half-deck, so list themes with their odds.

import { JUMPSTART_RARE_POOLS, JUMPSTART_THEME_TIERS } from "./config.js";
import { esc, percent, scryfallLink } from "./format.js";
import { humanize } from "./labels.js";
import { rarityBar, rarityKey, sheetItem } from "./pack-parts.js";

const TIER_NAMES = { C: "Common theme", R: "Rare theme", M: "Mythic theme" };
const TIER_CLASSES = { C: "r-common", R: "r-rare", M: "r-mythic" };
/** When MTGJSON lists 4/2/1 versions of a theme, the count gives its rarity. */
const TIER_BY_VERSIONS = { 1: "M", 2: "R", 4: "C" };
/** Assumed relative frequency of common/rare/mythic themes, as in the original Jumpstart. */
const TIER_WEIGHTS = { C: 4, R: 2, M: 1 };

const themeTier = (setCode, theme) =>
  JUMPSTART_THEME_TIERS[setCode]?.[theme.toLowerCase().replace(/[^a-z0-9]/g, "")] || null;

const isRareSheet = (name) => /^rareMythic|Rare$/.test(name);
/** Link a sheet's cards unless every card in it is untraced. */
const sheetLink = (s, text) => scryfallLink(s.untraced >= s.size ? null : s.query, text);

/** @returns {{ html: string, note: string|null }} list items for the pack panel and an optional note */
export function jumpstartList(pack) {
  const { setCode, kind, sheets } = pack;
  const themes = {};
  for (const s of sheets)
    if (s.perPack < 1 && !isRareSheet(s.name)) {
      const theme = s.name.replace(/Foils$/, "").replace(/\d+$/, "");
      const t = (themes[theme] = themes[theme] || { versions: [], foils: [] });
      (/Foils$/.test(s.name) ? t.foils : t.versions).push(s);
    }
  const rarePools = JUMPSTART_RARE_POOLS[setCode + "|" + kind];
  const rareSheetFor = (colour) =>
    sheets.find((s) => isRareSheet(s.name) && s.name.toLowerCase().includes(colour.toLowerCase()));

  // Fixed sheets (and rare sheets not tied to a colour) first.
  let html = sheets
    .filter((s) => s.perPack >= 1 || (isRareSheet(s.name) && !rarePools))
    .sort((a, b) => b.perPack - a.perPack)
    .map(sheetItem)
    .join("");

  const entries = Object.entries(themes).map(([theme, g]) => ({
    theme,
    g,
    p: g.versions.reduce((x, s) => x + s.perPack, 0),
    tier: themeTier(setCode, theme),
  }));
  const counts = entries.map((e) => e.g.versions.length);
  const tierFromVersions = Math.max(...counts) == 4 && counts.every((c) => c == 1 || c == 2 || c == 4);
  const estimated = !tierFromVersions && entries.length && entries.every((e) => e.tier);
  if (estimated) {
    const total = entries.reduce((x, e) => x + TIER_WEIGHTS[e.tier], 0);
    entries.forEach((e) => (e.p = TIER_WEIGHTS[e.tier] / total));
  }

  html += entries
    .sort((a, b) => b.p - a.p || a.theme.localeCompare(b.theme))
    .map(({ theme, g, p, tier: t }) => {
      const tier = tierFromVersions ? TIER_BY_VERSIONS[g.versions.length] : t;
      const rs = {};
      for (const s of g.versions)
        for (const [k, x] of Object.entries(s.rarity)) rs[k] = (rs[k] || 0) + x / g.versions.length;
      const versions =
        g.versions.length > 1
          ? `<span class="rr">${g.versions.length} versions: ${g.versions.map((s, i) => sheetLink(s, "v" + (i + 1))).join(" · ")}</span><br>`
          : `<span class="rr">${sheetLink(g.versions[0], "card list")}${g.foils.length ? " · " + scryfallLink(g.foils[0].query, "foils") : ""}</span><br>`;
      const tierTag = tier
        ? ` <span class="tier"><i class="${TIER_CLASSES[tier]}"></i>${TIER_NAMES[tier]}</span>`
        : "";
      let rare = "";
      const colour = rarePools && rarePools[theme];
      const r = colour && rareSheetFor(colour);
      if (r) {
        const mythic = r.rarity.mythic ? Math.round(r.rarity.mythic * 100) : 0;
        rare = `<div class="plusr">+ 1 ${sheetLink(r, "rare or mythic")} from the ${esc(colour[0].toUpperCase() + colour.slice(1))} pool (${r.size} cards${mythic ? ", " + mythic + "% mythic" : ""})</div>`;
      }
      return (
        `<li><span class="ct">${estimated ? "~" : ""}${percent(p)}</span><span><b>${esc(humanize(theme))}</b>${tierTag}<br>${versions}` +
        `<span class="rr">${g.versions[0].size}-card half-deck</span>${rarityBar(rs)}<span class="rr rkl">${rarityKey(rs)}</span>${rare}</span></li>`
      );
    })
    .join("");

  const note = estimated
    ? 'Wizards hasn\'t published exact theme odds for this booster, and MTGJSON treats every theme the same, so the "~" figures assume common themes are 4× and rare themes 2× as frequent as mythic ones, as in the original Jumpstart. Rarity labels from the MTG Wiki.'
    : null;
  return { html, note };
}
