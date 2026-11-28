// ---------- office theme (chapter 2): flat, like the man ----------
const OF = {
  top: '#e3e8ee', topEdge: '#b9c3cd', body: '#a3adb8', seam: '#95a0ac', edge: '#848f9b',
  wall: '#ece7df', wallDk: '#ddd6cb', frame: '#c9c1b4', sky: '#bfe3ee', skyLo: '#d8eef3',
  city1: '#a9c3d3', city2: '#8eaabd', base: '#d3cbbe',
};
Art.theme = 'garden';

Art.officeGround = function (x, L, tx, ty) {
  const X = tx * TILE, Y = ty * TILE;
  const S = (a, b) => L.isGroundArt(tx + a, ty + b);
  const n = S(0, -1), s = S(0, 1), w = S(-1, 0), e = S(1, 0);
  const R = (i, j, w2, h2, col) => { x.fillStyle = col; x.fillRect(X + i, Y + j, w2, h2); };
  R(0, 0, TILE, TILE, OF.body);
  if (ty % 2 === 0) R(0, 0, 1, TILE, OF.seam); else R(6, 0, 1, TILE, OF.seam);
  if (!w) R(0, 0, 1, TILE, OF.edge);
  if (!e) R(TILE - 1, 0, 1, TILE, OF.edge);
  if (!s) R(0, TILE - 1, TILE, 1, OF.edge);
  if (!n) { R(0, 0, TILE, 3, OF.top); R(0, 3, TILE, 1, OF.topEdge); }
};
Art.officePlank = function (x, L, tx, ty) {
  // metal shelf
  const X = tx * TILE, Y = ty * TILE;
  const w = L.char(tx - 1, ty) === '=', e = L.char(tx + 1, ty) === '=';
  const R = (i, j, w2, h2, col) => { x.fillStyle = col; x.fillRect(X + i, Y + j, w2, h2); };
  R(0, 0, TILE, 2, '#eef1f4'); R(0, 2, TILE, 2, '#b6c0ca');
  if (!w) { R(1, 4, 2, 4, '#8f9aa6'); }
  if (!e) { R(9, 4, 2, 4, '#8f9aa6'); }
};
// conveyor belt surface (dynamic: chevrons move)
Art.drawBelt = function (ctx, tx, ty, dir, t) {
  const X = tx * TILE, Y = ty * TILE;
  ctx.fillStyle = '#4b535c'; ctx.fillRect(X, Y, TILE, 5);
  ctx.fillStyle = '#626b75'; ctx.fillRect(X, Y, TILE, 1);
  const off = Math.floor(((t * 72 * dir) % 6 + 6) % 6);
  ctx.fillStyle = '#f2c94c';
  for (let k = -1; k < 3; k++) {
    const cx = X + k * 6 + off;
    for (let j = 0; j < 3; j++) {
      const px = cx + (dir > 0 ? (j === 1 ? 1 : 0) : (j === 1 ? 0 : 1));
      if (px >= X && px < X + TILE) ctx.fillRect(px, Y + 1 + j, 1, 1);
    }
  }
};
Art.drawVent = function (ctx, v, t, on) {
  const X = v.x, Y = v.bottom;
  ctx.fillStyle = '#6c7682'; ctx.fillRect(X, Y, TILE, 4);
  ctx.fillStyle = on ? '#cfe9f5' : '#4a525b';
  for (let i = 1; i < TILE - 1; i += 2) ctx.fillRect(X + i, Y + 1, 1, 2);
};
Art.drawToggle = function (ctx, tx, ty, kind, solid, t) {
  const X = tx * TILE, Y = ty * TILE;
  const col = kind === 'a' ? ['#5b8def', '#3f6fd0', '#a9c4ff'] : ['#ef6a5b', '#cc4a3d', '#ffb8ad'];
  if (solid) {
    ctx.fillStyle = col[0]; ctx.fillRect(X, Y, TILE, TILE);
    ctx.fillStyle = col[1]; ctx.fillRect(X, Y + TILE - 2, TILE, 2); ctx.fillRect(X + TILE - 1, Y, 1, TILE);
    ctx.fillStyle = col[2]; ctx.fillRect(X, Y, TILE, 1);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(X + 3, Y + 4, 6, 1); ctx.fillRect(X + 3, Y + 6, 4, 1);
  } else {
    ctx.fillStyle = col[0];
    for (let i = 0; i < TILE; i += 3) { ctx.fillRect(X + i, Y, 2, 1); ctx.fillRect(X + i, Y + TILE - 1, 2, 1); ctx.fillRect(X, Y + i, 1, 2); ctx.fillRect(X + TILE - 1, Y + i, 1, 2); }
  }
};
Art.drawSaw = function (ctx, o, t) {
  const X = Math.round(o.x), Y = Math.round(o.y);
  ctx.fillStyle = '#3c4249'; ctx.fillRect(X + 1, Y + 1, 10, 10);
  ctx.fillStyle = '#e25b4b'; ctx.fillRect(X + 1, Y + 5, 10, 2);
  ctx.fillStyle = '#d9dee3';
  const ph = Math.floor(t * 20) % 2;
  for (let i = ph; i < 12; i += 2) { ctx.fillRect(X + i, Y, 1, 1); ctx.fillRect(X + i, Y + 11, 1, 1); ctx.fillRect(X, Y + i, 1, 1); ctx.fillRect(X + 11, Y + i, 1, 1); }
};
Art.drawLift = function (ctx, o) {
  const X = Math.round(o.x), Y = Math.round(o.y), W = o.w, brass = Art.theme === 'clock';
  ctx.fillStyle = brass ? '#f0cf7a' : '#e8edf2'; ctx.fillRect(X, Y, W, 2);
  ctx.fillStyle = brass ? '#9c7629' : '#9aa6b2'; ctx.fillRect(X, Y + 2, W, 4);
  ctx.fillStyle = '#f2c94c';
  for (let i = 1; i < W - 1; i += 4) ctx.fillRect(X + i, Y + 3, 2, 2);
};

Art.officeDoor = (function () {
  const pal = { F: '#8a96a3', f: '#6f7a86', D: '#6f93b8', d: '#5a7ea3', w: '#cfe6f2', k: '#f2c94c', G: '#3fb26b', g: '#ffffff' };
  const closed = [
    '....GGGGGGGG......',
    '....GgGGgggG......',
    '....GGGGGGGG......',
    '..................',
    'FFFFFFFFFFFFFFFFFF',
    'FfDDDDDDDDDDDDDDfF',
    'FfDwwwwwwwwwwwwDfF',
    'FfDwwwwwwwwwwwwDfF',
    'FfDwwwwwwwwwwwwDfF',
    'FfDDDDDDDDDDDDDDfF',
    'FfDDDDDDDDDDDDDDfF',
    'FfDDDDDDDDDDDDDDfF',
    'FfDDDDDDDDDDDkkDfF',
    'FfDDDDDDDDDDDkkDfF',
    'FfDDDDDDDDDDDDDDfF',
    'FfDDDDDDDDDDDDDDfF',
    'FfDddddddddddddDfF',
    'FfDDDDDDDDDDDDDDfF',
    'FfDDDDDDDDDDDDDDfF',
    'FfDDDDDDDDDDDDDDfF',
    'FfDDDDDDDDDDDDDDfF',
    'FfdddddddddddddddF',
  ];
  const open = closed.map((r, j) => (j < 5 || j > 20 ? r : r.split('').map((ch, i) => (i >= 2 && i <= 15 ? (i < 4 ? 'd' : 'Y') : ch)).join('')));
  const pal2 = Object.assign({}, pal, { Y: '#fff1c4' });
  return { closed: outline(spriteFromMap(closed, pal), '#000'), open: outline(spriteFromMap(open, pal2), '#000') };
})();
Art.officeLamp = (function () {
  const mkL = lit => outline(spriteFromMap([
    '.SSSS.',
    'SSSSSS',
    lit ? 'YYYYYY' : 'ssssss',
    '..pp..',
    '..pp..',
    '..pp..',
    '..pp..',
    '..pp..',
    '..pp..',
    '..pp..',
    '..pp..',
    '..pp..',
    '..pp..',
    '.pppp.',
  ], { S: lit ? '#f2c94c' : '#9aa6b2', s: '#7c8794', Y: '#fff4c8', p: '#59626c' }), '#000');
  return { on: mkL(true), off: mkL(false) };
})();
Art.officeDecor = function (L) {
  const list = [];
  for (let ty = 0; ty < L.h; ty++)
    for (let tx = 0; tx < L.w; tx++) {
      if (L.char(tx, ty) !== '#' || L.isGroundArt(tx, ty - 1) || L.char(tx, ty - 1) !== '.') continue;
      const r = hash2(tx, ty, 90);
      if (r < 0.06) list.push({ type: 'plant', x: tx * TILE + 3, y: ty * TILE });
      else if (r < 0.09) list.push({ type: 'bin', x: tx * TILE + 3, y: ty * TILE });
    }
  return list;
};
Art.drawOfficeDecor = function (ctx, d) {
  if (d.type === 'plant') {
    ctx.fillStyle = '#c98b5e'; ctx.fillRect(d.x, d.y - 4, 5, 4);
    ctx.fillStyle = '#5aa874'; ctx.fillRect(d.x - 1, d.y - 8, 3, 4); ctx.fillRect(d.x + 3, d.y - 9, 3, 5); ctx.fillRect(d.x + 1, d.y - 11, 3, 4);
  } else {
    ctx.fillStyle = '#7f8b97'; ctx.fillRect(d.x, d.y - 5, 5, 5);
    ctx.fillStyle = '#95a0ac'; ctx.fillRect(d.x, d.y - 5, 5, 1);
  }
};

// ---- office background: sky + city through big windows ----
const BGO = { W: 640, H: 216 };
(function () {
  const ridge = (X, parts) => parts.reduce((s, [a, f, p]) => s + a * Math.sin((X / BGO.W) * TAU * f + p), 0);
  {
    const [c, x] = mk(VW, VH);
    x.fillStyle = OF.sky; x.fillRect(0, 0, VW, VH);
    x.fillStyle = OF.skyLo; x.fillRect(0, 120, VW, VH - 120);
    BGO.sky = c;
  }
  {
    const [c, x] = mk(BGO.W, 216);
    const R = new Rng(41);
    for (const [col, base, minH, maxH, wMin, wMax] of [[OF.city1, 150, 30, 80, 18, 34], [OF.city2, 170, 20, 60, 14, 28]]) {
      x.fillStyle = col;
      for (let X = 0; X < BGO.W;) {
        const w = R.int(wMin, wMax), h = R.int(minH, maxH);
        x.fillRect(X, base - h, w - 2, 216);
        X += w;
      }
    }
    BGO.city = c;
  }
  {
    // wall with tall windows, tiles in both directions (period 640 x 216)
    const [c, x] = mk(BGO.W, BGO.H);
    x.fillStyle = OF.wall; x.fillRect(0, 0, BGO.W, BGO.H);
    for (let X = 0; X < BGO.W; X += 160) {
      x.clearRect(X + 24, 30, 112, 130);
      x.fillStyle = OF.frame;
      x.fillRect(X + 22, 28, 116, 2); x.fillRect(X + 22, 160, 116, 3);
      x.fillRect(X + 22, 28, 2, 134); x.fillRect(X + 136, 28, 2, 134);
      x.fillRect(X + 79, 30, 2, 130); x.fillRect(X + 24, 94, 112, 2);
    }
    x.fillStyle = OF.wallDk; x.fillRect(0, 186, BGO.W, 30);
    x.fillStyle = OF.frame; x.fillRect(0, 186, BGO.W, 2);
    BGO.wall = c;
  }
  {
    // desks and chairs, flat silhouettes
    const [c, x] = mk(BGO.W, 60);
    const R = new Rng(5);
    for (let X = 10; X < BGO.W; X += R.int(70, 110)) {
      x.fillStyle = '#c2b8a8'; x.fillRect(X, 30, 46, 4); x.fillRect(X + 2, 34, 3, 26); x.fillRect(X + 41, 34, 3, 26);
      x.fillStyle = '#9aa6b2'; x.fillRect(X + 10, 18, 16, 11); x.fillStyle = '#7f8b97'; x.fillRect(X + 16, 29, 4, 1);
      x.fillStyle = '#6f7a86'; x.fillRect(X + 32, 22, 9, 12); x.fillRect(X + 35, 34, 3, 20);
    }
    BGO.desks = c;
  }
})();
BGO.draw = function (ctx, camX, camY, L, t) {
  ctx.drawImage(BGO.sky, 0, 0);
  const tileX = (img, f, y) => { const ox = -(((camX * f) % img.width) + img.width) % img.width; for (let X = ox; X < VW; X += img.width) ctx.drawImage(img, snap(X), snap(y)); };
  tileX(BGO.city, 0.08, 0);
  // the wall scrolls with the camera on both axes and repeats vertically
  const f = 0.35, oy = -(((camY * f) % BGO.H) + BGO.H) % BGO.H;
  for (let Y = oy; Y < VH; Y += BGO.H) tileX(BGO.wall, f, Y);
  const bottom = L ? L.h * TILE - VH : 0;
  tileX(BGO.desks, 0.55, 170 + (bottom - camY) * 0.55);
};
