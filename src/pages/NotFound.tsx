import { pageHref } from '../lib/format';

export function NotFoundPage() {
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>This page is not on the <span className="hl">ledger</span>.</h1>
        <p className="lede">The address does not match the ledger, the slips, the lessons or the method.</p>
        <p>
          <a className="back" href={pageHref('index.html')}>
            Back to the performance ledger
          </a>
        </p>
      </header>
    </div>
  );
}
