// Entry point: loads the data, wires up the controls and renders the page.

import { loadData } from "./data.js";
import { searchTerms } from "./format.js";
import { packRowHtml } from "./pack-panel.js";
import { summarise, underCap } from "./pricing.js";
import { renderSellers } from "./sellers.js";
import { loadSettings, saveSettings } from "./state.js";
import { rowHtml, sortRows, statsHtml } from "./table.js";
import { updatedStampHtml } from "./updated.js";

const $ = (id) => document.getElementById(id);
const el = {
  updated: $("updated"),
  stats: $("stats"),
  search: $("q"),
  ukOnly: $("ukOnly"),
  cap: $("cap"),
  sort: $("sortSel"),
  packs: $("packs"),
  rows: $("rows"),
  empty: $("empty"),
  count: $("count"),
  sellerSearch: $("sq"),
  sellerList: $("slist"),
  sellerCount: $("scount"),
};

const state = {
  sortKey: "best",
  sortDir: 1,
  packCount: 5,
  rows: [],
  /** Slugs whose "What's in this pack" panel is open. */
  open: new Set(),
};

let data;

/** Recalculate prices for the chosen pack count and update the header stats. */
function compute() {
  state.packCount = +el.packs.value;
  state.rows = summarise(data, state.packCount);
  const visible = state.rows.filter((r) => !el.cap.checked || underCap(r));
  el.stats.innerHTML = statsHtml(visible, state.packCount, el.cap.checked);
  document.querySelectorAll(".nlab").forEach((e) => (e.textContent = state.packCount));
}

function renderTable() {
  const terms = searchTerms(el.search.value);
  const list = sortRows(
    state.rows.filter(
      (r) =>
        (!el.ukOnly.checked || r.ukPerPack != null) &&
        (!el.cap.checked || underCap(r)) &&
        terms.every((w) => r.searchText.includes(w)),
    ),
    state.sortKey,
    state.sortDir,
  );
  const panel = (slug) => packRowHtml(data, slug);
  el.rows.innerHTML = list.map((r) => rowHtml(data, r, state.packCount, state.open.has(r.slug), panel)).join("");
  el.empty.hidden = list.length > 0;
  el.count.textContent = `${list.length} of ${state.rows.length} shown`;

  document.querySelectorAll("th button").forEach((b) => {
    if (b.dataset.k === state.sortKey) b.setAttribute("aria-sort", state.sortDir > 0 ? "ascending" : "descending");
    else b.removeAttribute("aria-sort");
  });
  const sv = state.sortKey + ":" + (state.sortDir > 0 ? "asc" : "desc");
  if ([...el.sort.options].some((o) => o.value === sv)) el.sort.value = sv;

  saveSettings({
    q: el.search.value,
    uk: el.ukOnly.checked,
    cap: el.cap.checked,
    key: state.sortKey,
    dir: state.sortDir,
    n: state.packCount,
  });
}

const renderSellerList = () =>
  renderSellers(el.sellerList, el.sellerCount, data, state.packCount, el.cap.checked, el.sellerSearch.value);

function renderAll() {
  compute();
  renderTable();
  renderSellerList();
}

function togglePack(button) {
  const slug = button.dataset.s;
  const tr = button.closest("tr");
  if (state.open.has(slug)) {
    state.open.delete(slug);
    button.setAttribute("aria-expanded", "false");
    const next = tr.nextElementSibling;
    if (next && next.classList.contains("pkr")) next.remove();
  } else {
    state.open.add(slug);
    button.setAttribute("aria-expanded", "true");
    tr.insertAdjacentHTML("afterend", packRowHtml(data, slug));
  }
}

function restoreSettings() {
  const s = loadSettings();
  if (!s) return;
  el.search.value = s.q || "";
  el.ukOnly.checked = !!s.uk;
  if (s.cap === false) el.cap.checked = false;
  state.sortKey = s.key || state.sortKey;
  state.sortDir = s.dir || state.sortDir;
  if (s.n) el.packs.value = String(s.n);
}

/** Keep the sticky table header just below the sticky filter bar. */
function trackBarHeight() {
  const set = () =>
    document.documentElement.style.setProperty("--barh", document.querySelector(".bar").offsetHeight + "px");
  set();
  addEventListener("resize", set);
}

function bindEvents() {
  el.rows.addEventListener("click", (e) => {
    const b = e.target.closest(".pkt");
    if (b) togglePack(b);
  });
  el.search.addEventListener("input", renderTable);
  el.ukOnly.addEventListener("change", renderTable);
  el.cap.addEventListener("change", renderAll);
  el.packs.addEventListener("change", renderAll);
  el.sellerSearch.addEventListener("input", renderSellerList);
  el.sort.addEventListener("change", () => {
    const [k, d] = el.sort.value.split(":");
    state.sortKey = k;
    state.sortDir = d === "asc" ? 1 : -1;
    renderTable();
  });
  document.querySelectorAll("th button").forEach((b) =>
    b.addEventListener("click", () => {
      const k = b.dataset.k;
      if (state.sortKey === k) state.sortDir = -state.sortDir;
      else {
        state.sortKey = k;
        state.sortDir = k === "gap" ? -1 : 1;
      }
      renderTable();
    }),
  );
}

async function start() {
  trackBarHeight();
  try {
    data = await loadData(new URL("../../data/", import.meta.url));
  } catch (err) {
    el.empty.hidden = false;
    el.empty.textContent = `Couldn't load the price data (${err.message}). Try reloading the page.`;
    throw err;
  }
  const stamp = updatedStampHtml(data.meta.updated);
  if (stamp) {
    el.updated.className = stamp.className;
    el.updated.innerHTML = stamp.html;
    el.updated.hidden = false;
  }
  restoreSettings();
  bindEvents();
  renderAll();
}

start();
