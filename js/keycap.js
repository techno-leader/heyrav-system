/* keycap.js - draws the .keycap component: an isometric key in a hole cut
   into a plate. Three layers, like a real switch: the plate and its hole; the
   cap, which travels; and the hole's front lip, which the cap sinks behind.
   The drawing comes from a few numbers each world sets in CSS:

     --kc-w, --kc-d   footprint (plane units)      --kc-round  corner radius
     --kc-h           cap height                   --kc-taper  how much the top narrows
     --kc-mark        legend size, share of the top face (default .6)
     --kc-rivets  1   four rivets on the top       --kc-kolam  1  a chain kolam on the plate round the hole
     --kc-pixel   1   rendered as Pixel-world sprite art: palette letters, block shading, navy outline (pixelArt)

   After drawing, key._kcAnchors holds the plate's left and right corners as shares
   of the drawing, and a 'keycap:drawn' event fires, so a world module can stand its
   own things beside the key (Paper Pixel plants two of its plants there).

   Colours are plain CSS on the parts (.kc-top, .kc-left, .kc-right, .kc-line,
   .kc-hole, .kc-dots, .kc-glyph, .kc-kolam-line). Markup:
     <button class="keycap" data-glyph="mark"><span class="keycap-glyph">R</span></button>
   data-glyph="mark" puts the brand's R mark on the key; without it the
   letter is used. The drawing is redone when the world or the theme changes. */
(() => {
  const C = Math.cos(Math.PI / 6), S = .5, U = 100; // plane units drawn at 100 to the unit
  const P = (x, y, z = 0) => [(x - y) * C * U, ((x + y) * S - z) * U];
  const f = n => Math.round(n * 100) / 100;
  /* a rounded rectangle in the plane, centred, walked by arc length: at(u) -> point and outward normal */
  function track(w, d, r) {
    const hw = w / 2, hd = d / 2, q = Math.PI / 2, segs = [];
    r = Math.max(0, Math.min(r, hw, hd));
    const ln = (x0, y0, x1, y1, nx, ny) => segs.push({ len: Math.hypot(x1 - x0, y1 - y0), at: t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, nx, ny] });
    const arc = (cx, cy, a0) => r && segs.push({ len: r * q, at: t => { const a = a0 + q * t; return [cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]; } });
    ln(-hw + r, -hd, hw - r, -hd, 0, -1); arc(hw - r, -hd + r, -q);
    ln(hw, -hd + r, hw, hd - r, 1, 0); arc(hw - r, hd - r, 0);
    ln(hw - r, hd, -hw + r, hd, 0, 1); arc(-hw + r, hd - r, q);
    ln(-hw, hd - r, -hw, -hd + r, -1, 0); arc(-hw + r, -hd + r, 2 * q);
    const L = segs.reduce((s, g) => s + g.len, 0);
    return { L, at(u) { u = ((u % L) + L) % L; for (const g of segs) { if (u <= g.len) return g.at(g.len ? u / g.len : 0); u -= g.len; } return segs[0].at(0); } };
  }
  const rrect = (w, d, r, z = 0, n = 64) => { const t = track(w, d, r); return Array.from({ length: n }, (_, i) => { const p = t.at(t.L * i / n); return P(p[0], p[1], z); }); };
  const path = pts => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z';
  const line = pts => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L');
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  /* the near half of an outline: from its leftmost point round the front to its rightmost */
  function front(pts) {
    let l = 0, r = 0; pts.forEach((p, i) => { if (p[0] < pts[l][0]) l = i; if (p[0] > pts[r][0]) r = i; });
    const a = [], b = [];
    for (let i = l; ; i = (i + 1) % pts.length) { a.push(pts[i]); if (i === r) break; }
    for (let i = l; ; i = (i - 1 + pts.length) % pts.length) { b.push(pts[i]); if (i === r) break; }
    const avg = s => s.reduce((t, p) => t + p[1], 0) / s.length;
    return avg(a) > avg(b) ? a : b;
  }
  const num = (cs, k, v) => { const x = parseFloat(cs.getPropertyValue(k)); return isNaN(x) ? v : x; };
  const el = (n, a, kids = '') => `<${n} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}>${kids}</${n}>`;

  /* the R mark from the brand (assets/brand/mark.svg), 202 x 280: the bowl, the swash and the dot */
  const MARK = '<path transform="translate(7 0) scale(.7085) translate(-49.8984 -2.3125)" d="M49.8984 2.3125H169.022C225.546 2.3125 271.367 48.1341 271.367 104.658C271.367 161.182 225.546 207.003 169.022 207.003H49.8984V2.3125Z"/>'
    + '<path transform="translate(1 164) scale(1.977)" d="M9.78125 0C8.32812 0 6.88672 0.0546875 5.45703 0.164062C4.07422 0.265625 2.70312 0.421875 1.34375 0.617188L0 0.828125C9.82422 6.11719 17.9297 14.1875 23.2773 23.9766C24 25.2969 24.6758 26.6562 25.293 28.0391C33.7578 43.5391 49.125 54.6719 67.2812 57.3594C68.5977 57.5547 69.9297 57.7031 71.2734 57.8125C72.7617 57.9375 74.2656 58 75.7812 58C80.7422 58 85.5547 57.3672 90.1484 56.1875C77.6797 51.3906 67.3047 42.3828 60.7695 30.8984C60.4531 30.2969 60.1289 29.6953 59.793 29.1016C51.2344 14.0625 36.082 3.25781 18.2695 0.625C16.6289 0.382812 14.9609 0.203125 13.2734 0.101562C12.1172 0.03125 10.9531 0 9.78125 0Z"/>'
    + '<circle cx="191.6" cy="270.5" r="9.3"/>';

  /* a chain kolam: dots in a ring round the hole, two lines weaving round each dot */
  function kolamRing(w, d, r, gap) {
    const t = track(w + 2 * gap, d + 2 * gap, r + gap), n = Math.max(12, Math.round(t.L / .15)), s = t.L / n, a = .058, steps = n * 12;
    const lineAt = sign => { const pts = []; for (let i = 0; i <= steps; i++) { const u = t.L * i / steps, p = t.at(u), o = sign * a * Math.sin(Math.PI * u / s); pts.push(P(p[0] + p[2] * o, p[1] + p[3] * o)); } return pts; };
    const dots = []; for (let k = 0; k < n; k++) { const p = t.at((k + .5) * s), q = P(p[0], p[1]); dots.push(el('ellipse', { class: 'kc-kolam-dot', cx: f(q[0]), cy: f(q[1]), rx: f(.017 * U * 1.22), ry: f(.017 * U * .71) })); }
    return el('g', { class: 'kc-kolam' }, el('path', { class: 'kc-kolam-line', d: line(lineAt(1)) }) + el('path', { class: 'kc-kolam-line', d: line(lineAt(-1)) }) + dots.join(''));
  }

  let uid = 0;
  function draw(key, force) {
    const cs = getComputedStyle(key);
    const W = num(cs, '--kc-w', 1.22), D = num(cs, '--kc-d', 1.12), R = num(cs, '--kc-round', .17), H = num(cs, '--kc-h', .42), T = num(cs, '--kc-taper', .09);
    const rivets = num(cs, '--kc-rivets', 0), kolam = num(cs, '--kc-kolam', 0), pixel = num(cs, '--kc-pixel', 0), msize = num(cs, '--kc-mark', .6);
    const glyph = (key.querySelector('.keycap-glyph') || {}).textContent || '', mark = key.dataset.glyph === 'mark';
    const sig = [W, D, R, H, T, rivets, kolam, pixel, msize, glyph, mark, document.documentElement.dataset.theme, pixel ? Math.round(key.clientWidth) : 0].join();
    if (key._kc === sig && !force) return; key._kc = sig;
    let box = key.querySelector('.kc-art'); if (!box) { box = document.createElement('span'); box.setAttribute('aria-hidden', 'true'); key.prepend(box); }
    if (pixel && !window.PixelSprites && (key._kcTry = (key._kcTry || 0) + 1) < 20) { key._kc = ''; setTimeout(() => draw(key), 250); }
    const id = 'kc' + (++uid), G = .07, M = kolam ? .42 : .34;
    const TW = W - 2 * T, TD = D - 2 * T, TR = Math.max(.02, R - T * .4);
    const base = rrect(W, D, R), top = rrect(TW, TD, TR, H), hole = rrect(W + 2 * G, D + 2 * G, R + G * .6);
    const plate = rrect(W + 2 * M, D + 2 * M, Math.min(R, .06), 0, 4 * 16);
    const body = hull(base.concat(top)), fx = P(W / 2, D / 2)[0];
    /* the frame: everything the drawing can reach */
    const all = plate.concat(top), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const pad = .16 * U, vx = Math.min(...xs) - pad, vy = Math.min(...ys) - .1 * U, vw = Math.max(...xs) - vx + pad, vh = Math.max(...ys) - vy + pad;
    const lip = front(hole), BIG = 9 * U;
    const clip = [[-BIG, lip[0][1]], ...lip, [BIG, lip[lip.length - 1][1]], [BIG, -BIG], [-BIG, -BIG]];
    const tx = `matrix(${C} ${S} ${-C} ${S} 0 ${f(-H * U)})`;
    const onTop = [];
    if (rivets) for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const c = P(x * (TW / 2 - .09), y * (TD / 2 - .09), H); onTop.push(el('ellipse', { class: 'kc-rivet', cx: f(c[0]), cy: f(c[1]), rx: 4.5, ry: 2.6 })); }
    const k = Math.min(TW, TD) * msize * U / 280;
    const legend = mark ? el('g', { class: 'kc-glyph kc-mark', transform: `${tx} scale(${f(k * 1000) / 1000}) translate(-101 -140)` }, MARK)
      : glyph ? el('text', { class: 'kc-glyph', transform: tx, x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, glyph.replace(/[<&]/g, '')) : '';
    const ring = s => path(rrect((W + 2 * G) * s, (D + 2 * G) * s, (R + G) * s));
    const edge = line([P(W / 2 - R + R * Math.SQRT1_2, D / 2 - R + R * Math.SQRT1_2), P(TW / 2 - TR * (1 - Math.SQRT1_2), TD / 2 - TR * (1 - Math.SQRT1_2), H)]);
    const svg = el('svg', { class: 'kc-svg', viewBox: `${f(vx)} ${f(vy)} ${f(vw)} ${f(vh)}`, 'aria-hidden': 'true', focusable: 'false' },
      el('defs', {}, el('clipPath', { id }, el('path', { d: path(clip) })) + el('clipPath', { id: id + 'l' }, el('rect', { x: -BIG, y: -BIG, width: f(fx + BIG), height: 2 * BIG })))
      + el('g', { class: 'kc-pulse' }, ['a', 'b', 'c'].map(k => el('path', { class: 'kc-ring kc-ring-' + k, d: ring(1) })).join(''))
      + (kolam ? kolamRing(W, D, R, G + .16) : el('path', { class: 'kc-dots', d: path(plate) }))
      + el('path', { class: 'kc-hole', d: path(hole) })
      + el('g', { 'clip-path': `url(#${id})` }, el('g', { class: 'kc-cap' },
          el('path', { class: 'kc-right', d: path(body) })
          + el('path', { class: 'kc-left', d: path(body), 'clip-path': `url(#${id}l)` })
          + el('path', { class: 'kc-edge', d: edge })
          + el('path', { class: 'kc-outline', d: path(body) })
          + el('path', { class: 'kc-top', d: path(top) })
          + onTop.join('') + legend))
      + el('path', { class: 'kc-lip', d: line(lip) }));
    box.className = 'kc-art'; box.innerHTML = svg;
    key.style.setProperty('--kc-sink', f(H * .78 * U) + 'px');
    /* where the plate's left and right corners fall, as shares of the drawing, for a world to stand things on */
    const at = q => [f((q[0] - vx) / vw * 1000) / 1000, f((q[1] - vy) / vh * 1000) / 1000];
    key._kcAnchors = { left: at(P(-W / 2 - M * .7, D / 2 + M * .7)), right: at(P(W / 2 + M * .7, -D / 2 - M * .7)) };
    if (pixel) pixelArt(key, box, svg, f(H * .78 * U));
    key.classList.add('is-drawn');
    dispatchEvent(new CustomEvent('keycap:drawn', { detail: { key } }));
  }

  /* Pixel's key: the same isometric key, made the way the Pixel world makes its own art. The
     drawing is rasterised small with a flat colour per face, every pixel is given a palette
     letter, each face is shaded like the world's blocks (base on the outer edge, a cream line
     just inside the top and left, the darker gold along the bottom and right), and the rows
     go through the world's sprite renderer, which outlines the silhouette in its navy. Two
     frames, up and held down. The mark is not pixelated: the page's own SVG keeps it (and
     the rings), drawn crisp over the frames and moving with them. */
  const REGION = '<style>*{stroke:none!important}.kc-pulse,.kc-lip,.kc-edge,.kc-outline,.kc-kolam{display:none}'
    + '.kc-dots{fill:#00ff00}.kc-hole{fill:#0000ff}.kc-left{fill:#ff00ff}.kc-right{fill:#00ffff}.kc-top{fill:#ffff00}.kc-glyph{display:none}.kc-rivet{fill:#ff8000}</style>';
  const KEYS = [['p', 0, 255, 0], ['h', 0, 0, 255], ['l', 255, 0, 255], ['r', 0, 255, 255], ['t', 255, 255, 0], ['m', 0, 0, 0], ['v', 255, 128, 0]];
  /* [outer edge, highlight inside top/left, shade on bottom/right, body] in the world's palette letters */
  const SHADE = { t: ['y', 'u', 'Y', 'y'], l: ['Y', 'y', 'Q', 'Y'], r: ['Q', 'Y', 'N', 'Q'], p: ['j', 'W', 'x', 'j'], h: ['k', 'k', 'K', 'k'], m: ['K', 'K', 'K', 'K'], v: ['Y', 'Y', 'Y', 'Y'] };
  function pixelArt(key, box, svg, sink) {
    const SP = window.PixelSprites, PX = 3; if (!SP) return;
    const vb = box.querySelector('svg').viewBox.baseVal, w = Math.max(24, Math.round(key.clientWidth / PX)), h = Math.round(w * vb.height / vb.width);
    const night = document.documentElement.dataset.theme === 'dark';
    const frame = (down, done) => {
      const Q = 4, W4 = w * Q, H4 = h * Q;
      let src = svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${W4}" height="${H4}" `).replace(/<defs\s*>/, m => REGION + m);
      if (down) src = src.replace('class="kc-cap"', `class="kc-cap" transform="translate(0 ${sink})"`);
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement('canvas'); cv.width = W4; cv.height = H4;
        const x = cv.getContext('2d'); x.drawImage(im, 0, 0, W4, H4);
        const a = x.getImageData(0, 0, W4, H4).data;
        const near = o => { if (a[o + 3] < 128) return '.'; let best = '.', bd = 1e9; for (const [k, r, gg, b] of KEYS) { const d = (a[o] - r) ** 2 + (a[o + 1] - gg) ** 2 + (a[o + 2] - b) ** 2; if (d < bd) { bd = d; best = k; } } return best; };
        /* each pixel goes to whichever face covers most of it, so faces meet on clean edges */
        const g = [];
        for (let j = 0; j < h; j++) { const row = []; for (let i = 0; i < w; i++) {
          const votes = {}; for (let dy = 0; dy < Q; dy++) for (let dx = 0; dx < Q; dx++) { const c = near(((j * Q + dy) * W4 + i * Q + dx) * 4); votes[c] = (votes[c] || 0) + 1; }
          let best = '.', n = 0; for (const c in votes) if (votes[c] > n) { n = votes[c]; best = c; }
          if (best !== '.' && votes.m >= 5) best = 'm'; // keep the mark's thin strokes
          row.push(best); } g.push(row); }
        const same = (c, d) => c === d || (c === 't' && d === 'm') || (c === 'm' && d === 't');
        const at = (i, j) => (g[j] && g[j][i]) || '.';
        const rows = g.map((row, j) => row.map((c, i) => {
          const S = SHADE[c]; if (!S) return '.';
          if (c === 'm') return S[3];
          if (!same(c, at(i, j - 1)) || !same(c, at(i - 1, j))) return S[0];
          if (!same(c, at(i, j + 1)) || !same(c, at(i + 1, j))) return S[2];
          if (!same(c, at(i, j - 2)) || !same(c, at(i - 2, j))) return S[1];
          return S[3];
        }).join(''));
        done(SP.render(rows, { night }));
      };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
    };
    const put = cls => c => { c.className = 'kc-pxa ' + cls; c.style.width = c.width * PX + 'px'; const old = box.querySelector('.' + cls); old ? old.replaceWith(c) : box.append(c); };
    frame(false, put('kc-pxa-up')); frame(true, put('kc-pxa-down'));
  }

  const all = force => document.querySelectorAll('.keycap').forEach(k => draw(k, force));
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', () => all()) : all();
  addEventListener('worldchange', () => requestAnimationFrame(() => all()));
  new MutationObserver(() => requestAnimationFrame(() => all())).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  /* a pixel key is drawn to its size: redraw when that changes */
  if (window.ResizeObserver) { let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => all(), 120); }).observe(document.documentElement); }
  window.HRKeycap = { draw, all };
})();
