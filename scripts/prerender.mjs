import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const serverUrl = pathToFileURL(join(root, 'dist-ssr/entry-server.js')).href;
const server = await import(`${serverUrl}?ts=${Date.now()}`);

const dist = join(root, 'dist');

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dateParts(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { year, month, day, weekday };
}

function headingDate(iso) {
  const { month, day, weekday } = dateParts(iso);
  return `${WEEKDAYS[weekday]} ${day} ${MONTHS[month - 1]}`;
}

function dayPill(entry) {
  const { month, day, weekday } = dateParts(entry.date);
  const pill = `${WEEKDAYS_SHORT[weekday]} ${day} ${MONTHS_SHORT[month - 1]}`;
  return entry.desk === 'D' ? `${pill} · 6-Seat` : pill;
}

const ledger = JSON.parse(readFileSync(join(root, 'src/data/ledger.json'), 'utf8'));
const deskDays = ledger.days.filter((day) => day.desk === 'D').sort((a, b) => b.date.localeCompare(a.date));
if (deskDays.length === 0) throw new Error('No Football Desk days in the ledger');
const latest = deskDays[0];
const latestCode = ledger.slips.find((slip) => slip.date === latest.date && slip.desk === 'D' && slip.countsInTotal && slip.code);
if (!latestCode) throw new Error(`Latest desk day ${latest.date} has no counted booking code`);

// Needles follow the ledger, so a new day file does not require an edit here.
// 68.1% is the locked Football Tips baseline, shown on every matchday page.
const hockeyDays = [...(ledger.basketballHockey || [])].sort((a, b) => b.date.localeCompare(a.date));
const latestHockey = hockeyDays[0] || null;
const hockeyNeedles = latestHockey
  ? [headingDate(latestHockey.date), ...latestHockey.accas.map((acca) => acca.code), latestHockey.notes].filter(Boolean)
  : [];
const matchdayNeedles = [headingDate(latest.date), latestCode.code, '68.1%', ...deskDays.map(dayPill), ...((ledger.basketballHockey || []).some((day) => day.date === latest.date) ? latestHockey.accas.map((acca) => acca.code) : [])];

const pages = [
  ['index.html', 'ledger', ...matchdayNeedles],
  ['history.html', 'history', ...matchdayNeedles],
  ['basketball.html', 'basketball', 'Basketball & Ice Hockey', 'Football Desk counted strike rate', ...hockeyNeedles],
  ['lessons.html', 'lessons', 'Home wins were the strong part', 'Goals markets carried Day 1', 'Correct scores'],
  ['method.html', 'method', '30%', 'Seat 6', 'No Arsenal'],
  ['404.html', 'missing', 'not on the ledger', 'performance ledger', 'Football Desk'],
];

for (const [file, page, ...needles] of pages) {
  const path = join(dist, file);
  let html = readFileSync(path, 'utf8');
  const rendered = server.render(page);
  if (!/<div id="root">\s*<\/div>/.test(html)) throw new Error(`No root placeholder in ${file}`);
  html = html.replace(/<div id="root">\s*<\/div>/, `<div id="root">${rendered}</div>`);
  for (const needle of needles) {
    if (!html.includes(needle)) throw new Error(`${file} is missing "${needle}"`);
  }
  writeFileSync(path, html);
  console.log(`Prerendered ${file} (${rendered.length} chars)`);
}
