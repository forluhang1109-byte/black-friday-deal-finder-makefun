# Deal Scout — Black Friday & Cyber Monday 2026

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/forluhang1109-byte/black-friday-deal-finder-makefun/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/forluhang1109-byte/black-friday-deal-finder-makefun/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

A real Black Friday and Cyber Monday deal finder: 55 deals, each found and
checked on Nov 28, 2026 at its store or in a deals source that names the store
and both prices. Every deal shows the product, store, store link, sale price,
usual price with its reference, discount, check time, and an honest verdict
(New low / Strong price / List discount). Search and filter by category,
store and discount; compare the same product across stores.

Built for the [make.fun bounty `black-friday-deal-finder-01`](https://make.fun/bounty/black-friday-deal-finder-01).

## Run it

Any static server rooted at `app/`, for example:

```sh
python3 -m http.server 8080 --directory app
```

Then open http://localhost:8080. No build step, no network requests.

## Hand in

`main.ts` (Node 22, standard library only) copies `app/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored make.fun
library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `app/index.html`, `app/style.css`, `app/main.js` — the site
- `app/data.js` — the 55 checked deals and the cross-store comparisons
- `screenshots/` — 4 renders of the site (desktop, filtered, compare, phone)
- `vendor/makefun-frontend.ts` — the kit's library, unchanged
- `shots.json` — what each screenshot shows

## License

MIT. See `LICENSE`.
