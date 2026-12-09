# Booster finder: UK vs EU

Compares Magic: The Gathering booster prices on Cardmarket from UK and EU sellers, with postage to the UK included. Each booster also has a "What's in this pack" breakdown built from MTGJSON.

Live site: https://pbrasmussen.github.io/booster-finder/

## Layout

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

Then open http://localhost:8000.
