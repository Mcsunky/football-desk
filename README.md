# Football Desk

Daily history, audit and lessons for the six-seat Football Desk, set against the Football Tips baseline from 4 Dec to 11 Dec 2026.

The pages track published slips. They are not betting advice, and nothing here places a stake.

## Develop

```bash
npm install
npm run dev
```

## Add a day

Add or replace `data/days/YYYY-MM-DD.json` and push to `main`. Basketball & Ice Hockey picks go in `data/basketball-hockey/YYYY-MM-DD.json`. The Pages build reads those folders and rebuilds the site. Do not edit the HTML. The exact steps are in [UPDATING.md](UPDATING.md).

The baseline totals stay checked at 246 won, 115 lost, 361 settled legs, 68.1%.

## Build

```bash
npm run build
```

Output is `dist/`. Asset paths are rooted at `/football-desk/`, which is the GitHub Pages project path `https://mcsunky.github.io/football-desk/`.

## GitHub Pages

`.github/workflows/deploy-pages.yml` builds on pushes to `main`, and when started by hand, then deploys `dist/` with the official GitHub Pages actions. Pages serves `index.html`, `history.html`, `basketball.html`, `lessons.html`, `method.html`, and `404.html` under `/football-desk/`.

Enable Pages in the repository settings with the GitHub Actions source.
