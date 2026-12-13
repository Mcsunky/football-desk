import { formatOdds, outcomeLabel, sourceLabel } from '../lib/format';
import type { Leg } from '../lib/types';

export function Legs({ legs }: { legs: Leg[] }) {
  return (
    <div className="legs-wrap">
      <table className="legs">
        <caption className="visually-hidden">Leg by leg audit</caption>
        <thead>
          <tr>
            <th scope="col">Fixture</th>
            <th scope="col">Competition</th>
            <th scope="col">Market</th>
            <th scope="col">Odds</th>
            <th scope="col">Score</th>
            <th scope="col">Outcome</th>
            <th scope="col">Source</th>
          </tr>
        </thead>
        <tbody>
          {legs.map((leg, index) => (
            <tr key={`${leg.fixture}-${leg.market}-${index}`}>
              <td data-label="Fixture">
                {leg.fixture}
                {leg.kickoff ? <span className="cell-note">Kickoff {leg.kickoff}</span> : null}
              </td>
              <td data-label="Competition">{leg.competition ?? 'Not recorded'}</td>
              <td data-label="Market">{leg.market ?? 'Not recorded'}</td>
              <td data-label="Odds" className="num">
                {formatOdds(leg.odds)}
              </td>
              <td data-label="Score" className="num">
                {leg.score ?? 'Not recorded'}
                {leg.scoreNote ? <span className="cell-note">{leg.scoreNote}</span> : null}
              </td>
              <td data-label="Outcome">
                <span className={leg.outcome === 'won' ? 'tag tag-win' : leg.outcome === 'lost' ? 'tag tag-loss' : 'tag tag-void'}>
                  {outcomeLabel(leg.outcome)}
                </span>
              </td>
              <td data-label="Source">
                {leg.source ? (
                  <a href={leg.source} rel="noreferrer">
                    {sourceLabel(leg.source)}
                    <span className="visually-hidden"> (opens the source)</span>
                  </a>
                ) : (
                  'Not recorded'
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
