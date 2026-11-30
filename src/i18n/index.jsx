import React, { createContext, useContext, useState, useCallback } from 'react';
import de from './de';

export const LANGUAGES = [
  { code: 'de', label: 'DE', flag: '🇩🇪', name: 'Deutsch' },
  { code: 'fr', label: 'FR', flag: '🇫🇷', name: 'Français' },
  { code: 'it', label: 'IT', flag: '🇮🇹', name: 'Italiano' },
  { code: 'en', label: 'EN', flag: '🇬🇧', name: 'English' },
  { code: 'es', label: 'ES', flag: '🇪🇸', name: 'Español' },
  { code: 'pt', label: 'PT', flag: '🇵🇹', name: 'Português' },
];

// German is always bundled (default and fallback); the other languages load on demand,
// so every visitor downloads only the language they read.
const translations = { de };
const LOADERS = {
  fr: () => import('./fr'),
  it: () => import('./it'),
  en: () => import('./en'),
  es: () => import('./es'),
  pt: () => import('./pt'),
};
const CODES = ['de', ...Object.keys(LOADERS)];

/** Loads a language (once). Resolves when its texts are available; falls back to German. */
export function loadLanguage(code) {
  if (translations[code] || !LOADERS[code]) return Promise.resolve();
  return LOADERS[code]()
    .then((m) => { translations[code] = m.default; })
    .catch(() => {});
}

const STORAGE_KEY = 'ha_lang';

/** Detect a sensible default from the browser locale */
export function detectDefaultLang() {
  let stored = null;
  try { stored = localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked */ }
  if (stored && CODES.includes(stored)) return stored;

  const browser = (navigator.language || navigator.userLanguage || '').toLowerCase();
  if (browser.startsWith('fr')) return 'fr';
  if (browser.startsWith('it')) return 'it';
  if (browser.startsWith('es')) return 'es';
  if (browser.startsWith('pt')) return 'pt';
  if (browser.startsWith('en')) return 'en';
  return 'de'; // Swiss default
}

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(detectDefaultLang);

  const switchLang = useCallback((code) => {
    if (!CODES.includes(code)) return;
    loadLanguage(code).then(() => {
      setLang(code);
      try { localStorage.setItem(STORAGE_KEY, code); } catch { /* storage blocked */ }
    });
  }, []);

  /** Resolves a dot-separated key, e.g. t('vermietung.card.rooms') */
  const t = useCallback(
    (key, vars = {}) => {
      const keys = key.split('.');
      let value = translations[lang];
      for (const k of keys) value = value?.[k];

      // Fallback to German
      if (value === undefined || value === null) {
        value = translations.de;
        for (const k of keys) value = value?.[k];
      }

      // Return arrays/objects as-is (e.g. t('footer.servicesList'), t('immobilien.vermietung.highlights'))
      if (Array.isArray(value) || (value !== null && typeof value === 'object')) return value;

      if (typeof value !== 'string') return key;

      // Variable interpolation: t('hello', { name: 'Reto' }) with "Hello {{name}}"
      return Object.entries(vars).reduce(
        (str, [k, v]) => str.replace(new RegExp(`{{${k}}}`, 'g'), v),
        value
      );
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, switchLang, t, languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useTranslation must be used inside <LanguageProvider>');
  return ctx;
};
