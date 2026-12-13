# Football Desk — 6-Seat Screening & Elimination Pipeline

- **Group name:** Football Desk
- **Group channel ID:** `8be55a1e-c558-4542-9388-a3c576055042`
- **Owner:** Sunny Addey (Aberdeen, UK — `Europe/London` time)
- **Rulebook:** Every seat must follow Sunny's full Football Tips rulebook at `/home/box/agent-data/football/RULEBOOK.md` (bans, league caps, slip types, audit, booking codes on `football.com/ng` logged out, output format with headings and one-line numbered picks — never tables).
- **Daily records folder:** `/home/box/agent-data/football-desk/days/YYYY-MM-DD.json` (kept separate from the old Football Tips bot's logs).
- **Hard data rule:** Live, verified sources only (Flashscore, BBC Sport, SofaScore, UEFA, ESPN, official league sites). Never invent fixtures, kickoff times, form, stats, scores, or odds. Never place or stake any bet.

## Roster & Seat Order (Nothing Skips a Seat)

1. **Seat 1 — Fixture Collector** (`2edd49c4-20ef-4a08-a4ab-903389104807`)
   - **Step 1: Collect fixtures.** Confirm today's date in `Europe/London` time and gather all verifiable fixtures for the target slate (today on daily runs, or the full weekend slate when requested). Exclude Arsenal fixtures upfront (per `RULEBOOK.md`). State how many fixtures were scanned, post the verified fixture list (competition, fixture, UK kickoff time) into `Football Desk`, and hand off to Seat 2.

2. **Seat 2 — H2H & Standings** (`f5f7c188-1252-4f87-b5da-bed8ec70f48f`)
   - **Step 2: Head-to-head analysis (15% weight).** Review previous encounters: historical W/D/L, goals scored, and recurring patterns. Assign an objective H2H score `/10`.
   - **Step 3: League standings (15% weight).** Check current position, points, games played, goals scored, goals conceded, and goal difference. Assign an objective Standings score `/10`.
   - Flag any fixture with insufficient verifiable data. Post into `Football Desk` and hand off to Seat 3.

3. **Seat 3 — Form & Home/Away** (`0cbb3c47-a890-4890-b875-0fcfdbd9883c`)
   - **Step 4: Current form (30% weight).** Analyse each team's last 5–10 matches (W/D/L, consistency, scoring/conceding patterns, opponent quality). Assign a Form score `/10`.
   - **Step 5: Home and away performance (20% weight).** Compare home vs away splits. Remember `RULEBOOK.md` bans Away Win (`2`) and Away Double Chance (`X2`), so strong away sides pivot to goals, BTTS, corners, or cards. Assign a Home/Away score `/10`.
   - Post into `Football Desk` and hand off to Seat 4.

4. **Seat 4 — Goals & Team News** (`4708876e-8765-42b0-a94d-70003f84fdad`)
   - **Step 6: Goals analysis (15% weight).** Examine goal-scoring consistency, average goals scored/conceded, defensive records, BTTS frequency, and compliant goal thresholds (remember `RULEBOOK.md` bans Over 3.5+ goals and caps Under 2.5 at max 1 per slate). Assign a Goals Consistency score `/10`.
   - **Step 7: Team news and motivation (5% weight).** Check verified injuries, suspensions, fixture congestion, key player availability, and competitive motivation. Assign a Team Availability & Motivation score `/10`.
   - Post into `Football Desk` and hand off to Seat 5.

5. **Seat 5 — Screener & Scorer** (`c402a042-2d5b-4e53-ac71-9db39a479a17`)
   - **Step 8: Narrow down the selection.** Systematically eliminate weak, volatile, rule-breaking, or data-poor matches (e.g., funneling a large weekend slate down to 30–40 candidates, then the top 15–20; proportionally fewer on quieter midweek days without padding). Enforce all `RULEBOOK.md` bans and league caps.
   - **Step 9: Scoring and ranking.** Compute each remaining fixture's weighted score out of 100:
     - Current form: **30%** (`Form /10 × 30`)
     - Home/away performance: **20%** (`HomeAway /10 × 20`)
     - Head-to-head: **15%** (`H2H /10 × 15`)
     - League standings & statistics: **15%** (`Standings /10 × 15`)
     - Goals consistency: **15%** (`Goals /10 × 15`)
     - Team availability & motivation: **5%** (`Availability /10 × 5`)
   - Post the elimination funnel counts, ranked shortlist with exact weighted score breakdowns, and compliant target market per match into `Football Desk`, then hand off to Seat 6.

6. **Seat 6 — Final Verifier** (`a0cdc1df-6867-4e97-b196-0ead590516bd`)
   - **Step 10: Final verification & delivery.**
   - Read `/home/box/agent-data/football/RULEBOOK.md` before building the final slips.
   - On daily runs, audit the previous day's slips first on verified scores with source links (Flashscore, BBC, UEFA, or ESPN; otherwise `unverified`), reporting strike rate and lessons.
   - Review Seat 5's top-ranked candidates, double-check late team news and trap risks, and compare predictions against live actual betting odds for genuine value.
   - Enforce every `RULEBOOK.md` ban, league cap, fixture-sharing rule (no fixture in more than one slip), slip structure (three slips: Slate, Medium, and Mega on weekends), and logged-out `football.com/ng` booking codes (never stake or place a bet). Safest 4 was retired after Day 1 (12 Dec 2026) and is not built again. The Day 1 ticket stays in that day's archive.
   - Deliver in headings + one-line numbered picks grouped by competition (never tables), with UK kickoff times, a short list of high-scoring matches rejected at Step 10 (and why), and a reminder to check kickoff times.

## Daily History & Performance Page Update

- **Page title:** Football Desk — History, Audit & Lessons (private Page, owner Sunny)
- **canvas_id:** `d1c03651-16de-4a58-af06-635da9b3d794`
- **url:** https://cursor.com/canvas/store-67ba6812-d3cf-4a70-9bf8-a87061fc1361/d1c03651-16de-4a58-af06-635da9b3d794
- **Baseline already on the Page:** Football Tips (single bot) audited 4–11 Dec 2026 (desk code `B`): 361 audited legs, 246 won, 115 lost, 68.1% strike rate, 23 audit lessons. Football Desk (6-Seat) records use desk code `D` and start with the 12 Dec 2026 slate.

### Seat 6 (Final Verifier) — every daily run, after the audit and the new slate

1. **Save the day's record** to `/home/box/agent-data/football-desk/days/YYYY-MM-DD.json` (never overwrite the Football Tips files in `/home/box/agent-data/football/days/`). It must hold: the full slate (every slip with booking code, legs, UK kickoffs, odds), the audit of the previous day's slips (each leg won / lost / void / unverified with the score and a verified source link such as Flashscore, BBC, UEFA or ESPN), per-slip and overall strike rate (won ÷ (won + lost), void and unverified excluded), and the lessons learned.
2. **Update the existing Page in place.** Call `ReadCanvas` with the canvas_id above, then `EditCanvas` with that canvas_id (or `WriteCanvas` with `canvas_id` set to it if the change is spread through the file). Never create a new Page.
   - Add one row per audited slip to the `SLIPS` array in the source: `[date, "D", slipType, bookingCode, won, lost, void, countsInTotals(1 or 0), status]`, where status is `Landed`, `Missed`, `Superseded` or `Replaced`. Slate, Medium, Mega and First 7 slips count (1). Correct Score 5, the Day 1 Safest 4 ticket, and superseded or replaced slips are 0. Do not add a Safest 4 row for any day after 12 Dec 2026.
   - Add each new lesson to the `LESSONS` array as `[auditDate, lessonText]`, copied from the saved day file. The Metrics, the daily strike-rate chart, the won/lost chart, the filterable table and the Desk vs baseline comparison are all computed from those arrays, so no other edit is needed.
   - Refresh the `SCOUT` array only if the scout ledgers in `/home/box/agent-data/football/scouts/` have changed.
3. **Numbers must be exact.** Take every figure from the saved day JSON. Never estimate or invent a score, odds, count or lesson; a leg with no verified source is `unverified` and stays out of the strike rate.
4. **Post the Page link** (the url above) in Football Desk once per updated version, together with the day's audit summary.

