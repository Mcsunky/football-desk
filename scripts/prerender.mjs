import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const serverUrl = pathToFileURL(join(root, 'dist-ssr/entry-server.js')).href;
const server = await import(`${serverUrl}?ts=${Date.now()}`);

const dist = join(root, 'dist');

const pages = [
  ['index.html', 'ledger', '67.9%', '68.1%', 'LVBY5R'],
  ['history.html', 'history', 'Hertha Berlin', 'ESPN', 'Safest 4'],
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
