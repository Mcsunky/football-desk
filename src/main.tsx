import { hydrateRoot } from 'react-dom/client';
import { Shell } from './components/Shell';
import { HistoryPage } from './pages/History';
import { LedgerPage } from './pages/Ledger';
import { LessonsPage } from './pages/Lessons';
import { MethodPage } from './pages/Method';
import { NotFoundPage } from './pages/NotFound';
import './styles.css';

const pages = {
  ledger: LedgerPage,
  history: HistoryPage,
  lessons: LessonsPage,
  method: MethodPage,
  missing: NotFoundPage,
};

const page = document.body.dataset.page || 'missing';
const Page = pages[page as keyof typeof pages] ?? NotFoundPage;
const root = document.getElementById('root');

if (root) {
  hydrateRoot(
    root,
    <Shell page={page}>
      <Page />
    </Shell>,
  );
}
