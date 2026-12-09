// scripts/check.mjs - keeps the system from collecting things nobody uses. build.mjs runs it last and fails
// on any error; `node scripts/check.mjs` runs it alone. Every message names the fix.
//
//   no-dead-class   a class in the stylesheets that no page shows and no script sets
//   known-tokens    var(--x) with no fallback, where --x is declared nowhere
//   no-raw-colours  a hex colour in the interface sheets (components, docs); world sheets hold art and may
//   no-important    !important outside reduced motion, unless a /* forced: reason */ comment says why
//   index-in-sync   the navigation and the pages in src/ list the same slugs
//
// It can only see this repository. A class or token the live site uses but no page here shows is still dead
// to the system: show it on a page, so it is documented, or delete it.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rd = f => readFileSync(join(ROOT, f), 'utf8');
const walk = (d, out = []) => { for (const f of readdirSync(join(ROOT, d))) { const p = join(d, f); statSync(join(ROOT, p)).isDirectory() ? walk(p, out) : out.push(p); } return out; };
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));      // drop comments, keep line numbers
const lineOf = (s, i) => s.slice(0, i).split('\n').length;

export function check({ nav, pages, tokens }) {
  const errors = [], warnings = [];
  const UI = ['css/components.css', 'css/docs.css'];
  const SHEETS = [...UI, ...readdirSync(join(ROOT, 'css/worlds')).filter(f => f.endsWith('.css')).map(f => 'css/worlds/' + f)];
  // what can use a class or read a token: the page sources, the hand-written scripts (generated world bundles are
  // built from js/worlds-src, which is read instead) and the build itself
  const SOURCES = [...walk('src').filter(f => f.endsWith('.html')), ...walk('js').filter(f => /\.m?js$/.test(f) && !/^js\/worlds\/[^/]+\.js$/.test(f) && !/(search-index|edit\.bundle)\.js$/.test(f)), 'build.mjs'];
  const used = SOURCES.map(rd).join('\n');

  /* no-dead-class */
  for (const f of SHEETS) {
    const s = strip(rd(f)).replace(/url\([^)]*\)/g, '').replace(/"[^"\n]*"|'[^'\n]*'/g, '""');
    const seen = new Set();
    for (const m of s.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)) {
      const c = m[1]; if (seen.has(c)) continue; seen.add(c);
      const esc = c.replace(/-/g, '\\-');
      if (new RegExp(`[\\s"'\`.]${esc}(?![\\w-])`).test(used)) continue;
      // a name finished at runtime: 'kc-ring-' + k, `kc-ring-${k}`
      const stem = c.replace(/[^-]+$/, '');
      if (stem && new RegExp(`${stem.replace(/-/g, '\\-')}(['"\`]\\s*\\+|\\$\\{)`).test(used)) continue;
      errors.push(`no-dead-class  ${f}:${lineOf(s, m.index)}  .${c} is not shown on any page or set by any script. Show it on a page in src/ or delete the rule.`);
    }
  }

  /* known-tokens */
  const declared = new Set(tokens);
  for (const f of [...SHEETS, ...SOURCES, ...walk('tokens').filter(f => f.endsWith('.json'))]) for (const m of rd(f).matchAll(/(--[\w-]+)\s*:|['"`](--[\w-]+)['"`]|setProperty\(\s*['"`](--[\w-]+)/g)) declared.add((m[1] || m[2] || m[3]).slice(2));
  for (const k of ['ok-inv', 'warn-inv', 'danger-inv', 'wash', 'case-pad', 'gutter']) declared.add(k);     // written by build.mjs
  for (const f of [...SHEETS, ...SOURCES]) {
    const s = strip(rd(f));
    for (const m of s.matchAll(/var\(\s*--([\w-]+)\s*(,)?/g)) if (!m[2] && !declared.has(m[1]) && !m[1].includes('${'))
      errors.push(`known-tokens  ${f}:${lineOf(s, m.index)}  var(--${m[1]}) reads a token that is declared nowhere. Use one from tokens/tokens.json, declare it, or give it a fallback.`);
  }

  /* no-raw-colours */
  const byValue = Object.fromEntries(tokens.map(n => [String(tokens.values?.[n] || '').toLowerCase(), n]));
  for (const f of UI) {
    const s = strip(rd(f));
    for (const m of s.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
      const decl = s.slice(s.lastIndexOf(';', m.index) + 1, m.index), prop = (decl.match(/([\w-]+)\s*:[^:]*$/) || [])[1] || '';
      if (/mask/.test(prop)) continue;                         // a mask reads alpha only; its colour is never seen
      const t = byValue[m[0].toLowerCase()];
      errors.push(`no-raw-colours  ${f}:${lineOf(s, m.index)}  ${m[0]} is a raw colour in an interface sheet. ${t ? `It is --${t}: use var(--${t}).` : 'Use a token, or add one to tokens/tokens.json.'}`);
    }
  }

  /* no-important */
  for (const f of SHEETS) {
    const raw = rd(f), s = strip(raw), lines = raw.split('\n');
    let depth = 0, motion = -1;                                // inside @media (prefers-reduced-motion) it is how motion is turned off
    for (let i = 0; i < s.length; i++) {
      if (s.startsWith('prefers-reduced-motion', i) && motion < 0) motion = depth;
      if (s[i] === '{') depth++; else if (s[i] === '}') { depth--; if (depth <= motion) motion = -1; }
      if (s.startsWith('!important', i) && motion < 0) { const n = lineOf(s, i); if (!/\/\*\s*forced:/.test(lines[n - 1])) errors.push(`no-important  ${f}:${n}  !important. Raise the selector instead, or say why on the line: /* forced: reason */.`); i += 9; }
    }
  }

  /* index-in-sync */
  const inNav = new Set(nav), inSrc = new Set(Object.keys(pages));
  for (const s of inNav) if (!inSrc.has(s)) errors.push(`index-in-sync  build.mjs NAV  "${s}" is in the navigation but no <page slug="${s}"> exists in src/. Remove it from NAV or write the page.`);
  for (const s of inSrc) if (!inNav.has(s)) errors.push(`index-in-sync  ${pages[s].file}  page "${s}" is not in the navigation, so it is never built. Add it to NAV in build.mjs or delete it.`);

  /* tokens nothing here reads: not an error (the live site may read them), listed so they are looked at */
  const reads = [...SHEETS, ...SOURCES].map(f => strip(rd(f))).join('\n');
  const idle = tokens.filter(n => !reads.includes(`var(--${n}`) && !reads.includes(`'--${n}'`) && !reads.includes(`"--${n}"`));
  if (idle.length) warnings.push(`tokens no rule or page here reads (fine if the site does): ${idle.map(n => '--' + n).join(' ')}`);
  return { errors, warnings };
}

// run alone: read the nav, pages and tokens the way build.mjs does
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const b = rd('build.mjs'), navSrc = b.slice(b.indexOf('const NAV = ['), b.indexOf('];', b.indexOf('const NAV = [')));
  const nav = [...navSrc.matchAll(/'([\w-]+)'/g)].map(m => m[1]).filter(s => /^[a-z]/.test(s));
  const pages = {}; for (const f of readdirSync(join(ROOT, 'src')).filter(f => f.endsWith('.html'))) for (const m of rd('src/' + f).matchAll(/<page\s[^>]*slug="([^"]+)"/g)) pages[m[1]] = { file: 'src/' + f };
  const names = [], values = {}; (function w(o) { for (const [k, v] of Object.entries(o)) { if (k.startsWith('$')) continue; if (v && typeof v === 'object' && '$value' in v) { names.push(k); values[k] = v.$value; } else if (v && typeof v === 'object') w(v); } })(JSON.parse(rd('tokens/tokens.json')));
  names.values = values;
  const { errors, warnings } = check({ nav, pages, tokens: names });
  warnings.forEach(w => console.warn('warn  ' + w));
  errors.forEach(e => console.error('error ' + e));
  console.log(errors.length ? `${errors.length} problem${errors.length > 1 ? 's' : ''}` : 'clean');
  process.exitCode = errors.length ? 1 : 0;
}
