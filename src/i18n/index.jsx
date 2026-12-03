import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import de from './de';
import { normalizeText, textKey } from './textKey';

// In the order the office wants them offered: German first, then French, Italian, English,
// Portuguese and Spanish
export const LANGUAGES = [
  { code: 'de', label: 'DE', flag: '🇩🇪', name: 'Deutsch' },
  { code: 'fr', label: 'FR', flag: '🇫🇷', name: 'Français' },
  { code: 'it', label: 'IT', flag: '🇮🇹', name: 'Italiano' },
  { code: 'en', label: 'EN', flag: '🇬🇧', name: 'English' },
  { code: 'pt', label: 'PT', flag: '🇵🇹', name: 'Português' },
  { code: 'es', label: 'ES', flag: '🇪🇸', name: 'Español' },
];

/*
 * Two kinds of texts:
 * - t('vermietung.card.rooms'): named texts in ./de.js, ./fr.js, … (menu, footer, rental pages)
 * - tr('Unterkunft finden'): the German text written in the page itself. Its translations are
 *   in ./texts/<language>.json, keyed by that German text. A text without a translation stays
 *   German, so changing a German text never breaks a page; `npm run i18n` lists what is missing.
 *
 * German is always bundled (default and fallback); the other languages load on demand,
 * so every visitor downloads only the language they read.
 */
const translations = { de };
const phrases = {};
// virtual:i18n-texts/<language>: ./texts/<language>.json keyed by textKey(German text), see vite.config.js
const LOADERS = {
  fr: () => Promise.all([import('./fr'), import('virtual:i18n-texts/fr')]),
  it: () => Promise.all([import('./it'), import('virtual:i18n-texts/it')]),
  en: () => Promise.all([import('./en'), import('virtual:i18n-texts/en')]),
  pt: () => Promise.all([import('./pt'), import('virtual:i18n-texts/pt')]),
  es: () => Promise.all([import('./es'), import('virtual:i18n-texts/es')]),
};
const CODES = ['de', ...Object.keys(LOADERS)];

export { normalizeText };

/** Loads a language (once). Resolves when its texts are available; falls back to German. */
export function loadLanguage(code) {
  if (translations[code] || !LOADERS[code]) return Promise.resolve();
  return LOADERS[code]()
    .then(([named, texts]) => {
      phrases[code] = texts.default || {};
      translations[code] = named.default;
    })
    .catch(() => {});
}

// The same texts are looked up on every render
const keys = new Map();
const keyOf = (text) => {
  let key = keys.get(text);
  if (key === undefined) { key = textKey(text); keys.set(text, key); }
  return key;
};

const fill = (text, vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match)) : text;

/**
 * The text in the given language: tr-style lookup outside React (data helpers, page titles).
 * `vars` fill placeholders: translate('fr', 'Ab CHF {price} pro Monat', { price: 900 }).
 */
export function translate(lang, text, vars) {
  if (typeof text !== 'string' || !text) return text;
  if (typeof window !== 'undefined' && window.__trSeen) window.__trSeen.add(normalizeText(text));
  const hit = lang !== 'de' ? phrases[lang]?.[keyOf(text)] : undefined;
  return fill(hit || text, vars);
}

/**
 * Marks a German text where it is defined (a list at the top of a file), so `npm run i18n`
 * finds it; the place that shows it translates it with tr(): msg('Unterkunft finden').
 */
export const msg = (text) => text;

const STORAGE_KEY = 'ha_lang';

/** Detect a sensible default from the browser locale */
export function detectDefaultLang() {
  let stored = null;
  try { stored = localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked */ }
  if (stored && CODES.includes(stored)) return stored;

  const browser = (navigator.language || navigator.userLanguage || '').toLowerCase();
  if (browser.startsWith('fr')) return 'fr';
  if (browser.startsWith('it')) return 'it';
  if (browser.startsWith('en')) return 'en';
  if (browser.startsWith('pt')) return 'pt';
  if (browser.startsWith('es')) return 'es';
  return 'de'; // Swiss default
}

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(detectDefaultLang);

  // Screen readers, hyphenation and the browser's own translation offer follow this
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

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

  /** The German text in the visitor's language: tr('Unterkunft finden'), tr('Ab CHF {price}', { price }) */
  const tr = useCallback((text, vars) => translate(lang, text, vars), [lang]);

  return (
    <LanguageContext.Provider value={{ lang, switchLang, t, tr, languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useTranslation must be used inside <LanguageProvider>');
  return ctx;
};
