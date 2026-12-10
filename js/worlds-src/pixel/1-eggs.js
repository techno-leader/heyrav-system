/* Pixel eggs - things to find round a page.
   Forty-odd kinds of critter and curio from the sprite library, each with its own way of
   living and its own answer to a press: a snail hides in its shell, a bird flies off and
   comes back, a pot breaks with a heart inside, a chest stays locked until the key on the
   same page is found, a ghost shows itself only when the pointer comes close, a mole pops up
   out of the ground strip. Each kind appears at most once a page, sitting on the edges of
   the page's own boxes (pictures, frames, buttons, headings), hanging under them, peeking
   round them, flying in the sky areas, or living on the strip of ground; never over words.
   A rare one is gold. Finds are kept per page and listed in the log behind the coin count.
   Used by the Pixel module: PixelEggs(ctx, hooks).place(options). */
(function (G) {
  'use strict';
  /* at: perch (on a top edge) | hang (under a bottom edge) | side (round a side edge) |
     ground (on the strip) | sky (in a sky area). idle: frames, one per tick (1/8 s). */
  const KINDS = [
    { n: 'snail', l: 'Snail', at: 'perch', idle: [0, 0, 0, 1, 1, 1], walk: .2, act: 'hide', hf: 2 },
    { n: 'frog', l: 'Frog', at: 'perch', idle: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1], act: 'hop', hf: 2, say: 'Ribbit.' },
    { n: 'bird', l: 'Bluebird', at: 'perch', idle: [0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0], act: 'flee', fly: [2, 3] },
    { n: 'butterfly', l: 'Butterfly', s: 'butterfly', at: 'perch', idle: [0, 0, 1, 1], hover: 1, act: 'flee', fly: [0, 1] },
    { n: 'ladybug', l: 'Ladybird', at: 'perch', idle: [0], walk: .35, act: 'flee', fly: [1, 0] },
    { n: 'bee', l: 'Bee', at: 'perch', idle: [0, 1], hover: 1, act: 'circle' },
    { n: 'owl', l: 'Owl', at: 'perch', idle: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 0], act: 'talk', say: 'Hoo. Linger on a heading - some hide a coin.' },
    { n: 'squirrel', l: 'Squirrel', at: 'perch', idle: [0, 0, 0, 0, 0, 0, 1, 1], act: 'run', hf: 2 },
    { n: 'duck', l: 'Duck', at: 'perch', idle: [0, 0, 1, 1], walk: .3, act: 'talk', hf: 2, say: 'Quack.' },
    { n: 'chick', l: 'Chick', at: 'perch', idle: [0, 0, 0, 1, 1, 0, 0, 0, 0, 1], act: 'hop' },
    { n: 'hedgehog', l: 'Hedgehog', at: 'perch', idle: [0], walk: .18, act: 'hide', hf: 1 },
    { n: 'crab', l: 'Crab', at: 'perch', idle: [0, 0, 1, 1], walk: .45, act: 'run' },
    { n: 'turtle', l: 'Turtle', at: 'perch', idle: [0], walk: .1, act: 'hide', hf: 1 },
    { n: 'mouse', l: 'Mouse', at: 'side', idle: [0, 0, 0, 1], act: 'peek' },
    { n: 'worm', l: 'Worm', at: 'ground', idle: [0, 0, 0, 1, 1, 1], act: 'duck' },
    { n: 'mole', l: 'Mole', at: 'ground', idle: [1], act: 'whack' },
    { n: 'fish', l: 'Fish', at: 'ground', idle: [0], act: 'leap' },
    { n: 'slime', l: 'Slime', at: 'perch', idle: [0, 0, 0, 0, 0, 1], act: 'bounce' },
    { n: 'ghost', l: 'Ghost', at: 'perch', idle: [0, 0, 1, 1], float: 1, act: 'ghost', say: 'Boo. Sorry.' },
    { n: 'bat', l: 'Bat', at: 'hang', idle: [0], act: 'flee', fly: [1, 2] },
    { n: 'spider', l: 'Spider', at: 'hang', idle: [0, 0, 0, 0, 1, 1], act: 'climb' },
    { n: 'firefly', l: 'Firefly', at: 'perch', idle: [0, 0, 0, 1, 1], hover: 1, act: 'sparkle' },
    { n: 'fox', l: 'Fox', at: 'perch', idle: [0], act: 'wake', say: 'Five more minutes.' },
    { n: 'dragonfly', l: 'Dragonfly', at: 'perch', idle: [0, 1], hover: 1, act: 'flee', fly: [0, 1] },
    { n: 'bunny', l: 'Bunny', at: 'ground', idle: [0], act: 'hop' },
    { n: 'chest', l: 'Chest', at: 'perch', idle: [0], act: 'open', hf: 1, coins: 5 },
    { n: 'key', l: 'Key', at: 'perch', idle: [0], act: 'take', say: 'A key! Something on this page is locked.' },
    { n: 'pot', l: 'Pot', at: 'perch', idle: [0], act: 'break', hf: 1 },
    { n: 'lantern', l: 'Lantern', at: 'perch', idle: [0], act: 'toggle' },
    { n: 'flowerpot', l: 'Flower pot', at: 'perch', idle: [0], act: 'grow' },
    { n: 'gift', l: 'Present', at: 'perch', idle: [0], act: 'open', hf: 1, coins: 3 },
    { n: 'balloon', l: 'Balloon', at: 'sky', idle: [0], float: 1, act: 'rise' },
    { n: 'kite', l: 'Kite', at: 'sky', idle: [0, 0, 0, 1, 1, 1], float: 1, act: 'flee', fly: [0, 1] },
    { n: 'gull', l: 'Gull', at: 'sky', idle: [0, 0, 1, 1], drift: .5, act: 'flee', fly: [0, 1] },
    { n: 'bell', l: 'Bell', at: 'hang', idle: [0], act: 'ring' },
    { n: 'crystal', l: 'Crystal', at: 'perch', idle: [0, 0, 0, 0, 0, 0, 0, 0, 1], act: 'sparkle' },
    { n: 'teacup', l: 'Tea', at: 'perch', idle: [0, 0, 0, 1, 1, 1], act: 'talk', say: 'Still warm.' },
    { n: 'candle', l: 'Candle', at: 'perch', idle: [0, 0, 1, 1], act: 'sparkle' },
    { n: 'telescope', l: 'Telescope', at: 'perch', idle: [0], act: 'talk', say: 'A star, far off. Make a wish.' },
    { n: 'hourglass', l: 'Hourglass', at: 'perch', idle: [0], act: 'flip' },
    { n: 'dice', l: 'Die', at: 'perch', idle: [0], act: 'roll' },
    { n: 'pinwheel', l: 'Pinwheel', at: 'perch', idle: [0, 0, 1, 1, 2, 2, 3, 3], act: 'spin' },
    { n: 'campfire', l: 'Campfire', at: 'perch', idle: [0, 0, 1, 1], act: 'sparkle' },
    { n: 'map', l: 'Map', at: 'perch', idle: [0], act: 'open', hf: 1, say: 'X marks the spot.' },
  ];

  G.PixelEggs = function (ctx, hooks) {
    const doc = document, SP = G.PixelSprites, KEY = 'hr-px-found:' + location.pathname;
    let found = new Set(); try { found = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch {}
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch {} };
    const mk = (cls, parent = doc.body) => { const el = doc.createElement('div'); el.className = cls; el.setAttribute('aria-hidden', 'true'); parent.append(el); ctx.cleanup(() => el.remove()); return el; };
    const layer = mk('px-eggs'), fixed = mk('px-eggs-fixed');
    const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 7;
    const S = () => (innerWidth < 700 ? 2 : 3);
    /* a heading's box is its words, not its line box */
    const rectOf = el => { if (/^H[1-6]$/.test(el.tagName)) { const rg = doc.createRange(); rg.selectNodeContents(el); const b = rg.getBoundingClientRect(), f = parseFloat(getComputedStyle(el).fontSize) * .2; if (b.width) return { left: b.left, right: b.right, width: b.width, top: b.top + f, bottom: b.bottom, height: b.height - f }; } return el.getBoundingClientRect(); };
    /* things on a part of the page that stays put while the rest scrolls over it live inside that part */
    const pinned = el => { for (let p = el; p && p !== doc.body; p = p.parentElement) { const pos = getComputedStyle(p).position; if (pos === 'fixed' || pos === 'sticky') return p; } return null; };
    const eggs = [];

    /* ---------- frames, gold ones for the rare find ---------- */
    const GOLD = (() => { const m = {}; for (const [c, hex] of Object.entries(SP.PAL)) { if ('Kkz'.includes(c)) continue; const n = parseInt(hex.slice(1), 16), L = ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; m[c] = L < .35 ? 'Q' : L < .6 ? 'Y' : L < .82 ? 'y' : 'u'; } return m; })();
    const framesOf = (n, gold) => SP.S[n].map((f, i) => gold ? SP.render(f.map(r => [...r].map(c => GOLD[c] || c).join(''))) : SP.canvas(n, i));
    const fits = (n) => { const fr = SP.S[n]; return { w: Math.max(...fr.map(f => Math.max(...f.map(r => r.length)))) + 2, h: Math.max(...fr.map(f => f.length)) + 2 }; };

    /* ---------- one egg ---------- */
    function make(k, spot, gold, parent) {
      const el = doc.createElement('div'); el.className = 'px-egg px-egg-' + k.n + (gold ? ' gold' : '');
      const body = doc.createElement('div'); body.className = 'px-egg-b';
      const cv = doc.createElement('canvas'), z = fits(k.n); cv.width = z.w; cv.height = z.h;
      body.append(cv); el.append(body); parent.append(el);
      const e = { k, el, body, cv, g: cv.getContext('2d'), z, spot, gold, frames: framesOf(k.n, gold), t: Math.floor(Math.random() * 20), dx: 0, dy: 0, dir: Math.random() < .5 ? -1 : 1, hold: null, timer: 0, perm: null, on: false, last: -1, away: false };
      if (k.n === 'flowerpot') e.perm = 0;
      if (k.at === 'hang' && k.n === 'spider') { e.thread = doc.createElement('i'); e.thread.className = 'px-thread'; el.prepend(e.thread); }
      if (k.n === 'fish') { e.pool = doc.createElement('canvas'); const p = SP.canvas('puddle', 0); e.pool.width = p.width; e.pool.height = p.height; e.pool.getContext('2d').drawImage(p, 0, 0); e.pool.className = 'px-pool'; el.prepend(e.pool); e.hidden = true; }
      if (k.act === 'peek' || k.n === 'mole') e.hidden = true;
      ctx.on(el, 'click', ev => { ev.stopPropagation(); press(e); });
      eggs.push(e); return e;
    }
    function frame(e) {
      if (e.hidden && e.k.n !== 'fish') return -1;
      if (e.hold != null) return e.hold;
      if (e.perm != null) return e.perm;
      if (e.flying || (e.spot.at === 'sky' && e.k.fly && e.k.at !== 'sky')) return e.k.fly[e.t % e.k.fly.length];
      if (e.fast) return e.k.idle.length > 1 ? e.k.idle[(e.t * 3) % e.k.idle.length] : 0;
      return e.k.idle[e.t % e.k.idle.length];
    }
    function paint(e) {
      const f = frame(e), s = S();
      if (f !== e.last) { e.g.clearRect(0, 0, e.z.w, e.z.h); if (f >= 0) { const c = e.frames[f]; e.g.drawImage(c, Math.floor((e.z.w - c.width) / 2), e.z.h - c.height); } e.last = f; }
      e.cv.style.width = e.z.w * s + 'px'; e.cv.style.height = e.z.h * s + 'px';
      const flip = (e.k.walk || e.k.act === 'run' || e.k.drift) && e.dir < 0 ? ' scaleX(-1)' : '';
      e.body.style.transform = `translate(${Math.round(e.dx) * s}px,${Math.round(e.dy) * s}px)${flip}`;
    }

    /* ---------- where each sits ---------- */
    function seat(e) {
      const s = S(), w = e.z.w * s, h = e.z.h * s, sp = e.spot;
      if (sp.at === 'ground') { const left = hooks.left ? hooks.left() : 0; e.el.style.left = Math.round(left + (innerWidth - left) * sp.u - w / 2) + 'px'; e.el.style.bottom = Math.round(hooks.foot() - (e.k.n === 'mole' || e.k.n === 'worm' ? 3 * s : e.k.n === 'fish' ? 2 * s : 0)) + 'px'; e.range = [-14, 14]; return; }
      const r = rectOf(sp.el), o = e.el.parentNode.getBoundingClientRect(), ox = o.left, oy = o.top;
      if (!r.width) { e.el.hidden = true; return; } e.el.hidden = false;
      let x, y;
      if (sp.at === 'perch') { x = r.left + (r.width - w) * sp.u; y = r.top - h + s * (e.k.hover || e.k.float ? -4 : 1); }
      else if (sp.at === 'hang') { x = r.left + (r.width - w) * sp.u; y = r.bottom + (e.thread ? 16 * s : -s); }
      else if (sp.at === 'in') { x = r.left + (r.width - w) * sp.u; y = r.bottom - h - 3 * s; }
      else if (sp.at === 'side') { x = sp.side < 0 ? r.left - w + 4 * s : r.right - 4 * s; y = r.top + (r.height - h) * sp.u; }
      else { x = r.left + (r.width - w) * sp.u; y = r.top + (r.height * .5 - h) * sp.v + 8; }
      e.el.style.left = Math.round(x - ox) + 'px'; e.el.style.top = Math.round(y - oy) + 'px';
      e.range = sp.at === 'perch' || sp.at === 'in' ? [(r.left - x) / s, (r.right - x - w) / s] : [-30, 30];
      if (e.thread) { e.thread.style.height = 16 * s + 'px'; e.thread.style.top = -16 * s + 'px'; }
      if (sp.side) e.dir = sp.side < 0 ? 1 : -1;
      const fade = sp.el.closest('.rv:not(.in)'); e.el.style.visibility = fade && getComputedStyle(fade).opacity < .5 ? 'hidden' : '';
    }
    const seatAll = () => eggs.forEach(e => { seat(e); paint(e); });

    /* ---------- choosing spots: page boxes, never over words, spread out ---------- */
    function place(opt = {}) {
      /* a later call tops up: kinds already out stay unique, and their spots stay taken */
      const want = (opt.count || 30) - eggs.length, r = rng(hash(location.pathname) + (opt.seed || 0) + eggs.length), s = S();
      if (want <= 0) return 0;
      const vis = el => el.offsetParent !== null || getComputedStyle(el).position === 'fixed';
      const skip = '.px-eggs,.px-eggs-fixed,.px-ground,.px-hud,nav,.d-side,.d-toc,.hr-tag,[aria-hidden="true"]';
      const texts = [...doc.querySelectorAll(opt.text || 'h1,h2,h3,h4,p,li,figcaption,blockquote,label,dt,dd,td,th,a,button,.btn,input,select,textarea,code,pre')].filter(el => vis(el) && !el.closest(skip)).map(el => el.getBoundingClientRect()).filter(b => b.width && b.height);
      const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const out = new Set(eggs.map(e => e.k.n)), kinds = shuffle(KINDS.filter(k => (!opt.kinds || opt.kinds.includes(k.n)) && !out.has(k.n)));
      /* a chest comes with its key, somewhere else on the page */
      const ci = kinds.findIndex(k => k.n === 'chest'), ki = kinds.findIndex(k => k.n === 'key');
      if (ci >= 0 && ki > ci && ci < want * .8) kinds.splice(ci + 1, 0, kinds.splice(ki, 1)[0]);
      const take = at => { const i = kinds.findIndex(k => k.at === at); return i < 0 ? null : kinds.splice(i, 1)[0]; };
      const taken = eggs.map(e => e.cv.getBoundingClientRect()), clear = (b, pad) => !texts.some(t => b.left < t.right + 2 && b.right > t.left - 2 && b.top < t.bottom + 2 && b.bottom > t.top - 2) && !taken.some(t => b.left < t.right + pad && b.right > t.left - pad && b.top < t.bottom + pad && b.bottom > t.top - pad);
      const goldDay = rng(hash(location.pathname + new Date().toDateString()))();
      let n = 0, goldAt = eggs.some(e => e.gold) ? -1 : Math.floor(goldDay * want);
      const add = (k, spot, parent) => { const pin = spot.el && pinned(spot.el); make(k, spot, n === goldAt, parent || (pin && pin.matches(':not(nav,header)') ? pin : layer)); n++; };
      /* the strip */
      if (hooks.foot && opt.ground !== false && !eggs.some(e => e.spot.at === 'ground')) [.14, .4, .64, .88].forEach(u => { const k = take('ground'); if (k && n < want) add(k, { at: 'ground', u }, fixed); });
      /* the sky */
      const skies = opt.sky ? [...doc.querySelectorAll(opt.sky)].filter(vis) : [];
      for (let tries = 0; skies.length && tries < 40 && n < want; tries++) {
        const k = kinds.find(q => q.at === 'sky'); if (!k) break;
        const el = skies[tries % skies.length], b = rectOf(el), z = fits(k.n), u = .08 + r() * .84, v = r();
        const x = b.left + (b.width - z.w * s) * u, y = b.top + (b.height * .5 - z.h * s) * v + 8, box = { left: x, right: x + z.w * s, top: y, bottom: y + z.h * s };
        if (clear(box, 90)) { taken.push(box); kinds.splice(kinds.indexOf(k), 1); add(k, { at: 'sky', el, u, v }); }
      }
      /* the boxes of the page */
      const boxSel = opt.boxes || 'img,figure,video,canvas,.fx-wrap,.vid,.tile,.shot,.mat,.card,.btn,.case-link,pre,table,.d-ex,.d-panel,.d-hero,.d-tile,.d-note';
      const picSel = opt.pictures || 'img,canvas,video,figure,.fx-wrap,.vid,.shot,.mat,.case-visual,.d-ex,.d-hero';
      /* only boxes one can see the edge of: a picture, a heading's letters, or a border, fill or shadow */
      const solid = el => { if (/^(IMG|CANVAS|VIDEO|svg|H[1-6]|HR)$/i.test(el.tagName)) return true; const cs = getComputedStyle(el); return parseFloat(cs.borderTopWidth) > 0 || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none'; };
      const anchors = shuffle([...doc.querySelectorAll(opt.anchors || boxSel + ',h2,h3,hr')].filter(el => vis(el) && !el.closest(skip) && solid(el)).flatMap(el => { const w = el.getBoundingClientRect().width; return Array(Math.max(1, Math.min(4, Math.floor(w / 320)))).fill(el); }));
      for (let pass = 0; pass < 3 && n < want; pass++) for (const el of anchors) {
        if (n >= want) break;
        const b = rectOf(el), line = el.tagName === 'HR'; if (b.width < 56 || (b.height < 16 && !line)) continue;
        const box = el.matches(boxSel) || line, pic = el.matches(picSel) && b.height > 90, order = box ? (r() < .3 ? ['hang', 'side', 'perch'] : pic && r() < .45 ? ['in', 'perch', 'hang'] : ['perch', 'hang', 'side']) : ['perch'];
        for (const at of order) {
          const k = kinds.find(q => q.at === (at === 'in' ? 'perch' : at) && !(at === 'in' && (q.hover || q.float))); if (!k) continue;
          const z = fits(k.n), w = z.w * s, h = z.h * s, u = .1 + r() * .8, side = r() < .5 ? -1 : 1;
          let x, y;
          if (at === 'perch') { x = b.left + (b.width - w) * u; y = b.top - h + s - (k.hover || k.float ? 4 * s : 0); }
          else if (at === 'hang') { x = b.left + (b.width - w) * u; y = b.bottom + (k.n === 'spider' ? 16 * s : -s); }
          else if (at === 'in') { x = b.left + 8 * s + (b.width - w - 16 * s) * u; y = b.bottom - h - 3 * s; }
          else { if (b.height < h * 2) continue; x = side < 0 ? b.left - w + 4 * s : b.right - 4 * s; y = b.top + (b.height - h) * u; }
          if (x < 4 || x + w > innerWidth - 4) continue;
          const bx = { left: x, right: x + w, top: y, bottom: y + h };
          /* a sitter overlaps its own box a little; words are tested only where it reaches past it */
          const tb = at === 'perch' ? { ...bx, bottom: Math.min(bx.bottom, b.top - 3) } : at === 'hang' ? { ...bx, top: Math.max(bx.top, b.bottom + 3) } : bx;
          if (!clear(tb, [150, 70, 36][pass]) || taken.some(t => bx.left < t.right && bx.right > t.left && bx.top < t.bottom && bx.bottom > t.top)) continue;
          taken.push(bx); kinds.splice(kinds.indexOf(k), 1); add(k, { at, el, u, side }); break;
        }
      }
      /* when the page's own boxes run out: more along the ground strip, and flyers in the open sky */
      if (n < want && hooks.foot && opt.ground !== false && opt.fill !== false) {
        const left = hooks.left ? hooks.left() : 0, span = innerWidth - left, hud = hooks.hud && hooks.hud().getBoundingClientRect(), cells = Math.floor(span / ((opt.open === false ? 22 : 18) * s));
        const hit = (a, b) => b && a.left < b.right + 12 && a.right > b.left - 12 && a.top < b.bottom && a.bottom > b.top;
        for (const u of shuffle([...Array(cells)].map((_, i) => (i + .5) / cells))) {
          if (n >= want) break;
          const k = kinds.find(q => (q.at === 'ground' || q.at === 'perch') && !q.hover && !q.float && q.act !== 'ghost'); if (!k) break;
          const z = fits(k.n), w = z.w * s, h = z.h * s, x = left + span * u - w / 2, y = innerHeight - hooks.foot() - h, bx = { left: x, right: x + w, top: y, bottom: y + h };
          if (x < left + 4 || x + w > innerWidth - 4 || !clear(bx, 6) || hit(bx, hud)) continue;
          taken.push(bx); kinds.splice(kinds.indexOf(k), 1); add(k, { at: 'ground', u }, fixed);
        }
      }
      if (n < want && opt.open !== false && opt.fill !== false) {
        const sky = mk('px-eggs-sky'), top = Math.max(0, ...[...doc.querySelectorAll('nav, header')].filter(vis).map(el => el.getBoundingClientRect().bottom)) + 24;
        const boxes = [...doc.querySelectorAll(boxSel)].filter(vis).map(el => el.getBoundingClientRect()).filter(b => b.width * b.height < innerWidth * innerHeight * .4);
        for (let tries = 0; tries < 120 && n < want; tries++) {
          const k = kinds.find(q => q.at === 'sky' || q.hover || q.float || q.n === 'bird' || q.n === 'bat' || q.n === 'ladybug'); if (!k) break;
          const z = fits(k.n), w = z.w * s, h = z.h * s, x = 24 + r() * (innerWidth - 48 - w), y = top + r() * Math.max(0, innerHeight * .6 - top - h), bx = { left: x, right: x + w, top: y, bottom: y + h };
          if (!clear(bx, 70) || boxes.some(b => bx.left < b.right && bx.right > b.left && bx.top < b.bottom && bx.bottom > b.top)) continue;
          taken.push(bx); kinds.splice(kinds.indexOf(k), 1); add(k, { at: 'sky', el: sky, u: x / (innerWidth - w), v: (y - 8) / (innerHeight * .5 - h) }, sky);
        }
      }
      seatAll(); log(); return n;
    }

    /* ---------- presses ---------- */
    const keyHere = () => eggs.some(e => e.k.n === 'key');
    const at = e => { const b = e.cv.getBoundingClientRect(); return [b.left + b.width / 2, b.top]; };
    function bubble(e, text) {
      const b = doc.createElement('div'); b.className = 'px-say px-say-egg'; b.textContent = text; doc.body.append(b);
      const [x, y] = at(e); b.style.left = Math.max(8, Math.min(innerWidth - 248, x - 20)) + 'px'; b.style.top = Math.max(8, y - 12) + 'px';
      ctx.announce(text); setTimeout(() => b.remove(), 2600);
    }
    function bits(e, name, n = 4, up = 40) {
      if (ctx.reduce()) return; const [x, y] = at(e), s = S();
      for (let i = 0; i < n; i++) {
        const c = SP.canvas(name, 0), p = doc.createElement('canvas'); p.width = c.width; p.height = c.height; p.getContext('2d').drawImage(c, 0, 0);
        p.className = 'px-bit'; p.style.cssText = `left:${x - c.width}px;top:${y}px;width:${c.width * s * .7}px;height:${c.height * s * .7}px`; doc.body.append(p);
        const a = (i / n) * Math.PI - Math.PI, d = up + Math.random() * 20;
        p.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 10}px)`, opacity: 0 }], { duration: 700, easing: 'steps(8,end)' }).onfinish = () => p.remove();
      }
    }
    const move = (e, frames, ms) => ctx.reduce() ? Promise.resolve() : e.cv.animate(frames, { duration: ms, easing: `steps(${Math.max(4, Math.round(ms / 70))},end)` }).finished.catch(() => {});
    function award(e) {
      if (found.has(e.k.n) && e.got) return; const first = !found.has(e.k.n); e.got = true;
      if (first) { found.add(e.k.n); save(); }
      const [x, y] = at(e); hooks.coinAt(x, y, e.gold ? 5 : (e.k.coins || 1)); log(true);
      if (e.gold) ctx.announce('A gold ' + e.k.l.toLowerCase() + '! Five coins.');
    }
    async function press(e) {
      const k = e.k;
      if (e.busy) return; e.busy = true;
      try {
        if (k.n === 'chest' && keyHere() && !found.has('key')) { bubble(e, 'Locked. The key is somewhere on this page.'); await move(e, [{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], 300); return; }
        switch (k.act) {
          case 'hide': award(e); e.hold = k.hf; e.timer = 40; break;
          case 'hop': award(e); if (k.say) bubble(e, k.say); e.hold = k.hf != null ? k.hf : null; await move(e, [{ transform: 'translateY(0)' }, { transform: 'translateY(-26px)' }, { transform: 'translateY(0)' }], 520); e.hold = null; break;
          case 'bounce': award(e); e.hold = 1; await move(e, [{ transform: 'translateY(0) scale(1.15,.8)' }, { transform: 'translateY(-30px) scale(.9,1.1)' }, { transform: 'translateY(0) scale(1.15,.8)' }, { transform: 'none' }], 640); e.hold = null; break;
          case 'flee': case 'rise': {
            award(e); e.flying = !!k.fly; const sx = (k.act === 'rise' ? 0 : e.dir * (240 + Math.random() * 120)), sy = -260 - Math.random() * 120;
            await move(e, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${sx}px,${sy}px)`, opacity: 0 }], 1400);
            e.away = true; e.el.style.opacity = 0; setTimeout(async () => { e.away = false; e.el.style.opacity = ''; await move(e, [{ transform: `translate(${-sx}px,${sy}px)`, opacity: 0 }, { transform: 'translate(0,0)', opacity: 1 }], 1400); e.flying = false; }, 9000 + Math.random() * 6000);
            break; }
          case 'circle': award(e); e.fast = 30; break;
          case 'talk': award(e); if (k.hf != null) { e.hold = k.hf; setTimeout(() => { e.hold = null; }, 600); } bubble(e, k.say); break;
          case 'wake': award(e); e.perm = 1; bubble(e, k.say); setTimeout(() => { e.perm = null; }, 4000); break;
          case 'run': { award(e); e.hold = k.hf != null ? k.hf : null; const [a, b] = e.range || [-20, 20]; e.goal = e.dx > (a + b) / 2 ? a : b; e.dir = Math.sign(e.goal - e.dx) || 1; break; }
          case 'peek': award(e); e.hidden = true; e.timer = 0; break;
          case 'duck': award(e); e.hidden = true; e.timer = 60; break;
          case 'whack': if (e.hidden) break; award(e); bits(e, 'star', 3); e.hidden = true; e.timer = 50; break;
          case 'leap': award(e); e.hidden = false; e.hold = 1; await move(e, [{ transform: 'translateY(0)' }, { transform: 'translateY(-46px) rotate(-30deg)' }, { transform: 'translateY(0) rotate(30deg)' }], 760); e.hold = null; e.hidden = true; break;
          case 'ghost': award(e); bubble(e, k.say); await move(e, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-40px)', opacity: 0 }], 900); e.el.style.opacity = 0; setTimeout(() => { e.el.style.opacity = ''; }, 9000); break;
          case 'climb': award(e); if (!ctx.reduce()) { e.thread.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.15)' }, { transform: 'scaleY(1)' }], { duration: 2200, easing: 'steps(14,end)' }); } await move(e, [{ transform: 'translateY(0)' }, { transform: `translateY(-${14 * S()}px)` }, { transform: 'translateY(0)' }], 2200); break;
          case 'sparkle': award(e); bits(e, 'star', 5); break;
          case 'open': award(e); e.perm = k.hf; bits(e, k.n === 'gift' ? 'star' : 'coin', 5, 50); if (k.say) bubble(e, k.say); break;
          case 'take': award(e); bubble(e, k.say); await move(e, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-36px)', opacity: 0 }], 700); e.el.style.opacity = 0; e.el.style.pointerEvents = 'none'; break;
          case 'break': award(e); e.perm = k.hf; bits(e, 'heart', 1, 30); break;
          case 'toggle': award(e); e.perm = e.perm === 1 ? null : 1; break;
          case 'grow': award(e); e.perm = Math.min(e.frames.length - 1, (e.perm || 0) + 1); if (e.perm === e.frames.length - 1) bits(e, 'star', 3); break;
          case 'ring': award(e); bits(e, 'star', 3); if (!ctx.reduce()) e.cv.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-22deg)' }, { transform: 'rotate(18deg)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(0)' }], { duration: 800, easing: 'steps(10,end)' }); break;
          case 'flip': award(e); await move(e, [{ transform: 'rotate(0)' }, { transform: 'rotate(180deg)' }], 500); e.perm = e.perm === 1 ? null : 1; break;
          case 'roll': award(e); await move(e, [{ transform: 'rotate(0)' }, { transform: 'rotate(-20deg) translateY(-12px)' }, { transform: 'rotate(15deg)' }, { transform: 'rotate(0)' }], 480); e.perm = Math.floor(Math.random() * 6); break;
          case 'spin': award(e); e.fast = 40; break;
        }
      } finally { e.busy = false; }
    }

    /* ---------- living: a tick every eighth of a second for the ones in view ---------- */
    const io = new IntersectionObserver(es => es.forEach(x => { const e = eggs.find(q => q.el === x.target); if (e) e.on = x.isIntersecting; }), { rootMargin: '80px' });
    const watch = () => eggs.forEach(e => { if (!e.watched) { e.watched = true; io.observe(e.el); } });
    ctx.cleanup(() => io.disconnect());
    let lastT = 0, near = [-999, -999];
    ctx.on(doc, 'pointermove', ev => { near = [ev.clientX, ev.clientY]; }, { passive: true });
    function tick(now) {
      if (now - lastT < 125) return; lastT = now;
      for (const e of eggs) {
        if (!e.on || e.away) continue; e.t++; const k = e.k;
        if (e.timer > 0 && --e.timer === 0) { if (k.act === 'hide') e.hold = null; if (k.act === 'duck' || k.act === 'whack') e.hidden = false; }
        if (e.fast > 0) { e.fast--; if (k.act === 'circle') { e.dx = Math.cos(e.t * .9) * 8; e.dy = Math.sin(e.t * .9) * 5 - 4; } }
        else if (k.hover) { e.dx = Math.sin(e.t * .23 + e.u0) * 6; e.dy = Math.sin(e.t * .37) * 3; }
        if (k.float && !e.busy) e.dy = Math.round(Math.sin(e.t * .25) * 1.5);
        if (k.drift) { e.dx += k.drift * e.dir; if (Math.abs(e.dx) > 40) e.dir *= -1; }
        if (e.goal != null) { const st = 2.2 * Math.sign(e.goal - e.dx); e.dx += st; if (Math.abs(e.goal - e.dx) < 2.5) { e.dx = e.goal; e.goal = null; e.hold = null; } }
        else if (k.walk && e.hold == null && e.range) { e.dx += k.walk * e.dir; if (e.dx < e.range[0] || e.dx > e.range[1] || Math.random() < .004) { e.dir *= -1; e.dx = Math.max(e.range[0], Math.min(e.range[1], e.dx)); } }
        /* the shy ones: a mouse and a ghost show themselves when the pointer comes close */
        if (k.act === 'peek' || k.act === 'ghost') {
          const b = e.el.getBoundingClientRect(), d = Math.hypot(near[0] - (b.left + b.width / 2), near[1] - (b.top + b.height / 2)), close = d < 140;
          if (k.act === 'peek' && !e.busy) { if (close && e.hidden && !e.got) e.hidden = false; else if (!close && !e.hidden) e.timer2 = (e.timer2 || 0) + 1; if (e.timer2 > 12) { e.hidden = true; e.timer2 = 0; } if (close) e.timer2 = 0; }
          if (k.act === 'ghost') e.el.classList.toggle('near', close);
        }
        /* the mole comes up for a look now and then; the fish leaps */
        if (k.n === 'mole' && !e.timer) { if (e.t % 64 === 8) e.hidden = false; if (e.t % 64 === 40) e.hidden = true; }
        if (k.n === 'fish' && e.t % 72 === 30 && !e.busy) { e.hidden = false; e.hold = 1; move(e, [{ transform: 'translateY(0)' }, { transform: 'translateY(-30px) rotate(-30deg)' }, { transform: 'translateY(0) rotate(30deg)' }], 700).then(() => { e.hold = null; e.hidden = true; }); }
        paint(e);
      }
    }
    ctx.loop((s, now) => tick(now));

    /* ---------- the log: what lives on this page, and what has been found ---------- */
    function log(bump) {
      const hud = hooks.hud && hooks.hud(); if (!hud) return;
      const kinds = [...new Set(eggs.map(e => e.k.n))], got = kinds.filter(n => found.has(n)).length;
      let f = hud.querySelector('.px-finds'); if (!f) { f = doc.createElement('b'); f.className = 'px-finds'; hud.append(f); }
      f.textContent = got + '/' + kinds.length; hud.setAttribute('aria-label', `Coins and finds: ${got} of ${kinds.length} things found on this page. Press to see them.`);
      const grid = hud.querySelector('.px-log-grid'); if (grid) fill(grid);
      if (bump) { hud.classList.remove('ding'); void hud.offsetWidth; hud.classList.add('ding'); }
    }
    function fill(grid) {
      grid.textContent = '';
      const seen = new Set();
      for (const e of eggs) {
        if (seen.has(e.k.n)) continue; seen.add(e.k.n);
        const c = SP.canvas(e.k.n, 0), cell = doc.createElement('span'), k = doc.createElement('canvas'); k.width = c.width; k.height = c.height;
        const g = k.getContext('2d'); g.drawImage(c, 0, 0);
        const got = found.has(e.k.n); if (!got) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#14183d'; g.fillRect(0, 0, k.width, k.height); }
        cell.className = 'px-log-c' + (got ? ' got' : ''); cell.title = got ? e.k.l : 'Not found yet'; cell.append(k); grid.append(cell);
      }
    }
    if (hooks.hud) {
      const hud = hooks.hud();
      const panel = doc.createElement('div'); panel.className = 'px-log'; panel.hidden = true;
      panel.innerHTML = '<b class="px-log-h"></b><div class="px-log-grid"></div>';
      hud.prepend(panel); ctx.cleanup(() => panel.remove());
      const set = open => { panel.hidden = !open; hud.classList.toggle('open', open); hud.setAttribute('aria-expanded', open); if (open) { const kinds = [...new Set(eggs.map(e => e.k.n))]; panel.querySelector('.px-log-h').textContent = `Found here: ${kinds.filter(n => found.has(n)).length} of ${kinds.length}`; fill(panel.querySelector('.px-log-grid')); } };
      ctx.on(hud, 'click', () => set(panel.hidden));
      ctx.on(doc, 'keydown', ev => { if (ev.key === 'Escape' && !panel.hidden) { set(false); hud.focus(); } });
      ctx.on(doc, 'click', ev => { if (!panel.hidden && !hud.contains(ev.target)) set(false); });
    }

    /* ---------- keep them seated as the page moves ---------- */
    let rt = 0; const reseat = () => { clearTimeout(rt); rt = setTimeout(seatAll, 120); };
    ctx.on(window, 'resize', reseat);
    const ro = new ResizeObserver(reseat); ro.observe(doc.body); ctx.cleanup(() => ro.disconnect());
    [600, 1600, 3200].forEach(ms => ctx.later(seatAll, ms));
    ctx.on(window, 'scroll', () => { clearTimeout(rt); rt = setTimeout(seatAll, 300); }, { passive: true });
    ctx.on(doc, 'transitionend', ev => { if (ev.target.classList && ev.target.classList.contains('rv')) reseat(); }, true);

    return {
      place(opt) { eggs.forEach(e => { e.u0 = Math.random() * 6; }); const n = place(opt); eggs.forEach(e => { if (e.u0 == null) e.u0 = Math.random() * 6; }); watch(); return n; },
      count: () => eggs.length,
    };
  };
  G.PixelEggs.KINDS = KINDS;
})(window);
