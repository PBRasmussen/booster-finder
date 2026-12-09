#!/usr/bin/env python3
"""Turn a cardmarket-scan.js export into data/boosters.json, data/sellers.json and data/meta.json.

Usage: python3 scripts/build_prices.py scan.json [--repo .]

Checks the scan looks sane before writing anything, so a broken or blocked run never
replaces good data: it refuses if most boosters came back empty, if prices were in EUR
(meaning the scan ran logged out), or if pages are missing.
"""
import argparse
import json
import pathlib
import sys


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("scan")
    ap.add_argument("--repo", default=pathlib.Path(__file__).resolve().parent.parent)
    ap.add_argument("--force", action="store_true", help="write even if sanity checks fail")
    args = ap.parse_args()
    data_dir = pathlib.Path(args.repo) / "data"

    scan = json.loads(pathlib.Path(args.scan).read_text())
    old = json.loads((data_dir / "boosters.json").read_text())
    w = scan.get("warnings", {})

    problems = []
    if w.get("missingPages"):
        problems.append(f"{len(w['missingPages'])} pages were never fetched (run didn't finish)")
    if w.get("eurPrices"):
        problems.append(f"{w['eurPrices']} pages showed EUR prices: the scan ran logged out")
    if len(w.get("unexpectedPages", [])) > 20:
        problems.append(f"{len(w['unexpectedPages'])} pages had an unexpected layout")
    with_listings = sum(1 for b in scan["boosters"] if b[4])
    old_with = sum(1 for b in old if b[4])
    if with_listings < old_with * 0.7:
        problems.append(f"only {with_listings} boosters have listings, down from {old_with}")
    if problems and not args.force:
        print("Not writing, the scan looks wrong:\n- " + "\n- ".join(problems), file=sys.stderr)
        sys.exit(1)

    sellers, index = [], {}
    boosters = []
    for name, slug, uk_more, eu_more, listings in scan["boosters"]:
        rows = []
        for seller, price, qty, country, vat in listings:
            if seller not in index:
                index[seller] = len(sellers)
                sellers.append(seller)
            rows.append([index[seller], round(price, 2), qty, country, vat])
        rows.sort(key=lambda r: r[1])
        boosters.append([name, slug, uk_more, eu_more, rows])

    meta_path = data_dir / "meta.json"
    meta = json.loads(meta_path.read_text())
    meta["updated"] = scan["scannedAt"][:19] + "Z"

    dump = lambda p, v: p.write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")))
    dump(data_dir / "boosters.json", boosters)
    dump(data_dir / "sellers.json", sellers)
    meta_path.write_text(json.dumps(meta, indent=2) + "\n")
    total = sum(len(b[4]) for b in boosters)
    print(f"Wrote {len(boosters)} boosters, {total} listings, {len(sellers)} sellers; updated {meta['updated']}")


if __name__ == "__main__":
    main()
