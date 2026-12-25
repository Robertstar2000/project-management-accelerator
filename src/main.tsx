import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { GlobalStyles } from './styles/GlobalStyles';
import App from './App';

// Inject GlobalStyles once outside React's render cycle so re-renders never re-parse 18KB of CSS
if (typeof document !== 'undefined' && !document.getElementById('mifeco-global-styles')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'mifeco-global-styles';
  styleEl.textContent = GlobalStyles;
  document.head.appendChild(styleEl);
}

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}