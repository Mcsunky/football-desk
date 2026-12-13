# Football Desk

Daily history, audit and lessons for the six-seat Football Desk, set against the Football Tips baseline from 4 Dec to 11 Dec 2026.

The pages track published slips. They are not betting advice, and nothing here places a stake.

## Develop

```bash
npm install
npm run dev
```

## Add a day

Drop a Football Desk day file named `YYYY-MM-DD.json` (desk code D) and rebuild the ledger:

```bash
node scripts/ingest-day.mjs path/to/YYYY-MM-DD.json
```

The script copies that file into `data/days/`, then rebuilds `src/data/ledger.json` from `data/source/football-desk-data.json` plus every file in `data/days/`. A day file replaces the snapshot row for the same date. The baseline totals stay checked at 246 won, 115 lost, 361 settled legs, 68.1%.

`npm run build` runs the ingest before the type check and the static build.

## Build

```bash
npm run build
```

Output is `dist/`. Asset paths are rooted at `/football-desk/`, which is the GitHub Pages project path `https://mcsunky.github.io/football-desk/`.

## GitHub Pages

`.github/workflows/deploy-pages.yml` builds on pushes to `main`, and when started by hand, then deploys `dist/` with the official GitHub Pages actions. Pages serves `index.html`, `history.html`, `lessons.html`, `method.html`, and `404.html` under `/football-desk/`.

Enable Pages in the repository settings with the GitHub Actions source.
