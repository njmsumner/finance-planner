import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import './tokens.css';
import './index.css';
import App from './App';

const ROOT_ELEMENT_ID = 'root';
const MISSING_ROOT_ERROR = 'Missing application root element';
const INVALID_BASE_URL_ERROR = 'Application base URL must be a string';
const baseUrl = import.meta.env.BASE_URL;

if (typeof baseUrl !== 'string') {
  throw new Error(INVALID_BASE_URL_ERROR);
}

const rootElement = document.getElementById(ROOT_ELEMENT_ID);
if (!rootElement) throw new Error(MISSING_ROOT_ERROR);

createRoot(rootElement).render(
  <BrowserRouter basename={baseUrl.replace(/\/$/, '')}>
    <App />
  </BrowserRouter>,
);

