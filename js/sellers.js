// "Sellers in the top 5 for several boosters": sellers worth combining an order with.

import { COUNTRIES, PRICE_CAP, SELLER_LIST_LIMIT, SELLER_TOP_N, UK } from "./config.js";
import { cardmarketBoosterUrl, esc, extLink, gbp, searchTerms } from "./format.js";
import { postage } from "./pricing.js";
import { sellerLink } from "./table.js";

/** Sellers who are among the SELLER_TOP_N cheapest for 2+ boosters, most boosters first. */
export function topSellers(data, n, capOn) {
  const bySeller = new Map();
  for (const b of data.boosters) {
    b.listings
      .filter(
        (x) => x.qty >= n && (!capOn || x.price < PRICE_CAP) && postage(data, x.countryId, x.price, n) != null,
      )
      .slice(0, SELLER_TOP_N)
      .forEach((x, i) => {
        if (!bySeller.has(x.sellerId))
          bySeller.set(x.sellerId, { sellerId: x.sellerId, seller: x.seller, countryId: x.countryId, items: [] });
        bySeller.get(x.sellerId).items.push({
          name: b.name,
          slug: b.slug,
          price: x.price,
          qty: x.qty,
          vat: x.vat,
          rank: i + 1,
        });
      });
  }
  return [...bySeller.values()]
    .filter((s) => s.items.length >= 2)
    .sort((a, b) => b.items.length - a.items.length || a.sellerId - b.sellerId);
}

export function renderSellers(el, countEl, data, n, capOn, query) {
  const terms = searchTerms(query);
  const list = topSellers(data, n, capOn).filter((s) =>
    terms.every((w) =>
      (s.seller + " " + COUNTRIES[s.countryId] + " " + s.items.map((x) => x.name).join(" "))
        .toLowerCase()
        .includes(w),
    ),
  );
  el.innerHTML =
    list
      .slice(0, SELLER_LIST_LIMIT)
      .map((s) => {
        const post = postage(data, s.countryId, Math.min(...s.items.map((x) => x.price)), n);
        s.items.sort((a, b) => a.price - b.price);
        const items = s.items
          .map(
            (x) =>
              `<li><span class="pr">${gbp(x.price)}</span>${x.vat ? " (incl. VAT)" : ""} · ${extLink(cardmarketBoosterUrl(x.slug), esc(x.name))} · ${x.qty} in stock · #${x.rank} cheapest</li>`,
          )
          .join("");
        return (
          `<details class="sl"><summary><span class="cnt ${s.countryId == UK ? "uk" : "eu"}">${s.items.length}</span>` +
          `<span class="sn">${sellerLink(s.seller)}</span>` +
          `<span class="sc">${esc(COUNTRIES[s.countryId])} · post for ${n}: ${post != null ? gbp(post) : "—"} · cheapest of the boosters ${gbp(s.items[0].price)}</span></summary>` +
          `<ul class="il">${items}</ul></details>`
        );
      })
      .join("") || '<p class="sc">No sellers match.</p>';
  countEl.textContent = `${list.length} sellers` + (list.length > SELLER_LIST_LIMIT ? ` (first ${SELLER_LIST_LIMIT} shown)` : "");
}
