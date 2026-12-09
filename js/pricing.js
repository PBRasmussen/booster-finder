// Postage and per-booster price summaries.

import { COUNTRIES, ORDER_VALUE_BANDS_EUR, PRICE_CAP, UK, weightBand } from "./config.js";

/**
 * Postage in GBP for `n` packs at `price` each from a seller in `countryId`,
 * or null if Cardmarket has no rate (e.g. the order is too valuable for any listed method).
 */
export function postage({ shipping, meta }, countryId, price, n) {
  const table = shipping[countryId];
  if (!table) return null;
  const valueEur = (price * n) / meta.eurToGbp.eu;
  const band = ORDER_VALUE_BANDS_EUR.findIndex((x) => x >= valueEur);
  if (band < 0) return null;
  const eur = table[weightBand(n)][band];
  if (eur == null) return null;
  const rate = countryId == UK ? meta.eurToGbp.uk : meta.eurToGbp.eu;
  return Math.round(eur * rate * 100) / 100;
}

/**
 * One row per booster that has at least one usable seller for `n` packs.
 * Each row lists UK and EU offers sorted by total cost (packs + postage).
 */
export function summarise(data, n) {
  return data.boosters
    .map((b) => {
      const offers = b.listings
        .filter((x) => x.qty >= n)
        .map((x) => {
          const post = postage(data, x.countryId, x.price, n);
          return post == null
            ? null
            : {
                seller: x.seller,
                price: x.price,
                qty: x.qty,
                countryId: x.countryId,
                vat: x.vat,
                post,
                total: x.price * n + post,
                postForOne: postage(data, x.countryId, x.price, 1),
              };
        })
        .filter(Boolean)
        .sort((a, b) => a.total - b.total);
      if (!offers.length) return null;
      const uk = offers.filter((x) => x.countryId == UK);
      const eu = offers.filter((x) => x.countryId != UK);
      const ukPerPack = uk[0] ? uk[0].total / n : null;
      const euPerPack = eu[0] ? eu[0].total / n : null;
      return {
        name: b.name,
        slug: b.slug,
        uk,
        eu,
        ukHasMore: b.ukHasMore,
        euHasMore: b.euHasMore,
        ukPerPack,
        euPerPack,
        best: Math.min(ukPerPack ?? 1e9, euPerPack ?? 1e9),
        cheapestPack: Math.min(...offers.map((x) => x.price)),
        gap: ukPerPack != null && euPerPack != null ? +(ukPerPack - euPerPack).toFixed(2) : null,
        searchText: (
          b.name +
          " " +
          offers
            .slice(0, 6)
            .map((x) => x.seller + " " + COUNTRIES[x.countryId])
            .join(" ")
        ).toLowerCase(),
      };
    })
    .filter(Boolean);
}

export const underCap = (row) => row.cheapestPack < PRICE_CAP;
export const ukIsBest = (row) => row.ukPerPack != null && (row.euPerPack == null || row.ukPerPack <= row.euPerPack);
