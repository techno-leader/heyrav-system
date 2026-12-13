/* worlds.js - one system, many worlds. A world is token values and a few
   flourishes scoped to [data-world] on <html> (no attribute is Studio), plus
   an optional module - js/worlds/<id>.js - that brings the world's scene,
   its hidden interactions and the way its components behave. This file
   switches worlds in one click: fonts, icon set, voice, the reveal, and the
   module's life cycle. Registry: js/worlds-data.js (generated).

   Markup:  <button data-world-set="pixel">Pixel</button>
            <svg class="icon" data-i="check">   - swapped for the world's icon set
            <span data-say="toc">On this page</span> - reworded in the world's voice
   Keys:    R - a random look (not while typing) · Esc - back to the look before the first R
   Looks:   heyravWorlds.addLook({ id, world, name, chips, warm, on, off }) adds a world with
            something laid over it to what R picks from; .first(id) makes it the first R
            <button class="keycap" data-world-random> - the same, as a key you press
   Script:  heyravWorlds.set(id) · .random() · .current() · .say(key, fallback) · .celebrate(el)
            heyravWorlds.define(id, ctx => ({ unmount, celebrate }))   (modules)
            'worldchange' event on window */
(() => {
  const root = document.documentElement;
  const LIST = window.HR_WORLDS || [];
  const BY = Object.fromEntries(LIST.map(w => [w.id, w]));
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const current = () => root.dataset.world || 'studio';
  const HERE = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : '/js/';

  /* ---------- loading: a world's fonts, icons and module arrive only when visited ---------- */
  const scripts = {};
  const script = src => scripts[src] || (scripts[src] = new Promise((res, rej) => {
    const s = Object.assign(document.createElement('script'), { src, async: true, onload: res, onerror: rej });
    document.head.append(s);
  }));
  function fonts(w) {
    if (!w || !w.fonts) return Promise.resolve();
    let link = document.querySelector(`link[data-world-fonts="${w.id}"]`);
    const sheet = link ? Promise.resolve() : new Promise(res => {
      link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: w.fonts });
      link.dataset.worldFonts = w.id; link.onload = link.onerror = res;
      document.head.append(link);
    });
    const faces = sheet.then(() => Promise.all((w.families || []).map(f => document.fonts.load(`1em ${f}`).catch(() => {}))));
    return Promise.race([faces, new Promise(r => setTimeout(r, 900))]);
  }
  /* each module and icon set carries its own content hash, so a change to one is never served stale */
  const iconSet = w => (w && w.icons) ? script(`${HERE}icons/${w.icons}.js?v=${(w.v && w.v.i) || ''}`).catch(() => {}) : Promise.resolve();
  const moduleOf = w => (w && w.module) ? script(`${HERE}worlds/${w.id}.js?v=${(w.v && w.v.m) || ''}`).catch(() => {}) : Promise.resolve();
  const warm = w => Promise.all([fonts(w), iconSet(w)]);

  /* ---------- icons: same name, the world's drawing ---------- */
  const ORIGINAL = new WeakMap();
  function swapIcon(svg, set) {
    const n = svg.dataset.i, S = set && window.HR_ICONS && window.HR_ICONS[set];
    if (!ORIGINAL.has(svg)) ORIGINAL.set(svg, [svg.getAttribute('viewBox'), svg.innerHTML]);
    if (S && S.i[n]) { if (svg.dataset.iset !== set) { svg.setAttribute('viewBox', S.vb); svg.innerHTML = S.i[n]; svg.dataset.iset = set; } }
    else if (svg.dataset.iset) { const [vb, html] = ORIGINAL.get(svg); svg.setAttribute('viewBox', vb); svg.innerHTML = html; delete svg.dataset.iset; }
  }
  const swapIcons = (scope, w) => scope.querySelectorAll('svg[data-i]').forEach(s => swapIcon(s, w && w.icons));
  /* icons added later (toasts, menus) take the world's set too */
  new MutationObserver(list => {
    const w = BY[current()]; if (!w || !w.icons) return;
    for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches('svg[data-i]')) swapIcon(n, w.icons); else swapIcons(n, w); }
  }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- voice: a few words reworded per world; Studio's are kept to restore ---------- */
  function voice(w) {
    document.querySelectorAll('[data-say]').forEach(el => {
      if (!('say0' in el.dataset)) el.dataset.say0 = el.innerHTML;
      const v = w && w.voice && w.voice[el.dataset.say];
      el.innerHTML = v != null ? v : el.dataset.say0;
    });
    document.querySelectorAll('[data-say-ph]').forEach(el => {
      if (!('sayPh0' in el.dataset)) el.dataset.sayPh0 = el.placeholder;
      const v = w && w.voice && w.voice[el.dataset.sayPh];
      el.placeholder = v != null ? v : el.dataset.sayPh0;
    });
  }
  const say = (key, fallback) => { const w = BY[current()]; return (w && w.voice && w.voice[key] != null) ? w.voice[key] : fallback; };

  /* ---------- modules ---------- */
  const DEFS = {};
  let live = null, liveId = null;
  function context(id) {
    const offs = [];
    const ctx = {
      id, root, here: HERE,
      reduce: () => reduce.matches, fine: () => fine.matches,
      dark: () => root.dataset.theme === 'dark',
      say, icon: (n, cls = 'icon') => { const S = window.HR_ICONS && window.HR_ICONS[BY[id] && BY[id].icons]; return S && S.i[n] ? `<svg class="${cls}" viewBox="${S.vb}" aria-hidden="true">${S.i[n]}</svg>` : ''; },
      /* a fixed layer, removed with the world; behind content unless asked */
      layer(cls, front) {
        const el = document.createElement('div'); el.className = 'w-layer ' + cls; el.setAttribute('aria-hidden', 'true');
        if (front) el.dataset.front = ''; document.body[front ? 'append' : 'prepend'](el);
        offs.push(() => el.remove()); return el;
      },
      on(target, type, fn, opts) { target.addEventListener(type, fn, opts); offs.push(() => target.removeEventListener(type, fn, opts)); },
      /* an animation loop that sleeps while the tab is hidden or motion is reduced */
      loop(fn) {
        let raf = 0, t0 = performance.now(), on = true;
        const tick = t => { raf = 0; if (!on) return; fn((t - t0) / 1000, t); if (!document.hidden && !reduce.matches) raf = requestAnimationFrame(tick); };
        const wake = () => { if (on && !raf && !document.hidden && !reduce.matches) raf = requestAnimationFrame(tick); };
        document.addEventListener('visibilitychange', wake); reduce.addEventListener('change', wake);
        wake(); if (reduce.matches) fn(0, t0);
        offs.push(() => { on = false; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', wake); reduce.removeEventListener('change', wake); });
      },
      onTheme(fn) { const mo = new MutationObserver(() => fn(ctx.dark())); mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] }); offs.push(() => mo.disconnect()); },
      later(fn, ms) { const t = setTimeout(fn, ms); offs.push(() => clearTimeout(t)); return t; },
      cleanup(fn) { offs.push(fn); },
      /* a polite announcement for screen readers, for anything a scene says */
      announce(text) { let r = document.getElementById('w-live'); if (!r) { r = Object.assign(document.createElement('div'), { id: 'w-live', className: 'sr-only' }); r.setAttribute('aria-live', 'polite'); document.body.append(r); } r.textContent = ''; setTimeout(() => { r.textContent = text; }, 30); },
    };
    ctx._off = () => { while (offs.length) try { offs.pop()(); } catch {} };
    return ctx;
  }
  /* ---------- site skins: a site's own sections, made natively for a world ----------
     A site registers heyravWorlds.skin(id, load): load() fetches whatever the skin needs
     (its css and js) and resolves to a factory (ctx, world) => ({ unmount }). The skin
     warms with its world (so an R press stays instant), mounts after the world's module
     (so it can hand the module anchors) and is torn down with it. */
  const SKINS = {}; let skinLive = null;
  const skinOf = id => { const s = SKINS[id]; if (!s) return Promise.resolve();
    return s.p || (s.p = Promise.resolve().then(s.load).then(f => { s.f = f; if (current() === id && liveId === id) mountSkin(id); }).catch(e => console.warn('skin', id, e))); };
  function unmountSkin() { if (skinLive) { try { skinLive.api && skinLive.api.unmount && skinLive.api.unmount(); } catch {} skinLive.ctx._off(); } skinLive = null; }
  function mountSkin(id) { const s = SKINS[id]; if (!s || !s.f || (skinLive && skinLive.id === id)) return; unmountSkin(); const ctx = context(id);
    skinLive = { id, ctx, api: null }; try { skinLive.api = s.f(ctx, live && live.api) || {}; } catch (e) { console.error(e); } }
  function unmount() { unmountSkin(); if (live) { try { live.api && live.api.unmount && live.api.unmount(); } catch {} live.ctx._off(); } live = null; liveId = null; }
  function mount(id) {
    if (liveId === id) return;
    unmount();
    if (!DEFS[id]) { liveId = id; live = { ctx: context(id), api: {} }; mountSkin(id); return; }
    const ctx = context(id);
    liveId = id; live = { ctx, api: null };
    try { live.api = DEFS[id](ctx) || {}; } catch (e) { console.error(e); }
    mountSkin(id);
  }
  function define(id, factory) { DEFS[id] = factory; if (current() === id) { if (liveId === id) { liveId = null; } mount(id); } }

  /* ---------- switching ---------- */
  function apply(id) {
    if (id === 'studio') delete root.dataset.world; else root.dataset.world = id;
    store.set('hr-world', id);
    document.querySelectorAll('[data-world-set]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.worldSet === id)));
    swapIcons(document, BY[id]);
    voice(BY[id]);
    mount(id);
    dispatchEvent(new CustomEvent('worldchange', { detail: { world: id } }));
  }
  async function set(id, from) {
    if (lookId && EXTRA[lookId] && EXTRA[lookId].world !== id) { try { EXTRA[lookId].off(); } catch {} lookId = null; } // a world picked by hand ends a laid-over look
    if (!BY[id] || id === current()) return;
    await Promise.all([warm(BY[id]), moduleOf(BY[id]), skinOf(id)]);
    const me = ++swaps, done = () => { if (me === swaps) root.classList.remove('w-switching', 'w-fx'); }; // only the latest switch may end the switching
    if (!document.startViewTransition || reduce.matches) {
      root.classList.add('w-switching'); apply(id);
      requestAnimationFrame(() => requestAnimationFrame(done));
      return;
    }
    /* the new world spreads from where it was asked for */
    const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    root.style.setProperty('--wx', x + 'px'); root.style.setProperty('--wy', y + 'px');
    const wr = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty('--wr', wr + 'px');
    root.classList.add('w-switching');
    const was = current(), t = document.startViewTransition(() => apply(id));
    /* a page may draw the switch itself (heyravWorlds.reveal): it shapes the new world's
       clip (--w-clip) and draws over the change; if it passes, the circle stays */
    if (revealFx) { let took = false; try { took = revealFx({ t, x, y, r: wr, to: id, from: was }) === true; } catch (e) { console.error(e); } if (took) root.classList.add('w-fx'); }
    /* a quick second press skips this transition: that is expected, not an error */
    t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {});
    t.finished.catch(() => {}).finally(done); setTimeout(done, 2500);
    return t.updateCallbackDone.catch(() => {}); // resolves once the new world is applied
  }
  let revealFx = null, swaps = 0;
  /* a success worth celebrating: each world answers in its own way */
  const celebrate = (el, kind) => { try { live && live.api && live.api.celebrate && live.api.celebrate(el, kind); } catch {} };

  document.addEventListener('click', e => { const b = e.target.closest('[data-world-set]'); if (b) set(b.dataset.worldSet, b); });
  /* small choices - a tick, a switch, a tab, a chip - are answered in the world's own way */
  const nudge = (el, kind) => { if (reduce.matches) return; try { live && live.api && live.api.nudge && live.api.nudge(el, kind); } catch {} };
  document.addEventListener('change', e => { const i = e.target; if (i.matches && i.matches('.check input:checked,.tgl input:checked')) nudge(i.closest('.check,.tgl') || i, 'on'); });
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('.chip,[role="tab"],.seg button'); if (t) nudge(t, 'pick'); });
  document.addEventListener('pointerover', e => { const b = e.target.closest('[data-world-set]'); if (b) { const w = BY[b.dataset.worldSet]; warm(w); moduleOf(w); } }, { passive: true });
  addEventListener('storage', e => { if (e.key === 'hr-world' && e.newValue && BY[e.newValue] && e.newValue !== current()) Promise.all([warm(BY[e.newValue]), moduleOf(BY[e.newValue])]).then(() => apply(e.newValue)); });

  /* R: a random look. A look is a world, or a world with something laid over it - a page
     adds those with heyravWorlds.addLook({ id, world, name, chips, warm, on, off }). Every look
     comes round once before any repeats, and the next one's fonts, icons, module and anything
     it brings load while this one is being looked at, so the press after this one is instant. */
  const EXTRA = {}; let lookId = null, firstLook = null;
  const lookOf = id => EXTRA[id] || (BY[id] && { id, world: id, name: BY[id].name, chips: BY[id].chips });
  const currentLook = () => lookId || current();
  const allLooks = () => LIST.map(w => w.id).concat(Object.keys(EXTRA));
  let bag = [], next = null, rolling = false;
  const idle = fn => (window.requestIdleCallback || (f => setTimeout(f, 200)))(fn);
  function draw() {
    if (firstLook && lookOf(firstLook) && firstLook !== currentLook()) { const f = firstLook; firstLook = null; bag = bag.filter(x => x !== f); return f; }
    if (!bag.length) {
      bag = allLooks();
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    }
    let id = bag.shift();
    if (id === currentLook()) { bag.push(id); id = bag.shift(); }
    return id;
  }
  /* keys ([data-world-random], the .keycap component) carry the next look's colours for their rings */
  const keys = () => document.querySelectorAll('[data-world-random]');
  function paintKeys(id = next) {
    const w = lookOf(id); if (!w) return;
    keys().forEach(k => {
      (w.chips || []).forEach((c, i) => k.style.setProperty('--kc-next-' + 'abc'[i], c));
      k.dataset.next = w.name;
      k.setAttribute('aria-label', `A new look. Next: ${w.name}`);
    });
  }
  const warmLook = (l, full) => { if (!l) return; warm(BY[l.world]); if (full) { moduleOf(BY[l.world]); skinOf(l.world); } try { l.warm && l.warm(); } catch {} };
  const prepare = full => { next = draw(); paintKeys(); const l = lookOf(next); idle(() => warmLook(l, full)); };
  /* go to a look: change the world if it differs, then lay the look's own layer over it */
  async function look(id, from) {
    const l = lookOf(id); if (!l) return;
    const prev = lookId && EXTRA[lookId];
    if (prev && prev.id !== id) { try { prev.off(); } catch {} lookId = null; }
    if (l.world !== current()) await set(l.world, from);
    if (EXTRA[id] && lookId !== id) { lookId = id; try { await l.on(); } catch (e) { console.error(e); } }
    dispatchEvent(new CustomEvent('lookchange', { detail: { look: currentLook(), world: current() } }));
  }
  let origin = null; // the look before the first R, for Esc
  /* while a look changes, rings in its colours ripple out of the key; at rest the key is still */
  let settle = 0;
  function random(from) {
    if (rolling || allLooks().length < 2) return;
    if (origin == null) origin = currentLook();
    const id = next && next !== currentLook() ? next : draw(); next = null;
    const l = lookOf(id), pick = document.querySelector(`.d-worlds [data-world-set="${l.world}"]`);
    rolling = true; clearTimeout(settle);
    paintKeys(id);
    keys().forEach(k => { k.classList.remove('is-rolling'); void k.offsetWidth; k.classList.add('is-rolling'); });
    look(id, from || (pick && pick.offsetParent ? pick : null)).finally(() => {
      rolling = false;
      settle = setTimeout(() => { keys().forEach(k => k.classList.remove('is-rolling')); prepare(true); }, 1100);
    });
  }
  let homeLook = null; // a page can say where Esc always returns (the site as it ships)
  function back() {
    if (rolling) return false;
    const o = homeLook || origin; if (o == null || o === currentLook()) { origin = null; return false; }
    origin = null; look(o); return true;
  }
  const typing = t => t.closest?.('input,textarea,select,[contenteditable]');
  const busy = () => document.querySelector('dialog[open],[aria-expanded="true"][aria-controls]') || root.classList.contains('ed-on');
  const press = on => keys().forEach(k => k.classList.toggle('is-down', on));
  /* Esc goes back only when it has nothing else to close: read that before anything else hears the key */
  let escFree = false;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') escFree = !busy() && !typing(e.target); }, true);
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
    if (e.key === 'Escape') { if (escFree && !e.defaultPrevented) back(); return; }
    if (e.defaultPrevented) return;
    if ((e.key !== 'r' && e.key !== 'R') || busy()) return;
    e.preventDefault(); press(true);
    if (!e.repeat) random(Array.from(keys()).find(k => k.getBoundingClientRect().bottom > 0 && k.getBoundingClientRect().top < innerHeight));
  });
  document.addEventListener('keyup', e => { if (e.key === 'r' || e.key === 'R') press(false); });
  addEventListener('blur', () => press(false));
  /* the key itself: held under a finger, the world changes when it lets go */
  document.addEventListener('pointerdown', e => { const k = e.target.closest?.('[data-world-random]'); if (k && e.button === 0) k.classList.add('is-down'); });
  const lift = () => keys().forEach(k => k.classList.remove('is-down'));
  document.addEventListener('pointerup', lift); document.addEventListener('pointercancel', lift);
  document.addEventListener('click', e => { const k = e.target.closest?.('[data-world-random]'); if (k) random(k); });
  addEventListener('load', () => idle(() => prepare(false)), { once: true });
  /* a world picked by hand may be the one that was coming next: draw again */
  addEventListener('worldchange', () => { if (next === currentLook()) prepare(false); });

  window.heyravWorlds = { set, random, back, look, addLook: l => { EXTRA[l.id] = l; }, skin: (id, load) => { SKINS[id] = { load }; if (current() === id) skinOf(id); }, first: id => { firstLook = id; if (!rolling) prepare(false); }, home: id => { homeLook = id; }, reveal: fn => { revealFx = fn; }, current, currentLook, peek: () => next, say, celebrate, define, list: () => LIST.map(w => w.id), get: id => BY[id || current()] };

  const start = BY[current()] ? current() : 'studio';
  if (start !== current()) delete root.dataset.world;
  document.querySelectorAll('[data-world-set]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.worldSet === start)));
  if (start !== 'studio') {
    const w = BY[start];
    fonts(w); // a page that opened in this world may not have linked its faces itself
    iconSet(w).then(() => swapIcons(document, w));
    voice(w);
    moduleOf(w);
    /* components that set up before this file ran hear the world once */
    dispatchEvent(new CustomEvent('worldchange', { detail: { world: start, boot: true } }));
  }
})();
