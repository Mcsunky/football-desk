import type { DeskId, Outcome, Slip, SlipType } from './types';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parts(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return { year, month, day, weekday: utc.getUTCDay() };
}

export function longDate(iso: string): string {
  const { year, month, day, weekday } = parts(iso);
  return `${WEEKDAYS[weekday]} ${day} ${MONTHS[month - 1]} ${year}`;
}

export function headingDate(iso: string): string {
  const { month, day, weekday } = parts(iso);
  return `${WEEKDAYS[weekday]} ${day} ${MONTHS[month - 1]}`;
}

export function updatedLine(stamp: string | null): string {
  if (!stamp) return 'Audit time not recorded';
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{1,2}:\d{2}))?(?:\s+(.+))?$/.exec(stamp.trim());
  if (!match) return `Updated ${stamp}`;
  const day = Number(match[3]);
  const month = MONTHS_SHORT[Number(match[2]) - 1];
  const time = match[4] ? ` · ${match[4]}` : '';
  const zone = match[5] ? ` ${match[5]}` : '';
  return `Updated ${day} ${month}${time}${zone}`;
}

export function shortDate(iso: string): string {
  const { year, month, day, weekday } = parts(iso);
  return `${WEEKDAYS_SHORT[weekday]} ${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

export function rangeLabel(from: string | null, to: string | null): string {
  if (!from || !to) return 'No audited days';
  if (from === to) return longDate(from);
  const start = parts(from);
  const end = parts(to);
  if (start.year === end.year && start.month === end.month) {
    return `${start.day} to ${end.day} ${MONTHS_SHORT[start.month - 1]} ${start.year}`;
  }
  if (start.year === end.year) {
    return `${start.day} ${MONTHS_SHORT[start.month - 1]} to ${end.day} ${MONTHS_SHORT[end.month - 1]} ${start.year}`;
  }
  return `${shortDate(from)} to ${shortDate(to)}`;
}

export function formatPct(value: number | null): string {
  if (value == null) return 'No settled legs';
  return `${value.toFixed(1)}%`;
}

export function formatOdds(value: number | null): string {
  if (value == null) return 'Not recorded';
  return value.toFixed(2);
}

export function formatRecord(row: {
  won: number;
  lost: number;
  void: number;
  pending?: number;
  unverified?: number;
}): string {
  const items = [`${row.won} won`, `${row.lost} lost`];
  if (row.void) items.push(`${row.void} void`);
  if (row.pending) items.push(`${row.pending} pending`);
  if (row.unverified) items.push(`${row.unverified} unverified`);
  return items.join(', ');
}

export function outcomeLabel(outcome: Outcome): string {
  if (outcome === 'won') return 'Won';
  if (outcome === 'lost') return 'Lost';
  if (outcome === 'void') return 'Void';
  if (outcome === 'pending') return 'Pending';
  return 'Unverified';
}

export function sourceLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    if (host.includes('espn.')) return 'ESPN';
    if (host.includes('flashscore.')) return 'Flashscore';
    if (host.includes('bbc.')) return 'BBC';
    if (host.endsWith('uefa.com')) return 'UEFA';
    if (host.includes('sofascore.')) return 'SofaScore';
    return host;
  } catch {
    return 'Source';
  }
}

export function pageHref(file: string, query?: Record<string, string>, hash?: string): string {
  const params = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value) params.set(key, value);
    }
  }
  const search = params.toString();
  // Sibling HTML files, so the link stays on the host path (GitHub project pages included).
  return `${file}${search ? `?${search}` : ''}${hash ? `#${hash}` : ''}`;
}

export function deskName(id: DeskId): string {
  return id === 'D' ? 'Football Desk' : 'Football Tips';
}

const SLIP_RANK: Record<SlipType, number> = {
  slate: 0,
  safest4: 1,
  medium: 2,
  mega: 3,
  joint_mid_mega: 4,
  ht_x_7: 5,
  first7: 6,
  'correct-score': 7,
};

export function compareSlips(a: Slip, b: Slip): number {
  const byType = SLIP_RANK[a.type] - SLIP_RANK[b.type];
  if (byType !== 0) return byType;
  const aSide = a.status === 'Superseded' || a.status === 'Replaced' ? 1 : 0;
  const bSide = b.status === 'Superseded' || b.status === 'Replaced' ? 1 : 0;
  if (aSide !== bSide) return aSide - bSide;
  return a.label.localeCompare(b.label) || (a.code || '').localeCompare(b.code || '');
}

export function dayCountLabel(days: number): string {
  return days === 1 ? '1 audited day' : `${days} audited days`;
}

export function pillDate(iso: string): string {
  const { month, day, weekday } = parts(iso);
  return `${WEEKDAYS_SHORT[weekday]} ${day} ${MONTHS_SHORT[month - 1]}`;
}

export function deskRole(id: DeskId): string {
  return id === 'D' ? '6-Seat' : 'Baseline';
}

export function deskStrip(row: { won: number; lost: number; void: number }, days: number): string {
  const span = days === 1 ? '1 day' : `${days} days`;
  return `${row.won}W · ${row.lost}L · ${row.void}V · ${span}`;
}

export function slipBits(row: { won: number; lost: number; void: number; pending: number; unverified: number }): string {
  const bits = [`${row.won}W`, `${row.lost}L`];
  if (row.void) bits.push(`${row.void}V`);
  if (row.pending) bits.push(`${row.pending} pending`);
  if (row.unverified) bits.push(`${row.unverified} unverified`);
  return bits.join(' · ');
}
