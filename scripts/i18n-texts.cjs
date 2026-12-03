#!/usr/bin/env node
/**
 * Lists the German texts of the website that the visitor sees in their own language, and
 * which of them each language file (src/i18n/texts/<language>.json) does not translate yet.
 *
 *   npm run i18n                 how many texts each language is missing
 *   npm run i18n -- --missing fr the missing French texts, as JSON (with the files they are in)
 *   npm run i18n -- --catalog    every text, as JSON
 *   npm run i18n -- --prune      remove translations whose German text no longer exists
 *
 * A text counts when it is the first argument of tr('…'), msg('…') or translate(lang, '…') in src/, or
 * a text in one of the DATA_FILES below (projects, services, team, rentals), which the pages
 * pass to tr() when they show it.
 */
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const TEXTS = path.join(SRC, 'i18n/texts');
const LANGS = ['fr', 'it', 'en', 'pt', 'es'];

// Content files whose texts the pages show through tr(item.title) and the like
const DATA_FILES = [
  'src/components/ProjectData.js',
  'src/components/servicesData.js',
  'src/components/TeamData.js',
  'src/data/casaReto.js',
  'src/data/rentalData.js',
  'src/data/propertiesStore.js',
  'src/data/newsFallback.js',
  'src/data/officeHours.js',
  'src/data/models/index.js',
];
// Fields in those files that are addresses, names of files or codes, never shown as text
const NOT_TEXT_KEYS = new Set([
  'id', 'slug', 'url', 'src', 'href', 'to', 'path', 'image', 'images', 'coverImage', 'titleImage', 'photoUrl',
  'poster', 'video', 'file', 'pdf', 'icon', 'type', 'key', 'email', 'ical', 'color', 'model',
  'lat', 'lng', 'coords', '@type', 'dayOfWeek', 'opens', 'closes', 'propertyId', 'status_code',
]);

// Lists built from other data when the site runs: [file, export, fields shown to the visitor]
const BUILT_LISTS = [['src/data/assistantKnowledge.js', 'FAQ_DEFAULTS', ['question', 'answer', 'category']]];

// 3D models (src/data/models/*.json): floor names, room lists, facts and plan sources
const MODEL_DIR = 'src/data/models';
const MODEL_FIELDS = new Set(['label', 'rooms', 'value', 'source']);

const normalize = (s) => s.replace(/\s+/g, ' ').trim();
const looksLikeText = (s) =>
  (/[A-Za-zÄÖÜß-ÿ][a-zß-ÿ]{2,}/.test(s) || /^ca\. /.test(s)) &&
  (/\s/.test(s.trim()) || /^[A-ZÄÖÜ]/.test(s)) &&
  !/^(https?:|\/|#|mailto:|tel:|data:)/.test(s) &&
  !/^[\w.+-]+@[\w-]+\./.test(s) &&
  !/^\d{4}-\d{2}-\d{2}/.test(s);

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'i18n' ? [] : files(p);
    return /\.(jsx?|mjs)$/.test(e.name) ? [p] : [];
  });
}

/** The literal texts an expression can stand for: 'a', `a`, cond ? 'a' : 'b', x || 'a' */
function literals(node) {
  if (!node) return [];
  if (node.type === 'StringLiteral') return [node.value];
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return [node.quasis[0].value.cooked];
  if (node.type === 'ConditionalExpression') return [...literals(node.consequent), ...literals(node.alternate)];
  if (node.type === 'LogicalExpression') return [...literals(node.left), ...literals(node.right)];
  return [];
}

async function collect() {
  const catalog = new Map(); // normalized German text -> Set of files
  const add = (text, file) => {
    const key = normalize(text);
    if (!key) return;
    if (!catalog.has(key)) catalog.set(key, new Set());
    catalog.get(key).add(path.relative(ROOT, file));
  };
  const dataFiles = new Set(DATA_FILES.map((f) => path.join(ROOT, f)));

  for (const file of files(SRC)) {
    const code = fs.readFileSync(file, 'utf8');
    const isData = dataFiles.has(file);
    if (!isData && !/\b(tr|translate|msg)\(/.test(code)) continue;
    let ast;
    try {
      ast = parse(code, { sourceType: 'module', plugins: ['jsx'] });
    } catch (err) {
      console.warn(`cannot read ${path.relative(ROOT, file)}: ${err.message}`);
      continue;
    }
    traverse(ast, {
      CallExpression(p) {
        const callee = p.node.callee;
        const name = callee.type === 'Identifier' ? callee.name : callee.property?.name;
        if (name === 'tr' || name === 'msg') literals(p.node.arguments[0]).forEach((t) => add(t, file));
        if (name === 'translate') literals(p.node.arguments[1]).forEach((t) => add(t, file));
      },
      StringLiteral(p) {
        if (!isData || !looksLikeText(p.node.value)) return;
        const parent = p.parent;
        if (parent.type === 'ImportDeclaration' || parent.type === 'ExportAllDeclaration') return;
        if (parent.type === 'ObjectProperty' && parent.key === p.node) return; // a field name
        if (parent.type === 'ObjectProperty') {
          const key = parent.key.name ?? parent.key.value;
          if (NOT_TEXT_KEYS.has(key)) return;
        }
        if (parent.type === 'MemberExpression' || parent.type === 'BinaryExpression') return;
        add(p.node.value, file);
      },
    });
  }
  // Floor names like "1. OG" or "DG" count too; bare measures ("17.75 m", "101–118") do not
  const modelDir = path.join(ROOT, MODEL_DIR);
  for (const name of fs.readdirSync(modelDir).filter((n) => n.endsWith('.json'))) {
    const file = path.join(modelDir, name);
    (function walk(node, key) {
      if (Array.isArray(node)) node.forEach((v) => walk(v, key));
      else if (node && typeof node === 'object') Object.entries(node).forEach(([k, v]) => walk(v, k));
      else if (typeof node === 'string' && MODEL_FIELDS.has(key) && /[A-Za-zÄÖÜäöü]{2,}/.test(node.replace(/\b\d+(\.\d+)? ?m\b/g, ''))) add(node, file);
    })(JSON.parse(fs.readFileSync(file, 'utf8')));
  }
  // The built-in FAQ (shown on /faq while the office has not entered its own)
  for (const [rel, name, fields] of BUILT_LISTS) {
    const file = path.join(ROOT, rel);
    const mod = await import(require('url').pathToFileURL(file).href);
    for (const item of mod[name] || []) fields.forEach((f) => typeof item[f] === 'string' && add(item[f], file));
  }
  return catalog;
}

const readLang = (lang) => {
  const file = path.join(TEXTS, `${lang}.json`);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
};
const writeLang = (lang, data) => {
  const sorted = Object.fromEntries(Object.keys(data).sort((a, b) => a.localeCompare(b, 'de')).map((k) => [k, data[k]]));
  fs.writeFileSync(path.join(TEXTS, `${lang}.json`), `${JSON.stringify(sorted, null, 2)}\n`);
};

(async () => {
const catalog = await collect();
const args = process.argv.slice(2);

if (args[0] === '--catalog') {
  console.log(JSON.stringify([...catalog].map(([text, f]) => ({ text, files: [...f] })), null, 2));
} else if (args[0] === '--missing') {
  const lang = args[1];
  const done = new Set(Object.entries(readLang(lang)).filter(([, v]) => v).map(([k]) => normalize(k)));
  console.log(JSON.stringify([...catalog].filter(([t]) => !done.has(t)).map(([text, f]) => ({ text, files: [...f] })), null, 2));
} else if (args[0] === '--prune') {
  for (const lang of LANGS) {
    const data = readLang(lang);
    const kept = Object.fromEntries(Object.entries(data).filter(([k]) => catalog.has(normalize(k))));
    writeLang(lang, kept);
    console.log(`${lang}: removed ${Object.keys(data).length - Object.keys(kept).length} unused`);
  }
} else {
  console.log(`${catalog.size} German texts`);
  for (const lang of LANGS) {
    const data = readLang(lang);
    const keys = new Set(Object.keys(data).filter((k) => data[k]).map(normalize));
    const missing = [...catalog.keys()].filter((t) => !keys.has(t)).length;
    const unused = [...keys].filter((k) => !catalog.has(k)).length;
    console.log(`${lang}: ${catalog.size - missing} translated, ${missing} missing${unused ? `, ${unused} unused (--prune)` : ''}`);
  }
}
})();
