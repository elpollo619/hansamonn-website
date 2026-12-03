#!/usr/bin/env node
/**
 * Runs after `vite build`: writes dist/<address>/index.html for every page in
 * scripts/route-meta.json, each with that page's title, description, preview image and
 * canonical address in the HTML itself. Link previews (WhatsApp, LinkedIn, Facebook) and
 * search engines that do not run JavaScript read only this; in the browser the page sets the
 * same tags again (react-helmet replaces the ones marked data-react-helmet).
 *
 * dist/app.html is the page Vercel sends for every other address (vercel.json): the home
 * page's texts without a canonical address. Refresh route-meta.json with `npm run meta:capture`.
 *
 * Each page's HTML also asks right away for the page's own code (modulepreload, from Vite's
 * manifest, which is deleted afterwards), which the browser would otherwise find only after
 * the main script has run: the content shows about 0.1 to 0.6 s sooner on a slow phone.
 * Preloading the top picture or the font as well made pages slower in the same test.
 * A short script also starts loading the visitor's language file (French, Italian, …) at once,
 * instead of after the main script: German visitors skip it.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(__dirname, '../dist');
const SITE = 'https://www.hansamonn.ch';
const DEFAULT_IMAGE = '/images/ns-hotel/aussen.jpg';
// WhatsApp leaves out preview images above roughly 300 KB: larger pictures use a smaller
// copy in /images/vorschau/ (e.g. /images/muri/titel.jpg -> /images/vorschau/muri-titel.jpg)
const MAX_PREVIEW_BYTES = 300 * 1024;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const abs = (url) => new URL(url, SITE).href;
const tag = (name, attrs) => `<${name} ${Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')} data-react-helmet="true">`;

function previewImage(image) {
  if (!image || !existsSync(join(DIST, image))) return DEFAULT_IMAGE;
  if (statSync(join(DIST, image)).size <= MAX_PREVIEW_BYTES) return image;
  const small = `/images/vorschau/${image.replace(/^\/images\//, '').replace(/\//g, '-')}`;
  return existsSync(join(DIST, small)) ? small : DEFAULT_IMAGE;
}

// Vite's manifest: source file -> built file and the chunks it imports
const MANIFEST = join(DIST, '.vite/manifest.json');
const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
const entry = Object.values(manifest).find((c) => c.isEntry);
const inEntry = new Set();
(function walk(keys) { for (const k of keys || []) if (!inEntry.has(k)) { inEntry.add(k); walk(manifest[k]?.imports); } })(entry?.imports);

/** The built files of a page module and the chunks it needs that the main script does not load */
function pageFiles(name) {
  const files = [];
  const seen = new Set();
  (function walk(key) {
    const chunk = manifest[key];
    if (!chunk || seen.has(key) || inEntry.has(key) || chunk.isEntry) return;
    seen.add(key);
    files.push(`/${chunk.file}`);
    (chunk.imports || []).forEach(walk);
  })(`src/pages/${name}.jsx`);
  return files;
}

// The language files (vite.config.js: one chunk per language), by language code
const langFiles = Object.fromEntries(Object.values(manifest)
  .filter((c) => /^lang-[a-z]{2}$/.test(c.name || ''))
  .map((c) => [c.name.slice(5), `/${c.file}`]));
// Same choice as detectDefaultLang() in src/i18n/index.jsx: the saved language, else the browser's
const langPreload = Object.keys(langFiles).length
  ? `<script>(function(){var f=${JSON.stringify(langFiles)},l;try{l=localStorage.getItem('ha_lang')}catch(e){}` +
    `if(l!=='de'&&!f[l])l=(navigator.language||'').slice(0,2).toLowerCase();` +
    `if(f[l]){var k=document.createElement('link');k.rel='modulepreload';k.crossOrigin='';k.href=f[l];document.head.appendChild(k)}})()</script>`
  : '';

const preloads = (m) => (m.pages || []).flatMap(pageFiles).map((href) => `<link rel="modulepreload" crossorigin href="${esc(href)}">`);

function head(route, m, { canonical }) {
  const url = `${SITE}${route}`;
  const image = previewImage(m.image);
  return [
    langPreload,
    ...preloads(m),
    m.description && tag('meta', { name: 'description', content: m.description }),
    tag('meta', { property: 'og:type', content: 'website' }),
    tag('meta', { property: 'og:site_name', content: 'Hans Amonn AG' }),
    tag('meta', { property: 'og:title', content: m.ogTitle || m.title }),
    (m.ogDescription || m.description) && tag('meta', { property: 'og:description', content: m.ogDescription || m.description }),
    tag('meta', { property: 'og:image', content: abs(image) }),
    canonical && tag('meta', { property: 'og:url', content: url }),
    tag('meta', { name: 'twitter:card', content: 'summary_large_image' }),
    canonical && tag('link', { rel: 'canonical', href: url }),
  ].filter(Boolean).join('\n\t\t');
}

function render(template, route, m, opts) {
  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(m.title)}</title>`)
    .replace('</head>', `\t${head(route, m, opts)}\n\t</head>`);
}

const APP = join(DIST, 'app.html');
const template = readFileSync(join(DIST, 'index.html'), 'utf8');
try {
  const metaFile = resolve(__dirname, 'route-meta.json');
  if (!existsSync(metaFile)) throw new Error('scripts/route-meta.json is missing');
  const meta = JSON.parse(readFileSync(metaFile, 'utf8'));
  if (template.includes('data-react-helmet')) throw new Error('dist/index.html already has page tags: run vite build first');

  let count = 0;
  for (const [route, m] of Object.entries(meta)) {
    const dir = join(DIST, route);
    if (!dir.startsWith(DIST)) continue;
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), render(template, route, m, { canonical: true }));
    count++;
  }
  // Every other address (a listing, a news post, an old link): home texts, no canonical
  // address and no preload of the home page's code
  if (meta['/']) writeFileSync(APP, render(template, '/', { ...meta['/'], pages: [] }, { canonical: false }));
  console.log(`prerender-head: ${count} pages with their own title, description, preview image and preloads`);
} catch (err) {
  // A missing preview must never stop a deployment
  console.warn(`prerender-head skipped: ${err.message}`);
} finally {
  if (!existsSync(APP)) writeFileSync(APP, template);
  rmSync(join(DIST, '.vite'), { recursive: true, force: true });
}
