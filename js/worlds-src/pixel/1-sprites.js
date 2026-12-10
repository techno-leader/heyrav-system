/* Pixel sprites - the Pixel world's library of characters, props and tiles.
   A sprite is rows of palette letters ('.' is empty); the renderer adds a
   one-pixel outline round the silhouette, so art is drawn as fill and inner
   detail only. Organic shapes (canopies, bushes, clouds, rocks) are built
   from overlapping circles and shaded from the top left. */
(function (G) {
  'use strict';
  const PAL = {
    K: '#14183d', k: '#2a2f5a', W: '#ffffff', w: '#fff7e1', c: '#d7ecff', s: '#a3daff', b: '#4aa3ff', B: '#2f6fd6', v: '#8a6cf0',
    g: '#9be08a', G: '#5bbf63', h: '#3e9a4b', t: '#2b6f3f', T: '#1f5232',
    d: '#c27c45', D: '#9a5b34', e: '#6e3d22', n: '#a8693c', N: '#6b4024', o: '#f08a3c',
    y: '#ffd23f', Y: '#e0a91a', u: '#fff3b0', r: '#e2453a', R: '#a8281d', p: '#f7a6b8', m: '#e2557a',
    l: '#ffd2a8', L: '#e8a77a', a: '#3b2a2e', A: '#5e4246', x: '#a7b0c4', X: '#6e7894', j: '#d3d9e6',
    z: '#1d1c25', Z: '#3a394a', q: '#ffb02e', Q: '#c47a10', '1': '#ffffff',
  };
  /* night: the same letters, darker and bluer, for scenery only */
  const NIGHT = { g: '#3d6b5a', G: '#2c5548', h: '#1f4037', t: '#173229', T: '#10241d', d: '#5a3d36', D: '#45302c', e: '#33231f', w: '#c9c3e8', c: '#59609a', W: '#d6d3f5', x: '#5f6790', X: '#454d78', j: '#7c84b0', s: '#2a3270' };

  /* ---------- shaped sprites: circles, shaded ---------- */
  function blob(w, h, circles, base, light, dark) {
    const m = Array.from({ length: h }, () => Array(w).fill('.'));
    const inside = (x, y) => circles.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x + .5, y + .5)) m[y][x] = base;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (m[y][x] === '.') continue;
      const up = y === 0 || m[y - 1][x] === '.' || (y > 1 && m[y - 2][x] === '.'), left = x === 0 || m[y][x - 1] === '.';
      const down = y === h - 1 || m[y + 1][x] === '.' || (y < h - 2 && m[y + 2][x] === '.'), right = x === w - 1 || m[y][x + 1] === '.';
      if (light && (up && (left || (x + y) % 3)) ) m[y][x] = light;
      else if (dark && (down || (right && (x + y) % 2))) m[y][x] = dark;
    }
    return m.map(r => r.join(''));
  }
  const over = (rows, y0, x0, part) => { const out = rows.map(r => [...r]); part.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.' && out[y0 + j] && x0 + i < out[0].length) out[y0 + j][x0 + i] = c; })); return out.map(r => r.join('')); };
  const blank = (w, h) => Array.from({ length: h }, () => '.'.repeat(w));
  const flipH = rows => rows.map(r => [...r].reverse().join(''));

  const S = {};
  /* trees, bushes, clouds, rocks */
  S.tree = [over(over(blank(24, 28), 0, 0, blob(24, 20, [[12, 9, 8.5], [6, 12, 6], [18, 12, 6], [12, 14, 7]], 'G', 'g', 'h')), 18, 9, ['nnNNnn', 'nnNnnN', '.nNNn.', '.nNnn.', '.nNnN.', 'nnNnnN', 'nNNnnn', 'NN..NN', '......', '......'].map(r => r))];
  S.pine = [over(blob(16, 26, [[8, 4, 3.2], [8, 9, 5], [8, 15, 6.5], [8, 20, 7.5]], 't', 'h', 'T'), 22, 6, ['nN..', 'nNn.', 'NnN.', 'nNN.'].map(r => r.padEnd(4, '.')))];
  S.bush = [blob(22, 12, [[6, 7, 5.2], [11, 5, 5.5], [16, 7, 5.2], [11, 8.5, 4]], 'G', 'g', 'h')];
  S.bushDark = [blob(18, 10, [[5, 6, 4.4], [9, 4.5, 4.6], [13, 6, 4.4]], 'h', 'G', 't')];
  S.cloud = [blob(34, 14, [[8, 9, 5], [15, 6, 6.5], [23, 7, 6], [28, 10, 4], [16, 10, 5]], 'W', null, 'c')];
  S.cloudSmall = [blob(20, 9, [[5, 6, 3.4], [10, 4, 4.4], [15, 6, 3.6]], 'W', null, 'c')];
  S.rock = [blob(14, 9, [[5, 6, 4], [9, 5, 4.2], [11, 7, 3]], 'x', 'j', 'X')];
  S.stone = [blob(8, 5, [[4, 3.4, 3.4]], 'x', 'j', 'X')];
  S.island = [over(over(blank(34, 18), 4, 0, ['..dDdddDddDdddDdddDddDddDdddDdd..', '.ddDdddDdddeDddddDddDdddeDdDddddd.', '..DdddeDdddDddDdddeDdddDdddDddD..', '....DddDdddeDddDdddDdddDdDdd.....', '......DdddDdddeDdddDddDdd........', '.........DddDdddDdeDdd...........', '............DddDdddD.............', '..............DddD...............', '...............Dd................']), 0, 0,
    ['....gg.g...gg..g..g..gg...g..gg...', '..gGgGggGgGGgGgGGgGgGgGGgGgGgGg...', '.gGGhGGGGhGGGGhGGGhGGGGhGGGhGGGG..', '.hGhhGhhGhhhGhhGhhhGhhGhhhGhhGhh..', '..h..h...h.h...h..h...h..h...h....'])];
  /* small things */
  S.daisy = [['..1.1..', '.11y11.', '..1y1..', '.11.11.', '...G...', '.G.G...', '..GGG..', '...G...']];
  S.blueFlower = [['..b.b..', '.bBwBb.', '..bBb..', '...G.G.', '.G.G...', '..GG...', '...G...']];
  S.pinkFlower = [['.p.p.', 'pmymp', '.ppp.', '..G..', '.GG..', '..G..']];
  S.tuft = [['..g...g...', '.gG..gG.g.', '.GG.gGG.G.', 'hGGhGGhGGh', 'hhGhhGhhGh']];
  S.mushroom = [['..bbbb..', '.bwbbBb.', 'bbbBbwbB', 'BbBBBbBB', '..wwww..', '..wjjw..', '..wjjw..']];
  S.redShroom = [['..rrrr..', '.rwrrRr.', 'rrrRrwrR', 'RrRRRrRR', '..wwww..', '..wjjw..']];
  S.log = [['.nnnnnnnnnnnnnNN.', 'nNnnnNnnnnNnnnduN', 'nnnnNnnnnnnnNnduD', 'NnnnnnnNnnnnnnDdN', '.NNNNNNNNNNNNNNN.']];
  S.sign = [['.nnnnnnnnnnn.', 'nwwwwwwwwwwwn', 'nwKKwKKKwKKwn', 'nwwwwwwwwwwwn', 'nwKKKwKKwKKwn', 'nnnnnnnnnnnnn', '.....nN......', '.....nN......', '.....nN......', '....GnNG.....']];
  S.fence = [['.n....n....n.', 'nNn..nNn..nNn', 'nnnnnnnnnnnnn', 'nNnNNnNnNNnNn', 'nnnnnnnnnnnnn', 'nNn..nNn..nNn', 'nNn..nNn..nNn']];
  S.coin = [['.yyyy.', 'yyuyyY', 'yuyyYY', 'yuyyYY', 'yuyyYY', 'yyyyYY', '.YYYY.'], ['..yy..', '.yuyY.', '.yuyY.', '.yuyY.', '.yuyY.', '.yyYY.', '..YY..'], ['..y...', '..yY..', '..uY..', '..uY..', '..uY..', '..yY..', '..Y...']];
  S.heart = [['.rr.rr.', 'rWrrrrR', 'rrrrrrR', '.rrrrR.', '..rrR..', '...R...']];
  S.star = [['...y...', '..yuy..', 'yyuyyyY', '.yyyyY.', '.yY.yY.', 'yY...YY']];
  S.key = [['.yyy.......', 'yu.yyyyyyyY', 'y..yY..Y.Y.', '.yyY.......']];
  S.egg = [['..ww..', '.wwwj.', 'wwbwwj', 'wwwwbj', 'wbwwwj', '.wwjj.']];
  S.gem = [['..bbb..', '.bWbbB.', 'bWbbbBB', '.bbbBB.', '..bBB..', '...B...']];
  S.bunny = [['.w..w.......', '.wp.wp......', '.ww.ww......', 'wwwwww......', 'wKwwwww.....', 'wwwpwwwww...', '.wwwwwwwwj..', '..wwwwwwwj.w', '..wwjwwjwj..']];
  S.qblock = [['yyyyyyyyyyyyyy', 'yuuuuuuuuuuuuY', 'yuYyKKKKKyyyuY', 'yuyKKyyyKKyyuY', 'yuyyyyyyKKyyuY', 'yuyyyyyKKyyyuY', 'yuyyyyKKyyyyuY', 'yuyyyyKKyyyyuY', 'yuyyyyyyyyyyuY', 'yuyyyyKKyyyyuY', 'yuYyyyyyyyyYuY', 'yYYYYYYYYYYYYY', 'YYYYYYYYYYYYYY']];
  S.brick = [['DdddddDdddddDd', 'DdddddDdddddDd', 'eeeeeeeeeeeeee', 'ddDdddddDddddd', 'ddDdddddDddddd', 'eeeeeeeeeeeeee', 'DdddddDdddddDd', 'DdddddDdddddDd']];
  /* the ground: a tile of grass over earth, repeated */
  S.ground = [['g..g.g..g...g.g.', 'gGgGGgGgGgGGgGgG', 'GGhGGGhGGhGGGhGG', 'hhGhhhhGhhhhGhhh', 'dhdDhdddhdDdhddd', 'dddDddedddDdddde', 'DddddDddDeddddDd', 'ddeDddddddDddedd', 'DdddDdedddddDddd', 'ddDdddddDddeddDd']];

  /* ---------- little worlds: people, shops, a clinic, a hall and a machine, for small scenes ---------- */
  const grid = (w, h, f) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => f(x, y) || '.').join(''));
  const rects = (w, h, list) => grid(w, h, (x, y) => { let c = null; for (const [x0, y0, x1, y1, k] of list) if (x >= x0 && x <= x1 && y >= y0 && y <= y1) c = typeof k === 'function' ? k(x, y) : k; return c; });
  /* a townsperson in a shirt and hair of their own: frames walk, walk, cheer */
  function folk(sh, hr) {
    const f = ['........', '........', '..HHHH..', '.HHHHHH.', '.HllllH.', '.lKllKl.', '.llllll.', '..lLLl..', '.SSSSSS.', 'lSSSSSSl', 'lSSSSSSl', '.SSSSSS.', '.kkkkkk.', '.kk..kk.', '.NN..NN.'].map(r => r.replace(/H/g, hr).replace(/S/g, sh));
    const walk = [...f.slice(0, 13), '..kkkk..', '..NNNN..'];
    const cheer = f.map((r, y) => y <= 8 ? 'l' + r.slice(1, 7) + 'l' : y === 9 || y === 10 ? '.' + r.slice(1, 7) + '.' : r);
    return [f, walk, cheer];
  }
  S.folk = [['r', 'a'], ['b', 'e'], ['v', 'z'], ['o', 'N'], ['h', 'e'], ['m', 'a']].flatMap(([sh, hr]) => folk(sh, hr));
  /* a market stall: the sign on top says the same on every stall; frame 0 plain, frame 1 made over */
  const stall = (a, b, wood, dark, trim) => {
    const sign = ['nnnnnnnnnnnn', 'nwKKKwKKwKKn', 'nwwwwwwwwwwn', 'nwKKwKKKKwwn', 'nnnnnnnnnnnn'].map(r => '.'.repeat(9) + r + '.'.repeat(9));
    const awn = [0, 1, 2, 3, 4].map(y => grid(30, 1, x => y === 4 && x % 3 === 2 ? null : Math.floor(x / 3) % 2 ? b : a)[0]);
    const posts = Array.from({ length: 8 }, () => grid(30, 1, x => x === 1 || x === 28 ? wood : x === 2 || x === 27 ? dark : null)[0]);
    const counter = [0, 1, 2, 3, 4, 5].map(y => grid(30, 1, x => y === 0 ? trim : y === 5 ? dark : x % 6 === 0 ? dark : wood)[0]);
    return [...sign, ...awn, ...posts, ...counter];
  };
  S.stall = [stall('x', 'j', 'X', 'X', 'j'), stall('r', 'w', 'n', 'N', 'y')];
  /* a bottle of eye drops' worth of herbs: green glass, a label with an eye */
  S.bottle = [['..nnn..', '..nNn..', '.hGGGh.', 'hGgGGGh', 'hwwwwwh', 'hwKKKwh', 'hKwbwKh', 'hwKKKwh', 'hwwwwwh', 'hGGGGGh', '.hhhhh.']];
  /* a dental clinic: blue roof, a door and two windows; room on the peak for a sign (a tooth) */
  S.clinic = [rects(40, 34, [
    [4, 18, 35, 33, 'w'], [34, 18, 35, 33, 'j'], [6, 20, 14, 28, 'j'], [7, 21, 13, 27, 'c'], [10, 21, 10, 27, 'b'], [7, 24, 13, 24, 'b'],
    [25, 20, 33, 28, 'j'], [26, 21, 32, 27, 'c'], [29, 21, 29, 27, 'b'], [26, 24, 32, 24, 'b'], [16, 23, 23, 33, 'n'], [17, 24, 22, 28, 'N'], [18, 25, 21, 27, 'c'], [21, 30, 21, 30, 'y'],
    ...Array.from({ length: 9 }, (_, i) => [17 - i * 2, 9 + i, 22 + i * 2, 9 + i, i % 3 === 2 ? 'B' : 'b']),
  ])];
  /* a smiling tooth */
  S.tooth = [['WW.WW..', 'WWWWWWj', 'WKWWKWj', 'WWpWpWj', 'WWWWWWj', '.WWWWj.', '.WW.Wj.', '.Wj..j.']];
  S.mailbox = [['.rrrrr..', 'rrrrrrR.', 'rwwwwrRy', 'rKKKKrRy', 'rrrrrrR.', 'RRRRRRR.', '...nN...', '...nN...', '...nN...', '...nN...', '..GnNG..']];
  S.envelope = [['wwwwwww', 'jwwwwwj', 'wjwwwjw', 'wwjrjww', 'wwwwwww']];
  /* a hall of rooms on a campus: brick, three rooms on each of two floors, a door; the
     windows are left dark for a scene to fill with roomBusy or roomFree */
  S.hall = [rects(56, 44, [
    [16, 0, 39, 5, 'w'], [16, 0, 39, 0, 'b'], [16, 5, 39, 5, 'b'], [19, 2, 36, 3, (x, y) => (x + y) % 4 === 0 ? null : 'K'],
    [0, 6, 55, 7, 'X'], [0, 6, 55, 6, 'x'],
    [2, 8, 53, 43, (x, y) => y % 4 === 3 ? 'e' : (x + (Math.floor(y / 4) % 2) * 3) % 6 === 0 ? 'D' : 'd'],
    ...[11, 24].flatMap(y => [6, 22, 38].map(x => [x - 1, y - 1, x + 12, y + 10, 'w'])),
    ...[11, 24].flatMap(y => [6, 22, 38].map(x => [x, y, x + 11, y + 9, 'k'])),
    [22, 35, 33, 43, 'w'], [23, 36, 32, 43, 'n'], [27, 36, 28, 43, 'N'], [25, 40, 25, 40, 'y'], [30, 40, 30, 40, 'y'],
  ])];
  S.roomBusy = [['uuuuuuuuuuuu', 'uuuuuuuuuuuu', 'uuAAuuuuuAAu', 'uuAAuuuuuAAu', 'urrrruubbbbu', 'urrrruubbbbu', 'unnnnnnnnnnu', 'uNuuuuuuuuNu', 'uNuuuuuuuuNu', 'uuuuuuuuuuuu']];
  S.roomFree = [['gggggggggggg', 'gggggggggggg', 'ggggggyyyggg', 'gyyyyyyuyggg', 'gyggyggyyygg', 'gggggggggggg', 'gnnnnnnnnnng', 'gNggggggggNg', 'gNggggggggNg', 'gggggggggggg']];
  /* a petition: a long scroll that runs onto the floor */
  S.scroll = [['.LLLLLLLL.....', 'LuuuuuuuuL....', '.LLLLLLLL.....', '.wwwwwwww.....', '.wjjjjjww.....', '.wwwwwwww.....', '.wjjjjjjw.....', '.wwwwwwww.....', '.wjjjjwww.....', '.wwwwwwww.....', '.wjjjjjjw.....', '.wwwwwwww.....', '.wjjjjjww.....', '.wwwwwwwwwwww.', '.wjjjwjjjjwwL.', '..wwwwwwwwwLL.']];
  S.cross = [['rr...rR', 'rrr.rRR', '.rrrRR.', '..rRR..', '.rrRRR.', 'rRR.RRR', 'RR...RR']];
  S.tick = [['......h', '.....hG', 'h...hG.', 'Gh.hG..', '.GhG...', '..G....']];
  S.phone = [['zzzzzzz', 'zcccccz', 'zcwwwcz', 'zcwGwcz', 'zcwwwcz', 'zcbbbcz', 'zcccccz', 'zcjjjcz', 'zcccccz', 'zzzZzzz']];
  /* numbers for signs and stepping stones, 0-9 then a times sign; drawn without an outline */
  S.digit = [['KKK', 'K.K', 'K.K', 'K.K', 'KKK'], ['.K.', 'KK.', '.K.', '.K.', 'KKK'], ['KKK', '..K', 'KKK', 'K..', 'KKK'], ['KKK', '..K', 'KKK', '..K', 'KKK'], ['K.K', 'K.K', 'KKK', '..K', '..K'],
    ['KKK', 'K..', 'KKK', '..K', 'KKK'], ['KKK', 'K..', 'KKK', 'K.K', 'KKK'], ['KKK', '..K', '..K', '.K.', '.K.'], ['KKK', 'K.K', 'KKK', 'K.K', 'KKK'], ['KKK', 'K.K', 'KKK', '..K', 'KKK'], ['...', 'K.K', '.K.', 'K.K', '...']];
  /* a small helper robot, light on: frame 1 blinks */
  const BOT = ['.....y......', '.....K......', '..xxxxxxx...', '.xjjjjjjjx..', '.xjbjjjbjx..', '.xjjKKKjjx..', '..xxxxxxx...', '...XXXXX....', '.xxbbbbbxx..', 'x.xbbybbx.x.', 'x.xbbbbbx.x.', '..xxxxxxx...', '..XX...XX...', '..XX...XX...'];
  S.robot = [BOT, BOT.map((r, y) => y === 0 ? r.replace('y', 'Y') : y === 4 ? r.replace(/b/g, 'j') : r)];
  S.globe = [over(blob(16, 16, [[8, 8, 7.6]], 'b', 'c', 'B'), 3, 3, ['.GG.....', 'GGGg..G.', '.GGG..GG', '..G...Gh', '.......h', '...GG...', '..GGGh..'])];
  /* an ad in four looks: a picture over two lines of words */
  const AD = (k, m) => ['wwwwwwww', ...m.map(r => 'w' + r.replace(/X/g, k) + 'w'), 'wwwwwwww', 'wKKKKKww', 'wKKKwwww', 'wwwwwwww'];
  S.adcard = [AD('r', ['XXXXXX', 'XXyyXX', 'XyyyyX', 'XXyyXX', 'XXXXXX']), AD('b', ['XXXXXX', 'XXXXXX', 'XXwXXX', 'XwwwXX', 'wwwwwX']), AD('h', ['XXXXyX', 'XXXXXX', 'XXgXXX', 'XgggXX', 'gggggX']), AD('v', ['XXXXXX', 'XpXXpX', 'XXXXXX', 'XpXXpX', 'XXXXXX'])];
  S.pennant = ['y', 'r', 'b', 'G', 'm'].map(k => ['n' + k.repeat(5), 'n' + k.repeat(4) + '.', 'n' + k.repeat(3) + '..', 'n' + k.repeat(2) + '...', 'n' + k + '....', 'n.....', 'n.....', 'n.....']);

  /* ---------- things to find: critters and curios placed round a page ---------- */
  const recolor = (rows, map) => rows.map(r => [...r].map(c => map[c] || c).join(''));
  S.snail = [['...ooo....', '..oQQQo.u.', '.oQoooQouu', '.oQoQoQouu', '..oQQQouuu', 'uuuuuuuuuu'], ['...ooo..u.', '..oQQQo.uu', '.oQoooQouu', '.oQoQoQouu', '..oQQQouuu', '.uuuuuuuuuu'], ['...ooo....', '..oQQQo...', '.oQoooQo..', '.oQoQoQo..', '..oQQQo...', '.oooooo...']];
  S.frog = [['..GG..GG..', '.GWKGGWKG.', '.GGGGGGGG.', 'GhhhhhhhhG', 'GGggggggGG', 'GGg.GG.gGG', 'hh..hh..hh'], ['..GG..GG..', '.GWKGGWKG.', '.GGGGGGGG.', 'GhhhhhhhhG', 'GGuuuuuuGG', 'GGg.GG.gGG', 'hh..hh..hh'], ['..GG..GG..', '.GWKGGWKG.', '.GGGGGGGG.', 'GhhhhhhhhG', '.GGggggGG.', 'GG......GG', 'h........h']];
  S.bird = [['....bbb..', '...bbWKb.', '...bbbbby', '.Bbbbbbb.', 'BBbcccbb.', '.BBbccb..', '...y.y...'], ['.........', '....bbb..', '...bbWKb.', '.BbbbbbbY', 'BBbcccbb.', '.BBbccb..', '...y.y...'],
    ['B......B.', 'BB....BB.', '.Bbbbbbby', '..bcccbK.', '.........'], ['.........', '..bbbbbby', '.Bbcccb..', 'BB....BB.', 'B......B.']];
  S.butterfly = [['pp.....pp', 'pmp.K.pmp', 'ppppKpppp', '.pmpKpmp.', '..pp.pp..'], ['.........', '...pKp...', '..pmKmp..', '...pKp...', '.........']];
  S.ladybug = [['..zzz..', '.rrKrr.', 'rzrKrzr', 'rrrKrrr', '.rzKzr.', '..rrr..'], ['..zzz..', 'rr.K.rr', 'rz.K.zr', 'rr.K.rr', '.r.K.r.', '.......']];
  S.bee = [['...cc.cc', '...cccc.', '.yzyzyyK', 'yzyzyyyy', '.yzyzyy.'], ['........', '..cccc..', '.yzyzyyK', 'yzyzyyyy', '.yzyzyy.']];
  const OWL = ['.N......N.', '.NN....NN.', '.NNNNNNNN.', 'NuuuNNuuuN', 'NuKuNNuKuN', 'NuuuooouuN', '.NnnnonnN.', 'NnLnLnLnN.', 'NnnLnLnnN.', '.NnnnnnnN.', '..o....o..'];
  S.owl = [OWL, OWL.map((r, y) => y === 4 ? 'NKKKNNKKKN' : r), OWL.map((r, y) => y === 4 ? 'NuuKNNuuKN' : r)];
  const SQ = ['.QQ........', 'QooQ.....o.', 'QoooQ...oo.', '.Qooo..oooo', '..Qoo.ooKoy', '..Qoo.oooo.', '...QooouLo.', '....QoouLo.', '....QooQo..', '...QQ.QQ...'];
  S.squirrel = [SQ, ['..QQ.......', '.QooQ....o.', 'QoooQ...oo.', ...SQ.slice(3)], [...SQ.slice(0, 9), '..QQ....QQ.']];
  S.duck = [['...WWW....', '..WWKW....', '..WWWWoo..', '...WWW....', '.WWWWWW...', 'WWjWWWWWW.', 'WWWjjWWWW.', '.WWWWWWW..', '...o.o....'], ['...WWW....', '..WWKW....', '..WWWWoo..', '...WWW....', '.WWWWWW...', 'WWjWWWWWW.', 'WWWjjWWWW.', '.WWWWWWW..', '..o...o...'], ['...WWW....', '..WWKWoo..', '..WWWW....', '...WWWoo..', '.WWWWWW...', 'WWjWWWWWW.', 'WWWjjWWWW.', '.WWWWWWW..', '...o.o....']];
  S.chick = [['..yyy..', '.yyKyo.', '.yyyyy.', 'yyuyyyy', 'yyuuyyy', '.yyyyy.', '..o.o..'], ['.......', '..yyy..', '.yyyKy.', 'yyuyyyo', 'yyuuyyy', '.yyyyy.', '..o.o..']];
  S.hedgehog = [['...NeNeNe...', '..NeNeNeNe..', '.NeNeNeNeNL.', 'eNeNeNeNLKLL', '.NeNeNeLLLLz', '..L..L..L...'], ['....NeN.....', '...NeNeN....', '..NeNeNeN...', '..eNeNeNe...', '..NeNeNeN...', '...NeNeN....', '....NeN.....']];
  S.crab = [['.r.......r.', 'rR.......Rr', '.r.K...K.r.', '..rrrrrrr..', '.rrRrrrRrr.', 'r.rrrrrrr.r', '.r.r...r.r.'], ['r.........r', '.rR.....Rr.', '.r.K...K.r.', '..rrrrrrr..', '.rrRrrrRrr.', 'r.rrrrrrr.r', 'r..r...r..r']];
  S.turtle = [['...hhhhh....', '..hGhGhGh...', '.hGhGhGhGh..', 'hGhGhGhGhGgg', 'hhhhhhhhhgKg', '.gg....gg.g.'], ['...hhhhh....', '..hGhGhGh...', '.hGhGhGhGh..', 'hGhGhGhGhG..', 'hhhhhhhhhh..', '............']];
  S.mouse = [['.xx.....', 'xpxx....', '.xxxxx..', '.xxxKxx.', 'Xxxxxxxp', '.x.x..x.'], ['........', '.xx.....', 'xpxx....', '.xxxxx..', 'XxxxKxxp', '.x.x..x.']];
  S.worm = [['..pp..', '.pKp..', '.pppp.', '..pp..', '..pp..', '..pp..'], ['...pp.', '..pKp.', '..ppp.', '..pp..', '.pp...', '..pp..']];
  S.mole = [['..AAAAAA..', '.AAAAAAAA.', '.AKAAAAKA.', '.AAAppAAA.', '.AAAAAAAA.', 'eeAAAAAAee', 'eddeddedde', '.dddddddd.'], ['..........', '..........', '..........', '..........', '..........', '...AAAA...', 'eddeddedde', '.dddddddd.']];
  S.fish = [['o...ooo..', 'oo.ooooo.', 'ooooooKoo', 'oo.ooQoo.', 'o...ooo..'], ['...ooo...', '..ooooo..', '..ooKoo..', '..ooooo..', '...oQo...', '...ooo...', '..o.o.o..']];
  S.puddle = [['..bbbbbbbbbb..', '.bcbbbbcbbbbb.', '..bbbbbbbbbb..']];
  S.slime = [['..........', '...gggg...', '..gWgggg..', '.gWggggGg.', '.gggKggKg.', 'gggggggggG', 'ggggggggGG', '.GGGGGGGG.'], ['..........', '..........', '..........', '..gggggg..', '.gWggggggg', 'gggKgggKgG', 'gggggggggG', 'GGGGGGGGGG']];
  S.ghost = [['..WWWWW..', '.WWWWWWW.', 'WWKWWWKWW', 'WWKWWWKWW', 'WWWWWWWWW', 'WWWWKWWWW', 'WWWWWWWWW', 'WWWWWWWWW', 'WjWWjWWjW', 'j.Wj.jW.j'], ['..WWWWW..', '.WWWWWWW.', 'WWKWWWKWW', 'WWKWWWKWW', 'WWWWWWWWW', 'WWWKKKWWW', 'WWWWWWWWW', 'WWWWWWWWW', 'WWjWWjWWj', '.jW.jW.jW']];
  S.bat = [['...K..K...', '..vvvvv...', '.vvvvvvv..', '.vvvvvvv..', '..vyvyv...', '...vvv....'], ['v........v', 'vv.vvvv.vv', '.vvvyvyvv.', '..vvvvvv..', '..........', '..........'], ['..........', '.v.vvvv.v.', 'vvvvyvyvvv', 'v.vvvvvv.v', '..........', '..........']];
  S.spider = [['.K...K.', 'K.zzz.K', '.zzzzz.', 'KzyzyzK', '.zzzzz.', 'K.....K'], ['K.....K', '.K.zz.K', '.zzzzz.', 'KzyzyzK', '.zzzzz.', '.K...K.']];
  S.firefly = [['..u..', '.uyu.', 'uyYyu', '.uyu.', '..u..'], ['.....', '..z..', '.zYz.', '..z..', '.....']];
  const FOX = ['..o..o.......', '.oooooo......', 'oQooQoooooo..', 'ooowoooooooo.', '.oowwoooooooww', '..oooooooooww.', '...QQQQQQQQ...'];
  S.fox = [FOX, FOX.map((r, y) => y === 2 ? 'oKooKoooooo..' : r)];
  S.dragonfly = [['.cc..cc....', '..cc.cc....', 'bbbbbbbbbKb', '..cc.cc....', '.cc..cc....'], ['...........', '.cccccc....', 'bbbbbbbbbKb', '.cccccc....', '...........']];
  S.chest = [['.nnnnnnnnnn.', 'nNnnnnnnnnNn', 'nnnnnnnnnnnn', 'yyyyyyyyyyyy', 'nnnnnyynnnnn', 'nNnnnKynnnNn', 'nnnnnyynnnnn', 'nnnnnnnnnnnn', 'NNNNNNNNNNNN'],
    ['.NNNNNNNNNN.', 'nnnnnnnnnnnn', 'yuyuyuyuyuyy', 'yyyyyyyyyyyy', 'nnnnnyynnnnn', 'nNnnnKynnnNn', 'nnnnnyynnnnn', 'nnnnnnnnnnnn', 'NNNNNNNNNNNN']];
  S.pot = [['..DDDDD..', '...ddd...', '..ddddd..', '.dLdddddD', 'ddLddddDD', 'ddddddDDD', '.ddddDDD.', '..DDDDD..'], ['.........', '.........', '.........', '..d...D..', '.dd.d.DD.', 'dd.ddd.DD', '.dD..dDD.', '..DDDDD..']];
  const LAMP = ['...K...', '..nnn..', '.nyyyn.', '.yuuuy.', '.yuWuy.', '.yuuuy.', '.nyyyn.', '..nnn..'];
  S.lantern = [LAMP, recolor(LAMP, { y: 'Z', u: 'z', W: 'Z' })];
  const POT = ['ddddddd', '.dDdDd.', '.ddddd.', '..ddd..'];
  S.flowerpot = [['.......', '.......', '.......', '.......', '.......', '..eee..'], ['.......', '.......', '.......', '..g.g..', '...G...', '..eGe..'], ['.......', '...p...', '..pmp..', '.g.G...', '..gG.g.', '..eGe..'], ['..ppp..', '.pmymp.', '.ppmpp.', '..pGp..', '.gGG...', '..eGg..']].map(f => [...f, ...POT]);
  S.gift = [['..y..y..', '...yy...', 'rrryyrrr', 'rrryyrrr', 'yyyyyyyy', 'rrryyrrr', 'rrryyrrr', 'RRRyyRRR'], ['...y....', '..yuy...', '...y....', 'r......r', 'yyyyyyyy', 'rrryyrrr', 'rrryyrrr', 'RRRyyRRR']];
  S.balloon = [['..rrr..', '.rWrrr.', 'rWrrrrr', 'rrrrrrR', 'rrrrrRR', '.rrrRR.', '..rRR..', '...R...', '...x...', '..x....', '...x...', '....x..']];
  S.kite = [['....y....', '...yyr...', '..yyyrr..', '.yyyyrrr.', 'yyyyKrrrr', '.bbbKggg.', '..bbKgg..', '...bKg...', '....K....', '....r....', '...r.....', '....r....', '.....r...'], ['....y....', '...yyr...', '..yyyrr..', '.yyyyrrr.', 'yyyyKrrrr', '.bbbKggg.', '..bbKgg..', '...bKg...', '....K....', '....r....', '.....r...', '....r....', '...r.....']];
  S.bell = [['...KK...', '..yyyy..', '.yuyyyY.', '.yuyyyY.', '.yuyyyY.', 'yyyyyyYY', 'YYYYYYYY', '...yY...']];
  S.crystal = [['...W...', '..cWb..', '.ccWbb.', '.cWcbB.', 'ccWcbBB', '.cWcbB.', '.ccbbB.', '..cbB..', '...B...'], ['W..W..W', '..cWb..', '.ccWbb.', 'WcWcbBW', 'ccWcbBB', '.cWcbB.', '.ccbbB.', '..cbB..', '...B...']];
  const CUP = ['WNNNNNWWW', 'WWWWWWW.W', 'WWWWWWWWW', '.WWWWW...', 'jjjjjjj..'];
  S.teacup = [['..c...c..', '...c.c...', '..c......', ...CUP], ['...c.c...', '..c...c..', '.....c...', ...CUP]];
  const CANDLE = ['wwwww', 'wwwww', 'wjwww', 'wwwww', 'wwwjw', 'jjjjj'];
  S.candle = [['..o..', '.oyo.', '.yuy.', '..y..', ...CANDLE], ['.o...', '.oyo.', '.yuy.', '..y..', ...CANDLE]];
  S.telescope = [['..........yy', '........yyuy', '......yyuyY.', '....yyuyY...', '..yyuyY.....', 'yyuyY.......', '.Yy.n.......', '....n.......', '...n.n......']];
  S.hourglass = [['nnnnnnn', '.wyyyw.', '..wyw..', '...y...', '..w.w..', '.w.y.w.', '.wyyyw.', 'nnnnnnn'], ['nnnnnnn', '.w...w.', '..wyw..', '...y...', '..wyw..', '.wyyyw.', '.wyyyw.', 'nnnnnnn']];
  const PIPS = { 1: [[3, 3]], 2: [[1, 1], [5, 5]], 3: [[1, 1], [3, 3], [5, 5]], 4: [[1, 1], [5, 1], [1, 5], [5, 5]], 5: [[1, 1], [5, 1], [3, 3], [1, 5], [5, 5]], 6: [[1, 1], [5, 1], [1, 3], [5, 3], [1, 5], [5, 5]] };
  S.dice = [1, 2, 3, 4, 5, 6].map(n => grid(7, 7, (x, y) => PIPS[n].some(([a, b]) => a === x && b === y) ? 'K' : x === 6 || y === 6 ? 'j' : 'W'));
  S.pinwheel = [0, 1, 2, 3].map(f => [...grid(9, 9, (x, y) => { const dx = x - 4, dy = y - 4, r = Math.hypot(dx, dy); if (r > 4.6) return null; if (r < 1) return 'y'; const a = (Math.atan2(dy, dx) / (Math.PI * 2) + 1 + f / 16) % 1, q = Math.floor(a * 4); return (a * 4) % 1 < .62 ? 'rbGy'[q] : null; }), '....n....', '....n....', '....n....', '....n....']);
  const LOGS = ['.x.NnnnnN.x.', 'xNnnnNNnnnNx', '.NNNNNNNNNN.'];
  S.campfire = [['.....o......', '....oo......', '...oyo.o....', '...oyuyoo...', '..ooyuuyo...', '...oyuyo....', ...LOGS], ['......o.....', '.....oo.....', '...o.oyo....', '...ooyuyo...', '...oyuuyoo..', '....oyuyo...', ...LOGS]];
  S.map = [['............', '............', '.LLLLLLLLLL.', 'LuuuuuuuuuuL', 'LuuuuuuuuuuL', '.LLLLLLLLLL.', '............', '............'], ['LLLLLLLLLLLL', 'LuuGGuuubbuL', 'LuGGGuuubbbL', 'LuuKuKuuubuL', 'LuuuuuKuuuuL', 'LuuuuuuKrurL', 'LuuuuuuuuruL', 'LLLLLLLLrurL'].map((r, y) => y === 7 ? 'LLLLLLLLLLLL' : r)];
  S.boat = [['....W....', '...WjW...', 'WWWWWWWWW', '.WjWjWjW.', '..WWWWW..']];
  S.gull = [['x.......x', '.xW...Wx.', '..WWKWW..', '...WWy...'], ['.........', '.xWWKWWx.', 'x..WWy..x', '.........']];
  /* the rest of a thing's life: a candle blown out, a fire doused, a cup poured */
  S.candle.push(['.....', '..c..', '.c...', '..K..', 'wwwww', 'wwwww', 'wjwww', 'wwwww', 'wwwjw', 'jjjjj']);
  S.campfire.push(['....c.......', '.....c......', '....c..c....', '.......c....', '............', '.....xx.....', '.x.NnnnnN.x.', 'xNnnnNNnnnNx', '.NNNNNNNNNN.']);
  S.teacup.push(['.........', '.........', '.........', 'WjjjjjWWW', 'WWWWWWW.W', 'WWWWWWWWW', '.WWWWW...', 'jjjjjjj..']);
  /* what a thing feels, over its head: surprise, a question, sleep, a song, a sweat */
  S.emote = [['rr', 'rr', 'rr', 'rr', '..', 'rr'], ['.bbb.', 'b...b', '...b.', '..b..', '.....', '..b..'], ['bbbb.', '..b..', '.b...', 'bbbb.', '...bb', '....b', '...bb'], ['..vvv', '..v.v', '..v.v', 'vvv.v', 'vvv..', 'vvv..'], ['.s.', 'scs', 'sss', '.s.']];
  /* a puff of dust or smoke, a drop of water, a hint pointing up or down the page */
  S.puff = [['.ww.', 'wwww', 'wwww', '.ww.'], ['w..w', '.ww.', '.ww.', 'w..w'], ['w...w', '.....', '.....', 'w...w']];
  S.drop = [['..s..', '.sss.', 'scsss', 'sssss', '.sss.']];
  S.arrow = [['..y..', '.yyy.', 'yyyyy', '.uyy.', '.uyy.', '.uyy.'], ['.uyy.', '.uyy.', '.uyy.', 'yyyyy', '.yyy.', '..y..']];

  /* ---------- scene pieces: a lighthouse and the sea, boats, a village, a pavilion ---------- */
  S.lighthouse = [grid(16, 44, (x, y) => {
    if (y <= 2) return x >= 5 && x <= 10 ? (y === 0 && (x < 7 || x > 8) ? null : 'z') : null;
    if (y <= 3) return x >= 4 && x <= 11 ? 'Z' : null;
    if (y <= 8) return x >= 5 && x <= 10 ? (x === 5 || x === 10 ? 'z' : y === 5 || y === 6 ? 'W' : 'y') : null;
    if (y === 9) return x >= 2 && x <= 13 ? 'z' : null;
    if (y === 10) return x >= 3 && x <= 12 ? (x % 2 ? 'Z' : null) : null;
    const half = 3 + Math.floor((y - 11) / 9), l = 8 - half - 1, r = 7 + half + 1; if (x < l || x > r) return null;
    if (y >= 37 && x >= 6 && x <= 9) return y === 37 ? 'z' : 'n';
    const band = Math.floor((y - 11) / 7) % 2 ? 'r' : 'W'; return x === r ? (band === 'r' ? 'R' : 'j') : x === l ? (band === 'r' ? 'r' : 'W') : band;
  })];
  S.sailboat = [['.....r......', '.....rW.....', '.....rWW....', '.....rWWW...', '.....rWWWW..', '.....rWWWWW.', '.....rjjjjj.', '.....n......', 'nnnnnnnnnnnn', '.NnNnNnNnNn.', '..NNNNNNNN..'], ['.....r......', '.....rW.....', '.....rWW....', '.....rWWW...', '.....rWWWW..', '.....rWWWWW.', '.....rjjjjj.', '.....n......', '.nnnnnnnnnnn', '.NnNnNnNnNnn', '..NNNNNNNN..']];
  S.crate = [['nnnnnnnn', 'nGhnGhNn', 'nnnnnnnn', 'nNnnnnNn', 'nnNnnNnn', 'nNnnnnNn', 'NNNNNNNN']];
  S.lamppost = [['.yyy.', 'yuWuy', '.yyy.', '..z..', '..z..', '..z..', '..z..', '..z..', '..z..', '..z..', '..z..', '..z..', '..z..', '.zzz.', 'zzzzz']];
  S.bench = [['nnnnnnnnnnnn', 'NNNNNNNNNNNN', 'nnnnnnnnnnnn', '.z........z.', '.z........z.']];
  S.bike = [['....z.......', '...zzzzz.zz.', '..z..z.zz...', '.xxx.zzz.xxx', 'x.z.x...x.zx', 'x...x...x..x', '.xxx.....xxx']];
  S.board = [['nnnnnnnnnnnn', 'nwwjwwwwjwwn', 'nwjjjwwujjwn', 'nwwwwwwwwwwn', 'nwujjwwjjjwn', 'nwwwwwwwwwwn', 'nnnnnnnnnnnn', '.N........N.', '.N........N.', '.N........N.']];
  S.cottage = [rects(20, 17, [[2, 6, 17, 16, 'w'], [16, 6, 17, 16, 'j'], [4, 9, 7, 12, 'c'], [12, 9, 15, 12, 'c'], [8, 10, 11, 16, 'n'], [10, 13, 10, 13, 'y'],
    ...Array.from({ length: 6 }, (_, i) => [9 - i * 2, i, 10 + i * 2, i, i % 2 ? 'R' : 'r']), [13, 0, 14, 3, 'x']])];
  S.chhatri = [rects(24, 18, [[11, 0, 12, 0, 'y'], [11, 1, 12, 1, 'Y'], [5, 2, 18, 6, (x, y) => (x - 11.5) ** 2 / 42 + (y - 6.5) ** 2 / 20 <= 1 ? (x > 14 || y === 6 ? 'j' : 'W') : null], [3, 6, 20, 6, 'w'], [2, 6, 21, 6, 'j'],
    [3, 7, 4, 14, 'W'], [10, 7, 10, 14, 'W'], [13, 7, 13, 14, 'W'], [19, 7, 20, 14, 'W'], [5, 7, 9, 8, (x) => x % 2 ? 'W' : null], [14, 7, 18, 8, (x) => x % 2 ? null : 'W'], [1, 15, 22, 15, 'j'], [0, 16, 23, 17, 'w']])];
  S.rowboat = [['....n.....', 'NNNNNNNNNN', '.nnnnnnnn.', '..NNNNNN..']];
  S.airship = [['...rrrrr...', '..rWryyrr..', '.rWryyyrrr.', 'rrWryyyrrrR', 'rrryyyyrrRR', 'rrryyyyrrRR', '.rrryyrrRR.', '..rrryyRR..', '...rryRR...', '....x.x....', '....x.x....', '...nnnnn...', '...nNNNn...']];
  S.windmill = [0, 1].map(f => [...grid(15, 15, (x, y) => { const dx = x - 7, dy = y - 7, r = Math.hypot(dx, dy); if (r < 1.2) return 'n'; if (r > 7.2) return null; const a = (Math.atan2(dy, dx) / (Math.PI * 2) + 1 + f / 8) % 1, k = (a * 4) % 1; return k < .16 ? 'n' : k < .4 ? 'W' : null; }),
    ...['.....wwwww.....', '.....wjwww.....', '....wwwwwww....', '....wwnnwww....', '....wwnnwww....', '...wwwnnwwww...'].map(r => r)]);

  /* ---------- the explorer: built from parts so frames stay consistent ---------- */
  const HEAD = ['......wwww......', '.....wwwwww.....', '....bbbbbbbb....', '...bbbbbbbbbb...', '..bbBbbbbbbbbb..', '..BBBBBBBBBBBB..', '..aaAllllllaaa..', '.aaAllllllllaaa.', '.aallKllllKllaa.', '.aallKllllKllaa.', '.aalpllllllplaa.', '..aallllRllllaa.', '...LLllllllLL...'];
  const LOOK = ['......wwww......', '.....wwwwww.....', '....bbbbbbbb....', '...bbbbbbbbbb...', '..bbBbbbbbbbbb..', '..BBBBBBBBBBBB..', '..aaaAllllllla..', '.aaaAlllllllll..', '.aaalllKllllKl..', '.aaalllKllllKl..', '.aaallpllllllp..', '..aaallllllRll..', '...aLLlllllLL...'];
  const blink = h => h.map((r, i) => i === 8 ? r.replace(/K/g, 'l') : r);
  const BODY = ['...yyyyyyyyyy...', '..bYyyyyyyyyyYb.', '.bbbbbbbbbbbbbbb', '.bbbBbbbbbbBbbb.', '.lbbbbbbbbbbbbl.', '..BBBBBBBBBBBB..'];
  const WAVE = ['...yyyyyyyyyy.l.', '..bYyyyyyyyyyYb.', '.bbbbbbbbbbbbbb.', '.bbbBbbbbbbBbb..', '.lbbbbbbbbbbbb..', '..BBBBBBBBBBBB..'];
  const UP = ['.l.yyyyyyyyyy.l.', '.bbYyyyyyyyyYbb.', '..bbbbbbbbbbbb..', '..bbBbbbbbbBbb..', '..bbbbbbbbbbbb..', '..BBBBBBBBBBBB..'];
  const LEGS = {
    stand: ['...kkkkkkkkkk...', '...kkkk..kkkk...', '...NNNN..NNNN...'],
    a: ['...kkkkkkkkkk...', '..kkkk....kkk...', '..NNNN....NNN...'],
    b: ['...kkkkkkkkkk...', '...kkk....kkkk..', '...NNN....NNNN..'],
    tuck: ['...kkkkkkkkkk...', '....NNNN.NNNN...', '................'],
  };
  const kid = (head, body, legs, up = 0) => { const f = [...head, ...body, ...legs]; return up ? [...f.slice(up), ...blank(16, up)] : f; };
  S.kid = [
    kid(HEAD, BODY, LEGS.stand), kid(blink(HEAD), BODY, LEGS.stand),            // 0 idle, 1 blink
    kid(LOOK, BODY, LEGS.a), kid(LOOK, BODY, LEGS.stand, 1), kid(LOOK, BODY, LEGS.b), kid(LOOK, BODY, LEGS.stand, 1), // 2-5 walk
    kid(HEAD, UP, LEGS.tuck),                                                  // 6 jump
    over(kid(HEAD, WAVE, LEGS.stand), 11, 14, ['l', 'l']),                     // 7 wave
    kid(blink(HEAD), BODY, LEGS.stand),                                        // 8 sleepy
  ];
  /* ---------- the cat: black, amber eyes ---------- */
  S.cat = [
    ['..........z...z.', '..........zz.zz.', '.z.......zzzzzzz', 'z........zqKzqKz', 'z........zzzzzzz', '.z.......zzzzzz.', '..zzzzzzzzzzzzz.', '..zZZZZZZZZzzzz.', '..zzzzzzzzzzzz..', '..zz.zz...zz.zz.', '..zz.zz...zz.zz.'],
    ['..........z...z.', '..........zz.zz.', '.z.......zzzzzzz', 'z........zqKzqKz', 'z........zzzzzzz', '.z.......zzzzzz.', '..zzzzzzzzzzzzz.', '..zZZZZZZZZzzzz.', '..zzzzzzzzzzzz..', '..zz..z....z..z.', '.zz...z...zz..z.'],
    ['..........z...z.', '..........zz.zz.', 'z........zzzzzzz', '.z.......zqKzqKz', '.z.......zzzzzzz', '..z......zzzzzz.', '..zzzzzzzzzzzzz.', '..zZZZZZZZZzzzz.', '..zzzzzzzzzzzz..', '...z.zz...z.zz..', '...z..zz..z..zz.'],
    ['.........z...z..', '.........zz.zz..', '........zzzzzzz.', '........zqKzqKz.', '........zzzzzzz.', '.........zzzzz..', '........zzzzzz..', '.......zzZZzzz..', '......zzzzzzzz..', 'zzzzzzzzzzzzzz..', '.zzzzzzz.zz.zz..'],
    ['................', '................', '................', '................', '...........z..z.', '..........zzzzz.', '...zzzzzzzzzzzzz', '..zZZZZZZZzQQzQQ', '..zzzzzzzzzzzzz.', '.zzzzzzzzzzzzz..', 'zzzz............'],
  ];
  S.cat = S.cat.map(f => f.map(r => r.padEnd(16, '.').slice(0, 16)));

  /* ---------- rendering ---------- */
  const cache = new Map();
  function canvas(name, frame = 0, opt = {}) {
    const fr = (S[name] || [])[frame % (S[name] || [1]).length]; if (!fr) return null;
    const night = !!opt.night, line = opt.outline === false ? null : (opt.outline || PAL.K), key = name + frame + night + line;
    if (cache.has(key)) return cache.get(key);
    const c = render(fr, opt); cache.set(key, c); return c;
  }
  /* any rows, uncached - for benches */
  function render(fr, opt = {}) {
    const night = !!opt.night, line = opt.outline === false ? null : (opt.outline || PAL.K);
    const h = fr.length, w = Math.max(...fr.map(r => r.length)), pad = line ? 1 : 0;
    const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2;
    const x = c.getContext('2d'), img = x.createImageData(c.width, c.height), on = (i, j) => fr[j] && fr[j][i] && fr[j][i] !== '.';
    const put = (i, j, hex) => { const o = (j * c.width + i) * 4, n = parseInt(hex.slice(1), 16); img.data[o] = n >> 16; img.data[o + 1] = n >> 8 & 255; img.data[o + 2] = n & 255; img.data[o + 3] = 255; };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const ch = fr[j][i]; if (ch && ch !== '.') put(i + pad, j + pad, (night && NIGHT[ch]) || PAL[ch] || '#ff00ff'); }
    if (line) for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (!on(i, j) && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) put(i + pad, j + pad, line);
    x.putImageData(img, 0, 0); return c;
  }
  function draw(ctx, name, frame, x, y, scale = 1, opt = {}) {
    const c = canvas(name, frame, opt); if (!c) return;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (opt.flip) { ctx.translate(x + c.width * scale, y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, c.width * scale, c.height * scale); }
    else ctx.drawImage(c, x, y, c.width * scale, c.height * scale);
    ctx.restore();
  }
  const size = (name, frame = 0) => { const fr = S[name] && S[name][frame]; return fr ? { w: Math.max(...fr.map(r => r.length)) + 2, h: fr.length + 2 } : { w: 0, h: 0 }; };
  G.PixelSprites = { PAL, NIGHT, S, canvas, render, draw, size, flipH, names: () => Object.keys(S) };
})(window);
