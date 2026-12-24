// theme.mjs - make a product theme: one JSON file in, one CSS file out.
//
//   npx heyrav theme my-theme.json -o my-theme.css
//   npx heyrav theme my-theme.json --scope '[data-product="acme"]' -o preview.css
//
// From a clone, the same is node scripts/theme.mjs my-theme.json -o my-theme.css. Prefer -o to >: a shell
// empties the file after > before the theme is checked, so a failing theme would wipe the last good CSS.
//
// Link the output after heyrav.css. A theme may set only the tokens marked
// "theme" in tokens/tokens.json (the theme contract), and it fails, with the
// reason and the fix, when a colour misses its dark pair or a text pair drops
// under its contrast floor. The build uses the same code for the sample themes.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/* ---------------- the tokens and the contract ---------------- */
export function loadTokens(root = ROOT) {
  const T = JSON.parse(readFileSync(join(root, 'tokens/tokens.json'), 'utf8')), flat = [];
  (function walk(o) {
    for (const [k, v] of Object.entries(o)) {
      if (k.startsWith('$')) continue;
      if (v && typeof v === 'object' && '$value' in v) { const x = v.$extensions?.heyrav || {}; flat.push({ name: k, value: String(v.$value), dark: x.dark != null ? String(x.dark) : null, type: v.$type, desc: v.$description || '', theme: x.theme || null }); }
      else if (v && typeof v === 'object') walk(v);
    }
  })(T);
  return flat;
}
export const GROUPS = {
  brand: 'The action colour and what follows it. Set it with the accent shorthand.',
  neutral: 'The grey ramp: page, surfaces, text, hairlines. Tint it to a brand, keep the steps.',
  status: 'Ok, careful and wrong, with their washes.',
  type: 'Families, heading and label voice, weights. Sizes stay on the system scale.',
  shape: 'Corner radii and the hairline width. Set them with the radius shorthand.',
  depth: 'Lifts and the one floating shadow.',
  motion: 'Durations and curves. Reduced motion is handled by the system either way.',
  density: 'The 4px space scale. Set it with the density shorthand.',
};
export const contract = (flat = loadTokens()) => flat.filter(t => t.theme);

/* ---------------- colour arithmetic, hex only ---------------- */
const isHex = v => /^#[0-9a-f]{6}$/i.test(v) || /^#[0-9a-f]{3}$/i.test(v);
const hex6 = v => v.length === 4 ? '#' + [...v.slice(1)].map(c => c + c).join('') : v.toLowerCase();
const rgb = v => [1, 3, 5].map(i => parseInt(hex6(v).slice(i, i + 2), 16));
const toHex = a => '#' + a.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
const lin = c => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const lum = v => { const [r, g, b] = rgb(v).map(lin); return .2126 * r + .7152 * g + .0722 * b; };
export const ratio = (a, b) => { const [p, q] = [lum(a), lum(b)].sort((m, n) => n - m); return (p + .05) / (q + .05); };
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return toHex(x.map((c, i) => c + (y[i] - c) * t)); };

/* text pairs at 4.5:1 and the accent as a fill at 3:1 (WCAG 1.4.3 and 1.4.11) */
export const PAIRS = [
  ['ink', 'paper', 4.5], ['ink-2', 'paper', 4.5], ['ink-body', 'paper', 4.5], ['ink-3', 'paper', 4.5], ['mut', 'paper', 4.5],
  ['mut', 'panel', 4.5], ['ink-body', 'panel', 4.5], ['ink-3', 'surface', 4.5], ['mut', 'surface', 4.5],
  ['on-accent', 'accent', 4.5], ['ink', 'sel', 4.5], ['accent', 'paper', 3],
];

const KEYS = ['$schema', '$description', 'name', 'accent', 'density', 'radius', 'base', 'light', 'dark'];
const px = v => { const m = /^(-?[\d.]+)px$/.exec(v); return m ? +m[1] : null; };

/* ---------------- compile ---------------- */
export function compileTheme(theme, { scope = ':root', flat = loadTokens(), file = 'theme' } = {}) {
  const errors = [], warnings = [], byName = Object.fromEntries(flat.map(t => [t.name, t]));
  const base = { ...(theme.base || {}) }, light = { ...(theme.light || {}) }, dark = { ...(theme.dark || {}) };
  for (const k of Object.keys(theme)) if (!KEYS.includes(k)) errors.push(`${file}: unknown key "${k}". A theme has ${KEYS.slice(2).join(', ')}.`);

  /* every key is a contract token; colours go per theme, the rest anywhere */
  for (const [part, o] of [['base', base], ['light', light], ['dark', dark]]) for (const k of Object.keys(o)) {
    const t = byName[k.replace(/^--/, '')];
    if (!t) { errors.push(`${file}: ${part}.${k} is not a token. Names are tokens/tokens.json names without the --.`); continue; }
    if (!t.theme) { errors.push(`${file}: ${part}.${k} is not in the theme contract. A theme may set: ${[...new Set(flat.filter(x => x.theme).map(x => x.theme))].join(', ')} tokens (see https://system.heyrav.in/theming/). --${k} belongs to the components.`); continue; }
    if (part === 'base' && t.type === 'color') errors.push(`${file}: base.${k} is a colour. Put colours in light and dark, so each theme gets a value that passes on its own paper.`);
  }
  for (const k of Object.keys(light)) if (byName[k]?.type === 'color' && !(k in dark)) errors.push(`${file}: light.${k} has no dark value. Add dark.${k}, or dark mode keeps the default dark ${k} next to your light one.`);

  /* shorthands: written out into tokens, never over a token set by hand */
  const put = (o, k, v) => { if (!(k in o)) o[k] = v; };
  if (theme.density != null) {
    const k = +theme.density;
    if (!(k >= 0.75 && k <= 1.25)) errors.push(`${file}: density ${theme.density} is outside 0.75 to 1.25. Below that, controls crowd each other; above it, a screen holds too little. Touch targets stay 44px either way.`);
    else { put(base, 'space-k', k); for (const t of flat.filter(t => t.theme === 'density' && /^s-\d+$/.test(t.name))) put(base, t.name, Math.max(2, Math.round(px(t.value) * k / 2) * 2) + 'px'); }   // whole 2px steps; --target (44px) is not in the contract
  }
  if (theme.radius != null) {
    const k = +theme.radius;
    if (!(k >= 0 && k <= 2)) errors.push(`${file}: radius ${theme.radius} is outside 0 to 2 (0 is square, 1 the system, 2 twice as round).`);
    else for (const n of ['r-xs', 'r-sm', 'r-md', 'r-lg', 'r-device']) put(base, n, Math.round(px(byName[n].value) * k) + 'px');
  }
  if (theme.accent != null) {
    const a = typeof theme.accent === 'string' ? { light: theme.accent, dark: theme.accent } : theme.accent;
    for (const [mode, o, to] of [['light', light, '#000000'], ['dark', dark, '#ffffff']]) {
      const c = a[mode];
      if (!c || !isHex(c)) { if (typeof theme.accent !== 'string' || mode === 'light') errors.push(`${file}: accent${typeof theme.accent === 'string' ? '' : '.' + mode} must be a hex colour like #2457d6, so its contrast can be checked.`); continue; }
      const paper = o.paper || (mode === 'dark' ? byName.paper.dark : byName.paper.value), A = hex6(c);
      put(o, 'accent', A);
      put(o, 'accent-hover', mix(A, to, .14));
      put(o, 'on-accent', ratio('#ffffff', A) >= ratio('#161616', A) ? '#ffffff' : '#161616');
      put(o, 'focus', A);
      if (isHex(paper)) put(o, 'sel', mix(hex6(paper), A, mode === 'dark' ? .35 : .22));
    }
  }

  /* contrast, per theme: values resolve through var() to the defaults */
  for (const mode of ['light', 'dark']) {
    const own = mode === 'dark' ? { ...light, ...dark } : light;
    const val = n => n in own ? String(own[n]) : (mode === 'dark' && byName[n]?.dark) || byName[n]?.value;
    const res = n => { let v = val(n); for (let i = 0; i < 6 && /^var\(--([\w-]+)\)$/.test(v || ''); i++) v = val(v.match(/^var\(--([\w-]+)\)$/)[1]); return v; };
    for (const [f, b, min] of PAIRS) {
      const x = res(f), y = res(b);
      if (!(f in own || b in own)) continue;            // untouched pairs are the system's, already checked
      if (!x || !y || !isHex(x) || !isHex(y)) { warnings.push(`${file}: ${mode} --${f} on --${b} is not checked: only hex values can be.`); continue; }
      const r = ratio(x, y);
      if (r < min) errors.push(`${file}: ${mode} --${f} on --${b} is ${r.toFixed(2)}:1, under ${min}:1. ${f === 'on-accent' ? 'Set on-accent to the other of black and white, or darken the accent.' : f === 'accent' ? 'The accent fills switches and checkboxes: make it darker on light paper, lighter on dark (accent takes { "light": …, "dark": … }).' : b === 'sel' ? 'Selected text sits on --sel: make it paler on light paper and deeper on dark, or leave it to the accent shorthand.' : `Darken --${f} on light paper, lighten it on dark.`}`);
    }
  }

  /* css: a scoped theme redeclares the tokens built from var(), which are
     otherwise resolved once on <html> and never see the scope's values */
  const decl = o => Object.entries(o).map(([k, v]) => `  --${k}:${v};\n`).join('');
  const relink = mode => scope === ':root' ? '' : flat.filter(t => mode === 'light' ? /var\(/.test(t.value) : (t.dark && t.dark !== t.value && /var\(/.test(t.dark))).map(t => `  --${t.name}:${mode === 'light' ? t.value : t.dark};\n`).join('') + (mode === 'light' ? '  --wash:var(--surface-2);\n' : '');
  const darkSel = scope === ':root' ? '[data-theme="dark"]' : `[data-theme="dark"] ${scope},[data-theme="dark"]${scope}`;
  const css = `/* ${theme.name || file} - a heyrav theme. GENERATED by scripts/theme.mjs; edit the JSON, not this.\n   Link it after heyrav.css. */\n${scope}{\n${relink('light')}${decl(base)}${decl(light)}}\n${darkSel}{\n${relink('dark')}${decl(dark)}}\n`;
  return { css, errors, warnings, tokens: { base, light, dark } };
}

/* ---------------- cli: shared by `npx heyrav theme` and this file ---------------- */
export function themeCli(args, cmd = 'node scripts/theme.mjs') {
  const opt = { scope: ':root' }, files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i], key = a === '--scope' ? 'scope' : a === '-o' || a === '--out' ? 'out' : null;
    if (key) { if (!args[i + 1]) { console.error(`theme: ${a} needs a value.`); return 2; } opt[key] = args[++i]; }
    else if (a.startsWith('-')) { console.error(`theme: unknown option ${a}. Use -o <file> or --scope <selector>.`); return 2; }
    else files.push(a);
  }
  if (files.length !== 1) { console.error(`usage: ${cmd} <theme.json> [-o <theme.css>] [--scope <selector>]`); return 2; }
  const f = files[0];
  let theme; try { theme = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { console.error(`theme: cannot read ${f}: ${e.message}`); return 2; }
  const { css, errors, warnings } = compileTheme(theme, { scope: opt.scope, file: f });
  for (const w of warnings) console.error('warning  ' + w);
  if (errors.length) { for (const e of errors) console.error('error  ' + e); console.error(`theme: ${errors.length} problem${errors.length > 1 ? 's' : ''}, no CSS written.`); return 1; }
  if (opt.out) { writeFileSync(opt.out, css); console.error(`theme: wrote ${opt.out}`); } else process.stdout.write(css);
  return 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = themeCli(process.argv.slice(2));
