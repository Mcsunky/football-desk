import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { Legs } from '../components/Legs';
import { compareSlips, deskStrip, formatOdds, formatPct, headingDate, pillDate, slipBits } from '../lib/format';
import { ledger } from '../lib/ledger';
import type { Day, Slip, SlipStatus } from '../lib/types';
import { MatchdayHockey } from './Basketball';

function statusView(status: SlipStatus): { className: string; label: string } {
  if (status === 'Landed') return { className: 'landed', label: 'Landed' };
  if (status === 'Lost') return { className: 'lost', label: 'Lost' };
  if (status === 'Unsettled') return { className: 'pending', label: 'Pending' };
  if (status === 'Superseded') return { className: 'superseded', label: 'Superseded' };
  return { className: 'replaced', label: 'Replaced' };
}

function typeName(slip: Slip): string {
  if (slip.type === 'first7' || slip.type === 'correct-score' || slip.type === 'ht_x_7') return slip.label;
  if (slip.type === 'safest4') return 'Safest 4';
  if (slip.type === 'medium') return 'Medium';
  if (slip.type === 'mega') return 'Mega';
  if (slip.type === 'joint_mid_mega') return 'Joint Medium/Mega';
  return 'Slate';
}

function cardLabel(slip: Slip): string {
  const name = typeName(slip);
  if (slip.type === 'safest4' || slip.type === 'ht_x_7') return `${name} · Excluded`;
  if (slip.status === 'Superseded') return `${name} · Superseded`;
  if (slip.status === 'Replaced') return `${name} · Replaced`;
  if (!slip.countsInTotal) return `${name} · Outside counted rate`;
  return name;
}

function sectionTitle(slip: Slip): string {
  const name = typeName(slip);
  if (slip.code) return `${name} · ${slip.code}`;
  if (slip.note) return `${name} · ${slip.note.split('.')[0]}`;
  return name;
}

function dayPill(day: Day): string {
  return day.desk === 'D' ? `${pillDate(day.date)} · 6-Seat` : pillDate(day.date);
}

export function useMatchday(date: string | null, active: boolean, onSelectDay: (iso: string) => void) {
  const days = useMemo(() => {
    return [...ledger.days].sort((a, b) => b.date.localeCompare(a.date) || (a.desk === 'D' ? -1 : 1));
  }, []);

  const selected = days.find((day) => day.date === date) ?? days[0] ?? null;

  useEffect(() => {
    if (!active || !date || !selected) return;
    if (selected.date !== date) onSelectDay(selected.date);
  }, [active, date, selected, onSelectDay]);

  const slips = selected
    ? ledger.slips.filter((slip) => slip.date === selected.date && slip.desk === selected.desk).sort(compareSlips)
    : [];

  return { days, selected, slips };
}

export function MatchdayIntro({
  days,
  selected,
  onSelectDay,
}: {
  days: Day[];
  selected: Day | null;
  onSelectDay: (iso: string) => void;
}) {
  const daysRef = useRef<HTMLElement>(null);
  const [fadeRight, setFadeRight] = useState(false);

  useLayoutEffect(() => {
    const el = daysRef.current;
    if (!el) return;
    const current = el.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    if (current) {
      const first = el.firstElementChild instanceof HTMLElement ? el.firstElementChild.offsetLeft : 0;
      const left = current.offsetLeft - first;
      const target = left - (el.clientWidth - current.offsetWidth) / 2;
      el.scrollTo({ left: Math.max(0, target), behavior: 'auto' });
    }
    const sync = () => {
      const overflow = el.scrollWidth - el.clientWidth > 1;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
      setFadeRight(overflow && !atEnd);
    };
    sync();
    el.addEventListener('scroll', sync, { passive: true });
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => {
      el.removeEventListener('scroll', sync);
      observer.disconnect();
    };
  }, [selected?.date, selected?.desk, days]);

  if (!selected) {
    return (
      <>
        <h1>Matchdays</h1>
        <p className="kick">No audited days yet.</p>
      </>
    );
  }

  const who = selected.desk === 'D' ? '6-Seat Desk' : 'Baseline';

  return (
    <>
      <h1>{headingDate(selected.date)}</h1>
      <p className="kick">
        {who}
        {selected.strikeRate == null ? (
          ' · No settled counted legs'
        ) : (
          <>
            {' · '}
            <b className="num">{formatPct(selected.strikeRate)}</b> counted rate
          </>
        )}
      </p>
      <nav ref={daysRef} className={fadeRight ? 'days fade-right' : 'days'} aria-label="Choose a day">
        {days.map((day) => (
          <button
            key={`${day.date}-${day.desk}`}
            type="button"
            aria-pressed={selected.date === day.date && selected.desk === day.desk}
            onClick={() => onSelectDay(day.date)}
          >
            {dayPill(day)}
          </button>
        ))}
      </nav>
    </>
  );
}

export function MatchdayBody({ selected, slips }: { selected: Day | null; slips: Slip[] }) {
  if (!selected) return null;

  const desk = ledger.desks.D;
  const baseline = ledger.desks.B;

  return (
    <>
      {slips.length === 0 ? (
        <p className="kick">No slips recorded for this day.</p>
      ) : (
        <div className={slips.length === 3 ? 'codes codes-3' : 'codes'} aria-label="Booking codes">
          {slips.map((slip) => {
            const retired = slip.status === 'Superseded' || slip.status === 'Replaced';
            const status = statusView(slip.status);
            return (
              <article key={slip.id} className={`code-card type-${slip.type}${retired ? ' is-retired' : ''}`}>
                <div className="code-head">
                  <p className="code-label">{cardLabel(slip)}</p>
                  <span className={`pill ${status.className}`}>{status.label}</span>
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
                    <b>{slip.legs.length}</b> {slip.legs.length === 1 ? 'leg' : 'legs'}
                  </span>
                  <span>
                    <b>{slipBits(slip)}</b>
                  </span>
                  <span>
                    <b>{formatPct(slip.strikeRate)}</b>
                  </span>
                  {slip.totalOdds != null ? (
                    <span>
                      odds <b>{formatOdds(slip.totalOdds)}</b>
                    </span>
                  ) : null}
                  {slip.target ? (
                    <span>
                      target <b>{slip.target}</b>
                    </span>
                  ) : null}
                </p>
              </article>
            );
          })}
        </div>
      )}

      <div className="record" aria-label="Counted record">
        <div className="stat">
          <span className="v">{formatPct(desk.strikeRate)}</span>
          <span className="k">Football Desk (6-Seat)</span>
          <span className="m num">{deskStrip(desk, desk.days)}</span>
        </div>
        <div className="stat">
          <span className="v">{formatPct(baseline.strikeRate)}</span>
          <span className="k">Football Tips (Baseline)</span>
          <span className="m num">{deskStrip(baseline, baseline.days)}</span>
        </div>
      </div>

      {slips.map((slip) => (
        <section key={slip.id} id={slip.id} className="slip" aria-labelledby={`slip-${slip.id}`}>
          <div className="sec-head">
            <h2 id={`slip-${slip.id}`}>{sectionTitle(slip)}</h2>
            <span className="note num">
              {slipBits(slip)} · {formatPct(slip.strikeRate)}
            </span>
          </div>
          {slip.note ? <p className="passes">{slip.note}</p> : null}
          <Legs legs={slip.legs} />
        </section>
      ))}

      {selected.desk === 'D' ? <MatchdayHockey date={selected.date} /> : null}

      {selected.notes.length > 0 ? (
        <section className="block" aria-labelledby="notes-title">
          <div className="sec-head">
            <h2 id="notes-title">Day notes</h2>
            <span className="note num">{selected.notes.length}</span>
          </div>
          <ul className="lesson-list">
            {selected.notes.map((note, index) => (
              <li key={`${index}-${note}`}>{note}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {selected.rejections.length > 0 ? (
        <section className="block" aria-labelledby="reject-title">
          <div className="sec-head">
            <h2 id="reject-title">Rejected at step 10</h2>
            <span className="note num">{selected.rejections.length}</span>
          </div>
          <ul className="rejects">
            {selected.rejections.map((item) => (
              <li key={`${item.fixture}-${item.kickoff}`}>
                <strong>{item.fixture}</strong>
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
        </section>
      ) : null}
    </>
  );
}
