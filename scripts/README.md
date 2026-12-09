# Refreshing the Cardmarket prices

The prices can't be refreshed from GitHub Actions. Cardmarket sits behind a Cloudflare check that
blocks servers and automated browsers, and it only shows GBP prices, the "+20% VAT" note and the
"seller doesn't ship to your country" marker to a logged-in UK buyer. So the scan runs in your own
Chrome, logged in to Cardmarket, driven by Claude in Chrome on a nightly schedule.

## Files

- `cardmarket-scan.js` runs inside a cardmarket.com tab. For every booster on the live site it loads
  the English offers from UK sellers and from EU-27 sellers (the 50 cheapest of each), keeps the ones
  you can actually buy, adds the 20% VAT where Cardmarket says it applies, and saves the result to
  Downloads as `booster-finder-scan-<date>.json`. It waits 1.5–3.5 s between pages (about 40 minutes
  for ~450 boosters) and caches each page in IndexedDB (`bfscan`), so a run that hits a Cloudflare
  check resumes where it stopped. Only parsed listings are cached, never page HTML or form tokens.
- `build_prices.py` turns that file into `data/boosters.json`, `data/sellers.json` and the `updated`
  time in `data/meta.json`. It refuses to write if the scan looks broken: pages missing, prices in
  EUR (logged out), or far fewer boosters with listings than before.

## Nightly run

1. Open a cardmarket.com tab in Chrome (logged in) and run `cardmarket-scan.js` in it.
2. `await bfScan.startFromSite()`, then poll `bfScan.status()` until `state` is `done`.
   If it's `blocked`, a Cloudflare check needs ticking in that tab; tick it, then `bfScan.resume()`.
3. `await bfScan.download()`.
4. `python3 scripts/build_prices.py ~/Downloads/booster-finder-scan-<date>.json`
5. Commit `data/` to `main`. GitHub Pages republishes within a minute or two.

## Not refreshed by the nightly run

- `data/shipping.json` and the `eurToGbp` rates in `data/meta.json` (Cardmarket's postage tables).
  These change rarely; refresh them by hand when Cardmarket changes its postage.
- New boosters. The scan only covers boosters already on the site. Adding a new one means adding
  it to `data/boosters.json` (name and Cardmarket URL slug), plus its pack data if wanted.
- `data/packs.json`, `data/showcase-odds.json`, `data/scryfall-sets.json` (MTGJSON and Scryfall).
