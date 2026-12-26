import { useCallback, useEffect, useState } from 'react';
import { pageHref, updatedLine } from '../lib/format';
import { ledger } from '../lib/ledger';
import { initialTab, readRoute, type Tab } from '../lib/route';
import { BasketballBody, BasketballIntro, useBasketball } from '../pages/Basketball';
import { LessonsIntro, LessonsPage } from '../pages/Lessons';
import { MatchdayBody, MatchdayIntro, useMatchday } from '../pages/Matchdays';
import { MethodIntro, MethodPage } from '../pages/Method';
import { NotFoundIntro, NotFoundPage } from '../pages/NotFound';

const TABS: { id: Tab; label: string; href: string }[] = [
  { id: 'matchdays', label: 'Matchdays', href: 'index.html' },
  { id: 'basketball', label: 'Basketball & Ice Hockey', href: 'basketball.html' },
  { id: 'lessons', label: 'Lessons', href: 'lessons.html' },
  { id: 'method', label: 'Method', href: 'method.html' },
];

function latestStamp(): string {
  const ordered = [...ledger.days].sort((a, b) => b.date.localeCompare(a.date));
  const stamp = ordered.find((day) => day.auditedAt)?.auditedAt ?? null;
  return updatedLine(stamp);
}

export function App({ page }: { page: string }) {
  const instant = page !== 'missing';
  const [route, setRoute] = useState<{ tab: Tab | 'missing'; date: string | null; slip: string | null }>({
    tab: initialTab(page),
    date: null,
    slip: null,
  });

  const go = useCallback((tab: Tab, day?: string | null) => {
    const url = new URL(window.location.href);
    for (const key of ['date', 'desk', 'type', 'market', 'q']) url.searchParams.delete(key);
    const nextDay = day === undefined ? null : day;
    if (tab === 'matchdays') url.hash = nextDay ? `d${nextDay}` : 'matchdays';
    else if (tab === 'basketball') url.hash = nextDay ? `b${nextDay}` : 'basketball';
    else url.hash = tab;
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) window.history.pushState(null, '', nextUrl);
    setRoute((prev) => ({
      tab,
      date: tab === 'matchdays' || tab === 'basketball' ? nextDay : prev.date,
      slip: null,
    }));
  }, []);

  const selectDay = useCallback((iso: string) => go('matchdays', iso), [go]);
  const selectHockeyDay = useCallback((iso: string) => go('basketball', iso), [go]);
  const matchday = useMatchday(route.date, route.tab === 'matchdays', selectDay);
  const basketball = useBasketball(route.date, route.tab === 'basketball', selectHockeyDay);

  useEffect(() => {
    const apply = () => {
      const next = readRoute(page, window.location.href);
      setRoute({ tab: next.tab, date: next.date, slip: next.slip });
    };
    apply();
    window.addEventListener('hashchange', apply);
    window.addEventListener('popstate', apply);
    return () => {
      window.removeEventListener('hashchange', apply);
      window.removeEventListener('popstate', apply);
    };
  }, [page]);

  useEffect(() => {
    const titles = {
      matchdays: 'Matchdays — Football Desk',
      basketball: 'Basketball & Ice Hockey — Football Desk',
      lessons: 'Lessons — Football Desk',
      method: '6-Seat Method — Football Desk',
      missing: 'Page not on the ledger — Football Desk',
    };
    document.title = titles[route.tab];
  }, [route.tab]);

  useEffect(() => {
    if (route.slip && (route.tab === 'matchdays' || route.tab === 'basketball')) {
      document.getElementById(route.slip)?.scrollIntoView({ block: 'start' });
      return;
    }
    window.scrollTo(0, 0);
  }, [route.tab, route.slip, route.date]);

  return (
    <div className="wrap">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="mast">
        <div className="mast-top">
          <a
            className="brand"
            href={pageHref('index.html')}
            onClick={(event) => {
              if (!instant) return;
              event.preventDefault();
              go('matchdays', route.tab === 'matchdays' ? route.date : null);
            }}
          >
            Football Desk
          </a>
          <p className="updated">{latestStamp()}</p>
        </div>
        <nav className="tabs" aria-label="Sections">
          {TABS.map((item) =>
            instant ? (
              <button
                key={item.id}
                type="button"
                aria-current={route.tab === item.id ? 'page' : undefined}
                onClick={() => go(item.id, item.id === 'matchdays' || item.id === 'basketball' ? route.date : undefined)}
              >
                {item.label}
              </button>
            ) : (
              <a key={item.id} href={pageHref(item.href)} aria-current={route.tab === item.id ? 'page' : undefined}>
                {item.label}
              </a>
            ),
          )}
        </nav>
        {route.tab === 'matchdays' ? <MatchdayIntro days={matchday.days} selected={matchday.selected} onSelectDay={selectDay} /> : null}
        {route.tab === 'basketball' ? <BasketballIntro selected={basketball.selected} onSelectDay={selectHockeyDay} /> : null}
        {route.tab === 'lessons' ? <LessonsIntro /> : null}
        {route.tab === 'method' ? <MethodIntro /> : null}
        {route.tab === 'missing' ? <NotFoundIntro /> : null}
      </header>
      <main id="content" tabIndex={-1} className="sheet">
        {route.tab === 'matchdays' ? <MatchdayBody selected={matchday.selected} slips={matchday.slips} /> : null}
        {route.tab === 'basketball' ? <BasketballBody selected={basketball.selected} /> : null}
        {route.tab === 'lessons' ? <LessonsPage /> : null}
        {route.tab === 'method' ? <MethodPage /> : null}
        {route.tab === 'missing' ? <NotFoundPage /> : null}
      </main>
      <footer>
        <span>Statistical tracking of published slips. Not betting advice. Nothing on this site places a stake.</span>
        <span>The counted strike rate is won divided by won plus lost. Voids and unverified legs are left out.</span>
        <span>Basketball and Ice Hockey accas are listed separately and stay out of the Football Desk counted strike rate.</span>
      </footer>
    </div>
  );
}
