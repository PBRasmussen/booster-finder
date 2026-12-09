// Slot-by-slot view of a booster ("In every pack" / "Sometimes"), built from MTGJSON pack layouts.

import { BONUS_SHEETS, RARITY_SCORE, SET_NAMES, SHEET_CODE_NAMES } from "./config.js";
import { byRarity, esc, ofPacks, percent, scryfallLink, scryfallSearchUrl, extLink, withArticle } from "./format.js";
import { SheetLabeler } from "./labels.js";

const inPacks = (p) => "in " + ofPacks(p);

/** Split two labels into shared words and the differing parts: "Foil rare" / "Rare" → head "Rare". */
function factor(a, b) {
  const withoutFoil = (s) => s.replace(/\s*\bFoil\b\s*/i, " ").replace(/\s+/g, " ").trim();
  if (withoutFoil(a) === withoutFoil(b) && a !== b) {
    const foil = /\bfoil\b/i;
    return {
      head: withoutFoil(a),
      a: foil.test(a) ? "foil" : "non-foil",
      b: foil.test(b) ? "foil" : "non-foil",
    };
  }
  const A = a.split(" "),
    B = b.split(" ");
  let i = 0;
  while (i < A.length - 1 && i < B.length - 1 && A[i] === B[i]) i++;
  let j = 0;
  while (j < A.length - 1 - i && j < B.length - 1 - i && A[A.length - 1 - j] === B[B.length - 1 - j]) j++;
  const head = [...A.slice(0, i), ...A.slice(A.length - j)].join(" ");
  if (!head) return { head: "", a, b };
  const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  return { head, a: lc(A.slice(i, A.length - j).join(" ")), b: lc(B.slice(i, B.length - j).join(" ")) };
}

/** Rarity bar plus key for one slot. */
function rarityHtml(rs) {
  if (!Object.keys(rs || {}).length) return "";
  const entries = byRarity(rs);
  const single = entries.length == 1;
  return (
    `<div class="rb">${entries.map(([k, x]) => `<i class="r-${k}" style="width:${x * 100}%"></i>`).join("")}</div>` +
    `<span class="slk">${entries.map(([k, x]) => (single ? k : Math.round(x * 100) + "% " + k[0].toUpperCase())).join(" · ")}</span>`
  );
}

const rowHtml = (r) =>
  `<li class="slr" title="${esc(r.tip)}"><span class="slc">${r.cnt}</span><span class="slm">${r.h}${r.sub ? `<span class="sls">${r.sub}</span>` : ""}${r.after || ""}</span><span class="slb">${rarityHtml(r.rs)}</span></li>`;

export function slotView(pack, showcaseOdds) {
  const { sheets, slots } = pack;
  const hasList = !!(pack.extra && pack.extra.listSize && !pack.extra.listQueries);
  const by = {};
  for (const s of sheets) by[s.name] = s;
  const labeler = new SheetLabeler(String(pack.setCode).toLowerCase(), by);
  const label = (nm) => labeler.label(nm);

  const used = new Set();
  const always = [],
    some = [];

  /** Sort key for "in every pack": rarest first, foils after, lands last. */
  const score = (nm) => {
    const s = by[nm];
    if (/land|basic/i.test(nm)) return 5;
    let x = 0,
      t = 0;
    if (s)
      for (const [k, v] of Object.entries(s.rarity))
        if (RARITY_SCORE[k] != null) {
          x += RARITY_SCORE[k] * v;
          t += v;
        }
    let r = t ? x / t : 3;
    if (/foil/i.test(nm)) r += 1.2;
    return r;
  };

  /** How often a slot appears (pres) and its min/max card count. */
  const info = (nm) => {
    const d = slots[nm].dist;
    const pres = 1 - (d[0] || 0);
    const counts = Object.keys(d)
      .map(Number)
      .filter((k) => k > 0 && d[k] > 0.0005);
    return { s: by[nm], d, pres, mn: Math.min(...counts), mx: Math.max(...counts) };
  };

  /** Slot name, linked to its cards on Scryfall where that narrows things down. */
  const link = (nm, text) => {
    const s = by[nm];
    const L = esc(text || label(nm));
    if (s && Array.isArray(s.query))
      return `${L} <span class="parts">(${s.query.map((q, i) => extLink(scryfallSearchUrl(q), s.query.length > 1 ? "part " + (i + 1) : "cards")).join(" · ")})</span>`;
    return s && s.query && s.untraced < s.size ? scryfallLink(s.query, L) : L;
  };

  const tip = (nm, i) => {
    const s = i.s;
    const dist = Object.entries(i.d)
      .filter(([, p]) => p > 0.0005)
      .map(([k, p]) => `${k} card${k == 1 ? "" : "s"}: ${(p * 100).toFixed(1)}%`)
      .join(", ");
    const r = s
      ? byRarity(s.rarity)
          .map(([k, x]) => Math.round(x * 100) + "% " + k)
          .join(", ")
      : "";
    return `${label(nm)} — ${dist}${s ? ` · ${s.size} possible cards` : ""}${r ? " · " + r : ""}`;
  };

  const tags = (nm) =>
    (by[nm] && by[nm].foil && !/foil/i.test(nm) ? '<span class="fo">FOIL</span>' : "") +
    (hasList && by[nm] && typeof by[nm].query === "string" ? '<span class="exb">EXCLUSIVE</span>' : "");

  /** Chance of a showcase / bonus-sheet card in this slot, e.g. "showcase 1 in 4 packs". */
  const bonusOdds = (nm, d) => {
    const S = showcaseOdds && showcaseOdds[nm];
    if (!S) return "";
    let L = label(nm);
    if (!/\(incl\.|\(Breaking News\)/.test(L)) return "";
    const estimated = S[S.length - 1] === 1;
    const groups = S.filter((x) => Array.isArray(x));
    const bracket = L.match(/\(([^)]*)\)\s*$/);
    L = bracket ? bracket[1] : "";
    const highlight = /fable/i.test(L)
      ? "Fable frame"
      : /booster fun/i.test(L)
        ? "booster fun"
        : /showcase/i.test(L)
          ? "showcase"
          : null;
    const out = [];
    for (const [c, p] of groups) {
      const name =
        c === "hi" ? highlight : BONUS_SHEETS[c] ? BONUS_SHEETS[c][0] : SHEET_CODE_NAMES[c] || SET_NAMES[c] || c.toUpperCase();
      if (!name || !L.toLowerCase().includes(name.toLowerCase().split(" ")[0].replace(/s$/, ""))) continue;
      // Chance at least one card of the slot comes from this subset, over the slot's count distribution.
      let P = 0;
      for (const [k, q] of Object.entries(d)) P += q * (1 - Math.pow(1 - p, +k));
      if (P < 0.0005) continue;
      const t = P >= 0.1 ? Math.round(P * 100) + "% of packs" : "1 in " + Math.round(1 / P) + " packs";
      out.push(`${esc(name)} ${estimated ? "~" : ""}${t}`);
    }
    return out.join(" · ");
  };

  groupSlots();
  singleSlots();

  always.sort((a, b) => a.sc - b.sc);
  some.sort((a, b) => b.p - a.p);
  return (
    `<div class="slots"><h4>In every pack</h4><ul>${always.map(rowHtml).join("")}</ul>` +
    (some.length ? `<h4>Sometimes</h4><ul>${some.map(rowHtml).join("")}</ul>` : "") +
    `<p class="src">Hover any line for exact odds; click a slot name for its cards on Scryfall. Showcase and bonus-sheet odds use MTGJSON’s card weights; “~” means every card in that slot is weighted the same, so the figure is an estimate. M = mythic, R = rare, U = uncommon, C = common.</p></div>`
  );

  /**
   * Collapse families of optional slots (numbered variants, many sheets sharing a prefix, or sheets
   * with identical odds) into one line with a "show all" list.
   */
  function groupSlots() {
    const names = Object.keys(slots).filter((n) => by[n]);
    const optional = names.filter((n) => {
      const i = info(n);
      return i.pres < 0.995 && i.pres > 0.0005;
    });
    const groups = [];
    const take = (key, arr) => {
      const g = arr.filter((n) => !used.has(n));
      if (g.length >= 3) {
        g.forEach((n) => used.add(n));
        groups.push({ key, g });
      }
    };
    const push = (obj, k, v) => (obj[k] = obj[k] || []).push(v);

    // 1. Numbered variants: theme1, theme2, theme3…
    const numbered = {};
    for (const n of names) if (/\d+$/.test(n)) push(numbered, n.replace(/\d+$/, ""), n);
    for (const [k, g] of Object.entries(numbered)) if (g.every((n) => optional.includes(n))) take(k, g);

    // 2. Five or more optional sheets with the same lower-case prefix and max count.
    const prefixed = {};
    for (const n of optional)
      if (!used.has(n)) push(prefixed, (n.match(/^[a-z]+/) || [n])[0] + "|" + info(n).mx, n);
    for (const [k, g] of Object.entries(prefixed)) if (g.length >= 5) take(k.split("|")[0], g);

    // 3. Sheets with identical count distributions.
    const sameOdds = {};
    for (const n of optional) if (!used.has(n)) push(sameOdds, slots[n].distKey, n);
    for (const g of Object.values(sameOdds)) take("", g);

    const GROUP_LABELS = {
      pair: "Card pair",
      thirdNot: "Third card (not matching the pair)",
      third: "Third card (not matching the pair)",
    };
    for (const { key, g } of groups) {
      const inf = g.map((n) => [n, info(n)]);
      let P = inf.reduce((x, [, i]) => x + i.pres, 0);
      // Options that should be mutually exclusive but sum to ~1 through rounding: normalise.
      if (Math.abs(P - 1) <= 0.0006 * g.length + 0.002) {
        inf.forEach(([, i]) => (i.pres = i.pres / P));
        P = 1;
      }
      const maxes = [...new Set(inf.map(([, i]) => i.mx))];
      const count = maxes.length == 1 ? maxes[0] : Math.min(...maxes) + "–" + Math.max(...maxes);
      const replaced = {};
      g.forEach((n) => {
        const r = slots[n].replaces;
        if (r && !g.includes(r)) replaced[r] = (replaced[r] || 0) + 1;
      });
      const mostReplaced = Object.entries(replaced).sort((a, b) => b[1] - a[1])[0];
      const lbl = key
        ? GROUP_LABELS[key] || label(key) + (/Partner$/.test(key) ? " pair" : "")
        : Math.max(...inf.map(([, i]) => i.mx)) >= 10
          ? "Pre-built pack"
          : "Special slot";
      const rs = {};
      inf.forEach(([n, i]) => {
        for (const [r, x] of Object.entries(by[n].rarity)) rs[r] = (rs[r] || 0) + (x * i.pres) / P;
      });
      const sub =
        P <= 1.02
          ? `${P >= 0.995 ? "one of " + g.length + " in every pack" : inPacks(P) + ", one of " + g.length + " options"}${mostReplaced ? `, replacing ${withArticle(label(mostReplaced[0]))}` : ""}`
          : `${g.length} options, each in ${ofPacks(inf[0][1].pres)}`;

      // Drop words shared by every option's label so the list shows only what differs.
      const words = g.map((n) => label(n).split(" "));
      let common = 0;
      while (words.every((w) => w.length > common + 1 && w[common] === words[0][common])) common++;
      const short = (n) => {
        const s = label(n).split(" ").slice(common).join(" ");
        return /^\d+$/.test(s) ? "Set " + s : s;
      };
      const byOdds = {};
      inf.forEach(([n, i]) => push(byOdds, (Math.round(i.pres * 10000) / 10000).toFixed(4), n));
      const list = Object.entries(byOdds)
        .sort((a, b) => b[0] - a[0])
        .map(
          ([p, ns]) =>
            `<li><span class="sbo">${percent(+p)}${ns.length > 1 ? " each" : ""}</span><span class="sbn">${ns
              .sort()
              .map((n, j, arr) => `<span class="sbi">${link(n, short(n))}${j < arr.length - 1 ? "<i>·</i>" : ""}</span>`)
              .join(" ")}</span></li>`,
        )
        .join("");
      (P >= 0.995 ? always : some).push({
        sc: score(g[0]),
        p: P,
        cnt: count + "×",
        h: esc(lbl),
        after: `<details class="subs"><summary>show all ${g.length}</summary><ul>${list}</ul></details>`,
        sub,
        tip: `${lbl}: ${g.length} options — ` + inf.map(([n, i]) => label(n) + " " + (i.pres * 100).toFixed(1) + "%").join(", "),
        rs,
      });
    }
  }

  /** Every remaining slot: always present, an either/or pair, or an occasional extra. */
  function singleSlots() {
    for (const nm of Object.keys(slots)) {
      if (used.has(nm) || !by[nm]) continue;
      const i = info(nm);
      if (i.pres < 0.0005 || !isFinite(i.mn)) {
        used.add(nm);
        continue;
      }
      if (i.pres >= 0.995) {
        used.add(nm);
        const spread =
          i.mn == i.mx
            ? ""
            : Object.entries(i.d)
                .filter(([, p]) => p > 0.0005)
                .map(([k, p]) => `×${k} (${p < 0.005 ? "<1" : Math.round(p * 100)}%)`)
                .join(" · ");
        always.push({
          sc: score(nm),
          cnt: i.mn == i.mx ? i.mn + "×" : i.mn + "–" + i.mx + "×",
          h: `${link(nm)}${tags(nm)}`,
          sub: [spread, bonusOdds(nm, i.d)].filter(Boolean).join(" · "),
          tip: tip(nm, i),
          rs: by[nm].rarity,
        });
        continue;
      }
      const other = slots[nm].replaces;
      if (other && slots[other] && by[other] && !used.has(other)) {
        const j = info(other);
        // Two single-card slots that replace each other and together fill every pack: show as "A or B".
        if (slots[other].replaces === nm && Math.abs(i.pres + j.pres - 1) < 0.02 && i.mx == 1 && j.mx == 1) {
          used.add(nm);
          used.add(other);
          const [x, y] =
            i.pres >= j.pres
              ? [
                  [nm, i],
                  [other, j],
                ]
              : [
                  [other, j],
                  [nm, i],
                ];
          const fa = factor(label(x[0]), label(y[0]));
          always.push({
            sc: Math.min(score(nm), score(other)),
            cnt: "1×",
            h: `${fa.head ? `<span class="fh">${esc(fa.head)}:</span> ` : ""}${link(x[0], fa.a)}${tags(x[0])} <span class="or">or</span> ${link(y[0], fa.b)}${tags(y[0])}`,
            sub: `${esc(fa.a)} ${Math.round(x[1].pres * 100)}% · ${esc(fa.b)} ${ofPacks(y[1].pres).replace(" of packs", "").replace("every pack", "100%")}`,
            tip: tip(x[0], x[1]) + "\n" + tip(y[0], y[1]),
            rs: by[x[0]].rarity,
          });
          continue;
        }
      }
      used.add(nm);
      const odds = bonusOdds(nm, i.d);
      some.push({
        p: i.pres,
        cnt: (i.mn == i.mx ? i.mn : i.mn + "–" + i.mx) + "×",
        h: `${link(nm)}${tags(nm)}`,
        sub: `${inPacks(i.pres)}${other && by[other] ? `, replacing ${withArticle(label(other))}` : ""}${odds ? " · " + odds : ""}`,
        tip: tip(nm, i),
        rs: by[nm].rarity,
      });
    }
  }
}
