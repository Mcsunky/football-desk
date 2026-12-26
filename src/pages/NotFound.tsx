import { pageHref } from '../lib/format';

export function NotFoundIntro() {
  return (
    <>
      <h1>This page is not on the ledger.</h1>
      <p className="kick">The address does not match the ledger, the slips, Basketball & Ice Hockey, the lessons or the method.</p>
    </>
  );
}

export function NotFoundPage() {
  return (
    <p>
      <a className="back" href={pageHref('index.html')}>
        Back to the performance ledger
      </a>
    </p>
  );
}
