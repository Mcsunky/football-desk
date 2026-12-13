import type { ReactNode } from 'react';
import { pageHref } from '../lib/format';

const NAV = [
  { id: 'ledger', file: 'index.html', label: 'Ledger' },
  { id: 'history', file: 'history.html', label: 'Slips' },
  { id: 'lessons', file: 'lessons.html', label: 'Lessons' },
  { id: 'method', file: 'method.html', label: 'Method' },
];

export function Shell({ page, children }: { page: string; children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="mast">
        <div className="wrap mast-inner">
          <a className="brand" href={pageHref('index.html')}>
            Football Desk
          </a>
          <nav className="nav" aria-label="Pages">
            {NAV.map((item) => (
              <a key={item.id} href={pageHref(item.file)} aria-current={page === item.id ? 'page' : undefined}>
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main id="content" tabIndex={-1}>
        {children}
      </main>
      <footer className="footer">
        <div className="wrap">
          <p>Statistical tracking of published slips. Not betting advice. Nothing on this site places a stake.</p>
          <p>The counted strike rate is won divided by won plus lost. Voids and unverified legs are left out.</p>
        </div>
      </footer>
    </>
  );
}
