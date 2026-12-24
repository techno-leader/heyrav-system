// scripts/check.mjs - keeps the system from collecting things nobody uses. build.mjs runs it last and fails
// on any error; `node scripts/check.mjs` runs it alone. Every message names the fix.
//
//   no-dead-class   a class in the stylesheets that no page shows and no script sets
//   known-tokens    var(--x) with no fallback, where --x is declared nowhere
//   no-raw-colours  a hex colour in the interface sheets (components, docs); world sheets hold art and may
//   no-important    !important outside reduced motion, unless a /* forced: reason */ comment says why
//   index-in-sync   the navigation and the pages in src/ list the same slugs
//   component-meta  every component has components/<slug>.json: classes that exist, when-not-to-use cases with a
//                   why and an instead, and limits only of the kinds a check can count
//   release-frozen  every file in /v<version>/ is still the one that was released
//
// It can only see this repository. A class or token the live site uses but no page here shows is still dead
// to the system: show it on a page, so it is documented, or delete it.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releaseErrors } from './release.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rd = f => readFileSync(join(ROOT, f), 'utf8');
const walk = (d, out = []) => { for (const f of readdirSync(join(ROOT, d))) { const p = join(d, f); statSync(join(ROOT, p)).isDirectory() ? walk(p, out) : out.push(p); } return out; };
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));      // drop comments, keep line numbers
const lineOf = (s, i) => s.slice(0, i).split('\n').length;

export function check({ nav, pages, tokens, components = [] }) {
  const errors = [...releaseErrors(ROOT)], warnings = [];
  const UI = ['css/components.css', 'css/site.css', 'css/docs.css'];
  const SHEETS = [...UI, ...readdirSync(join(ROOT, 'css/worlds')).filter(f => f.endsWith('.css')).map(f => 'css/worlds/' + f)];
  // what can use a class or read a token: the page sources, the hand-written scripts (generated world bundles are
  // built from js/worlds-src, which is read instead) and the build itself
  const SOURCES = [...walk('src').filter(f => f.endsWith('.html')), ...walk('js').filter(f => /\.m?js$/.test(f) && !/^js\/worlds\/[^/]+\.js$/.test(f) && !/(search-index|edit\.bundle)\.js$/.test(f)), 'build.mjs', 'css/site.css'];   // site.css names the classes heyrav.in itself uses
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

  /* component-meta */
  const LIMITS = { maxLabelWords: v => Number.isInteger(v) && v > 0, options: v => v && typeof v === 'object' && Object.keys(v).every(k => ['min', 'max'].includes(k) && Number.isInteger(v[k])) && 'max' in v && (v.min ?? 0) <= v.max, maxPerView: v => v && typeof v.selector === 'string' && Number.isInteger(v.max) && Object.keys(v).length === 2 };
  const KEYS = ['classes', 'limits', 'whenNotToUse'], CASE = ['when', 'why', 'instead', 'see', 'draft'];
  const compCss = strip(rd('css/components.css')), metaFiles = existsSync(join(ROOT, 'components')) ? readdirSync(join(ROOT, 'components')).filter(f => f.endsWith('.json')) : [];
  let drafts = 0;
  for (const s of components) if (!metaFiles.includes(s + '.json')) errors.push(`component-meta  components/${s}.json  "${s}" is a component with no data file. Write components/${s}.json with its classes, when not to use it and its limits.`);
  for (const f of metaFiles) {
    const at = 'components/' + f, slug = f.replace('.json', '');
    if (!components.includes(slug)) { errors.push(`component-meta  ${at}  "${slug}" is not in the Components section of NAV. Rename the file to a component slug or delete it.`); continue; }
    let m; try { m = JSON.parse(rd(at)); } catch (e) { errors.push(`component-meta  ${at}  is not valid JSON: ${e.message}`); continue; }
    for (const k of Object.keys(m)) if (!KEYS.includes(k)) errors.push(`component-meta  ${at}  unknown key "${k}". Use ${KEYS.join(', ')}; name, status, summary and example come from the docs page.`);
    if (!Array.isArray(m.classes) || !m.classes.length) errors.push(`component-meta  ${at}  "classes" must list the classes this component owns.`);
    else for (const c of m.classes) if (!new RegExp(`\\.${c.replace(/-/g, '\\-')}(?![\\w-])`).test(compCss)) errors.push(`component-meta  ${at}  .${c} is not in css/components.css. Fix the name or drop it from "classes".`);
    for (const [k, v] of Object.entries(m.limits || {})) if (!LIMITS[k]) errors.push(`component-meta  ${at}  limit "${k}" is not a kind a check can count. Use ${Object.keys(LIMITS).join(', ')}, or write the rule as a when-not-to-use case.`);
      else if (!LIMITS[k](v)) errors.push(`component-meta  ${at}  limit "${k}" is malformed: ${JSON.stringify(v)}. maxLabelWords is a whole number, options is {min, max}, maxPerView is {selector, max}.`);
    (m.whenNotToUse || []).forEach((w, i) => {
      for (const k of ['when', 'why', 'instead']) if (typeof w[k] !== 'string' || !w[k].trim()) errors.push(`component-meta  ${at}  whenNotToUse[${i}] has no "${k}". Every case says when, why, and what to use instead.`);
      for (const k of Object.keys(w)) if (!CASE.includes(k)) errors.push(`component-meta  ${at}  whenNotToUse[${i}] has unknown key "${k}". Use ${CASE.join(', ')}.`);
      if (w.see && !nav.includes(w.see)) errors.push(`component-meta  ${at}  whenNotToUse[${i}].see is "${w.see}", which is no page. Use the slug of the page to send the reader to.`);
      if (w.draft) drafts++;
    });
  }
  if (drafts) warnings.push(`${drafts} when-not-to-use case${drafts > 1 ? 's are drafts' : ' is a draft'} waiting for approval, left out of components.json, DESIGN.md and llms.txt. Approve by deleting "draft": true.`);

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
  const comps = b.match(/\['Components', \[([^\]]*)\]/)[1].match(/[\w-]+/g);
  const { errors, warnings } = check({ nav, pages, tokens: names, components: comps });
  warnings.forEach(w => console.warn('warn  ' + w));
  errors.forEach(e => console.error('error ' + e));
  console.log(errors.length ? `${errors.length} problem${errors.length > 1 ? 's' : ''}` : 'clean');
  process.exitCode = errors.length ? 1 : 0;
}
