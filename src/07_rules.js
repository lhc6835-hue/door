// ---------- stage rules ----------
function makeRule(o) {
  return Object.assign({
    canJump() { return true; },
    onJump() {},
    onJumpDenied(G, p) { Sfx.play('deny'); FX.dust(p.cx, p.feetY, 3, 0, '#b9b2a8', p.gdir); },
    onLand() {}, update() {}, drawWorld() {}, drawFront() {}, hud() {},
    onDeath() {}, onRespawn() {}, onCheckpoint() {}, onPickup() {},
    input(i) { return i; },
  }, o);
}

// small HUD helpers
const HUD = {
  plate(ctx, X, Y, W, H, col = 'rgba(30,28,40,0.55)') { prect(ctx, X, Y, W, H, col, 2); },
  feather(ctx, X, Y, full) {
    const rows = ['..##', '.###', '.##.', '###.', '##..', '#...'];
    ctx.fillStyle = full ? '#ffffff' : 'rgba(255,255,255,0.22)';
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') ctx.fillRect(X + i, Y + j, 1, 1); });
  },
};

const RULES = {
  plain: () => makeRule({}),

  // jump budget, refilled at lanterns; feathers give one more
  limit: n => makeRule({
    max: n, left: n, pulse: 0, shake: 0,
    canJump() { return this.left > 0; },
    onJump() { this.left--; this.pulse = 0.25; },
    onJumpDenied(G, p) { Sfx.play('deny'); this.shake = 0.3; FX.dust(p.cx, p.feetY, 4, 0, '#b9b2a8', p.gdir); },
    onCheckpoint() { if (this.left < this.max) this.left = this.max; this.pulse = 0.3; },
    onRespawn(G) { this.left = this.max; G.level.items.forEach(i => (i.taken = false)); },
    onPickup(G, it) { if (it.type === 'f') { this.left++; this.pulse = 0.3; } },
    update(G, dt) { this.pulse = Math.max(0, this.pulse - dt); this.shake = Math.max(0, this.shake - dt); },
    hud(ctx, G, y) {
      const n = Math.max(this.max, this.left);
      const W = n * 10 + 8;
      const sx = this.shake > 0 ? Math.round(Math.sin(this.shake * 60) * 2) : 0;
      HUD.plate(ctx, 8 + sx, y, W, 19);
      for (let i = 0; i < n; i++) {
        const pop = this.pulse > 0 && i === this.left - 1 ? -1 : 0;
        ctx.globalAlpha = i < this.left ? 1 : 0.22;
        ctx.drawImage(Art.feather, 12 + sx + i * 10, y + 3 + pop);
        ctx.globalAlpha = 1;
      }
    },
  }),

  double: () => makeRule({ airJumps: 1 }),

  // "mugunghwa kkochi pieotseumnida"
  mugung: () => makeRule({
    syl: ['무', '궁', '화', '꽃', '이', '피', '었', '습', '니', '다'],
    notes: [392, 392, 440, 392, 330, 392, 392, 440, 392, 330],
    state: 'pause', t: 0, dur: 1.2, idx: 0, times: [], caught: 0, R: new Rng(77),
    plan() {
      const R = this.R;
      const total = R.range(1.3, 3.6);
      const w = []; let s = 0;
      for (let i = 0; i < 10; i++) { const v = R.range(0.6, 1.4) * (R.next() < 0.25 ? 0.4 : 1); w.push(v); s += v; }
      let acc = 0; this.times = w.map(v => (acc += (v / s) * total));
      this.dur = total; this.idx = 0;
    },
    go(st, d) { this.state = st; this.t = 0; this.dur = d; },
    update(G, dt) {
      this.t += dt; this.caught = Math.max(0, this.caught - dt);
      const p = G.player;
      if (this.state === 'pause' && this.t > this.dur) { this.plan(); this.go('sing', this.dur); }
      else if (this.state === 'sing') {
        while (this.idx < 10 && this.t >= this.times[this.idx] - this.times[0] * 0.999) { Sfx.play('syll', this.notes[this.idx]); this.idx++; }
        if (this.idx >= 10 && this.t > this.dur - this.times[0] + 0.05) this.go('turn', 0.22);
      } else if (this.state === 'turn' && this.t > this.dur) this.go('look', this.R.range(1.2, 2.2));
      else if (this.state === 'look') {
        if (this.t > 0.12 && !p.dead && (Math.abs(p.vx) > 6 || !p.grounded)) { this.caught = 0.6; Sfx.play('caught'); G.kill('caught'); this.go('pause', 1.4); }
        else if (this.t > this.dur) this.go('back', 0.25);
      } else if (this.state === 'back' && this.t > this.dur) this.go('pause', 0.35);
    },
    onRespawn() { this.go('pause', 1.1); },
    drawWorld(ctx, G) {
      const m = G.level.marks.T && G.level.marks.T[0];
      if (!m) return;
      const looking = this.state === 'look' || (this.state === 'turn' && this.t > 0.11) || this.caught > 0;
      const img = looking ? Art.scarecrow.front : Art.scarecrow.back;
      const bob = this.state === 'sing' ? Math.round(Math.sin(G.time * 8) * 0.6) : 0;
      ctx.drawImage(img, Math.round(m.x - img.width / 2), m.y - img.height + bob);
      if (looking) {
        const e = this.caught > 0 ? 1 : 0.5 + 0.3 * Math.sin(G.time * 10);
        drawGlow(ctx, m.x - 2, m.y - img.height + 9, 6, '#ff5a4f', e * 0.6);
        drawGlow(ctx, m.x + 1, m.y - img.height + 9, 6, '#ff5a4f', e * 0.6);
      }
    },
    hud(ctx, G) {
      const looking = this.state === 'look' || (this.state === 'turn' && this.t > 0.11);
      const W = 10 * 14 + 12, X = Math.round(VW / 2 - W / 2), Y = 8;
      HUD.plate(ctx, X, Y, W, 17, looking ? 'rgba(150,40,45,0.75)' : 'rgba(30,28,40,0.55)');
      ctx.font = '11px Galmuri11'; ctx.textBaseline = 'top'; ctx.textAlign = 'center';
      for (let i = 0; i < 10; i++) {
        const lit = this.state === 'sing' ? i < this.idx : looking || this.state === 'back';
        ctx.fillStyle = lit ? (looking ? '#ffd9d4' : '#fff3c4') : 'rgba(255,255,255,0.28)';
        const jump = this.state === 'sing' && i === this.idx - 1 ? -1 : 0;
        ctx.fillText(this.syl[i], X + 13 + i * 14, Y + 3 + jump);
      }
      ctx.textAlign = 'left';
    },
  }),

  invert: () => makeRule({
    input(i) { return Object.assign({}, i, { left: i.right, right: i.left }); },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 30, 12);
      ctx.fillStyle = '#fff3c4';
      // ⇄ drawn by hand
      const a = (x0, y0, d) => { ctx.fillRect(x0, y0, 9, 1); ctx.fillRect(d > 0 ? x0 + 7 : x0 + 1, y0 - 1, 1, 3); ctx.fillRect(d > 0 ? x0 + 6 : x0 + 2, y0 - 2, 1, 5); };
      a(17, y + 4, -1); a(17, y + 8, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(12, y + 3, 2, 6); ctx.fillRect(30, y + 3, 2, 6);
    },
  }),

  // gusts from the right; walls on your right shelter you
  wind: () => makeRule({
    windDir: -1, state: 'calm', t: 0, dur: 2.2, s: 0, eff: 0, windNow: false, windMax: 1, R: new Rng(9),
    update(G, dt) {
      this.t += dt;
      if (this.t > this.dur) {
        this.t = 0;
        if (this.state === 'calm') { this.state = 'warn'; this.dur = 0.9; }
        else if (this.state === 'warn') { this.state = 'gust'; this.dur = this.R.range(1.5, 2.0); Sfx.play('gust'); }
        else { this.state = 'calm'; this.dur = this.R.range(1.8, 2.8); }
      }
      const target = this.state === 'gust' ? 1 : this.state === 'warn' ? 0.12 : 0;
      this.s = approach(this.s, target, dt * (target > this.s ? 4 : 2.5));
      const p = G.player, L = G.level;
      // shelter: solid within 2 tiles upwind at body height
      let shel = 1;
      const tx0 = Math.floor((p.x + p.w) / TILE);
      for (let k = 0; k <= 2 && shel === 1; k++)
        for (const yy of [p.y + 3, p.y + p.h - 3]) if (L.solid(tx0 + k, Math.floor(yy / TILE))) { shel = 0.12; break; }
      this.eff = this.s * shel;
      this.windNow = this.eff > 0.2;
      this.windMax = lerp(1, 0.38, clamp(this.eff, 0, 1));
      G.wind = this.s;
      // visuals
      if (this.s > 0.05) {
        if (Math.random() < this.s * 0.9) FX.add({ kind: 'streak', x: G.cam.x + VW + 10, y: G.cam.y + rnd(0, VH), vx: -rnd(380, 520), life: rnd(0.5, 0.9), len: Math.floor(rnd(6, 16)), col: '#ffffff', a: 0.55 * this.s });
        if (Math.random() < this.s * 0.35) FX.add({ kind: 'leaf', x: G.cam.x + VW + 6, y: G.cam.y + rnd(0, VH), vx: -rnd(180, 300), vy: rnd(-20, 30), life: rnd(1.4, 2.2), col: Math.random() < 0.5 ? '#7fc15d' : '#f2b25c', ph: rnd(0, 3), wob: 6 });
      }
    },
    preMove(G, p, inp, dt) {
      if (!p.grounded && this.eff > 0) p.vx += this.windDir * 560 * this.eff * dt;
    },
    onRespawn() { this.state = 'calm'; this.t = 0; this.dur = 1.6; this.s = 0; },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 30, 12);
      // windsock
      ctx.fillStyle = '#d8d2c8'; ctx.fillRect(31, y + 2, 1, 9);
      const s = this.s;
      for (let i = 0; i < 4; i++) {
        const len = 4;
        const droop = Math.round((1 - s) * (i + 1) * 1.2);
        ctx.fillStyle = i % 2 ? '#ffffff' : '#ef6b5b';
        ctx.fillRect(30 - (i + 1) * len, y + 3 + droop, len, 2);
      }
    },
  }),

  gravity: () => makeRule({}),

  ghost: () => makeRule({
    glint: 0,
    update(G, dt) {
      this.glint -= dt;
      if (this.glint < 0) {
        this.glint = 0.5;
        const L = G.level, keys = [...L.reveal.keys()].filter(k => !L.reveal.get(k));
        const vis = keys.filter(k => { const x = (k % L.w) * TILE, y = Math.floor(k / L.w) * TILE; return x > G.cam.x - 12 && x < G.cam.x + VW && y > G.cam.y - 12 && y < G.cam.y + VH; });
        if (vis.length) {
          const k = vis[Math.floor(Math.random() * vis.length)];
          const x = (k % L.w) * TILE + rnd(2, 10), y = Math.floor(k / L.w) * TILE + 1;
          FX.add({ x, y, life: 0.45, col: '#ffffff', kind: 'glow', r: 4, a: 0.7 });
          FX.add({ x, y, life: 0.45, col: '#ffffff', fade: 1 });
        }
      }
    },
  }),

  jet: () => makeRule({
    fuel: 100, max: 100, burn: false, puff: 0, jet: true,
    preMove(G, p, inp, dt) {
      this.burn = false;
      if (p.grounded && this.fuel < this.max) { this.fuel = Math.min(this.max, this.fuel + 160 * dt); }
      if (!p.grounded && inp.jumpDown && this.fuel > 0 && (!p.jumping || p.vy * p.gdir > -150)) {
        p.vy -= 1700 * dt * p.gdir;
        if (p.vy * p.gdir < -180) p.vy = -180 * p.gdir;
        this.fuel = Math.max(0, this.fuel - 52 * dt);
        this.burn = true;
        p.jumping = false;
        this.puff -= dt;
        if (this.puff <= 0) {
          this.puff = 0.035;
          const bx = p.cx - p.face * 5, by = p.y + 16;
          FX.add({ x: bx + rnd(-1, 1), y: by, vx: rnd(-10, 10), vy: rnd(60, 110), life: rnd(0.12, 0.22), col: Math.random() < 0.5 ? '#ffd36e' : '#ff8a4c', size: 2, shrink: 1 });
          FX.add({ x: bx, y: by + 4, vx: rnd(-20, 20), vy: rnd(20, 50), drag: 3, life: rnd(0.4, 0.7), col: '#e8e4de', size: 2, shrink: 1, fade: 1 });
        }
      }
    },
    onCheckpoint() { this.fuel = this.max; },
    onRespawn(G) { this.fuel = this.max; G.level.items.forEach(i => (i.taken = false)); },
    onPickup(G, it) { if (it.type === 'j') { this.fuel = this.max; it.back = 3; } },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 58, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(13, y + 4, 48, 4);
      const w = Math.round((this.fuel / this.max) * 48);
      ctx.fillStyle = this.fuel < 25 ? '#ff6b5b' : '#ffd36e'; ctx.fillRect(13, y + 4, w, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(13, y + 4, w, 1);
    },
  }),

  bees: () => makeRule({
    x: -999, delay: 1.6, buzz: 0, bees: true,
    init(G) { this.x = G.level.start.x - 230; },
    update(G, dt) {
      const p = G.player;
      if (p.dead) return;
      this.delay -= dt;
      if (this.delay > 0) return;
      const d = p.cx - this.x;
      const sp = d > 300 ? 170 : d > 190 ? 104 : 84;
      this.x += sp * dt;
      if (p.cx < this.x - 2) G.kill('bees');
    },
    onRespawn(G) { this.x = G.respawn.x - 210; this.delay = 1.1; },
    drawFront(ctx, G) {
      const t = G.time, X = this.x;
      if (X < G.cam.x - 80) return;
      // haze, stepped bands
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = `rgba(60,45,20,${0.06 + i * 0.03})`;
        const x0 = Math.max(G.cam.x, X - 120 + i * 18);
        ctx.fillRect(x0, G.cam.y, X - 120 + (i + 1) * 18 - x0 + (i === 5 ? 0 : 0), VH);
      }
      ctx.fillStyle = 'rgba(60,45,20,0.24)';
      ctx.fillRect(G.cam.x, G.cam.y, Math.max(0, X - 120 - G.cam.x), VH);
      for (let i = 0; i < 90; i++) {
        const r1 = hash2(i, 1, 3), r2 = hash2(i, 2, 3), r3 = hash2(i, 3, 3);
        const bx = X - r1 * r1 * 70 + Math.sin(t * (6 + r3 * 5) + i) * 5;
        const by = G.cam.y + ((r2 * VH + t * (r3 - 0.5) * 30) % VH + VH) % VH + Math.cos(t * (7 + r1 * 4) + i) * 4;
        const img = Art.bee[Math.floor(t * 30 + i) % 2];
        ctx.drawImage(img, Math.round(bx), Math.round(by));
      }
    },
    hud(ctx, G, y) {
      const p = G.player;
      const d = Math.max(0, p.cx - this.x);
      HUD.plate(ctx, 8, y, 58, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(13, y + 4, 48, 4);
      const w = Math.round(clamp(d / 300, 0, 1) * 48);
      ctx.fillStyle = d < 90 ? '#ff6b5b' : '#f5c542'; ctx.fillRect(13, y + 4, w, 4);
    },
  }),
};

// ---------- chapter 2 rules ----------
Object.assign(RULES, {
  // every jump leaves a copy of you behind; copies are one-way platforms for a few seconds
  copy: () => makeRule({
    max: 3, life: 3.2,
    onJump(G, p, kind) {
      if (kind !== 'ground') return;
      const L = G.level, copies = L.plats.filter(o => o.type === 'copy');
      if (copies.length >= this.max) L.plats.splice(L.plats.indexOf(copies[0]), 1);
      const o = { type: 'copy', x: p.x - 2, y: p.y, w: p.w + 4, h: 4, life: this.life, face: p.face, period: 0, phase: 0, dx: 0, dy: 0 };
      o.x0 = o.px = o.x; o.y0 = o.py = o.y;
      L.plats.push(o); Sfx.play('copy');
    },
    update(G, dt) {
      const L = G.level;
      for (let i = L.plats.length - 1; i >= 0; i--) {
        const o = L.plats[i];
        if (o.type !== 'copy') continue;
        o.life -= dt;
        if (o.life <= 0) { L.plats.splice(i, 1); FX.sparkle(o.x + o.w / 2, o.y + 10, 8, '#ffffff', 30); }
      }
    },
    onRespawn(G) { G.level.plats = G.level.plats.filter(o => o.type !== 'copy'); },
    hud(ctx, G, y) {
      const c = G.level.plats.filter(o => o.type === 'copy');
      HUD.plate(ctx, 8, y, 3 * 9 + 8, 12);
      for (let i = 0; i < 3; i++) {
        const o = c[i];
        ctx.fillStyle = o ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.2)';
        const h = o ? Math.max(1, Math.round((o.life / this.life) * 6)) : 6;
        ctx.fillRect(13 + i * 9, y + 3 + (6 - h), 5, h);
      }
    },
  }),

  // the lights go out for a while; only you, the lamps and the door stay visible
  blackout: () => makeRule({
    state: 'on', t: 0, dur: 3.2, dark: 0, buf: null,
    update(G, dt) {
      this.t += dt;
      if (this.t > this.dur) {
        this.t = 0;
        if (this.state === 'on') { this.state = 'warn'; this.dur = 0.8; }
        else if (this.state === 'warn') { this.state = 'off'; this.dur = 2.4; Sfx.play('dark'); }
        else { this.state = 'on'; this.dur = 2.8; Sfx.play('ding'); }
      }
      this.dark = this.state === 'off' ? 1 : this.state === 'warn' ? (Math.floor(this.t * 10) % 3 === 0 ? 0.75 : 0) : 0;
    },
    onRespawn() { this.state = 'on'; this.t = 0; this.dur = 2.2; },
    drawFront(ctx, G) {
      if (!this.dark) return;
      if (!this.buf) [this.buf, this.bx] = mk(VW, VH);
      const x = this.bx, vx = G.view.x, vy = G.view.y, L = G.level, p = G.player;
      x.globalCompositeOperation = 'source-over';
      x.clearRect(0, 0, VW, VH);
      x.fillStyle = `rgba(10,12,22,${0.94 * this.dark})`; x.fillRect(0, 0, VW, VH);
      x.globalCompositeOperation = 'destination-out';
      const hole = (X, Y, r) => { const g = x.createRadialGradient(X, Y, r * 0.35, X, Y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); };
      if (!p.dead) hole(p.cx - vx, p.cy - vy, 30);
      for (const c of L.checkpoints) if (c.on) hole(c.x - vx, c.y - 10 - vy, 22);
      if (L.door) hole(L.door.x - vx, L.door.y - 14 - vy, 22);
      ctx.drawImage(this.buf, vx, vy);
    },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 30, 12);
      const on = this.state !== 'off';
      ctx.fillStyle = on ? '#fff4c8' : 'rgba(255,255,255,0.25)';
      ctx.fillRect(19, y + 2, 8, 5); ctx.fillRect(21, y + 7, 4, 2); ctx.fillRect(22, y + 9, 2, 1);
      if (this.state === 'warn') { ctx.fillStyle = '#ff6b5b'; ctx.fillRect(31, y + 3, 2, 5); }
    },
  }),

  // late for work: you never stop; arrows only choose the direction
  autorun: () => makeRule({
    dir: 0, // stands still until the first key, then never stops
    input(i) {
      if (i.left && !i.right) this.dir = -1; else if (i.right && !i.left) this.dir = 1;
      else if (!this.dir && (i.jumpPressed || i.jumpDown)) this.dir = 1;
      return Object.assign({}, i, { left: this.dir < 0, right: this.dir > 0 });
    },
    onRespawn() { this.dir = 0; },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 30, 12);
      ctx.fillStyle = '#fff4c8';
      if (!this.dir) { ctx.fillStyle = 'rgba(255,244,200,' + (0.5 + 0.5 * Math.sin(G.time * 6)) + ')'; ctx.fillRect(19, y + 3, 2, 6); ctx.fillRect(24, y + 3, 2, 6); return; }
      const d = this.dir, cx = 22;
      ctx.fillRect(cx - 5, y + 5, 10, 2);
      for (let i = 0; i < 4; i++) ctx.fillRect(cx + d * (3 + i), y + 2 + i, 1, 8 - i * 2);
    },
  }),

  // each jump flips which file folders are solid
  toggle: () => makeRule({
    onJump(G) { G.toggleAB(); },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 30, 12);
      const L = G.level;
      const blk = (X, kind) => { const on = L.tog === kind; ctx.fillStyle = kind === 'a' ? (on ? '#5b8def' : 'rgba(91,141,239,0.3)') : (on ? '#ef6a5b' : 'rgba(239,106,91,0.3)'); ctx.fillRect(X, y + 3, 7, 6); };
      blk(13, 'a'); blk(24, 'b');
    },
  }),

  walljump: () => makeRule({ wallJump: true }),

  // overtime: the clock only runs while you move
  overtime: () => makeRule({
    sc: 1,
    timeScale(G) {
      const p = G.player;
      if (p.dead) return 1;
      this.sc = clamp(Math.abs(p.vx + p.carryVx) / 96 + (p.grounded ? 0 : 1), 0, 1);
      return this.sc;
    },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 30, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(18, y + 2, 9, 1); ctx.fillRect(18, y + 9, 9, 1); ctx.fillRect(17, y + 3, 1, 6); ctx.fillRect(27, y + 3, 1, 6);
      const a = G.level.clock * 2;
      ctx.fillRect(22, y + 5, 1, 1);
      ctx.fillRect(22 + Math.round(Math.cos(a) * 2), y + 5 + Math.round(Math.sin(a) * 2), 1, 1);
      ctx.fillStyle = this.sc > 0.05 ? '#7ee08a' : '#ff6b5b'; ctx.fillRect(31, y + 3, 2, 6);
    },
  }),

  // leave before the lights go off: each lantern gives you a fresh countdown
  deadline: limit => makeRule({
    limit, left: limit, tickAt: 0,
    update(G, dt) {
      if (G.player.dead || G.exit) return;
      this.left -= dt;
      if (this.left < 5 && Math.ceil(this.left) !== this.tickAt) { this.tickAt = Math.ceil(this.left); Sfx.play('tick'); }
      if (this.left <= 0) { this.left = 0; G.kill('time'); }
    },
    onCheckpoint() { this.left = this.limit; },
    onRespawn() { this.left = this.limit; },
    hud(ctx, G, y) {
      const s = Math.max(0, this.left);
      const str = s.toFixed(1);
      HUD.plate(ctx, 8, y, 44, 14);
      UI.text(ctx, str, 46, y + 1, s < 5 ? '#ff8a7a' : '#fff4c8', 11, 'right', true, null);
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(13, y + 4, 1, 6); ctx.fillRect(13, y + 4, 4, 1);
    },
  }),
});

// ---------- chapter 3 rules ----------
const _silhouette = new Map();
function silhouetteOf(img, col) {
  const k = img; if (_silhouette.has(k)) return _silhouette.get(k);
  const [c, x] = mk(img.width, img.height);
  x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  _silhouette.set(k, c); return c;
}
Object.assign(RULES, {
  // the cold: standing still freezes you; a burning drum warms you up
  cold: () => makeRule({
    temp: 1, warn: 0,
    update(G, dt) {
      const p = G.player;
      if (p.dead || G.exit) return;
      const near = G.level.heaters.some(h => Math.abs(h.x - p.cx) < 40 && Math.abs(h.y - (p.y + p.h)) < 40);
      const moving = Math.abs(p.vx + p.carryVx) > 20 || !p.grounded;
      if (near) this.temp = Math.min(1, this.temp + 0.7 * dt);
      else this.temp -= (moving ? 0.055 : 0.32) * dt;
      if (this.temp < 0.3 && Math.random() < 0.3) FX.add({ x: p.cx + rnd(-6, 6), y: p.y + rnd(0, p.h), vy: -rnd(5, 15), life: 0.6, col: '#cfeaff', fade: 1 });
      if (this.temp <= 0) { this.temp = 0; Sfx.play('freeze'); G.kill('cold'); }
    },
    onCheckpoint() { this.temp = 1; },
    onRespawn() { this.temp = 1; },
    drawFront(ctx, G) {
      if (this.temp > 0.4) return;
      const a = (0.4 - this.temp) / 0.4 * 0.5;
      ctx.fillStyle = `rgba(200,235,255,${a})`;
      const v = G.view;
      ctx.fillRect(v.x, v.y, VW, 6); ctx.fillRect(v.x, v.y + VH - 6, VW, 6); ctx.fillRect(v.x, v.y, 6, VH); ctx.fillRect(v.x + VW - 6, v.y, 6, VH);
    },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 58, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(13, y + 4, 48, 4);
      const w = Math.round(clamp(this.temp, 0, 1) * 48);
      ctx.fillStyle = this.temp < 0.3 ? '#8fd3ff' : this.temp < 0.6 ? '#ffd36e' : '#ff8a5b';
      ctx.fillRect(13, y + 4, w, 4);
    },
  }),

  // everything is springy: you bounce on landing; hold jump to bounce higher
  bounce: () => makeRule({
    canJump() { return false; },
    onJumpDenied() {},
    update(G, dt) {
      const p = G.player;
      if (p.dead || G.exit || !p.grounded) return;
      p.vy = -(Input.down.jump ? 390 : 240);
      p.grounded = false; p.jumping = false;
      Sfx.play('boing'); FX.dust(p.cx, p.y + p.h, 4, 0, '#f4f8fc');
    },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 30, 12);
      ctx.fillStyle = '#fff4c8';
      const b = Math.round(Math.abs(Math.sin(G.time * 5)) * 3);
      ctx.fillRect(19, y + 2 + (3 - b), 8, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(16, y + 9, 14, 1);
    },
  }),

  // your own footprints: two seconds behind, your shadow walks the same path
  echo: () => makeRule({
    delay: 240, hist: [], age: 0,
    update(G, dt) {
      const p = G.player;
      if (p.dead || G.exit) return;
      this.hist.push([p.x, p.y, p.face, p.frame()]);
      if (this.hist.length > this.delay + 2) this.hist.shift();
      this.age += dt;
      const g = this.ghost();
      if (g && Math.abs(g[0] - p.x) < p.w - 2 && Math.abs(g[1] - p.y) < p.h - 4) G.kill('echo');
    },
    ghost() { return this.hist.length > this.delay ? this.hist[this.hist.length - 1 - this.delay] : null; },
    onRespawn() { this.hist = []; this.age = 0; },
    drawWorld(ctx, G) {
      const g = this.ghost();
      if (!g) return;
      const img = silhouetteOf(g[3], '#1b2238');
      ctx.save(); ctx.globalAlpha = 0.75;
      ctx.translate(snap(g[0] + 3.5), snap(g[1] + 21)); ctx.scale(g[2] * MAN_NATIVE_FACE, 1);
      ctx.drawImage(img, -MAN_AX, -MAN_AY); ctx.restore();
      drawGlow(ctx, g[0] + 3.5, g[1] + 8, 10, '#6f86c8', 0.25);
    },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 58, 12);
      const k = clamp(this.hist.length / this.delay, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(13, y + 4, 48, 4);
      ctx.fillStyle = k >= 1 ? '#8aa0d8' : 'rgba(138,160,216,0.6)'; ctx.fillRect(13, y + 4, Math.round(k * 48), 4);
    },
  }),

  // heavy snowfall: you float
  floaty: () => makeRule({ gravMul: 0.42, fallMul: 0.5, jumpV: 250 }),
});

// ---------- chapter 4 rules ----------
const HUDX = {
  metronome(ctx, y, k, tick) {
    // a little pendulum swinging with the beat
    HUD.plate(ctx, 8, y, 30, 14);
    const a = Math.sin(k * Math.PI) * 0.6 * (tick ? 1 : -1);
    ctx.fillStyle = '#d4a84a';
    for (let s = 0; s < 9; s++) ctx.fillRect(Math.round(23 + Math.sin(a) * s), Math.round(y + 3 + Math.cos(a) * s), 1, 1);
    ctx.fillRect(Math.round(22 + Math.sin(a) * 9), Math.round(y + 2 + Math.cos(a) * 9), 3, 2);
  },
};
Object.assign(RULES, {
  // tick-tock: you jump by yourself on every beat
  autojump: (beat = 0.85) => makeRule({
    beat, t: 0, n: 0,
    canJump() { return false; }, onJumpDenied() {},
    update(G, dt) {
      const p = G.player;
      if (p.dead || G.exit) return;
      this.t += dt;
      if (this.t >= this.beat) {
        this.t -= this.beat; this.n++;
        Sfx.play('tock');
        if (p.grounded) { p.doJump(G, 330); p.jumping = false; Sfx.play('jump'); }
      }
    },
    onRespawn() { this.t = 0; },
    hud(ctx, G, y) { HUDX.metronome(ctx, y, this.t / this.beat, this.n % 2); },
  }),

  // metronome: the two kinds of blocks swap on every beat
  beat: (period = 0.9) => makeRule({
    period, t: 0, n: 0,
    update(G, dt) {
      if (G.player.dead || G.exit) return;
      this.t += dt;
      if (this.t >= this.period) { this.t -= this.period; this.n++; G.toggleAB(); Sfx.play('tock'); }
    },
    onRespawn(G) { this.t = 0; G.level.tog = 'a'; G.level.phase.clear(); },
    hud(ctx, G, y) {
      HUDX.metronome(ctx, y, this.t / this.period, this.n % 2);
      const on = G.level.tog === 'a';
      ctx.fillStyle = on ? '#5b8def' : 'rgba(91,141,239,0.3)'; ctx.fillRect(42, y + 3, 7, 7);
      ctx.fillStyle = !on ? '#ef6a5b' : 'rgba(239,106,91,0.3)'; ctx.fillRect(51, y + 3, 7, 7);
    },
  }),

  // counter-rotation: every jump runs the clockwork backwards
  reverse: () => makeRule({
    dir: 1,
    timeScale() { return this.dir; },
    onJump() { this.dir = -this.dir; Sfx.play('tock'); },
    onRespawn() { this.dir = 1; },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 30, 12);
      ctx.fillStyle = '#d4a84a';
      const a0 = G.level.clock * 3;
      for (let i = 0; i < 6; i++) { const a = a0 + i * 0.7; ctx.fillRect(Math.round(23 + Math.cos(a) * 4), Math.round(y + 6 + Math.sin(a) * 4), 1, 1); }
      ctx.fillStyle = this.dir > 0 ? '#7ee08a' : '#ff8a7a'; ctx.fillRect(31, y + 3, 2, 6);
    },
  }),

  // in the air the world slows down; on the ground it races
  airslow: () => makeRule({
    timeScale(G) { const p = G.player; return p.dead ? 1 : p.grounded ? 1.6 : 0.35; },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 30, 12);
      const g = G.player.grounded;
      ctx.fillStyle = g ? '#ff8a7a' : '#7ee08a';
      ctx.fillRect(14, y + 4, g ? 16 : 4, 4);
    },
  }),

  // wind-up: you run down; keys wind you back up
  windup: (drain = 0.12) => makeRule({
    drain, energy: 1, speedMul: 1, stop: 0,
    update(G, dt) {
      const p = G.player;
      if (p.dead || G.exit) return;
      this.energy = Math.max(0, this.energy - this.drain * dt);
      this.speedMul = 0.55 + 0.45 * this.energy;
      if (this.energy <= 0) { p.frozen = true; this.stop += dt; if (this.stop > 0.6) G.kill('windup'); }
    },
    onPickup(G, it) { if (it.type === 'k') { this.energy = 1; it.back = 6; Sfx.play('windup'); } },
    onCheckpoint() { this.energy = 1; },
    onRespawn(G) { this.energy = 1; this.stop = 0; G.player.frozen = false; G.level.items.forEach(i => (i.taken = false)); },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 58, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(13, y + 4, 48, 4);
      ctx.fillStyle = this.energy < 0.3 ? '#ff8a7a' : '#d4a84a'; ctx.fillRect(13, y + 4, Math.round(this.energy * 48), 4);
    },
  }),

  // hourglass: gravity turns over on its own
  autoflip: (period = 2.6) => makeRule({
    period, t: 0,
    update(G, dt) {
      const p = G.player;
      if (p.dead || G.exit) return;
      this.t += dt;
      if (this.t >= this.period) {
        this.t = 0;
        p.gdir = -p.gdir; p.vy = 30 * p.gdir; p.grounded = false; p.on = null;
        Sfx.play('flip'); FX.sparkle(p.cx, p.cy, 10, '#ffe29a', 60);
      }
    },
    onRespawn() { this.t = 0; },
    hud(ctx, G, y) {
      HUD.plate(ctx, 8, y, 30, 14);
      const k = this.t / this.period, warn = this.period - this.t < 0.7;
      ctx.fillStyle = '#d4a84a'; ctx.fillRect(17, y + 2, 11, 1); ctx.fillRect(17, y + 11, 11, 1);
      ctx.fillStyle = warn && Math.floor(G.time * 10) % 2 ? '#ff8a7a' : '#f0d9a0';
      const top = Math.round((1 - k) * 4), bot = Math.round(k * 4);
      ctx.fillRect(19, y + 7 - top, 7, top); ctx.fillRect(19, y + 11 - bot, 7, bot);
      ctx.fillRect(22, y + 6, 1, 2);
    },
  }),
});
