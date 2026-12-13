import { useCallback, useEffect, useState } from 'react';
import { pageHref } from '../lib/format';
import { ledger } from '../lib/ledger';
import { initialTab, readRoute, type DeskFilter, type Tab } from '../lib/route';
import { LessonsPage } from '../pages/Lessons';
import { Matchdays } from '../pages/Matchdays';
import { MethodPage } from '../pages/Method';
import { NotFoundPage } from '../pages/NotFound';

const TABS: { id: Tab; label: string; href: string }[] = [
  { id: 'matchdays', label: 'Matchdays', href: 'index.html' },
  { id: 'lessons', label: `Lessons (${ledger.lessons.length})`, href: 'lessons.html' },
  { id: 'method', label: '6-Seat Method', href: 'method.html' },
];

function latestStamp(): string {
  const ordered = [...ledger.days].sort((a, b) => b.date.localeCompare(a.date));
  const stamp = ordered.find((day) => day.auditedAt)?.auditedAt;
  return stamp ? `Updated ${stamp}` : 'Audit time not recorded';
}

export function App({ page }: { page: string }) {
  const instant = page !== 'missing';
  const [route, setRoute] = useState<{ tab: Tab | 'missing'; date: string | null; slip: string | null }>({
    tab: initialTab(page),
    date: null,
    slip: null,
  });
  const [filter, setFilter] = useState<DeskFilter>('all');

  useEffect(() => {
    const apply = () => {
      const next = readRoute(page, window.location.href);
      setRoute({ tab: next.tab, date: next.date, slip: next.slip });
      if (next.desk) setFilter(next.desk);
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
      lessons: 'Lessons — Football Desk',
      method: '6-Seat Method — Football Desk',
      missing: 'Page not on the ledger — Football Desk',
    };
    document.title = titles[route.tab];
  }, [route.tab]);

  useEffect(() => {
    if (route.slip && route.tab === 'matchdays') {
      document.getElementById(route.slip)?.scrollIntoView({ block: 'start' });
      return;
    }
    window.scrollTo(0, 0);
  }, [route.tab, route.slip]);

  const go = useCallback((tab: Tab, day?: string | null) => {
    const url = new URL(window.location.href);
    for (const key of ['date', 'desk', 'type', 'market', 'q']) url.searchParams.delete(key);
    const nextDay = day === undefined ? null : day;
    url.hash = tab === 'matchdays' ? (nextDay ? `d${nextDay}` : 'matchdays') : tab;
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) window.history.pushState(null, '', nextUrl);
    setRoute((prev) => ({
      tab,
      date: tab === 'matchdays' ? nextDay : prev.date,
      slip: null,
    }));
  }, []);

  const selectDay = useCallback((iso: string) => go('matchdays', iso), [go]);

  function onFilter(next: DeskFilter) {
    setFilter(next);
    const url = new URL(window.location.href);
    if (url.searchParams.has('desk')) {
      url.searchParams.delete('desk');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }

  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="mast">
        <div className="mast-inner">
          <div className="mast-top">
            <a
              className="brand"
              href={pageHref('index.html')}
              onClick={(event) => {
                if (!instant) return;
                event.preventDefault();
                go('matchdays', route.date);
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
                  onClick={() => go(item.id, item.id === 'matchdays' ? route.date : undefined)}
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
        </div>
      </header>
      <main id="content" tabIndex={-1} className="column">
        {route.tab === 'matchdays' ? <Matchdays date={route.date} filter={filter} onFilter={onFilter} onSelectDay={selectDay} /> : null}
        {route.tab === 'lessons' ? <LessonsPage /> : null}
        {route.tab === 'method' ? <MethodPage /> : null}
        {route.tab === 'missing' ? <NotFoundPage /> : null}
      </main>
      <footer className="footer">
        <p>Statistical tracking of published slips. Not betting advice. Nothing on this site places a stake.</p>
        <p>The counted strike rate is won divided by won plus lost. Voids and unverified legs are left out.</p>
      </footer>
    </>
  );
}
