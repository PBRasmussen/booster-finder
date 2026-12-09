// Turns MTGJSON sheet names ("rareMythicWithShowcase", "foilFrcOrBraintwister") into readable labels.

import { BONUS_SHEETS, LABEL_RULES, SHEET_CODE_NAMES, SLOT_LABEL_OVERRIDES } from "./config.js";
import { joinAnd } from "./format.js";

/** camelCase → "Camel Case", with "1In4" → " (1 in 4)". */
export const humanize = (s) =>
  s
    .replace(/(\d+)In(\d+)/, " (1 in $2)")
    .replace(/([a-z])([A-Z0-9])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());

/** Label from the sheet name alone, using LABEL_RULES. */
export function basicLabel(name) {
  let s = humanize(name);
  for (const [pattern, replacement] of LABEL_RULES) s = s.replace(pattern, replacement);
  return s.replace(/\s+/g, " ").trim();
}

const setCodesIn = (query) => [...query.matchAll(/e:(\w+)/g)].map((m) => m[1]);

/**
 * Labels for the sheets of one booster. Knowing the booster's set code and each sheet's Scryfall
 * query lets it name the extra sets a slot draws from ("Uncommon (Breaking News)").
 */
export class SheetLabeler {
  /** @param setCode lower-case set code; @param sheetsByName name → decoded sheet */
  constructor(setCode, sheetsByName) {
    this.code = setCode;
    this.sheets = sheetsByName;
  }

  queryText(name) {
    return [].concat(this.sheets[name].query || []).join(" ").toLowerCase();
  }

  label(name) {
    if (!this.sheets[name]) return basicLabel(name);
    const override = SLOT_LABEL_OVERRIDES[this.code + "|" + name];
    if (override) return override;
    const label = this.labelWithSheetCode(name);
    const codes = [...new Set(setCodesIn(this.queryText(name)))];
    const extra = codes
      .filter((c) => c !== this.code && BONUS_SHEETS[c] && !BONUS_SHEETS[c][1].test(label))
      .map((c) => BONUS_SHEETS[c][0]);
    if (!extra.length) return label;
    // Every set in the query is a bonus sheet: name them outright.
    if (codes.every((c) => BONUS_SHEETS[c] && c !== this.code)) return `${label} (${joinAnd(extra)})`;
    const incl = label.match(/^(.*) \(incl\. (.*)\)$/);
    return incl
      ? `${incl[1]} (incl. ${joinAnd([incl[2], ...extra])})`
      : `${label} (incl. ${joinAnd(extra)})`;
  }

  /** Handles a set code embedded in the sheet name, e.g. "nonFoilBoosterfunOrTmc". */
  labelWithSheetCode(name) {
    if (!this.sheets[name]) return basicLabel(name);
    const q = this.queryText(name);
    const tokens = name.match(/[A-Z]?[a-z0-9]+/g) || [];
    const codeToken = tokens.find(
      (x) =>
        (SHEET_CODE_NAMES[x.toLowerCase()] || x.toLowerCase() === this.code) &&
        q.includes("e:" + x.toLowerCase()),
    );
    if (!codeToken) return basicLabel(name);
    const c = codeToken.toLowerCase();
    const idx = tokens.indexOf(codeToken);
    const drop = new Set([codeToken]);
    if (idx > 0 && tokens[idx - 1] === "And") drop.add("And");
    const restName = tokens
      .filter((x) => !drop.has(x))
      .map((x, i) => (i ? x[0].toUpperCase() + x.slice(1) : x.toLowerCase()))
      .join("");
    const rest = restName ? basicLabel(restName) : "";
    // The booster's own set code adds nothing: drop it.
    if (c === this.code) return rest || basicLabel(name);
    const otherSets = setCodesIn(q).filter((x) => x !== c);
    const setName = SHEET_CODE_NAMES[c];
    if (!rest) return setName;
    if (rest.toLowerCase().split(" ").includes(setName.split(" ")[0].toLowerCase())) return rest;
    return otherSets.length ? `${rest} or ${setName}` : `${rest} (${setName})`;
  }
}
