// Shared by every page in the suite: the list of apps, the top navigation bar,
// and helpers for linking from one app to another.
//
// Load it with a plain <script src=".../shared/suite.js"></script> (not a module, so the
// typal tool's classic script can use it too). Mark which app a page is with
// <html data-app="boosters">; the hub page uses data-app="home".
//
// Adding an app: put it in its own folder, add an entry to APPS below, and give its page
// <html data-app="…">, the shared/suite.css link and this script.
(function () {
  "use strict";

  /** The site root, worked out from this script's own URL so it works under any repo name. */
  const ROOT = new URL("../", document.currentScript.src);

  const APPS = [
    {
      id: "boosters",
      path: "boosters/",
      name: "Booster prices",
      blurb:
        "The cheapest UK and EU sellers for every English booster on Cardmarket, with postage to the UK included, and what's in each pack.",
    },
    {
      id: "typal",
      path: "typal/",
      name: "Typal browser",
      blurb:
        "Every card of a creature type from Scryfall, grouped by set, mana value, colour, keyword or oracle tag, with EDHREC's top commanders for the type.",
    },
  ];

  const appUrl = (id, params) => {
    const app = APPS.find((a) => a.id === id);
    const url = new URL(app.path, ROOT);
    for (const [k, v] of Object.entries(params || {})) if (v != null && v !== "") url.searchParams.set(k, v);
    return url.href;
  };

  /** Set codes that have at least one booster in the price data, loaded once on demand. */
  let boosterSetsPromise;
  function boosterSetCodes() {
    boosterSetsPromise ??= fetch(new URL("data/scryfall-sets.json", ROOT))
      .then((r) => (r.ok ? r.json() : {}))
      .then((map) => new Set(Object.values(map).map(([code]) => String(code).toLowerCase())))
      .catch(() => new Set());
    return boosterSetsPromise;
  }

  function renderNav() {
    const current = document.documentElement.dataset.app;
    const nav = document.createElement("nav");
    nav.className = "suite-nav";
    nav.setAttribute("aria-label", "MTG tools");
    const link = (href, text, cls, isCurrent) =>
      `<a href="${href}" class="${cls}"${isCurrent ? ' aria-current="page"' : ""}>${text}</a>`;
    nav.innerHTML =
      link(ROOT.href, "MTG tools", "suite-home", current === "home") +
      `<span class="suite-apps">${APPS.map((a) => link(appUrl(a.id), a.name, "suite-app", a.id === current)).join("")}</span>`;
    document.body.prepend(nav);
  }

  window.MTGSuite = { root: ROOT.href, apps: APPS, appUrl, boosterSetCodes };

  if (document.body) renderNav();
  else document.addEventListener("DOMContentLoaded", renderNav);
})();
