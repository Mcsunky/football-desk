import { outcomeLabel, sourceLabel } from '../lib/format';
import type { Leg } from '../lib/types';

export function Legs({ legs }: { legs: Leg[] }) {
  return (
    <ol className="legs">
      {legs.map((leg, index) => (
        <li key={`${leg.fixture}-${leg.market}-${index}`} className="leg">
          <div className="leg-top">
            <strong>{leg.fixture}</strong>
            <span className={`pill ${leg.outcome}`}>{outcomeLabel(leg.outcome)}</span>
          </div>
          <p className="leg-sub">
            {leg.competition ?? 'Competition not recorded'}
            {leg.kickoff ? ` · ${leg.kickoff}` : ''}
          </p>
          <p className="leg-line">
            <span className="mk">{leg.market ?? 'Pick not recorded'}</span>
            {leg.outcome === 'pending' ? (
              <span className="score">Result pending</span>
            ) : (
              <span className="score">
                {leg.score
                  ? `${leg.scoreKind === 'ht' ? 'HT' : 'FT'} ${leg.score}`
                  : `${leg.scoreKind === 'ht' ? 'HT' : 'FT'} not recorded`}
              </span>
            )}
            {leg.outcome === 'pending' ? null : leg.source ? (
              <a href={leg.source} target="_blank" rel="noreferrer">
                {sourceLabel(leg.source)}
                <span className="visually-hidden"> (opens the source)</span>
              </a>
            ) : (
              <span className="mk">No source</span>
            )}
          </p>
          {leg.scoreNote ? <p className="leg-note">{leg.scoreNote}</p> : null}
        </li>
      ))}
    </ol>
  );
}
