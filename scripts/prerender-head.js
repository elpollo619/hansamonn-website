#!/usr/bin/env node
/**
 * Runs after `vite build`: writes dist/<address>/index.html for every page in
 * scripts/route-meta.json, each with that page's title, description, preview image and
 * canonical address in the HTML itself. Link previews (WhatsApp, LinkedIn, Facebook) and
 * search engines that do not run JavaScript read only this; in the browser the page sets the
 * same tags again (react-helmet replaces the ones marked data-react-helmet).
 *
 * dist/index.html, which Vercel also sends for every other address, gets the home page's
 * text without a canonical address. Refresh route-meta.json with `npm run meta:capture`.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'fs';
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

function head(route, m, { canonical }) {
  const url = `${SITE}${route}`;
  const image = previewImage(m.image);
  return [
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

try {
  const metaFile = resolve(__dirname, 'route-meta.json');
  if (!existsSync(metaFile)) throw new Error('scripts/route-meta.json is missing');
  const meta = JSON.parse(readFileSync(metaFile, 'utf8'));
  const template = readFileSync(join(DIST, 'index.html'), 'utf8');
  if (template.includes('data-react-helmet')) throw new Error('dist/index.html already has page tags: run vite build first');

  let count = 0;
  for (const [route, m] of Object.entries(meta)) {
    if (route === '/') continue;
    const dir = join(DIST, route);
    if (!dir.startsWith(DIST)) continue;
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), render(template, route, m, { canonical: true }));
    count++;
  }
  // Home page and the fallback for every other address: home texts, no canonical address
  if (meta['/']) writeFileSync(join(DIST, 'index.html'), render(template, '/', meta['/'], { canonical: false }));
  console.log(`prerender-head: ${count + (meta['/'] ? 1 : 0)} pages with their own title, description and preview image`);
} catch (err) {
  // A missing preview must never stop a deployment
  console.warn(`prerender-head skipped: ${err.message}`);
}
