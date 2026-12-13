import { useEffect, useMemo, useState } from 'react';
import { Legs } from '../components/Legs';
import { CountTags } from '../components/Tags';
import { compareSlips, deskName, formatOdds, formatPct, longDate } from '../lib/format';
import { ledger } from '../lib/ledger';
import type { DeskId, Slip, SlipType } from '../lib/types';

const DESK_OPTIONS: { id: 'all' | DeskId; label: string }[] = [
  { id: 'all', label: 'Both desks' },
  { id: 'D', label: 'Football Desk' },
  { id: 'B', label: 'Football Tips' },
];

const TYPE_OPTIONS: { id: 'all' | SlipType; label: string }[] = [
  { id: 'all', label: 'All slips' },
  { id: 'slate', label: 'Slate' },
  { id: 'medium', label: 'Medium' },
  { id: 'mega', label: 'Mega' },
  { id: 'safest4', label: 'Safest 4' },
  { id: 'first7', label: 'First 7' },
  { id: 'correct-score', label: 'Correct score' },
];

function matches(slip: Slip, desk: string, type: string, date: string) {
  if (desk !== 'all' && slip.desk !== desk) return false;
  if (type !== 'all' && slip.type !== type) return false;
  if (date !== 'all' && slip.date !== date) return false;
  return true;
}

export function HistoryPage() {
  const [desk, setDesk] = useState('all');
  const [type, setType] = useState('all');
  const [date, setDate] = useState('all');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextDesk = params.get('desk');
    const nextType = params.get('type');
    const nextDate = params.get('date');
    if (nextDesk && DESK_OPTIONS.some((option) => option.id === nextDesk)) setDesk(nextDesk);
    if (nextType && TYPE_OPTIONS.some((option) => option.id === nextType)) setType(nextType);
    if (nextDate && ledger.days.some((day) => day.date === nextDate)) setDate(nextDate);
    const id = window.location.hash.replace('#', '');
    if (id) {
      const target = document.getElementById(id);
      if (target instanceof HTMLDetailsElement) target.open = true;
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams();
    if (desk !== 'all') params.set('desk', desk);
    if (type !== 'all') params.set('type', type);
    if (date !== 'all') params.set('date', date);
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', next);
  }, [ready, desk, type, date]);

  const dates = useMemo(() => [...new Set(ledger.days.map((day) => day.date))].sort((a, b) => b.localeCompare(a)), []);
  const groups = useMemo(() => {
    return [...ledger.days].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return a.desk === 'D' ? -1 : 1;
    });
  }, []);

  const visibleCount = ledger.slips.filter((slip) => matches(slip, desk, type, date)).length;

  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Slips & <span className="hl">audit</span></h1>
        <p className="lede">
          Open a slip for the fixture, the market, the price, the full-time score and the source. Safest 4, correct score, superseded and replaced slips stay in the list and out of the counted rate.
        </p>
      </header>

      <form className="filters" onSubmit={(event) => event.preventDefault()}>
        <fieldset>
          <legend>Desk</legend>
          {DESK_OPTIONS.map((option) => (
            <button key={option.id} type="button" aria-pressed={desk === option.id} onClick={() => setDesk(option.id)}>
              {option.label}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>Slip type</legend>
          {TYPE_OPTIONS.map((option) => (
            <button key={option.id} type="button" aria-pressed={type === option.id} onClick={() => setType(option.id)}>
              {option.label}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>
            <label htmlFor="slip-date">Date</label>
          </legend>
          <select id="slip-date" value={date} onChange={(event) => setDate(event.target.value)}>
            <option value="all">All dates</option>
            {dates.map((iso) => (
              <option key={iso} value={iso}>
                {longDate(iso)}
              </option>
            ))}
          </select>
        </fieldset>
      </form>

      <p className="num result-count">{visibleCount === 1 ? '1 slip' : `${visibleCount} slips`}</p>
      {visibleCount === 0 ? <p>No slips match this desk, type and date.</p> : null}

      {groups.map((day) => {
        const slips = ledger.slips
          .filter((slip) => slip.date === day.date && slip.desk === day.desk && matches(slip, desk, type, date))
          .sort(compareSlips);
        if (slips.length === 0) return null;
        return (
          <section key={`${day.date}-${day.desk}`} className={day.desk === 'D' ? 'day day-desk' : 'day day-base'} aria-labelledby={`day-${day.date}-${day.desk}`}>
            <h2 id={`day-${day.date}-${day.desk}`}>{longDate(day.date)}</h2>
            <p>
              <span className={day.desk === 'D' ? 'tag tag-win' : 'tag tag-base'}>{deskName(day.desk)}</span>{' '}
              {day.desk === 'D' ? 'Six-seat.' : 'Baseline.'}
              {day.auditedAt ? ` Audited ${day.auditedAt}.` : ''}
              {day.strikeRate != null ? (
                <>
                  {' '}
                  Counted rate <span className="num">{formatPct(day.strikeRate)}</span> from {day.won} won and {day.lost} lost.
                  {day.void ? ` ${day.void} void kept out.` : ''}
                </>
              ) : (
                ' No settled counted legs.'
              )}
            </p>
            {slips.map((slip) => {
              const shortNote = slip.note && slip.note.length <= 90 ? slip.note : null;
              const longNote = slip.note && slip.note.length > 90 ? slip.note : null;
              return (
                <details key={slip.id} id={slip.id} className="slip">
                  <summary>
                    <span className="tags">
                      <span className="slip-name">{slip.label}</span>
                      {slip.code ? <span className="code-tag num">{slip.code}</span> : null}
                      <CountTags won={slip.won} lost={slip.lost} void={slip.void} pending={slip.pending} unverified={slip.unverified} />
                      <span className="num">{formatPct(slip.strikeRate)}</span>
                      <span>{slip.status}</span>
                      {slip.totalOdds != null ? <span className="num">Price {formatOdds(slip.totalOdds)}</span> : null}
                      {!slip.countsInTotal ? <span className="cell-note">Outside the counted rate</span> : null}
                      {shortNote ? <span>{shortNote}</span> : null}
                    </span>
                    <span className="toggle">
                      <span className="when-closed">Show legs</span>
                      <span className="when-open">Hide legs</span>
                    </span>
                  </summary>
                  {longNote ? <p className="slip-note">{longNote}</p> : null}
                  {slip.target ? (
                    <p className="slip-note">
                      Target <span className="num">{slip.target}</span>.
                    </p>
                  ) : null}
                  <Legs legs={slip.legs} />
                </details>
              );
            })}
            {day.notes.length > 0 && type === 'all' ? (
              <details className="fold">
                <summary>Day notes</summary>
                {day.notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
              </details>
            ) : null}
            {day.rejections.length > 0 && desk !== 'B' && type === 'all' && (date === 'all' || date === day.date) ? (
              <details className="fold">
                <summary>
                  Rejected at step 10, {day.rejections.length} {day.rejections.length === 1 ? 'match' : 'matches'}
                </summary>
                <ul className="rejects">
                  {day.rejections.map((item) => (
                    <li key={`${item.fixture}-${item.kickoff}`}>
                      <p>
                        <strong>{item.fixture}</strong>
                      </p>
                      <p>
                        {[item.competition, item.kickoff ? `kickoff ${item.kickoff}` : null].filter(Boolean).join(', ')}
                        {item.seatScore != null ? (
                          <>
                            . Seat 5 score <span className="num">{item.seatScore.toFixed(1)}</span>
                          </>
                        ) : null}
                        .
                      </p>
                      <p>{item.reason}</p>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
