# MTG tools

A small suite of Magic: The Gathering web apps on one GitHub Pages site. Each app lives in its own folder and shares a top navigation bar; the apps link to each other where it helps.

Live site: https://pbrasmussen.github.io/booster-finder/

| App | Folder | What it does |
| --- | --- | --- |
| Booster prices | `boosters/` | Compares booster prices on Cardmarket from UK and EU sellers, with postage to the UK included, and shows what's in each pack (from MTGJSON). |
| Typal browser | `typal/` | Every card of a creature type, live from Scryfall, grouped by set, mana value, colour identity, keyword or oracle tag, plus EDHREC's top commanders. |

## Suite layout

```
index.html            hub page listing every app
shared/
  suite.js            app list, top navigation bar, cross-app link helpers (window.MTGSuite)
  suite.css           styles for the navigation bar
boosters/             booster prices app (see below)
typal/index.html      typal browser (single file)
data/                 booster price data, shared at the root so update scripts keep their paths
```

### Cross-links

- **Typal → Booster prices:** in the typal browser's "Group by: Set" view, every set that has boosters in `data/scryfall-sets.json` gets a "Booster prices" link to `boosters/?set=<code>`.
- **Card → price:** each card's EUR price in the typal browser links to the card on Cardmarket.
- `boosters/?set=<scryfall set code>` limits the booster table to that set, with a "Show every set" link.

### Adding an app

1. Put it in its own folder with an `index.html`.
2. Add an entry to `APPS` in `shared/suite.js` (it then appears in the nav bar and on the hub).
3. In the app's page: `<html data-app="<id>">`, `<link rel="stylesheet" href="../shared/suite.css">` and `<script src="../shared/suite.js"></script>`.
4. Link to other apps with `MTGSuite.appUrl("<id>", { param: value })` so links work whatever the repo is called.

# Booster prices

## Layout

All paths below are inside `boosters/`, except `data/`, which is at the repo root.

```
index.html            page markup only
css/                  styles, loaded in this order (later files override earlier ones)
  base.css            colours, fonts, page basics
  header.css          title, "Data last updated" stamp, stats
  toolbar.css         sticky search and filter bar
  table.css           table layout and column headers
  packs.css           "What's in this pack" panel
  table-cells.css     price cells, chips, mobile layout (must load after packs.css)
  sellers.css         sellers section and footer
js/
  main.js             entry point: loads data, wires up controls, renders
  data.js             fetches data/*.json and decodes it (documents every file's format)
  config.js           fixed reference data: countries, set names, label rules, tunables
  format.js           HTML and number helpers
  pricing.js          postage and per-booster price summaries
  table.js            booster table rows, sorting, header stats
  sellers.js          "Sellers in the top 5" section
  updated.js          the "Data last updated" stamp
  state.js            remembers filters in localStorage
  pack-panel.js       "What's in this pack" panel
  slots.js            slot-by-slot view for boosters with MTGJSON layouts
  jumpstart.js        theme list for Jumpstart packs
  pack-parts.js       pieces shared by the panel views
  labels.js           turns MTGJSON sheet names into readable labels
data/
  meta.json           when the data was updated and the EUR→GBP rates
  boosters.json       every booster and its English listings
  sellers.json        seller names (listings refer to them by index)
  shipping.json       Cardmarket postage to the UK by country, weight and order value
  scryfall-sets.json  booster → Scryfall set
  packs.json          MTGJSON pack contents
  showcase-odds.json  chance of showcase / bonus-sheet cards per slot
```

## Updating the prices

Replace the files in `data/` and set `updated` in `data/meta.json`. It accepts a date (`"2026-12-08"`) or a full timestamp (`"2026-12-08T14:05:00Z"`, which also shows the time). The stamp turns red once the data is more than 7 days old.

## Running locally

The page loads its data with `fetch`, so it needs a web server rather than opening `index.html` directly:

```
python3 -m http.server
```

Then open http://localhost:8000 for the hub, or http://localhost:8000/boosters/ for the booster prices.
