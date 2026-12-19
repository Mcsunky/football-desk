import { pageHref } from '../lib/format';

const WEIGHTS: [string, string, string, 'mark' | 'main'][] = [
  ['Current form', '30%', 'Form out of 10, times 30', 'mark'],
  ['Home and away', '20%', 'Home and away out of 10, times 20', 'main'],
  ['Head-to-head', '15%', 'Head-to-head out of 10, times 15', 'main'],
  ['League standings', '15%', 'Standings out of 10, times 15', 'main'],
  ['Goals consistency', '15%', 'Goals out of 10, times 15', 'main'],
  ['Team availability', '5%', 'Availability out of 10, times 5', 'main'],
];

const SEATS = [
  ['Seat 1, fixture collector', 'Step 1. The handoff is a verified fixture list, not a pick.'],
  ['Seat 2, head-to-head and standings', 'Steps 2 and 3. A fixture with too little verifiable data is flagged here.'],
  ['Seat 3, form and home or away', 'Steps 4 and 5. Form carries the heaviest weight. Home and away is next.'],
  ['Seat 4, goals and team news', 'Steps 6 and 7. Availability is the smallest weight, and it still has to be verified.'],
  ['Seat 5, screener and scorer', 'Steps 8 and 9. This seat posts the funnel counts, the ranked shortlist and the market for each match.'],
  ['Seat 6, final verifier', 'Step 10. This seat audits yesterday, checks the shortlist against the live price, and is the only seat that publishes a booking code.'],
];

export function MethodIntro() {
  return (
    <>
      <h1>6-Seat method</h1>
      <p className="lede">
        A slate passes six seats and ten steps before a booking code is published. Seat 6 reads the code from football.com/ng while logged out. No seat places a stake. The{' '}
        <a href={pageHref('index.html')}>performance ledger</a> counts the slips this method publishes.
      </p>
    </>
  );
}

export function MethodPage() {
  return (
    <>
      <section className="block" aria-labelledby="weights-title">
        <div className="sec-head">
          <h2 id="weights-title">The weighted score</h2>
        </div>
        <p>Seat 5 scores each remaining fixture out of 100. A form score of 8 out of 10 contributes 24 points. The six parts sum to 100.</p>
        <ul className="weight-list">
          {WEIGHTS.map(([part, weight, how, tone]) => (
            <li key={part}>
              <div className="weight-head">
                <span>{part}</span>
                <span className="num weight">{weight}</span>
              </div>
              <div className="meter" aria-hidden="true">
                <span className={tone === 'mark' ? 'meter-fill meter-fill-mark' : 'meter-fill'} style={{ width: weight }} />
              </div>
              <p>{how}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="block" aria-labelledby="steps-title">
        <div className="sec-head">
          <h2 id="steps-title">The ten steps</h2>
        </div>
        <ol className="steps">
          <li>Collect fixtures for the London date. Exclude Arsenal before anything is scored. Post the competition, the fixture and the UK kickoff.</li>
          <li>Head-to-head, weight 15%. Previous meetings, goals and repeating patterns. Score out of 10.</li>
          <li>League standings, weight 15%. Position, points, games played, goals for, goals against and goal difference. Score out of 10.</li>
          <li>Current form, weight 30%. The last 5 to 10 matches, consistency, goals and the quality of opposition. Score out of 10.</li>
          <li>Home and away, weight 20%. Away win and away double chance are banned, so a strong away side moves to goals, both teams to score, corners or cards. Score out of 10.</li>
          <li>Goals consistency, weight 15%. Scoring, conceding and both teams to score, only on goal lines the rulebook allows. Over 3.5 and higher is banned. Under 2.5 is capped at one leg on a slate. Score out of 10.</li>
          <li>Team availability and motivation, weight 5%. Verified injuries, suspensions, congestion and team news. Score out of 10.</li>
          <li>Narrow the list. Drop weak, volatile, rule-breaking or data-poor matches. A quiet midweek is not padded to fill a slip.</li>
          <li>Rank what remains with the weighted score, and name one compliant market for each match.</li>
          <li>Final check. Audit the previous day on verified scores with a source link, recheck late team news and the live price, then publish the slips and the matches rejected at this step.</li>
        </ol>
      </section>

      <section className="block" aria-labelledby="seats-title">
        <div className="sec-head">
          <h2 id="seats-title">The six seats</h2>
        </div>
        <div className="seats">
          {SEATS.map(([title, copy], index) => (
            <article key={title} className={index === SEATS.length - 1 ? 'seat seat-final' : 'seat'}>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="block" aria-labelledby="guards-title">
        <div className="sec-head">
          <h2 id="guards-title">Guardrails</h2>
        </div>
        <ul className="guards">
          <li className="ban">No Arsenal fixture.</li>
          <li className="ban">No away win, and no away double chance (X2).</li>
          <li className="ban">No Over 3.5 or higher.</li>
          <li>Under 2.5 at most once on a slate.</li>
          <li>League caps from the rulebook are applied when the shortlist is cut, and again at the final check.</li>
          <li>No fixture is shared across the Slate, the Medium and the Mega.</li>
          <li>Football Desk publishes a Slate, a Medium and a Mega, and may also publish an optional 7-game Half-Time Draw (HT X). Safest 4 was retired after Day 1 (12 Dec) and is not built again. The Day 1 ticket stays in that archive. Booking codes come from the logged-out share on football.com/ng.</li>
          <li>The counted rate is won divided by won plus lost. A void or an unverified leg is neither. The Day 1 Safest 4, the HT X 7-game draw, correct-score slips, and superseded or replaced slips stay in the history and out of the rate.</li>
          <li>Scores and prices come from named sources on the day file: Flashscore, BBC Sport, SofaScore, UEFA, ESPN, official league sites, and the football.com/ng price. A leg with no source stays unverified.</li>
        </ul>
      </section>
    </>
  );
}
