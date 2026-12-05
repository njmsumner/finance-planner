import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import './tokens.css';
import './index.css';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing application root element');

createRoot(rootElement).render(
  <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
    <App />
  </BrowserRouter>,
);

