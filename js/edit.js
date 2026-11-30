/* edit.js - the owner's copy editor for the design system site.
   Built into js/edit.bundle.js with its icons and js/edit-core.js. Loaded only
   on a device that has unlocked it (or with #edit in the address), so visitors
   never download it. Unlocking checks a GitHub token against the repository;
   the token lives in memory for this tab and is never stored.

   One widget, made from the system's own parts, that changes shape instead of
   opening windows:
     collapsed  a pencil with the number of changes
     toolbar    tools (text, remove, add, note) and actions, as icons with tooltips
     panel      the same widget grown upward: review the changes, sign in,
                raise a pull request and watch it happen, all in place.
   Move (V): click a block to select it, drag to move it, drag a handle to resize it - smart
   guides snap to its parent and siblings; Shift locks the axis or keeps proportions, Alt resizes
   from the centre, Cmd/Ctrl drags without snapping and clicks to select deeper. Arrows nudge
   (Shift: 10px), Enter selects inside, Shift+Enter the parent, Tab the next sibling, Delete
   removes, a double click edits the words, Esc lets go. Moves and sizes are style edits.
   Text: click any text, demos included, and type; Cmd/Ctrl+B bolds, Cmd/Ctrl+I italicises
   (kept as <strong> and <em>); Enter or Esc finishes.
   Remove: point at a block (↑ ↓ grow or shrink the pick), click or Enter to strike it out, again to bring it back.
   Add: the same pick; click or Enter adds a paragraph after it.
   Blocks are what the page lays out as blocks, so it works on any site, whatever its tags.
   Text that the page's own script writes has no text in the page file: the editor says so and offers a note. Note: drag a box (or press Enter) and write.
   Keys while the toolbar is open: V T R A C pick a tool (C is a comment, the note tool), Esc closes the panel.
   A comment is a thread: Return sends, Shift+Return breaks the line, Esc (or Opt/Cmd+Return)
   folds it to a dot that counts its messages; the check resolves it. Enter on the dot opens it,
   arrows move it, Delete removes it.
   The scope (CFG.scope) may name several roots - header, main, footer - read in page order.
   Everything autosaves on this device (localStorage "hr-edits").
   Any website: loaded by the bookmarklet (window.HR_EDIT = { any: 1 }) the editor works on whatever
   page it is on. There is no page file or repository there, so elements are known by their path
   from <body>, nothing asks to sign in, and the edits leave by Copy for agent, with CSS selectors. */
(function () {
  if (window.__hrEdit) return; window.__hrEdit = 1;
  const doc = document, html = doc.documentElement, IC = window.HR_ED_ICONS || {};
  const meta = n => (doc.querySelector(`meta[name="${n}"]`) || {}).content || '';
  /* each site says where its pages come from (window.HR_EDIT); the design system is the default */
  // where this script was served from: the system's stylesheet is beside it, on any site
  const HOME = (() => { try { return new URL('../', doc.currentScript.src).href; } catch { return 'https://system.heyrav.in/'; } })();
  const ANY = !!(window.HR_EDIT && window.HR_EDIT.any);
  const CFG = Object.assign({ owner: 'techno-leader', repo: 'heyrav-system', base: 'main', site: 'system.heyrav.in', scope: '.d-doc', skip: '', src: meta('d-src'), slug: meta('d-slug') || 'index', root: meta('d-root') || '/', css: '' },
    ANY ? { repo: '', site: location.host, scope: 'body', src: '', slug: location.pathname, root: HOME, css: HOME + 'heyrav.css' } : {}, window.HR_EDIT || {});
  const OWNER = CFG.owner, REPO = CFG.repo, BASE = CFG.base, KEY = 'hr-edits', UNLOCK = 'hr-edit';
  const root = CFG.root, SRC = CFG.src, SLUG = CFG.slug;
  const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
  const icon = n => `<svg class="icon" viewBox="0 0 256 256" aria-hidden="true">${IC[n] || ''}</svg>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => (s || '').replace(/\s+/g, ' ').trim();
  const strip = h => norm(String(h).replace(/<[^>]+>/g, ' ')).replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');
  const uid = () => Math.random().toString(36).slice(2, 9);
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // heard in the current world's voice when the site's sound is on (sound-ui.js); silent anywhere else
  const snd = id => { try { window.HRSoundUI && window.HRSoundUI.cue(id); } catch {} };
  let token = ls.get('hr-edit-token'), store = load(), tool = 'text', state = 'off', pristine = null, editing = null, panelData = {};
  function load() { try { const s = JSON.parse(ls.get(KEY) || 'null'); if (s && s.v === 1) return s; } catch {} return { v: 1, changes: [], notes: [] }; }
  function save() { store.changes.forEach(c => { if (c.slug === SLUG && !c.url) c.url = location.pathname; }); ls.set(KEY, JSON.stringify(store)); counts(); commitSoon(); }
  /* undo and redo: every action is a step, a burst of typing is one step. Steps are whole
     snapshots of the edits; going back takes the page to as built and lays the snapshot on it. */
  const past = [], future = []; let lastSnap = JSON.stringify(store), cT = 0;
  function commit() { clearTimeout(cT); const now = JSON.stringify(store); if (now === lastSnap) return; past.push(lastSnap); if (past.length > 200) past.shift(); future.length = 0; lastSnap = now; paintUndo(); }
  const commitSoon = () => { clearTimeout(cT); cT = setTimeout(commit, 700); };
  /* the editable parts of the page: every root CFG.scope names, outermost only, in page order */
  const outermost = rs => rs.filter(r => !rs.some(o => o !== r && o.contains(r)));
  const roots = () => outermost([...doc.querySelectorAll(CFG.scope)]);
  const article = () => roots()[0] || doc.body;
  const rootOf = n => roots().find(r => r.contains(n)) || null;
  const inScope = n => !!rootOf(n);
  const scopeAll = sel => roots().flatMap(r => [...r.querySelectorAll(sel)]);
  const SKIP = '.d-code,pre,.d-pn,.d-toc,.ed-host,.ed-note,.ed-notes,.ed-draw,.ed-box,.ed-inline,.d-used,.d-speed,.d-eyebrow,script,style,noscript,svg,canvas,.snav' + (CFG.skip ? ',' + CFG.skip : '');
  const TEXT = 'h1,h2,h3,h4,p,li,figcaption,dt,dd,blockquote,td,th';
  const BLOCK = 'h1,h2,h3,h4,p,li,ul,ol,figure,table,blockquote,details,dl,.d-ex,.d-sw,.d-worldgrid,.asg,section';
  /* site chrome is skipped by what it is, not by its name: navigation, decoration hidden from
     assistive tech, and bars that are fixed or sticky inside an editable root (docks, progress,
     sticky headers). A pinned stage the size of the screen - a scroll-driven walk-through - is
     content, not a bar, so what is inside it stays editable. */
  const barLike = e => e.getBoundingClientRect().height <= Math.min(240, innerHeight * .4);
  const chromeCache = new WeakMap();
  function chrome(el) {
    if (ANY) return false;
    if (chromeCache.has(el)) return chromeCache.get(el);
    let v = !!el.closest('nav,[role="navigation"],[aria-hidden="true"]');
    if (!v) { const r = rootOf(el); for (let e = el; e && e !== r; e = e.parentElement) { const p = getComputedStyle(e).position; if ((p === 'fixed' || p === 'sticky') && barLike(e)) { v = true; break; } } }
    chromeCache.set(el, v); return v;
  }
  const inSkip = el => !!el.closest(SKIP) || chrome(el);

  /* ---------- styles: system tokens and components; only the widget's own frame is defined here ---------- */
  /* the page itself: outlines, struck-out blocks, notes (fallbacks for sites without the system's tokens) */
  const css = doc.createElement('style'); css.textContent = `
  :root{--ed-acc:var(--accent,#0a6cff);--ed-dng:var(--danger,#d4380d);--ed-mut:var(--mut,#6b6b6b);--ed-ln2:var(--line-2,rgba(0,0,0,.2));--ed-pap:var(--paper,#fff);--ed-ink:var(--ink,#161616);--ed-ink3:var(--ink-3,#555);--ed-rmd:var(--r-md,14px);--ed-rxs:var(--r-xs,4px);--ed-shd:var(--shadow-pop,0 18px 40px -22px rgba(0,0,0,.3));--ed-s1:var(--s-1,4px);--ed-s3:var(--s-3,12px);--ed-tui:var(--t-ui,14px);--ed-sans:var(--sans,system-ui,sans-serif)}
  .ed-inline{position:fixed;z-index:2147482999;box-sizing:border-box;border:0;outline:2px solid var(--ed-acc);outline-offset:2px;border-radius:var(--ed-rxs);background:var(--ed-pap);color:var(--ed-ink);padding:0 var(--ed-s1);text-align:center}
  html.ed-on .ed-can{outline:1px dashed color-mix(in srgb,var(--ed-acc) 50%,transparent);outline-offset:3px}
  html.ed-on.ed-t-text .ed-can{cursor:text}
  html.ed-on.ed-t-remove .ed-can,html.ed-on.ed-t-add .ed-can{cursor:pointer}
  html.ed-on .ed-hov{outline:1px dashed var(--ed-acc);outline-offset:2px;cursor:text}
  html.ed-on [contenteditable="true"]{outline:2px solid var(--ed-acc)!important;outline-offset:3px;cursor:text}
  .ed-changed{box-shadow:inset 3px 0 0 var(--ed-acc)}
  .ed-gone{opacity:.28;text-decoration:line-through;outline:2px dashed var(--ed-dng)!important;outline-offset:3px}
  .ed-new:empty::before{content:"New text";color:var(--ed-mut)}
  .ed-pick{position:fixed;z-index:2147482980;pointer-events:none;box-sizing:border-box;border:2px dashed var(--ed-dng);border-radius:var(--ed-rxs);background:color-mix(in srgb,var(--ed-dng) 7%,transparent)}
  .ed-pick.add{border:0;border-bottom:3px solid var(--ed-acc);background:color-mix(in srgb,var(--ed-acc) 6%,transparent)}
  .ed-pick[hidden]{display:none}
  .ed-pick b{position:absolute;left:-2px;bottom:100%;margin-bottom:4px;padding:2px 8px;border-radius:var(--ed-rxs);background:var(--ed-dng);color:#fff;font:500 12px/18px var(--ed-sans);white-space:nowrap}
  .ed-pick.add b{background:var(--ed-acc)}
  .ed-pick b kbd{font:inherit;opacity:.8;margin-left:6px}
  .ed-notes{position:absolute;left:0;top:0;width:0;height:0;z-index:2147482990}
  .ed-note{position:absolute;left:0;top:0;width:0;height:0}
  .ed-zone{position:absolute;box-sizing:border-box;border:1.5px dashed var(--ed-acc);border-radius:var(--ed-rxs);pointer-events:none;opacity:0;transition:opacity .15s}
  .ed-zone.on{opacity:1}.ed-zone.peek{opacity:.6}
  .ed-draw{position:fixed;inset:0;z-index:2147482995;cursor:crosshair}
  .ed-box{position:fixed;z-index:2147482996;border:2px dashed var(--ed-acc);border-radius:var(--ed-rmd);pointer-events:none}
  /* move: hover outline, selection with eight handles and its size, smart guides */
  html.ed-on.ed-t-move .ed-can{outline:0}
  html.ed-on.ed-t-move body{-webkit-user-select:none;user-select:none}
  html.ed-on.ed-t-move body *{cursor:default!important}
  html.ed-on.ed-t-move [contenteditable="true"],html.ed-on.ed-t-move [contenteditable="true"] *{-webkit-user-select:text;user-select:text;cursor:text!important}
  .ed-hb,.ed-sel{position:fixed;left:0;top:0;z-index:2147482985;box-sizing:border-box;border:1px solid var(--ed-acc);pointer-events:none}
  .ed-hb[hidden],.ed-sel[hidden],.ed-guide[hidden]{display:none}
  .ed-sel{z-index:2147482986}
  .ed-sel i{position:absolute;width:8px;height:8px;margin:-4px 0 0 -4px;box-sizing:border-box;background:#fff;border:1px solid var(--ed-acc);pointer-events:auto}
  .ed-sel i::before{content:"";position:absolute;inset:-6px}
  .ed-sel i[data-h="nw"]{left:0;top:0;cursor:nwse-resize!important}.ed-sel i[data-h="n"]{left:50%;top:0;cursor:ns-resize!important}
  .ed-sel i[data-h="ne"]{left:100%;top:0;cursor:nesw-resize!important}.ed-sel i[data-h="e"]{left:100%;top:50%;cursor:ew-resize!important}
  .ed-sel i[data-h="se"]{left:100%;top:100%;cursor:nwse-resize!important}.ed-sel i[data-h="s"]{left:50%;top:100%;cursor:ns-resize!important}
  .ed-sel i[data-h="sw"]{left:0;top:100%;cursor:nesw-resize!important}.ed-sel i[data-h="w"]{left:0;top:50%;cursor:ew-resize!important}
  .ed-sel b{position:absolute;left:50%;top:100%;margin-top:8px;transform:translateX(-50%);padding:1px 6px;border-radius:var(--ed-rxs);background:var(--ed-acc);color:#fff;font:500 11px/16px var(--ed-sans);white-space:nowrap;font-variant-numeric:tabular-nums}
  .ed-guide{position:fixed;left:0;top:0;z-index:2147482987;pointer-events:none;background:var(--ed-dng)}`;
  doc.head.append(css);
  /* the widget lives in a shadow root with the design system's own stylesheet, so it looks the same on any site and nothing leaks either way */
  const WCSS = `
  .ed{position:fixed;left:0;right:0;bottom:max(var(--s-4),env(safe-area-inset-bottom,0px));margin-inline:auto;width:fit-content;max-width:calc(100vw - 2 * var(--s-4));z-index:2147483000;
    display:flex;flex-direction:column;background:var(--paper);color:var(--ink);border:1px solid var(--line-2);border-radius:var(--r-lg);box-shadow:var(--shadow-pop);font-family:var(--sans);font-size:var(--t-ui)}
  .ed.ed-morph{overflow:hidden}
  /* words the bar would hide (the caret, a pinned stage's text): it moves to the top of the screen */
  .ed.up{bottom:auto;top:max(var(--s-4),env(safe-area-inset-top,0px))}
  .ed.up .ed-tip{bottom:auto;top:calc(100% + 8px)}
  /* a drag that began on the page passes under the bar, to the words the bar covers */
  .ed.thru{pointer-events:none}
  .ed[data-state="off"]{border-radius:var(--r-pill)}
  .ed [hidden]{display:none!important}
  .ed[data-state="signin"] .ed-bar [data-on]:not([data-keep]){display:none!important}
  .ed-bar{display:flex;align-items:center;justify-content:center;gap:var(--s-1);padding:var(--s-1);flex-wrap:nowrap}
  .ed-bar .seg{gap:0}
  .ed-bar .seg button{padding:0;width:var(--target);display:grid;place-items:center}
  /* concentric corners: shell r-lg, bar inset s-1, segmented inset --seg-pad */
  .ed:not([data-state="off"]) .ed-bar{--ed-in:calc(var(--r-lg) - var(--s-1))}
  .ed:not([data-state="off"]) .ed-bar .btn,.ed:not([data-state="off"]) .ed-bar .seg{border-radius:var(--ed-in)}
  .ed:not([data-state="off"]) .ed-bar .seg button{border-radius:max(0px,calc(var(--ed-in) - var(--seg-pad,3px)))}
  .ed-bar .icon{width:20px;height:20px}
  /* focus is a fill, as in the system's menus - never a ring round the icons */
  .ed :focus-visible{outline:none}
  .ed .btn-quiet:focus-visible,.ed .btn-ghost:focus-visible,.ed-bar .seg button:focus-visible{background:var(--surface-2);color:var(--ink)}
  .ed-bar .seg button:focus-visible:not([aria-pressed="true"]){background:var(--surface-3)}
  .ed .btn-primary:focus-visible{background:var(--accent-hover)}
  .ed-sep{width:1px;align-self:stretch;margin:var(--s-2) var(--s-1);background:var(--line)}
  .ed-n{position:absolute;top:4px;right:2px;min-width:18px;height:18px;padding:0 5px;border-radius:var(--r-pill);background:var(--ink);color:var(--paper);font:600 11px/18px var(--mono);text-align:center;pointer-events:none}
  .ed-n:empty{display:none}
  /* the bar's tips speak through one shared tip: the box morphs from one shape to the next - its
     place, width and height easing together - and the new words blur in whole. Each button's own
     tip stays as its source. */
  .ed .ed-bar .tip [role="tooltip"]{display:none}
  .ed-bar{position:relative}
  .ed-tip{position:absolute;left:0;bottom:calc(100% + 8px);z-index:3;box-sizing:border-box;padding:calc(6px * var(--space-k,1)) 10px;border-radius:var(--r-sm);background:var(--ink);color:var(--paper);font-size:var(--t-label);line-height:1.3;white-space:nowrap;overflow:hidden;pointer-events:none;opacity:0;
    transition:opacity var(--d-fast) ease,translate var(--d-move) cubic-bezier(.42,0,.58,1),width var(--d-move) cubic-bezier(.42,0,.58,1),height var(--d-move) cubic-bezier(.42,0,.58,1)}
  .ed-tip.on{opacity:1}
  .ed-tip.jump{transition:opacity var(--d-fast) ease}
  .ed-tip .say{display:inline-block;animation:ed-say var(--d-move) cubic-bezier(.42,0,.58,1) both}
  @keyframes ed-say{from{opacity:0;filter:blur(4px)}to{opacity:1;filter:none}}
  .ed-tip .kbd{margin:0 0 0 var(--s-2);background:none;color:inherit;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--paper) 35%,transparent)}
  @media (prefers-reduced-motion:reduce){.ed-tip{transition:opacity var(--d-fast)}.ed-tip .say{animation:none}}
  .ed .kbd{position:static;margin-left:var(--s-2)}
  /* the count on Review is the saved state: it bumps each time something is saved */
  .ed-n.bump{animation:ed-bump var(--d-slow) var(--ease-out)}
  @keyframes ed-bump{40%{transform:scale(1.25)}}
  @media (max-width:440px){.ed .ed-sep{display:none!important}.ed-bar{gap:0}.ed-bar .btn-icon{width:40px;min-height:40px}.ed-bar .seg button{width:40px;min-height:calc(40px - 2 * var(--seg-pad,3px))}}
  .ed-msg{display:flex;align-items:center;gap:var(--s-3);padding:var(--s-3) var(--s-3) var(--s-2) var(--s-4);border-bottom:1px solid var(--line);width:min(560px,calc(100vw - 2 * var(--s-4)));box-sizing:border-box}
  .ed-msg[hidden]{display:none}
  .ed-msg p{margin:0;flex:1;min-width:0;color:var(--ink-2);line-height:1.45}
  .ed-msg .btn{flex:none}
  .ed-msg .icon{width:18px;height:18px}
  .ed-panel{display:flex;flex-direction:column;gap:var(--s-3);padding:var(--s-5) var(--s-5) var(--s-3);border-bottom:1px solid var(--line);max-height:min(60vh,560px);overflow:auto;overscroll-behavior:contain;width:min(560px,calc(100vw - 2 * var(--s-4)));box-sizing:border-box}
  .ed-panel[hidden]{display:none}
  .ed-head{display:flex;align-items:center;justify-content:space-between;gap:var(--s-3)}
  .ed-head h2{font:600 var(--t-sub)/1.2 var(--head-font,var(--sans));margin:0;letter-spacing:0}
  .ed-panel p{margin:0;color:var(--ink-2);line-height:1.5}
  .ed-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
  .ed-list li{display:grid;grid-template-columns:20px minmax(0,1fr) auto;gap:var(--s-3);align-items:start;padding:var(--s-3) 0;border-top:1px solid var(--line)}
  .ed-list li:first-child{border-top:0}
  .ed-list .icon{width:20px;height:20px;color:var(--ink-3);margin-top:2px}
  .ed-list b{font-weight:600;display:block}
  .ed-list .was{color:var(--mut);text-decoration:line-through}
  .ed-list .now{color:var(--ink)}
  .ed-list .thread{white-space:pre-line}
  .ed-list small{display:block;color:var(--ink-2);line-height:1.45;overflow-wrap:anywhere}
  .ed-list .acts{display:flex;gap:var(--s-1)}
  .ed-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:var(--s-2)}
  .ed-steps li{display:flex;gap:var(--s-2);align-items:center;color:var(--ink-3)}
  .ed-steps li.done{color:var(--ink)}
  .ed-steps li.now{color:var(--ink);font-weight:600}
  .ed-steps .icon{width:18px;height:18px}
  .ed-err{color:var(--danger)}
  .ed-row{display:flex;gap:var(--s-2);justify-content:flex-end;flex-wrap:wrap}
  .ed-field{display:flex;flex-direction:column;gap:var(--s-2)}
  .ed-field label{font:500 var(--t-label)/1 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3)}
  .ed-field input,.ed-panel textarea{font:14px var(--mono);padding:var(--s-3);border-radius:var(--r-sm);border:1px solid var(--line-2);background:var(--surface);color:var(--ink);width:100%;box-sizing:border-box}
  .ed-panel textarea{min-height:30vh}
  .ed a{color:inherit}
  .ed-head .icon{width:18px;height:18px}
`;

  /* ---------- the page as built, before any script touched it ---------- */
  function getPristine() {
    if (pristine) return Promise.resolve(pristine);
    if (ANY) return Promise.resolve(pristine = doc.createElement('div')); // no page file: the live page is the baseline
    return fetch(location.pathname, { cache: 'no-cache' }).then(r => r.text()).then(t => {
      const d = new DOMParser().parseFromString(t, 'text/html'), w = d.createElement('div');
      (outermost([...d.querySelectorAll(CFG.scope)]).length ? outermost([...d.querySelectorAll(CFG.scope)]) : [d.body]).forEach(r => w.append(r));
      return (pristine = w);
    });
  }
  // the live page and the page as built are matched by order, so both lists filter by the same static rule
  const skipSel = el => !!el.closest(SKIP);
  const list = (scope, tag) => [...scope.querySelectorAll(tag)].filter(e => !skipSel(e));
  const liveList = tag => scopeAll(tag).filter(e => !skipSel(e) && !own(e)); // paragraphs added here are not in the page file
  const tagOf = el => el.tagName.toLowerCase() + (el.classList.contains('d-lede') ? '.d-lede' : '');
  /* any site: an element is its path from <body> - a unique id, or its tag and place among the
     same tags beside it (the editor's own new paragraphs not counted) */
  const own = e => e.classList && e.classList.contains('ed-new');
  function pathOf(el) {
    const segs = [];
    for (let e = el; e && e !== doc.body && e.nodeType === 1; e = e.parentElement) {
      if (e.id && doc.querySelectorAll('#' + CSS.escape(e.id)).length === 1) { segs.unshift('#' + e.id); break; }
      segs.unshift(e.tagName.toLowerCase() + ':' + ([...e.parentElement.children].filter(x => x.tagName === e.tagName && !own(x)).indexOf(e) + 1));
    }
    return segs.join('>');
  }
  function byPath(p) {
    let cur = doc.body;
    for (const sg of p.split('>')) {
      if (sg[0] === '#') { cur = doc.getElementById(sg.slice(1)); if (!cur) return null; continue; }
      const i = sg.lastIndexOf(':'), t = sg.slice(0, i), n = +sg.slice(i + 1);
      cur = [...cur.children].filter(x => x.tagName.toLowerCase() === t && !own(x))[n - 1]; if (!cur) return null;
    }
    return cur === doc.body ? null : cur;
  }
  const cssPath = p => (p[0] === '#' ? '' : 'body > ') + p.split('>').map(sg => sg[0] === '#' ? sg : sg.replace(/:(\d+)$/, ':nth-of-type($1)')).join(' > ');
  // the element as it was before any edit here: the live one, with this editor's own edits taken off
  function pairAny(live) {
    const ord = pathOf(live), p = live.cloneNode(true), cs = store.changes.filter(c => c.slug === SLUG && c.tag === '@' && c.ord === ord);
    const t = cs.find(c => c.type === 'text'), st = cs.find(c => c.type === 'style');
    if (t) p.innerHTML = t.before;
    if (st) st.prev == null ? p.removeAttribute('style') : p.setAttribute('style', st.prev);
    [p, ...p.querySelectorAll('[class]')].forEach(e => { [...e.classList].filter(k => k.startsWith('ed-')).forEach(k => e.classList.remove(k)); if (!e.classList.length) e.removeAttribute('class'); });
    p.removeAttribute('contenteditable');
    return { p, ord, tag: '@', outer: '', nth: 0 };
  }
  function pairFor(live) {
    if (ANY) return pairAny(live);
    const tag = tagOf(live), L = liveList(tag), P = list(pristine, tag), t = norm(live.textContent);
    const same = P.filter(p => norm(p.textContent) === t), liveSame = L.filter(l => norm(l.textContent) === t);
    const p = same.length ? same[Math.max(0, liveSame.indexOf(live))] || same[0] : P[L.indexOf(live)];
    if (!p) return null;
    const outer = p.outerHTML, nth = P.filter(q => q.outerHTML === outer).indexOf(p);
    return { p, ord: P.indexOf(p), tag, outer, nth };
  }
  function liveFor(tag, ord) {
    if (tag === '@') return byPath(ord);
    const P = list(pristine, tag), p = P[ord]; if (!p) return null;
    const L = liveList(tag), t = norm(p.textContent), same = P.filter(q => norm(q.textContent) === t), liveSame = L.filter(l => norm(l.textContent) === t);
    return liveSame[same.indexOf(p)] || L[ord] || null;
  }
  const kindOf = el => el.matches('.d-head h1') ? 'h1' : el.matches('.d-lede') ? 'lede' : '';
  const mine = () => store.changes.filter(c => c.slug === SLUG);
  const find = (type, tag, ord) => store.changes.find(c => c.slug === SLUG && c.type === type && c.tag === tag && c.ord === ord);
  // words of its own: bare text, or text it made bold or italic
  const ownWords = e => [...e.childNodes].some(n => n.textContent.trim() && (n.nodeType === 3 || (n.nodeType === 1 && n.matches('strong,em'))));
  // what a click in Text mode edits: a text block, or inside demos the nearest element that holds words itself
  function textTarget(t) {
    const a = rootOf(t); if (!a || inSkip(t)) return null;
    const b = t.closest(TEXT); if (b && !b.closest('.d-stage')) return b;
    for (let e = t; e && e !== a; e = e.parentElement) {
      if (e.closest('svg')) continue;
      // bold or italic inside a label is part of that label, not a block of its own
      if (e.matches('strong,em') && e.parentElement !== a && !e.parentElement.querySelector('div,ul,ol,table,figure,' + TEXT)) continue;
      if (ownWords(e)) return e;
    }
    return b;
  }

  /* what the pointer is really on: a click that lands on something faded out (stacked slides,
     annotations that cross-fade) goes to the visible element under it instead */
  function seen(el) {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < .05) return false; }
    return true;
  }
  /* a box that draws nothing where the pointer is - an empty positioned layer laid over a column
     (a callout gutter over captions) - is not what anyone means to click: what shows through is */
  const DRAWN = 'img,video,canvas,svg,picture,iframe,input,textarea,select,button';
  function paints(e, x, y) {
    if (e.matches(DRAWN)) return true;
    const cs = getComputedStyle(e);
    if (cs.backgroundImage !== 'none' || !/rgba\([^)]*,\s*0\)|transparent/.test(cs.backgroundColor)) return true;
    if (!ownWords(e)) return false;
    const b = e.getBoundingClientRect(); return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom; // its own words, line gaps included
  }
  function visibleAt(t, x, y) {
    if (!t || (seen(t) && paints(t, x, y))) return t;
    const all = (doc.elementsFromPoint(x, y) || []).filter(e => !e.closest('.ed-host,.ed-notes,.ed-draw') && inScope(e) && seen(e));
    return all.find(e => !e.contains(t) && paints(e, x, y)) || (seen(t) ? t : all[0] || null);
  }

  /* ---------- text, remove, add ---------- */
  // bold and italic leave as the page's own words for them: <strong> and <em>, never styled spans
  const semantic = h => h.replace(/<(\/?)b(\s[^>]*)?>/g, '<$1strong>').replace(/<(\/?)i(\s[^>]*)?>/g, '<$1em>').replace(/<span style="font-weight:\s*(?:bold|700);?">([\s\S]*?)<\/span>/g, '<strong>$1</strong>').replace(/<span style="font-style:\s*italic;?">([\s\S]*?)<\/span>/g, '<em>$1</em>').replace(/<(strong|em)><\/\1>/g, '');
  const clean = h => semantic(h).replace(/\s*contenteditable="[^"]*"/g, '').replace(/<br>\s*$/, '').replace(/&nbsp;/g, ' ').replace(/<(\/?)div>/g, '').replace(/ {2,}/g, ' ').trim();
  // buttons, labels and summaries cannot hold a caret, so their words are edited in a field laid over them
  function inlineEdit(el) {
    finishEdit(); const pr = pairFor(el); if (scripted(el, pr)) return refuse(el, 'this label');
    const ch = find('text', pr.tag, pr.ord); if (ch) el.innerHTML = ch.after;
    const tn = [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!tn) return;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el), inp = doc.createElement('input');
    inp.className = 'ed-inline'; inp.value = tn.textContent.trim(); inp.setAttribute('aria-label', 'Edit text');
    Object.assign(inp.style, { left: r.left + 'px', top: r.top + 'px', width: Math.max(r.width, 96) + 'px', height: r.height + 'px', font: cs.font, letterSpacing: cs.letterSpacing, textTransform: cs.textTransform });
    doc.body.append(inp); inp.focus(); inp.select();
    let gone = false; const done = keep => { if (gone) return; gone = true; removeEventListener('scroll', onScroll); inp.remove(); if (!keep) return;
      const lead = tn.textContent.match(/^\s*/)[0], tail = tn.textContent.match(/\s*$/)[0]; tn.textContent = lead + inp.value.trim() + tail;
      const after = clean(el.innerHTML.replace(/\s*class="ed-hov"/g, '')), base = clean(pr.p.innerHTML), c = find('text', pr.tag, pr.ord);
      if (after === base) { if (c) store.changes.splice(store.changes.indexOf(c), 1); el.classList.remove('ed-changed'); }
      else { if (c) c.after = after; else store.changes.push({ id: uid(), slug: SLUG, src: SRC, type: 'text', kind: '', tag: pr.tag, ord: pr.ord, outer: pr.outer, nth: pr.nth, before: pr.p.innerHTML, after, was: norm(pr.p.textContent), at: Date.now() }); el.classList.add('ed-changed'); snd('tick'); }
      save(); commit(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(true); } if (e.key === 'Escape') { e.preventDefault(); done(false); } e.stopPropagation(); });
    const y0 = scrollY, onScroll = () => { if (Math.abs(scrollY - y0) > 60) done(true); };
    inp.addEventListener('blur', () => done(true)); addEventListener('scroll', onScroll, { passive: true });
  }
  // pt: where the click landed - the caret goes there, not to the start of the block
  // pt: where the click landed; from: where the press began, when the pointer was dragged - that span is selected
  function startEdit(el, pt, from) {
    if (editing === el) return;
    const box = el.closest('button,summary,label,select'); if (box && inScope(box)) return inlineEdit(el.closest('button,summary,label') || el);
    finishEdit();
    if (own(el)) { el.contentEditable = 'true'; el.spellcheck = true; editing = el; el.focus({ preventScroll: true }); } // a paragraph added here: its words are the change itself
    else {
      const pr = pairFor(el); if (scripted(el, pr)) return refuse(el, 'this text');
      const ch = find('text', pr.tag, pr.ord);
      if (ch) el.innerHTML = ch.after; else if (!ANY) el.innerHTML = pr.p.innerHTML; // on any site the page's own nodes stay, listeners and all
      el.contentEditable = 'true'; el.spellcheck = true; editing = el; el.__pair = pr; el.focus({ preventScroll: true });
    }
    if (pt && from && Math.hypot(from.x - pt.clientX, from.y - pt.clientY) > 4) { const a = rangeAt(el, from.x, from.y), b = rangeAt(el, pt.clientX, pt.clientY); if (a && b) return getSelection().setBaseAndExtent(a.startContainer, a.startOffset, b.startContainer, b.startOffset); }
    if (pt) caretAt(el, pt.clientX, pt.clientY);
  }
  function caretAt(el, x, y) { const r = rangeAt(el, x, y); if (!r) return; r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  function rangeAt(el, x, y) {
    let r = null;
    if (doc.caretRangeFromPoint) r = doc.caretRangeFromPoint(x, y);
    else if (doc.caretPositionFromPoint) { const c = doc.caretPositionFromPoint(x, y); if (c) { r = doc.createRange(); r.setStart(c.offsetNode, c.offset); } }
    // stacked blocks (cross-fading notes) can hand back a caret in a faded one: then find it in this block's own words
    if (!r || !el.contains(r.startContainer)) r = caretIn(el, x, y);
    return r;
  }
  function caretIn(el, x, y) {
    const w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), probe = doc.createRange(); let best = null, bd = Infinity;
    for (let n = w.nextNode(); n; n = w.nextNode()) for (let i = 0; i < n.length; i++) {
      probe.setStart(n, i); probe.setEnd(n, i + 1); const b = probe.getBoundingClientRect(); if (!b.width && !b.height) continue;
      const dy = y < b.top ? b.top - y : y > b.bottom ? y - b.bottom : 0, after = x > b.left + b.width / 2, dx = Math.abs(x - (after ? b.right : b.left)), d = dy * 1000 + dx;
      if (d < bd) { bd = d; best = [n, after ? i + 1 : i]; }
    }
    if (!best) return null;
    const r = doc.createRange(); r.setStart(best[0], best[1]); return r;
  }
  function finishEdit() {
    const el = editing; if (!el) return; editing = null; el.removeAttribute('contenteditable'); dodgeSoon();
    if (el.classList.contains('ed-new')) { const c = store.changes.find(x => x.id === el.dataset.edId); if (c) { c.after = '<p>' + clean(el.innerHTML) + '</p>'; if (!norm(el.textContent)) { store.changes.splice(store.changes.indexOf(c), 1); el.remove(); } save(); commit(); } return; }
    const pr = el.__pair, after = clean(el.innerHTML), base = clean(pr.p.innerHTML), ch = find('text', pr.tag, pr.ord);
    if (/<(b|i)[\s>]|<span style="font-(weight|style)/.test(el.innerHTML)) el.innerHTML = after; // what is seen is what is saved: strong and em
    if (after === base) { if (ch) store.changes.splice(store.changes.indexOf(ch), 1); el.classList.remove('ed-changed'); }
    else { if (!ch || ch.after !== after) snd('tick'); if (ch) ch.after = after; else store.changes.push({ id: uid(), slug: SLUG, src: SRC, type: 'text', kind: kindOf(el), tag: pr.tag, ord: pr.ord, outer: pr.outer, nth: pr.nth, before: pr.p.innerHTML, after, was: norm(pr.p.textContent), at: Date.now() }); el.classList.add('ed-changed'); }
    save(); commit();
  }
  /* text the page's own script writes (a player's caption, a counter) is not in the page file:
     an edit there would be overwritten, a removal could break the script. Say so, offer a note. */
  function scripted(el, pr) {
    if (!pr) return true;
    if (ANY) return false;
    if (find('text', pr.tag, pr.ord) || find('remove', pr.tag, pr.ord)) return false;
    return norm(el.textContent) !== norm(pr.p.textContent);
  }
  function refuse(el, what) { say(`The page's script writes ${what}, so it isn't in the page file. Leave a comment and the agent will change it in the script.`, el); snd('error'); }
  function toggleRemove(el) {
    const pr = pairFor(el); if (scripted(el, pr)) return refuse(el, 'this block'); const ch = find('remove', pr.tag, pr.ord);
    if (ch) { store.changes.splice(store.changes.indexOf(ch), 1); el.classList.remove('ed-gone'); snd('undo'); }
    else { snd('delete'); store.changes.push({ id: uid(), slug: SLUG, src: SRC, type: 'remove', kind: kindOf(el), tag: pr.tag, ord: pr.ord, before: pr.p.outerHTML, was: norm(pr.p.textContent).slice(0, 160), at: Date.now() }); el.classList.add('ed-gone'); }
    save(); commit();
  }
  function addAfter(el) {
    const pr = pairFor(el); if (!pr) return refuse(el, 'this block');
    const c = { id: uid(), slug: SLUG, src: SRC, type: 'add', kind: '', tag: pr.tag, ord: pr.ord, before: pr.p.outerHTML, after: '<p></p>', was: norm(pr.p.textContent).slice(0, 160), at: Date.now() };
    store.changes.push(c); save(); snd('expand'); const n = placeNew(el, c); finishEdit(); n.contentEditable = 'true'; editing = n; n.focus();
  }
  function placeNew(anchor, c) { const n = doc.createElement('p'); n.className = 'ed-new ed-changed'; n.dataset.edId = c.id; n.innerHTML = c.after.replace(/^<p>|<\/p>$/g, ''); anchor.after(n); return n; }

  /* ---------- the pick (remove, add) ----------
     A block is whatever the page lays out as a block - not a list of tags - and holds words or
     media. Pointing picks the smallest one under the pointer; ↑ grows the pick to the block that
     holds it, ↓ shrinks it back; click or Enter applies the tool. Tab moves the pick with focus. */
  const pickBox = doc.createElement('div'); pickBox.className = 'ed-pick'; pickBox.hidden = true; pickBox.setAttribute('aria-hidden', 'true'); pickBox.innerHTML = '<b></b>';
  let pickStack = [], pickEl = null;
  const isBlock = e => { const d = getComputedStyle(e).display; return d !== 'inline' && d !== 'contents' && d !== 'none'; };
  const hasStuff = e => !!norm(e.textContent) || !!e.querySelector('img,svg,video,canvas,picture,iframe');
  const pickable = e => { const r = rootOf(e); return r && e !== r && !inSkip(e) && !e.closest('.ed-new') && isBlock(e) && hasStuff(e); };
  function blockAt(t) { for (let e = t; e && e.nodeType === 1; e = e.parentElement) { const r = rootOf(e); if (!r || e === r) return null; if (pickable(e)) return e; } return null; }
  function upOf(el) { for (let e = el.parentElement; e && e.nodeType === 1; e = e.parentElement) { const r = rootOf(e); if (!r || e === r) return null; if (pickable(e) && e.getBoundingClientRect().height > el.getBoundingClientRect().height + 1) return e; } return null; }
  function drawPick() {
    if (!pickEl || !pickEl.isConnected || (tool !== 'remove' && tool !== 'add') || state === 'off' || state === 'signin') { pickBox.hidden = true; return; }
    const r = pickEl.getBoundingClientRect();
    Object.assign(pickBox.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px' });
    pickBox.className = 'ed-pick' + (tool === 'add' ? ' add' : '');
    const verb = tool === 'add' ? 'Add a paragraph after' : pickEl.classList.contains('ed-gone') ? 'Bring back' : 'Remove';
    pickBox.querySelector('b').innerHTML = `${verb}<kbd>↑ ↓ to resize · ↩</kbd>`;
    pickBox.hidden = false;
  }
  function setPick(el, fresh) { if (fresh) pickStack = el ? [el] : []; pickEl = el; drawPick(); }
  function applyPick() {
    if (!pickEl) return; const el = pickEl;
    if (tool === 'remove') toggleRemove(el);
    else if (tool === 'add') addAfter(el.closest('li') ? el.closest('ul,ol') : el);
    drawPick();
  }

  /* ---------- move (V) ----------
     Like a design tool on the live page. A click selects the block under the pointer (a picture,
     a drawing, a video, or the smallest box that holds it); dragging moves it, the eight handles
     resize it. A move is a translate, a size is a width and height - style edits like any other,
     saved, undone, reviewed and sent the same way. */
  const ovl = c => { const d = doc.createElement('div'); d.className = c; d.hidden = true; d.setAttribute('aria-hidden', 'true'); return d; };
  const hbox = ovl('ed-hb'), sbox = ovl('ed-sel'), gx = ovl('ed-guide'), gy = ovl('ed-guide');
  sbox.innerHTML = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(h => `<i data-h="${h}"></i>`).join('') + '<b></b>';
  const SKIPM = '.d-pn,.d-toc,.snav,.ed-host,.ed-note,.ed-notes,.ed-draw,.ed-box,.ed-inline,.ed-sel,.ed-hb,.ed-new,script,style,noscript' + (CFG.skip ? ',' + CFG.skip : '');
  const MEDIA = 'img,picture,video,canvas,iframe,svg';
  let selEl = null, hovEl = null, dragging = false;
  const movable = e => { const r = rootOf(e); if (!r || e === r || e.closest(SKIPM) || chrome(e)) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).display !== 'contents'; };
  function moveTarget(t) {
    for (let e = t; e && e.nodeType === 1; e = e.parentElement) {
      if (e.ownerSVGElement) continue; // a part of a drawing: the drawing moves
      const r = rootOf(e); if (!r || e === r) return null;
      if ((e.matches(MEDIA) || isBlock(e)) && movable(e)) return e.parentElement && e.parentElement.tagName === 'PICTURE' ? e.parentElement : e;
    }
    return null;
  }
  const isMove = () => tool === 'move' && state === 'bar';
  const place = (el, r) => Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  function drawSel() {
    if (!selEl || !selEl.isConnected || !isMove()) sbox.hidden = true;
    else { const r = selEl.getBoundingClientRect(); place(sbox, r); sbox.querySelector('b').textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`; sbox.hidden = false; }
    if (!hovEl || hovEl === selEl || dragging || !hovEl.isConnected || !isMove()) hbox.hidden = true;
    else { place(hbox, hovEl.getBoundingClientRect()); hbox.hidden = false; }
  }
  function setSel(el) { selEl = el; if (el) hovEl = null; drawSel(); }
  // the translate an element has now, from the site or from an earlier move
  const curT = el => { const v = getComputedStyle(el).translate; if (!v || v === 'none') return [0, 0]; const [x, y] = v.split(' '); return [parseFloat(x) || 0, parseFloat(y) || 0]; };
  const px = v => Math.round(v * 10) / 10 + 'px';
  const what = el => el.matches(MEDIA) || el.tagName === 'PICTURE' ? `${el.tagName.toLowerCase()}${el.getAttribute('alt') ? ` "${el.getAttribute('alt')}"` : ''}` : (norm(el.textContent).slice(0, 80) || el.tagName.toLowerCase());
  // a style edit: what was set, laid over the element's own style attribute
  function applyStyle(el, c) { c.live == null ? el.removeAttribute('style') : el.setAttribute('style', c.live); Object.entries(c.style).forEach(([k, v]) => el.style.setProperty(k, v)); }
  // live0: the element's style attribute from before this gesture touched it
  function setStyle(el, props, live0 = el.getAttribute('style')) {
    // a drawing or a demo the page file cannot match is still known by its path: it moves, and the agent places it
    const pr = pairFor(el) || pairAny(el);
    let c = find('style', pr.tag, pr.ord);
    if (!c) { c = { id: uid(), slug: SLUG, src: SRC, type: 'style', kind: '', tag: pr.tag, ord: pr.ord, outer: pr.outer, nth: pr.nth, prev: pr.p.getAttribute('style'), live: live0, style: {}, was: what(el), at: Date.now() }; store.changes.push(c); }
    if (/^0px( 0px)?$/.test(props.translate || '')) props.translate = null;
    Object.entries(props).forEach(([k, v]) => { if (v === undefined) return; if (v === null) delete c.style[k]; else c.style[k] = v; });
    applyStyle(el, c);
    if (!Object.keys(c.style).length) store.changes.splice(store.changes.indexOf(c), 1);
    save(); return true;
  }
  /* smart guides: the moving box's edges and centre snap to its parent's and its siblings' */
  function snapTargets(el) {
    const xs = [], ys = [], p = el.parentElement; if (!p) return { xs, ys, span: null };
    const add = r => { xs.push(r.left, r.left + r.width / 2, r.right); ys.push(r.top, r.top + r.height / 2, r.bottom); };
    const pr = p.getBoundingClientRect(); add(pr);
    [...p.children].forEach(c => { if (c === el || !seen(c)) return; const r = c.getBoundingClientRect(); if (r.width && r.height) add(r); });
    return { xs, ys, span: pr };
  }
  function snap(r, dx, dy, T) {
    const near = (vals, cand) => { let b = null; for (const v of vals) for (const c of cand) { const d = v - c; if (Math.abs(d) <= 5 && (!b || Math.abs(d) < Math.abs(b.d))) b = { d, v }; } return b; };
    const bx = near(T.xs, [r.left + dx, r.left + r.width / 2 + dx, r.right + dx]), by = near(T.ys, [r.top + dy, r.top + r.height / 2 + dy, r.bottom + dy]);
    return { dx: dx + (bx ? bx.d : 0), dy: dy + (by ? by.d : 0), x: bx && bx.v, y: by && by.v };
  }
  function guides(g, T, r) {
    if (!g) { gx.hidden = gy.hidden = true; return; }
    const top = Math.min(T.span ? T.span.top : r.top, r.top), bot = Math.max(T.span ? T.span.bottom : r.bottom, r.bottom);
    const lft = Math.min(T.span ? T.span.left : r.left, r.left), rgt = Math.max(T.span ? T.span.right : r.right, r.right);
    if (g && g.x != null) { place(gx, { left: g.x, top, width: 1, height: bot - top }); gx.hidden = false; } else gx.hidden = true;
    if (g && g.y != null) { place(gy, { left: lft, top: g.y, width: rgt - lft, height: 1 }); gy.hidden = false; } else gy.hidden = true;
  }
  // a pointer drag: one frame per animation frame, the end saved as one step
  function track(e, frame, end) {
    let raf = 0, last = e, moved = false; const x0 = e.clientX, y0 = e.clientY;
    const mv = ev => { last = ev; if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 3) return; moved = true; dragging = true; if (!raf) raf = requestAnimationFrame(() => { raf = 0; frame(last, last.clientX - x0, last.clientY - y0); }); };
    const up = () => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); cancelAnimationFrame(raf);
      if (moved) { frame(last, last.clientX - x0, last.clientY - y0); end(); } dragging = false; guides(null); drawSel(); };
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true);
  }
  function startMove(e, el) {
    const [tx0, ty0] = curT(el), r0 = el.getBoundingClientRect(), T = snapTargets(el), live0 = el.getAttribute('style'); let ok = true;
    track(e, (ev, dx, dy) => {
      if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      const g = ev.metaKey || ev.ctrlKey ? { dx, dy } : snap(r0, dx, dy, T);
      el.style.translate = `${px(tx0 + g.dx)} ${px(ty0 + g.dy)}`; guides(g, T, el.getBoundingClientRect()); drawSel();
    }, () => { const [tx, ty] = curT(el); ok = setStyle(el, { translate: tx || ty ? `${px(tx)} ${px(ty)}` : null }, live0); if (ok) { commit(); snd('tick'); } });
  }
  function startResize(e, h) {
    const el = selEl; if (!el) return;
    const cs = getComputedStyle(el), r0 = el.getBoundingClientRect(), [tx0, ty0] = curT(el), n = v => parseFloat(v) || 0, live0 = el.getAttribute('style');
    const exW = cs.boxSizing === 'border-box' ? 0 : n(cs.paddingLeft) + n(cs.paddingRight) + n(cs.borderLeftWidth) + n(cs.borderRightWidth);
    const exH = cs.boxSizing === 'border-box' ? 0 : n(cs.paddingTop) + n(cs.paddingBottom) + n(cs.borderTopWidth) + n(cs.borderBottomWidth);
    const ax = h.includes('w') ? -1 : h.includes('e') ? 1 : 0, ay = h.includes('n') ? -1 : h.includes('s') ? 1 : 0, ratio = r0.width / Math.max(1, r0.height);
    const flexed = el.parentElement && /flex|grid/.test(getComputedStyle(el.parentElement).display);
    const set = {};
    track(e, (ev, dx, dy) => {
      const k = ev.altKey ? 2 : 1;
      let w = ax ? r0.width + ax * dx * k : r0.width, hh = ay ? r0.height + ay * dy * k : r0.height;
      if (ev.shiftKey) { if (ax && ay) { if (w / r0.width > hh / r0.height) hh = w / ratio; else w = hh * ratio; } else if (ax) hh = w / ratio; else if (ay) w = hh * ratio; }
      w = Math.max(8, Math.round(w)); hh = Math.max(8, Math.round(hh));
      const wSet = ax || (ev.shiftKey && ay), hSet = ay || (ev.shiftKey && ax);
      if (wSet) Object.assign(set, { width: px(w - exW), 'max-width': 'none', 'min-width': '0px' });
      if (hSet) Object.assign(set, { height: px(hh - exH), 'max-height': 'none', 'min-height': '0px' });
      if (flexed) set.flex = 'none';
      Object.entries(set).forEach(([p, v]) => el.style.setProperty(p, v));
      // the edge that is not being dragged stays put, wherever the layout moves the box
      el.style.translate = `${px(tx0)} ${px(ty0)}`; const r = el.getBoundingClientRect();
      const wantL = ev.altKey ? r0.left + (r0.width - r.width) / 2 : ax < 0 ? r0.right - r.width : r0.left;
      const wantT = ev.altKey ? r0.top + (r0.height - r.height) / 2 : ay < 0 ? r0.bottom - r.height : r0.top;
      set.translate = `${px(tx0 + wantL - r.left)} ${px(ty0 + wantT - r.top)}`; el.style.translate = set.translate; drawSel();
    }, () => { if (setStyle(el, set, live0)) { commit(); snd('tick'); } });
  }
  function nudge(el, dx, dy) { const [tx, ty] = curT(el), x = tx + dx, y = ty + dy; setStyle(el, { translate: x || y ? `${px(x)} ${px(y)}` : null }); drawSel(); }
  // walking the page as a tree: into the first child, out to the parent, across to a sibling
  // stacked, faded-out blocks (the other notes of a walk-through) are skipped: only what is seen is picked
  function childOf(el) { for (const c of el.querySelectorAll('*')) { if (c.ownerSVGElement) continue; if (movable(c) && moveTarget(c) === c && seen(c)) return c; } return null; }
  function parentOf(el) { for (let e = el.parentElement; e; e = e.parentElement) { const r = rootOf(e); if (!r || e === r) return null; if (movable(e) && (isBlock(e) || e.matches(MEDIA))) return e; } return null; }
  function siblingOf(el, d) { const p = el.parentElement; if (!p) return null; const sib = [...p.children].filter(c => c === el || (movable(c) && seen(c) && (isBlock(c) || c.matches(MEDIA)))); const i = sib.indexOf(el); return sib[(i + d + sib.length) % sib.length]; }
  // the page scrolls only for a block off screen: one inside a pinned stage is already in view, and scrolling to it would jump
  function selectBy(el) { if (!el) return; setSel(el); snd('select'); const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); drawSel(); }
  addEventListener('pointerdown', e => {
    if (!isMove() || e.button !== 0) return;
    const path = e.composedPath ? e.composedPath() : [e.target];
    if (path.some(x => x === host || (x.classList && (x.classList.contains('ed-note') || x.classList.contains('ed-notes'))))) return;
    if (editing && editing.contains(e.target)) return;
    const h = e.target.closest && e.target.closest('.ed-sel i');
    if (h) { e.preventDefault(); e.stopPropagation(); return startResize(e, h.dataset.h); }
    const t = visibleAt(e.target, e.clientX, e.clientY); if (!t || !rootOf(t)) return;
    let el = null;
    if (selEl && !(e.metaKey || e.ctrlKey)) { const r = selEl.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) el = selEl; }
    el = el || moveTarget(t);
    e.preventDefault(); e.stopPropagation();
    if (!el) return setSel(null);
    if (el !== selEl) { setSel(el); snd('select'); }
    startMove(e, el);
  }, true);
  // the page's own clicks (links, buttons, sliders) wait while things are being moved
  addEventListener('click', e => { if (!isMove() || (e.composedPath && e.composedPath().includes(host))) return; const t = e.target; if (!t.closest || t.closest('.ed-note,.ed-notes') || (editing && editing.contains(t)) || !rootOf(t)) return; e.preventDefault(); e.stopPropagation(); }, true);
  addEventListener('dragstart', e => { if (isMove()) e.preventDefault(); }, true);
  addEventListener('dblclick', e => { if (!isMove()) return; const el = textTarget(visibleAt(e.target, e.clientX, e.clientY)); if (el) { e.preventDefault(); setSel(null); startEdit(el, e); } }, true);
  let movRaf = 0, movPt = null;
  addEventListener('pointermove', e => { if (!isMove() || dragging) return; movPt = e; if (movRaf) return;
    movRaf = requestAnimationFrame(() => { movRaf = 0; const ev = movPt; if (!(ev.target instanceof Element)) return; if (ev.composedPath && ev.composedPath().includes(host)) { hovEl = null; return drawSel(); }
      const t = visibleAt(ev.target, ev.clientX, ev.clientY); hovEl = t && rootOf(t) ? moveTarget(t) : null; drawSel(); }); }, { passive: true, capture: true });
  addEventListener('scroll', () => drawSel(), { passive: true, capture: true }); addEventListener('resize', () => drawSel());

  /* ---------- notes: comment threads ----------
     A note has two parts. The box dragged on the page is only its boundary: a dashed line round
     the part meant. The note itself is a small sticky card at that boundary's corner, holding a
     thread: messages under hairlines, newest last, and a reply line under a dashed rule. Return
     sends, Shift+Return breaks the line; pointing at a message offers edit and delete; the check
     resolves the thread. Esc (or done) folds it into one dot on the boundary's corner, which counts
     its messages, solid once resolved. The card is the system's own, in a shadow root of its own
     so the page's styles never reach it; notes sit in page coordinates on a layer of their own. */
  let sysText = '';
  const sysSheet = (() => { try { return new CSSStyleSheet(); } catch { return null; } })();
  const NCSS = `
  :host{position:absolute;left:0;top:0;width:0;height:0;font-family:var(--sans);font-size:var(--t-ui);color:var(--ink);line-height:1.5}
  .n{position:absolute;display:flex;flex-direction:column;box-sizing:border-box;width:236px;min-width:200px;max-width:min(420px,calc(100vw - 32px));max-height:min(380px,70vh);padding:4px 16px 0;background:var(--paper);border:1px solid var(--line-2);border-radius:var(--r-md);box-shadow:var(--shadow-pop);overflow:hidden;resize:horizontal;transform-origin:0 0;cursor:grab}
  .n.grabbing{cursor:grabbing}
  .n[hidden],.dot[hidden]{display:none}
  .msgs{overflow:hidden auto;overscroll-behavior:contain;min-height:0;padding-top:10px;scrollbar-width:thin}
  .msgs:empty{padding:0}
  .m{position:relative;padding:0 0 10px}
  .m + .m{padding-top:10px;border-top:1px solid var(--line)}
  .m p{margin:0;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
  .m time{display:block;font-size:var(--t-label);color:var(--mut);margin-top:2px}
  .m .acts{position:absolute;top:-2px;right:0;display:flex;opacity:0;transition:opacity var(--d-fast);background:var(--paper);border-radius:var(--r-sm)}
  .m + .m .acts{top:8px}
  .m:hover .acts,.m:focus-within .acts{opacity:1}
  .m p[contenteditable="true"]{outline:none;background:var(--surface-2);border-radius:var(--r-xs);margin:-2px -4px;padding:2px 4px;cursor:text}
  .compose{display:flex;align-items:flex-end;gap:2px;padding:10px 0;cursor:auto}
  .msgs:not(:empty) + .compose{border-top:1px dashed var(--line-2)}
  .compose textarea{flex:1;min-width:0;display:block;box-sizing:border-box;border:0;background:none;resize:none;font:inherit;font-size:var(--t-ui);line-height:1.5;color:var(--ink);padding:4px 0;margin:0;outline:none;overflow:hidden;max-height:120px}
  .compose textarea::placeholder{color:var(--mut)}
  .btn-icon.btn-sm{width:28px;min-height:28px;height:28px;padding:0;display:grid;place-items:center}
  .icon{width:16px;height:16px}
  .dot{position:absolute;display:grid;place-items:center;width:28px;height:28px;margin:-14px 0 0 -14px;padding:0;box-sizing:border-box;border:1px solid var(--line-2);border-radius:50%;background:var(--paper);box-shadow:var(--shadow-pop);color:var(--ink);cursor:grab;font:600 11px/1 var(--mono)}
  .dot.done{background:var(--ink);color:var(--paper);border-color:var(--ink)}
  :focus-visible{outline:none}
  .dot:focus-visible{background:var(--surface-2)}
  .dot.done:focus-visible{background:var(--ink-2)}
  .btn-quiet:focus-visible{background:var(--surface-2);color:var(--ink)}
  .dot-tip{position:absolute;pointer-events:none}
  .dot-tip [role="tooltip"]{max-width:260px;white-space:normal}
  @media (prefers-reduced-motion:reduce){.m .acts{transition:none}}`;
  const noteSheet = (() => { try { const x = new CSSStyleSheet(); x.replaceSync(NCSS); return x; } catch { return null; } })();
  const noteHosts = new Set();
  const notesLayer = () => doc.querySelector('.ed-notes') || doc.body.appendChild(Object.assign(doc.createElement('div'), { className: 'ed-notes' }));
  function styleNotes() {
    if (sysSheet) { try { sysSheet.replaceSync(sysText); } catch {} }
    else noteHosts.forEach(h => { const st = h.shadowRoot.querySelector('style[data-sys]'); if (st) st.textContent = sysText; });
  }
  const pageY = el => el.getBoundingClientRect().top + scrollY;
  function headingAbove(y) { let h = null;
    scopeAll('h1,h2,h3').forEach(e => { if (e.offsetParent && !inSkip(e) && pageY(e) <= y + 4) h = e; }); return h ? norm(h.textContent) : 'the top of the page'; }
  const firstWords = t => { const w = norm(t); return w.length > 60 ? w.slice(0, 58).trim() + '…' : w; };
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent), MOD = MAC ? '⌥' : 'Alt', CMD = MAC ? '⌘' : 'Ctrl ';
  const CARD = { w: 236, h: 120 };
  /* what a note is on: the largest block inside its boundary that holds the boundary's centre (or the
     smallest one there, when the boundary is drawn inside a block). Its words go with the note, so the
     agent knows the block. A block that is pinned (a walk-through's stage, a sticky panel) carries the
     note: it rides along while the block is pinned, and is out of sight while the block is. */
  const pinnedIn = el => { const r = rootOf(el); for (let e = el; e && e !== r; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'sticky' || p === 'fixed') return true; } return false; };
  function anchorAt(x, y, w, h) { // the boundary in screen coordinates
    const hits = (doc.elementsFromPoint(x + w / 2, y + h / 2) || []).filter(e => !e.closest('.ed-host,.ed-notes,.ed-note,.ed-draw,.ed-box,.ed-sel,.ed-hb,.ed-pick') && inScope(e) && seen(e));
    let b = null; for (const e of hits) { b = blockAt(e); if (b) break; } if (!b) return null;
    for (let u = upOf(b); u; u = upOf(u)) { const q = u.getBoundingClientRect(); if (q.left >= x - 24 && q.top >= y - 24 && q.right <= x + w + 24 && q.bottom <= y + h + 24) b = u; else break; }
    return b;
  }
  // a block's words as written in the page (not as styled: no capitals from CSS), a space between its blocks
  function wordsIn(el) { const w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT); let out = '', last = null;
    for (let t = w.nextNode(); t; t = w.nextNode()) { let b = t.parentElement; while (b !== el && getComputedStyle(b).display === 'inline') b = b.parentElement; out += (last && b !== last ? ' ' : '') + t.textContent; last = b; }
    return norm(out); }
  const pinEls = new Map();
  function pinEl(n) { if (!n.pin) return null; let e = pinEls.get(n.id); if (!e || !e.isConnected) { e = liveFor(n.pin.tag, n.pin.ord); if (e) pinEls.set(n.id, e); } return e; }
  // where the note's boundary is now, in page coordinates, and whether its block is in sight
  function posOf(n) {
    const e = pinEl(n); if (!e) return { x: n.x, y: n.y, shown: true };
    const r = e.getBoundingClientRect(); return { x: Math.round(r.left + scrollX + n.pin.ox), y: Math.round(r.top + scrollY + n.pin.oy), shown: seen(e) && r.bottom > 0 && r.top < innerHeight };
  }
  function moveNote(n, x, y) { const e = pinEl(n); n.x = Math.max(0, x); n.y = Math.max(0, y); if (e) { const r = e.getBoundingClientRect(); n.pin.ox = n.x - Math.round(r.left + scrollX); n.pin.oy = n.y - Math.round(r.top + scrollY); } }
  const placers = new Set(); let placeRaf = 0, placeT = 0;
  const replace = () => { if (!placers.size) return; if (!placeRaf) placeRaf = requestAnimationFrame(() => { placeRaf = 0; placers.forEach(f => f()); });
    clearTimeout(placeT); placeT = setTimeout(() => placers.forEach(f => f()), 650); }; // once the cross-fades have settled
  addEventListener('scroll', replace, { passive: true }); addEventListener('resize', replace);
  // a note is a thread; its text is the thread in words, for review, copy and the pull request
  const threadOf = n => { if (!n.thread) n.thread = norm(n.text) ? [{ text: n.text, at: n.at || Date.now() }] : []; return n.thread; };
  const wordsOf = n => threadOf(n).map((m, i) => (i ? '↳ ' : '') + m.text).join('\n');
  const live = n => !!threadOf(n).length && !n.resolved; // what counts, and what is sent
  const ago = t => { const s = (Date.now() - t) / 1e3; return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + 'm' : s < 86400 ? Math.round(s / 3600) + 'h' : Math.round(s / 86400) + 'd'; };
  // where the card sits against its boundary: beside it if there is room, else tucked inside its corner
  function cardSpot(n) {
    const W = doc.documentElement.clientWidth, x = posOf(n).x;
    if (x + n.w + 12 + n.cw <= W - 8) return [n.w + 12, 0];
    if (x - n.cw - 12 >= 8) return [-n.cw - 12, 0];
    return [Math.max(0, n.w - n.cw - 8), 8];
  }
  function drawNote(n, open) {
    // notes from before boundaries: their box becomes the boundary, the card takes the sticky size
    if (!n.pg) { const r = article().getBoundingClientRect(); n.x += Math.round(r.left + scrollX); n.y += Math.round(r.top + scrollY); n.pg = 1; }
    if (!n.cw) { n.cw = CARD.w; [n.dx, n.dy] = cardSpot(n); }
    const T = threadOf(n); n.text = wordsOf(n);
    const zone = doc.createElement('div'); zone.className = 'ed-zone'; zone.setAttribute('aria-hidden', 'true');
    const el = doc.createElement('div'); el.className = 'ed-note'; el.dataset.id = n.id; el.__zone = zone;
    const sr = el.attachShadow({ mode: 'open' });
    if (sysSheet && noteSheet) sr.adoptedStyleSheets = [sysSheet, noteSheet];
    else sr.innerHTML = `<style data-sys>${sysText}</style><style>${NCSS}</style>`;
    el.setAttribute('data-theme', html.dataset.theme === 'dark' ? 'dark' : 'light');
    const box = doc.createElement('div');
    box.innerHTML = `<button type="button" class="dot" aria-describedby="t"></button><span class="tip dot-tip"><span role="tooltip" id="t"></span></span>
      <section class="n" role="group" aria-label="Comment thread">
        <div class="msgs"></div>
        <div class="compose">
          <textarea rows="1" aria-label="Reply" placeholder="Reply"></textarea>
          <button type="button" class="btn btn-quiet btn-icon btn-sm" data-n="resolve" aria-label="Resolve the thread" title="Resolve">${icon('check')}</button>
          <button type="button" class="btn btn-quiet btn-icon btn-sm" data-n="send" aria-label="Send" title="Send ↩">${icon('arrow-up')}</button>
        </div>
      </section>`;
    while (box.firstChild) sr.append(box.firstChild);
    const dot = sr.querySelector('.dot'), tip = sr.querySelector('.dot-tip'), card = sr.querySelector('.n'), list = sr.querySelector('.msgs'), ta = sr.querySelector('textarea');
    ta.value = n.draft || '';
    let morphing = false;
    const place = () => {
      if (!el.isConnected && placed) return placers.delete(place);
      const P = posOf(n), vis = P.shown || (!card.hidden && sr.activeElement) ? '' : 'hidden'; // an open note being written stays in sight
      el.style.visibility = zone.style.visibility = vis;
      Object.assign(zone.style, { left: P.x + 'px', top: P.y + 'px', width: n.w + 'px', height: n.h + 'px' });
      Object.assign(card.style, { left: P.x + n.dx + 'px', top: P.y + n.dy + 'px', width: n.cw + 'px' });
      dot.style.left = P.x + n.w + 'px'; dot.style.top = P.y + 'px';
      Object.assign(tip.style, { left: P.x + n.w - 14 + 'px', top: P.y - 14 + 'px', width: '28px', height: '28px' });
    };
    let placed = false; if (n.pin) placers.add(place);
    const paintDot = () => {
      const t = T.length ? firstWords(T[0].text) + (T.length > 1 ? ` · ${T.length - 1} more` : '') : 'Empty comment';
      sr.querySelector('#t').textContent = (n.resolved ? 'Resolved: ' : '') + t;
      dot.classList.toggle('done', !!n.resolved); dot.innerHTML = n.resolved ? icon('check') : String(T.length || '');
      dot.setAttribute('aria-label', `${n.resolved ? 'Resolved comment' : 'Comment'}, ${T.length} message${T.length === 1 ? '' : 's'}: ${t}. Enter opens it, arrow keys move it, Delete removes it`);
    };
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; };
    const paint = () => {
      list.innerHTML = T.map((m, i) => `<div class="m" data-i="${i}"><p>${esc(m.text)}</p><time datetime="${new Date(m.at).toISOString()}">${ago(m.at)}${m.edited ? ' · edited' : ''}</time><span class="acts">
        <button type="button" class="btn btn-quiet btn-icon btn-sm" data-a="edit" aria-label="Edit this message" title="Edit">${icon('pencil-simple')}</button>
        <button type="button" class="btn btn-quiet btn-icon btn-sm" data-a="del" aria-label="Delete this message" title="Delete">${icon('trash')}</button></span></div>`).join('');
      list.scrollTop = list.scrollHeight; ta.placeholder = T.length ? 'Reply' : 'Add a comment'; n.text = wordsOf(n); paintDot();
    };
    const showZone = v => zone.classList.toggle('on', v);
    // one shape changing state: the card shrinks into the dot, and grows back out of it
    const toDot = done => {
      if (reduce() || !card.animate) { card.hidden = true; dot.hidden = false; return done && done(); }
      const P = posOf(n), c = card.getBoundingClientRect(), d = { x: P.x + n.w - scrollX, y: P.y - scrollY }, s = 28 / Math.max(c.width, 1);
      morphing = true;
      const an = card.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${d.x - c.left - 14}px,${d.y - c.top - 14}px) scale(${s})`, opacity: 0 }], { duration: 200, easing: 'cubic-bezier(.4,0,.2,1)' });
      an.onfinish = an.oncancel = () => { morphing = false; card.hidden = true; dot.hidden = false; done && done(); };
    };
    const fromDot = () => {
      dot.hidden = true; card.hidden = false;
      if (reduce() || !card.animate) return;
      const P = posOf(n), c = card.getBoundingClientRect(), d = { x: P.x + n.w - scrollX, y: P.y - scrollY }, s = 28 / Math.max(c.width, 1);
      morphing = true;
      const an = card.animate([{ transform: `translate(${d.x - c.left - 14}px,${d.y - c.top - 14}px) scale(${s})`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
      an.onfinish = an.oncancel = () => { morphing = false; };
    };
    const focusReply = () => { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); };
    const openNote = () => { if (!card.hidden) return; n.closed = false; save(); showZone(true); paint(); fromDot(); grow(); snd('expand'); focusReply(); };
    const remove = () => { store.notes.splice(store.notes.indexOf(n), 1); noteHosts.delete(el); placers.delete(place); zone.remove(); el.remove(); save(); commit(); snd('delete'); };
    const send = () => {
      const t = ta.value.trim(); if (!t) return false;
      T.push({ text: t, at: Date.now() }); n.resolved = false; ta.value = ''; n.draft = ''; grow();
      n.near = headingAbove(n.y); paint(); save(); commit(); snd('tick'); return true;
    };
    // folding keeps what was typed: an unsent reply is sent first, a thread with nothing in it goes
    const fold = () => {
      send();
      if (!T.length) return remove();
      n.near = headingAbove(n.y); n.closed = true; save(); commit(); paintDot(); showZone(false);
      toDot(() => dot.focus({ preventScroll: true })); snd('collapse');
    };
    ta.addEventListener('input', () => { n.draft = ta.value; grow(); save(); });
    ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (e.altKey || e.metaKey || e.ctrlKey) fold(); else send(); }
    });
    card.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !(e.target.isContentEditable)) { e.preventDefault(); e.stopPropagation(); fold(); return; }
      e.stopPropagation(); // the page's single-key tools stay out of a note
    });
    sr.querySelector('[data-n="send"]').addEventListener('click', () => { send(); focusReply(); });
    sr.querySelector('[data-n="resolve"]').addEventListener('click', () => { send(); if (!T.length) return remove(); n.resolved = true; snd('success'); fold(); });
    // a message: edit it in place (Return keeps, Esc puts it back), or delete it
    list.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const m = b.closest('.m'), i = +m.dataset.i;
      if (b.dataset.a === 'del') { T.splice(i, 1); paint(); save(); commit(); snd('delete'); focusReply(); return; }
      const p = m.querySelector('p'); p.contentEditable = 'plaintext-only'; if (p.contentEditable !== 'plaintext-only') p.contentEditable = 'true';
      p.focus(); const s = sr.getSelection ? sr.getSelection() : getSelection(); s.selectAllChildren(p); s.collapseToEnd();
      let gone = false; const done = keep => { if (gone) return; gone = true; p.removeAttribute('contenteditable'); const t = p.innerText.trim();
        if (keep && t && t !== T[i].text) { T[i].text = t; T[i].edited = true; save(); commit(); snd('tick'); } paint(); };
      p.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); done(true); focusReply(); } if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); done(false); focusReply(); } });
      p.addEventListener('blur', () => done(true), { once: true });
    });
    // keys on the dot: arrows move the whole note (Shift: further), Delete removes it
    const step = e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; return k ? k.map(v => v * (e.shiftKey ? 40 : 8)) : null; };
    dot.addEventListener('keydown', e => {
      const k = step(e);
      if (k) { e.preventDefault(); e.stopPropagation(); const P = posOf(n); moveNote(n, P.x + k[0], P.y + k[1]); place(); save(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); remove(); return; }
      if (e.key === 'Escape') e.stopPropagation();
    });
    ['pointerenter', 'focus'].forEach(t => dot.addEventListener(t, () => zone.classList.add('peek')));
    ['pointerleave', 'blur'].forEach(t => dot.addEventListener(t, () => zone.classList.remove('peek')));
    // pointer: the card drags by anywhere that is not words to type or a button; the dot drags the whole note
    const drag = (target, whole) => target.addEventListener('pointerdown', e => {
      if (e.button !== 0 || (!whole && e.target.closest('textarea,button,[contenteditable]'))) return;
      const r = card.getBoundingClientRect(); if (!whole && e.clientX > r.right - 16 && e.clientY > r.bottom - 16) return; // the resize corner
      const x0 = e.pageX, y0 = e.pageY, P = posOf(n), a = whole ? [P.x, P.y] : [n.dx, n.dy]; let moved = false;
      const mv = ev => { const dx = ev.pageX - x0, dy = ev.pageY - y0; if (!moved && Math.hypot(dx, dy) < 4) return; if (!moved) card.classList.add('grabbing'); moved = true;
        if (whole) moveNote(n, a[0] + dx, a[1] + dy); else { n.dx = a[0] + dx; n.dy = a[1] + dy; } place(); };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); card.classList.remove('grabbing'); if (moved) { n.near = headingAbove(n.y); save(); target.__moved = true; setTimeout(() => { target.__moved = false; }, 0); } };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    drag(card, false); drag(dot, true);
    dot.addEventListener('click', () => { if (!dot.__moved) openNote(); });
    new ResizeObserver(() => { if (card.hidden || morphing || !el.isConnected) return; const w = Math.round(card.offsetWidth); if (Math.abs(w - n.cw) > 1) { n.cw = w; save(); } }).observe(card);
    paint(); place(); placed = true;
    const isOpen = open || !n.closed || !T.length;
    dot.hidden = isOpen; card.hidden = !isOpen; showZone(isOpen);
    noteHosts.add(el); notesLayer().append(zone, el);
    if (open) { grow(); focusReply(); } else requestAnimationFrame(grow);
    return el;
  }
  // a new note: the boundary is what was marked; the card is a sticky note beside it, its reply line ready
  function newNote(x, y, w, h, text = '') {
    const n = { id: uid(), slug: SLUG, src: SRC, pg: 1, x: Math.round(x), y: Math.round(y), w: Math.round(Math.max(24, w || 0)), h: Math.round(Math.max(24, h || 0)), cw: CARD.w, thread: [], draft: text, text: '', near: headingAbove(y), at: Date.now() };
    const b = anchorAt(n.x - scrollX, n.y - scrollY, n.w, n.h);
    if (b) { n.on = b.matches(MEDIA) || b.tagName === 'PICTURE' ? what(b) : firstWords(wordsIn(b));
      const pr = pinnedIn(b) && (pairFor(b) || pairAny(b)); if (pr) { const r = b.getBoundingClientRect(); n.pin = { tag: pr.tag, ord: pr.ord, ox: n.x - Math.round(r.left + scrollX), oy: n.y - Math.round(r.top + scrollY) }; pinEls.set(n.id, b); } }
    [n.dx, n.dy] = cardSpot(n);
    store.notes.push(n); save(); snd('press'); setTool('text'); drawNote(n, true); return n;
  }
  let drawLayer = null;
  function noteLayer(on) {
    if (drawLayer) { drawLayer.remove(); drawLayer = null; } if (!on) return;
    drawLayer = doc.createElement('div'); drawLayer.className = 'ed-draw'; drawLayer.setAttribute('aria-hidden', 'true'); doc.body.append(drawLayer);
    drawLayer.addEventListener('pointerdown', e => { e.preventDefault(); const x0 = e.clientX, y0 = e.clientY, box = doc.createElement('div'); box.className = 'ed-box'; doc.body.append(box);
      const mv = ev => Object.assign(box.style, { left: Math.min(x0, ev.clientX) + 'px', top: Math.min(y0, ev.clientY) + 'px', width: Math.abs(ev.clientX - x0) + 'px', height: Math.abs(ev.clientY - y0) + 'px' });
      const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); box.remove();
        let w = Math.abs(ev.clientX - x0), h = Math.abs(ev.clientY - y0), x = Math.min(x0, ev.clientX), y = Math.min(y0, ev.clientY);
        if (w < 8 && h < 8) { x -= 16; y -= 16; w = h = 32; } // a click marks a small spot
        newNote(x + scrollX, y + scrollY, w, h); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); });
  }

  /* ---------- the widget ---------- */
  const host = doc.createElement('div'); host.className = 'ed-host'; const SR = host.attachShadow({ mode: 'open' });
  const sysCss = doc.createElement('style'), ownCss = doc.createElement('style'); ownCss.textContent = WCSS; SR.append(sysCss, ownCss);
  fetch(CFG.css || root + 'heyrav.css').then(r => r.text()).then(t => { sysText = t.replace(/:root\b/g, ':host').replace(/\[data-theme="dark"\]/g, ':host([data-theme="dark"])'); sysCss.textContent = sysText; styleNotes(); }).catch(() => {});
  const syncTheme = () => { const th = html.dataset.theme === 'dark' ? 'dark' : 'light'; host.setAttribute('data-theme', th); noteHosts.forEach(h => h.setAttribute('data-theme', th)); }; syncTheme();
  new MutationObserver(syncTheme).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  const W = doc.createElement('div'); W.className = 'ed'; W.setAttribute('role', 'region'); W.setAttribute('aria-label', 'Edit this site');
  const tipBtn = (attrs, ic, label, key, extra = '') => `<span class="tip"><button type="button" class="btn btn-quiet btn-icon" ${attrs} aria-label="${label}">${icon(ic)}${extra}</button><span role="tooltip">${label}${key ? `<span class="kbd">${key}</span>` : ''}</span></span>`;
  W.innerHTML = `<div class="ed-panel" hidden></div><div class="ed-msg" role="status" hidden><p></p><button type="button" class="btn btn-quiet btn-sm" data-x="msgnote">${icon('chat-circle')}Leave a comment here</button></div><div class="ed-bar">
    <span class="tip" data-off><button type="button" class="btn btn-quiet btn-icon" data-act="open" aria-label="Edit this page">${icon('pencil-simple')}<span class="ed-n"></span></button><span role="tooltip">Edit this page</span></span>
    <div class="seg" role="group" aria-label="Tool" data-on>
      ${[['move', 'navigation-arrow', 'Move and resize', 'V'], ['text', 'text-t', 'Edit text', 'T'], ['remove', 'eraser', 'Remove a block', 'R'], ['add', 'plus', 'Add a paragraph after', 'A'], ['note', 'chat-circle', 'Comment', 'C']].map(([k, ic, l, kb]) => `<span class="tip"><button type="button" data-tool="${k}" aria-pressed="false" aria-label="${l}">${icon(ic)}</button><span role="tooltip">${l}<span class="kbd">${kb}</span></span></span>`).join('')}
    </div>
    <span class="ed-sep" data-on></span>
    <span data-on>${tipBtn('data-act="review" aria-expanded="false"', 'list-checks', 'Review changes', '', '<span class="ed-n"></span>')}</span>
    <span data-on>${tipBtn('data-act="copy"', 'copy', 'Copy for agent')}</span>
    ${REPO ? `<span data-on>${tipBtn('data-act="pr" aria-expanded="false"', 'git-pull-request', 'Raise a pull request')}</span>` : ''}
    <span class="ed-sep" data-on></span>
    <span data-on data-keep>${tipBtn('data-act="close"', 'caret-down', 'Collapse', 'Esc')}</span>
  </div>`;
  const panel = W.querySelector('.ed-panel'), bar = W.querySelector('.ed-bar'), msg = W.querySelector('.ed-msg');
  /* ---------- the shared tip ---------- */
  const tipEl = doc.createElement('div'); tipEl.className = 'ed-tip'; tipEl.setAttribute('aria-hidden', 'true'); bar.append(tipEl);
  let tipFor = null, tipT = 0;
  // the tip's words, whole, in one span that blurs in each time they change
  function words(src) { const sp = doc.createElement('span'); sp.className = 'say'; src.childNodes.forEach(c => sp.append(c.cloneNode(true))); return sp; }
  function showTip(t) {
    clearTimeout(tipT);
    if (state === 'review' || state === 'pr') return hideTip();
    const src = t.querySelector('[role="tooltip"]'); if (!src) return;
    const was = tipEl.classList.contains('on'), prevW = tipEl.offsetWidth, prevH = tipEl.offsetHeight;
    tipEl.style.width = tipEl.style.height = 'auto'; tipEl.replaceChildren(words(src)); const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    const bt = t.getBoundingClientRect(), br = bar.getBoundingClientRect();
    const x = Math.min(Math.max(bt.left + bt.width / 2 - br.left - w / 2, 8 - br.left), innerWidth - 8 - br.left - w);
    if (!was || reduce()) { tipEl.classList.add('jump'); tipEl.style.width = w + 'px'; tipEl.style.height = h + 'px'; tipEl.style.translate = x + 'px 0'; void tipEl.offsetWidth; tipEl.classList.remove('jump'); }
    else { tipEl.style.width = prevW + 'px'; tipEl.style.height = prevH + 'px'; void tipEl.offsetWidth; tipEl.style.width = w + 'px'; tipEl.style.height = h + 'px'; tipEl.style.translate = x + 'px 0'; }
    tipFor = t; tipEl.classList.add('on');
  }
  function hideTip() { clearTimeout(tipT); tipFor = null; tipEl.classList.remove('on'); }
  const retip = t => { if (tipFor && tipFor === t) showTip(t); };
  bar.addEventListener('pointerover', e => { const t = e.target.closest('.tip'); if (!t || !bar.contains(t) || t === tipFor) return;
    clearTimeout(tipT); if (tipEl.classList.contains('on')) showTip(t); else tipT = setTimeout(() => showTip(t), 300); });
  bar.addEventListener('pointerleave', () => { clearTimeout(tipT); tipT = setTimeout(hideTip, 150); });
  bar.addEventListener('focusin', e => { const t = e.target.closest('.tip'); if (t && e.target.matches(':focus-visible')) showTip(t); });
  bar.addEventListener('focusout', () => { if (!bar.matches(':hover')) hideTip(); });

  /* a word from the editor, in the widget itself: it grows a line above the bar, then folds away */
  let msgFor = null, msgT = 0;
  function say(text, el) { msgFor = el || null; clearTimeout(msgT); morph(() => { msg.hidden = false; msg.querySelector('p').textContent = text; msg.querySelector('button').hidden = !el; }); msgT = setTimeout(hush, 9000); }
  function hush() { clearTimeout(msgT); if (!msg.hidden) morph(() => { msg.hidden = true; }); }
  // the widget changes size in place: measure, change, animate between the two
  function morph(change) {
    const a = W.getBoundingClientRect(); change(); const b = W.getBoundingClientRect();
    if (reduce() || !W.animate || (a.width === b.width && a.height === b.height)) return;
    const d = parseFloat(getComputedStyle(W).getPropertyValue('--d-modal')) || 320, e = getComputedStyle(W).getPropertyValue('--ease-out').trim() || 'ease-out';
    W.classList.add('ed-morph'); const an = W.animate([{ width: a.width + 'px', height: a.height + 'px' }, { width: b.width + 'px', height: b.height + 'px' }], { duration: d, easing: e });
    an.onfinish = an.oncancel = () => W.classList.remove('ed-morph');
  }
  function setState(s, data) {
    hideTip();
    morph(() => {
      state = s; panelData = data || {}; W.dataset.state = s;
      dodgeSoon();
      W.querySelectorAll('[data-on]').forEach(e => e.hidden = s === 'off'); W.querySelector('[data-off]').hidden = s !== 'off';
      html.classList.toggle('ed-on', s !== 'off'); ls.set('hr-edit-on', s === 'off' ? '0' : '1');
      W.querySelector('[data-act="review"]').setAttribute('aria-expanded', String(s === 'review'));
      const prB = W.querySelector('[data-act="pr"]'); if (prB) prB.setAttribute('aria-expanded', String(s === 'pr'));
      const P = { review: renderReview, pr: renderPR, signin: renderSignin, copy: renderCopy }[s];
      panel.hidden = !P; if (P) { panel.innerHTML = ''; P(panel); panel.scrollTop = 0; }
    });
    if (s === 'off') { finishEdit(); noteLayer(false); hush(); setPick(null, true); setSel(null); doc.querySelectorAll('.ed-can').forEach(e => e.classList.remove('ed-can')); doc.querySelectorAll('.ed-note,.ed-zone').forEach(e => e.remove()); noteHosts.clear(); placers.clear(); }
    else if (!html.classList.contains('ed-ready')) { html.classList.add('ed-ready'); getPristine().then(() => { mark(); restore(); }); window.clarity && window.clarity('stop'); }
    else if (!doc.querySelector('.ed-can')) { mark(); store.notes.filter(n => n.slug === SLUG && !doc.querySelector(`.ed-note[data-id="${n.id}"]`)).forEach(n => drawNote(n)); }
  }
  function setTool(t, heard) { finishEdit(); if (heard && t !== tool) snd('select'); tool = t; html.className = html.className.replace(/\bed-t-\w+/g, '').trim() + ' ed-t-' + t;
    W.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === t))); noteLayer(t === 'note'); if (t !== 'remove' && t !== 'add') setPick(null, true); else drawPick();
    if (t !== 'move') { hovEl = null; } drawSel(); }
  function counts() { const n = store.changes.length + store.notes.filter(live).length;
    W.querySelectorAll('.ed-n').forEach(e => e.textContent = n ? String(n) : '');
    // what is saved here is said by Review itself: its count, its tip and its name
    const nc = store.changes.length, nn = store.notes.filter(live).length, pl = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
    const said = n ? `${[nc ? pl(nc, 'change') : '', nn ? pl(nn, 'note') : ''].filter(Boolean).join(', ')} saved on this device` : 'Nothing changed yet';
    const rv = W.querySelector('[data-act="review"]'), rt = rv.parentElement.querySelector('[role="tooltip"]');
    rt.textContent = n ? `Review: ${said}` : 'Review changes'; rv.setAttribute('aria-label', n ? `Review changes, ${said}` : 'Review changes'); retip(rv.parentElement);
    const b = rv.querySelector('.ed-n'); b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump');
    if (state === 'review') { const t = panel.scrollTop; panel.innerHTML = ''; renderReview(panel); panel.scrollTop = t; } }
  function mark() {
    scopeAll(BLOCK + ',' + TEXT).forEach(e => { if (!inSkip(e) && !e.closest('.d-stage')) e.classList.add('ed-can'); });
    // and every other element that holds words of its own (labels, facts, captions in spans) - all text is editable
    scopeAll('*').forEach(e => { if (e.classList.contains('ed-can') || inSkip(e) || e.closest(TEXT) || e.closest('.d-stage') || e.closest('svg')) return;
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) e.classList.add('ed-can'); });
  }
  let restored = false;
  function restore() {
    if (!restored) { restored = true;
      for (const c of mine()) { const el = liveFor(c.tag, c.ord), p = c.tag === '@' ? el : list(pristine, c.tag)[c.ord];
        if (!el || !p || (c.tag !== '@' && (c.type === 'text' ? p.innerHTML : p.outerHTML) !== (c.type === 'style' ? c.outer : c.before))) { c.stale = true; continue; } delete c.stale;
        lay(el, c); } }
    store.notes.filter(n => n.slug === SLUG).forEach(n => drawNote(n)); save();
    clearTimeout(cT); lastSnap = JSON.stringify(store); // what was saved before is where undo starts, not a step
  }

  function lay(el, c) {
    if (c.type === 'text') { el.innerHTML = c.after; el.classList.add('ed-changed'); } else if (c.type === 'remove') el.classList.add('ed-gone');
    else if (c.type === 'style') applyStyle(el, c); else placeNew(el, c);
  }
  function applySnap(json) {
    clearTimeout(cT);
    if (editing) { editing.removeAttribute('contenteditable'); editing = null; }
    mine().slice().reverse().forEach(undoLive);          // this page back to as built
    store = JSON.parse(json);
    for (const c of mine()) {                              // then the snapshot laid on it
      const el = liveFor(c.tag, c.ord); if (!el || c.stale) continue;
      lay(el, c);
    }
    doc.querySelectorAll('.ed-note,.ed-zone').forEach(e => e.remove()); noteHosts.clear(); placers.clear();
    store.notes.filter(n => n.slug === SLUG).forEach(n => drawNote(n));
    ls.set(KEY, JSON.stringify(store)); lastSnap = json; counts(); paintUndo(); drawPick(); drawSel();
  }
  function undo() { commit(); if (!past.length) return say('Nothing to undo.'); future.push(lastSnap); applySnap(past.pop()); snd('undo'); }
  function redo() { commit(); if (!future.length) return say('Nothing to redo.'); past.push(lastSnap); applySnap(future.pop()); snd('expand'); }
  function paintUndo() {}

  /* ---------- panel states ---------- */
  const pageName = s => ANY ? location.host + s : s === 'index' ? 'Introduction' : s.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
  const TYPE_IC = { text: 'text-t', remove: 'eraser', add: 'plus', style: 'navigation-arrow' };
  const decl = c => Object.entries(c.style || {}).map(([k, v]) => `${k}: ${v}`).join('; ');
  // a move and a size in words: moved 12, -40 · 320 × 180
  const moved = c => { const st = c.style || {}, t = st.translate ? st.translate.split(' ').map(v => Math.round(parseFloat(v))) : null;
    return [t ? `moved ${t[0]}, ${t[1] || 0}` : '', st.width || st.height ? `sized ${st.width ? Math.round(parseFloat(st.width)) : 'auto'} × ${st.height ? Math.round(parseFloat(st.height)) : 'auto'}` : ''].filter(Boolean).join(' · ') || 'restyled'; };
  function renderReview(p) {
    const ch = store.changes, notes = store.notes.filter(live);
    p.innerHTML = `<div class="ed-head"><h2>Changes</h2><div class="ed-row">${ch.length || notes.length ? `<button type="button" class="btn btn-quiet btn-sm" data-x="clear">Clear all</button>` : ''}</div></div>` +
      (ch.length || notes.length ? '' : '<p>Nothing yet. Pick a tool below and click something on the page.</p>') +
      (ch.length ? `<ul class="ed-list">${ch.map(c => `<li data-id="${c.id}">${icon(TYPE_IC[c.type])}<div><b>${esc(pageName(c.slug))}</b>${
        c.type === 'text' ? `<small><span class="was">${esc(c.was.slice(0, 140))}</span></small><small class="now">${esc(strip(c.after).slice(0, 200))}</small>` :
        c.type === 'remove' ? `<small class="was">${esc(c.was.slice(0, 160))}</small>` :
        c.type === 'style' ? `<small class="now">${esc(moved(c))}</small><small>${esc(c.was.slice(0, 120))}</small>` : `<small class="now">${esc(strip(c.after).slice(0, 200))}</small><small>after "${esc(c.was.slice(0, 60))}"</small>`}${c.stale ? '<small class="ed-err">The page changed since. The agent will place this one by hand.</small>' : ''}</div>
        <div class="acts">${c.slug !== SLUG ? `<a class="btn btn-quiet btn-icon btn-sm" href="${c.url || root + (c.slug === 'index' ? '' : c.slug + '/')}" aria-label="Open ${esc(pageName(c.slug))}">${icon('arrow-up-right')}</a>` : ''}<button type="button" class="btn btn-quiet btn-icon btn-sm" data-undo="${c.id}" aria-label="Undo">${icon('arrow-counter-clockwise')}</button></div></li>`).join('')}</ul>` : '') +
      (notes.length ? `<ul class="ed-list">${notes.map(n => `<li>${icon('chat-circle')}<div><b>${esc(pageName(n.slug))} · under "${esc(n.near)}"${n.on ? `, on "${esc(n.on)}"` : ''}</b><small class="now thread">${esc(n.text)}</small></div><div class="acts"></div></li>`).join('')}</ul>` : '');
  }
  function renderCopy(p) { p.innerHTML = `<div class="ed-head"><h2>Copy this</h2></div><p>The browser did not allow copying. Select the text and copy it.</p><textarea readonly>${esc(panelData.text || '')}</textarea>`; }
  function tokenForm(p, title, lead, go) {
    p.innerHTML = `<div class="ed-head"><h2>${title}</h2></div><p>${lead}</p>
      <p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Make a fine-grained token</a> with repository access to <b>${REPO}</b> only, and set <b>Contents</b> and <b>Pull requests</b> to <b>Read and write</b>. It is checked with GitHub once and then remembered in this browser, so you will not be asked again until it expires or you choose Forget token.</p>
      <div class="ed-field"><label for="ed-tok">GitHub token</label><input id="ed-tok" type="password" autocomplete="off" spellcheck="false"></div>
      <p class="ed-err" hidden></p><div class="ed-row"><button type="button" class="btn btn-primary btn-sm" data-x="tok">Continue ${icon('arrow-right')}</button></div>`;
    const inp = p.querySelector('input'), err = p.querySelector('.ed-err'), ok = p.querySelector('[data-x="tok"]');
    const run = () => { const t = inp.value.trim(); if (!t) return; token = t; ok.disabled = true;
      Promise.all([gh('/user'), gh(`/repos/${OWNER}/${REPO}`)]).then(([u, r]) => { if (!r.permissions || !r.permissions.push) throw new Error(`This token's account cannot change ${REPO}.`); ls.set(UNLOCK, u.login); ls.set('hr-edit-token', t); snd('success'); go(); })
        .catch(e => { snd('error'); token = null; err.hidden = false; err.textContent = e.message; ok.disabled = false; }); };
    ok.onclick = run; inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); }); setTimeout(() => inp.focus({ preventScroll: true }), 50);
  }
  function renderSignin(p) { tokenForm(p, 'Edit this site', 'Only the owner can edit. Sign in with a GitHub token that can change the repository.', () => { setState('bar'); setTool('text'); }); }
  function renderPR(p) {
    renderPR0(p);
    const h = p.querySelector('.ed-head');
    if (token && h && !h.querySelector('[data-x="forget"]')) h.insertAdjacentHTML('beforeend', '<div class="ed-row"><button type="button" class="btn btn-quiet btn-sm" data-x="forget">Forget token</button></div>');
  }
  function renderPR0(p) {
    const b = bundle();
    if (!b.changes.length && !b.notes.length) { p.innerHTML = '<div class="ed-head"><h2>Nothing to send yet</h2></div><p>Edit some text, remove or add something, or leave a note first.</p>'; return; }
    if (panelData.result) { const r = panelData.result;
      p.innerHTML = `<div class="ed-head"><h2>Pull request opened</h2></div><p><a href="${r.url}" target="_blank" rel="noopener">#${r.number} · ${esc(r.title)} ${icon('arrow-up-right')}</a></p><p>${r.done} applied to the pages${r.missed ? `, ${r.missed} for Claude to place by hand` : ''}${r.notes ? `, ${r.notes} notes` : ''}. Tell Claude about it to finish, check and merge.</p><div class="ed-row"><button type="button" class="btn btn-quiet btn-sm" data-x="keep">Keep edits here</button><button type="button" class="btn btn-primary btn-sm" data-x="wipe">Clear them from this device</button></div>`; return; }
    if (panelData.error) { p.innerHTML = `<div class="ed-head"><h2>That did not go through</h2></div><p class="ed-err">${esc(panelData.error.title)}</p><p>${panelData.error.help}</p><p>Your edits are still saved here.</p><div class="ed-row"><button type="button" class="btn btn-primary btn-sm" data-x="retry">Try again</button></div>`; return; }
    if (!token) return tokenForm(p, 'Raise a pull request', `${[b.changes.length ? `${b.changes.length} change${b.changes.length === 1 ? '' : 's'}` : '', b.notes.length ? `${b.notes.length} note${b.notes.length === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ')} go into one pull request on a new branch. Sign in to send ${b.changes.length + b.notes.length === 1 ? 'it' : 'them'}.`, () => setState('pr', { run: true }));
    const steps = ['Make a branch', 'Write the changes into the pages', 'Save the full list for Claude', 'Open the pull request'];
    p.innerHTML = `<div class="ed-head"><h2>Raising a pull request</h2></div><ul class="ed-steps">${steps.map((s, i) => `<li data-step="${i}">${icon('cloud-check')}<span>${s}</span></li>`).join('')}</ul>`;
    if (panelData.run !== false) { panelData.run = false; runPR(b); }
  }
  const step = i => panel.querySelectorAll('.ed-steps li').forEach((li, j) => { li.className = j < i ? 'done' : j === i ? 'now' : ''; li.querySelector('svg').innerHTML = IC[j < i ? 'check' : 'cloud-check'] || ''; });

  /* ---------- actions ---------- */
  const plural = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  function bundle() { return { site: CFG.site, url: ANY ? location.origin : undefined, repo: REPO ? OWNER + '/' + REPO : '', made: new Date().toISOString(), changes: store.changes, notes: store.notes.filter(live).map(n => Object.assign(n, { text: wordsOf(n) })) }; }
  const line = c => `${c.slug}${c.tag === '@' ? ` (${cssPath(c.ord)})` : ''}: ${c.type === 'text' ? `"${c.was}" -> "${strip(c.after)}"` : c.type === 'remove' ? `remove "${c.was}"` : c.type === 'style' ? `${moved(c)} "${c.was}" - ${decl(c)}` : `add after "${c.was}": "${strip(c.after)}"`}`;
  function copyForClaude(btn) {
    finishEdit(); const b = bundle();
    const styled = b.changes.filter(c => c.type === 'style' && c.tag === '@');
    const txt = (ANY ? `Edits made on ${location.origin} in the page editor (${plural(b.changes.length, 'change')}, ${plural(b.notes.length, 'note')}). There is no page file here: make them in the site's own source. Each change names its element with a CSS selector.\n\n`
      : `Copy edits for ${CFG.site} (${plural(b.changes.length, 'change')}, ${plural(b.notes.length, 'note')}). Apply them to the page files with scripts/apply-edits.mjs, do the notes by hand, build, check and open a PR.\n\n`) +
      b.changes.map((c, i) => `${i + 1}. ${line(c)}`).join('\n') +
      (styled.length ? '\n\nThe moves and sizes as CSS:\n```css\n' + styled.map(c => `${cssPath(c.ord)} { ${decl(c)}; }`).join('\n') + '\n```' : '') + (b.notes.length ? '\n\nNotes:\n' + b.notes.map(n => `- ${n.slug}, under "${n.near}"${n.on ? `, on "${n.on}"` : ''}: ${n.text.replace(/\n/g, '\n  ')}`).join('\n') : '') + '\n\n```json\n' + JSON.stringify(b) + '\n```\n';
    const tip = btn.parentElement.querySelector('[role="tooltip"]');
    const ok = () => { snd('copy'); btn.innerHTML = icon('check'); tip.textContent = 'Copied for agent'; retip(tip.parentElement); setTimeout(() => { btn.innerHTML = icon('copy'); tip.textContent = 'Copy for agent'; retip(tip.parentElement); }, 1800); };
    navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(txt).then(ok, () => setState('copy', { text: txt })) : setState('copy', { text: txt });
  }
  let lastHeaders = null;
  const gh = (path, opt = {}) => fetch('https://api.github.com' + path, { ...opt, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } })
    .then(r => { lastHeaders = r.headers; return r.status === 204 ? null : r.json().then(j => { if (!r.ok) { const e = new Error((j && j.message) || ('GitHub said ' + r.status)); e.status = r.status; e.need = r.headers.get('x-accepted-github-permissions'); throw e; } return j; }); });
  function explain(e) {
    if (/not accessible by personal access token/i.test(e.message)) return { title: 'This token can read the repository but not change it.', help: `On GitHub, open the token, and under Repository permissions set <b>Contents</b> and <b>Pull requests</b> to <b>Read and write</b>${e.need ? ` (GitHub asked for: ${esc(e.need)})` : ''}. Save it, then try again here with the same token.` };
    if (e.status === 401) return { title: 'GitHub did not accept this token.', help: 'It may have expired. On GitHub, open the token and choose Regenerate, then paste the new one here; it is remembered again.' };
    return { title: e.message, help: 'Try again in a moment. If it keeps failing, use Copy for agent instead.' };
  }
  const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
  const b64enc = s => { const b = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < b.length; i += 0x8000) o += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(o); };
  const ORDER = { add: 0, style: 1, text: 2, remove: 3 };
  async function runPR(b) {
    finishEdit(); const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, ''), branch = 'copy-edits/' + stamp; let done = [], missed = [];
    snd('send');
    try {
      step(0); const ref = await gh(`/repos/${OWNER}/${REPO}/git/ref/heads/${BASE}`);
      await gh(`/repos/${OWNER}/${REPO}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: 'refs/heads/' + branch, sha: ref.object.sha }) });
      step(1);
      for (const f of [...new Set(b.changes.map(c => c.src).filter(Boolean))]) {
        const cur = await gh(`/repos/${OWNER}/${REPO}/contents/${f}?ref=${encodeURIComponent(branch)}`), r = EditCore.apply(b64dec(cur.content), b.changes.filter(c => c.src === f).sort((x, y) => ORDER[x.type] - ORDER[y.type]));
        done = done.concat(r.done); missed = missed.concat(r.missed);
        if (r.done.length) await gh(`/repos/${OWNER}/${REPO}/contents/${f}`, { method: 'PUT', body: JSON.stringify({ message: `Copy edits: ${f}`, content: b64enc(r.text), sha: cur.sha, branch }) });
      }
      missed = missed.concat(b.changes.filter(c => !c.src));
      step(2); await gh(`/repos/${OWNER}/${REPO}/contents/edits/${stamp}.json`, { method: 'PUT', body: JSON.stringify({ message: 'Copy edits: the full list', content: b64enc(JSON.stringify(b, null, 1) + '\n'), branch }) });
      step(3);
      const md = c => '- **' + line(c).replace(/^([^:]+):/, '$1**:');
      const body = `Copy edits made on the live site in edit mode.\n\n**Applied to the pages (${done.length})**\n${done.map(md).join('\n') || '- none'}\n\n**For Claude to place by hand (${missed.length})**\n${missed.map(md).join('\n') || '- none'}\n\n**Notes (${b.notes.length})**\n${b.notes.map(n => `- **${n.slug}**, under "${n.near}"${n.on ? `, on "${n.on}"` : ''}: ${n.text.replace(/\n/g, '\n  ')}`).join('\n') || '- none'}\n\nThe full list is in \`edits/${stamp}.json\`. Before merging: place anything above by hand, run \`node build.mjs\`, check the pages, and delete \`edits/\`.`;
      const pr = await gh(`/repos/${OWNER}/${REPO}/pulls`, { method: 'POST', body: JSON.stringify({ title: `Copy edits (${plural(b.changes.length, 'change')}, ${plural(b.notes.length, 'note')})`, head: branch, base: BASE, body }) });
      step(4); snd('success'); setState('pr', { result: { url: pr.html_url, number: pr.number, title: pr.title, done: done.length, missed: missed.length, notes: b.notes.length } });
    } catch (e) { if (e.status === 401) forget(); snd('error'); setState('pr', { error: explain(e) }); }
  }

  /* ---------- wiring ---------- */
  W.addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return;
    if (b.dataset.tool) { setTool(b.dataset.tool, true); if (state !== 'bar') setState('bar'); return; }
    const act = b.dataset.act, x = b.dataset.x;
    if (act === 'open') { snd('open'); setState(ANY || ls.get(UNLOCK) ? 'bar' : 'signin'); setTool(tool); }
    if (act === 'close') snd(state === 'bar' ? 'close' : 'collapse'), state === 'bar' ? setState('off') : setState('bar');
    if (act === 'review') snd(state === 'review' ? 'collapse' : 'expand'), setState(state === 'review' ? 'bar' : 'review');
    if (act === 'pr') snd(state === 'pr' ? 'collapse' : 'expand'), setState(state === 'pr' ? 'bar' : 'pr', { run: true });
    if (act === 'copy') copyForClaude(b);
    if (b.dataset.undo) { const c = store.changes.find(q => q.id === b.dataset.undo); if (c) { store.changes.splice(store.changes.indexOf(c), 1); undoLive(c); save(); commit(); snd('undo'); } }
    if (x === 'clear') { if (armed(b, 'Clear all? Click again')) { snd('delete'); store.changes.slice().forEach(undoLive); store = { v: 1, changes: [], notes: [] }; doc.querySelectorAll('.ed-note,.ed-zone').forEach(n => n.remove()); noteHosts.clear(); save(); commit(); } }
    if (x === 'forget') { if (armed(b, 'Forget token? Click again')) { forget(); snd('delete'); setState('pr', { run: false }); } }
    if (x === 'keep') { snd('collapse'); setState('bar'); }
    if (x === 'wipe') { snd('delete'); store.changes.slice().forEach(undoLive); store = { v: 1, changes: [], notes: [] }; doc.querySelectorAll('.ed-note,.ed-zone').forEach(n => n.remove()); noteHosts.clear(); save(); setState('bar'); }
    if (x === 'retry') setState('pr', { run: true });
    if (x === 'msgnote' && msgFor) { const r = msgFor.getBoundingClientRect(), q = norm(msgFor.textContent); hush(); newNote(r.left + scrollX, r.top + scrollY, r.width, r.height, q ? `On “${q.length > 90 ? q.slice(0, 88).trim() + '…' : q}”: ` : ''); }
  });
  // the first click arms the button and asks again; leaving it, or four seconds, puts it back as it was
  function armed(b, ask) {
    if (b.dataset.sure) return true;
    const was = b.textContent; b.dataset.sure = '1'; b.textContent = ask; b.classList.replace('btn-quiet', 'btn-danger'); snd('select');
    const calm = () => { if (!b.isConnected || !b.dataset.sure) return; delete b.dataset.sure; b.textContent = was; b.classList.replace('btn-danger', 'btn-quiet'); };
    setTimeout(calm, 4000); b.addEventListener('blur', calm, { once: true });
    return false;
  }
  function forget() { token = null; ls.del('hr-edit-token'); }
  function undoLive(c) { if (c.slug !== SLUG || !pristine) return;
    if (c.type === 'add') { const n = doc.querySelector(`.ed-new[data-ed-id="${c.id}"]`); n && n.remove(); return; }
    const el = liveFor(c.tag, c.ord); if (!el) return;
    if (c.type === 'text') { el.innerHTML = c.before; el.classList.remove('ed-changed'); }
    else if (c.type === 'style') { c.live == null ? el.removeAttribute('style') : el.setAttribute('style', c.live); drawSel(); }
    else el.classList.remove('ed-gone'); }

  doc.addEventListener('click', e => {
    if (state === 'off' || state === 'signin') return; if (e.target.closest && e.target.closest('.ed-note,.ed-draw,.ed-notes,.ed-host')) return;
    const t = visibleAt(e.target, e.clientX, e.clientY), a = t && rootOf(t); if (!a) return;
    if (t.closest('[contenteditable="true"]')) return;
    if (e.target.closest('a,button,summary,label,input,select,textarea,[role="tab"],[role="switch"]') || t.closest('a,button,summary,label')) e.preventDefault();
    // a drag ends its click on the box that holds both ends: the block is the one the press began in
    const from = e.detail && downAt && e.timeStamp - downAt.t < 5000 && Math.hypot(downAt.x - e.clientX, downAt.y - e.clientY) > 4 ? downAt : null; // only a fresh press: a click from the keyboard has none
    const t0 = from ? visibleAt(doc.elementFromPoint(from.x, from.y), from.x, from.y) : t;
    if (tool === 'text') { const el = t0 && rootOf(t0) && textTarget(t0); if (el) { e.preventDefault(); e.stopPropagation(); startEdit(el, e, from); } else finishEdit(); }
    else if (tool === 'remove' || tool === 'add') { const el = pickEl && pickEl.contains(t) ? pickEl : blockAt(t); if (el) { e.preventDefault(); e.stopPropagation(); if (el !== pickEl) setPick(el, true); applyPick(); } }
  }, true);
  let hov = null;
  doc.addEventListener('pointerover', e => { if (state === 'off' || tool !== 'text') return; const el = textTarget(visibleAt(e.target, e.clientX, e.clientY)); const t = el && el.closest('.d-stage') ? el : null;
    if (hov && hov !== t) hov.classList.remove('ed-hov'); hov = t; t && t.classList.add('ed-hov'); });
  let downAt = null;
  doc.addEventListener('pointerdown', e => {
    if (state === 'off' || e.button || e.composedPath().includes(host)) return;
    W.classList.add('thru'); const end = () => { W.classList.remove('thru'); removeEventListener('pointerup', end, true); removeEventListener('pointercancel', end, true); };
    addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  }, true);
  var dodgeRaf = 0; // var: finishEdit can ask for a dodge before this line has run
  /* the bar moves to the top of the screen while it would hide words that cannot be scrolled out
     from under it: the caret, or text in a pinned stage (a scroll-driven walk-through on a phone) */
  function dodge() {
    dodgeRaf = 0; if (state !== 'bar') return W.classList.remove('up');
    const h = W.offsetHeight, w = W.offsetWidth, top = innerHeight - h - 16, was = W.classList.contains('up'); let caret = false;
    const s = getSelection();
    if (editing && s.rangeCount && editing.contains(s.anchorNode)) { const c = caretBox(s.getRangeAt(0)); if (c) caret = c.top > h + 32 && (c.bottom > top - 16 || (was && c.bottom > top - 24)); }
    W.classList.toggle('up', caret || covered(top, h, w));
  }
  function covered(top, h, w) {
    const x0 = (innerWidth - w) / 2;
    for (const fy of [.25, .75]) for (const fx of [.08, .3, .5, .7, .92]) {
      const x = x0 + w * fx, y = top + h * fy;
      const t = doc.elementsFromPoint(x, y).find(e => !e.closest('.ed-host,.ed-note,.ed-notes,.ed-draw'));
      const v = t && visibleAt(t, x, y), el = v && rootOf(v) && textTarget(v);
      if (el && pinnedIn(el)) return true;
    }
    return false;
  }
  // where the caret is drawn: a collapsed range often has no box of its own, so measure the letter beside it
  function caretBox(r) {
    const last = q => { const l = q.getClientRects(); return l.length ? l[l.length - 1] : null; };
    let b = last(r); if (b && b.height) return b;
    let n = r.startContainer, o = r.startOffset;
    if (n.nodeType === 1) { const k = n.childNodes[o - 1], j = n.childNodes[o]; if (k) { n = k; o = k.nodeType === 3 ? k.length : 0; } else if (j) { n = j; o = 0; } }
    const q = doc.createRange();
    if (n.nodeType === 3 && o > 0) { q.setStart(n, o - 1); q.setEnd(n, o); b = last(q); }
    else if (n.nodeType === 3 && o < n.length) { q.setStart(n, o); q.setEnd(n, o + 1); b = last(q); }
    else if (n.getBoundingClientRect) b = n.getBoundingClientRect();
    return b && b.height ? b : null;
  }
  function dodgeSoon() { if (!dodgeRaf) dodgeRaf = requestAnimationFrame(dodge); }
  doc.addEventListener('selectionchange', dodgeSoon); addEventListener('scroll', dodgeSoon, { passive: true }); addEventListener('resize', dodgeSoon);
  doc.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY, t: e.timeStamp }; if (editing && !editing.contains(visibleAt(e.target, e.clientX, e.clientY))) finishEdit(); }, true);
  /* a click in the block being edited can land on something stacked over it that cannot be seen
     (cross-fading notes in a walk-through): the browser would put the caret in that one. So the
     editor places the caret itself - and a drag selects, a double click takes the word, a triple the block. */
  doc.addEventListener('mousedown', e => {
    if (!editing || e.button || editing.contains(e.target) || !editing.contains(visibleAt(e.target, e.clientX, e.clientY))) return;
    e.preventDefault(); e.stopPropagation(); editing.focus({ preventScroll: true });
    const s = getSelection();
    if (e.detail >= 3) return s.selectAllChildren(editing);
    caretAt(editing, e.clientX, e.clientY);
    if (e.detail === 2 && s.modify) { s.modify('move', 'backward', 'word'); s.modify('extend', 'forward', 'word'); return; }
    if (e.shiftKey) return;
    const a = [s.anchorNode, s.anchorOffset];
    const mv = m => { const r = caretIn(editing, m.clientX, m.clientY); if (r) s.setBaseAndExtent(a[0], a[1], r.startContainer, r.startOffset); };
    const up = () => { removeEventListener('mousemove', mv, true); removeEventListener('mouseup', up, true); };
    addEventListener('mousemove', mv, true); addEventListener('mouseup', up, true);
  }, true);
  let pickRaf = 0, lastPt = null;
  doc.addEventListener('pointermove', e => {
    if (state === 'off' || state === 'signin' || (tool !== 'remove' && tool !== 'add')) return; lastPt = e; if (pickRaf) return;
    pickRaf = requestAnimationFrame(() => { pickRaf = 0; const ev = lastPt;
      if (ev.target.closest && ev.target.closest('.ed-host,.ed-notes,.ed-note')) return setPick(null, true);
      const b = blockAt(visibleAt(ev.target, ev.clientX, ev.clientY)); if (b !== pickStack[0]) setPick(b, true); });
  }, { passive: true });
  doc.addEventListener('focusin', e => { if (state !== 'bar' || (tool !== 'remove' && tool !== 'add') || (e.target.closest && e.target.closest('.ed-host,.ed-note'))) return; const b = blockAt(e.target); if (b) setPick(b, true); });
  addEventListener('scroll', drawPick, { passive: true }); addEventListener('resize', drawPick);
  doc.addEventListener('keydown', e0 => { const e = { key: e0.key, metaKey: e0.metaKey, ctrlKey: e0.ctrlKey, altKey: e0.altKey, shiftKey: e0.shiftKey, target: (e0.composedPath && e0.composedPath()[0]) || e0.target, preventDefault: () => e0.preventDefault() };
    if (editing) {
      // Cmd/Ctrl+B bold, Cmd/Ctrl+I italic: on the selection, or on what is typed next
      const fmt = (e.metaKey || e.ctrlKey) && !e.altKey && { b: 'bold', i: 'italic' }[e.key.toLowerCase()];
      if (fmt) { e.preventDefault(); e0.stopPropagation(); try { doc.execCommand('styleWithCSS', false, false); } catch {} doc.execCommand(fmt); return; }
      if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); const el = editing; finishEdit(); el.blur(); } return; }
    // undo / redo, unless a field has the focus: then the field's own undo answers
    if (state !== 'off' && state !== 'signin' && (e.metaKey || e.ctrlKey) && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '') && !e.target.isContentEditable) {
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); return; }
    }
    if (state === 'off' || state === 'signin' || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || '')) || e.target.isContentEditable) return;
    if (e.key === 'Escape' && !msg.hidden) { e.preventDefault(); hush(); return; }
    if ((tool === 'remove' || tool === 'add') && state === 'bar' && pickEl && !(e.target.closest && e.target.closest('.ed-host,.ed-note'))) {
      if (e.key === 'ArrowUp') { e.preventDefault(); const u = upOf(pickEl); if (u) { pickStack.push(u); setPick(u); } return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); if (pickStack.length > 1) { pickStack.pop(); setPick(pickStack[pickStack.length - 1]); } return; }
      if (e.key === 'Enter') { e.preventDefault(); applyPick(); return; }
      if (e.key === 'Escape') { e.preventDefault(); setPick(null, true); return; }
    }
    if (tool === 'move' && state === 'bar' && selEl) {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (d) { e.preventDefault(); const n = e.shiftKey ? 10 : 1; nudge(selEl, d[0] * n, d[1] * n); return; }
      if (e.key === 'Enter') { e.preventDefault(); selectBy(e.shiftKey ? parentOf(selEl) : childOf(selEl)); return; }
      if (e.key === 'Tab') { e.preventDefault(); selectBy(siblingOf(selEl, e.shiftKey ? -1 : 1)); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); toggleRemove(selEl); drawSel(); return; }
      if (e.key === 'Escape') { e.preventDefault(); setSel(null); snd('collapse'); return; }
    }
    const k = { v: 'move', t: 'text', r: 'remove', a: 'add', c: 'note' }[e.key.toLowerCase()]; if (k) { e.preventDefault(); setTool(k, true); }
    if (e.key === 'Enter' && tool === 'note' && state === 'bar') { e.preventDefault(); newNote(scrollX + innerWidth * .2, scrollY + innerHeight * .3, innerWidth * .3, 96); return; }
    if (e.key === 'Escape') { e.preventDefault(); snd(state === 'bar' ? 'close' : 'collapse'); state === 'bar' ? setState('off') : setState('bar'); }
  });
  doc.addEventListener('focusout', e => { if (editing && e.target === editing) setTimeout(() => { if (editing && doc.activeElement !== editing) finishEdit(); }, 0); });
  doc.addEventListener('paste', e => { if (!editing || !editing.contains(e.target)) return; e.preventDefault(); doc.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });

  /* ---------- start ---------- */
  function boot() {
    if (!roots().length) return; SR.append(W); doc.body.append(host, pickBox, hbox, sbox, gx, gy); counts(); setTool('text');
    window.__hrEditOpen = () => { setState(state === 'off' ? 'bar' : 'off'); };
    const wants = /(^|[#&?])edit($|[&=])/.test(location.hash + location.search);
    if (wants && location.hash === '#edit') history.replaceState(null, '', location.pathname + location.search);
    if (ANY) setState('bar');
    else if (!ls.get(UNLOCK)) setState(wants ? 'signin' : 'off');
    else setState(wants || ls.get('hr-edit-on') === '1' ? 'bar' : 'off');
  }
  doc.readyState === 'loading' ? doc.addEventListener('DOMContentLoaded', boot) : boot();
})();
