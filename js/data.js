// Loads the JSON files in data/ and turns their compact positional arrays into named objects.
//
// The files are kept compact (arrays, not objects) because packs.json alone is ~1.4 MB.
// This module is the only place that knows the array layouts, documented below.

const FILES = {
  meta: "meta.json", // { updated: ISO date or date-time, eurToGbp: { uk, eu } }
  boosters: "boosters.json", // [name, slug, ukHasMore, euHasMore, listings[]]
  //   listing: [sellerId, priceGbp, qty, countryId, vatAdded]
  sellers: "sellers.json", // sellerId (array index) → Cardmarket user name
  shipping: "shipping.json", // countryId → weightBand → cost (EUR) per order value band
  scryfallSets: "scryfall-sets.json", // slug → [setCode, setName, boosterOnlyQueryAvailable]
  packs: "packs.json", // slug → [setCode, kind, approximate, layouts, sheets[], allQuery, extra, slots]
  //   sheet: [name, cardsPerPack, foil, size, raritiesShare, scryfallQuery(s), untracedCount]
  //   extra: 0 | { ln: The List size, list?: queries[], all?: setCodes[], few?: setCodes[] }
  //   slots: null | { sheetName: [distribution, replacesSheetName?] }
  //     distribution: "count:permille count:permille …" ("1" alone = always 1 card)
  showcaseOdds: "showcase-odds.json", // slug → sheetName → [[subsetCode, chancePerCard]…, 1 if estimated]
};

async function fetchJson(base, file) {
  const res = await fetch(new URL(file, base));
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return res.json();
}

/** "0:250 1:750" → { 0: 0.25, 1: 0.75 }; "2" → { 2: 1 }. */
export function parseDistribution(s) {
  const d = {};
  for (const part of String(s).split(" ")) {
    const [count, permille] = part.split(":");
    d[+count] = permille == null ? 1 : +permille / 1000;
  }
  return d;
}

const decodeBooster = (sellers) => ([name, slug, ukHasMore, euHasMore, listings]) => ({
  name,
  slug,
  ukHasMore,
  euHasMore,
  listings: listings.map(([sellerId, price, qty, countryId, vat]) => ({
    sellerId,
    seller: sellers[sellerId],
    price,
    qty,
    countryId,
    vat,
  })),
});

const decodeSheet = ([name, perPack, foil, size, rarity, query, untraced]) => ({
  name,
  perPack,
  foil,
  size,
  rarity,
  query,
  untraced,
});

function decodePack([setCode, kind, approximate, layouts, sheets, allQuery, extra, slots]) {
  return {
    setCode,
    kind,
    approximate: !!approximate,
    layouts,
    sheets: sheets.map(decodeSheet),
    allQuery,
    extra: extra
      ? {
          listSize: extra.ln || 0,
          listQueries: extra.list || null,
          fullSets: extra.all || [],
          partialSets: extra.few || [],
        }
      : null,
    slots: slots
      ? Object.fromEntries(
          Object.entries(slots).map(([name, [dist, replaces]]) => [
            name,
            { distKey: dist, dist: parseDistribution(dist), replaces: replaces || null },
          ]),
        )
      : null,
  };
}

/** Fetch and decode everything. `base` is the URL of the data/ folder. */
export async function loadData(base) {
  const raw = Object.fromEntries(
    await Promise.all(Object.entries(FILES).map(async ([k, f]) => [k, await fetchJson(base, f)])),
  );
  const packs = {};
  for (const [slug, p] of Object.entries(raw.packs)) packs[slug] = decodePack(p);
  const scryfallSets = {};
  for (const [slug, [setCode, setName, boosterOnly]] of Object.entries(raw.scryfallSets))
    scryfallSets[slug] = { setCode, setName, boosterOnly: !!boosterOnly };
  return {
    meta: raw.meta,
    boosters: raw.boosters.map(decodeBooster(raw.sellers)),
    shipping: raw.shipping,
    scryfallSets,
    packs,
    showcaseOdds: raw.showcaseOdds,
  };
}
