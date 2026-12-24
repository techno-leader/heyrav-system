// release.mjs - freeze a version, so a product that links it never changes under it.
//
//   node scripts/release.mjs            build, then write /v<version>/ (frozen) and /v<major>/ (newest of that major)
//   node scripts/release.mjs --verify   fail unless the files here are exactly the released ones (npm runs this before publish)
//
// The version comes from package.json and needs a dated section in CHANGELOG.md. releases.json keeps a sha256 of
// every released file; scripts/check.mjs fails the build if one is edited later.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const CDN = ['heyrav.css', 'css/tokens.css', 'js/heyrav.js', 'tokens/tokens.json', 'components.json', 'DESIGN.md', 'LICENSE'];
const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const load = root => existsSync(join(root, 'releases.json')) ? JSON.parse(readFileSync(join(root, 'releases.json'), 'utf8')) : {};
const num = v => v.split('.').map(Number);
const newer = (a, b) => { const x = num(a), y = num(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
export const latest = (root = ROOT) => Object.keys(load(root)).sort(newer).pop() || null;
const list = (d, base = '') => existsSync(d) ? readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? list(join(d, f), base + f + '/') : [base + f]) : [];

/* every released folder still holds exactly what was released */
export function releaseErrors(root = ROOT) {
  const R = load(root), out = [], tops = {};
  for (const v of Object.keys(R).sort(newer)) tops[num(v)[0]] = v;
  const folders = [...Object.keys(R).map(v => ['v' + v, v]), ...Object.entries(tops).map(([m, v]) => ['v' + m, v])];
  for (const [dir, v] of folders) {
    for (const [f, h] of Object.entries(R[v])) {
      const p = join(root, dir, f);
      if (!existsSync(p)) out.push(`release-frozen  ${dir}/${f}  is missing, and products link it. Restore it: git checkout -- ${dir}`);
      else if (sha(p) !== h) out.push(`release-frozen  ${dir}/${f}  differs from what ${v} released. Restore it (git checkout -- ${dir}) and put the change in a new version.`);
    }
    for (const f of list(join(root, dir))) if (!(f in R[v])) out.push(`release-frozen  ${dir}/${f}  is not part of ${v}. Remove it.`);
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const die = m => { console.error('release: ' + m); process.exit(1); };
  const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')), R = load(ROOT);
  if (!/^\d+\.\d+\.\d+$/.test(version)) die(`"${version}" in package.json is not a plain x.y.z version.`);

  if (process.argv.includes('--verify')) {
    if (!R[version]) die(`${version} is not released. Run node scripts/release.mjs first.`);
    const bad = [...releaseErrors(), ...Object.entries(R[version]).filter(([f, h]) => sha(join(ROOT, f)) !== h).map(([f]) => `${f} has changed since ${version} was released. Raise the version in package.json and release again.`)];
    if (bad.length) die('\n  ' + bad.join('\n  '));
    console.log(`release: ${version} matches /v${version}/, ready to publish`);
  } else {
    if (R[version] || existsSync(join(ROOT, 'v' + version))) die(`${version} is already released, and released files never change. Raise the version in package.json.`);
    if (!new RegExp(`^## ${version.replace(/\./g, '\\.')} - \\d{4}-\\d{2}-\\d{2}$`, 'm').test(readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8'))) die(`CHANGELOG.md has no "## ${version} - YYYY-MM-DD" section. Say what changed first.`);
    const build = () => execFileSync(process.execPath, ['build.mjs'], { cwd: ROOT, stdio: 'inherit' });
    build();
    const major = 'v' + num(version)[0], isTop = !Object.keys(R).some(v => num(v)[0] === num(version)[0] && newer(v, version) > 0);
    if (isTop) rmSync(join(ROOT, major), { recursive: true, force: true });
    for (const dir of ['v' + version, ...(isTop ? [major] : [])]) for (const f of CDN) { mkdirSync(dirname(join(ROOT, dir, f)), { recursive: true }); writeFileSync(join(ROOT, dir, f), readFileSync(join(ROOT, f))); }
    R[version] = Object.fromEntries(CDN.map(f => [f, sha(join(ROOT, f))]));
    writeFileSync(join(ROOT, 'releases.json'), JSON.stringify(R, null, 2) + '\n');
    build();                                                   // the docs now name this version
    console.log(`release: wrote /v${version}/${isTop ? ` and /${major}/` : ''}. Next: commit, npm publish, git tag v${version}`);
  }
}
