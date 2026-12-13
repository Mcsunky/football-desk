import { useEffect, useMemo } from 'react';
import { CopyButton } from '../components/CopyButton';
import { Legs } from '../components/Legs';
import { compareSlips, deskRole, deskStrip, formatOdds, formatPct, longDate, pillDate, slipBits } from '../lib/format';
import { ledger } from '../lib/ledger';
import type { DeskFilter } from '../lib/route';
import type { Day, Slip, SlipStatus } from '../lib/types';

function statusView(status: SlipStatus): { className: string; label: string } {
  if (status === 'Landed') return { className: 'landed', label: 'landed' };
  if (status === 'Missed') return { className: 'missed', label: 'missed' };
  if (status === 'Unsettled') return { className: 'pending', label: 'pending' };
  if (status === 'Superseded') return { className: 'superseded', label: 'superseded' };
  return { className: 'replaced', label: 'replaced' };
}

function StatusPills({ slip }: { slip: Slip }) {
  const status = statusView(slip.status);
  return (
    <span className="pill-row">
      <span className={`pill ${status.className}`}>{status.label}</span>
      {!slip.countsInTotal ? <span className="pill outside">Outside counted rate</span> : null}
    </span>
  );
}

function jumpLabel(slip: Slip, slips: Slip[]): string {
  const twins = slips.filter((item) => item.label === slip.label);
  if (twins.length < 2) return slip.label;
  if (slip.code) return `${slip.label} ${slip.code}`;
  const short = slip.note?.split('.')[0];
  return short ? `${slip.label} · ${short}` : slip.label;
}

function dayKick(day: Day): string {
  const who = day.desk === 'D' ? 'Football Desk, six-seat.' : 'Football Tips, baseline.';
  const rate = day.strikeRate == null ? 'No settled counted legs.' : `Counted rate ${formatPct(day.strikeRate)}.`;
  const audit = day.auditedAt ? ` Audited ${day.auditedAt}.` : '';
  return `${who} ${rate}${audit}`;
}

function jumpTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

export function Matchdays({
  date,
  filter,
  onFilter,
  onSelectDay,
}: {
  date: string | null;
  filter: DeskFilter;
  onFilter: (next: DeskFilter) => void;
  onSelectDay: (iso: string) => void;
}) {
  const visible = useMemo(() => {
    return [...ledger.days]
      .filter((day) => filter === 'all' || day.desk === filter)
      .sort((a, b) => b.date.localeCompare(a.date) || (a.desk === 'D' ? -1 : 1));
  }, [filter]);

  const selected = visible.find((day) => day.date === date) ?? visible[0] ?? null;

  useEffect(() => {
    if (!date || !selected) return;
    if (selected.date !== date) onSelectDay(selected.date);
  }, [date, selected, onSelectDay]);

  const slips = selected
    ? ledger.slips.filter((slip) => slip.date === selected.date && slip.desk === selected.desk).sort(compareSlips)
    : [];

  const desk = ledger.desks.D;
  const baseline = ledger.desks.B;

  return (
    <div className="stack">
      <header className="day-head">
        <h1>{selected ? longDate(selected.date) : 'Matchdays'}</h1>
        {selected ? <p className="kick">{dayKick(selected)}</p> : <p className="kick">No audited days yet.</p>}
        <div className="switcher">
          <div className="desk-filter" role="group" aria-label="Which days">
            {(
              [
                ['all', 'All'],
                ['D', '6-Seat'],
                ['B', 'Baseline'],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => onFilter(id)}>
                {label}
              </button>
            ))}
          </div>
          <nav className="days" aria-label="Choose a day">
            {visible.map((day) => (
              <button
                key={`${day.date}-${day.desk}`}
                type="button"
                aria-pressed={selected?.date === day.date && selected.desk === day.desk}
                onClick={() => onSelectDay(day.date)}
              >
                {pillDate(day.date)}
                {day.desk === 'D' ? ' · 6-Seat' : ''}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {selected ? (
        <>
          <div className="board-top">
            <section aria-labelledby="codes-title">
              <h2 id="codes-title" className="visually-hidden">
                Booking codes
              </h2>
              {slips.length === 0 ? (
                <p>No slips recorded for this day.</p>
              ) : (
                <div className="codes">
                  {slips.map((slip) => {
                    const retired = slip.status === 'Superseded' || slip.status === 'Replaced';
                    return (
                      <article key={slip.id} className={`code-card type-${slip.type}${retired ? ' is-retired' : ''}`}>
                        <div className="code-head">
                          <p className="code-label">{slip.label}</p>
                          <StatusPills slip={slip} />
                        </div>
                        {slip.code ? (
                          <div className="code-row">
                            <span className="code">{slip.code}</span>
                            <CopyButton code={slip.code} />
                          </div>
                        ) : (
                          <p className="code-missing">No booking code recorded</p>
                        )}
                        <p className="code-meta">
                          <span>
                            <b className="num">{slip.legs.length}</b> {slip.legs.length === 1 ? 'leg' : 'legs'}
                          </span>
                          <span className="num">
                            <b>{slipBits(slip)}</b>
                          </span>
                          <span className="num">
                            <b>{formatPct(slip.strikeRate)}</b>
                          </span>
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="record" aria-labelledby="record-title">
              <h2 id="record-title" className="visually-hidden">
                Counted record
              </h2>
              <div className="record-cell desk">
                <p className={desk.strikeRate == null ? 'record-empty' : 'record-rate num'}>{formatPct(desk.strikeRate)}</p>
                <p className="record-name">
                  {desk.name} ({deskRole(desk.id)})
                </p>
                <p className="record-meta num">{deskStrip(desk, desk.days)}</p>
              </div>
              <div className="record-cell base">
                <p className={baseline.strikeRate == null ? 'record-empty' : 'record-rate num'}>{formatPct(baseline.strikeRate)}</p>
                <p className="record-name">
                  {baseline.name} ({deskRole(baseline.id)})
                </p>
                <p className="record-meta num">{deskStrip(baseline, baseline.days)}</p>
              </div>
            </section>
            <p className="record-note">Slate, Medium, Mega and First 7 count. Safest 4, correct score, superseded and replaced slips stay on the day and out of the rate.</p>
          </div>

          {slips.length > 1 ? (
            <nav className="jumps" aria-label="Jump to a slip">
              {slips.map((slip) => (
                <button key={slip.id} type="button" onClick={() => jumpTo(slip.id)}>
                  {jumpLabel(slip, slips)}
                </button>
              ))}
            </nav>
          ) : null}

          {slips.map((slip) => (
            <section key={slip.id} id={slip.id} className="slip-block" aria-labelledby={`slip-${slip.id}`}>
              <div className="sec-head">
                <div className="sec-title">
                  <h2 id={`slip-${slip.id}`}>{slip.label}</h2>
                  <StatusPills slip={slip} />
                </div>
                <p className="sec-note num">
                  {[slip.code, slip.totalOdds != null ? formatOdds(slip.totalOdds) : null, slipBits(slip), formatPct(slip.strikeRate)]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              {slip.note ? <p className="slip-note">{slip.note}</p> : null}
              {slip.target ? (
                <p className="slip-note">
                  Target <span className="num">{slip.target}</span>.
                </p>
              ) : null}
              <Legs legs={slip.legs} />
            </section>
          ))}

          {selected.notes.length > 0 ? (
            <details className="fold">
              <summary>Day notes, {selected.notes.length}</summary>
              {selected.notes.map((note) => (
                <p key={note} className="slip-note">
                  {note}
                </p>
              ))}
            </details>
          ) : null}

          {selected.rejections.length > 0 ? (
            <details className="fold">
              <summary>
                Rejected at step 10, {selected.rejections.length} {selected.rejections.length === 1 ? 'match' : 'matches'}
              </summary>
              <ul className="rejects">
                {selected.rejections.map((item) => (
                  <li key={`${item.fixture}-${item.kickoff}`}>
                    <p>
                      <strong>{item.fixture}</strong>
                    </p>
                    <p className="leg-sub">
                      {[item.competition, item.kickoff ? `kickoff ${item.kickoff}` : null].filter(Boolean).join(' · ')}
                      {item.seatScore != null ? (
                        <>
                          {' '}
                          · seat 5 <span className="num">{item.seatScore.toFixed(1)}</span>
                        </>
                      ) : null}
                    </p>
                    <p>{item.reason}</p>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
