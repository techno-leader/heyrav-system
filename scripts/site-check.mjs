// scripts/site-check.mjs - checks a site built on the system (heyrav.in) against the system. Run it from the
// site's root:   node ../heyrav-system/scripts/site-check.mjs [--hook | --ci | --baseline | --summary]
//
// It keeps no list of its own: tokens come from tokens/tokens.json and component classes from components/*.json,
// so a new token or component changes what it accepts the moment the system has it. Every message names the fix.
//
//   raw-colour      a hex, rgb() or hsl() colour in a declaration where a token should be
//   raw-space       a px margin, padding or gap; the scale is --s-1 (4px) to --s-21 (84px)
//   raw-duration    a written-out transition or animation time; --d-* has them
//   raw-easing      a written-out cubic-bezier(); --ease-* has them
//   raw-z           a numeric z-index; --z-* orders the layers
//   raw-font-size   a px font-size; --t-* is the type scale
//   unknown-token   var(--x) with no fallback, where --x is in neither the system nor the page
//   page-token      a page-only colour token: it belongs in tokens.json, or the page should use a system one
//   fallback-drift  an @layer fallback copy of a system token whose value no longer matches tokens.json
//   system-class    page CSS that styles a class a system component owns, forking it from the system
//
// Existing findings live in ds-baseline.json at the site's root, keyed by file, rule and source text (never by
// line), with a count. Only findings beyond the baseline fail. A local run lowers the counts as old findings get
// fixed; --ci never writes and also fails when the baseline holds more than is present, so the smaller baseline is
// committed with the fix. --hook reads a Claude Code PostToolUse payload on stdin and checks only the edited file.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const SYS = fileURLToPath(new URL('..', import.meta.url));
const SITE = process.cwd();
const BASE = join(SITE, 'ds-baseline.json');
const mode = (process.argv.find(a => /^--(hook|ci|baseline|summary)$/.test(a)) || '--local').slice(2);

/* ---------------- the system ---------------- */
const TOK = {};                                                  // name -> { value, dark, group }
(function walk(o, path) {
  for (const [k, v] of Object.entries(o)) {
    if (k.startsWith('$')) continue;
    if (v && typeof v === 'object' && '$value' in v) TOK[k] = { value: String(v.$value), dark: v.$extensions?.heyrav?.dark, group: path[0] };
    else if (v && typeof v === 'object') walk(v, [...path, k]);
  }
})(JSON.parse(readFileSync(join(SYS, 'tokens/tokens.json'), 'utf8')), []);
for (const k of ['ok-inv', 'warn-inv', 'danger-inv', 'wash']) TOK[k] = { value: '', group: 'generated' };   // written by build.mjs
const OWNER = {};                                                // class -> component slug
const NAMES = existsSync(join(SYS, 'components.json')) ? Object.fromEntries(JSON.parse(readFileSync(join(SYS, 'components.json'), 'utf8')).components.map(c => [c.slug, c.name])) : {};
const SYSURL = 'https://system.heyrav.in';
for (const f of readdirSync(join(SYS, 'components')).filter(f => f.endsWith('.json'))) {
  const slug = f.replace('.json', ''), m = JSON.parse(readFileSync(join(SYS, 'components', f), 'utf8'));
  for (const c of m.classes || []) OWNER[c] = slug;
}
const byGroup = g => Object.entries(TOK).filter(([, t]) => t.group === g);
const norm = v => String(v).toLowerCase().replace(/\s+/g, '').replace(/\b0\./g, '.').replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, '#$1$1$2$2$3$3');
const exact = (g, v, pre) => { const l = byGroup(g).filter(([n]) => !pre || n.startsWith(pre)); return l.find(([, t]) => norm(t.value) === norm(v)) || l.find(([, t]) => t.dark && norm(t.dark) === norm(v)); };   // light value first
const px = v => parseFloat(v);
const SPACE = byGroup('space').map(([n, t]) => [n, px(t.value)]).sort((a, b) => a[1] - b[1]);
const nearest = (list, x) => { let lo = null, hi = null; for (const e of list) { if (e[1] <= x) lo = e; if (e[1] >= x && !hi) hi = e; } return [lo, hi]; };

/* ---------------- the site ---------------- */
// the pages and the site's own stylesheets: tracked .html outside generator sources, and assets/*.css except world
// sheets, which hold art and may use raw values (the system's own check treats its world sheets the same way)
function siteFiles() {
  let files;
  try { files = execFileSync('git', ['ls-files'], { cwd: SITE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n'); }
  catch { files = []; (function w(d) { for (const f of readdirSync(join(SITE, d))) { const p = d ? d + '/' + f : f; if (/^(\.|node_modules)/.test(f)) continue; statSync(join(SITE, p)).isDirectory() ? w(p) : files.push(p); } })(''); }
  return files.filter(scanned).sort();
}
const scanned = f => (/\.html$/.test(f) && !/(^|\/)source\//.test(f)) || (/^assets\/[^/]+\.css$/.test(f));

/* a small CSS reader: rules with their selector, the at-rules around them, and declarations with their offset */
function cssBlocks(file, text) {
  if (file.endsWith('.css')) return [{ css: text, at: 0 }];
  const out = [];
  for (const m of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) out.push({ css: m[1], at: m.index + m[0].indexOf('>') + 1 });
  for (const m of text.matchAll(/\sstyle="([^"]*)"/g)) out.push({ css: `[style]{${m[1]}}`, at: m.index + 8 - 8, inline: true });
  return out;
}
function parse(css) {
  const s = css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, m => 'url(' + ' '.repeat(m.length - 5) + ')');
  const rules = []; const stack = []; let i = 0, start = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '"' || ch === "'") { const j = s.indexOf(ch, i + 1); i = j < 0 ? s.length : j + 1; continue; }
    if (ch === '{') {
      const head = s.slice(start, i).trim();
      if (head.startsWith('@')) { stack.push({ at: head }); start = i + 1; i++; continue; }
      // a rule: read declarations up to the matching close (nested rules are rare here; treat a nested { as a new rule)
      let j = i + 1, depth = 1, body = '';
      while (j < s.length && depth) { if (s[j] === '{') break; if (s[j] === '}') depth--; if (depth) body += s[j]; j++; }
      if (depth) { stack.push({ sel: head }); start = i + 1; i++; continue; }        // nested block: descend
      const decls = []; let k = 0;
      for (const part of body.split(';')) { const c = part.indexOf(':'); if (c > 0) { const lead = part.length - part.trimStart().length; decls.push({ prop: part.slice(0, c).trim().toLowerCase(), value: part.slice(c + 1).trim(), off: i + 1 + k + lead, text: part.trim() }); } k += part.length + 1; }
      rules.push({ sel: head, at: stack.filter(x => x.at).map(x => x.at), parents: stack.filter(x => x.sel).map(x => x.sel), decls, off: start + (s.slice(start, i).length - s.slice(start, i).trimStart().length) });
      i = j; start = i; continue;
    }
    if (ch === '}') { stack.pop(); start = i + 1; }
    i++;
  }
  return rules;
}

/* ---------------- the rules ---------------- */
function checkFile(file) {
  const text = readFileSync(join(SITE, file), 'utf8'), found = [];
  const line = i => text.slice(0, i).split('\n').length;
  const declared = new Set();                                    // tokens this page (or theme.css) declares itself
  for (const f of [file, 'assets/theme.css']) if (existsSync(join(SITE, f))) for (const m of readFileSync(join(SITE, f), 'utf8').matchAll(/(--[\w-]+)\s*:|setProperty\(\s*['"`](--[\w-]+)|['"`](--[\w-]+)['"`]/g)) declared.add((m[1] || m[2] || m[3]).slice(2));
  const add = (rule, at, src, msg) => found.push({ file, rule, line: line(at), src: src.replace(/\s+/g, ' ').trim().slice(0, 160), msg });
  for (const blk of cssBlocks(file, text)) for (const r of parse(blk.css)) {
    const fallback = r.at.some(a => /^@layer\s+fallback\b/.test(a)), dark = /data-theme="?dark/.test(r.sel + r.parents.join(' '));
    const at = d => blk.inline ? blk.at : blk.at + d.off;
    /* system-class: the selector names a class a system component owns */
    if (!blk.inline && !fallback) {
      const owned = [...new Set([...(r.parents.join(' ') + ' ' + r.sel).matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]).filter(c => OWNER[c]))];
      if (owned.length) add('system-class', blk.at + r.off, r.sel, `${owned.map(c => '.' + c).join(', ')} belong${owned.length > 1 ? '' : 's'} to the system's ${owned.map(c => NAMES[OWNER[c]] || OWNER[c]).filter((v, i, a) => a.indexOf(v) === i).join(', ')} (${SYSURL}/${OWNER[owned[0]]}/). Styling it here forks it from the system: make the change in heyrav-system/css/components.css, or give this element a page class of its own.`);
    }
    for (const d of r.decls) {
      const v = d.value.replace(/!important/, '').trim(), p = d.prop;
      if (p.startsWith('--')) {
        const name = p.slice(2);
        if (fallback && TOK[name] && TOK[name].group !== 'generated') {
          const want = dark ? (TOK[name].dark || TOK[name].value) : TOK[name].value;
          if (norm(v) !== norm(want)) add('fallback-drift', at(d), d.text, `The fallback copy of --${name} is ${v}, but tokens.json says ${want}${dark ? ' in dark' : ''}. Copy the system value, so the page looks the same when the system can't load.`);
        } else if (!fallback && !TOK[name] && /^(#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\()/i.test(v)) {
          const t = exact('color', v);
          add('page-token', at(d), d.text, t ? `--${name} copies the system's --${t[0]} (${v}). Delete it and use var(--${t[0]}).` : `--${name} is a colour only this page defines. Add it to heyrav-system/tokens/tokens.json with its job, or use a system colour token.`);
        }
        continue;
      }
      if (fallback) continue;
      /* raw-colour */
      if (!/mask/.test(p)) for (const m of v.matchAll(/#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?)\([^)]*\)/g)) {
        const t = exact('color', m[0]);
        add('raw-colour', at(d), d.text, `${m[0]} is a raw colour. ${t ? `It is --${t[0]}: use var(--${t[0]}).` : 'Use a colour token from tokens.json, or add one there with its job.'}`);
      }
      /* raw-space */
      if (/^(margin|padding|gap|row-gap|column-gap)(-|$)/.test(p)) for (const m of v.matchAll(/(?<![\w.-])(-?\d*\.?\d+)px\b/g)) {
        const n = Math.abs(px(m[1])); if (n === 0) continue;
        const hit = SPACE.find(([, x]) => x === n), [lo, hi] = nearest(SPACE, n), neg = px(m[1]) < 0;
        const use = t => neg ? `calc(-1 * var(--${t}))` : `var(--${t})`;
        add('raw-space', at(d), d.text, hit ? `${m[0]} is --${hit[0]}: use ${use(hit[0])}.` : `${m[0]} is off the 4px scale. Use ${[lo, hi].filter(Boolean).map(e => `${use(e[0])} (${e[1]}px)`).join(' or ')}.`);
      }
      /* raw-duration */
      if (/^(transition|animation)/.test(p)) for (const m of v.matchAll(/(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g)) {
        const ms = px(m[1]) * (m[2] === 's' ? 1000 : 1); if (ms === 0) continue;
        const ds = byGroup('motion').filter(([n]) => n.startsWith('d-')).map(([n, t]) => [n, px(t.value)]).sort((a, b) => a[1] - b[1]);
        const hit = ds.find(([, x]) => x === ms), [lo, hi] = nearest(ds, ms);
        add('raw-duration', at(d), d.text, hit ? `${m[0]} is --${hit[0]}: use var(--${hit[0]}).` : `${m[0]} is no motion token. Use ${[lo, hi].filter(Boolean).map(e => `var(--${e[0]}) (${e[1]}ms)`).filter((x, i, a) => a.indexOf(x) === i).join(' or ')}, or add a duration with its job to tokens.json.`);
      }
      /* raw-easing */
      for (const m of v.matchAll(/cubic-bezier\([^)]*\)/g)) {
        const t = exact('motion', m[0], 'ease-');
        add('raw-easing', at(d), d.text, t ? `${m[0]} is --${t[0]}: use var(--${t[0]}).` : `${m[0]} is no easing token. Use var(--ease-out), var(--ease-io) or var(--ease-snap), or add a curve with its job to tokens.json.`);
      }
      /* raw-z */
      if (p === 'z-index' && /^-?\d+$/.test(v) && Math.abs(+v) > 1) {
        const t = byGroup('z').find(([, x]) => x.value === v);
        add('raw-z', at(d), d.text, t ? `z-index ${v} is --${t[0]}: use var(--${t[0]}).` : `z-index ${v} is no layer. Use the --z-* token for the layer it belongs to (${byGroup('z').map(([n, t]) => `${n} ${t.value}`).join(', ')}).`);
      }
      /* raw-font-size */
      if (p === 'font-size') for (const m of v.matchAll(/(?<![\w.-])(\d*\.?\d+)px\b/g)) {
        const t = byGroup('font').find(([n, x]) => n.startsWith('t-') && x.value === m[0]);
        add('raw-font-size', at(d), d.text, t ? `${m[0]} is --${t[0]}: use var(--${t[0]}).` : `${m[0]} is not on the type scale. Use the nearest --t-* (${byGroup('font').filter(([n]) => n.startsWith('t-')).map(([n, t]) => `${n} ${t.value}`).join(', ')}), or add a size with its job to tokens.json.`);
      }
      /* unknown-token */
      for (const m of v.matchAll(/var\(\s*--([\w-]+)\s*(,)?/g)) if (!m[2] && !TOK[m[1]] && !declared.has(m[1]))
        add('unknown-token', at(d), d.text, `var(--${m[1]}) reads a token declared nowhere: not in tokens.json, not on this page. Use a system token, declare it, or give it a fallback.`);
    }
  }
  return found;
}

/* ---------------- baseline ---------------- */
const key = f => `${f.rule}\u0000${f.src}`;
const tally = fs => { const o = {}; for (const f of fs) { const a = (o[f.file] ||= {}), b = (a[f.rule] ||= {}); b[f.src] = (b[f.src] || 0) + 1; } return o; };
const readBase = () => existsSync(BASE) ? JSON.parse(readFileSync(BASE, 'utf8')) : null;
const writeBase = b => { const sorted = Object.fromEntries(Object.keys(b).sort().map(f => [f, Object.fromEntries(Object.keys(b[f]).sort().map(r => [r, Object.fromEntries(Object.entries(b[f][r]).sort())]))])); writeFileSync(BASE, JSON.stringify(sorted, null, 1) + '\n'); };
function compare(found, base, files) {
  const now = tally(found), fresh = [], stale = [];
  for (const file of files) {
    const seen = {};
    for (const f of found.filter(f => f.file === file)) { const k = key(f); seen[k] = (seen[k] || 0) + 1; if (seen[k] > (base[file]?.[f.rule]?.[f.src] || 0)) fresh.push(f); }
    for (const [r, srcs] of Object.entries(base[file] || {})) for (const [src, n] of Object.entries(srcs)) if ((now[file]?.[r]?.[src] || 0) < n) stale.push({ file, rule: r, src, was: n, now: now[file]?.[r]?.[src] || 0 });
  }
  return { fresh, stale, now };
}
function lower(base, now, files) {                               // a fixed finding comes out of the baseline for good
  for (const file of files) {
    for (const r of Object.keys(base[file] || {})) { for (const src of Object.keys(base[file][r])) { const n = Math.min(base[file][r][src], now[file]?.[r]?.[src] || 0); if (n) base[file][r][src] = n; else delete base[file][r][src]; } if (!Object.keys(base[file][r]).length) delete base[file][r]; }
    if (base[file] && !Object.keys(base[file]).length) delete base[file];
  }
  return base;
}
const print = (fs, out = console.log) => fs.forEach(f => out(`${f.file}:${f.line} ${f.rule} ${f.msg}\n    ${f.src}`));

/* ---------------- modes ---------------- */
if (mode === 'hook') {
  let input = ''; try { input = readFileSync(0, 'utf8'); } catch {}
  let path = ''; try { path = JSON.parse(input).tool_input?.file_path || ''; } catch {}
  const file = path ? relative(SITE, resolve(SITE, path)).split(sep).join('/') : '';
  if (!file || file.startsWith('..') || !scanned(file) || !existsSync(join(SITE, file))) process.exit(0);
  const found = checkFile(file), base = readBase() || {};
  const { fresh, now } = compare(found, base, [file]);
  writeBase(lower(base, now, [file]));
  if (fresh.length) { console.error(`site-check: ${fresh.length} new finding${fresh.length > 1 ? 's' : ''} in ${file}. Fix ${fresh.length > 1 ? 'them' : 'it'} before moving on:`); print(fresh, console.error); process.exit(2); }
  process.exit(0);
}
const files = siteFiles(), found = files.flatMap(checkFile);
if (mode === 'baseline') { writeBase(tally(found)); console.log(`site-check: wrote ds-baseline.json with ${found.length} findings in ${Object.keys(tally(found)).length} files.`); process.exit(0); }
if (mode === 'summary') { const by = {}; for (const f of found) by[f.rule] = (by[f.rule] || 0) + 1; console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([r, n]) => `${String(n).padStart(5)}  ${r}`).join('\n') + `\n${String(found.length).padStart(5)}  in ${files.length} files`); process.exit(0); }
const base = readBase();
if (!base) { console.error('site-check: no ds-baseline.json. Run with --baseline once to record what is already there, and commit it.'); process.exit(1); }
const { fresh, stale, now } = compare(found, base, [...new Set([...files, ...Object.keys(base)])]);
print(fresh);
if (mode === 'ci') {
  if (stale.length) console.log(`\nsite-check: ds-baseline.json still lists ${stale.length} finding${stale.length > 1 ? 's' : ''} that ${stale.length > 1 ? 'are' : 'is'} fixed. Run the check locally (it lowers the counts) and commit the smaller ds-baseline.json:\n` + stale.slice(0, 20).map(s => `    ${s.file} ${s.rule} ${s.src} (${s.was} -> ${s.now})`).join('\n'));
  console.log(fresh.length || stale.length ? `\nsite-check: ${fresh.length} new, ${stale.length} fixed but still in the baseline.` : `site-check: clean. ${found.length} known findings in the baseline.`);
  process.exit(fresh.length || stale.length ? 1 : 0);
}
writeBase(lower(base, now, [...new Set([...files, ...Object.keys(base)])]));
console.log(fresh.length ? `\nsite-check: ${fresh.length} new finding${fresh.length > 1 ? 's' : ''}.` : `site-check: clean. ${found.length} known findings in the baseline${stale.length ? `, ${stale.length} fixed and taken out of it` : ''}.`);
process.exit(fresh.length ? 1 : 0);
