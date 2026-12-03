#!/usr/bin/env node
/**
 * Generates public/sitemap.xml: the fixed pages plus every project, team member and
 * service page, read from the website's own data files so new entries are listed
 * automatically. Runs before every build (npm run build) and on its own:
 *   npm run sitemap
 *
 * Personal pages (Vergleich, Favoriten) and the admin area are not listed.
 */

import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASE_URL = 'https://www.hansamonn.ch';
const src = (p) => readFileSync(resolve(__dirname, '../src', p), 'utf8');

const STATIC_ROUTES = [
  { path: '/',                         priority: '1.0', changefreq: 'weekly'  },
  { path: '/immobilien',               priority: '0.9', changefreq: 'weekly'  },
  { path: '/immobilien/vermietung',    priority: '0.9', changefreq: 'weekly'  },
  { path: '/immobilien/long-stay',     priority: '0.9', changefreq: 'weekly'  },
  { path: '/immobilien/short-stay',    priority: '0.8', changefreq: 'weekly'  },
  { path: '/immobilien/apartments',    priority: '0.7', changefreq: 'weekly'  },
  { path: '/immobilien/verkauf',       priority: '0.7', changefreq: 'weekly'  },
  { path: '/immobilien/anfrage',       priority: '0.7', changefreq: 'monthly' },
  { path: '/ns-hotel',                 priority: '0.9', changefreq: 'weekly'  },
  { path: '/immobilien/casa-reto',     priority: '0.9', changefreq: 'weekly'  },
  { path: '/immobilien/kerzers-ls',    priority: '0.8', changefreq: 'weekly'  },
  { path: '/immobilien/munchenbuchsee-ls', priority: '0.8', changefreq: 'weekly' },
  { path: '/immobilien/muri-ls',       priority: '0.8', changefreq: 'weekly'  },
  { path: '/architektur',              priority: '0.8', changefreq: 'monthly' },
  { path: '/leistungen',               priority: '0.7', changefreq: 'monthly' },
  { path: '/projekte',                 priority: '0.8', changefreq: 'monthly' },
  { path: '/uber-uns',                 priority: '0.7', changefreq: 'monthly' },
  { path: '/team',                     priority: '0.6', changefreq: 'monthly' },
  { path: '/kontakt',                  priority: '0.8', changefreq: 'monthly' },
  { path: '/termin',                   priority: '0.7', changefreq: 'monthly' },
  { path: '/faq',                      priority: '0.6', changefreq: 'monthly' },
  { path: '/neuigkeiten',              priority: '0.6', changefreq: 'weekly'  },
  { path: '/karte',                    priority: '0.5', changefreq: 'monthly' },
  { path: '/preisrechner',             priority: '0.5', changefreq: 'monthly' },
  { path: '/hyporechner',              priority: '0.5', changefreq: 'monthly' },
  { path: '/impressum',                priority: '0.3', changefreq: 'yearly'  },
  { path: '/datenschutz',              priority: '0.3', changefreq: 'yearly'  },
  { path: '/agb',                      priority: '0.3', changefreq: 'yearly'  },
  { path: '/cookies',                  priority: '0.2', changefreq: 'yearly'  },
  { path: '/stornierung',              priority: '0.3', changefreq: 'yearly'  },
];

// Detail pages, taken from the data the pages themselves use
const projectIds = [...src('components/ProjectData.js').matchAll(/^ {4}id: (\d+),/gm)].map((m) => m[1]);
const teamSlugs = [...src('components/TeamData.js').matchAll(/^ {4}slug: '([^']+)'/gm)].map((m) => m[1]);
const serviceSlugs = [...src('components/servicesData.js').matchAll(/^ {4}slug: '([^']+)'/gm)].map((m) => m[1]);

const detail = [
  ...projectIds.map((id) => ({ path: `/projekte/${id}`, priority: '0.7', changefreq: 'monthly' })),
  ...serviceSlugs.map((s) => ({ path: `/leistungen/${s}`, priority: '0.6', changefreq: 'monthly' })),
  ...teamSlugs.map((s) => ({ path: `/team/${s}`, priority: '0.4', changefreq: 'yearly' })),
];

const line = (r) => `  <url><loc>${BASE_URL}${r.path}</loc><changefreq>${r.changefreq}</changefreq><priority>${r.priority}</priority></url>`;

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${STATIC_ROUTES.map(line).join('\n')}
${detail.map(line).join('\n')}
</urlset>
`;

const outPath = resolve(__dirname, '../public/sitemap.xml');
writeFileSync(outPath, xml, 'utf8');
console.log(`sitemap.xml: ${STATIC_ROUTES.length + detail.length} URLs (${projectIds.length} projects, ${serviceSlugs.length} services, ${teamSlugs.length} team)`);
