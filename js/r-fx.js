/* r-fx.js - how one world gives way to the next, on any page that loads it (the docs and
   heyrav.in both do).

   Every switch, into every world, lays pulli: Kolam's flour dots are set out from where the
   switch was pressed, then each opens into a diamond of the lattice and the diamonds join
   into the new page, in the arriving world's colours.

   The design system does the switch as a view transition: the old world is held as a
   picture and the new one is revealed over it. This file draws that reveal
   (heyravWorlds.reveal): every frame it reshapes the new world's clip (--w-clip) and
   paints over the change on a canvas that rides along in the transition (its own
   view-transition-name, so it stays live and on top).

   The other reveals are kept to compare (on localhost, a bench in the corner tries each):
     Studio  - ink: a blot of ink spreads from the key, lobes and drops ahead of it
     Pixel   - dither: the page flips cell by cell, a wave of coloured pixels at the front
     Kolam   - pulli: flour dots are laid out from the key, then each opens into a diamond of
               the lattice and the diamonds join into the new page (weave is the other try)
     Sunken  - tide: water rises from below, swelling under the key, foam and bubbles
     Aurora  - curtain: a curtain of light parts from the key
   and anything else through a portal: a ragged rift with a dark, glittering rim.

   The glitch below is the hero word's, kept to compare: the page tears into
   bands of the new world, the two worlds jolt apart in steps, colour fringes run along the
   tears and code flickers through, in the arriving world's colours (Studio's are the hero's
   own --g-a/b/c). The per-world reveals above are the 'world' set, kept to compare.

   Hybrids: any reveal can be crossed with the glitch (mixGlitch). It runs as itself and is
   hit by short bursts: in each it stutters back or skips ahead, torn bands of the new world
   flash in elsewhere, both worlds jolt, and fringes and code flicker along the tears.

   The pulse (the key's own rings, rippling out in the arriving world's colours) is kept to compare too.

   Reduced motion never gets here (the system switches in one frame), and a browser
   without view transitions switches at once. */
(() => {
  const root = document.documentElement;
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const NATIVE = { studio: 'ink', pixel: 'dither', kolam: 'pulli', sunken: 'tide', aurora: 'curtain' };
  const FX_NAMES = ['native', 'world', 'glitch', 'ripple', 'pulse', 'portal', 'ink', 'dither', 'pulli', 'weave', 'tide', 'curtain', 'circle'];
  let pick = 'native', mix = false, freeze = null, lastT = null; // freeze, lastT: localhost checks only
  if (LOCAL) try { const q = new URLSearchParams(location.search); pick = q.get('fx') || sessionStorage.getItem('hr-fx') || 'native'; mix = q.has('mix') || sessionStorage.getItem('hr-fx-mix') === '1'; } catch {}

  /* ---------- small tools ---------- */
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const io = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const out = p => 1 - Math.pow(1 - p, 3);
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  /* a ragged edge round a circle: a sum of sines in the angle, roughly -1..1 */
  const wobble = (rnd, k0, k1, fall) => {
    const h = []; let n = 0;
    for (let k = k0; k <= k1; k++) { const a = Math.pow(k, -fall); h.push([k, rnd() * TAU, rnd() * 2 - 1, a]); n += a; }
    return (a, t = 0) => { let v = 0; for (const [k, ph, w, amp] of h) v += amp * Math.sin(k * a + ph + w * t); return v / n * 1.6; };
  };
  const f = v => v.toFixed(1);
  const NONE = 'circle(0px at 0px 0px)';
  const poly = pts => 'polygon(' + pts.map(q => f(q[0]) + 'px ' + f(q[1]) + 'px').join(',') + ')';
  const loop = pts => 'M' + pts.map(q => f(q[0]) + ' ' + f(q[1])).join('L') + 'Z';
  const trace = (c, pts) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
  const alpha = (hex, a) => { const m = /^#?(..)(..)(..)$/.exec(hex || ''); return m ? `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})` : `rgba(255,255,255,${a})`; };
  /* WCAG contrast of two #rrggbb colours (1 if either is not one) */
  const lum = h => { const m = /^#?(..)(..)(..)$/.exec(h || ''); if (!m) return null; return [1, 2, 3].map(i => { const v = parseInt(m[i], 16) / 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0); };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); if (x == null || y == null) return 1; return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  /* the arriving world's own colours, in the theme it will be seen in */
  function tones(id, dark) {
    const w = (window.heyravWorlds && window.heyravWorlds.get(id)) || {}, c = w.chips || ['#ffffff', '#161616', '#bbfff0'];
    const t = (w.col && w.col[dark ? 'd' : 'l']) || {}, hex = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v : null;
    return { chips: c, ink: hex(t.ink) || (dark ? '#f2f2f2' : '#161616'), paper: hex(t.paper) || (dark ? '#111111' : '#ffffff'), accent: hex(t.accent) || c[2] };
  }

  /* ---------- the reveals: each gives { dur, clip(p), draw(c, p, dt), vars(p)? } ---------- */
  const FX = {
    /* the hero's ripple (tools: hero-2026-09-11-monochrome): a train of crests leaves the key
       behind one bright contact ring; the aurora's green, cyan and magenta wash through the
       wake and die out, and the new world comes in under a soft edge, pushed a touch outward */
    ripple({ x, y, r, W, H }) {
      const far = r * 1.12, SOFT = Math.max(60, r * .16), K = 26 / r, TRAIL = 2.4 / r;
      const AUR = ['rgba(141,232,172,', 'rgba(150,236,240,', 'rgba(236,170,250,'];
      const front = p => far * io(p) + SOFT;
      return {
        dur: 1400,
        clip: p => p <= 0 ? NONE : 'inset(-40px)',
        vars(p) {
          const F = front(p), e = Math.max(0, F - SOFT);
          return { '--w-mask': `radial-gradient(circle at ${f(x)}px ${f(y)}px, #000 ${f(e)}px, transparent ${f(F)}px)`,
            '--w-new-t': `scale(${(1 + .012 * (1 - io(p))).toFixed(4)})`, '--w-old-t': `scale(${(1 - .006 * Math.sin(Math.PI * p)).toFixed(4)})` };
        },
        draw(c, p) {
          const F = front(p) - SOFT * .5, fade = clamp(1 - (p - .75) / .25); if (F <= 0 || !fade) return;
          // the wash: the aurora's three stops in a band trailing the front
          const w0 = Math.max(0, F - r * .45), g = c.createRadialGradient(x, y, w0, x, y, F + SOFT * .4);
          g.addColorStop(0, AUR[2] + '0)'); g.addColorStop(.45, AUR[2] + (.22 * fade) + ')'); g.addColorStop(.75, AUR[1] + (.3 * fade) + ')'); g.addColorStop(.92, AUR[0] + (.34 * fade) + ')'); g.addColorStop(1, AUR[0] + '0)');
          c.fillStyle = g; c.fillRect(0, 0, W, H);
          // the crests: emitted while the front moves, slower than it, dying behind it
          const sp = TAU / K * .5; // crests leave the front and travel at 0.65 of its speed, so they fall behind
          for (let rr = F - (F * .35) % sp - sp * .3; rr > 0 && F - rr < r * .95; rr -= sp) {
            const a = Math.exp(-(F - rr) * TRAIL) * .55 * fade;
            c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.stroke();
            c.strokeStyle = `rgba(20,40,50,${a * .25})`; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, rr + 3, 0, TAU); c.stroke();
          }
          // the contact ring: the one the eye follows
          c.strokeStyle = `rgba(255,255,255,${.9 * fade})`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, F, 0, TAU); c.stroke();
          c.strokeStyle = AUR[1] + (.6 * fade) + ')'; c.lineWidth = 9; c.beginPath(); c.arc(x, y, F + 5, 0, TAU); c.stroke();
        },
      };
    },
    /* the hero word's glitch, page wide: bands of the new world tear in and out in steps
       (a cursor-like steps(1), never eased), the worlds jolt apart, fringes and code */
    glitch({ y, W, H, tone, rnd, g, mono }) {
      const AT = [0, .1, .21, .33, .46, .58, .7, .82, .92], COVER = [.14, .34, .2, .56, .42, .74, .9, 1, 1];
      const k = Math.min(1, W / 1280) * .6 + .4, J = [[-16, 11], [9, -7], [-6, 13], [12, -9], [-5, 5], [7, -4], [-3, 2], [0, 0], [0, 0]];
      const GL = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz0123456789{}[]<>=+-*/&|;:#$%';
      const glyphs = n => Array.from({ length: n }, () => GL[(rnd() * GL.length) | 0]).join('');
      const plan = AT.map((_, i) => {
        const bands = [];
        if (COVER[i] >= 1) bands.push([0, H]);
        else for (let Y = 0; Y < H;) { const h = 6 + Math.pow(rnd(), 2) * 96, near = Math.abs(Y + h / 2 - y) < 140; if (rnd() < COVER[i] + (near ? .25 : 0)) bands.push([Y, h]); Y += h; }
        const slivers = Array.from({ length: COVER[i] >= 1 ? 0 : 4 + ((rnd() * 5) | 0) }, () => [rnd() * W * .6, rnd() * H, W * (.15 + rnd() * .6), 1 + rnd() * 3, g[(rnd() * 3) | 0]]);
        const code = Array.from({ length: i < 5 ? 5 + ((rnd() * 6) | 0) : 0 }, () => [rnd() * W, rnd() * H, glyphs(6 + ((rnd() * 22) | 0))]);
        return { bands, slivers, code, dx: J[i].map(v => v * k) };
      });
      const step = p => { let i = 0; while (i + 1 < AT.length && p >= AT[i + 1]) i++; return i; };
      return {
        dur: 760,
        vars: p => { const d = plan[step(p)].dx; return { '--w-new-t': `translateX(${f(d[0])}px)`, '--w-old-t': `translateX(${f(d[1])}px)` }; },
        clip(p) {
          if (p <= 0) return NONE; const st = plan[step(p)];
          if (st.bands.length === 1 && st.bands[0][1] >= H) return 'inset(-40px)';
          let s = ''; for (const [Y, h] of st.bands) s += `M-40 ${f(Y)}H${W + 40}v${f(h)}H-40z`;
          return s ? `path("${s}")` : NONE;
        },
        draw(c, p) {
          const st = plan[step(p)], [nx, ox] = st.dx;
          if (ox > 0) { c.fillStyle = g[1]; c.fillRect(0, 0, ox, H); } else if (ox < 0) { c.fillStyle = g[0]; c.fillRect(W + ox, 0, -ox, H); } // the strip a jolt uncovers
          for (const [Y, h] of st.bands) { if (h >= H) continue; // a fringe on each tear, split like the word's
            c.fillStyle = g[0]; c.fillRect(nx - 4, Y - 1, W + 8, 2);
            c.fillStyle = g[1]; c.fillRect(nx + 3, Y + h - 1, W, 2);
          }
          c.globalAlpha = .75;
          for (const [sx, sy, sw, sh, col] of st.slivers) { c.fillStyle = col; c.fillRect(sx, sy, sw, sh); }
          c.globalAlpha = .7; c.fillStyle = tone.ink; c.font = `13px ${mono}`;
          for (const [cx, cy, t] of st.code) c.fillText(t, cx, cy);
          c.globalAlpha = 1;
        },
      };
    },

    /* the quiet one: the key's pulse. Rings in the arriving world's colours ripple out and
       the new world follows the first of them */
    pulse({ x, y, r, tone }) {
      const R = p => r * 1.04 * out(p), cols = tone.chips;
      return {
        dur: 620,
        clip: p => p <= 0 ? NONE : `circle(${f(R(p))}px at ${f(x)}px ${f(y)}px)`,
        draw(c, p) {
          for (let i = 0; i < 3; i++) {
            const q = clamp((p - i * .1) / .9); if (!q || q >= 1) continue;
            const rr = r * 1.04 * out(q) * (1 + i * .035), a = (1 - q) * .75;
            c.strokeStyle = alpha(/^#[0-9a-f]{6}$/i.test(cols[i]) ? cols[i] : tone.accent, a); c.lineWidth = 2.5 * (1 - q) + .5;
            c.beginPath(); c.arc(x, y, rr, 0, TAU); c.stroke();
          }
        },
      };
    },

    /* a ragged rift from the key: the new world shows through a dark rim full of glitter */
    portal({ x, y, r, W, H, tone, rnd }) {
      const R1 = r * 1.42, big = wobble(rnd, 2, 7, 1), fine = wobble(rnd, 9, 46, .55), N = 220;
      const rad = (a, p) => Math.max(0, R1 * io(p) * (1 + .17 * big(a, p * 3) + .06 * fine(a, p * 5)));
      const pts = p => { const o = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, d = rad(a, p); o.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); } return o; };
      const motes = [], cols = ['#ffffff', '#ffffff', '#fff4d6', tone.chips[2], tone.accent];
      return {
        dur: 1400,
        clip: p => p <= 0 ? NONE : poly(pts(p)),
        draw(c, p, dt) {
          const R = R1 * io(p), P = pts(p), dim = clamp(1 - (p - .5) / .45);
          if (dim > 0 && R > 2) { // the rim: a band of night that trails the edge and burns away
            c.save(); trace(c, P); c.clip();
            const g = c.createRadialGradient(x, y, R * .4, x, y, R * 1.12);
            g.addColorStop(0, 'rgba(5,6,12,0)'); g.addColorStop(.6, `rgba(5,6,12,${.9 * dim})`); g.addColorStop(1, `rgba(5,6,12,${.97 * dim})`);
            c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
          }
          c.globalCompositeOperation = 'lighter';
          const born = p < .9 ? Math.round(Math.min(110, 18 + R * .14) * dt * 60) : 0;
          for (let i = 0; i < born; i++) {
            const a = rnd() * TAU, inner = rnd() < .35, d = rad(a, p) * (inner ? .55 + rnd() * .35 : .88 + rnd() * .16);
            motes.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * (8 + rnd() * 40), vy: Math.sin(a) * (8 + rnd() * 40), age: 0, life: .35 + rnd() * .7,
              s: .5 + Math.pow(rnd(), 3) * 2.6, col: cols[(rnd() * cols.length) | 0], star: rnd() < .022, tw: 6 + rnd() * 14 });
          }
          for (let i = motes.length - 1; i >= 0; i--) {
            const m = motes[i]; m.age += dt; if (m.age > m.life) { motes.splice(i, 1); continue; }
            m.x += m.vx * dt; m.y += m.vy * dt;
            const k = (1 - m.age / m.life) * (.55 + .45 * Math.sin(m.age * m.tw));
            c.fillStyle = alpha(m.col.length === 7 ? m.col : '#ffffff', k);
            if (m.star) { // a glint: a bright point with long thin flares
              const L = 14 + m.s * 16;
              for (const [dx, dy, l] of [[1, 0, L], [0, 1, L * .8]]) {
                const g = c.createLinearGradient(m.x - dx * l, m.y - dy * l, m.x + dx * l, m.y + dy * l);
                g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${k})`); g.addColorStop(1, 'rgba(255,255,255,0)');
                c.fillStyle = g; c.fillRect(m.x - dx * l - dy * .6, m.y - dy * l - dx * .6, dx * 2 * l + dy * 1.2, dy * 2 * l + dx * 1.2);
              }
              c.fillStyle = `rgba(255,255,255,${k})`; c.beginPath(); c.arc(m.x, m.y, m.s * 1.1, 0, TAU); c.fill();
            } else if (m.s < 1.3) c.fillRect(m.x, m.y, m.s, m.s);
            else { c.beginPath(); c.arc(m.x, m.y, m.s * .7, 0, TAU); c.fill(); }
          }
          if (p < .22) { // the spark that opens it
            const k = 1 - p / .22, rr = 30 + 260 * p, g = c.createRadialGradient(x, y, 0, x, y, rr);
            g.addColorStop(0, `rgba(255,255,255,${.95 * k})`); g.addColorStop(.25, `rgba(255,246,220,${.5 * k})`); g.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
          }
          c.globalCompositeOperation = 'source-over';
        },
      };
    },

    /* Studio: a blot of ink. Lobes run at their own pace, drops land ahead of the edge */
    ink({ x, y, r, tone, rnd }) {
      const R1 = r * 1.75, lobe = wobble(rnd, 2, 6, .8), finger = wobble(rnd, 7, 30, .5), pace = wobble(rnd, 1, 5, 1), N = 180;
      const rad = (a, p) => { const sm = p * p * (3 - 2 * p), q = Math.pow(sm, Math.max(.45, 1 + .55 * pace(a))); return R1 * q * (.8 + .16 * lobe(a) + .05 * finger(a, p * 2)); };
      const pts = p => { const o = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, d = rad(a, p); o.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); } return o; };
      const drops = Array.from({ length: 14 }, () => ({ a: rnd() * TAU, k: 1.08 + rnd() * .3, at: .05 + rnd() * .45, s: 3 + rnd() * 11 }));
      const dropPts = (d, p) => { const g = clamp((p - d.at) / .18); if (!g) return null; const c0 = rad(d.a, d.at + .12) * d.k, cx = x + Math.cos(d.a) * c0, cy = y + Math.sin(d.a) * c0, s = d.s * out(g) * (1 + p);
        return Array.from({ length: 10 }, (_, i) => [cx + Math.cos(i / 10 * TAU) * s, cy + Math.sin(i / 10 * TAU) * s]); };
      return {
        dur: 1150,
        clip: p => { if (p <= 0) return NONE; let s = loop(pts(p)); for (const d of drops) { const q = dropPts(d, p); if (q) s += loop(q); } return `path("${s}")`; },
        draw(c, p) { // the wet rim, darker where the ink pools at its edge
          const k = clamp(1 - (p - .7) / .3); if (!k) return;
          const P = pts(p); trace(c, P);
          c.lineJoin = 'round'; c.strokeStyle = alpha(tone.ink, .07 * k); c.lineWidth = 12; c.stroke();
          c.strokeStyle = alpha(tone.ink, .2 * k); c.lineWidth = 2.2; c.stroke();
          for (const d of drops) { const q = dropPts(d, p); if (q) { trace(c, q); c.strokeStyle = alpha(tone.ink, .25 * k); c.lineWidth = 1.5; c.stroke(); } }
        },
      };
    },

    /* Pixel: the page flips cell by cell outward from the key, in steps, with a wave of
       the new world's colours at the front */
    dither({ x, y, r, W, H, tone }) {
      const S = 16, cols = Math.ceil(W / S), rows = Math.ceil(H / S), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      const thr = new Float32Array(cols * rows);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) thr[j * cols + i] = Math.hypot((i + .5) * S - x, (j + .5) * S - y) / r * .8 + BAY[(j & 3) * 4 + (i & 3)] / 16 * .2;
      const STEPS = 13, q = p => Math.floor(p * STEPS) / STEPS * 1.03;
      return {
        dur: 760,
        clip(p) {
          const t = q(p); if (t <= 0) return NONE; let s = '';
          for (let j = 0; j < rows; j++) for (let i = 0; i < cols;) {
            if (thr[j * cols + i] < t) { let k = i; while (k < cols && thr[j * cols + k] < t) k++; s += `M${i * S} ${j * S}h${(k - i) * S}v${S}h${(i - k) * S}z`; i = k; } else i++;
          }
          return s ? `path("${s}")` : NONE;
        },
        draw(c, p) {
          const t = q(p), band = 1.4 / STEPS, pal = tone.chips;
          for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
            const v = thr[j * cols + i]; if (v < t && v > t - band) { c.fillStyle = pal[(i * 7 + j * 13) % 3]; c.fillRect(i * S, j * S, S, S); c.fillStyle = 'rgba(20,24,61,.9)'; c.fillRect(i * S, j * S + S - 3, S, 3); }
          }
        },
      };
    },

    /* Kolam: the dots come first. A lattice of pulli is laid out from the key; behind them each
       dot opens into a diamond (the kolam's own grid, turned 45°) until the diamonds meet */
    pulli({ x, y, r, W, H, tone, rnd, under }) {
      /* when each dot is reached: its distance from the key, bent by a mix of sines (two round
         the key, one across the page) so the front undulates, then eased in, so the wave leaves
         the key slowly and gathers pace as it spreads */
      const G = 34, cols = Math.ceil(W / G) + 1, rows = Math.ceil(H / G) + 1, dots = [];
      const ph = [rnd() * TAU, rnd() * TAU, rnd() * TAU], A = .12;
      const reach = (px, py) => {
        const d = Math.hypot(px - x, py - y) / (r + G), a = Math.atan2(py - y, px - x);
        const w = .5 * Math.sin(3 * a + d * 7 + ph[0]) + .3 * Math.sin(5 * a - d * 11 + ph[1]) + .2 * Math.sin(px / W * 9 + py / H * 6 + ph[2]);
        const b = clamp(d * (1 - A) + A * (.5 + .5 * w) * Math.min(1, d * 4));   // no bend at the key itself
        return Math.acos(1 - b) / (Math.PI / 2);                                  // inverse of ease-in sine
      };
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const px = i * G + (W % G) / 2, py = j * G + (H % G) / 2; dots.push([px, py, reach(px, py)]); }
      const lay = (d, p) => clamp((p - d * .6) / .12), open = (d, p) => io(clamp((p - .12 - d * .6) / .28));
      const flour = contrast(tone.accent, under) >= 2.2 ? tone.accent : contrast(tone.ink, under) >= 2.2 ? tone.ink : tone.paper; // dots that show on the page they are laid over
      return {
        dur: 1500,
        clip(p) {
          if (p <= .12) return NONE; let s = '';
          for (const [px, py, d] of dots) { const h = open(d, p) * G * 1.02; if (h < .5) continue; s += `M${f(px)} ${f(py - h)}l${f(h)} ${f(h)}l${f(-h)} ${f(h)}l${f(-h)} ${f(-h)}z`; }
          return s ? `path("${s}")` : NONE;
        },
        draw(c, p) {
          const k = clamp(1 - (p - .82) / .18); if (!k) return;
          c.fillStyle = alpha(flour, .95 * k); c.strokeStyle = alpha(flour, .8 * k); c.lineWidth = 1.4; c.beginPath();
          for (const [px, py, d] of dots) {
            const l = lay(d, p), o = open(d, p); if (!l || o >= 1) continue;
            const rr = 2.2 * out(l) * (1 - o * .6); c.moveTo(px + rr, py); c.arc(px, py, rr, 0, TAU);
          }
          c.fill(); c.beginPath();
          for (const [px, py, d] of dots) { // the flour line round each opening diamond, gone once it is open
            const o = open(d, p); if (o <= 0 || o >= .95) continue; const h = o * G * 1.02;
            c.moveTo(px, py - h); c.lineTo(px + h, py); c.lineTo(px, py + h); c.lineTo(px - h, py); c.closePath();
          }
          c.stroke();
        },
      };
    },

    /* Kolam: the page is woven in, row by row, from either side, starting at the key's row */
    weave({ y, W, H, tone }) {
      const B = 30, rows = Math.ceil(H / B), span = .5;
      const at = j => Math.abs((j + .5) * B - y) / H * .5;
      const q = (j, p) => io(clamp((p - at(j)) / span));
      return {
        dur: 1300,
        clip(p) {
          if (p <= 0) return NONE; let s = '';
          for (let j = 0; j < rows; j++) { const w = q(j, p) * W; if (w <= 0) continue; const x0 = j % 2 ? W - w : 0; s += `M${f(x0)} ${j * B}h${f(w)}v${B}h${f(-w)}z`; }
          return s ? `path("${s}")` : NONE;
        },
        draw(c, p) {
          for (let j = 0; j < rows; j++) {
            const k = q(j, p); if (k <= 0 || k >= 1) continue;
            const left = !(j % 2), lead = left ? k * W : W - k * W, cy = j * B + B / 2, tail = left ? lead - 180 : lead + 180;
            const g = c.createLinearGradient(tail, 0, lead, 0); g.addColorStop(0, alpha(tone.accent, 0)); g.addColorStop(1, alpha(tone.accent, .95));
            c.strokeStyle = g; c.lineWidth = 2.4; c.beginPath(); c.moveTo(tail, cy); c.lineTo(lead, cy); c.stroke();
            c.fillStyle = alpha(tone.accent, 1); c.fillRect(lead - 1, j * B, 2, B);
            c.fillStyle = tone.paper; c.beginPath(); c.arc(lead, cy, 3.2, 0, TAU); c.fill();
          }
        },
      };
    },

    /* Sunken: the water rises from below, swelling under the key, with foam and bubbles */
    tide({ x, W, H, rnd }) {
      const sea = (X, p) => H + 40 - io(p) * (H + 230) + 16 * Math.sin(X / 95 + p * 7) + 9 * Math.sin(X / 41 - p * 11 + 1.3) + 5 * Math.sin(X / 19 + p * 17)
        - 140 * Math.sin(Math.PI * Math.min(p * 1.3, 1)) * Math.exp(-Math.pow((X - x) / (W * .22), 2));
      const line = p => { const o = []; for (let X = -12; X <= W + 12; X += 12) o.push([X, sea(X, p)]); return o; };
      const bubbles = [];
      return {
        dur: 1300,
        clip: p => p <= 0 ? NONE : poly(line(p).concat([[W + 12, H + 400], [-12, H + 400]])),
        draw(c, p, dt) {
          const L = line(p), k = clamp(1 - (p - .8) / .2);
          c.beginPath(); L.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]));
          c.strokeStyle = `rgba(255,255,255,${.28 * k})`; c.lineWidth = 7; c.stroke();
          c.strokeStyle = `rgba(255,255,255,${.85 * k})`; c.lineWidth = 1.8; c.stroke();
          if (p < .85) for (let i = 0; i < 5; i++) { const X = rnd() * W; bubbles.push({ x: X, y: sea(X, p) + 14 + rnd() * 120, r: 1.5 + rnd() * 4, v: 50 + rnd() * 110, age: 0, life: .5 + rnd() * .7, ph: rnd() * TAU }); }
          c.lineWidth = 1.2;
          for (let i = bubbles.length - 1; i >= 0; i--) {
            const b = bubbles[i]; b.age += dt; if (b.age > b.life) { bubbles.splice(i, 1); continue; }
            b.y -= b.v * dt; const bx = b.x + Math.sin(b.age * 9 + b.ph) * 3, a = (1 - b.age / b.life) * .7;
            c.strokeStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.arc(bx, b.y, b.r, 0, TAU); c.stroke();
          }
        },
      };
    },

    /* Aurora: a curtain of light parts from the key, its two edges glowing */
    curtain({ x, W, H, tone }) {
      const D = p => io(p) * (Math.max(x, W - x) + 240);
      const edge = (Y, p, side) => { const d = D(p), amp = Math.min(1, d / 140);
        return x + side * d + amp * (34 * Math.sin(Y / 150 + side * p * 4 + (side > 0 ? 1 : 0)) + 15 * Math.sin(Y / 57 - side * p * 6 + 2)); };
      const col = (Y0, side, p) => { const o = []; for (let Y = -20; Y <= H + 20; Y += 16) o.push([Math.max(side < 0 ? -1e4 : x, Math.min(side < 0 ? x : 1e4, edge(Y, p, side))), Y]); return o; };
      const lights = [tone.chips[1], tone.chips[2], '#8ff7ff'];
      return {
        dur: 1400,
        clip: p => p <= 0 ? NONE : poly(col(0, 1, p).concat(col(0, -1, p).reverse())),
        draw(c, p, dt, now) {
          const k = clamp(1 - (p - .78) / .22); if (!k) return;
          c.globalCompositeOperation = 'lighter';
          for (const side of [-1, 1]) {
            const L = col(0, side, p), g = c.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, alpha(lights[2], 1)); g.addColorStop(.45, alpha(lights[0], 1)); g.addColorStop(1, alpha(lights[1], 1));
            c.strokeStyle = g;
            for (const [w, a] of [[34, .1], [12, .22], [3, .85]]) { c.globalAlpha = a * k; c.lineWidth = w; c.beginPath(); L.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); }
            for (let n = 1; n <= 6; n++) { // rays that shimmer just outside the edge
              c.globalAlpha = k * .1 * (.5 + .5 * Math.sin(now / 90 + n * 1.7)); c.lineWidth = 2 + n;
              c.beginPath(); L.forEach((q, i) => { const X = q[0] + side * n * 9; i ? c.lineTo(X, q[1]) : c.moveTo(X, q[1]); }); c.stroke();
            }
          }
          c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
        },
      };
    },
  };

  /* ---------- hybrids: any reveal, hit by the glitch ---------- */
  /* any clip this file makes, as path data drawn clockwise, so unions are plain concatenation */
  function pathOf(clip, W, H) {
    if (!clip || clip === NONE) return '';
    if (clip.startsWith('path("')) return clip.slice(6, -2);
    if (clip.startsWith('inset(')) return `M-40 -40H${W + 40}V${H + 40}H-40Z`;
    const n = clip.match(/-?[\d.]+/g).map(Number);
    if (clip.startsWith('polygon(')) { let s = ''; for (let i = 0; i < n.length; i += 2) s += (i ? 'L' : 'M') + n[i] + ' ' + n[i + 1]; return s + 'Z'; }
    if (clip.startsWith('circle(')) { const [R, cx, cy] = n; if (R <= 0) return ''; let s = ''; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; s += (i ? 'L' : 'M') + f(cx + Math.cos(a) * R) + ' ' + f(cy + Math.sin(a) * R); } return s + 'Z'; }
    return '';
  }
  function mixGlitch(base, { W, H, rnd, g, mono, tone }, grid = 0) {
    const k = Math.min(1, W / 1280) * .6 + .4, quiet = base.dur < 800;
    const BURSTS = quiet ? [[.3, .1]] : [[.08, .06], [.27, .07], [.49, .08], [.71, .06]];
    const GL = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz0123456789{}[]<>=+-*/&|;:#$%';
    const plans = BURSTS.map(() => {
      const bands = []; for (let Y = 0; Y < H;) { const h = 5 + Math.pow(rnd(), 2) * 70; if (rnd() < .16) bands.push([Y, h]); Y += h; }
      const jolt = a => { const v = (rnd() < .5 ? -1 : 1) * (a + rnd() * a) * k; return grid ? Math.round(v / grid) * grid || grid : v; };
      return { bands, dx: [jolt(3), jolt(2.5)], lag: (rnd() < .6 ? -1 : 1) * (.04 + rnd() * .05),
        slivers: Array.from({ length: 3 + ((rnd() * 4) | 0) }, () => [rnd() * W * .6, rnd() * H, W * (.15 + rnd() * .5), 1 + rnd() * 3, g[(rnd() * 3) | 0]]),
        code: Array.from({ length: 3 + ((rnd() * 5) | 0) }, () => [rnd() * W, rnd() * H, Array.from({ length: 6 + ((rnd() * 18) | 0) }, () => GL[(rnd() * GL.length) | 0]).join('')]) };
    });
    const at = p => { const i = BURSTS.findIndex(([s, l]) => p >= s && p < s + l); return i < 0 ? null : { pl: plans[i], flip: (p - BURSTS[i][0]) / BURSTS[i][1] < .5 ? 1 : -.6 }; };
    return {
      dur: base.dur,
      clip(p) { const b = at(p); if (!b) return base.clip(p); let s = pathOf(base.clip(clamp(p + b.pl.lag)), W, H); for (const [Y, h] of b.pl.bands) s += `M-40 ${f(Y)}H${W + 40}v${f(h)}H-40z`; return s ? `path("${s}")` : NONE; },
      vars(p) { const b = at(p), v = base.vars ? base.vars(p) : {}; if (!b) return Object.assign({ '--w-new-t': 'none', '--w-old-t': 'none' }, v);
        return Object.assign({}, v, { '--w-new-t': `translateX(${f(b.pl.dx[0] * b.flip)}px)`, '--w-old-t': `translateX(${f(b.pl.dx[1] * b.flip)}px)` }); },
      draw(c, p, dt, now) {
        const b = at(p);
        if (!b) { base.draw && base.draw(c, p, dt, now); return; }
        const nx = b.pl.dx[0] * b.flip, ox = b.pl.dx[1] * b.flip;
        c.save(); c.translate(nx, 0); base.draw && base.draw(c, clamp(p + b.pl.lag), dt, now); c.restore();
        if (ox > 0) { c.fillStyle = g[1]; c.fillRect(0, 0, ox, H); } else if (ox < 0) { c.fillStyle = g[0]; c.fillRect(W + ox, 0, -ox, H); }
        for (const [Y, h] of b.pl.bands) { c.fillStyle = g[0]; c.fillRect(nx - 4, Y - 1, W + 8, 2); c.fillStyle = g[1]; c.fillRect(nx + 3, Y + h - 1, W, 2); }
        c.globalAlpha = .75; for (const [sx, sy, sw, sh, col] of b.pl.slivers) { c.fillStyle = col; c.fillRect(sx, sy, sw, sh); }
        c.globalAlpha = .7; c.fillStyle = tone.ink; c.font = `13px ${mono}`; for (const [cx, cy, t] of b.pl.code) c.fillText(t, cx, cy);
        c.globalAlpha = 1;
      },
    };
  }

  /* ---------- the canvas that rides in the transition ---------- */
  const style = document.createElement('style');
  style.textContent = `::view-transition-group(w-fx){animation:none;}::view-transition-old(w-fx){display:none;}::view-transition-new(w-fx){animation:none;}
html.w-switching nav,html.w-switching .fx-wrap{view-transition-name:none!important;}
#w-fx-canvas{position:fixed;left:0;top:0;pointer-events:none;z-index:2147483647;view-transition-name:w-fx;}`;
  document.head.append(style);
  let cv = null;
  function canvas(W, H) {
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'w-fx-canvas'; cv.setAttribute('aria-hidden', 'true'); }
    const d = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    document.body.append(cv);
    const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return c;
  }

  function reveal({ t, x, y, r, to }) {
    const name = pick === 'native' ? 'pulli' : pick === 'world' ? (NATIVE[to] || 'portal') : pick;   // every switch lays pulli
    if (!FX[name]) return false; // 'circle': the system's own reveal
    const W = innerWidth, H = innerHeight, dark = root.dataset.theme === 'dark';
    const cs = getComputedStyle(root), tone = tones(to, dark);
    /* the glitch's three colours: the hero's own for Studio, the arriving world's otherwise */
    const g = to === 'studio' ? ['--g-a', '--g-b', '--g-c'].map(v => cs.getPropertyValue(v).trim() || '#2bb673') : [tone.chips[2], tone.accent, tone.chips[1]];
    const under = (() => { const v = cs.getPropertyValue('--paper').trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : (dark ? '#111111' : '#ffffff'); })(); // the page the switch starts from
    const o = { x, y, r, W, H, tone, g, under, mono: cs.getPropertyValue('--mono').trim() || 'ui-monospace, monospace', rnd: rng(1 + Math.floor(Math.random() * 2e9)) };
    let fx = FX[name](o);
    if (mix && name !== 'glitch') fx = mixGlitch(fx, o, name === 'dither' ? 4 : 0);
    lastT = t; root.style.setProperty('--w-fx-d', (freeze != null ? 60000 : fx.dur + 120) + 'ms');
    root.style.setProperty('--w-clip', NONE);
    const c = canvas(W, H);
    let raf = 0, t0 = 0, last = 0, on = true;
    const end = () => { if (!on) return; on = false; cancelAnimationFrame(raf); cv && cv.remove(); root.style.removeProperty('--w-clip'); root.style.removeProperty('--w-fx-d'); root.style.removeProperty('--w-new-t'); root.style.removeProperty('--w-old-t'); root.style.removeProperty('--w-mask'); };
    const frame = now => {
      if (!on) return;
      if (!t0) t0 = now;
      const p = Math.min(freeze != null ? freeze : 1, clamp((now - t0) / fx.dur)), dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now;
      root.style.setProperty('--w-clip', fx.clip(p));
      if (fx.vars) for (const [k, v] of Object.entries(fx.vars(p))) root.style.setProperty(k, v);
      c.clearRect(0, 0, W, H); fx.draw && fx.draw(c, p, dt, now);
      if (p < 1 || freeze != null) raf = requestAnimationFrame(frame); else { c.clearRect(0, 0, W, H); ['--w-new-t', '--w-old-t', '--w-mask'].forEach(v => root.style.removeProperty(v)); }
    };
    t.ready.then(() => { raf = requestAnimationFrame(frame); }, end);
    t.finished.catch(() => {}).finally(end);
    return true;
  }

  /* ---------- on localhost: try each reveal on the real site ---------- */
  function bench() {
    if (!LOCAL || document.getElementById('hr-fx-bench') || !document.querySelector('[data-world-random]')) return;   // only where an R key is there to press
    const box = document.createElement('div'); box.id = 'hr-fx-bench'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Reveal to try (localhost only)');
    box.innerHTML = '<span>Reveal</span>' + FX_NAMES.map(n => `<button type="button" data-fx="${n}" aria-pressed="${n === pick}">${n}</button>`).join('')
      + `<button type="button" class="mix" data-mix aria-pressed="${mix}" title="Cross the picked reveal with the glitch">+ glitch</button>`;
    const s = document.createElement('style');
    s.textContent = `#hr-fx-bench{position:fixed;right:max(12px,env(safe-area-inset-right,0px));bottom:max(12px,env(safe-area-inset-bottom,0px));z-index:60;display:flex;flex-wrap:wrap;gap:4px;align-items:center;max-width:min(560px,calc(100vw - 24px));
padding:6px;border:1px solid var(--line,#ddd);border-radius:var(--r-md,10px);background:var(--panel,#fff);color:var(--ink,#161616);font:12px/1 var(--label-font,system-ui);box-shadow:var(--shadow-pop,0 8px 24px rgba(0,0,0,.12));}
#hr-fx-bench span{padding:0 6px;opacity:.6;text-transform:uppercase;letter-spacing:.08em;font-size:10.5px;}
#hr-fx-bench button{font:inherit;color:inherit;background:none;border:1px solid transparent;border-radius:var(--r-sm,6px);padding:7px 9px;cursor:pointer;}
#hr-fx-bench button[aria-pressed="true"]{border-color:currentColor;}
#hr-fx-bench .mix{border-style:dashed;border-color:currentColor;opacity:.7;}#hr-fx-bench .mix[aria-pressed="true"]{border-style:solid;opacity:1;background:var(--ink,#161616);color:var(--paper,#fff);}
#hr-fx-bench button:focus-visible{outline:2px solid var(--focus,#2563eb);outline-offset:1px;}`;
    document.head.append(s); document.body.append(box);
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-mix')) { mix = !mix; b.setAttribute('aria-pressed', String(mix)); try { sessionStorage.setItem('hr-fx-mix', mix ? '1' : '0'); } catch {} }
      else {
      pick = b.dataset.fx; try { sessionStorage.setItem('hr-fx', pick); } catch {}
      box.querySelectorAll('button[data-fx]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      }
      const key = Array.from(document.querySelectorAll('[data-world-random]')).find(k => { const q = k.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight; });
      window.heyravWorlds.random(key || b);
    });
  }

  if (LOCAL) window.HRFx = { use: n => { pick = n; }, mix: on => { mix = !!on; }, names: FX_NAMES, freeze: p => { freeze = p; }, skip: () => lastT && lastT.skipTransition() };
  const hook = () => { if (!window.heyravWorlds || !window.heyravWorlds.reveal) return false; window.heyravWorlds.reveal(reveal); bench(); return true; };
  if (!hook()) { const t = setInterval(() => { if (hook()) clearInterval(t); }, 100); setTimeout(() => clearInterval(t), 10000); }
})();
