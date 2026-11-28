'use strict';
// ---------- core helpers ----------
const TILE = 12, VW = 384, VH = 216, STEP = 1 / 120;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sign = v => (v < 0 ? -1 : v > 0 ? 1 : 0);
const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
const TAU = Math.PI * 2;

function hash2(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((s | 0) + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
class Rng {
  constructor(s) { this.s = (s >>> 0) || 1; }
  next() { let t = (this.s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  pick(a) { return a[Math.floor(this.next() * a.length)]; }
}
const FX_RNG = new Rng(12345);
const rnd = (a, b) => FX_RNG.range(a, b);

function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w); c.height = Math.max(1, h);
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return [c, x];
}
function rgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixHex(a, b, t) {
  const A = rgb(a), B = rgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function rgba(h, a) { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; }

function drawMap(x, rows, pal, ox = 0, oy = 0) {
  for (let r = 0; r < rows.length; r++)
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      const col = pal[ch];
      if (!col) continue;
      x.fillStyle = col;
      x.fillRect(ox + c, oy + r, 1, 1);
    }
}
function spriteFromMap(rows, pal) {
  const w = Math.max(...rows.map(r => r.length));
  const [c, x] = mk(w, rows.length);
  drawMap(x, rows, pal);
  return c;
}
// add a 1px outline around opaque pixels (canvas grows by 2). Off: the art is flat like the man.
const OUTLINE_ON = false;
function outline(src, col) {
  const w = src.width + 2, h = src.height + 2;
  const [c, x] = mk(w, h);
  const sd = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
  const od = x.createImageData(w, h);
  const [r, g, b] = rgb(col);
  const A = (X, Y) => X >= 0 && Y >= 0 && X < src.width && Y < src.height && sd[(Y * src.width + X) * 4 + 3] > 0;
  for (let Y = 0; Y < h; Y++)
    for (let X = 0; X < w; X++) {
      const i = (Y * w + X) * 4, sx = X - 1, sy = Y - 1;
      if (A(sx, sy)) {
        const j = (sy * src.width + sx) * 4;
        od.data[i] = sd[j]; od.data[i + 1] = sd[j + 1]; od.data[i + 2] = sd[j + 2]; od.data[i + 3] = sd[j + 3];
      } else if (OUTLINE_ON && (A(sx - 1, sy) || A(sx + 1, sy) || A(sx, sy - 1) || A(sx, sy + 1))) {
        od.data[i] = r; od.data[i + 1] = g; od.data[i + 2] = b; od.data[i + 3] = 255;
      }
    }
  x.putImageData(od, 0, 0);
  return c;
}
function flipCanvas(src, fx, fy) {
  const [c, x] = mk(src.width, src.height);
  x.translate(fx ? src.width : 0, fy ? src.height : 0);
  x.scale(fx ? -1 : 1, fy ? -1 : 1);
  x.drawImage(src, 0, 0);
  return c;
}
function rotCanvas(src, quarter) { // quarter turns clockwise
  const q = ((quarter % 4) + 4) % 4;
  const sw = q % 2 ? src.height : src.width, sh = q % 2 ? src.width : src.height;
  const [c, x] = mk(sw, sh);
  x.translate(sw / 2, sh / 2);
  x.rotate((q * Math.PI) / 2);
  x.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}
// rounded pixel rectangle
function prect(x, X, Y, W, H, col, r = 1) {
  x.fillStyle = col;
  if (r <= 0) { x.fillRect(X, Y, W, H); return; }
  x.fillRect(X + r, Y, W - 2 * r, H);
  x.fillRect(X, Y + r, W, H - 2 * r);
  if (r > 1) x.fillRect(X + 1, Y + 1, W - 2, H - 2);
}
const ease = {
  outQuad: t => 1 - (1 - t) * (1 - t),
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inCubic: t => t * t * t,
  inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
// soft glow sprite cache (light is the only smooth thing we allow)
const GLOW = {};
// one soft sprite per colour, scaled when drawn (never one per radius: that leaked memory)
function glowSprite(col) {
  if (GLOW[col]) return GLOW[col];
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, rgba(col, 1));
  g.addColorStop(0.35, rgba(col, 0.45));
  g.addColorStop(1, rgba(col, 0));
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
  return (GLOW[col] = c);
}
function drawGlow(ctx, X, Y, r, col, a) {
  if (a <= 0) return;
  const g = glowSprite(col);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(g, X - r, Y - r, r * 2, r * 2);
  ctx.restore();
}
const Store = {
  key: 'munteok-save-v1',
  data: { cleared: {} },
  load() { try { const s = localStorage.getItem(this.key); if (s) this.data = Object.assign({ cleared: {} }, JSON.parse(s)); } catch (e) {} },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) {} },
};
