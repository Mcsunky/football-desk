import { hydrateRoot } from 'react-dom/client';
import { App } from './components/App';
import './styles.css';

const page = document.body.dataset.page || 'missing';
const root = document.getElementById('root');

if (root) {
  hydrateRoot(root, <App page={page} />);
}
