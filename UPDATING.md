# Updating the site

Publish a day by adding or replacing one JSON file. Do not edit HTML, React, or `src/data/ledger.json`. There is no separate manifest: `data/days/` is the index.

GitHub Pages builds on every push to `main`. The build reads each `data/days/YYYY-MM-DD.json`, rebuilds the ledger, and deploys. An audit added to a file that is already there shows up on the next deploy.

## New day

1. Add `data/days/YYYY-MM-DD.json`.
2. Commit that file as it was produced. Do not rename fields or reformat it.
3. Push to `main`.

The filename and the `date` field are the London date of the slate. `desk` must be `"D"`.

## Audit of a day that is already up

1. Replace `data/days/YYYY-MM-DD.json` with the same record after `audit` has been filled in.
2. Commit that file and push to `main`.

Until `audit` is an object, the day stays pending. When it is filled in, the next deploy shows the won, lost, and void counts, the strike rate, each leg's score, and the lessons. Do not add a second file for the audit.

## What the page does with the file

- Active slips are the top-level `slate`, `mid`, and `mega` objects. A `null` slip is not shown.
- An optional 7-game Half-Time Draw may sit at top-level `ht_x_7` or under `slips.ht_x_7`. The page shows its booking code, legs, odds, and audited half-time outcomes. It stays out of the counted strike rate.
- Safest 4 stays in `data/days/2026-12-12.json` only, and the page marks it excluded. After 12 Dec 2026 leave `safest4` as `null` or omit it. Do not publish it as an active slip.
- A replaced ticket belongs in `superseded_slips`. It stays on that day, marked superseded, and out of the strike rate.
- Counted slips are Slate, Medium, and Mega. The strike rate is won divided by won plus lost. Voids and unverified legs stay out.
- `audit.lessons` is copied onto the Lessons page. `notes`, `not_built`, and `rejected_at_step10` are shown on the day.

## Check

The Pages workflow on `main` has to succeed. The site is https://mcsunky.github.io/football-desk/. The newest day opens first. Older days are on the date strip.
