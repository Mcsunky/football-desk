import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = '/football-desk/';
const serverUrl = pathToFileURL(join(root, 'dist-ssr/entry-server.js')).href;
const server = await import(`${serverUrl}?ts=${Date.now()}`);

const dist = join(root, 'dist');
const assetDir = join(dist, 'assets');
const cssName = readdirSync(assetDir).find((name) => name.endsWith('.css'));
const css = cssName ? readFileSync(join(assetDir, cssName), 'utf8') : '';
const font = css.match(/newsreader[^)"']+\.woff2/);
const fontHref = font ? `${base}assets/${font[0].replace(/^\.\//, '')}` : null;

const pages = [
  ['index.html', 'ledger', '67.9%', '68.1%', 'LVBY5R'],
  ['history.html', 'history', 'Hertha Berlin', 'Flashscore', 'Safest 4'],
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
  if (fontHref) {
    html = html.replace(/href="[^"]*newsreader[^"]*"/, `href="${fontHref}"`);
  }
  for (const needle of needles) {
    if (!html.includes(needle)) throw new Error(`${file} is missing "${needle}"`);
  }
  writeFileSync(path, html);
  console.log(`Prerendered ${file} (${rendered.length} chars)`);
}
