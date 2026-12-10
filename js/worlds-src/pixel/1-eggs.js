/* Pixel eggs - things to find round a page. Each is a small toy and a small puzzle.
   A press always gets an answer, but a thing counts as found only when it is met on its own
   terms, and each kind's terms act out one idea about design (its lesson, kept in the field
   guide behind the coin count):
     calm     sneak up slowly; a rushed pointer spooks it off          (calm converts)
     shy      poked, it hides; in a still moment it peeks out          (patience)
     lock     the key, carried to the chest                            (the curiosity gap)
     care     the teacup, carried to the pot, three times              (care compounds)
     light    lit things draw insects, scare bats; a gust blows a candle out (contrast)
     wind     scrolling makes a breeze; a strong one spins and lifts   (momentum)
     chance   a six, a pot, a parcel, a balloon                        (variable reward)
     timing   a press while it is up, in the air, lit or glinting     (timing)
     guide    an owl, a telescope and a map point at what is left     (help when stuck)
     reveal   a ghost shows only up close                              (progressive disclosure)
     threes   two presses set a pattern, the third breaks it          (introduce, repeat, twist)
     follow   a chick follows the pointer about                        (belonging)
     eco      a bee lands on a bloom, or on a pointer kept still      (one good thing brings the next)
     signal   a bell wakes the sleepers and spooks the skittish       (feedback)
     urgency  an hourglass, turned, shows everything hidden a moment  (urgency)
   The rules touch: a frog snaps at insects the lantern draws, water douses the fire, the bell
   wakes the fox. Each kind turns up at most once a page, on the edges of the page's own boxes,
   never over words; finds are kept per page; a rare one is gold; finding every one on a page
   is celebrated. Used by the Pixel module: PixelEggs(ctx, hooks).place(options). */
(function (G) {
  'use strict';
  const FAM = {
    calm: { clue: 'Startles at sudden moves.', lesson: 'Calm converts. A slow approach keeps it; a rush sends it off. Pushy funnels lose people the same way.', spook: 'Spooked. A slower approach might work.' },
    shy: { clue: 'Hides when poked; peeks out in a still moment.', lesson: 'Patience. Pressure makes things close up; a still moment lets them open.' },
    lock: { lesson: 'The curiosity gap. A locked box is a question, and an open question pulls people forward.' },
    care: { lesson: 'Care compounds. Three pours and it blooms; retention grows the same way, a little at a time.' },
    light: { lesson: 'Contrast directs attention. Light one thing and every eye, and every moth, goes to it.' },
    wind: { clue: 'Still. Waits for a strong breeze; the page makes one when it moves fast.', lesson: 'Momentum. It moves when the page moves; motion that answers the reader feels alive.' },
    chance: { lesson: 'Variable reward. Not knowing what comes out is half the pull, which is why it needs a fair limit.' },
    timing: { lesson: 'Timing. The same press at the right moment does something entirely different.' },
    guide: { lesson: 'Help at the moment of need. A hint when someone is stuck beats a manual up front.' },
    reveal: { clue: 'Only seen up close.', lesson: 'Progressive disclosure. Show a thing when it is wanted, not before.' },
    threes: { clue: 'Third time does it.', lesson: 'Introduce, repeat, twist. Two beats set a pattern; the third breaks it, and the break is what sticks.' },
    follow: { clue: 'Lonely.', lesson: 'Belonging. A thing that follows along starts to feel like one’s own.' },
    eco: { clue: 'Looks for somewhere to land: a bloom, or a pointer kept still.', lesson: 'Ecosystems. One good thing, a bloom or a still moment, brings the next for free.' },
    signal: { clue: 'Loud enough to wake things.', lesson: 'Feedback. A clear signal sets things moving nearby; every action deserves an answer.' },
    urgency: { clue: 'Turn it over.', lesson: 'Urgency focuses. For a moment everything hidden shows; used often, it stops working.' },
  };
  /* at: perch (on a top edge) | hang (under a bottom edge) | side (round a side edge) | ground
     (on the strip) | sky (in a sky area). idle: frames, one per tick (1/8 s). */
  const KINDS = [
    { n: 'bird', l: 'Bluebird', f: 'calm', at: 'perch', idle: [0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0], fly: [2, 3] },
    { n: 'butterfly', l: 'Butterfly', f: 'calm', at: 'perch', idle: [0, 0, 1, 1], hover: 1, fly: [0, 1] },
    { n: 'dragonfly', l: 'Dragonfly', f: 'calm', at: 'perch', idle: [0, 1], hover: 1, fly: [0, 1] },
    { n: 'ladybug', l: 'Ladybird', f: 'calm', at: 'perch', idle: [0], walk: .35, fly: [1, 0] },
    { n: 'squirrel', l: 'Squirrel', f: 'calm', at: 'perch', idle: [0, 0, 0, 0, 0, 0, 1, 1], hf: 2 },
    { n: 'crab', l: 'Crab', f: 'calm', at: 'perch', idle: [0, 0, 1, 1], walk: .45 },
    { n: 'duck', l: 'Duck', f: 'calm', at: 'perch', idle: [0, 0, 1, 1], walk: .3 },
    { n: 'bunny', l: 'Bunny', f: 'calm', at: 'ground', idle: [0] },
    { n: 'gull', l: 'Gull', f: 'calm', at: 'sky', idle: [0, 0, 1, 1], drift: .5, fly: [0, 1] },
    { n: 'snail', l: 'Snail', f: 'shy', at: 'perch', idle: [0, 0, 0, 1, 1, 1], walk: .2, hf: 2 },
    { n: 'turtle', l: 'Turtle', f: 'shy', at: 'perch', idle: [0], walk: .1, hf: 1 },
    { n: 'hedgehog', l: 'Hedgehog', f: 'shy', at: 'perch', idle: [0], walk: .18, hf: 1 },
    { n: 'worm', l: 'Worm', f: 'shy', at: 'ground', idle: [0, 0, 0, 1, 1, 1] },
    { n: 'mouse', l: 'Mouse', f: 'shy', at: 'side', idle: [0, 0, 0, 1], clue: 'Peeks out when nothing moves nearby.' },
    { n: 'spider', l: 'Spider', f: 'shy', at: 'hang', idle: [0, 0, 0, 0, 1, 1], clue: 'Drops in for a look when things go still.' },
    { n: 'chest', l: 'Chest', f: 'lock', at: 'perch', idle: [0], clue: 'Locked tight. The key is somewhere on this page.' },
    { n: 'key', l: 'Key', f: 'lock', at: 'perch', idle: [0], carry: 1, clue: 'Fits a lock. Carry it there.' },
    { n: 'flowerpot', l: 'Flower pot', f: 'care', at: 'perch', idle: [0], clue: 'Thirsty.' },
    { n: 'teacup', l: 'Tea', f: 'care', at: 'perch', idle: [0, 0, 0, 1, 1, 1], carry: 1, clue: 'Full to the brim. Something here is thirsty.' },
    { n: 'lantern', l: 'Lantern', f: 'light', at: 'perch', idle: [1], clue: 'Dark. Light draws company.' },
    { n: 'candle', l: 'Candle', f: 'light', at: 'perch', idle: [0, 0, 1, 1], clue: 'Goes out in a gust: a quick pass of the pointer.' },
    { n: 'campfire', l: 'Campfire', f: 'light', at: 'perch', idle: [0, 0, 1, 1], clue: 'Burning low. Wants stoking.' },
    { n: 'bat', l: 'Bat', f: 'light', at: 'hang', idle: [0], fly: [1, 2], clue: 'Asleep, and no friend of light or noise.' },
    { n: 'pinwheel', l: 'Pinwheel', f: 'wind', at: 'perch', idle: [0] },
    { n: 'kite', l: 'Kite', f: 'wind', at: 'sky', idle: [0, 0, 0, 1, 1, 1], float: 1 },
    { n: 'dice', l: 'Die', f: 'chance', at: 'perch', idle: [0], clue: 'Wants a six.' },
    { n: 'pot', l: 'Pot', f: 'chance', at: 'perch', idle: [0], clue: 'Something rattles inside.' },
    { n: 'gift', l: 'Present', f: 'chance', at: 'perch', idle: [0], clue: 'Rattles when shaken. Shake it well.' },
    { n: 'balloon', l: 'Balloon', f: 'chance', at: 'sky', idle: [0], float: 1, clue: 'Tight as a drum.' },
    { n: 'mole', l: 'Mole', f: 'timing', at: 'ground', idle: [0], clue: 'Pops up now and then. Quick.' },
    { n: 'fish', l: 'Fish', f: 'timing', at: 'ground', idle: [0], clue: 'Leaps now and then. Catch it in the air.' },
    { n: 'firefly', l: 'Firefly', f: 'timing', at: 'perch', idle: [0, 0, 0, 0, 1, 1, 1, 1], hover: 1, clue: 'Glows on and off. Catch it lit.' },
    { n: 'crystal', l: 'Crystal', f: 'timing', at: 'perch', idle: [0], clue: 'Glints now and then. Catch the glint.' },
    { n: 'owl', l: 'Owl', f: 'guide', at: 'perch', idle: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 0], clue: 'Wise, if asked.' },
    { n: 'telescope', l: 'Telescope', f: 'guide', at: 'perch', idle: [0], clue: 'Sees what is far off.' },
    { n: 'map', l: 'Map', f: 'guide', at: 'perch', idle: [0], clue: 'Rolled up.' },
    { n: 'ghost', l: 'Ghost', f: 'reveal', at: 'perch', idle: [0, 0, 1, 1], float: 1 },
    { n: 'frog', l: 'Frog', f: 'threes', at: 'perch', idle: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1] },
    { n: 'slime', l: 'Slime', f: 'threes', at: 'perch', idle: [0, 0, 0, 0, 0, 1] },
    { n: 'fox', l: 'Fox', f: 'threes', at: 'perch', idle: [0], clue: 'Fast asleep. Takes some waking.' },
    { n: 'chick', l: 'Chick', f: 'follow', at: 'perch', idle: [0, 0, 0, 1, 1, 0, 0, 0, 0, 1] },
    { n: 'bee', l: 'Bee', f: 'eco', at: 'perch', idle: [0, 1], hover: 1 },
    { n: 'bell', l: 'Bell', f: 'signal', at: 'hang', idle: [0] },
    { n: 'hourglass', l: 'Hourglass', f: 'urgency', at: 'perch', idle: [0] },
  ];
  /* kinds that come together: when one is placed, the other is placed close behind it */
  const PAIRS = [['chest', 'key'], ['flowerpot', 'teacup'], ['lantern', 'bat'], ['flowerpot', 'bee']];
  const INSECT = new Set(['butterfly', 'dragonfly', 'firefly', 'bee']);
  /* what a carried thing does to what it is dropped on */
  const USES = { key: { chest: 1 }, teacup: { flowerpot: 1, campfire: 1, slime: 1, snail: 1 } };
  const EM = { surprise: 0, ask: 1, sleep: 2, song: 3, sweat: 4 };

  G.PixelEggs = function (ctx, hooks) {
    const doc = document, SP = G.PixelSprites, KEY = 'hr-px-found:' + location.pathname;
    let found = new Set(); try { found = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch {}
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch {} };
    const mk = (cls, parent = doc.body) => { const el = doc.createElement('div'); el.className = cls; el.setAttribute('aria-hidden', 'true'); parent.append(el); ctx.cleanup(() => el.remove()); return el; };
    const layer = mk('px-eggs'), fixed = mk('px-eggs-fixed');
    const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 7;
    const S = () => (innerWidth < 700 ? 2 : 3);
    const NOW = () => performance.now();
    const snd = id => { try { G.HRSoundUI && G.HRSoundUI.cue(id); } catch {} };
    const lessonOf = k => k.lesson || FAM[k.f].lesson, clueOf = k => k.clue || FAM[k.f].clue || '';
    /* a heading's box is its words, not its line box */
    const rectOf = el => { if (/^H[1-6]$/.test(el.tagName)) { const rg = doc.createRange(); rg.selectNodeContents(el); const b = rg.getBoundingClientRect(), f = parseFloat(getComputedStyle(el).fontSize) * .2; if (b.width) return { left: b.left, right: b.right, width: b.width, top: b.top + f, bottom: b.bottom, height: b.height - f }; } return el.getBoundingClientRect(); };
    /* things on a part of the page that stays put while the rest scrolls over it live inside that part */
    const pinned = el => { for (let p = el; p && p !== doc.body; p = p.parentElement) { const pos = getComputedStyle(p).position; if (pos === 'fixed' || pos === 'sticky') return p; } return null; };
    const eggs = [];
    const by = n => eggs.find(e => e.k.n === n && !e.gone);

    /* ---------- frames, gold ones for the rare find ---------- */
    const GOLD = (() => { const m = {}; for (const [c, hex] of Object.entries(SP.PAL)) { if ('Kkz'.includes(c)) continue; const n = parseInt(hex.slice(1), 16), L = ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; m[c] = L < .35 ? 'Q' : L < .6 ? 'Y' : L < .82 ? 'y' : 'u'; } return m; })();
    const framesOf = (n, gold) => SP.S[n].map((f, i) => gold ? SP.render(f.map(r => [...r].map(c => GOLD[c] || c).join(''))) : SP.canvas(n, i));
    const fits = (n) => { const fr = SP.S[n]; return { w: Math.max(...fr.map(f => Math.max(...f.map(r => r.length)))) + 2, h: Math.max(...fr.map(f => f.length)) + 2 }; };
    const copy = (name, i) => { const c = SP.canvas(name, i), k = doc.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); return k; };

    /* ---------- geometry ---------- */
    const box = e => e.cv.getBoundingClientRect();
    const mid = e => { const b = box(e); return [b.left + b.width / 2, b.top + b.height / 2]; };
    const home = e => { const b = e.el.getBoundingClientRect(); return [b.left + b.width / 2, b.bottom]; };
    const far = (e, x, y) => { const [a, b] = mid(e); return Math.hypot(a - x, b - y); };
    /* move an egg's offset (art pixels) toward a point on screen */
    const steer = (e, x, y, k = .25, max = 4) => { const [hx, hy] = home(e), s = S(), tx = (x - hx) / s, ty = (y - hy) / s + e.z.h / 2; e.dx += Math.max(-max, Math.min(max, (tx - e.dx) * k)); e.dy += Math.max(-max, Math.min(max, (ty - e.dy) * k)); };

    /* ---------- the pointer and the breeze ---------- */
    const P = { x: -9999, y: -9999, v: 0, t: 0, moved: 0, touch: false };
    ctx.on(doc, 'pointermove', ev => { const t = ev.timeStamp, dt = Math.max(8, t - P.t), d = Math.hypot(ev.clientX - P.x, ev.clientY - P.y); if (P.t && d < 500) P.v = P.v * .5 + (d / dt * 1000) * .5; P.x = ev.clientX; P.y = ev.clientY; P.t = t; P.moved = NOW(); P.touch = ev.pointerType === 'touch'; }, { passive: true });
    ctx.on(doc, 'pointerdown', ev => { P.x = ev.clientX; P.y = ev.clientY; P.touch = ev.pointerType === 'touch'; }, { passive: true });
    /* the breeze counts only when someone made it: a wheel, a swipe or a key, not the browser restoring a scroll */
    let wind = 0, sv = 0, sy = scrollY, st = 0, userT = 0;
    ['wheel', 'touchmove', 'keydown'].forEach(ev => ctx.on(window, ev, () => { userT = NOW(); }, { passive: true }));
    ctx.on(window, 'scroll', () => { const t = NOW(), dt = Math.max(16, t - st); sv = Math.max(sv * .5, Math.abs(scrollY - sy) / dt * 1000); sy = scrollY; st = t; }, { passive: true });

    /* ---------- juice: wind-ups, squash and stretch, marks over heads, dust ---------- */
    const R = () => ctx.reduce();
    const anim = (el, frames, ms, steps) => R() ? Promise.resolve() : el.animate(frames, { duration: ms, easing: `steps(${steps || Math.max(4, Math.round(ms / 60))},end)` }).finished.catch(() => {});
    const hop = (e, h = 14, ms = 480) => anim(e.cv, [{ transform: 'none' }, { transform: 'scale(1.25,.75)', offset: .16 }, { transform: `translateY(${-h}px) scale(.85,1.15)`, offset: .5 }, { transform: 'scale(1.2,.8)', offset: .86 }, { transform: 'none' }], ms);
    const shake = (e, a = 3, ms = 300) => anim(e.cv, [{ transform: 'none' }, { transform: `translateX(${-a}px) rotate(-6deg)` }, { transform: `translateX(${a}px) rotate(6deg)` }, { transform: `translateX(${-a}px) rotate(-4deg)` }, { transform: 'none' }], ms);
    const squash = (e, ms = 180) => anim(e.cv, [{ transform: 'none' }, { transform: 'scale(1.3,.7)' }, { transform: 'none' }], ms, 3);
    function mark(e, name, i, ms = 1200) {
      if (e.mark) e.mark.remove();
      const k = copy(name, i), s = S(); k.className = 'px-emote'; k.style.width = k.width * s + 'px'; k.style.height = k.height * s + 'px';
      e.el.append(k); e.mark = k; follow(e);
      anim(k, [{ transform: 'translateX(-50%) scale(.2)' }, { transform: 'translateX(-50%) translateY(-4px) scale(1.25)', offset: .4 }, { transform: 'translateX(-50%)' }], 240, 4);
      setTimeout(() => { if (e.mark === k) { k.remove(); e.mark = null; } }, ms);
    }
    const emote = (e, i, ms) => mark(e, 'emote', i, ms);
    const follow = e => { if (e.mark) { const s = S(); e.mark.style.left = `calc(50% + ${Math.round(e.dx) * s}px)`; e.mark.style.bottom = `calc(100% + ${4 - Math.round(e.dy) * s}px)`; } };
    function bits(x, y, name, n = 4, o = {}) {
      if (R()) return; const s = S();
      for (let i = 0; i < n; i++) {
        const p = copy(name, o.frame || 0); p.className = 'px-bit'; p.style.cssText = `left:${x - p.width * s * .35}px;top:${y - p.height * s * .35}px;width:${p.width * s * .7}px;height:${p.height * s * .7}px`; doc.body.append(p);
        const a = o.up ? -Math.PI / 2 + (Math.random() - .5) * .8 : (i / n) * Math.PI * 2 + Math.random() * .4, d = (o.d || 36) + Math.random() * 18;
        p.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - (o.up ? 0 : 8)}px) scale(${o.grow || 1})`, opacity: 0 }], { duration: o.ms || 700, easing: 'steps(8,end)' }).onfinish = () => p.remove();
      }
    }
    const burst = (e, name, n, o) => { const [x, y] = mid(e); bits(x, y, name, n, o); };
    const dust = e => { const b = box(e); bits(b.left + b.width / 2, b.bottom - 4, 'puff', 3, { d: 18, grow: 1.4, ms: 420 }); };
    const glint = (e, ms = 2400) => { e.el.classList.add('glint'); clearTimeout(e.gt); e.gt = setTimeout(() => e.el.classList.remove('glint'), ms); };
    function bubble(e, text, ms = 3000) {
      const b = doc.createElement('div'); b.className = 'px-say px-say-egg'; b.textContent = text; doc.body.append(b);
      const [x] = mid(e), t = box(e).top; b.style.left = Math.max(8, Math.min(innerWidth - 248, x - 20)) + 'px'; b.style.top = Math.max(8, t - 10) + 'px';
      ctx.announce(text); setTimeout(() => b.remove(), ms);
    }

    /* ---------- the find: a beat of stillness, a flash, a ring of stars, the lesson told ---------- */
    let tellT = 0, celebrated = false;
    try { celebrated = localStorage.getItem(KEY + ':done') === '1'; } catch {}
    function tell(text, ms = 4600) {
      const hud = hooks.hud && hooks.hud(); if (!hud) return;
      let t = hud.querySelector('.px-tell'); if (!t) { t = doc.createElement('span'); t.className = 'px-tell'; hud.append(t); }
      t.textContent = text; hud.classList.add('telling'); clearTimeout(tellT); tellT = setTimeout(() => hud.classList.remove('telling'), ms);
    }
    function find(e) {
      e.freeze = NOW() + 120;
      anim(e.cv, [{ transform: 'scale(1.45)', filter: 'brightness(2.4)' }, { transform: 'scale(1.45)', filter: 'brightness(2.4)', offset: .3 }, { transform: 'scale(.9)', filter: 'none', offset: .7 }, { transform: 'none', filter: 'none' }], 380, 6);
      burst(e, 'star', 6, { d: 30 });
      const first = !found.has(e.k.n), [x, y] = mid(e);
      const goldKey = 'hr-px-gold:' + location.pathname + new Date().toDateString();
      let goldPaid = false; try { goldPaid = localStorage.getItem(goldKey) === '1'; } catch {}
      if (e.gold && !goldPaid) { try { localStorage.setItem(goldKey, '1'); } catch {} hooks.coinAt(x, y - 10, 5); tell(`A gold ${e.k.l.toLowerCase()}. ${lessonOf(e.k)}`); snd('success'); }
      if (!first) { if (!e.gold || goldPaid) snd('tick'); return; }
      found.add(e.k.n); save();
      if (!e.gold || goldPaid) { hooks.coinAt(x, y - 10, 1); tell(`${e.k.l}. ${lessonOf(e.k)}`); snd('success'); }
      log(true); setTimeout(complete, 900);
    }
    function complete() {
      const here = [...new Set(eggs.map(e => e.k.n))];
      if (celebrated || !here.length || !here.every(n => found.has(n))) return;
      celebrated = true; try { localStorage.setItem(KEY + ':done', '1'); } catch {}
      hooks.coinAt(innerWidth / 2, innerHeight / 2, 10); snd('success');
      tell(`Every one found here: ${here.length} small ideas about design, all in the field guide.`, 7000);
      eggs.filter(e => e.on).forEach((e, i) => setTimeout(() => { hop(e, 18, 520); burst(e, 'heart', 1, { up: 1, d: 30 }); }, i * 90));
    }

    /* ---------- one egg ---------- */
    function make(k, spot, gold, parent) {
      const el = doc.createElement('div'); el.className = 'px-egg px-egg-' + k.n + (gold ? ' gold' : '') + (k.carry ? ' carry' : '');
      const body = doc.createElement('div'); body.className = 'px-egg-b';
      const cv = doc.createElement('canvas'), z = fits(k.n); cv.width = z.w; cv.height = z.h;
      body.append(cv); el.append(body); parent.append(el); ctx.cleanup(() => el.remove());
      const e = { k, el, body, cv, g: cv.getContext('2d'), z, spot, gold, frames: framesOf(k.n, gold), t: Math.floor(Math.random() * 20), dx: 0, dy: 0, dir: Math.random() < .5 ? -1 : 1, hold: null, perm: null, on: false, last: -1, u0: Math.random() * 6, n: 0 };
      if (k.n === 'flowerpot') e.perm = 0;
      if (k.n === 'lantern') e.perm = 1;
      if (k.n === 'candle' || k.n === 'campfire') e.lit = true;
      if (k.n === 'spider') { e.thread = doc.createElement('i'); e.thread.className = 'px-thread'; el.prepend(e.thread); e.up = true; }
      if (k.n === 'fish') { e.pool = copy('puddle', 0); e.pool.className = 'px-pool'; el.prepend(e.pool); e.hidden = true; }
      if (k.n === 'mouse') e.hidden = true;
      if (k.n === 'mole') e.hold = 1;
      e.state = k.n === 'mouse' || k.n === 'spider' ? 'hid' : 'out';
      ctx.on(el, 'click', ev => { ev.stopPropagation(); if (NOW() - (e.dropped || 0) < 400) return; press(e); });
      if (k.carry) carry(e);
      eggs.push(e); return e;
    }
    function frame(e) {
      if (e.hidden) return -1;
      if (e.hold != null) return e.hold;
      if (e.perm != null) return e.perm;
      if (e.flying || (e.spot.at === 'sky' && e.k.fly && e.k.at !== 'sky')) return e.k.fly[e.t % e.k.fly.length];
      if (e.k.n === 'pinwheel') return Math.floor(e.spin || 0) % 4;
      if (e.fast) return e.k.idle.length > 1 ? e.k.idle[(e.t * 3) % e.k.idle.length] : 0;
      return e.k.idle[e.t % e.k.idle.length];
    }
    function paint(e) {
      const f = frame(e), s = S();
      if (f !== e.last) { e.g.clearRect(0, 0, e.z.w, e.z.h); if (f >= 0) { const c = e.frames[f]; e.g.drawImage(c, Math.floor((e.z.w - c.width) / 2), e.z.h - c.height); } e.last = f; }
      e.cv.style.width = e.z.w * s + 'px'; e.cv.style.height = e.z.h * s + 'px';
      const flip = (e.k.walk || e.k.drift || e.goal != null || e.k.f === 'calm' || e.k.f === 'follow') && e.dir < 0 ? ' scaleX(-1)' : '';
      e.body.style.transform = `translate(${Math.round(e.dx) * s}px,${Math.round(e.dy) * s}px)${flip}`;
      if (e.thread) { const len = e.up ? 5 : 16; e.thread.style.height = len * s + 'px'; e.thread.style.top = -16 * s + 'px'; e.dy = e.up ? -11 : 0; }
      follow(e);
    }

    /* ---------- where each sits ---------- */
    function seat(e) {
      if (e.gone) { e.el.hidden = true; return; }
      const s = S(), w = e.z.w * s, h = e.z.h * s, sp = e.spot;
      if (sp.at === 'ground') { const left = hooks.left ? hooks.left() : 0; e.el.style.left = Math.round(left + (innerWidth - left) * sp.u - w / 2) + 'px'; e.el.style.bottom = Math.round(hooks.foot() - (e.k.n === 'mole' || e.k.n === 'worm' ? 3 * s : e.k.n === 'fish' ? 2 * s : 0)) + 'px'; e.range = [-(left + (innerWidth - left) * sp.u - left - 20) / s, (innerWidth - (left + (innerWidth - left) * sp.u) - 20) / s]; return; }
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
      /* the kinds that play together come together */
      for (const [a, b] of PAIRS) { const ia = kinds.findIndex(k => k.n === a), ib = kinds.findIndex(k => k.n === b); if (ia >= 0 && ib >= 0 && Math.min(ia, ib) < want * .8) { const [lo, hi] = ia < ib ? [ia, ib] : [ib, ia]; kinds.splice(lo + 1, 0, kinds.splice(hi, 1)[0]); } }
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
        const x = b.left + (b.width - z.w * s) * u, y = b.top + (b.height * .5 - z.h * s) * v + 8, bx = { left: x, right: x + z.w * s, top: y, bottom: y + z.h * s };
        if (clear(bx, 90)) { taken.push(bx); kinds.splice(kinds.indexOf(k), 1); add(k, { at: 'sky', el, u, v }); }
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
        const bx0 = el.matches(boxSel) || line, pic = el.matches(picSel) && b.height > 90, order = bx0 ? (r() < .3 ? ['hang', 'side', 'perch'] : pic && r() < .45 ? ['in', 'perch', 'hang'] : ['perch', 'hang', 'side']) : ['perch'];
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
          const k = kinds.find(q => (q.at === 'ground' || q.at === 'perch') && !q.hover && !q.float); if (!k) break;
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

    /* ---------- hints: what is left, and which way ---------- */
    function nearest(from, only) {
      const [fx, fy] = mid(from); let best = null, bd = 1e9;
      for (const q of eggs) { if (q === from || q.gone || found.has(q.k.n) || (only && q.k.n !== only)) continue; const [x, y] = mid(q), d = Math.hypot(x - fx, y - fy); if (d < bd) { bd = d; best = q; } }
      return best || (only ? nearest(from) : null);
    }
    function hint(from, lead, only) {
      const q = nearest(from, only);
      if (!q) { bubble(from, `${lead} Nothing left to find here.`); return; }
      const b = box(q), up = b.bottom < 0, down = b.top > innerHeight, c = clueOf(q.k);
      bubble(from, `${lead} ${up ? 'Further up' : down ? 'Further down' : 'Close by'}: ${c.charAt(0).toLowerCase() + c.slice(1)}`, 4200);
      if (up || down) mark(from, 'arrow', up ? 0 : 1, 2400); else glint(q, 3200);
    }

    /* ---------- running off, and coming back ---------- */
    async function flee(e) {
      if (e.away || e.busy) return; e.busy = true; e.spooked = NOW();
      emote(e, EM.surprise, 800); await squash(e, 140);
      const [px] = [P.x], [mx] = mid(e);
      e.dir = px < mx ? 1 : -1;
      if (e.k.fly || e.spot.at === 'sky') {
        e.flying = true; dust(e);
        const dx = e.dir * (220 + Math.random() * 140), dy = -240 - Math.random() * 120;
        await anim(e.cv, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], 1100);
        e.away = true; e.el.style.opacity = 0; e.el.style.pointerEvents = 'none';
        setTimeout(async () => { e.away = false; e.el.style.opacity = ''; await anim(e.cv, [{ transform: `translate(${-dx}px,${dy}px)`, opacity: 0 }, { transform: 'translate(0,0)', opacity: 1 }], 1300); e.flying = false; e.el.style.pointerEvents = ''; dust(e); }, 6000 + Math.random() * 4000);
      } else if (e.spot.at === 'ground') {
        const [a, b] = e.range || [-20, 20]; e.goal = e.dir > 0 ? Math.min(b, e.dx + 60) : Math.max(a, e.dx - 60); e.hop = true;
      } else { const [a, b] = e.range || [-20, 20]; e.goal = e.dir > 0 ? b : a; e.hold = e.k.hf != null ? e.k.hf : null; dust(e); }
      e.busy = false;
    }
    let toldSpook = false;
    const spook = e => { flee(e); if (!toldSpook && e.k.f === 'calm') { toldSpook = true; setTimeout(() => bubble(e, FAM.calm.spook), 300); } };

    /* ---------- carrying: the key to the chest, the tea to whatever is thirsty ---------- */
    function carry(e) {
      let start = null, ghost = null, over = null;
      const target = (x, y) => eggs.find(q => q !== e && !q.gone && USES[e.k.n][q.k.n] && (() => { const b = box(q); return x > b.left - 18 && x < b.right + 18 && y > b.top - 18 && y < b.bottom + 18; })());
      const end = () => { if (ghost) ghost.remove(); ghost = null; start = null; e.el.style.opacity = ''; if (over) over.el.classList.remove('px-drop'); over = null; };
      ctx.on(e.el, 'pointerdown', ev => { if (ev.button) return; start = [ev.clientX, ev.clientY]; try { e.el.setPointerCapture(ev.pointerId); } catch {} });
      ctx.on(e.el, 'pointermove', ev => {
        if (!start) return;
        if (!ghost && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 6) {
          ghost = doc.createElement('canvas'); ghost.width = e.cv.width; ghost.height = e.cv.height; ghost.getContext('2d').drawImage(e.cv, 0, 0);
          ghost.className = 'px-carry'; ghost.style.width = e.cv.style.width; ghost.style.height = e.cv.style.height; doc.body.append(ghost); e.el.style.opacity = .3; snd('open');
        }
        if (!ghost) return;
        const b = ghost.getBoundingClientRect(); ghost.style.left = ev.clientX - b.width / 2 + 'px'; ghost.style.top = ev.clientY - b.height * .8 + 'px';
        const t = target(ev.clientX, ev.clientY); if (t !== over) { if (over) over.el.classList.remove('px-drop'); over = t; if (t) { t.el.classList.add('px-drop'); snd('tick'); } }
      });
      ctx.on(e.el, 'pointerup', ev => { if (!start) return; const was = !!ghost, t = was && target(ev.clientX, ev.clientY); end(); if (!was) return; e.dropped = NOW(); if (t) use(e, t); else { snd('close'); hop(e, 8, 360); dust(e); } });
      ctx.on(e.el, 'pointercancel', end);
    }
    function use(e, t) {
      const n = t.k.n;
      if (e.k.n === 'key') {
        t.perm = 1; t.open = true; hop(t, 10); burst(t, 'coin', 6, { up: 1, d: 46 }); bubble(t, 'Click. It opens.');
        e.gone = true; e.el.hidden = true; find(t); find(e); return;
      }
      /* the tea: a pour, an empty cup that fills again */
      const [x, y] = mid(t); bits(x, y - 20, 'drop', 5, { d: 22, ms: 500 }); e.perm = 2; setTimeout(() => { e.perm = null; }, 6000); find(e);
      if (n === 'flowerpot') { if (t.perm < 3) { t.perm++; hop(t, 6, 320); if (t.perm === 3) { burst(t, 'star', 5); bubble(t, 'In bloom.'); t.bloom = true; find(t); } else emote(t, EM.sweat, 900); } }
      else if (n === 'campfire') { t.lit = false; t.perm = 2; burst(t, 'puff', 4, { up: 1, d: 40, grow: 2, ms: 900 }); bubble(t, 'Hsss.'); }
      else if (n === 'slime') { anim(t.cv, [{ transform: 'none' }, { transform: 'scale(1.5,1.3)' }, { transform: 'scale(1.3,1.5)' }, { transform: 'none' }], 700); bubble(t, 'Glorp.'); }
      else if (n === 'snail') { t.state = 'out'; t.hold = null; hop(t, 6); burst(t, 'heart', 2, { up: 1 }); find(t); }
    }

    /* ---------- presses: always an answer; a find only on the thing's own terms ---------- */
    async function press(e) {
      const k = e.k, n = k.n;
      if (e.busy || e.away || e.gone) return;
      snd('press');
      switch (k.f) {
        case 'calm': {
          if (NOW() - (e.spooked || 0) < 1200) return;
          /* on a touch screen there is no approach to judge: the first tap startles, a second soon after lands it */
          if (P.touch && NOW() - (e.trust || 0) > 5000) { e.trust = NOW(); emote(e, EM.surprise, 700); hop(e, 8, 320); return; }
          e.goal = null; e.hold = null; hop(e, 10); burst(e, 'heart', 1, { up: 1, d: 26 }); find(e); return;
        }
        case 'shy': {
          if (e.state === 'peek') { e.state = 'out'; e.hidden = false; e.hold = null; e.up = false; hop(e, 6); burst(e, 'heart', 1, { up: 1, d: 26 }); find(e); return; }
          hide(e); return;
        }
        case 'lock': {
          if (n === 'chest') {
            if (e.open) { hop(e, 6); burst(e, 'coin', 2, { up: 1 }); return; }
            const key = by('key');
            if (key) { shake(e); emote(e, EM.ask, 1200); if (!e.asked) { e.asked = 1; hint(e, 'Locked.', 'key'); } return; }
            /* no key on this page: it rattles loose on the third try */
            e.n++; shake(e, 2 + e.n); if (e.n >= 3) { e.perm = 1; e.open = true; burst(e, 'coin', 6, { up: 1, d: 46 }); find(e); } return;
          }
          shake(e, 2); const chest = by('chest'); if (chest) hint(e, 'Fits a lock. Carry it there.', 'chest'); else { burst(e, 'star', 3); find(e); } return;
        }
        case 'care': {
          if (n === 'teacup') { emote(e, EM.ask, 900); bubble(e, e.perm === 2 ? 'Empty. It fills again soon.' : 'Full to the brim. Carry it to something thirsty.'); return; }
          if (e.perm === 3) { hop(e, 6); burst(e, 'star', 2, { up: 1 }); return; }
          if (by('teacup')) { emote(e, EM.sweat, 1000); bubble(e, 'Thirsty.'); return; }
          /* no cup on this page: a press is a small rain */
          bits(mid(e)[0], box(e).top - 20, 'drop', 3, { d: 16 }); e.perm++; hop(e, 6, 320); if (e.perm === 3) { e.bloom = true; burst(e, 'star', 5); find(e); } return;
        }
        case 'light': {
          if (n === 'lantern') { const on = e.perm === 1; e.perm = on ? null : 1; e.lit = on; snd(on ? 'toggle-on' : 'toggle-off'); squash(e); if (on) { burst(e, 'star', 4, { d: 24 }); find(e); } return; }
          if (n === 'campfire') { if (!e.lit) { e.lit = true; e.perm = null; burst(e, 'star', 4, { up: 1 }); return; } e.fast = 16; burst(e, 'star', 5, { up: 1, d: 44 }); hop(e, 4, 260); find(e); return; }
          if (n === 'candle') { if (P.touch) { blow(e); return; } shake(e, 1, 260); emote(e, EM.ask, 900); return; }
          if (n === 'bat') { batAway(e); return; }
          return;
        }
        case 'wind': {
          e.kick = (e.kick || 0) + 1.6; e.n++; squash(e);
          if (e.n === 2) bubble(e, 'A little breeze. It wants a strong one.');
          return;
        }
        case 'chance': {
          if (n === 'dice') {
            e.busy = true; for (let i = 0; i < 6; i++) { e.perm = Math.floor(Math.random() * 6); paint(e); await anim(e.cv, [{ transform: `rotate(${i % 2 ? 18 : -18}deg) translateY(-6px)` }, { transform: 'none' }], 70, 2); }
            e.perm = Math.floor(Math.random() * 6); e.busy = false; dust(e);
            if (e.perm === 5) { burst(e, 'coin', 3, { up: 1 }); find(e); } else emote(e, EM.sweat, 700);
            return;
          }
          if (n === 'pot') {
            if (e.perm === 1) return;
            e.n++; if (e.n < 2) { shake(e, 3); emote(e, EM.ask, 700); return; }
            e.perm = 1; dust(e); const roll = Math.random();
            if (roll < .55) burst(e, 'heart', 2, { up: 1 }); else if (roll < .9) burst(e, 'coin', 4, { up: 1, d: 40 }); else { burst(e, 'puff', 3, { up: 1, grow: 2 }); bubble(e, 'Nothing but dust. Next time.'); }
            find(e); setTimeout(() => { e.perm = null; e.n = 0; dust(e); }, 20000); return;
          }
          if (n === 'gift') {
            if (e.perm === 1) return;
            e.n++; shake(e, 2 + e.n * 2, 260 + e.n * 60); if (e.n < 3) return;
            e.perm = 1; const roll = Math.random(); burst(e, roll < .5 ? 'star' : roll < .85 ? 'heart' : 'coin', 6, { up: 1, d: 44 });
            find(e); setTimeout(() => { e.perm = null; e.n = 0; }, 20000); return;
          }
          if (n === 'balloon') { e.freeze = NOW() + 90; e.hidden = true; burst(e, 'puff', 5, { grow: 2.2, d: 30, ms: 500 }); burst(e, Math.random() < .5 ? 'star' : 'coin', 4); find(e); setTimeout(() => { e.hidden = false; anim(e.cv, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 1200); }, 15000); return; }
          return;
        }
        case 'timing': {
          if (n === 'mole') { if (e.hold === 1) { dust(e); return; } e.hold = 1; e.whackT = NOW(); burst(e, 'star', 4, { d: 26 }); find(e); return; }
          if (n === 'fish') { if (e.air) { e.caught = true; burst(e, 'heart', 2, { up: 1 }); find(e); } else { const b = box(e); bits(b.left + b.width / 2, b.bottom - 6, 'drop', 3, { up: 1, d: 18 }); } return; }
          if (n === 'firefly') { if (frame(e) === 0) { burst(e, 'star', 3); find(e); } else { e.fast = 10; emote(e, EM.surprise, 600); } return; }
          if (n === 'crystal') { if (e.hold === 1) { burst(e, 'star', 6, { d: 34 }); find(e); } else squash(e); return; }
          return;
        }
        case 'guide': {
          if (n === 'owl') { e.hold = 2; setTimeout(() => { e.hold = null; }, 1600); hint(e, 'Hoo.'); find(e); return; }
          if (n === 'telescope') { squash(e); hint(e, 'Far off,'); find(e); return; }
          if (n === 'map') { if (e.perm === 1) { e.perm = null; squash(e); return; } e.perm = 1; hint(e, 'X marks it.', by('chest') && !found.has('chest') ? 'chest' : null); find(e); return; }
          return;
        }
        case 'reveal': {
          if (!e.el.classList.contains('near') && !ctx.dark()) { e.reveal = NOW() + 2500; emote(e, EM.ask, 800); return; }
          bubble(e, 'Boo!'); hop(e, 12); spookAround(e, 300); find(e); return;
        }
        case 'threes': {
          clearTimeout(e.nt); e.n++; e.nt = setTimeout(() => { e.n = 0; }, 2600);
          if (n === 'frog') {
            if (e.n < 3) { e.hold = 1; await hop(e, 6 + e.n * 6, 360); e.hold = null; return; }
            e.n = 0; e.hold = 2; bubble(e, 'Ribbit!'); await anim(e.cv, [{ transform: 'none' }, { transform: 'scale(1.3,.7)', offset: .15 }, { transform: 'translateY(-60px) rotate(-180deg)', offset: .5 }, { transform: 'translateY(0) rotate(-360deg)', offset: .9 }, { transform: 'none' }], 820); e.hold = null; dust(e); find(e); return;
          }
          if (n === 'slime') {
            if (e.n < 3) { e.hold = 1; await anim(e.cv, [{ transform: 'scale(1.3,.7)' }, { transform: `translateY(${-8 - e.n * 8}px) scale(.8,1.2)` }, { transform: 'scale(1.25,.75)' }, { transform: 'none' }], 420); e.hold = null; return; }
            e.n = 0; split(e); find(e); return;
          }
          if (n === 'fox') { if (e.n < 3) { emote(e, EM.sleep, 900); shake(e, 1, 240); return; } e.n = 0; wake(e); return; }
          return;
        }
        case 'follow': { burst(e, 'heart', 2, { up: 1 }); hop(e, 10); e.followUntil = NOW() + 15000; find(e); return; }
        case 'eco': {
          if (e.landed) { burst(e, 'heart', 1, { up: 1 }); squash(e); find(e); e.landed = null; e.restUntil = NOW() + 4000; return; }
          e.fast = 14; emote(e, EM.surprise, 600); return;
        }
        case 'signal': { ring(e); return; }
        case 'urgency': {
          e.busy = true; await anim(e.cv, [{ transform: 'none' }, { transform: 'rotate(180deg)' }], 420); e.busy = false;
          e.perm = e.perm === 1 ? null : 1; find(e);
          const left = eggs.filter(q => q !== e && !found.has(q.k.n) && !q.gone); left.forEach(q => glint(q, 8000));
          bubble(e, left.length ? `For a moment, everything hidden shows: ${left.length} left.` : 'Nothing hidden here any more.');
          return;
        }
      }
    }
    function hide(e) {
      e.state = 'hid'; e.quiet = 0; squash(e, 140); dust(e);
      if (e.k.hf != null) e.hold = e.k.hf; else if (e.thread) e.up = true; else e.hidden = true;
    }
    function blow(e) {
      if (!e.lit) return; e.lit = false; e.perm = 2; burst(e, 'puff', 3, { up: 1, d: 30, grow: 1.6, ms: 900 }); find(e);
      setTimeout(() => { e.lit = true; e.perm = null; burst(e, 'star', 2, { up: 1, d: 14 }); }, 6000);
    }
    async function batAway(e) {
      if (e.busy || e.away) return; emote(e, EM.surprise, 700); e.flying = true; e.busy = true;
      await anim(e.cv, [{ transform: 'none' }, { transform: 'translate(-40px,30px)' }, { transform: 'translate(30px,60px)' }, { transform: 'translate(50px,10px)' }, { transform: 'none' }], 1600);
      e.flying = false; e.busy = false; find(e);
    }
    function wake(e) {
      e.perm = 1; emote(e, EM.surprise, 800); hop(e, 8); bubble(e, 'Five more minutes.'); find(e);
      setTimeout(() => { e.perm = null; emote(e, EM.sleep, 1600); }, 4500);
    }
    function split(e) {
      if (R()) return;
      const s = S(), c = doc.createElement('canvas'); c.width = e.cv.width; c.height = e.cv.height; c.getContext('2d').drawImage(e.cv, 0, 0);
      c.className = 'px-split'; c.style.width = e.cv.style.width; c.style.height = e.cv.style.height; e.body.append(c);
      c.animate([{ transform: 'none' }, { transform: `translateX(${18 * s}px) scale(.8)`, offset: .4 }, { transform: `translateX(${18 * s}px) scale(.8)`, offset: .7 }, { transform: 'none' }], { duration: 1600, easing: 'steps(12,end)' }).onfinish = () => c.remove();
      anim(e.cv, [{ transform: 'none' }, { transform: 'scale(.8)', offset: .3 }, { transform: 'scale(.8)', offset: .75 }, { transform: 'none' }], 1600);
    }
    function ring(e) {
      snd('play'); anim(e.cv, [{ transform: 'rotate(0)' }, { transform: 'rotate(-24deg)' }, { transform: 'rotate(20deg)' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], 900, 10);
      emote(e, EM.song, 1400); find(e);
      const [x, y] = mid(e), near = eggs.filter(q => q !== e && q.on && !q.away && !q.gone && far(q, x, y) < 380);
      near.forEach((q, i) => setTimeout(() => {
        if (q.k.n === 'fox') wake(q);
        else if (q.k.n === 'bat') batAway(q);
        else if (q.k.n === 'owl') { q.hold = 2; emote(q, EM.ask, 900); setTimeout(() => { q.hold = null; }, 1200); }
        else if (q.k.n === 'mole') { q.hold = null; q.upT = NOW(); }
        else if (q.k.f === 'calm') flee(q);
        else if (q.k.f === 'shy' && q.state !== 'hid') hide(q);
      }, 120 + i * 60));
    }
    function spookAround(e, r) { const [x, y] = mid(e); eggs.filter(q => q !== e && q.on && q.k.f === 'calm' && far(q, x, y) < r).forEach((q, i) => setTimeout(() => flee(q), 100 + i * 80)); }

    /* ---------- living: a tick every eighth of a second for the ones in view ---------- */
    const io = new IntersectionObserver(es => es.forEach(x => { const e = eggs.find(q => q.el === x.target); if (e) e.on = x.isIntersecting; }), { rootMargin: '80px' });
    const watch = () => eggs.forEach(e => { if (!e.watched) { e.watched = true; io.observe(e.el); } });
    ctx.cleanup(() => io.disconnect());
    let lastT = 0, gust = 0;
    function tick(now) {
      if (now - lastT < 125) return; lastT = now;
      if (NOW() - P.moved > 120) P.v *= .5;
      sv *= .7; wind = Math.max(wind * .88, Math.min(1, sv / 2000)); gust = wind > .6 ? gust + 1 : 0;
      const lights = eggs.filter(e => e.lit && e.on && !e.gone && (e.k.n !== 'candle')).map(e => mid(e));
      const t = NOW(), still = t - P.moved > 1500 || P.v < 60;
      for (const e of eggs) {
        if (!e.on || e.away || e.gone) continue;
        if (e.freeze && t < e.freeze) continue;
        e.t++; const k = e.k, n = k.n;
        const d = P.touch ? 9999 : far(e, P.x, P.y), s = S(), reach = 34 * s;
        /* the rules each kind lives by */
        if (k.f === 'calm' && !e.busy) {
          if (d < reach && P.v > 520 && t - (e.spooked || 0) > 2500) spook(e);
          else if (d < reach * .8 && P.v < 140 && !e.curious) { e.curious = true; e.dir = P.x < mid(e)[0] ? -1 : 1; emote(e, EM.ask, 900); }
          if (d > reach * 1.4) e.curious = false;
        }
        if (k.f === 'shy') {
          const busy = d < 160 && P.v > 160;
          if (e.state === 'out' && d < reach * .7 && P.v > 520) hide(e);
          else if (e.state === 'hid') { e.quiet = busy ? 0 : (e.quiet || 0) + 125; const ready = n === 'mouse' || n === 'spider' ? (d < 200 || P.touch) && e.quiet > 1200 : e.quiet > 1800; if (ready) { e.state = 'peek'; e.peekT = t; e.hidden = false; e.hold = null; e.up = false; emote(e, EM.ask, 1400); } }
          else if (e.state === 'peek') { if (busy && d < reach) hide(e); else if (t - e.peekT > 3200) { if (n === 'mouse' || n === 'spider') hide(e); else e.state = 'out'; } }
        }
        if (n === 'candle' && e.lit && d < 70 && P.v > 900) blow(e);
        if (n === 'bat' && !e.busy && lights.some(([x, y]) => far(e, x, y) < 340) && t - (e.litT || 0) > 8000) { e.litT = t; batAway(e); }
        if (k.f === 'wind') {
          if (n === 'pinwheel') { e.spin = (e.spin || 0) + wind * 2.2 + (e.kick || 0) * .5 + .05; e.kick = (e.kick || 0) * .8; }
          if (n === 'kite') e.dy = e.dy * .7 + (-wind * 26) * .3;
          if (gust >= 2 && !e.blown && t - userT < 1500) { e.blown = true; burst(e, 'star', 4); find(e); setTimeout(() => { e.blown = false; }, 4000); }
        }
        if (n === 'mole' && t - (e.whackT || 0) > 2000) { const c = (e.t + Math.floor(e.u0 * 10)) % 52; if (c === 0 || e.upT && t - e.upT < 200) { e.hold = null; e.upAt = t; e.upT = 0; } if (e.hold == null && t - (e.upAt || 0) > 1500) e.hold = 1; }
        if (n === 'fish' && !e.air && (e.t + Math.floor(e.u0 * 10)) % 72 === 30) {
          e.air = true; e.caught = false; e.hidden = false; e.hold = 1;
          anim(e.cv, [{ transform: 'translateY(0)' }, { transform: 'translateY(-46px) rotate(-30deg)', offset: .5 }, { transform: 'translateY(0) rotate(30deg)' }], 1100).then(() => { e.air = false; e.hold = null; e.hidden = !e.caught; if (e.caught) setTimeout(() => { e.hidden = true; }, 2500); });
        }
        if (n === 'crystal') { if ((e.t + Math.floor(e.u0 * 10)) % 32 === 0) { e.hold = 1; burst(e, 'star', 2, { d: 16, ms: 500 }); } else if (e.hold === 1 && (e.t + Math.floor(e.u0 * 10)) % 32 === 5) e.hold = null; }
        if (k.f === 'reveal') { const near = d < 150 || t < (e.reveal || 0); e.el.classList.toggle('near', near); e.el.classList.toggle('dark', ctx.dark()); }
        /* insects go to the light; the frog has opinions about that */
        let moved = false;
        if (INSECT.has(n) && !e.busy && !e.flying) {
          const L = lights.map(([x, y]) => [x, y, far(e, x, y)]).filter(q => q[2] < 340).sort((a, b) => a[2] - b[2])[0];
          const flower = n === 'bee' && eggs.find(q => q.bloom && q.on), bloom = flower && mid(flower);
          if (n === 'bee' && t > (e.restUntil || 0) && (bloom || (still && d < 240 && !P.touch))) {
            const [tx, ty] = bloom ? [bloom[0], box(flower).top - 6] : [P.x, P.y - 6]; steer(e, tx, ty, .3, 3); moved = true;
            const [mx, my] = mid(e); if (!e.landed && Math.hypot(mx - tx, my - ty) < 14) { e.landed = bloom ? 'bloom' : 'pointer'; emote(e, EM.song, 900); }
            if (e.landed === 'pointer' && !still) { e.landed = null; e.fast = 10; }
          } else if (L) { steer(e, L[0] + Math.cos(e.t * .45 + e.u0) * 26, L[1] - 18 + Math.sin(e.t * .6) * 12, .2, 3); moved = true; e.lured = true; }
          else { e.lured = false; e.landed = null; }
        }
        if (n === 'frog' && t - (e.snap || 0) > 4000) {
          const [fx, fy] = mid(e), bug = eggs.find(q => INSECT.has(q.k.n) && q.on && !q.away && !q.busy && far(q, fx, fy) < 110);
          if (bug) { e.snap = t; e.hold = 1; emote(e, EM.surprise, 600); hop(e, 10, 360).then(() => { e.hold = null; }); flee(bug); }
        }
        /* a found chick tags along after the pointer for a while */
        if (k.f === 'follow' && t < (e.followUntil || 0) && !P.touch) { const [hx] = home(e), tx = (P.x - hx) / s, [a, b] = e.range || [-30, 30]; const g = Math.max(a, Math.min(b, tx - 8 * Math.sign(tx - e.dx))); if (Math.abs(g - e.dx) > 3) { e.dir = Math.sign(g - e.dx); e.dx += e.dir * 2.4; e.hold = e.t % 2 ? 1 : null; moved = true; } else e.hold = null; }
        else if (k.f === 'follow' && e.followUntil && t >= e.followUntil) { e.followUntil = 0; e.goal = 0; }
        if (!moved) {
          if (e.fast > 0) { e.fast--; if (n === 'bee' || INSECT.has(n)) { e.dx = Math.cos(e.t * .9) * 8; e.dy = Math.sin(e.t * .9) * 5 - 4; } }
          else if (k.hover && !e.lured) { e.dx = e.dx * .7 + Math.sin(e.t * .23 + e.u0) * 6 * .3; e.dy = e.dy * .7 + Math.sin(e.t * .37) * 3 * .3; }
          if (k.float && !e.busy && n !== 'kite') e.dy = Math.round(Math.sin(e.t * .25) * 1.5);
          if (k.drift) { e.dx += (k.drift + wind * 2) * e.dir; if (Math.abs(e.dx) > 40) e.dir *= -1; }
          if (e.goal != null) { const st = (e.hop ? 3 : 2.2) * Math.sign(e.goal - e.dx); e.dx += st; e.dir = Math.sign(st) || e.dir; if (e.hop && e.t % 3 === 0) hop(e, 8, 300); if (Math.abs(e.goal - e.dx) < 3) { e.dx = e.goal; e.goal = null; e.hop = false; if (k.f === 'calm') e.hold = null; } }
          else if (k.walk && e.hold == null && e.state !== 'hid' && e.range) { e.dx += k.walk * e.dir; if (e.dx < e.range[0] || e.dx > e.range[1] || Math.random() < .004) { e.dir *= -1; e.dx = Math.max(e.range[0], Math.min(e.range[1], e.dx)); } }
          if (!k.hover && !k.float && !k.drift && e.goal == null && n !== 'kite' && !e.thread && Math.abs(e.dy) > .5) e.dy *= .6;
        }
        paint(e);
      }
    }
    ctx.loop((sec, now) => tick(now));

    /* ---------- the field guide: what lives here, how each was met, and what it is about ---------- */
    function log(bump) {
      const hud = hooks.hud && hooks.hud(); if (!hud) return;
      const kinds = [...new Set(eggs.map(e => e.k.n))], got = kinds.filter(n => found.has(n)).length;
      const b = hud.querySelector('.px-hud-b') || hud;
      let f = hud.querySelector('.px-finds'); if (!f) { f = doc.createElement('b'); f.className = 'px-finds'; b.append(f); }
      f.textContent = got + '/' + kinds.length; b.setAttribute('aria-label', `Coins and finds: ${got} of ${kinds.length} found on this page. Opens the field guide.`);
      const grid = hud.querySelector('.px-log-grid'); if (grid && !hud.querySelector('.px-log').hidden) fill(hud);
      if (bump) { hud.classList.remove('ding'); void hud.offsetWidth; hud.classList.add('ding'); }
    }
    function detail(hud, k) {
      const d = hud.querySelector('.px-log-d'); if (!d) return;
      d.textContent = '';
      const h = doc.createElement('b'), p = doc.createElement('span');
      if (!k) { h.textContent = 'Field guide'; p.textContent = 'Each thing here is met on its own terms, and each acts out one small idea about design.'; }
      else if (found.has(k.n)) { h.textContent = k.l; p.textContent = lessonOf(k); }
      else { h.textContent = 'Not found yet'; p.textContent = 'Clue: ' + clueOf(k); }
      d.append(h, p);
    }
    function fill(hud) {
      const grid = hud.querySelector('.px-log-grid'), kinds = [...new Set(eggs.map(e => e.k.n))], got = kinds.filter(n => found.has(n)).length;
      hud.querySelector('.px-log-h').textContent = got === kinds.length && kinds.length ? `All ${kinds.length} found here` : `Found here: ${got} of ${kinds.length}`;
      grid.textContent = '';
      for (const n of kinds) {
        const k = KINDS.find(q => q.n === n), c = copy(n, 0), cell = doc.createElement('button'), has = found.has(n);
        if (!has) { const g = c.getContext('2d'); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#14183d'; g.fillRect(0, 0, c.width, c.height); }
        cell.type = 'button'; cell.className = 'px-log-c' + (has ? ' got' : ''); cell.setAttribute('aria-label', has ? `${k.l}: ${lessonOf(k)}` : `Not found yet. Clue: ${clueOf(k)}`); cell.title = has ? k.l : 'Not found yet';
        cell.append(c); grid.append(cell);
        const show = () => { grid.querySelectorAll('.on').forEach(x => x.classList.remove('on')); cell.classList.add('on'); detail(hud, k); };
        cell.addEventListener('mouseenter', show); cell.addEventListener('focus', show); cell.addEventListener('click', ev => { ev.stopPropagation(); show(); });
      }
      detail(hud, null);
    }
    if (hooks.hud) {
      const hud = hooks.hud(), btn = hud.querySelector('.px-hud-b') || hud;
      const panel = doc.createElement('div'); panel.className = 'px-log'; panel.id = 'px-log'; panel.hidden = true; btn.setAttribute('aria-controls', 'px-log');
      panel.innerHTML = '<b class="px-log-h"></b><div class="px-log-grid"></div><p class="px-log-d" aria-live="polite"></p>';
      hud.prepend(panel); ctx.cleanup(() => panel.remove());
      const set = open => { panel.hidden = !open; hud.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); snd(open ? 'open' : 'close'); if (open) fill(hud); };
      ctx.on(btn, 'click', ev => { ev.stopPropagation(); set(panel.hidden); });
      ctx.on(panel, 'click', ev => ev.stopPropagation());
      /* arrows move through the guide; Escape folds it back into the score */
      ctx.on(panel, 'keydown', ev => {
        const cells = [...panel.querySelectorAll('.px-log-c')], i = cells.indexOf(doc.activeElement); if (i < 0) return;
        const cols = Math.max(1, Math.round(panel.querySelector('.px-log-grid').clientWidth / (cells[0].offsetWidth + 4)));
        const j = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: cells.length - 1 }[ev.key];
        if (j != null) { ev.preventDefault(); cells[Math.max(0, Math.min(cells.length - 1, j))].focus(); }
      });
      ctx.on(doc, 'keydown', ev => { if (ev.key === 'Escape' && !panel.hidden) { ev.preventDefault(); set(false); btn.focus(); } }, true);
      ctx.on(doc, 'click', () => { if (!panel.hidden) set(false); });
    }

    /* ---------- keep them seated as the page moves ---------- */
    let rt = 0; const reseat = () => { clearTimeout(rt); rt = setTimeout(seatAll, 120); };
    ctx.on(window, 'resize', reseat);
    const ro = new ResizeObserver(reseat); ro.observe(doc.body); ctx.cleanup(() => ro.disconnect());
    [600, 1600, 3200].forEach(ms => ctx.later(seatAll, ms));
    ctx.on(window, 'scroll', () => { clearTimeout(rt); rt = setTimeout(seatAll, 300); }, { passive: true });
    ctx.on(doc, 'transitionend', ev => { if (ev.target.classList && ev.target.classList.contains('rv')) reseat(); }, true);

    return {
      place(opt) { const n = place(opt); watch(); return n; },
      count: () => eggs.length,
    };
  };
  G.PixelEggs.KINDS = KINDS;
  G.PixelEggs.FAM = FAM;
})(window);
