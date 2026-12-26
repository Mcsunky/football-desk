import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { formatOdds, headingDate, pageHref, pillDate } from '../lib/format';
import { ledger } from '../lib/ledger';
import type { HockeyAcca, HockeyDay, HockeyLeg } from '../lib/types';

function hockeyDays(): HockeyDay[] {
  return [...(ledger.basketballHockey ?? [])].sort((a, b) => b.date.localeCompare(a.date));
}

export function hockeyDayFor(date: string | null): HockeyDay | null {
  const days = hockeyDays();
  if (days.length === 0) return null;
  if (date) return days.find((day) => day.date === date) ?? days[0];
  return days[0];
}

function AccaLegs({ legs }: { legs: HockeyLeg[] }) {
  return (
    <ol className="legs">
      {legs.map((leg, index) => (
        <li key={`${leg.fixture}-${leg.selection}-${index}`} className="leg hockey-leg">
          <div className="leg-top">
            <strong>{leg.fixture}</strong>
            {leg.odds != null ? <span className="score">{formatOdds(leg.odds)}</span> : null}
          </div>
          <p className="leg-sub">
            {[leg.sport, leg.competition, leg.startUk].filter(Boolean).join(' · ')}
          </p>
          <p className="leg-line">
            <span className="mk">
              {[leg.market, leg.selection].filter(Boolean).join(' · ') || 'Pick not recorded'}
            </span>
            {leg.tier || leg.confidence ? (
              <span className="score">{[leg.tier, leg.confidence].filter(Boolean).join(' · ')}</span>
            ) : null}
          </p>
        </li>
      ))}
    </ol>
  );
}

function cardName(acca: HockeyAcca): string {
  if (acca.key === 'basketball_acca') return 'Basketball Acca';
  if (acca.key === 'ice_hockey_acca') return 'Ice Hockey Acca';
  if (acca.key === 'combined_best_of_both') return 'Combined Acca';
  return acca.name;
}

function AccaCard({ acca }: { acca: HockeyAcca }) {
  return (
    <article className={`code-card type-${acca.key}`}>
      <div className="code-head">
        <p className="code-label">{cardName(acca)}</p>
        <span className="pill pending">Pending</span>
      </div>
      <div className="code-row">
        <span className="code">{acca.code}</span>
        <CopyButton code={acca.code} />
      </div>
      <p className="code-meta">
        <span>
          <b>{acca.legs.length}</b> {acca.legs.length === 1 ? 'leg' : 'legs'}
        </span>
        {acca.totalOdds != null ? (
          <span>
            odds <b>{formatOdds(acca.totalOdds)}</b>
          </span>
        ) : null}
      </p>
    </article>
  );
}

export function BasketballIntro({
  selected,
  onSelectDay,
}: {
  selected: HockeyDay | null;
  onSelectDay: (iso: string) => void;
}) {
  const days = hockeyDays();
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
  }, [selected?.date, days]);

  if (!selected) {
    return (
      <>
        <h1>Basketball & Ice Hockey</h1>
        <p className="kick">No Basketball or Ice Hockey picks are on the board yet.</p>
      </>
    );
  }

  return (
    <>
      <h1>{headingDate(selected.date)}</h1>
      <p className="kick">
        {selected.sourceBot}
        {' · '}
        these accas stay outside the Football Desk counted strike rate
      </p>
      {days.length > 1 ? (
        <nav ref={daysRef} className={fadeRight ? 'days fade-right' : 'days'} aria-label="Choose a Basketball and Ice Hockey day">
          {days.map((day) => (
            <button key={day.date} type="button" aria-pressed={selected.date === day.date} onClick={() => onSelectDay(day.date)}>
              {pillDate(day.date)}
            </button>
          ))}
        </nav>
      ) : null}
    </>
  );
}

export function BasketballBody({ selected }: { selected: HockeyDay | null }) {
  if (!selected) return null;

  return (
    <>
      {selected.notes ? (
        <section className="block" aria-labelledby="hockey-note-title">
          <div className="sec-head">
            <h2 id="hockey-note-title">Before tip-off</h2>
          </div>
          <p className="lede">{selected.notes}</p>
        </section>
      ) : null}

      <div className="codes codes-3" aria-label="Basketball and Ice Hockey booking codes">
        {selected.accas.map((acca) => (
          <AccaCard key={acca.id} acca={acca} />
        ))}
      </div>

      {selected.accas.map((acca) => (
        <section key={acca.id} id={acca.id} className="slip" aria-labelledby={`acca-${acca.id}`}>
          <div className="sec-head">
            <h2 id={`acca-${acca.id}`}>
              {acca.name} · {acca.code}
            </h2>
            <span className="note num">
              {acca.legs.length} {acca.legs.length === 1 ? 'leg' : 'legs'}
              {acca.totalOdds != null ? ` · odds ${formatOdds(acca.totalOdds)}` : ''}
            </span>
          </div>
          <AccaLegs legs={acca.legs} />
          {acca.excluded.length > 0 ? (
            <p className="passes">Tier 2 singles left off this acca: {acca.excluded.join(', ')}.</p>
          ) : null}
        </section>
      ))}
    </>
  );
}

export function MatchdayHockey({ date }: { date: string }) {
  const day = useMemo(() => (ledger.basketballHockey ?? []).find((item) => item.date === date) ?? null, [date]);
  if (!day) return null;

  return (
    <section className="block" aria-labelledby="matchday-hockey-title">
      <div className="sec-head">
        <h2 id="matchday-hockey-title">Basketball & Ice Hockey</h2>
        <a className="note" href={pageHref('basketball.html', undefined, `b${day.date}`)}>
          Open the full board
        </a>
      </div>
      <p className="passes">
        Separate from the Football Desk counted strike rate. Booking codes {day.accas.map((acca) => acca.code).join(', ')}.
      </p>
      {day.notes ? <p className="lede">{day.notes}</p> : null}
      <div className="codes codes-3" aria-label="Basketball and Ice Hockey booking codes for this day">
        {day.accas.map((acca) => (
          <AccaCard key={acca.id} acca={acca} />
        ))}
      </div>
      {day.accas.map((acca) => (
        <section key={acca.id} className="slip" aria-labelledby={`matchday-${acca.id}`}>
          <div className="sec-head">
            <h3 id={`matchday-${acca.id}`}>
              {acca.name} · {acca.code}
            </h3>
            <span className="note num">
              {acca.legs.length} {acca.legs.length === 1 ? 'leg' : 'legs'}
              {acca.totalOdds != null ? ` · odds ${formatOdds(acca.totalOdds)}` : ''}
            </span>
          </div>
          <AccaLegs legs={acca.legs} />
        </section>
      ))}
    </section>
  );
}

export function useBasketball(date: string | null, active: boolean, onSelectDay: (iso: string) => void) {
  const selected = hockeyDayFor(date);

  useEffect(() => {
    if (!active || !date || !selected) return;
    if (selected.date !== date) onSelectDay(selected.date);
  }, [active, date, selected, onSelectDay]);

  return { selected };
}
