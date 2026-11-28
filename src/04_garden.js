// ---------- garden theme art: tiles, props, parallax ----------
const GP = {
  grassHi: '#c3ef8e', grass1: '#93d86c', grass2: '#73c057', grass3: '#55a046', grassDk: '#3f8540',
  dirt0: '#b07a52', dirt1: '#9c6844', dirt2: '#865738', dirt3: '#71482f', dirtEdge: '#5a3826', dirtDeep: '#4a2e20',
  pebble: '#c99a6c', stone: '#b8afa2', stoneHi: '#d8d1c6', stoneDk: '#8e8577',
  out: '#2a2430',
};

const Art = {};

// ---- ground autotile: flat colours, like the man ----
const GF = { grassTop: '#9ddc6e', grass: '#76c158', grassEdge: '#5ba547', dirt: '#b98058', dirtDot: '#a46f4b', dirtEdge: '#8e5d3e' };
Art.drawGround = function (x, L, tx, ty) {
  if (Art.theme === 'office') return Art.officeGround(x, L, tx, ty);
  if (Art.theme === 'winter') return Art.winterGround(x, L, tx, ty);
  if (Art.theme === 'clock') return Art.clockGround(x, L, tx, ty);
  const X = tx * TILE, Y = ty * TILE;
  const S = (a, b) => L.isGroundArt(tx + a, ty + b);
  const n = S(0, -1), s = S(0, 1), w = S(-1, 0), e = S(1, 0);
  const R = (i, j, w2, h2, col) => { x.fillStyle = col; x.fillRect(X + i, Y + j, w2, h2); };
  R(0, 0, TILE, TILE, GF.dirt);
  // a few quiet dots on a regular grid
  if (hash2(tx, ty, 3) < 0.45) R(2 + ((tx * 5 + ty * 3) % 6), 4 + ((tx * 3 + ty * 7) % 5), 2, 1, GF.dirtDot);
  if (!w) R(0, 0, 1, TILE, GF.dirtEdge);
  if (!e) R(TILE - 1, 0, 1, TILE, GF.dirtEdge);
  if (!s) R(0, TILE - 1, TILE, 1, GF.dirtEdge);
  if (!n) {
    R(0, 0, TILE, 4, GF.grass);
    R(0, 0, TILE, 1, GF.grassTop);
    R(0, 4, TILE, 1, GF.grassEdge);
    if (!w) { x.clearRect(X, Y, 1, 1); R(0, 1, 1, 4, GF.grassEdge); }
    if (!e) { x.clearRect(X + TILE - 1, Y, 1, 1); R(TILE - 1, 1, 1, 4, GF.grassEdge); }
  }
  if (!s && L.def.ceilGrass && n) {
    R(0, TILE - 4, TILE, 4, GF.grass);
    R(0, TILE - 1, TILE, 1, GF.grassTop);
    R(0, TILE - 5, TILE, 1, GF.grassEdge);
  }
};

// one-way wooden plank
Art.drawPlank = function (x, L, tx, ty) {
  if (Art.theme === 'office') return Art.officePlank(x, L, tx, ty);
  if (Art.theme === 'winter') return Art.winterPlank(x, L, tx, ty);
  if (Art.theme === 'clock') return Art.clockPlank(x, L, tx, ty);
  const X = tx * TILE, Y = ty * TILE;
  const w = L.char(tx - 1, ty) === '=', e = L.char(tx + 1, ty) === '=';
  const P = (i, j, c) => { x.fillStyle = c; x.fillRect(X + i, Y + j, 1, 1); };
  for (let i = 0; i < TILE; i++) {
    if ((!w && i === 0) || (!e && i === 11)) { for (let j = 1; j < 5; j++) P(i, j, '#6b4429'); continue; }
    P(i, 0, '#6b4429');
    P(i, 1, '#e6b47a');
    P(i, 2, hash2(X + i, 0, 40) < 0.2 ? '#c98f58' : '#d6a066');
    P(i, 3, '#b8804c');
    P(i, 4, '#8f5d36');
    P(i, 5, '#6b4429');
  }
  if (!w) { P(1, 0, '#6b4429'); P(0, 0, 'rgba(0,0,0,0)'); x.clearRect(X, Y, 1, 1); x.clearRect(X, Y + 5, 1, 1); }
  if (!e) { x.clearRect(X + 11, Y, 1, 1); x.clearRect(X + 11, Y + 5, 1, 1); }
  // seam + nails
  if ((tx % 2) === 0) { P(0, 2, '#8f5d36'); P(0, 3, '#8f5d36'); }
  P(3, 2, '#5b4a3f'); P(8, 2, '#5b4a3f');
  // supports at the ends
  if (!w) { for (let j = 6; j < 9; j++) { P(2, j, '#6b4429'); P(3, j, '#8f5d36'); } P(2, 9, '#6b4429'); }
  if (!e) { for (let j = 6; j < 9; j++) { P(8, j, '#8f5d36'); P(9, j, '#6b4429'); } P(9, 9, '#6b4429'); }
};

// thorns, oriented away from the solid they grow on: three flat grey spikes
Art.thorn = {};
(function () {
  const [c, x] = mk(12, 12);
  for (let k = 0; k < 3; k++) {
    const x0 = k * 4;
    for (let r = 0; r < 7; r++) {
      const hw = Math.floor((r + 1) / 2); // half width grows downward
      for (let i = -hw; i <= hw; i++) {
        const X = x0 + 2 + i; if (X < x0 || X > x0 + 3) continue;
        x.fillStyle = i <= 0 ? '#d9dde0' : '#a9b0b5';
        x.fillRect(X, 5 + r, 1, 1);
      }
    }
  }
  Art.thorn.up = c;
  Art.thorn.down = flipCanvas(c, false, true);
  Art.thorn.right = rotCanvas(c, 1);
  Art.thorn.left = rotCanvas(c, 3);
})();

// crumbling stone block
Art.crumble = (function () {
  const pal = { o: '#4a3f3c', L: '#efe6d6', l: '#d9cdb9', m: '#c2b39c', d: '#9f8f78', D: '#7c6d5b', g: '#7fc15d', G: '#5aa046' };
  const base = [
    'GgggGgggGgGg',
    'lLLLLlLLLLLm',
    'lLllllmlllmd',
    'lllmlldlllmd',
    'mmmmmdDmmmmd',
    'ddDDDDDdDDDD',
    'lLLLmlLLLLLm',
    'llllmdlllllm',
    'lllmmdllmlmd',
    'mmmmmdmmmmmd',
    'mdDDDdDDDDDD',
    'DDDDDDDDDDDD',
  ];
  const a = spriteFromMap(base, pal);
  const cracked = base.map((r, j) => r.split('').map((ch, i) => ((i === 5 || i === 6) && j > 0 && j < 10 && (j + i) % 2 ? 'D' : (i === 8 && j > 5 && j < 10 ? 'D' : ch))).join(''));
  return [a, spriteFromMap(cracked, pal)];
})();

// glass block (invisible tiles once revealed)
Art.glass = (function () {
  const [c, x] = mk(12, 12);
  x.fillStyle = 'rgba(200,240,255,0.35)'; x.fillRect(0, 0, 12, 12);
  x.fillStyle = 'rgba(235,252,255,0.9)'; x.fillRect(0, 0, 12, 1); x.fillRect(0, 0, 1, 12);
  x.fillStyle = 'rgba(120,180,200,0.8)'; x.fillRect(0, 11, 12, 1); x.fillRect(11, 0, 1, 12);
  x.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 4; i++) x.fillRect(3 + i, 7 - i, 1, 1);
  x.fillRect(6, 8, 1, 1); x.fillRect(7, 7, 1, 1);
  return c;
})();

// door (goal)
Art.door = (function () {
  const pal = {
    o: '#2a2430', S: '#e3dbcd', s: '#c6bba9', t: '#a39886', T: '#857a69',
    W: '#a8673f', w: '#8b5133', v: '#6e3d27', K: '#f6cf62', k: '#c99838', I: '#3f3d48', i: '#5d5b68',
    L: '#77b45c', l: '#4f8d45',
  };
  const closed = [
    '.....SSSSSSSS.....',
    '...SSssssssssSS...',
    '..SssWWWWWWWWssS..',
    '.SsWWwWWwWWwWWWsT.',
    '.SsWwwWwwWwwWwWsT.',
    'SsWWwWWwWWwWWwWWsT',
    'SsWWwWWwWWwWWwWWsT',
    'SsIIiIIiIIiIIiIIsT',
    'SsWWwWWwWWwWWwWWsT',
    'SsWWwWWwWWwWWwWWsT',
    'SsWWwWWwWWwWWwWWsT',
    'SsWWwWWwWWwWWwWWsT',
    'SsWWwWWwWWwWKkWWsT',
    'SsWWwWWwWWwWkkWWsT',
    'SsWWwWWwWWwWWwWWsT',
    'SsWWwWWwWWwWWwWWsT',
    'SsWWwWWwWWwWWwWWsT',
    'SsIIiIIiIIiIIiIIsT',
    'SsWWwWWwWWwWWwWWsT',
    'SsWWwWWwWWwWWwWWsT',
    'SsvvvvvvvvvvvvvvsT',
    'StttttttttttttttTT',
  ];
  const open = closed.map((r, j) => {
    if (j < 2 || j > 20) return r;
    return r.split('').map((ch, i) => ('WwvIiKk'.includes(ch) ? (i < 4 && j > 2 ? (ch === 'I' ? 'I' : 'w') : 'Y') : ch)).join('');
  });
  const pal2 = Object.assign({}, pal, { Y: '#ffe7a3' });
  const ivy = (cv) => {
    const x = cv.getContext('2d');
    const leaves = [[1, 6], [0, 8], [1, 9], [2, 11], [0, 13], [3, 2], [5, 0], [4, 1], [16, 4], [17, 7], [15, 2]];
    leaves.forEach(([i, j], k) => { x.fillStyle = k % 2 ? pal.L : pal.l; x.fillRect(i, j, 1, 1); x.fillRect(i + 1, j, 1, 1); });
    return cv;
  };
  return { closed: outline(spriteFromMap(closed, pal), '#2a2430'), open: outline(spriteFromMap(open, pal2), '#2a2430') };
})();

// checkpoint lantern on a post
Art.lantern = (function () {
  const mkL = lit => {
    const pal = { o: '#2e2834', f: '#4a4250', F: '#6c6474', g: lit ? '#ffe08a' : '#8e9aa3', G: lit ? '#fff4c8' : '#b6c2c8', w: '#7b5236', W: '#9a6a46', r: '#c9584a' };
    return outline(spriteFromMap([
      '..ff..',
      '.fFFf.',
      'ffffff',
      'fGggGf',
      'fgGggf',
      'fggggf',
      'fgggGf',
      'ffffff',
      '..wW..',
      '..wW..',
      '..wW..',
      '..wW..',
      '..wW..',
      '..wW..',
      '..wW..',
      '.wwWW.',
    ], pal), '#2a2430');
  };
  return { off: mkL(false), on: mkL(true) };
})();

Art.feather = outline(spriteFromMap([
  '....ww',
  '...wWw',
  '..wWWw',
  '..wWwl',
  '.wWWwl',
  '.wWwl.',
  'wWWwl.',
  'wWwl..',
  'wwl...',
  '.q....',
  'q.....',
], { w: '#ffffff', W: '#e8eef6', l: '#c4d0de', q: '#9aa6b4' }), '#3a3346');

Art.fuel = outline(spriteFromMap([
  '.kk...',
  '.kk...',
  'RRRRR.',
  'RrrrRR',
  'RyyyRR',
  'RyYyRR',
  'RyyyRR',
  'RrrrRR',
  'RRRRR.',
], { k: '#4a4f57', R: '#e0663f', r: '#f08a5a', y: '#f7d56b', Y: '#fff4c8' }), '#3a2630');

Art.pad = (function () {
  const up = outline(spriteFromMap([
    '.....aa.....',
    '....aAAa....',
    '...aAAAAa...',
    '..pPPPPPPp..',
    '.pPPQQQQPPp.',
    'pppppppppppp',
  ], { a: '#f4f0ff', A: '#ffffff', p: '#6b56b8', P: '#9a86e6', Q: '#c9bdfb' }), '#2e2448');
  return { up, down: flipCanvas(up, false, true) };
})();

// the "it" for the red-light game: a scarecrow
Art.scarecrow = (function () {
  const pal = {
    h: '#e8c46c', H: '#c99d48', b: '#b8433c', s: '#f1d9ae', S: '#d9b98a', e: '#2a2430', E: '#ff5a4f',
    r: '#c95b4c', R: '#a6463a', q: '#e88d74', w: '#7b5236', W: '#9a6a46', y: '#f0d27a',
  };
  const back = [
    '.......hhhh.......',
    '......hHHHHh......',
    '.....hHHHHHHh.....',
    '.....bbbbbbbb.....',
    '..hhhHHHHHHHHhhh..',
    '.hHHHHHHHHHHHHHHh.',
    '.....SSSSSSSS.....',
    '.....SSSSSSSS.....',
    '.....SSSSSSSS.....',
    '......SSSSSS......',
    'y.rrrrrrrrrrrrrr.y',
    'yrrRrrRrrRrrRrrRry',
    '.rqrrqrrqrrqrrqrr.',
    '..y..rrRrrRrr..y..',
    '.....rqrrqrrq.....',
    '.....rrRrrRrr.....',
    '.....rqrrqrrq.....',
    '......yy.yy.......',
    '........wW........',
    '........wW........',
    '........wW........',
    '........wW........',
    '........wW........',
    '........wW........',
    '.......wwWW.......',
  ];
  const front = back.map((r, j) => {
    if (j === 6) return '.....sssssss......'.padEnd(18, '.');
    if (j === 7) return '.....sEssEss......';
    if (j === 8) return '.....sssssss......';
    if (j === 9) return '......seees.......';
    return r;
  });
  return { back: outline(spriteFromMap(back, pal), '#2a2430'), front: outline(spriteFromMap(front, pal), '#2a2430') };
})();

Art.bee = [0, 1].map(f => outline(spriteFromMap(f ? [
  '.ww..',
  '.ww..',
  'yKyKe',
  'yKyKy',
] : [
  '.....',
  'ww...',
  'yKyKe',
  'yKyKy',
], { y: '#f5c542', K: '#2a2430', e: '#2a2430', w: '#ffffff' }), '#2a2430'));

// ---- grass tufts / flowers that sway (drawn per frame) ----
Art.decorFor = function (L) {
  if (Art.theme === 'office') return Art.officeDecor(L);
  if (Art.theme === 'winter') return Art.winterDecor(L);
  if (Art.theme === 'clock') return Art.clockDecor(L);
  const list = [];
  const cols = [['#ff8fab', '#ffd1dc'], ['#ffd166', '#fff1b8'], ['#ffffff', '#ffe9a8']];
  for (let ty = 0; ty < L.h; ty++)
    for (let tx = 0; tx < L.w; tx++) {
      if (!L.isGroundArt(tx, ty) || L.isGroundArt(tx, ty - 1) || L.char(tx, ty - 1) !== '.') continue;
      if (hash2(tx, ty, 50) < 0.16)
        list.push({ type: 'flower', x: tx * TILE + 3 + Math.floor(hash2(tx, ty, 70) * 6), y: ty * TILE, h: 3 + Math.floor(hash2(tx, ty, 71) * 3), c: cols[Math.floor(hash2(tx, ty, 72) * cols.length)], ph: hash2(tx, ty, 73) * TAU, front: false });
    }
  return list;
};
Art.drawDecor = function (ctx, d, t, wind) {
  if (d.type === 'plant' || d.type === 'bin') return Art.drawOfficeDecor(ctx, d);
  if (d.type === 'pile' || d.type === 'post') return Art.drawWinterDecor(ctx, d);
  if (d.type === 'cog') return Art.drawClockDecor(ctx, d, t);
  const sway = Math.sin(t * 2 + d.ph) * 0.6 - wind * 2.2;
  if (d.type === 'tuft') {
    for (let j = 0; j < d.h; j++) {
      const k = j / d.h;
      const ox = Math.round(sway * k * k * 1.6);
      ctx.fillStyle = j === d.h - 1 ? GP.grassHi : j > d.h / 2 ? GP.grass1 : GP.grass2;
      ctx.fillRect(d.x + ox, d.y - 1 - j, 1, 1);
    }
    ctx.fillStyle = GP.grass2;
    ctx.fillRect(d.x - 1 + Math.round(sway * 0.3), d.y - 1, 1, 1);
  } else if (d.type === 'flower') {
    const ox = Math.round(sway * 0.8), fy = d.y - d.h - 2;
    ctx.fillStyle = GF.grassEdge; ctx.fillRect(d.x, d.y - d.h - 1, 1, d.h + 1);
    ctx.fillStyle = d.c[0];
    ctx.fillRect(d.x + ox - 1, fy, 3, 1); ctx.fillRect(d.x + ox, fy - 1, 1, 3);
    ctx.fillStyle = d.c[1]; ctx.fillRect(d.x + ox, fy, 1, 1);
  } else if (d.type === 'mush') {
    ctx.fillStyle = '#f2e6d0'; ctx.fillRect(d.x + 1, d.y - 3, 1, 3);
    ctx.fillStyle = '#e2604f'; ctx.fillRect(d.x, d.y - 4, 3, 1); ctx.fillRect(d.x - 1, d.y - 3, 5, 1);
    ctx.fillStyle = '#fff'; ctx.fillRect(d.x, d.y - 4, 1, 1);
  }
};

// ---- parallax background ----
const BG = { W: 640 };
(function buildBG() {
  // sky: four flat bands, no dithering
  {
    const [c, x] = mk(VW, VH);
    const bands = [['#8fcfe6', 0], ['#a6d9ea', 70], ['#bfe4ee', 120], ['#d7eef1', 160]];
    bands.forEach(([col, y], i) => { x.fillStyle = col; x.fillRect(0, y, VW, VH - y); });
    BG.sky = c;
  }
  const disc = (x, cx, cy, r, col) => { x.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); x.fillRect(cx - w, cy + j, w * 2 + 1, 1); } };
  const wrapDisc = (x, cx, cy, r, col) => { disc(x, cx, cy, r, col); if (cx - r < 0) disc(x, cx + BG.W, cy, r, col); if (cx + r >= BG.W) disc(x, cx - BG.W, cy, r, col); };
  const ridge = (X, parts) => parts.reduce((s, [a, f, p]) => s + a * Math.sin((X / BG.W) * TAU * f + p), 0);
  { const [c, x] = mk(40, 40); disc(x, 20, 20, 15, '#f6f0c8'); disc(x, 20, 20, 12, '#fffbe3'); BG.sun = c; }
  // clouds: flat white, one shade row underneath
  {
    const [c, x] = mk(BG.W, 120);
    const R = new Rng(7);
    for (let k = 0; k < 5; k++) {
      const cx = Math.floor(k * (BG.W / 5) + R.range(0, 60)), cy = Math.floor(R.range(26, 86));
      const puffs = [[cx - 12, cy + 2, 7], [cx, cy - 3, 10], [cx + 13, cy + 1, 8], [cx + 4, cy + 3, 7]];
      puffs.forEach(([px, py, r]) => wrapDisc(x, px, py + 2, r, '#e4eef2'));
      puffs.forEach(([px, py, r]) => wrapDisc(x, px, py, r, '#ffffff'));
    }
    BG.clouds = c;
  }
  // far hills
  {
    const [c, x] = mk(BG.W, 140);
    x.fillStyle = '#b9dfd0';
    for (let X = 0; X < BG.W; X++) { const h = Math.round(62 + ridge(X, [[12, 2, 0.4], [6, 5, 1.7]])); x.fillRect(X, h, 1, 140); }
    BG.far = c;
  }
  // near hills
  {
    const [c, x] = mk(BG.W, 140);
    x.fillStyle = '#9dd0b0';
    for (let X = 0; X < BG.W; X++) { const h = Math.round(84 + ridge(X, [[9, 3, 2.1], [4, 7, 0.3]])); x.fillRect(X, h, 1, 140); }
    BG.mid = c;
  }
  // lollipop trees, two flat greens
  {
    const [c, x] = mk(BG.W, 160);
    const R = new Rng(23);
    const base = 122;
    for (let X = 30; X < BG.W; X += R.int(80, 130)) {
      const r = R.int(13, 18);
      x.fillStyle = '#7d6555'; x.fillRect(X - 2, base - 26, 4, 40);
      wrapDisc(x, X, base - 26 - r + 4, r, '#5fae78');
      wrapDisc(x, X - Math.round(r * 0.25), base - 26 - r + 1, Math.round(r * 0.55), '#73bf87');
    }
    x.fillStyle = '#6cb886';
    for (let X = 0; X < BG.W; X++) { const h = base + Math.round(ridge(X, [[2, 4, 0.5]])); x.fillRect(X, h, 1, 160); }
    BG.near = c;
  }
  // low hedge strip
  {
    const [c, x] = mk(BG.W, 80);
    for (let X = 0; X < BG.W; X += 14) wrapDisc(x, X, 30, 9, '#5aa874');
    x.fillStyle = '#5aa874'; x.fillRect(0, 30, BG.W, 50);
    BG.hedge = c;
  }
})();

BG.draw = function (ctx, camX, camY, L, t) {
  if (L && L.def.theme === 'office') return BGO.draw(ctx, camX, camY, L, t);
  if (L && L.def.theme === 'winter') return BGW.draw(ctx, camX, camY, L, t);
  if (L && L.def.theme === 'clock') return BGC.draw(ctx, camX, camY, L, t);
  ctx.drawImage(BG.sky, 0, 0);
  const bottom = L ? L.h * TILE - VH : 0;
  const dy = f => (bottom - camY) * f;
  ctx.drawImage(BG.sun, 290 - 20, 46 - 20 + dy(0.04));
  const tile = (img, f, y, drift = 0) => {
    let ox = -(((camX * f + drift) % BG.W) + BG.W) % BG.W;
    for (let X = ox; X < VW; X += BG.W) ctx.drawImage(img, Math.round(X), Math.round(y));
  };
  tile(BG.clouds, 0.06, -8 + dy(0.05), t * 3);
  tile(BG.far, 0.12, 64 + dy(0.12));
  tile(BG.mid, 0.25, 84 + dy(0.22));
  tile(BG.near, 0.42, 64 + dy(0.36));
  tile(BG.hedge, 0.62, 136 + dy(0.55));
};
