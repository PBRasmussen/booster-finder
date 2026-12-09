// Cardmarket price scanner for the booster finder.
//
// Runs inside a logged-in cardmarket.com tab in your own Chrome (paste it into DevTools,
// or have Claude in Chrome execute it). It needs your login because Cardmarket only shows
// prices in GBP, the "+20% VAT" note and "doesn't ship to you" markers to a logged-in UK buyer.
//
//   await bfScan.startFromSite()   // scans every booster the live site lists (in the background)
//   await bfScan.start(products)   // or your own list: [[name, slug], ...]
//   bfScan.status()                // { state, done, total, blockedAt?, error? }
//   bfScan.resume()                // after ticking a Cloudflare check
//   await bfScan.download()        // saves booster-finder-scan-<run>.json to Downloads
//   bfScan.exportChunk(i)          // { chunks, data } — the result JSON, 20 KB at a time
//   await bfScan.clear()           // delete this run's cache
//
// Progress is cached per page in IndexedDB ("bfscan"), so a run that stops at a Cloudflare
// check carries on where it left off. Only parsed listings are stored, never page HTML.

(() => {
  const UK = 13;
  const EU = [1, 2, 3, 35, 5, 6, 8, 9, 11, 12, 7, 14, 15, 16, 17, 21, 19, 20, 22, 23, 25, 26, 27, 31, 30, 10, 28];
  const COUNTRY_IDS = {
    Austria: 1, Belgium: 2, Bulgaria: 3, Croatia: 35, Cyprus: 5, "Czech Republic": 6, Denmark: 8,
    Estonia: 9, Finland: 11, France: 12, Germany: 7, Greece: 14, Hungary: 15, Ireland: 16, Italy: 17,
    Latvia: 21, Lithuania: 19, Luxembourg: 20, Malta: 22, Netherlands: 23, Poland: 25, Portugal: 26,
    Romania: 27, Slovakia: 31, Slovenia: 30, Spain: 10, Sweden: 28, "United Kingdom": 13,
  };
  const DELAY_MS = [1500, 3500]; // random pause between page loads, to stay under Cloudflare's radar
  const CHUNK = 20000;

  const regionQuery = (region) =>
    region == "uk"
      ? `sellerCountry[${UK}]=${UK}`
      : EU.map((id) => `sellerCountry[${id}]=${id}`).join("&");
  const pageUrl = (slug, region) =>
    `/en/Magic/Products/Boosters/${encodeURIComponent(slug)}?language=1&${regionQuery(region)}`;

  // ---- IndexedDB cache ----
  const db = new Promise((ok, fail) => {
    const req = indexedDB.open("bfscan", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("pages");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
  const tx = async (mode, fn) => {
    const d = await db;
    return new Promise((ok, fail) => {
      const t = d.transaction("pages", mode);
      const r = fn(t.objectStore("pages"));
      t.oncomplete = () => ok(r && r.result);
      t.onerror = () => fail(t.error);
    });
  };
  const cacheGet = (k) => tx("readonly", (s) => s.get(k));
  const cachePut = (k, v) => tx("readwrite", (s) => s.put(v, k));

  // ---- parsing ----
  const num = (s) => {
    // "3,33 €", "£2.80", "1.234,56 €" → number
    const m = String(s).replace(/[^\d.,]/g, "");
    if (!m) return NaN;
    const lastSep = Math.max(m.lastIndexOf(","), m.lastIndexOf("."));
    const decimals = lastSep >= 0 && m.length - lastSep - 1 <= 2;
    const int = decimals ? m.slice(0, lastSep) : m;
    const frac = decimals ? m.slice(lastSep + 1) : "";
    return Number(int.replace(/[.,]/g, "") + (frac ? "." + frac : ""));
  };
  const titleOf = (el) =>
    el && (el.getAttribute("title") || el.getAttribute("data-bs-original-title") || el.getAttribute("aria-label") || "");

  function parse(doc) {
    const rows = [...doc.querySelectorAll(".article-row")];
    const listings = [];
    const currencies = new Set();
    for (const row of rows) {
      const seller = row.querySelector(".seller-name a")?.textContent.trim();
      const locEl = [...row.querySelectorAll(".seller-name [title], .seller-name [data-bs-original-title], .seller-name [aria-label]")]
        .find((e) => /location/i.test(titleOf(e)));
      const country = COUNTRY_IDS[(titleOf(locEl) || "").replace(/^.*?:\s*/, "").trim()];
      const priceText = row.querySelector(".price-container .color-primary")?.textContent || "";
      const price = num(priceText);
      if (/€/.test(priceText)) currencies.add("EUR");
      if (/£/.test(priceText)) currencies.add("GBP");
      const qty = parseInt(row.querySelector(".amount-container .item-count")?.textContent, 10);
      const text = row.textContent;
      const titles = [...row.querySelectorAll("[title], [data-bs-original-title], [aria-label]")].map(titleOf).join(" | ");
      // Sellers who won't ship to the logged-in buyer's country can't be bought from.
      const cantBuy = /cannot buy|can't buy|not ship|does not deliver|unavailable in your country/i.test(titles + " " + text);
      // Some EU business sellers add 20% UK VAT on top of the listed price: a footnote "1" whose
      // tooltip reads "You have to pay an additional 20% VAT". The stored price includes it.
      const vat = /additional\s+\d+\s*%\s*VAT/i.test(titles);
      if (!seller || !country || !(price > 0) || !(qty > 0) || cantBuy) continue;
      listings.push([seller, vat ? Math.round(price * 1.2 * 100) / 100 : price, qty, country, vat ? 1 : 0]);
    }
    // Cardmarket shows the 50 cheapest offers and a "Show more results" button; we only read those 50.
    const hasMore = !!doc.querySelector("#loadMoreButton");
    return { listings, hasMore, rows: rows.length, currencies: [...currencies] };
  }

  // ---- runner ----
  const state = { state: "idle", done: 0, total: 0, products: [], runId: null };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const jobs = () => state.products.flatMap(([name, slug]) => ["uk", "eu"].map((region) => ({ name, slug, region })));
  const key = (j) => `${state.runId}:${j.region}:${j.slug}`;

  async function run() {
    state.state = "running";
    const all = jobs();
    state.total = all.length;
    for (let i = 0; i < all.length; i++) {
      if (state.state != "running") return;
      const j = all[i];
      if (await cacheGet(key(j))) { state.done = i + 1; continue; }
      let res;
      try {
        res = await fetch(pageUrl(j.slug, j.region), { credentials: "include" });
      } catch (e) {
        state.state = "error"; state.error = String(e); state.blockedAt = j.slug; return;
      }
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      if (res.status == 403 || res.status == 429 || res.status == 503 || /Just a moment/i.test(doc.title)) {
        state.state = "blocked"; state.blockedAt = j.slug; state.httpStatus = res.status; return;
      }
      if (!res.ok) {
        // Product gone or renamed: record it as empty and move on.
        await cachePut(key(j), { listings: [], hasMore: false, rows: 0, currencies: [], http: res.status });
      } else {
        const parsed = parse(doc);
        if (!doc.querySelector(".seller-name, .article-table, #table")) parsed.unexpected = true;
        await cachePut(key(j), parsed);
      }
      state.done = i + 1;
      await sleep(DELAY_MS[0] + Math.random() * (DELAY_MS[1] - DELAY_MS[0]));
    }
    state.state = "done";
    state.finishedAt = new Date().toISOString();
  }

  async function buildResult() {
    const boosters = [];
    const warnings = { eurPrices: 0, unexpectedPages: [], missingPages: [] };
    for (const [name, slug] of state.products) {
      const uk = await cacheGet(`${state.runId}:uk:${slug}`);
      const eu = await cacheGet(`${state.runId}:eu:${slug}`);
      for (const [r, p] of [["uk", uk], ["eu", eu]]) {
        if (!p) warnings.missingPages.push(`${r}:${slug}`);
        else {
          if (p.unexpected) warnings.unexpectedPages.push(`${r}:${slug}`);
          if (p.currencies.includes("EUR")) warnings.eurPrices++;
        }
      }
      boosters.push([name, slug, uk?.hasMore ? 1 : 0, eu?.hasMore ? 1 : 0, [...(uk?.listings || []), ...(eu?.listings || [])]]);
    }
    return JSON.stringify({ scannedAt: state.finishedAt || new Date().toISOString(), warnings, boosters });
  }

  let resultCache = null;
  window.bfScan = {
    async start(products, { runId } = {}) {
      if (state.state == "running") return "already running";
      state.products = products;
      state.runId = runId || new Date().toISOString().slice(0, 10);
      state.done = 0; state.error = state.blockedAt = undefined; resultCache = null;
      run();
      return `started ${products.length * 2} pages, run ${state.runId}`;
    },
    // Scans every booster the live site already lists.
    async startFromSite(opts) {
      // The repo was renamed from booster-finder to mtg-tools; try the new site first.
      let list;
      for (const site of ["mtg-tools", "booster-finder"]) {
        const res = await fetch(`https://pbrasmussen.github.io/${site}/data/boosters.json`, { cache: "no-store" }).catch(() => null);
        if (res && res.ok) { list = await res.json(); break; }
      }
      if (!list) throw new Error("couldn't load the booster list from the live site");
      return this.start(list.map(([name, slug]) => [name, slug]), opts);
    },
    resume() {
      if (state.state == "running") return "already running";
      state.error = state.blockedAt = undefined;
      run();
      return "resumed";
    },
    stop() { state.state = "stopped"; return "stopping"; },
    status() {
      const { products, ...s } = state;
      return s;
    },
    async exportChunk(i) {
      if (!resultCache) resultCache = await buildResult();
      return { chunks: Math.ceil(resultCache.length / CHUNK), data: resultCache.slice(i * CHUNK, (i + 1) * CHUNK) };
    },
    // Saves the result to Chrome's Downloads folder as booster-finder-scan-<run>.json.
    async download() {
      if (!resultCache) resultCache = await buildResult();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([resultCache], { type: "application/json" }));
      a.download = `booster-finder-scan-${state.runId}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return a.download;
    },
    async testParse(slug, region = "uk") {
      const res = await fetch(pageUrl(slug, region), { credentials: "include" });
      const doc = new DOMParser().parseFromString(await res.text(), "text/html");
      return { http: res.status, title: doc.title, ...parse(doc) };
    },
    async clear() {
      await tx("readwrite", (s) => s.clear());
      return "cleared";
    },
  };
  return "bfScan ready";
})();
