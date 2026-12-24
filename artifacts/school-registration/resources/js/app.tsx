import { createRoot } from 'react-dom/client';
import App from './App';
import '../css/app.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('The Laravel page is missing the React root element.');
}

createRoot(root).render(<App />);
