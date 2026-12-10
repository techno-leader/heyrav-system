/* Pixel scenes - little worlds drawn from the sprite library, for pictures and title screens.
   Each scene is a function (g, W, H, t) over a canvas W x H art pixels, t in ticks of 1/8 s,
   and tells a small story on the world's own land: sky in bands, sun, clouds, snow-capped
   mountains, a blue range, green hills with trees, the grass-over-earth ground.
   - valley     a title screen: cliffs and a waterfall, a lake with a pavilion on an island,
                a village with a windmill, a balloon and kites in the sky;
   - lighthouse a light on a cliff sweeps the sea and three boats come in to the jetty;
   - clinic     a reminder flies from a clinic's mailbox and the patient walks back in;
   - campus     a petition is crossed out; three steps, a phone, and a free room is booked;
   - studio     one brief goes into a robot, ads come out along a belt, and fly out to three
                different places.
   PixelScenes.mount(canvas, name, opt) sizes the canvas to its box at a pixel size of its own,
   draws only while in view, and stands still for reduced motion. */
(function (G) {
  'use strict';
  const SP = () => G.PixelSprites;
  const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  const sz = (n, f = 0) => SP().size(n, f);

  function kit(g, W, H) {
    const P = SP().PAL;
    const d = (n, f, x, y, o) => SP().draw(g, n, f, Math.round(x), Math.round(y), 1, o || {});
    const rect = (x, y, w, h, c) => { g.fillStyle = P[c] || c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const sky = (top = 0, bottom = H) => {
      const B = ['#8fcff9', '#9ad5fb', '#a3daff', '#b2e1ff', '#c4e9ff'], span = bottom - top;
      for (let y = top; y < bottom; y++) {
        const k = (y - top) / span * (B.length - 1), i = Math.floor(k), f = k - i;
        g.fillStyle = B[i]; g.fillRect(0, y, W, 1);
        if (f > .7 && i < B.length - 1) { g.fillStyle = B[i + 1]; for (let x = (y % 2); x < W; x += 2) g.fillRect(x, y, 1, 1); }
      }
    };
    const sun = (x, y, r = 5) => {
      g.fillStyle = '#ffd23f'; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * (r + 4)), Math.round(y + Math.sin(a) * (r + 4)), 2, 2); }
      g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff3b0'; g.fillRect(Math.round(x - r / 2), Math.round(y - r / 2), 2, 2);
    };
    const clouds = (t, list) => list.forEach(([n, x0, y, v]) => { const z = sz(n); d(n, 0, ((x0 + t * v) % (W + z.w)) - z.w, y, { outline: '#9fcbee' }); });
    const ridge = (base, amp, f1, f2, ph, col, cap, shape) => {
      for (let x = 0; x < W; x++) {
        const a = amp * (shape ? shape(x / W) : 1), y = Math.round(base - a * (.55 * Math.abs(Math.sin(x * f1 + ph)) + .45 * Math.abs(Math.sin(x * f2 + ph * 2))));
        g.fillStyle = col; g.fillRect(x, y, 1, H - y);
        if (cap && y < base - a * .78) { g.fillStyle = cap; g.fillRect(x, y, 1, Math.max(1, Math.round(base - a * .78 - y))); }
      }
    };
    const hills = (base, amp, trees, from = 0, to = W) => {
      const hill = x => Math.round(base - amp * (.6 * Math.sin(x * .05 + .5) + .4 * Math.sin(x * .13)) - amp);
      for (let x = from; x < to; x++) { const y = hill(x); g.fillStyle = '#7ed37f'; g.fillRect(x, y, 1, H - y); g.fillStyle = '#a8e69a'; g.fillRect(x, y, 1, 1); }
      if (trees) for (let x = from + 4, i = 0; x < to - 14; x += trees + (i * 13) % 11, i++) { const n = ['pine', 'tree', 'pine', 'bush'][i % 4], z = sz(n); d(n, 0, x, hill(x + z.w / 2) - z.h + 5); }
      return hill;
    };
    const ground = (gy, from = -1, to = W) => { for (let x = from; x < to; x += 16) d('ground', 0, x, gy - 1, { outline: false }); };
    const water = (x0, y0, x1, y1, t) => {
      rect(x0, y0, x1 - x0, y1 - y0, 'b'); rect(x0, y0, x1 - x0, 1, 'c');
      for (let y = y0 + 2; y < y1; y += 3) for (let x = x0 + ((y * 7 + Math.floor(t / 2)) % 9); x < x1 - 3; x += 9) rect(x, y, 3, 1, y % 2 ? 's' : 'B');
    };
    return { P, d, rect, sky, sun, clouds, ridge, hills, ground, water, at: (n, f, x, gy, o) => d(n, f, x, gy - sz(n, f).h + 2, o) };
  }

  const SCENES = {
    /* a title screen: the land round a lake, kept low so words sit on the sky */
    valley(g, W, H, t, o = {}) {
      /* o.floor: the ground line in art pixels, when a page has a card along the foot; o.kites: false when the page flies its own */
      const k = kit(g, W, H), gy = Math.min(H - 9, o.floor || H), tall = H > W * .9, horizon = gy - Math.max(18, (tall ? .3 : .34) * gy) * (gy < H - 9 ? .62 : 1);
      k.sky(0, H); k.sun(W * .86, H * .14, tall ? 7 : 6);
      k.clouds(t, [['cloud', W * .05, H * .08, .18], ['cloudSmall', W * .5, H * .16, .3], ['cloud', W * .7, H * .05, .12], ['cloudSmall', W * .2, H * .3, .24]]);
      /* the balloon and the kites */
      if (o.kites !== false) k.d('airship', 0, ((W * .25 + t * .12) % (W + 30)) - 15, H * .2 + Math.sin(t * .06) * 3);
      if (o.kites !== false) k.d('kite', Math.floor(t / 6) % 2, W * .07 + Math.sin(t * .1) * 2, H * .26);
      if (W > 220 && o.kites !== false) k.d('kite', Math.floor(t / 7 + 1) % 2, W * .9 + Math.sin(t * .08) * 2, H * .34, {});
      const edge = u => .4 + 1.2 * Math.abs(u - .5);
      k.ridge(horizon, gy * (tall ? .14 : .22), .035, .09, 1.3, '#c3e0f7', '#ffffff', edge);
      k.ridge(horizon + gy * .05, gy * (tall ? .08 : .12), .055, .13, 2.2, '#9fcbee', null, edge);
      /* birds go over now and then */
      const bx = ((t * 1.1) % (W * 2.2)) - W * .4; for (let i = 0; i < 4; i++) k.d('gull', (Math.floor(t / 3) + i) % 2, bx - i * 9, gy * .36 + (i % 2) * 4 - i * 2);
      const hill = k.hills(gy - gy * .1, gy * .025, 20);
      /* cliffs and a waterfall on the left */
      const cw = Math.max(26, W * .14), ct = gy - gy * .2;
      for (let x = 0; x < cw; x++) { const y = Math.round(ct + Math.max(0, (x - cw * .7)) * 1.4); k.rect(x, y, 1, H - y, x % 5 ? 'x' : 'X'); k.rect(x, y, 1, 2, 'G'); k.rect(x, y, 1, 1, 'g'); }
      k.d('pine', 0, 2, ct - 24); k.d('tree', 0, cw * .35, ct - 27);
      const fx = Math.round(cw * .72), lakeTop = Math.round(gy - gy * .07);
      for (let y = ct + 2; y < lakeTop; y++) { k.rect(fx, y, 4, 1, 'c'); k.rect(fx + ((y + t) % 4), y, 1, 1, 'W'); }
      /* the lake, a pavilion on its island, a boat */
      k.water(fx, lakeTop, W * .74, H, t);
      for (let i = 0; i < 4; i++) k.rect(fx - 2 + i * 2, lakeTop - 1 - ((t + i) % 3), 1, 1, 'W');
      const ix = W * .44; k.rect(ix - 4, lakeTop - 1, sz('chhatri').w + 8, 3, 'x'); k.rect(ix - 4, lakeTop - 1, sz('chhatri').w + 8, 1, 'j');
      k.d('chhatri', 0, ix, lakeTop - sz('chhatri').h + 2);
      k.d('rowboat', 0, lerp(fx + 6, W * .66, (Math.sin(t * .02) + 1) / 2), lakeTop + 2);
      /* the village and the windmill on the right */
      const vx = W * .76; k.at('cottage', 0, vx, gy - 1); if (W > 200) k.at('cottage', 0, vx + 26, gy - 2);
      k.at('windmill', Math.floor(t / 2) % 2, W - 20, gy);
      k.ground(gy, Math.round(W * .74));
      k.ground(gy, -1, fx + 2);
      /* under a card along the foot: earth, and the lake's shore */
      if (gy < H - 9) { k.rect(0, gy + 8, W, H - gy - 8, 'd'); for (let y = gy + 10; y < H; y += 4) for (let x = (y * 5) % 7; x < W; x += 7) k.rect(x, y, 2, 1, 'D'); for (let x = -1; x < W; x += 16) k.d('ground', 0, x, gy - 1, { outline: false }); }
      return hill;
    },

    /* a light on a cliff sweeps the sea; three boats come in to the jetty, where the
       bottles wait in crates */
    lighthouse(g, W, H, t) {
      const k = kit(g, W, H), sea = Math.round(H * .6), cliff = Math.round(H * .56), cx = Math.round(W * .27), L = 112, c = t % L;
      k.sky(0, sea); k.sun(W * .84, H * .14);
      k.clouds(t, [['cloud', W * .4, H * .06, .15], ['cloudSmall', W * .05, H * .2, .25]]);
      k.ridge(sea, H * .1, .05, .12, 3.1, '#c3e0f7', '#ffffff', u => u > .5 ? 1 : .2);
      k.water(0, sea, W, H, t);
      for (let i = 0; i < 3; i++) k.d('gull', (Math.floor(t / 3) + i) % 2, ((t * .7 + i * 40) % (W + 30)) - 15, H * .16 + i * 7);
      /* the cliff and the lighthouse */
      for (let x = 0; x < cx + 14; x++) {
        const y = cliff + Math.max(0, x - cx) * 2 + (x % 7 === 3 ? 1 : 0);
        for (let yy = y; yy < H; yy++) { const n = (x * 13 + yy * 7 + (yy >> 2) * 5) % 17; k.rect(x, yy, 1, 1, n < 2 ? 'X' : n < 4 ? 'j' : (yy - y) % 9 === 8 && x % 3 ? 'X' : 'x'); }
        k.rect(x, y, 1, 3, 'G'); k.rect(x, y, 1, 1, 'g'); if (x % 5 === 1) k.rect(x, y + 3, 1, 2, 'h');
      }
      k.rect(0, H - 4, cx + 14, 4, 'c'); for (let x = 1; x < cx + 14; x += 4) k.rect(x + (t % 4), H - 4, 2, 1, 'W');
      const lz = sz('lighthouse'), lx = Math.round(W * .1), ly = cliff - lz.h + 3;
      /* the beam: a wedge of light that swings slowly over the water, laid in dots */
      const ox = lx + 9, oy = ly + 7, a = Math.sin(t * .05) * .22 + .12;
      g.fillStyle = 'rgba(255,243,176,.6)';
      for (let r = 6; r < W * .75; r += 1) { const spread = 1 + r * .06, yy = oy + Math.tan(a) * r; for (let dy = -spread; dy <= spread; dy++) { const x = ox + r, y = Math.round(yy + dy); if ((x + y) % 2 === 0 && y < sea + 8 && (r < W * .55 || (x + y * 3) % 5)) g.fillRect(x, y, 1, 1); } }
      k.d('lighthouse', 0, lx, ly); k.at('bush', 0, lx - 12 < 0 ? lx + 22 : lx - 14, cliff + 2); k.at('daisy', 0, lx + 20, cliff + 1);
      /* the jetty and the crates of bottles */
      const jy = sea + 3, j0 = cx - 2, j1 = Math.round(W * .68);
      k.rect(j0, jy, j1 - j0, 3, 'n'); k.rect(j0, jy + 2, j1 - j0, 1, 'N'); for (let x = j0 + 3; x < j1; x += 8) k.rect(x, jy + 3, 2, H - jy, 'N');
      [0, 1].forEach(i => k.d('crate', 0, j0 + 4 + i * 11, jy - 8));
      k.d('bottle', 0, j0 + 26, jy - 12); k.d('bottle', 0, j0 + 34, jy - 12);
      /* three boats in, one after another; a coin as each one ties up */
      for (let i = 0; i < 3; i++) {
        const start = i * 18, q = (c - start) / 46, x = lerp(W + 4, j1 - 6 + i * 15, q), bob = Math.round(Math.sin(t * .3 + i) * .8);
        if (c >= start) k.d('sailboat', Math.floor(t / 4 + i) % 2, x, jy - 10 + i * 4 + bob);
        const tied = c - start - 46; if (tied >= 0 && tied < 9) k.d('coin', (t + i) % 3, j1 - 2 + i * 15, jy - 18 - tied * 2);
      }
    },

    /* a reminder flies from the clinic's mailbox; the patient walks back to the door */
    clinic(g, W, H, t) {
      const k = kit(g, W, H), gy = H - 10, L = 80, c = t % L;
      k.sky(0, gy); k.sun(W * .88, H * .13);
      k.clouds(t, [['cloud', W * .3, H * .06, .15], ['cloudSmall', W * .7, H * .2, .22]]);
      k.ridge(gy - 22, H * .2, .045, .11, 1.3, '#c3e0f7', '#ffffff'); k.ridge(gy - 14, H * .12, .07, .16, 2.2, '#9fcbee');
      k.hills(gy - 3, 2, 26);
      k.ground(gy);
      const cz = sz('clinic'), cx0 = Math.round(W * .05);
      for (let x = cx0 + cz.w; x < W * .62; x += sz('fence').w - 2) k.at('fence', 0, x, gy);
      k.at('clinic', 0, cx0, gy); k.d('tooth', 0, cx0 + 16, gy - cz.h + 3);
      k.at('pinkFlower', 0, cx0 + 3); k.at('daisy', 0, cx0 + 8, gy); k.at('blueFlower', 0, cx0 + 30, gy);
      const mx = cx0 + cz.w + 3; k.at('mailbox', 0, mx, gy);
      k.at('lamppost', 0, W * .5, gy); k.at('bench', 0, W * .56, gy); k.at('chick', Math.floor(t / 4) % 2, W * .6, gy);
      k.at('tree', 0, W - 30, gy); k.at('bush', 0, W * .74, gy);
      const far = W - 22, door = cx0 + 16;
      const px = c < 24 ? far : c < 64 ? lerp(far, door, (c - 24) / 40) : door;
      if (c < 18) { const q = c / 17; k.d('envelope', 0, lerp(mx + 2, far, q), lerp(gy - 16, gy - 22, q) - Math.sin(q * Math.PI) * 22); }
      if (c < 74) k.at('folk', 9 + (c >= 18 && c < 24 ? 2 : c >= 24 && c < 64 ? c % 2 : 0), px, gy);
      if (c >= 60 && c < 76) k.d('heart', 0, door + 1, gy - 26 - (c % 2));
      k.d('gull', Math.floor(t / 3) % 2, ((t * .8) % (W + 20)) - 10, H * .3);
    },

    /* the petition crossed out; three steps, a phone, and the free room is booked */
    campus(g, W, H, t) {
      const k = kit(g, W, H), gy = H - 10, L = 80, c = t % L, booked = c >= 50;
      k.sky(0, gy); k.sun(W * .1, H * .13);
      k.clouds(t, [['cloud', W * .45, H * .05, .14], ['cloudSmall', W * .15, H * .24, .2]]);
      k.ridge(gy - 24, H * .2, .045, .11, 2.3, '#c3e0f7', '#ffffff'); k.ridge(gy - 14, H * .12, .07, .16, 1.2, '#9fcbee');
      k.hills(gy - 3, 2, 22);
      k.ground(gy);
      const hz = sz('hall'), hx = W - hz.w - 4, hy = gy - hz.h + 2;
      k.at('tree', 0, hx - 26, gy); k.at('pine', 0, W - 12, gy);
      k.d('hall', 0, hx, hy);
      [11, 24].forEach(y => [6, 22, 38].forEach(x => k.d(x === 38 && y === 11 && !booked ? 'roomFree' : 'roomBusy', 0, hx + 1 + x, hy + 1 + y, { outline: false })));
      if (booked && c < 58) k.d('star', 0, hx + 1 + 38 + 3, hy + 3 - (c % 2));
      /* the notice board with the old petition, crossed out */
      k.at('board', 0, 4, gy); k.d('scroll', 0, 6, gy - 25); k.d('cross', 0, 9, gy - 22);
      k.at('bike', 0, 24, gy);
      const doorX = hx + 24, steps = [0, 1, 2].map(i => Math.round(lerp(42, doorX - 14, i / 2)));
      steps.forEach((x, i) => { k.rect(x, gy - 6, 9, 8, 'K'); k.rect(x + 1, gy - 5, 7, 6, c >= i * 15 + 4 && c < 70 ? 'u' : 'w'); k.d('digit', i + 1, x + 3, gy - 5, { outline: false }); });
      const px = c < 44 ? lerp(34, doorX, c / 44) : doorX;
      if (c < 66) k.at('folk', 3 + (c < 44 ? c % 2 : c >= 50 && c < 58 ? 2 : 0), px, gy);
      if (c >= 40 && c < 64) k.d('phone', 0, px + 1, gy - 32);
      /* someone else leaving for class */
      const ox = lerp(doorX + 6, -12, ((t + 40) % 120) / 120);
      k.at('folk', 12 + Math.floor(t / 2) % 2, ox, gy);
    },

    /* one brief in, a robot, ads in four looks along the belt, out to three places */
    studio(g, W, H, t) {
      const k = kit(g, W, H), gy = H - 10;
      k.sky(0, gy); k.sun(W * .94, H * .16);
      k.clouds(t, [['cloud', W * .2, H * .06, .15], ['cloudSmall', W * .55, H * .2, .25], ['cloud', W * .8, H * .1, .1]]);
      k.ridge(gy - 22, H * .26, .03, .08, 1.3, '#c3e0f7', '#ffffff'); k.ridge(gy - 12, H * .14, .05, .12, 2.2, '#9fcbee');
      k.hills(gy - 3, 2, 30);
      k.ground(gy);
      const c0 = Math.round(W * .2), c1 = Math.round(W * .52), by = gy - 7;
      k.at('scroll', 0, c0 - 46, gy); k.at('robot', t % 14 === 0 ? 1 : 0, c0 - 18, gy);
      k.rect(c0 - 1, by - 1, c1 - c0 + 2, 6, 'K'); k.rect(c0, by, c1 - c0, 4, 'X');
      for (let x = c0 + 2 + (t % 6); x < c1 - 1; x += 6) k.rect(x, by + 1, 2, 2, 'j');
      for (let x = c0 + 3; x < c1; x += 14) k.rect(x, by + 5, 2, gy - by - 4, 'K');
      const az = sz('adcard'), span = c1 - c0 - az.w, nCards = Math.max(4, Math.floor(span / 18));
      for (let i = 0; i < nCards; i++) k.d('adcard', i % 4, c0 + ((t + i * span / nCards) % span), by - az.h + 1);
      const gz = sz('globe'), gx = c1 + 8; k.at('globe', 0, gx, gy);
      /* three places: a pavilion, a cottage, a windmill, each with its pennant */
      const spots = [['chhatri', W * .66], ['cottage', W * .78], ['windmill', W * .9]];
      spots.forEach(([n, x], i) => { k.at(n, n === 'windmill' ? Math.floor(t / 2) % 2 : 0, x, gy); k.at('pennant', i * 2 + 1, x - 8, gy); });
      spots.forEach(([n, x], i) => { const q = ((t + i * 14) % 42) / 30; if (q <= 1) k.d('adcard', (i + 1) % 4, lerp(gx + gz.w / 2, x + sz(n).w / 2 - az.w / 2, q), lerp(gy - gz.h, gy - sz(n).h - 10, q) - Math.sin(q * Math.PI) * 26); });
    },
  };

  function mount(cv, name, opt = {}) {
    const draw = SCENES[name]; if (!draw) return null;
    const g = cv.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let t = opt.t0 || 0, on = false, raf = 0, last = 0, alive = true;
    const pxOf = opt.px || ((w, h) => Math.max(2, Math.round(Math.min(w / 165, h / 124))));
    const paint = () => { g.imageSmoothingEnabled = false; g.clearRect(0, 0, cv.width, cv.height); draw(g, cv.width, cv.height, reduce.matches ? (opt.still || 60) : t, typeof opt.args === 'function' ? opt.args(cv.width, cv.height) : opt.args); };
    const size = () => { const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; const px = pxOf(r.width, r.height); cv.dataset.px = px; const w = Math.ceil(r.width / px), h = Math.ceil(r.height / px); if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; } paint(); };
    const tick = now => { raf = 0; if (!alive || !on) return; raf = requestAnimationFrame(tick); if (now - last < 125) return; last = now; t++; paint(); };
    const wake = () => { if (alive && on && !raf && !reduce.matches && !document.hidden) raf = requestAnimationFrame(tick); };
    const ro = new ResizeObserver(size), io = new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; wake(); });
    ro.observe(cv); io.observe(cv); document.addEventListener('visibilitychange', wake); size();
    return { stop() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', wake); }, paint };
  }
  G.PixelScenes = { SCENES, mount, kit };
})(window);
