import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// The one typeface: Avenir Next LT Pro, self-hosted from public/fonts/ —
// the same fonts.css as the current site. Must be imported first so its
// @font-face rules exist before anything else.
import './styles/fonts.css';

import './styles/tokens.css';
import './styles/base.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
