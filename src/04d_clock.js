// ---------- clock shop theme (chapter 4): flat, like the man ----------
const CF = {
  top: '#d29a5f', topEdge: '#a8743f', body: '#7a5236', seam: '#664330', edge: '#523523',
  brass: '#d4a84a', brassDk: '#9c7629', wall: '#3f2c20', wall2: '#4a3426', face: '#efe4c8', rim: '#2b1e15',
};

Art.clockGround = function (x, L, tx, ty) {
  const X = tx * TILE, Y = ty * TILE;
  const S = (a, b) => L.isGroundArt(tx + a, ty + b);
  const n = S(0, -1), s = S(0, 1), w = S(-1, 0), e = S(1, 0);
  const R = (i, j, w2, h2, col) => { x.fillStyle = col; x.fillRect(X + i, Y + j, w2, h2); };
  R(0, 0, TILE, TILE, CF.body);
  // planks
  R(0, 3, TILE, 1, CF.seam); R(0, 8, TILE, 1, CF.seam);
  R((tx * 5) % TILE, 0, 1, 3, CF.seam); R((tx * 7 + 4) % TILE, 4, 1, 4, CF.seam); R((tx * 3 + 8) % TILE, 9, 1, 3, CF.seam);
  if (!w) R(0, 0, 1, TILE, CF.edge);
  if (!e) R(TILE - 1, 0, 1, TILE, CF.edge);
  if (!s) R(0, TILE - 1, TILE, 1, CF.edge);
  if (!n) { R(0, 0, TILE, 3, CF.top); R(0, 3, TILE, 1, CF.topEdge); R(0, 4, TILE, 1, CF.brassDk); }
  if (!s && L.def.ceilGrass && n) { R(0, TILE - 3, TILE, 3, CF.top); R(0, TILE - 4, TILE, 1, CF.topEdge); }
};
Art.clockPlank = function (x, L, tx, ty) {
  const X = tx * TILE, Y = ty * TILE;
  const w = L.char(tx - 1, ty) === '=', e = L.char(tx + 1, ty) === '=';
  const R = (i, j, w2, h2, col) => { x.fillStyle = col; x.fillRect(X + i, Y + j, w2, h2); };
  R(0, 0, TILE, 2, '#f0cf7a'); R(0, 2, TILE, 2, CF.brass); R(0, 4, TILE, 1, CF.brassDk);
  if (!w) R(1, 5, 2, 3, CF.brassDk);
  if (!e) R(9, 5, 2, 3, CF.brassDk);
};
Art.clockDoor = (function () {
  const pal = { W: '#5a3a26', w: '#3f2818', B: '#d4a84a', b: '#9c7629', F: '#efe4c8', k: '#2b1e15', G: '#a9c9d6', Y: '#fff1c4' };
  const closed = [
    '....WWWWWWWWWW....',
    '...WWBBBBBBBBWW...',
    '..WWBFFFFFFFFBWW..',
    '..WBFFFFkFFFFFBW..',
    '..WBFFFFkFFFFFBW..',
    '..WBFFFFkkkkFFBW..',
    '..WBFFFFFFFFFFBW..',
    '..WWBFFFFFFFFBWW..',
    '..WWWBBBBBBBBWWW..',
    '..WwwwwwwwwwwwwW..',
    '..WwGGGGGGGGGGwW..',
    '..WwGGGGBGGGGGwW..',
    '..WwGGGGBGGGGGwW..',
    '..WwGGGGBGGGGGwW..',
    '..WwGGGGBGGGGGwW..',
    '..WwGGGBBBGGGGwW..',
    '..WwGGGBBBGGGGwW..',
    '..WwwwwwwwwwwwwW..',
    '..WWWWWWWWWWWWWW..',
    '..WwwwwwwwwwwwwW..',
    '..WWWWWWWWWWWWWW..',
    '.WWWWWWWWWWWWWWWW.',
  ];
  const open = closed.map((r, j) => (j < 10 || j > 16 ? r : r.split('').map(ch => (ch === 'G' || ch === 'B' ? 'Y' : ch)).join('')));
  return { closed: outline(spriteFromMap(closed, pal), '#000'), open: outline(spriteFromMap(open, pal), '#000') };
})();
Art.clockLamp = (function () {
  const mkL = lit => outline(spriteFromMap([
    '..bb..',
    '.bYYb.',
    'bYYYYb',
    'bYYYYb',
    '.bbbb.',
    '..bb..',
    '..bb..',
    '..bb..',
    '..bb..',
    '..bb..',
    '..bb..',
    '..bb..',
    '..bb..',
    '..bb..',
    '.bbbb.',
    'bbbbbb',
  ], { b: lit ? '#d4a84a' : '#8f7643', Y: lit ? '#ffe29a' : '#6d5a3a' }), '#000');
  return { on: mkL(true), off: mkL(false) };
})();
Art.clockDecor = function (L) {
  const list = [];
  for (let ty = 0; ty < L.h; ty++)
    for (let tx = 0; tx < L.w; tx++) {
      if (L.char(tx, ty) !== '#' || L.isGroundArt(tx, ty - 1) || L.char(tx, ty - 1) !== '.') continue;
      if (hash2(tx, ty, 96) < 0.06) list.push({ type: 'cog', x: tx * TILE + 6, y: ty * TILE });
    }
  return list;
};
function drawGearShape(ctx, cx, cy, r, teeth, ang, col, hole) {
  ctx.fillStyle = col;
  for (let j = -r - 2; j <= r + 2; j++)
    for (let i = -r - 2; i <= r + 2; i++) {
      const d = Math.sqrt(i * i + j * j);
      const a = Math.atan2(j, i) - ang;
      const tooth = Math.cos(a * teeth) > 0.3 ? 2 : 0;
      if (d <= r + tooth && d >= (hole || 0)) ctx.fillRect(cx + i, cy + j, 1, 1);
    }
}
// pre-rendered rotation frames (a gear repeats every tooth, so 8 frames per tooth cover it)
const _gearCache = new Map();
function gearSprite(r, teeth, col, hole, ang) {
  const per = TAU / teeth, k = ((Math.floor((((ang % per) + per) % per) / per * 8)) % 8);
  const key = r + '|' + teeth + '|' + col + '|' + hole;
  let frames = _gearCache.get(key);
  if (!frames) {
    frames = [];
    for (let i = 0; i < 8; i++) { const [c, x] = mk(r * 2 + 6, r * 2 + 6); drawGearShape(x, r + 3, r + 3, r, teeth, (i / 8) * per, col, hole); frames.push(c); }
    _gearCache.set(key, frames);
  }
  return frames[k];
}
Art.drawClockDecor = function (ctx, d, t) {
  // tiny brass cog lying on the floor
  ctx.fillStyle = CF.brassDk; ctx.fillRect(d.x - 2, d.y - 3, 5, 3); ctx.fillRect(d.x - 1, d.y - 4, 3, 1);
  ctx.fillStyle = CF.brass; ctx.fillRect(d.x - 1, d.y - 3, 3, 1);
};
// rotating gear wheel platforms: hub and spokes
Art.drawWheel = function (ctx, wh, t, clock) {
  ctx.fillStyle = CF.brassDk;
  for (let k = 0; k < wh.n; k++) {
    const a = TAU * (clock / wh.period + k / wh.n);
    for (let s = 0; s < wh.r; s += 2) ctx.fillRect(Math.round(wh.cx + Math.cos(a) * s), Math.round(wh.cy + Math.sin(a) * s), 2, 2);
  }
  const gs = gearSprite(6, 8, CF.brass, 2, TAU * clock / wh.period); ctx.drawImage(gs, Math.round(wh.cx) - 9, Math.round(wh.cy) - 9);
};
Art.drawPendulum = function (ctx, s) {
  // rod from the pivot to the bob
  const steps = Math.ceil(s.len / 2);
  ctx.fillStyle = CF.brassDk;
  for (let i = 0; i <= steps; i++) { const k = i / steps; ctx.fillRect(Math.round(s.px + (s.bx - s.px) * k), Math.round(s.py + (s.by - s.py) * k), 1, 1); }
  ctx.fillStyle = CF.brass; ctx.fillRect(Math.round(s.px) - 2, Math.round(s.py) - 2, 5, 5);
  const bx = Math.round(s.bx), by = Math.round(s.by);
  ctx.fillStyle = CF.brassDk;
  for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(25 - j * j)); ctx.fillRect(bx - w, by + j, w * 2 + 1, 1); }
  ctx.fillStyle = CF.brass;
  for (let j = -4; j <= 3; j++) { const w = Math.round(Math.sqrt(16 - j * j)); ctx.fillRect(bx - w - 1, by + j - 1, w * 2 + 1, 1); }
  ctx.fillStyle = '#fff1c4'; ctx.fillRect(bx - 2, by - 3, 2, 1);
};
Art.windKey = outline(spriteFromMap([
  '.bb.bb.',
  'bBBbBBb',
  'bBBbBBb',
  '.bbBbb.',
  '...B...',
  '...B...',
  '..BBB..',
  '...B...',
], { b: '#9c7629', B: '#e8c25c' }), '#000');

// ---- background: dark wood wall, ticking clocks, slow giant gears ----
const BGC = { W: 640, H: 216 };
(function () {
  const [c, x] = mk(BGC.W, BGC.H);
  x.fillStyle = CF.wall; x.fillRect(0, 0, BGC.W, BGC.H);
  for (let X = 0; X < BGC.W; X += 40) { x.fillStyle = CF.wall2; x.fillRect(X, 0, 18, BGC.H); x.fillStyle = '#35251b'; x.fillRect(X + 18, 0, 1, BGC.H); }
  x.fillStyle = '#5c4230'; x.fillRect(0, 150, BGC.W, 3); x.fillRect(0, 60, BGC.W, 2);
  BGC.wall = c;
  // clock positions on the wall (drawn live so the hands move)
  const R = new Rng(13);
  BGC.clocks = [];
  for (let X = 20; X < BGC.W; X += R.int(60, 90)) BGC.clocks.push({ x: X, y: R.int(80, 130), r: R.int(7, 13), speed: R.range(0.3, 1.2), ph: R.range(0, TAU) });
  BGC.gears = [{ x: 90, y: 40, r: 34, teeth: 14, dir: 1 }, { x: 150, y: 70, r: 22, teeth: 10, dir: -1.5 }, { x: 420, y: 30, r: 40, teeth: 16, dir: -0.8 }, { x: 500, y: 75, r: 18, teeth: 8, dir: 1.8 }];
})();
BGC.draw = function (ctx, camX, camY, L, t) {
  ctx.fillStyle = '#2f2118'; ctx.fillRect(0, 0, VW, VH);
  const f0 = 0.15, ox0 = -(((camX * f0) % BGC.W) + BGC.W) % BGC.W;
  for (let X = ox0; X < VW; X += BGC.W)
    for (const g of BGC.gears) { const gs = gearSprite(g.r, g.teeth, '#3a291e', Math.round(g.r * 0.35), t * 0.15 * g.dir); ctx.drawImage(gs, Math.round(X + g.x - g.r - 3), Math.round(g.y - g.r - 3)); }
  const f = 0.35, oy = -(((camY * f) % BGC.H) + BGC.H) % BGC.H, ox = -(((camX * f) % BGC.W) + BGC.W) % BGC.W;
  for (let Y = oy; Y < VH; Y += BGC.H)
    for (let X = ox; X < VW; X += BGC.W) {
      ctx.globalAlpha = 0.85; ctx.drawImage(BGC.wall, snap(X), snap(Y)); ctx.globalAlpha = 1;
      for (const c of BGC.clocks) {
        const cx = Math.round(X + c.x), cy = Math.round(Y + c.y);
        if (cx < -20 || cx > VW + 20) continue;
        ctx.fillStyle = CF.rim;
        for (let j = -c.r - 1; j <= c.r + 1; j++) { const w = Math.round(Math.sqrt((c.r + 1) ** 2 - j * j)); ctx.fillRect(cx - w, cy + j, w * 2 + 1, 1); }
        ctx.fillStyle = CF.face;
        for (let j = -c.r + 1; j <= c.r - 1; j++) { const w = Math.round(Math.sqrt((c.r - 1) ** 2 - j * j)); ctx.fillRect(cx - w, cy + j, w * 2 + 1, 1); }
        ctx.fillStyle = CF.rim;
        const a1 = t * c.speed + c.ph, a2 = t * c.speed / 12 + c.ph * 2;
        for (let s = 0; s < c.r - 2; s++) ctx.fillRect(Math.round(cx + Math.sin(a1) * s), Math.round(cy - Math.cos(a1) * s), 1, 1);
        for (let s = 0; s < (c.r - 2) * 0.6; s++) ctx.fillRect(Math.round(cx + Math.sin(a2) * s), Math.round(cy - Math.cos(a2) * s), 1, 1);
        ctx.fillStyle = '#c0392b'; ctx.fillRect(cx, cy, 1, 1);
      }
    }
};
