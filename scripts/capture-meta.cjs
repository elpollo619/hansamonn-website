#!/usr/bin/env node
/**
 * Records the title, description and preview image that every public page sets for itself,
 * so the build can put them into that page's HTML (scripts/prerender-head.js). WhatsApp,
 * LinkedIn, Facebook and most search engines read only that HTML, not what the page sets
 * after it has loaded. It also notes the page's code module, which the HTML then asks for
 * right away (faster first view).
 *
 * Run it after changing a page title, a description, a project, a service or a team member:
 *   npm run build && npm run meta:capture && npm run build
 * It opens every address of the sitemap (plus the listings linked from /immobilien) in the
 * pre-installed Chromium, with the database switched off so the website's own data is used,
 * and writes scripts/route-meta.json.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(__dirname, 'route-meta.json');
const SITE = 'https://www.hansamonn.ch';
// Personal photos are not used as a page's preview image
const NO_PREVIEW = /\/images\/team\//;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };

/** dist/ with the website's fallback to index.html, like on Vercel */
function serve() {
  const server = http.createServer((req, res) => {
    const clean = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(DIST, clean);
    if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) file = path.join(DIST, fs.existsSync(path.join(DIST, 'app.html')) ? 'app.html' : 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function main() {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/ is missing: run npm run build first');
  const sitemap = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf8');
  const queue = [...sitemap.matchAll(/<loc>https:\/\/www\.hansamonn\.ch([^<]*)<\/loc>/g)].map((m) => m[1] || '/');

  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ locale: 'de-CH', viewport: { width: 1280, height: 900 } });
  await context.route(/supabase\.co|googletagmanager|google-analytics/, (r) => r.abort());

  const meta = {};
  const seen = new Set(queue);
  for (let i = 0; i < queue.length; i++) {
    const route = queue[i];
    const page = await context.newPage();
    try {
      await page.goto(base + route, { waitUntil: 'networkidle', timeout: 30_000 });
      await page.waitForTimeout(400);
      // Page modules (src/pages/<Name>.jsx become assets/<Name>-<hash>.js)
      const pages = await page.evaluate(() => [...new Set(performance.getEntriesByType('resource')
        .map((e) => new URL(e.name).pathname.match(/^\/assets\/([A-Za-z]+Page)-[\w-]+\.js$/)?.[1])
        .filter(Boolean))]);
      const found = await page.evaluate(() => {
        const attr = (sel, a = 'content') => document.head.querySelector(sel)?.getAttribute(a) || '';
        // The first large picture at the top of the page: a photo or a background image
        const hero = [...document.querySelectorAll('main *')]
          .filter((el) => { const r = el.getBoundingClientRect(); return r.width >= 500 && r.height >= 200 && r.top < 1000; })
          .map((el) => {
            if (el.tagName === 'IMG') return el.currentSrc || el.src;
            const bg = getComputedStyle(el).backgroundImage.match(/url\("?([^")]+)"?\)/);
            return bg ? bg[1] : '';
          })
          .map((src) => (src ? new URL(src, location.href).pathname : ''))
          .find((src) => src.startsWith('/images/'));
        return {
          path: location.pathname,
          title: document.title,
          description: attr('meta[name="description"]'),
          robots: attr('meta[name="robots"]'),
          ogTitle: attr('meta[property="og:title"]'),
          ogDescription: attr('meta[property="og:description"]'),
          ogImage: attr('meta[property="og:image"]'),
          hero: hero || '',
          links: [...document.querySelectorAll('a[href^="/immobilien/"]')].map((a) => new URL(a.href).pathname),
        };
      });
      if (found.path !== route) { console.log(`skip ${route} (moves to ${found.path})`); continue; }
      if (/noindex/.test(found.robots)) { console.log(`skip ${route} (noindex)`); continue; }
      const image = (found.ogImage && !NO_PREVIEW.test(found.ogImage) ? found.ogImage : '') || (!NO_PREVIEW.test(found.hero) ? found.hero : '');
      meta[route] = {
        title: found.title,
        description: found.description,
        ...(found.ogTitle && found.ogTitle !== found.title ? { ogTitle: found.ogTitle } : {}),
        ...(found.ogDescription && found.ogDescription !== found.description ? { ogDescription: found.ogDescription } : {}),
        ...(image ? { image: image.replace(SITE, '') } : {}),
        ...(pages.length ? { pages } : {}),
      };
      // Listings linked from the overview pages (e.g. a single apartment)
      for (const link of found.links) {
        const p = link.replace(/\/+$/, '');
        if (!seen.has(p) && /^\/immobilien\/[a-z0-9-]+$/.test(p)) { seen.add(p); queue.push(p); }
      }
      console.log(`${route}  ${found.title}`);
    } catch (err) {
      console.warn(`skip ${route}: ${err.message}`);
    } finally {
      await page.close();
    }
  }
  await browser.close();
  server.close();

  const sorted = Object.fromEntries(Object.keys(meta).sort().map((k) => [k, meta[k]]));
  fs.writeFileSync(OUT, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`\nroute-meta.json: ${Object.keys(sorted).length} pages`);
}

main().catch((err) => { console.error(err); process.exit(1); });
