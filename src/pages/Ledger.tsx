import { CountTags } from '../components/Tags';
import { Tick } from '../components/Tick';
import { compareSlips, dayCountLabel, formatPct, formatRecord, longDate, pageHref, rangeLabel } from '../lib/format';
import { ledger } from '../lib/ledger';
import type { DeskTotals } from '../lib/types';

function ScoreCard({ desk, tone }: { desk: DeskTotals; tone: 'desk' | 'base' }) {
  return (
    <article className={`score-card score-card-${tone}`}>
      <span className={tone === 'desk' ? 'tag tag-win' : 'tag tag-base'}>{desk.role}</span>
      <p className="rate-line">
        <span className="rate-value num">{formatPct(desk.strikeRate)}</span>
        {desk.strikeRate != null ? <Tick /> : null}
      </p>
      <h3>{desk.name}</h3>
      <p className="rate-meta">
        {dayCountLabel(desk.days)}, {rangeLabel(desk.from, desk.to)}. <span className="num">{desk.settled}</span> settled legs.
      </p>
      <CountTags won={desk.won} lost={desk.lost} void={desk.void} />
      <div className="meter" aria-hidden="true">
        <span className={tone === 'desk' ? 'meter-fill meter-fill-mark' : 'meter-fill meter-fill-base'} style={{ width: `${desk.strikeRate ?? 0}%` }} />
      </div>
    </article>
  );
}

export function LedgerPage() {
  const desk = ledger.desks.D;
  const baseline = ledger.desks.B;
  const latest = ledger.days.filter((day) => day.desk === 'D' && day.strikeRate != null).at(-1) ?? null;
  const latestSlips = latest
    ? ledger.slips.filter((slip) => slip.date === latest.date && slip.desk === 'D').sort(compareSlips)
    : [];

  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Performance <span className="hl">ledger</span></h1>
        <p className="lede">
          Football Desk is the six-seat record. Football Tips is the single-bot baseline. The rate counts Slate, Medium, Mega and First 7 only.
        </p>
      </header>

      <section className="scoreboard" aria-labelledby="comparison-title">
        <h2 id="comparison-title" className="visually-hidden">
          Football Desk against Football Tips
        </h2>
        <ScoreCard desk={desk} tone="desk" />
        <ScoreCard desk={baseline} tone="base" />
      </section>

      <section className="panel" aria-labelledby="latest-title">
        {latest ? (
          <>
            <h2 id="latest-title">Latest audit, {longDate(latest.date)}</h2>
            <p className="lede">
              {latest.auditedAt ? `Signed off ${latest.auditedAt}. ` : ''}
              Counted slips finished {formatRecord(latest)}. The counted rate is <span className="num">{formatPct(latest.strikeRate)}</span>.
              Safest 4 is listed with the slips and kept out of that rate.
            </p>
            <ul className="audit-list">
              {latestSlips.map((slip) => (
                <li key={slip.id}>
                  <a href={pageHref('history.html', { desk: 'D', date: slip.date }, slip.id)}>
                    <span className="tags">
                      <span className="slip-name">{slip.label}</span>
                      {slip.code ? <span className="code-tag num">{slip.code}</span> : null}
                      <CountTags won={slip.won} lost={slip.lost} void={slip.void} pending={slip.pending} unverified={slip.unverified} />
                      <span className="num">{formatPct(slip.strikeRate)}</span>
                      <span>{slip.status}</span>
                      {!slip.countsInTotal ? <span className="cell-note">Outside the counted rate</span> : null}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <p>
              <a href={pageHref('history.html', { date: latest.date })}>Open the leg-by-leg audit</a>
            </p>
          </>
        ) : (
          <>
            <h2 id="latest-title">Latest audit</h2>
            <p>No Football Desk day has a settled rate yet.</p>
          </>
        )}
      </section>
    </div>
  );
}
