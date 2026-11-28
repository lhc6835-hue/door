// ---------- winter alley theme (chapter 3): flat, like the man ----------
const WF = {
  snow: '#f4f8fc', snowEdge: '#cfdbe8', stone: '#5a647a', seam: '#4d566b', edge: '#424a5d',
  ice: '#bfe6f5', iceHi: '#ecfaff', iceEdge: '#8cc8e0',
};

Art.winterGround = function (x, L, tx, ty) {
  const X = tx * TILE, Y = ty * TILE;
  const S = (a, b) => L.isGroundArt(tx + a, ty + b);
  const n = S(0, -1), s = S(0, 1), w = S(-1, 0), e = S(1, 0);
  const R = (i, j, w2, h2, col) => { x.fillStyle = col; x.fillRect(X + i, Y + j, w2, h2); };
  if (L.char(tx, ty) === 'I') {
    R(0, 0, TILE, TILE, WF.ice);
    R(0, 0, TILE, 1, WF.iceHi);
    R(2, 3, 1, 1, WF.iceHi); R(3, 2, 1, 1, WF.iceHi); R(7, 6, 1, 1, WF.iceHi); R(8, 5, 1, 1, WF.iceHi);
    if (!s) R(0, TILE - 1, TILE, 1, WF.iceEdge);
    if (!w) R(0, 0, 1, TILE, WF.iceEdge);
    if (!e) R(TILE - 1, 0, 1, TILE, WF.iceEdge);
    return;
  }
  R(0, 0, TILE, TILE, WF.stone);
  // brick seams
  const off = ty % 2 ? 6 : 0;
  R(0, 5, TILE, 1, WF.seam);
  R((off + 3) % TILE, 0, 1, 5, WF.seam); R((off + 9) % TILE, 6, 1, 6, WF.seam);
  if (!w) R(0, 0, 1, TILE, WF.edge);
  if (!e) R(TILE - 1, 0, 1, TILE, WF.edge);
  if (!s) R(0, TILE - 1, TILE, 1, WF.edge);
  if (!n) {
    const bump = hash2(tx, ty, 80) < 0.5 ? 1 : 0;
    R(0, 0, TILE, 4, WF.snow); R(0, 4, TILE, 1, WF.snowEdge);
    if (bump) R(3 + Math.floor(hash2(tx, ty, 81) * 5), 4, 3, 1, WF.snow);
    if (!w) { x.clearRect(X, Y, 1, 1); x.fillStyle = WF.snow; x.fillRect(X - 1, Y + 1, 1, 3); }
    if (!e) { x.clearRect(X + TILE - 1, Y, 1, 1); x.fillStyle = WF.snow; x.fillRect(X + TILE, Y + 1, 1, 3); }
  }
};
Art.winterPlank = function (x, L, tx, ty) {
  const X = tx * TILE, Y = ty * TILE;
  const w = L.char(tx - 1, ty) === '=', e = L.char(tx + 1, ty) === '=';
  const R = (i, j, w2, h2, col) => { x.fillStyle = col; x.fillRect(X + i, Y + j, w2, h2); };
  R(0, 0, TILE, 2, WF.snow); R(0, 2, TILE, 3, '#8a5a3a'); R(0, 4, TILE, 1, '#6b4429');
  if (!w) R(1, 5, 2, 4, '#6b4429');
  if (!e) R(9, 5, 2, 4, '#6b4429');
};
Art.winterDoor = (function () {
  const pal = { R: '#9b3f3c', r: '#7c302e', F: '#d9cbb3', f: '#b8a68a', G: '#3f8a5a', g: '#2f6b45', B: '#e2554a', K: '#f2c94c', W: '#f4f8fc', w: '#cfdbe8', Y: '#fff1c4' };
  const closed = [
    'WWWWWWWWWWWWWWWWWW',
    'wwwwwwwwwwwwwwwwww',
    '.FFFFFFFFFFFFFFFF.',
    '.FfRRRRRRRRRRRRfF.',
    '.FfRRRRGGGGRRRRfF.',
    '.FfRRRGgRRgGRRRfF.',
    '.FfRRRGRRRRGRRRfF.',
    '.FfRRRGgRRgGRRRfF.',
    '.FfRRRRGGBGRRRRfF.',
    '.FfRRRRRRRRRRRRfF.',
    '.FfRrrrrRRrrrrRfF.',
    '.FfRrRRrRRrRRrRfF.',
    '.FfRrRRrRKrRRrRfF.',
    '.FfRrRRrRKrRRrRfF.',
    '.FfRrRRrRRrRRrRfF.',
    '.FfRrrrrRRrrrrRfF.',
    '.FfRRRRRRRRRRRRfF.',
    '.FfRrrrrRRrrrrRfF.',
    '.FfRrRRrRRrRRrRfF.',
    '.FfRrrrrRRrrrrRfF.',
    '.FfRRRRRRRRRRRRfF.',
    '.FffffffffffffffF.',
  ];
  const open = closed.map((r, j) => (j < 3 || j > 20 ? r : r.split('').map((ch, i) => (i >= 3 && i <= 14 ? (i < 5 ? 'r' : 'Y') : ch)).join('')));
  return { closed: outline(spriteFromMap(closed, pal), '#000'), open: outline(spriteFromMap(open, pal), '#000') };
})();
Art.winterLamp = (function () {
  const mkL = lit => outline(spriteFromMap([
    '.kkkk.',
    'kYYYYk',
    'kYYYYk',
    '.kkkk.',
    '..kk..',
    '..kk..',
    '..kk..',
    '..kk..',
    '..kk..',
    '..kk..',
    '..kk..',
    '..kk..',
    '..kk..',
    '..kk..',
    '..kk..',
    '.kkkk.',
  ], { k: '#2b3140', Y: lit ? '#ffd98a' : '#5d6678' }), '#000');
  return { on: mkL(true), off: mkL(false) };
})();
Art.winterDecor = function (L) {
  const list = [];
  for (let ty = 0; ty < L.h; ty++)
    for (let tx = 0; tx < L.w; tx++) {
      if (L.char(tx, ty) !== '#' || L.isGroundArt(tx, ty - 1) || L.char(tx, ty - 1) !== '.') continue;
      const r = hash2(tx, ty, 95);
      if (r < 0.1) list.push({ type: 'pile', x: tx * TILE + 2, y: ty * TILE });
      else if (r < 0.14) list.push({ type: 'post', x: tx * TILE + 5, y: ty * TILE });
    }
  return list;
};
Art.drawWinterDecor = function (ctx, d) {
  if (d.type === 'pile') {
    ctx.fillStyle = WF.snow; ctx.fillRect(d.x + 1, d.y - 2, 6, 2); ctx.fillRect(d.x + 2, d.y - 3, 4, 1);
    ctx.fillStyle = WF.snowEdge; ctx.fillRect(d.x + 1, d.y - 1, 6, 1);
  } else {
    ctx.fillStyle = '#6b4429'; ctx.fillRect(d.x, d.y - 7, 2, 7);
    ctx.fillStyle = WF.snow; ctx.fillRect(d.x - 1, d.y - 8, 4, 1);
  }
};
Art.drawHeater = function (ctx, h, t) {
  const X = h.x - 5, Y = h.y - 12;
  ctx.fillStyle = '#7a4a2f'; ctx.fillRect(X, Y, 10, 12);
  ctx.fillStyle = '#5c3622'; ctx.fillRect(X, Y + 3, 10, 1); ctx.fillRect(X, Y + 8, 10, 1);
  for (let i = 0; i < 4; i++) {
    const fh = 3 + Math.round(2 * Math.abs(Math.sin(t * 9 + i * 1.7)));
    ctx.fillStyle = i % 2 ? '#ffb347' : '#ff7a3d';
    ctx.fillRect(X + 1 + i * 2, Y - fh, 2, fh);
  }
  ctx.fillStyle = '#ffe08a'; ctx.fillRect(X + 3, Y - 2, 4, 2);
  drawGlow(ctx, h.x, Y - 2, 30, '#ff9a4c', 0.45 + 0.1 * Math.sin(t * 7));
};
Art.drawIcicle = function (ctx, k) {
  const X = Math.round(k.x + (k.state === 'shake' ? Math.sin(k.t * 80) : 0)), Y = Math.round(k.y);
  ctx.globalAlpha = k.alpha ?? 1;
  ctx.fillStyle = '#e8f8ff'; ctx.fillRect(X - 3, Y, 6, 3); ctx.fillRect(X - 2, Y + 3, 4, 4); ctx.fillRect(X - 1, Y + 7, 2, 4);
  ctx.fillStyle = '#9fd3ea'; ctx.fillRect(X + 1, Y, 2, 7); ctx.fillRect(X, Y + 7, 1, 4);
  ctx.globalAlpha = 1;
};
Art.drawSnowball = function (ctx, b) {
  const r = Math.round(b.r), X = Math.round(b.x), Y = Math.round(b.y);
  ctx.fillStyle = WF.snowEdge;
  for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); ctx.fillRect(X - w, Y + j, w * 2 + 1, 1); }
  ctx.fillStyle = '#ffffff';
  const r2 = r - 1;
  for (let j = -r2; j <= r2 - 1; j++) { const w = Math.round(Math.sqrt(Math.max(0, r2 * r2 - j * j))); ctx.fillRect(X - w - 1, Y + j - 1, w * 2 + 1, 1); }
  const a = b.rot;
  ctx.fillStyle = WF.snowEdge;
  ctx.fillRect(Math.round(X + Math.cos(a) * r * 0.5), Math.round(Y + Math.sin(a) * r * 0.5), 2, 2);
};
Art.drawIceBlock = function (ctx, o) {
  const X = Math.round(o.x), Y = Math.round(o.y);
  ctx.fillStyle = '#a9dcf0'; ctx.fillRect(X, Y, 12, 12);
  ctx.fillStyle = '#ecfaff'; ctx.fillRect(X, Y, 12, 1); ctx.fillRect(X, Y, 1, 12);
  ctx.fillStyle = '#7bbcd6'; ctx.fillRect(X, Y + 11, 12, 1); ctx.fillRect(X + 11, Y, 1, 12);
  ctx.fillStyle = '#ecfaff'; ctx.fillRect(X + 3, Y + 6, 1, 1); ctx.fillRect(X + 4, Y + 5, 1, 1); ctx.fillRect(X + 5, Y + 4, 1, 1);
  ctx.fillStyle = WF.snow; ctx.fillRect(X, Y - 1, 12, 1);
};

// ---- winter background ----
const BGW = { W: 640 };
(function () {
  {
    const [c, x] = mk(VW, VH);
    [['#26344f', 0], ['#2e3f5e', 60], ['#384b6d', 120], ['#43587c', 170]].forEach(([col, y]) => { x.fillStyle = col; x.fillRect(0, y, VW, VH - y); });
    // stars
    const R = new Rng(3);
    for (let i = 0; i < 40; i++) { x.fillStyle = R.next() < 0.3 ? '#ffffff' : '#9fb0cc'; x.fillRect(R.int(0, VW - 1), R.int(0, 110), 1, 1); }
    BGW.sky = c;
  }
  {
    const [c, x] = mk(30, 30);
    const disc = (cx, cy, r, col) => { x.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); x.fillRect(cx - w, cy + j, w * 2 + 1, 1); } };
    disc(15, 15, 11, '#4b5f84'); disc(15, 15, 9, '#f3efd8'); disc(19, 12, 2, '#e2dcc0'); disc(12, 18, 1, '#e2dcc0');
    BGW.moon = c;
  }
  const houses = (seed, H, colBody, colRoof, winP, minW, maxW, minH, maxH) => {
    const [c, x] = mk(BGW.W, H);
    const R = new Rng(seed);
    for (let X = 0; X < BGW.W;) {
      const w = R.int(minW, maxW), h = R.int(minH, maxH), top = H - h;
      x.fillStyle = colBody; x.fillRect(X, top, w - 2, h);
      // pitched roof with snow
      // pitched roof (narrow at the top) with snow along both slopes
      const rh = Math.floor((w - 2) / 2);
      for (let r = 0; r < rh; r++) {
        const inset = rh - 1 - r, y = top - rh + r;
        x.fillStyle = colBody; x.fillRect(X + inset, y, w - 2 - inset * 2, 1);
        x.fillStyle = colRoof; x.fillRect(X + inset, y, 2, 1); x.fillRect(X + w - 4 - inset, y, 2, 1);
      }
      for (let wy = top + 6; wy < H - 8; wy += 10)
        for (let wx = X + 4; wx < X + w - 8; wx += 9)
          if (R.next() < winP) { x.fillStyle = R.next() < 0.8 ? '#ffcf73' : '#ffe9b0'; x.fillRect(wx, wy, 4, 5); }
      X += w;
    }
    return c;
  };
  BGW.far = houses(11, 150, '#1f2a42', '#8fa2bd', 0.25, 30, 50, 40, 80);
  BGW.near = houses(29, 150, '#2b3856', '#dfe8f2', 0.35, 40, 64, 30, 60);
  {
    const [c, x] = mk(BGW.W, 40);
    x.fillStyle = '#dfe8f2'; x.fillRect(0, 10, BGW.W, 30);
    for (let X = 0; X < BGW.W; X += 7) { x.fillRect(X, 8 + ((X * 7) % 3), 5, 3); }
    BGW.snowbank = c;
  }
  BGW.flakes = [];
  const R = new Rng(17);
  for (let i = 0; i < 70; i++) BGW.flakes.push({ x: R.range(0, VW), y: R.range(0, VH), s: R.range(10, 26), d: R.range(0.3, 1), ph: R.range(0, TAU), big: R.next() < 0.25 });
})();
BGW.draw = function (ctx, camX, camY, L, t) {
  ctx.drawImage(BGW.sky, 0, 0);
  const bottom = L ? L.h * TILE - VH : 0;
  const dy = f => (bottom - camY) * f;
  ctx.drawImage(BGW.moon, 300, 26 + dy(0.03));
  const tileX = (img, f, y) => { const ox = -(((camX * f) % img.width) + img.width) % img.width; for (let X = ox; X < VW; X += img.width) ctx.drawImage(img, snap(X), snap(y)); };
  tileX(BGW.far, 0.15, 40 + dy(0.12));
  tileX(BGW.near, 0.35, 66 + dy(0.3));
  tileX(BGW.snowbank, 0.55, 196 + dy(0.5));
};
// falling snow in front of the background, behind the level
BGW.drawSnow = function (ctx, t, camX, camY) {
  for (const f of BGW.flakes) {
    const X = ((f.x - camX * f.d * 0.4 + Math.sin(t * 0.8 + f.ph) * 8) % VW + VW) % VW;
    const Y = ((f.y + t * f.s - camY * f.d * 0.4) % VH + VH) % VH;
    ctx.globalAlpha = 0.5 + f.d * 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(X), Math.round(Y), f.big ? 2 : 1, f.big ? 2 : 1);
  }
  ctx.globalAlpha = 1;
};
