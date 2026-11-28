// ---------- particles ----------
const FX = {
  list: [],
  clear() { this.list.length = 0; },
  add(p) {
    if (this.list.length > 1200) this.list.splice(0, this.list.length - 1000); // keep the particle count bounded
    p.t = 0; p.vx = p.vx || 0; p.vy = p.vy || 0; p.g = p.g || 0; p.drag = p.drag ?? 0; p.size = p.size || 1;
    this.list.push(p);
    return p;
  },
  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.t += dt;
      if (p.t >= p.life) { L.splice(i, 1); continue; }
      p.vy += p.g * dt;
      if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.wob) p.x += Math.sin((p.t + p.ph) * p.wob) * 0.3;
    }
  },
  draw(ctx, layer) {
    for (const p of this.list) {
      if ((p.layer || 'front') !== layer) continue;
      const k = p.t / p.life;
      if (p.kind === 'glow') { drawGlow(ctx, p.x, p.y, p.r * (1 - k * 0.5), p.col, (p.a ?? 0.6) * (1 - k)); continue; }
      if (p.kind === 'ring') {
        const r = lerp(p.r0, p.r1, ease.outCubic(k));
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = p.col;
        const n = Math.max(8, Math.floor(r * 1.5));
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU; ctx.fillRect(Math.round(p.x + Math.cos(a) * r), Math.round(p.y + Math.sin(a) * r * (p.sq || 1)), 1, 1); }
        ctx.globalAlpha = 1;
        continue;
      }
      let s = p.size;
      if (p.shrink) s = Math.max(1, Math.round(p.size * (1 - k)));
      ctx.globalAlpha = p.fade ? Math.min(1, (1 - k) * 1.6) : 1;
      ctx.fillStyle = p.col;
      if (p.kind === 'leaf') {
        const f = Math.floor((p.t * 10 + p.ph) % 3);
        ctx.fillRect(Math.round(p.x), Math.round(p.y), f === 1 ? 1 : 2, f === 1 ? 2 : 1);
      } else if (p.kind === 'streak') {
        ctx.globalAlpha = Math.sin(k * Math.PI) * (p.a || 0.6);
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.len, 1);
      } else ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    }
    ctx.globalAlpha = 1;
  },
  dust(x, y, n, dir = 0, col = '#f3ead9', up = 1) {
    for (let i = 0; i < n; i++)
      this.add({ x: x + rnd(-3, 3), y: y - rnd(0, 2) * up, vx: dir * rnd(10, 40) + rnd(-25, 25), vy: -rnd(8, 30) * up, g: 40 * up, drag: 4, life: rnd(0.25, 0.5), size: Math.round(rnd(1, 3)), shrink: 1, fade: 1, col });
  },
  sparkle(x, y, n, col = '#fff6c8', spd = 50) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(spd * 0.4, spd); this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 3, life: rnd(0.3, 0.6), size: 1, fade: 1, col }); }
  },
  // break a sprite into its pixels
  shatter(img, data, dx, dy, flipX, flipY, force = 1) {
    const w = img.width, h = img.height, d = data.data;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const o = (j * w + i) * 4;
        if (d[o + 3] < 10) continue;
        const X = dx + (flipX ? w - 1 - i : i), Y = dy + (flipY ? h - 1 - j : j);
        const cx = dx + w / 2, cy = dy + h * 0.55;
        const a = Math.atan2(Y - cy, X - cx) + rnd(-0.4, 0.4);
        const s = rnd(40, 140) * force;
        this.add({ x: X, y: Y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 70 * force, g: 420, drag: 1.2, life: rnd(0.5, 0.9), size: 1, fade: 1, col: `rgb(${d[o]},${d[o + 1]},${d[o + 2]})` });
      }
  },
};

// ambient light motes (screen space)
const Motes = {
  list: [],
  init() { const R = new Rng(5); this.list = []; for (let i = 0; i < 26; i++) this.list.push({ x: R.range(0, VW), y: R.range(0, VH), s: R.range(4, 12), ph: R.range(0, TAU), p: R.range(0.2, 0.9) }); },
  draw(ctx, t, camX, camY, wind = 0) {
    for (const m of this.list) {
      const X = ((m.x - camX * m.p * 0.3 + t * m.s * (1 + wind * 8) * (wind ? -1 : 0.4) + Math.sin(t * 0.7 + m.ph) * 6) % VW + VW) % VW;
      const Y = ((m.y - camY * m.p * 0.3 - t * m.s * 0.5 + Math.cos(t * 0.9 + m.ph) * 4) % VH + VH) % VH;
      const a = 0.35 + 0.35 * Math.sin(t * 2 + m.ph);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fffbe6';
      ctx.fillRect(Math.round(X), Math.round(Y), 1, 1);
    }
    ctx.globalAlpha = 1;
  },
};
