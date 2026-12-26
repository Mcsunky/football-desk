export type Tab = 'matchdays' | 'basketball' | 'lessons' | 'method';

export type DeskFilter = 'all' | 'D' | 'B';

export function initialTab(page: string): Tab | 'missing' {
  if (page === 'lessons') return 'lessons';
  if (page === 'method') return 'method';
  if (page === 'basketball') return 'basketball';
  if (page === 'missing') return 'missing';
  return 'matchdays';
}

export type RouteState = {
  tab: Tab | 'missing';
  date: string | null;
  desk: DeskFilter | null;
  slip: string | null;
};

export function readRoute(page: string, href: string): RouteState {
  const url = new URL(href, 'https://desk.local');
  const hash = decodeURIComponent(url.hash.replace(/^#/, ''));
  let tab = initialTab(page);
  let date: string | null = null;
  let slip: string | null = null;

  if (hash === 'lessons' || hash === 'method' || hash === 'matchdays' || hash === 'basketball') {
    tab = hash;
  } else {
    const hockeyDay = /^b(\d{4}-\d{2}-\d{2})$/.exec(hash);
    const day = /^d(\d{4}-\d{2}-\d{2})$/.exec(hash);
    if (hockeyDay) {
      tab = 'basketball';
      date = hockeyDay[1];
    } else if (day) {
      tab = 'matchdays';
      date = day[1];
    } else {
      const hockeySlip = /^(\d{4}-\d{2}-\d{2}):(?:basketball_acca|ice_hockey_acca|combined_best_of_both):/.exec(hash);
      const slipMatch = /^(\d{4}-\d{2}-\d{2}):/.exec(hash);
      if (hockeySlip) {
        tab = 'basketball';
        date = hockeySlip[1];
        slip = hash;
      } else if (slipMatch) {
        tab = 'matchdays';
        date = slipMatch[1];
        slip = hash;
      }
    }
  }

  if (initialTab(page) === 'missing' && hash === '') tab = 'missing';

  if (!date) {
    const queryDate = url.searchParams.get('date');
    if (queryDate && /^\d{4}-\d{2}-\d{2}$/.test(queryDate)) date = queryDate;
  }

  const deskParam = url.searchParams.get('desk');
  const desk: DeskFilter | null = deskParam === 'all' || deskParam === 'D' || deskParam === 'B' ? deskParam : null;

  return { tab, date, desk, slip };
}
