import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/App';
import { detectDefaultLang, loadLanguage } from '@/i18n';
import '@fontsource-variable/source-sans-3';
import '@fontsource-variable/source-code-pro';
import '@/index.css';

// Load the visitor's language first (German is already in the bundle), so the page never
// flashes German text before switching.
loadLanguage(detectDefaultLang()).then(() => {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
