/* Pixel missions - a title scene that is also a small game, and the game is the story.
   Each mission is the case's own problem acted out, with three steps and a line at the end
   that says what was just played:
     lighthouse  boats pass in the dark; light the lamp and turn its beam on them, and they come
                 in to the jetty (same sea, same boats: only the light, the design, changed);
     clinic      patients drift away after a visit; open the register to see who is due, then
                 send each a reminder before they walk off (records, then reminders);
     campus      a club needs a room; pick one that is free, a slot that is open, and send it
                 with its purpose so it can be approved at once (three steps, no petition).
   The scene fills its host's box, with the land along the foot; the host's own words stay on
   the sky above. A card in the host says the mission, its steps and what is happening; every
   step is also a button in the card, so the whole mission plays from the keyboard. An arrow
   over the scene always points at the next thing to press.
   PixelMissions.mount(ctx, host, name, { card, coinAt }). */
(function (G) {
  'use strict';
  const SP = () => G.PixelSprites, sz = (n, f = 0) => SP().size(n, f);
  const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  const STAGE = 72;

  /* sky, sun or moon, clouds and far hills; dark when the page is */
  function backdrop(k, g, W, H, t, dark, gy) {
    const B = dark ? ['#0b0f2a', '#0f1434', '#141a40', '#1b2253', '#222a60'] : ['#8fcff9', '#9ad5fb', '#a3daff', '#b2e1ff', '#c4e9ff'];
    for (let y = 0; y < H; y++) { const q = y / H * (B.length - 1), i = Math.floor(q), f = q - i; g.fillStyle = B[i]; g.fillRect(0, y, W, 1); if (f > .7 && i < B.length - 1) { g.fillStyle = B[i + 1]; for (let x = y % 2; x < W; x += 2) g.fillRect(x, y, 1, 1); } }
    if (dark) {
      for (let i = 0; i < 70; i++) { const x = (i * 97) % W, y = (i * 53) % Math.max(1, gy - 40); g.fillStyle = (i + Math.floor(t / 6)) % 9 ? '#a6addf' : '#ffffff'; g.fillRect(x, y, 1, 1); }
      g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(W * .72, Math.min(26, H * .1), 5, 0, Math.PI * 2); g.fill(); g.fillStyle = B[1]; g.beginPath(); g.arc(W * .72 + 3, Math.min(26, H * .1) - 2, 4, 0, Math.PI * 2); g.fill();
    } else {
      k.sun(W * .72, Math.min(26, H * .1));
      k.clouds(t, [['cloud', W * .1, H * .12, .06], ['cloudSmall', W * .55, H * .3, .1], ['cloud', W * .8, H * .5, .05], ['cloudSmall', W * .3, H * .62, .08]]);
    }
    k.ridge(gy - 12, 26, .03, .09, 1.7, dark ? '#2a3466' : '#c3e0f7', dark ? '#a6addf' : '#ffffff', u => .5 + Math.abs(u - .5));
    k.ridge(gy - 6, 14, .05, .13, 2.6, dark ? '#323d82' : '#9fcbee', null, u => .5 + Math.abs(u - .5));
  }
  const nightLand = (g, W, H, top, dark) => { if (dark) { g.fillStyle = 'rgba(11,15,42,.32)'; g.fillRect(0, top, W, H - top); } };
  const box = (x, y, n, f = 0) => { const z = sz(n, f); return { x, y, w: z.w, h: z.h }; };

  const M = {
    /* ---------------------------------------------------------------- the light on the cliff */
    lighthouse: {
      stage: 100,
      kicker: 'ViewRyt',
      title: 'Bring three boats home',
      goal: 'Boats sail past the cliff in the dark and never see the jetty. Light the lamp, then turn its beam on a boat: a boat caught in the light turns in.',
      steps: ['Light the lamp: press the lighthouse.', 'Turn the beam on a boat: point at it on the water.', 'Bring three boats to the jetty.'],
      act: ['Light the lamp', 'Aim at the nearest boat', 'Aim at the next boat'],
      end: () => 'Same sea, same boats, same jetty. Only the light changed, and they came in. That is this case: the same copy and the same product, laid out so the way to the order is plain to see.',
      geo(W, H) { const sea = H - 22, cw = Math.max(44, Math.round(W * .16)), cliff = sea - 16, lx = Math.round(cw * .28), ly = cliff - sz('lighthouse').h + 3; return { sea, cw, cliff, lx, ly, ox: lx + 9, oy: ly + 7, j0: cw - 6, j1: cw + 62, jy: sea + 1 }; },
      init: () => ({ on: false, aim: null, boats: [], slots: [0, 0, 0], home: 0, caught: 0, next: 6 }),
      lane: (o, b) => o.jy - 11 + b.lane * 4,
      lit(S, o, b, y) { if (!S.on || !S.aim) return false; const [ax, ay] = S.aim, r = b.x + 7 - o.ox; if (r <= 4 || ax <= o.ox + 4) return false; const by = o.oy + (ay - o.oy) / (ax - o.ox) * r; return Math.abs(y + 6 - by) < 3 + r * .03; },
      steps_done: S => [S.on, S.caught > 0, S.home >= 3],
      count: S => `${Math.min(3, S.home)}/3`,
      tick(S, t, W, H, api) {
        const o = this.geo(W, H);
        if (t >= S.next && S.boats.filter(b => b.st === 'sail').length < 3) { S.boats.push({ x: W + 4, lane: (S.boats.length + t) % 3, st: 'sail', lit: 0 }); S.next = t + 26 + (t * 7) % 22; }
        for (const b of S.boats) {
          if (b.st === 'sail') {
            b.x -= .8; const y = this.lane(o, b);
            if (S.follow === b) S.aim = [b.x + 7, y + 6];
            b.lit = this.lit(S, o, b, y) ? b.lit + 1 : Math.max(0, b.lit - 1);
            if (b.lit >= 4) { const s = S.slots.indexOf(0); if (s >= 0) { S.slots[s] = 1; b.st = 'in'; b.slot = s; b.yo = y - o.jy; S.caught++; if (S.follow === b) S.follow = null; api.say(S.caught === 1 ? 'Caught in the light: it turns for the jetty.' : 'Another one turns in.'); } }
            if (b.x < o.cw - 4) { b.st = 'gone'; if (!S.missed) { S.missed = 1; api.say(S.on ? 'That one sailed past in the dark. Keep the beam on the next.' : 'That one sailed past in the dark. Light the lamp.'); } }
          } else if (b.st === 'in') {
            const tx = o.j0 + 10 + b.slot * 17, ty = o.jy - 11;
            b.x = b.x - tx > 3.5 ? b.x - 3.5 : tx; b.yo = lerp(b.yo, -11, .25);
            if (b.x === tx) { b.st = 'tied'; b.pop = t; S.home++; api.coin(tx + 7, ty, 1); api.say(S.home < 3 ? `${S.home} of 3 tied up at the jetty.` : 'All three in.'); if (S.home >= 3) api.complete(); }
          }
        }
        S.boats = S.boats.filter(b => b.st !== 'gone');
      },
      press(S, id, api, x, y) {
        if (id === 'lighthouse') { if (S.on) { api.say('Already lit. Now point the beam at a boat.'); return; } S.on = true; api.say('The lamp is lit. Point at a boat on the water to turn the beam on it.'); return true; }
        if (id === 'sea') { if (!S.on) { api.say('It is dark out there. Light the lamp first: press the lighthouse.'); return; } S.aim = [x, y]; S.follow = null; }
      },
      point(S, x, y) { if (S.on) { S.aim = [x, y]; S.follow = null; } },
      step(S, i, api, W, H) {
        if (i === 0) return this.press(S, 'lighthouse', api);
        if (!S.on) return this.press(S, 'sea', api);
        const o = this.geo(W, H), b = S.boats.filter(q => q.st === 'sail').sort((p, q) => p.x - q.x)[0];
        if (!b) { api.say('No boat out right now; one is coming.'); return; }
        S.follow = b; S.aim = [b.x + 7, this.lane(o, b) + 6]; api.say('The beam swings onto the nearest boat and holds it.');
      },
      draw(k, g, W, H, t, S, dark) {
        const o = this.geo(W, H), P = k.P;
        backdrop(k, g, W, H, t, dark, o.sea);
        k.water(0, o.sea, W, H, t);
        for (let x = 0; x < o.cw + 14; x++) {
          const y = o.cliff + Math.max(0, x - o.cw) * 2 + (x % 7 === 3 ? 1 : 0);
          for (let yy = y; yy < H; yy++) { const n = (x * 13 + yy * 7 + (yy >> 2) * 5) % 17; k.rect(x, yy, 1, 1, n < 2 ? 'X' : n < 4 ? 'j' : 'x'); }
          k.rect(x, y, 1, 3, 'G'); k.rect(x, y, 1, 1, 'g');
        }
        /* the jetty, crates of bottles waiting */
        k.rect(o.j0, o.jy, o.j1 - o.j0, 3, 'n'); k.rect(o.j0, o.jy + 2, o.j1 - o.j0, 1, 'N'); for (let x = o.j0 + 3; x < o.j1; x += 8) k.rect(x, o.jy + 3, 2, H - o.jy, 'N');
        k.d('crate', 0, o.j1 - 12, o.jy - 8); k.d('bottle', 0, o.j1 - 22, o.jy - 12);
        /* the beam */
        if (S.on) {
          const [ax, ay] = S.aim || [W, o.oy], m = (ay - o.oy) / Math.max(8, ax - o.ox);
          g.fillStyle = dark ? 'rgba(255,243,176,.75)' : 'rgba(255,243,176,.85)';
          for (let r = 4; r < W; r++) { const spread = 1 + r * .03, yy = o.oy + m * r; for (let dy = -spread; dy <= spread; dy++) { const x = o.ox + r, y = Math.round(yy + dy); if ((x + y) % 2 === 0 && y < H && y > 0) g.fillRect(x, y, 1, 1); } }
        }
        k.d('lighthouse', 0, o.lx, o.ly);
        k.rect(o.ox - 3, o.oy - 3, 6, 4, S.on ? (t % 4 < 2 ? '#fff3b0' : '#ffd23f') : '#4b5584');
        let hint = null;
        for (const b of S.boats) {
          const y = b.st === 'sail' ? this.lane(o, b) : o.jy + b.yo;
          k.d('sailboat', Math.floor(t / 4 + b.lane) % 2, b.x, y + (b.st === 'tied' ? 0 : Math.round(Math.sin(t * .3 + b.lane) * .8)), { flip: true });
          if (b.st === 'sail' && b.lit > 0) k.d('emote', 0, b.x + 5, y - 10);
          if (b.st === 'tied' && t - b.pop < 9) k.d('coin', t % 3, b.x + 3, y - 10 - (t - b.pop) * 2);
          if (b.st === 'sail' && (!hint || b.x < hint.x)) hint = { x: b.x, y, w: 14, h: 13 };
        }
        nightLand(g, W, H, o.sea, dark);
        const lh = box(o.lx, o.ly, 'lighthouse');
        return { targets: [['lighthouse', lh], ['sea', { x: o.cw, y: o.sea - 24, w: W - o.cw, h: H - o.sea + 24 }]], hint: !S.on ? lh : hint };
      },
    },

    /* ---------------------------------------------------------------- the clinic */
    clinic: {
      kicker: 'Dentomate',
      title: 'Bring the patients back',
      goal: 'After a visit, patients drift away and forget the next one. Find out who is due, then send each a reminder before they walk off the edge.',
      steps: ['Open the register: press the clinic.', 'Send a reminder: press the mailbox.', 'Bring three patients back.'],
      act: ['Open the register', 'Send a reminder', 'Send another reminder'],
      end: () => 'Three patients back in the chair. Dentomate does this for real: it keeps the record, knows who is due and sends the reminder on WhatsApp, because the returning patient is where a clinic earns most.',
      geo(W, H) { const gy = H - 8, cx0 = Math.max(4, Math.round(W * .05)), cz = sz('clinic'); return { gy, cx0, door: cx0 + 16, mx: cx0 + cz.w + 3, cz }; },
      init: () => ({ reg: false, pts: [], env: [], back: 0, lost: 0, sent: 0, next: 4, n: 0 }),
      steps_done: S => [S.reg, S.sent > 0, S.back >= 3],
      count: S => `${Math.min(3, S.back)}/3`,
      tick(S, t, W, H, api) {
        const o = this.geo(W, H);
        if (t >= S.next && S.pts.filter(p => p.st === 'out').length < 3) { S.pts.push({ x: o.door, f: [0, 6, 12, 15, 3][S.n++ % 5], st: 'out', due: S.reg }); S.next = t + 34; }
        for (const p of S.pts) {
          if (p.st === 'out') { p.x += .8; if (p.x > W - 4) { p.st = 'gone'; S.lost++; if (S.lost === 1) api.say('One walked off with no reminder. Patients who leave like that rarely come back.'); } }
          else if (p.st === 'back') { p.x -= 1.4; if (p.x <= o.door) { p.st = 'in'; S.back++; api.coin(o.door + 5, o.gy - 20, 1); api.say(S.back < 3 ? `${S.back} of 3 back in the chair.` : 'Three back in the chair.'); if (S.back >= 3) api.complete(); } }
        }
        for (const e of S.env) { e.q += .1; if (e.q >= 1 && !e.done) { e.done = true; if (e.p.st === 'out') { e.p.st = 'back'; e.p.happy = t; } } }
        S.env = S.env.filter(e => !e.done); S.pts = S.pts.filter(p => p.st !== 'gone' && p.st !== 'in');
      },
      press(S, id, api) {
        if (id === 'clinic') { if (S.reg) { api.say('The register is open. Everyone walking away is due back.'); return; } S.reg = true; S.pts.forEach(p => { p.due = true; }); api.say('The register is open: everyone out there is due for a visit.'); return true; }
        if (id === 'mailbox') {
          if (!S.reg) { api.say('Who to? With no record, nobody knows who is due. Open the register first: press the clinic.'); return; }
          const p = S.pts.filter(q => q.st === 'out' && !S.env.some(e => e.p === q)).sort((a, b) => b.x - a.x)[0];
          if (!p) { api.say('Nobody is walking away right now.'); return; }
          S.env.push({ p, q: 0 }); S.sent++; api.say('Reminder sent on WhatsApp.'); return true;
        }
      },
      step(S, i, api) { return this.press(S, i === 0 ? 'clinic' : 'mailbox', api); },
      draw(k, g, W, H, t, S, dark) {
        const o = this.geo(W, H);
        backdrop(k, g, W, H, t, dark, o.gy);
        k.hills(o.gy - 3, 2, 26); k.ground(o.gy);
        for (let x = o.mx + 12; x < W * .6; x += sz('fence').w - 2) k.at('fence', 0, x, o.gy);
        k.at('clinic', 0, o.cx0, o.gy); k.d('tooth', 0, o.cx0 + 16, o.gy - o.cz.h + 3);
        k.at('daisy', 0, o.cx0 + 8, o.gy); k.at('blueFlower', 0, o.cx0 + 30, o.gy);
        k.at('mailbox', 0, o.mx, o.gy);
        if (S.reg) k.d('scroll', 0, o.cx0 + o.cz.w - 14, o.gy - o.cz.h - 14);
        if (W > 220) { k.at('lamppost', 0, W * .52, o.gy); k.at('bench', 0, W * .58, o.gy); }
        k.at('tree', 0, W - 26, o.gy);
        for (const p of S.pts) {
          const f = p.f + (p.st === 'back' && t - p.happy < 6 ? 2 : t % 2);
          k.at('folk', f, p.x, o.gy);
          if (p.st === 'out' && p.due) k.d('emote', 0, p.x + 3, o.gy - 28);
          if (p.st === 'back') k.d('heart', 0, p.x, o.gy - 28 - (t % 2));
        }
        for (const e of S.env) { const [x0, y0] = [o.mx + 1, o.gy - 16], x1 = e.p.x + 1, y1 = o.gy - 22; k.d('envelope', 0, lerp(x0, x1, e.q), lerp(y0, y1, e.q) - Math.sin(e.q * Math.PI) * 18); }
        nightLand(g, W, H, o.gy - o.cz.h - 4, dark);
        const cl = { x: o.cx0, y: o.gy - o.cz.h + 2, w: o.cz.w, h: o.cz.h }, mb = box(o.mx, o.gy - sz('mailbox').h + 2, 'mailbox');
        return { targets: [['clinic', cl], ['mailbox', mb]], hint: !S.reg ? cl : S.pts.some(p => p.st === 'out') ? mb : null };
      },
    },

    /* ---------------------------------------------------------------- the hall on campus */
    campus: {
      kicker: 'IRBS',
      title: 'Get the club a room',
      goal: 'The old portal sat unread, so students chased rooms by call and mail. Book one the new way: pick a room that is free, a slot that is open, and send it with its purpose.',
      steps: ['Pick a free room: press a green window in the hall.', 'Choose an open slot: press a light tile.', 'Send it with its purpose: press the phone.'],
      act: ['Pick a free room', 'Choose an open slot', 'Send the request'],
      end: S => `Booked in ${S.taps} ${S.taps === 1 ? 'tap' : 'taps'}, and approved at a glance because the reason came with it. That is IRBS: live availability, a real calendar and a stated purpose, inside the app every student already opens.`,
      geo(W, H) {
        const gy = H - 8, hz = sz('hall'), hx = W - hz.w - 8, hy = gy - hz.h + 2, sx = Math.max(26, Math.round(W * .3));
        const s0 = Math.min(sx + 14, hx - 4 * 12 - 6);
        return { gy, hx, hy, hz, sx, s0, door: hx + 22, wins: [11, 24].flatMap(y => [6, 22, 38].map(x => ({ x: hx + 1 + x, y: hy + 1 + y }))) };
      },
      init() { const free = [1, 3, 5, 0, 2, 4].sort(() => Math.random() - .5).slice(0, 2), shut = [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, 2); return { free, shut, room: null, slot: null, sent: 0, ok: 0, taps: 0, walk: 0 }; },
      steps_done: S => [S.room != null, S.slot != null, !!S.ok],
      count: S => `${[S.room != null, S.slot != null, !!S.ok].filter(Boolean).length}/3`,
      tick(S, t, W, H, api) {
        if (S.sent && !S.ok) S.q = (t - S.sent) / 10;
        if (S.sent && !S.ok && t - S.sent >= 10) { S.ok = t; api.say('Approved: the reason came with the request, so it took one look.'); }
        if (S.ok && S.walk < 1) { S.walk = Math.min(1, S.walk + .04); if (S.walk >= 1) { const o = this.geo(W, H), w = o.wins[S.room]; api.coin(w.x + 7, w.y, 1); api.complete(); } }
      },
      press(S, id, api) {
        if (S.sent) return;
        if (id === 'board') { api.say('The old portal. Requests sat on it unopened, so students called and mailed for rooms instead.'); return; }
        if (id.startsWith('room')) { S.taps++; const i = +id.slice(4); if (!S.free.includes(i)) { api.say('Taken. Live availability shows that before anyone walks over.'); return; } S.room = i; api.say('Free right now. Next, choose a slot.'); return true; }
        if (id.startsWith('slot')) { S.taps++; const i = +id.slice(4); if (S.room == null) { api.say('Pick a room first: a green window in the hall.'); return; } if (S.shut.includes(i)) { api.say('That hour is booked. The calendar shows it, so there are no blind requests.'); return; } S.slot = i; api.say('Slot held. Last step: send it with its purpose.'); return true; }
        if (id === 'phone') { S.taps++; if (S.room == null) { api.say('Pick a room first: a green window in the hall.'); return; } if (S.slot == null) { api.say('Choose a slot first: a light tile.'); return; } S.sent = api.t(); api.say('Sent, with its purpose: band practice, 6 to 8.'); return true; }
      },
      step(S, i, api) {
        if (i === 0 || S.room == null) return this.press(S, 'room' + S.free[0], api);
        if (i === 1 || S.slot == null) return this.press(S, 'slot' + [0, 1, 2, 3].find(j => !S.shut.includes(j)), api);
        return this.press(S, 'phone', api);
      },
      draw(k, g, W, H, t, S, dark) {
        const o = this.geo(W, H);
        backdrop(k, g, W, H, t, dark, o.gy);
        k.hills(o.gy - 3, 2, 22); k.ground(o.gy);
        k.at('board', 0, 4, o.gy); k.d('scroll', 0, 6, o.gy - 25); k.d('cross', 0, 9, o.gy - 22);
        if (o.hx - 30 > o.s0 + 50) k.at('tree', 0, o.hx - 26, o.gy);
        k.d('hall', 0, o.hx, o.hy);
        o.wins.forEach((w, i) => {
          const booked = S.ok && i === S.room;
          k.d(S.free.includes(i) && !booked ? 'roomFree' : 'roomBusy', 0, w.x, w.y, { outline: false });
          if (S.room === i) { g.fillStyle = t % 4 < 2 ? '#ffd23f' : '#fff3b0'; g.fillRect(w.x - 1, w.y - 1, 16, 1); g.fillRect(w.x - 1, w.y + 12, 16, 1); g.fillRect(w.x - 1, w.y - 1, 1, 14); g.fillRect(w.x + 14, w.y - 1, 1, 14); }
          if (booked) k.d('star', 0, w.x + 3, w.y - 3 - (t % 2));
        });
        /* the calendar: four slots by the path, two already booked */
        const tiles = [0, 1, 2, 3].map(i => ({ x: o.s0 + i * 12, y: o.gy - 8, w: 10, h: 9 }));
        tiles.forEach((b, i) => { k.rect(b.x, b.y, b.w, b.h, 'K'); k.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, S.shut.includes(i) ? 'X' : S.slot === i ? 'u' : 'w'); k.d('digit', i + 6, b.x + 2, b.y + 1, { outline: false }); });
        /* the student with the phone, the secretary at the door, then the club going in */
        const phone = box(o.sx + 1, o.gy - 31, 'phone');
        if (!S.ok) { k.at('folk', 3 + (S.sent ? 2 : 0), o.sx, o.gy); k.d('phone', 0, phone.x, phone.y - (S.room != null && S.slot != null && !S.sent ? t % 2 : 0)); }
        k.at('folk', 15 + (S.ok && t - S.ok < 16 ? 2 : 0), o.door + 10, o.gy);
        if (S.sent && !S.ok) { const q = S.q || 0; k.d('envelope', 0, lerp(phone.x, o.door + 10, q), lerp(phone.y, o.gy - 26, q) - Math.sin(q * Math.PI) * 14); }
        if (S.ok) [3, 0, 12].forEach((f, i) => { const x = lerp(o.sx - i * 11, o.door - 2 - i * 3, S.walk); if (S.walk < 1 || i === 0) k.at('folk', f + (S.walk < 1 ? t % 2 : 2), x, o.gy); });
        nightLand(g, W, H, o.hy - 4, dark);
        const targets = [['board', { x: 2, y: o.gy - 28, w: 18, h: 30 }], ...o.wins.map((w, i) => ['room' + i, { x: w.x, y: w.y, w: 14, h: 12 }]), ...tiles.map((b, i) => ['slot' + i, b]), ['phone', { x: phone.x - 2, y: phone.y - 2, w: phone.w + 4, h: o.gy - phone.y + 2 }]];
        const fw = o.wins[S.free.find(i => i !== S.room) ?? S.free[0]], ft = tiles[[0, 1, 2, 3].find(j => !S.shut.includes(j))];
        return { targets, hint: S.sent ? null : S.room == null ? { x: fw.x, y: fw.y, w: 14, h: 12 } : S.slot == null ? ft : phone };
      },
    },
  };

  function mount(ctx, host, name, opt = {}) {
    const m = M[name]; if (!m || !host) return null;
    const doc = document, PS = G.PixelScenes, KEY = 'hr-px-mission:' + location.pathname + ':' + name;
    let S = m.init(), t = 0, done = false, out = { targets: [], hint: null }, W = 0, H = 0, px = 3, last = 0, flash = 0;
    let before = false; try { before = localStorage.getItem(KEY) === '1'; } catch {}

    /* the scene behind the host's words */
    const cv = doc.createElement('canvas'); cv.className = 'px-mission-cv'; cv.setAttribute('aria-hidden', 'true');
    host.prepend(cv); host.classList.add('px-mission-host');
    const g = cv.getContext('2d');
    ctx.cleanup(() => { cv.remove(); host.classList.remove('px-mission-host'); host.style.removeProperty('--px-stage'); });

    /* the card: what to do, the steps, what is happening, and what it meant */
    const card = doc.createElement('section'); card.className = 'px-mission'; card.setAttribute('aria-labelledby', 'px-mission-h');
    card.innerHTML = `<div class="px-mission-top"><span class="px-mission-k">Mission · ${m.kicker}</span><span class="px-mission-n"></span></div>
      <p class="px-mission-h" id="px-mission-h" role="heading" aria-level="2">${m.title}</p>
      <p class="px-mission-goal">${m.goal}</p>
      <ol class="px-mission-steps">${m.steps.map((s, i) => `<li><button type="button" class="px-mission-s" data-i="${i}"><i aria-hidden="true"></i><span>${s}</span><em>${m.act[i]}</em></button></li>`).join('')}</ol>
      <p class="px-mission-say" aria-live="polite"></p>
      <div class="px-mission-end" hidden><b>Mission complete</b><p></p><button type="button" class="px-mission-again">Play again</button></div>`;
    (opt.card || host).append(card); ctx.cleanup(() => card.remove());
    const say = card.querySelector('.px-mission-say'), steps = [...card.querySelectorAll('.px-mission-s')], end = card.querySelector('.px-mission-end');
    if (before) card.classList.add('was-done');

    const toClient = (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + x * px, r.top + y * px]; };
    const api = {
      t: () => t,
      say(text) { say.textContent = text; card.classList.remove('said'); void card.offsetWidth; card.classList.add('said'); },
      coin(x, y, n = 1) { if (opt.coinAt) { const [cx, cy] = toClient(x, y); opt.coinAt(cx, cy, n); } },
      complete() {
        if (done) return; done = true; flash = t;
        try { localStorage.setItem(KEY, '1'); } catch {}
        end.querySelector('p').textContent = m.end(S); end.hidden = false; card.classList.add('done');
        if (opt.coinAt) { const r = card.getBoundingClientRect(); opt.coinAt(r.left + r.width / 2, r.top + 20, 5); }
        try { G.HRSoundUI && G.HRSoundUI.cue('success'); } catch {}
      },
    };
    function sync() {
      const ok = m.steps_done(S), cur = ok.indexOf(false);
      steps.forEach((b, i) => { b.classList.toggle('ok', ok[i]); b.classList.toggle('now', i === cur); b.setAttribute('aria-current', i === cur ? 'step' : 'false'); b.setAttribute('aria-label', `Step ${i + 1}${ok[i] ? ', done' : i === cur ? ', now' : ''}: ${m.steps[i]}`); });
      card.querySelector('.px-mission-n').textContent = m.count(S);
    }

    function size() {
      const r = host.getBoundingClientRect(); px = innerWidth < 700 ? 2 : 3;
      host.style.setProperty('--px-stage', (m.stage || STAGE) * px + 'px');
      const w = Math.ceil(r.width / px), h = Math.ceil(r.height / px);
      if (w && h && (w !== cv.width || h !== cv.height)) { cv.width = w; cv.height = h; }
      W = cv.width; H = cv.height; paint();
    }
    function paint() {
      if (!W || !H || !PS) return;
      const k = PS.kit(g, W, H), still = ctx.reduce();
      g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H);
      out = m.draw(k, g, W, H, still ? 60 : t, S, ctx.dark());
      /* the arrow over what to press next */
      if (out.hint && !done) k.d('arrow', 1, out.hint.x + out.hint.w / 2 - 3, out.hint.y - 11 - (still ? 0 : (t >> 1) % 2 * 2));
      if (done && t - flash < 24) for (let i = 0; i < 6; i++) k.d('star', 0, W * (.15 + i * .14), H - (m.stage || STAGE) + 6 - ((t - flash + i * 3) % 12) * 2);
    }
    const art = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / px, (ev.clientY - r.top) / px]; };
    const hit = (x, y) => out.targets.find(([, b]) => x >= b.x - 3 && x <= b.x + b.w + 3 && y >= b.y - 3 && y <= b.y + b.h + 3);
    ctx.on(cv, 'pointerdown', ev => {
      if (done) return; const [x, y] = art(ev), h = hit(x, y); if (!h) return;
      const moved = m.press(S, h[0], api, x, y); if (moved) try { G.HRSoundUI && G.HRSoundUI.cue('press'); } catch {}
      sync(); paint();
    });
    ctx.on(cv, 'pointermove', ev => { const [x, y] = art(ev), h = hit(x, y); cv.style.cursor = h ? 'var(--px-hand, pointer)' : ''; if (m.point && !done) { m.point(S, x, y); } });
    steps.forEach((b, i) => ctx.on(b, 'click', () => {
      if (done) return; const cur = m.steps_done(S).indexOf(false);
      if (i > cur) { api.say(`First: ${m.steps[cur].charAt(0).toLowerCase() + m.steps[cur].slice(1)}`); return; }
      m.step(S, i, api, W, H); sync(); paint();
    }));
    ctx.on(card.querySelector('.px-mission-again'), 'click', () => { S = m.init(); t = 0; done = false; end.hidden = true; card.classList.remove('done'); api.say(''); sync(); paint(); steps[0].focus(); });

    const tick = () => { t++; if (!done) m.tick(S, t, W, H, api); sync(); paint(); };
    if (ctx.reduce()) { const iv = setInterval(() => { if (!document.hidden) tick(); }, 125); ctx.cleanup(() => clearInterval(iv)); }
    else ctx.loop((s, now) => { if (now - last < 125) return; last = now; tick(); });
    const ro = new ResizeObserver(size); ro.observe(host); ctx.cleanup(() => ro.disconnect());
    ctx.onTheme(paint);
    size(); sync(); api.say(before ? 'Done before. Play it again any time.' : 'The arrow shows what to press first.');
    return { state: () => S, done: () => done };
  }
  G.PixelMissions = { M, mount };
})(window);
