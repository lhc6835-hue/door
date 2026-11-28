// ---------- game ----------
let SCALE = 3;
const snap = v => Math.round(v * SCALE) / SCALE;
const fmtTime = s => { const m = Math.floor(s / 60), r = s - m * 60; return (m ? m + ':' + (r < 10 ? '0' : '') : '') + r.toFixed(m ? 1 : 2); };

const Game = {
  scene: 'title', time: 0, idx: 0, level: null, player: null, rule: null,
  cam: { x: 0, y: 0, px: 0, py: 0 }, look: 0, shake: 0, wind: 0,
  deaths: 0, stageTime: 0, respawn: null, deadT: 0, intro: 0, paused: false, pauseSel: 0,
  exit: null, trans: null, firstStep: true, sel: 0, page: 0, titleT: 0,

  // ---- scene control ----
  go(fn, cx = VW / 2, cy = VH / 2) {
    if (this.trans) return;
    this.trans = { t: 0, phase: 'out', cx, cy, fn };
  },
  startStage(i) {
    this.idx = i;
    const def = STAGES[i];
    this.level = new Level(def);
    this.rule = def.rule();
    const L = this.level;
    this.player = new Player(L.start.x, L.start.y);
    this.respawn = { x: L.start.x, y: L.start.y, g: 1 };
    FX.clear();
    this.rule.init && this.rule.init(this);
    this.deaths = 0; this.stageTime = 0; this.intro = 2.0; this.wind = 0;
    this.exit = null; this.paused = false; this.deadT = 0; this.shake = 0; this.look = 0;
    this.snapCam();
    this.scene = 'play';
  },
  snapCam() {
    const p = this.player, L = this.level;
    this.cam.x = clamp(p.cx - VW / 2, 0, Math.max(0, L.w * TILE - VW));
    this.cam.y = clamp(p.cy - VH / 2, 0, Math.max(0, L.h * TILE - VH));
    this.cam.px = this.cam.x; this.cam.py = this.cam.y;
  },

  // ---- play ----
  kill(why) {
    const p = this.player;
    if (p.dead || this.exit) return;
    p.dead = true; this.deaths++;
    const img = p.frame();
    const { x, y } = this.spriteXY(p, 1);
    FX.shatter(img, Man.pixels.get(img), Math.round(x), Math.round(y), p.face * MAN_NATIVE_FACE < 0, p.gdir < 0, 1);
    FX.add({ kind: 'ring', x: p.cx, y: p.cy, r0: 2, r1: 18, life: 0.35, col: '#ffffff' });
    this.shake = 0.3; this.deadT = 0.65;
    Sfx.play('die');
    // hidden tiles near the death spot show themselves
    const L = this.level;
    for (const [k, v] of L.reveal) {
      const tx = k % L.w, ty = Math.floor(k / L.w);
      const dx = tx * TILE + 6 - p.cx, dy = ty * TILE + 6 - p.cy;
      if (!v && dx * dx + dy * dy < 46 * 46) L.reveal.set(k, 0.001);
    }
    this.rule.onDeath(this, why);
  },
  respawnNow() {
    const r = this.respawn, L = this.level;
    this.player.reset(r.x, r.y, r.g);
    for (const s of L.crumble.values()) { s.t = -1; s.gone = false; s.back = 0; }
    L.tog = r.tog || 'a'; L.phase.clear();
    this.rule.onRespawn(this);
    FX.add({ kind: 'ring', x: r.x, y: r.y - 10 * r.g, r0: 16, r1: 2, life: 0.3, col: '#ffffff' });
    FX.sparkle(r.x, r.y - 10 * r.g, 8, '#ffffff', 40);
    Sfx.play('spawn');
  },
  touchCrumble(tx, ty) {
    const s = this.level.crumble.get(ty * this.level.w + tx);
    if (s && s.t < 0 && !s.gone) { s.t = 0; Sfx.play('crack'); }
  },
  inputState() {
    const i = {
      left: Input.down.left, right: Input.down.right,
      jumpDown: Input.down.jump, jumpPressed: this.pendingJump,
    };
    return this.rule.input(i);
  },
  step(dt) {
    if (this.scene !== 'play' || this.paused) return;
    const p = this.player, L = this.level, R = this.rule;
    this.cam.px = this.cam.x; this.cam.py = this.cam.y;
    if (!this.exit && !p.dead) this.stageTime += dt;
    if (this.intro > 0) this.intro -= dt;
    const inp = this.exit ? { left: false, right: false, jumpDown: false, jumpPressed: false } : this.inputState();
    if (this.exit) {
      // walk into the door
      p.px = p.x; p.py = p.y;
      const tx = L.door.x - p.w / 2;
      p.x = approach(p.x, tx, 50 * dt);
      p.anim = Math.abs(p.x - tx) > 0.5 ? 'run' : 'idle';
      if (p.anim === 'run') p.runDist += 50 * dt;
      this.exit.t += dt;
      if (this.exit.t > 0.55 && !this.exit.done) {
        this.exit.done = true;
        this.finishStage();
      }
    } else {
      this.updateWorld(dt);
      R.update(this, dt);
      p.step(this, inp, dt);
      this.applyVents(dt);
    }
    this.pendingJump = false;
    // pickups
    for (const it of L.items) {
      if (it.taken && it.back > 0) { it.back -= dt; if (it.back <= 0) { it.taken = false; FX.sparkle(it.x, it.y, 6, '#ffd36e', 30); } }
      if (it.taken || p.dead) continue;
      if (Math.abs(p.cx - it.x) < 8 && Math.abs(p.cy - it.y) < 14) {
        it.taken = true; R.onPickup(this, it); Sfx.play('pick');
        FX.sparkle(it.x, it.y, 10, it.type === 'f' ? '#ffffff' : '#ffd36e', 60);
        FX.add({ kind: 'ring', x: it.x, y: it.y, r0: 2, r1: 12, life: 0.3, col: '#ffffff' });
      }
    }
    // lanterns
    for (const c of L.checkpoints) {
      c.t += dt;
      if (p.dead) continue;
      const inY = Math.abs(p.feetY - c.y) < 60;
      if (Math.abs(p.cx - c.x) < 8 && inY && this.respawn.c !== c) {
        c.on = true; c.t = 0;
        this.respawn = { x: c.x, y: c.y, g: c.ceil ? -1 : 1, c, tog: L.tog };
        R.onCheckpoint(this, c);
        Sfx.play('check');
        FX.sparkle(c.x, c.ceil ? c.y + 12 : c.y - 12, 12, '#ffe08a', 50);
      }
    }
    // gravity pads
    if (p.flipCd > 0) p.flipCd -= dt;
    for (const pd of L.pads) {
      pd.pulse = Math.max(0, pd.pulse - dt);
      if (p.dead || p.flipCd > 0) continue;
      const zy0 = pd.ceil ? pd.y : pd.y + 4, zy1 = pd.ceil ? pd.y + 8 : pd.y + 12;
      if (p.x + p.w > pd.x + 1 && p.x < pd.x + 11 && p.y + p.h > zy0 && p.y < zy1 && ((pd.ceil && p.gdir < 0) || (!pd.ceil && p.gdir > 0))) {
        p.gdir = -p.gdir; p.vy = 40 * p.gdir; p.flipCd = 0.3; p.grounded = false; pd.pulse = 0.4;
        Sfx.play('flip');
        FX.sparkle(p.cx, p.cy, 12, '#c9bdfb', 70);
      }
    }
    // crumbling tiles
    for (const [k, s] of L.crumble) {
      if (s.gone) {
        s.back -= dt;
        if (s.back <= 0) {
          const tx = k % L.w, ty = Math.floor(k / L.w);
          const X = tx * TILE, Y = ty * TILE;
          if (!(p.x + p.w > X && p.x < X + TILE && p.y + p.h > Y && p.y < Y + TILE)) { s.gone = false; s.t = -1; s.fade = 0.25; }
        }
      } else if (s.t >= 0) {
        s.t += dt;
        if (s.t > 0.45) {
          s.gone = true; s.back = 2.6;
          const tx = k % L.w, ty = Math.floor(k / L.w);
          for (let i = 0; i < 14; i++) FX.add({ x: tx * TILE + rnd(1, 11), y: ty * TILE + rnd(1, 10), vx: rnd(-30, 30), vy: rnd(-40, 10), g: 500, life: rnd(0.5, 0.9), size: Math.round(rnd(1, 3)), col: ['#d9cdb9', '#c2b39c', '#9f8f78', '#7fc15d'][i % 4], fade: 1 });
          Sfx.play('crumble');
        }
      }
      if (s.fade > 0) s.fade -= dt;
    }
    for (const [k, v] of L.reveal) if (v > 0 && v < 1) L.reveal.set(k, Math.min(1, v + dt * 3));
    if (L.phase.size) for (const k of [...L.phase]) { const tx = k % L.w, ty = Math.floor(k / L.w); if (!(p.x + p.w > tx * TILE && p.x < tx * TILE + TILE && p.y + p.h > ty * TILE && p.y < ty * TILE + TILE)) L.phase.delete(k); }
    // door
    if (L.door && !p.dead && !this.exit && p.grounded && Math.abs(p.cx - L.door.x) < 6 && Math.abs(p.feetY - L.door.y) < 4) {
      this.exit = { t: 0 };
      Sfx.play('door');
      FX.sparkle(L.door.x, L.door.y - 14, 14, '#ffe7a3', 60);
    }
    // death / respawn
    if (p.dead) { this.deadT -= dt; if (this.deadT <= 0) this.respawnNow(); }
    // camera
    const lookT = p.dead ? this.look : clamp(p.vx / 96, -1, 1) * 28;
    this.look = lerp(this.look, lookT, 1 - Math.exp(-dt * 2.2));
    const tx = p.cx + this.look - VW / 2;
    const ty = p.cy - VH / 2 + (p.gdir > 0 ? -14 : 14);
    if (!p.dead) {
      this.cam.x += (tx - this.cam.x) * (1 - Math.exp(-dt * 7));
      this.cam.y += (ty - this.cam.y) * (1 - Math.exp(-dt * (p.grounded ? 5 : 3.5)));
    }
    this.cam.x = clamp(this.cam.x, 0, Math.max(0, L.w * TILE - VW));
    this.cam.y = clamp(this.cam.y, 0, Math.max(0, L.h * TILE - VH));
    if (this.shake > 0) this.shake -= dt;
    FX.update(dt);
  },
  updateWorld(dt) {
    const L = this.level, R = this.rule;
    const sc = R.timeScale ? R.timeScale(this) : 1;
    L.clock += dt * sc;
    for (const o of L.plats) {
      o.px = o.x; o.py = o.y;
      if (o.period) {
        const k = 0.5 - 0.5 * Math.cos(TAU * (L.clock / o.period + o.phase));
        o.x = o.x0 + o.dx * k; o.y = o.y0 + o.dy * k;
      }
    }
    for (const o of L.saws) {
      const k = 0.5 - 0.5 * Math.cos(TAU * (L.clock / o.period + o.phase));
      o.x = o.x0 + o.dx * k; o.y = o.y0 + o.dy * k;
    }
    for (const v of L.vents) {
      const was = v.on;
      v.on = !v.pulse || ((L.clock / 3.6 + v.ph) % 1) < 0.58;
      if (v.on && Math.random() < 0.5) FX.add({ kind: 'streak', x: v.x + rnd(1, 10), y: v.bottom - rnd(0, 10), vy: -rnd(140, 220), vx: 0, life: rnd(0.4, 0.7), len: 1, col: '#ffffff', a: 0.5, layer: 'back' });
      if (v.on && Math.random() < 0.5) FX.add({ x: v.x + rnd(1, 11), y: v.bottom - 2, vy: -rnd(120, 200), life: (v.bottom - v.top) / 180, col: '#e6f4fb', fade: 1, layer: 'back' });
      if (was !== v.on && Math.abs(v.x - this.player.cx) < VW) Sfx.play(v.on ? 'gust' : 'dark');
    }
  },
  applyVents(dt) {
    const p = this.player, L = this.level;
    if (p.dead) return;
    for (const v of L.vents) {
      if (!v.on) continue;
      if (p.x + p.w > v.x + 1 && p.x < v.x + TILE - 1 && p.y + p.h > v.top && p.y < v.bottom + 1) {
        p.vy = Math.max(p.vy - 2300 * dt, -230);
        p.grounded = false; p.jumping = false;
      }
    }
  },
  toggleAB() {
    const L = this.level, p = this.player;
    L.tog = L.tog === 'a' ? 'b' : 'a';
    const x0 = Math.floor(p.x / TILE), x1 = Math.floor((p.x + p.w - 0.001) / TILE), y0 = Math.floor(p.y / TILE), y1 = Math.floor((p.y + p.h - 0.001) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (L.char(tx, ty) === L.tog) L.phase.add(ty * L.w + tx);
    Sfx.play('toggle');
  },
  finishStage() {
    const rec = Store.data.cleared[this.idx + 1];
    const best = !rec || this.stageTime < rec.best;
    Store.data.cleared[this.idx + 1] = { best: rec ? Math.min(rec.best, this.stageTime) : this.stageTime, deaths: this.deaths };
    Store.save();
    this.result = { time: this.stageTime, deaths: this.deaths, best, t: 0 };
    const L = this.level;
    this.go(() => { this.scene = 'clear'; }, snap(L.door.x - this.cam.x), snap(L.door.y - 12 - this.cam.y));
  },

  // ---- drawing ----
  spriteXY(p, a) {
    const x = lerp(p.px, p.x, a) + p.w / 2, y = lerp(p.py, p.y, a);
    return { x: x - MAN_AX, y: p.gdir > 0 ? y + p.h - MAN_AY : y - (26 - MAN_AY) };
  },
  drawPlayer(ctx, a) {
    const p = this.player;
    if (p.dead) return;
    const img = p.frame();
    const ix = lerp(p.px, p.x, a) + p.w / 2, iy = lerp(p.py, p.y, a);
    const fy = p.gdir > 0 ? iy + p.h : iy;
    const alpha = this.exit ? clamp(1 - (this.exit.t - 0.25) / 0.3, 0, 1) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(snap(ix), snap(fy));
    ctx.scale(p.face * MAN_NATIVE_FACE, p.gdir);
    if (this.rule.jet) ctx.drawImage(Man.jetpack, -MAN_AX + 10, -MAN_AY + 3 + 9);
    ctx.drawImage(img, -MAN_AX, -MAN_AY);
    ctx.restore();
    if (this.rule.jet && this.rule.burn) drawGlow(ctx, ix - p.face * 5, p.gdir > 0 ? iy + 18 : iy + 3, 10, '#ff9a4c', 0.55);
  },
  drawWorld(ctx, a) {
    const L = this.level, t = this.time;
    let cx = lerp(this.cam.px, this.cam.x, a), cy = lerp(this.cam.py, this.cam.y, a);
    if (this.shake > 0) { cx += rnd(-2, 2) * this.shake * 4; cy += rnd(-2, 2) * this.shake * 4; }
    cx = snap(cx); cy = snap(cy);
    this.view = { x: cx, y: cy };
    BG.draw(ctx, cx, cy, L, t);
    ctx.save();
    ctx.translate(-cx, -cy);
    // static tiles (only the visible part)
    const sx = Math.max(0, Math.floor(cx) - 1), sy = Math.max(0, Math.floor(cy) - 1);
    const sw = Math.min(L.static.width - sx, VW + 3), sh = Math.min(L.static.height - sy, VH + 3);
    if (sw > 0 && sh > 0) ctx.drawImage(L.static, sx, sy, sw, sh, sx, sy, sw, sh);
    // dynamic tiles
    for (const [k, s] of L.crumble) {
      if (s.gone) continue;
      const tx = k % L.w, ty = Math.floor(k / L.w);
      let ox = 0;
      if (s.t >= 0) ox = Math.round(Math.sin(s.t * 70) * (s.t > 0.2 ? 1 : 0.6));
      if (s.fade > 0) ctx.globalAlpha = 1 - s.fade / 0.25;
      ctx.drawImage(Art.crumble[s.t >= 0.15 ? 1 : 0], tx * TILE + ox, ty * TILE);
      ctx.globalAlpha = 1;
    }
    for (const [k, v] of L.reveal) {
      if (!v) continue;
      const tx = k % L.w, ty = Math.floor(k / L.w);
      ctx.globalAlpha = v; ctx.drawImage(Art.glass, tx * TILE, ty * TILE); ctx.globalAlpha = 1;
      if (v < 1) drawGlow(ctx, tx * TILE + 6, ty * TILE + 6, 10, '#dff6ff', (1 - v) * 0.8);
    }
    for (const pd of L.pads) {
      const img = pd.ceil ? Art.pad.down : Art.pad.up;
      const py = pd.ceil ? pd.y : pd.y + TILE - img.height;
      ctx.drawImage(img, pd.x - 1, py);
      const k = 0.35 + 0.2 * Math.sin(t * 4 + pd.x) + pd.pulse;
      drawGlow(ctx, pd.x + 6, pd.ceil ? pd.y + 3 : pd.y + 9, 9, '#a996ff', k);
      // little rising motes
      if (Math.random() < 0.04) FX.add({ x: pd.x + rnd(2, 10), y: pd.ceil ? pd.y + 5 : pd.y + 7, vy: pd.ceil ? 18 : -18, life: 0.7, col: '#d9d0ff', fade: 1, layer: 'back' });
    }
    // belts, vents, toggle blocks, lifts, saws
    for (let ty = Math.max(0, Math.floor(cy / TILE)); ty < Math.min(L.h, Math.ceil((cy + VH) / TILE) + 1); ty++)
      for (let tx = Math.max(0, Math.floor(cx / TILE)); tx < Math.min(L.w, Math.ceil((cx + VW) / TILE) + 1); tx++) {
        const ch = L.t[ty][tx];
        if (ch === '>' || ch === '<') Art.drawBelt(ctx, tx, ty, ch === '>' ? 1 : -1, t);
        else if (ch === 'a' || ch === 'b') Art.drawToggle(ctx, tx, ty, ch, L.tog === ch, t);
      }
    for (const v of L.vents) Art.drawVent(ctx, v, t, v.on);
    for (const o of L.plats) {
      if (o.type === 'copy') {
        const fade = o.life < 0.8 ? (Math.floor(o.life * 10) % 2 ? 0.25 : 0.55) : 0.55;
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(Math.round(o.x + o.w / 2), Math.round(o.y + 21)); ctx.scale(o.face * MAN_NATIVE_FACE, 1);
        ctx.drawImage(Man.frames.idle[0], -MAN_AX, -MAN_AY); ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(Math.round(o.x), Math.round(o.y), o.w, 1);
      } else Art.drawLift(ctx, o);
    }
    for (const o of L.saws) Art.drawSaw(ctx, o, L.clock);
    // decor behind
    for (const d of L.decor) if (!d.front && d.x > cx - 8 && d.x < cx + VW + 8 && d.y > cy - 8 && d.y < cy + VH + 16) Art.drawDecor(ctx, d, t, this.wind);
    this.rule.drawWorld(ctx, this);
    // door
    if (L.door) {
      const D = Art.theme === 'office' ? Art.officeDoor : Art.door;
      const img = this.exit ? D.open : D.closed;
      ctx.drawImage(img, L.door.x - Math.floor(img.width / 2), L.door.y - img.height + 1);
      drawGlow(ctx, L.door.x, L.door.y - 12, this.exit ? 30 : 16, '#ffe7a3', this.exit ? 0.8 : 0.22 + 0.06 * Math.sin(t * 2));
    }
    // lanterns
    for (const c of L.checkpoints) {
      const LT = Art.theme === 'office' ? Art.officeLamp : Art.lantern;
      const img = c.on ? LT.on : LT.off;
      if (c.ceil) ctx.drawImage(flipCached(img), c.x - 4, c.y);
      else ctx.drawImage(img, c.x - 4, c.y - img.height + 1);
      if (c.on) drawGlow(ctx, c.x, c.ceil ? c.y + 13 : c.y - 13, 14 + Math.sin(t * 3 + c.x) * 1.5, '#ffd36e', 0.55 + (c.t < 0.4 ? (0.4 - c.t) * 2 : 0));
    }
    // items
    for (const it of L.items) {
      if (it.taken) continue;
      const bob = Math.sin(t * 3 + it.ph) * 2;
      const img = it.type === 'f' ? Art.feather : Art.fuel;
      ctx.drawImage(img, snap(it.x - img.width / 2), snap(it.y - img.height / 2 + bob));
      drawGlow(ctx, it.x, it.y + bob, 10, it.type === 'f' ? '#ffffff' : '#ffb35c', 0.35);
    }
    FX.draw(ctx, 'back');
    this.drawPlayer(ctx, a);
    for (const d of L.decor) if (d.front && d.x > cx - 8 && d.x < cx + VW + 8) Art.drawDecor(ctx, d, t, this.wind);
    FX.draw(ctx, 'front');
    this.rule.drawFront(ctx, this);
    ctx.restore();
  },
};
const _flipCache = new Map();
function flipCached(img) { if (!_flipCache.has(img)) _flipCache.set(img, flipCanvas(img, false, true)); return _flipCache.get(img); }
