import { renderToString } from 'react-dom/server';
import { Shell } from './components/Shell';
import { HistoryPage } from './pages/History';
import { LedgerPage } from './pages/Ledger';
import { LessonsPage } from './pages/Lessons';
import { MethodPage } from './pages/Method';
import { NotFoundPage } from './pages/NotFound';

const pages = {
  ledger: LedgerPage,
  history: HistoryPage,
  lessons: LessonsPage,
  method: MethodPage,
  missing: NotFoundPage,
};

export function render(page: string) {
  const Page = pages[page as keyof typeof pages] ?? NotFoundPage;
  return renderToString(
    <Shell page={page}>
      <Page />
    </Shell>,
  );
}
