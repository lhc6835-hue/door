// ---------- level grid ----------
class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.a = Array.from({ length: h }, () => Array(w).fill('.')); }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y][x] = c; }
  rect(x, y, w, h, c = '#') { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  ground(x0, x1, top, c = '#') { this.rect(x0, top, x1 - x0 + 1, this.h - top, c); }
  pit(x0, x1) { this.rect(x0, this.h - 1, x1 - x0 + 1, 1, '#'); this.rect(x0, this.h - 2, x1 - x0 + 1, 1, '^'); }
  row(x, y, s) { for (let i = 0; i < s.length; i++) if (s[i] !== ' ') this.set(x + i, y, s[i]); }
  // moving lift: tile x,y (top-left), w tiles wide, travels dx,dy tiles and back every period seconds
  lift(x, y, w, dx, dy, period, phase = 0) { (this.ents = this.ents || []).push({ type: 'lift', x, y, w, dx, dy, period, phase }); }
  // shredder hazard (1x1 tile) moving the same way
  // a wheel of n platforms (w tiles wide) orbiting (cx, cy) at radius r tiles; negative period turns it the other way
  wheel(cx, cy, r, n, period, phase = 0, w = 3) { (this.ents = this.ents || []).push({ type: 'wheel', cx, cy, r, n, period, phase, w }); }
  // pendulum hanging from pivot (px, py), rod len tiles, swinging amp radians
  swing(px, py, len, amp, period, phase = 0) { (this.ents = this.ents || []).push({ type: 'swing', px, py, len, amp, period, phase }); }
  saw(x, y, dx, dy, period, phase = 0) { (this.ents = this.ents || []).push({ type: 'saw', x, y, w: 1, dx, dy, period, phase }); }
}

class Level {
  constructor(def) {
    this.def = def;
    const g = new Grid(def.w, def.h);
    def.build(g);
    this.w = g.w; this.h = g.h; this.t = g.a;
    this.checkpoints = []; this.items = []; this.start = { x: 2, y: 2 }; this.door = null;
    this.crumble = new Map(); this.reveal = new Map(); this.pads = []; this.marks = {}; this.plats = [];
    this.tog = 'a'; this.phase = new Set(); this.vents = []; this.saws = []; this.clock = 0;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = this.t[y][x];
        if (c === 'P') { this.start = { x: x * TILE + TILE / 2, y: (y + 1) * TILE }; this.t[y][x] = '.'; }
        else if (c === 'D') { this.door = { x: x * TILE + TILE / 2, y: (y + 1) * TILE }; this.t[y][x] = '.'; }
        else if (c === 'C') {
          this.t[y][x] = '.';
          const ceil = this.isSolidChar(this.char(x, y - 1)) && !this.isSolidChar(this.char(x, y + 1));
          this.checkpoints.push({ x: x * TILE + TILE / 2, y: ceil ? y * TILE : (y + 1) * TILE, ceil, on: false, t: 0 });
        }
        else if (c === 'f' || c === 'j' || c === 'k') { this.items.push({ type: c, x: x * TILE + TILE / 2, y: y * TILE + TILE / 2, taken: false, ph: x * 0.7 }); this.t[y][x] = '.'; }
        else if (c === 'B') { const o = { type: 'block', x0: x * TILE, y0: y * TILE, w: TILE, h: TILE, vx: 0, vy: 0, period: 0, phase: 0, dx: 0, dy: 0 }; o.x = o.px = o.x0; o.y = o.py = o.y0; this.plats.push(o); this.t[y][x] = '.'; }
        else if (c === 'T' || c === 'M' || c === 'K' || c === 'S' || c === 'H') { (this.marks[c] = this.marks[c] || []).push({ x: x * TILE + TILE / 2, y: (y + 1) * TILE }); this.t[y][x] = '.'; }
        else if (c === 'x') this.crumble.set(y * this.w + x, { t: -1, gone: false, back: 0 });
        else if (c === 'i') this.reveal.set(y * this.w + x, 0);
        else if (c === 'g') {
          const ceil = this.isSolidChar(this.char(x, y - 1)) && !this.isSolidChar(this.char(x, y + 1));
          this.pads.push({ tx: x, ty: y, ceil, x: x * TILE, y: y * TILE, pulse: 0 });
        }
      }
    // vents: updraft column above each vent tile, up to the first solid tile
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = this.t[y][x];
        if (c !== 'v' && c !== 'V') continue;
        let top = y - 1;
        while (top > 0 && y - top < 14 && !this.isSolidChar(this.char(x, top - 1))) top--;
        this.vents.push({ tx: x, ty: y, x: x * TILE, top: top * TILE, bottom: y * TILE, pulse: c === 'V', ph: 0, on: true });
      }
    this.wheels = []; this.swings = [];
    for (const e of g.ents || []) {
      if (e.type === 'wheel') {
        const wh = { cx: e.cx * TILE + TILE / 2, cy: e.cy * TILE + TILE / 2, r: e.r * TILE, n: e.n, period: e.period, ph: e.phase };
        this.wheels.push(wh);
        for (let k = 0; k < e.n; k++) {
          const o = { type: 'lift', w: e.w * TILE, h: 6, period: 0, phase: 0, dx: 0, dy: 0, orbit: { wh, k } };
          o.x = o.px = o.x0 = wh.cx; o.y = o.py = o.y0 = wh.cy;
          this.plats.push(o);
        }
        continue;
      }
      if (e.type === 'swing') {
        const sw = { px: e.px * TILE + TILE / 2, py: e.py * TILE, len: e.len * TILE, amp: e.amp, period: e.period, ph: e.phase, bx: 0, by: 0, vx: 0, vy: 0 };
        this.swings.push(sw);
        continue;
      }
      const o = { type: e.type, x0: e.x * TILE, y0: e.y * TILE, w: e.w * TILE, h: e.type === 'saw' ? TILE : 6, dx: e.dx * TILE, dy: e.dy * TILE, period: e.period, phase: e.phase };
      o.x = o.px = o.x0; o.y = o.py = o.y0;
      (e.type === 'saw' ? this.saws : this.plats).push(o);
    }
    // winter features from marks
    this.icicles = (this.marks.K || []).map(m => ({ x: m.x, y0: m.y - TILE, y: m.y - TILE, state: 'hang', t: 0, vy: 0, alpha: 1 }));
    this.spawners = (this.marks.S || []).map((m, i) => ({ x: m.x, y: m.y - 6, t: 0.6 + i * 0.9, period: def.ballPeriod || 3.4, speed: def.ballSpeed || 75 }));
    this.balls = [];
    this.heaters = this.marks.H || [];
    Art.theme = def.theme || 'garden';
    this.renderStatic();
    this.decor = Art.decorFor(this);
  }
  isSolidChar(c) { return c === '#' || c === 'I' || c === 'x' || c === 'i' || c === '<' || c === '>' || c === 'v' || c === 'V' || c === 'a' || c === 'b'; }
  char(tx, ty) {
    if (this.def.wrap) tx = ((tx % this.w) + this.w) % this.w;
    if (tx < 0 || tx >= this.w) return '#';
    if (ty < 0 || ty >= this.h) return '.';
    return this.t[ty][tx];
  }
  isGroundArt(tx, ty) {
    if (tx < 0 || tx >= this.w) return ty >= 0 && this.isGroundArt(clamp(tx, 0, this.w - 1), ty);
    const G = c => c === '#' || c === 'I' || c === '<' || c === '>' || c === 'v' || c === 'V';
    if (ty >= this.h) return G(this.char(tx, this.h - 1));
    if (ty < 0) return G(this.t[0][tx]);
    return G(this.t[ty][tx]);
  }
  solid(tx, ty) {
    const c = this.char(tx, ty);
    if (c === '#' || c === 'I' || c === 'i' || c === '<' || c === '>' || c === 'v' || c === 'V') return true;
    if (c === 'a' || c === 'b') return c === this.tog && !this.phase.has(ty * this.w + tx);
    if (c === 'x') { const s = this.crumble.get(ty * this.w + tx); return !(s && s.gone); }
    return false;
  }
  renderStatic() {
    const [c, x] = mk(this.w * TILE, this.h * TILE);
    for (let ty = 0; ty < this.h; ty++)
      for (let tx = 0; tx < this.w; tx++) {
        const ch = this.t[ty][tx];
        if (this.isGroundArt(tx, ty)) Art.drawGround(x, this, tx, ty);
      }
    for (let ty = 0; ty < this.h; ty++)
      for (let tx = 0; tx < this.w; tx++) {
        const ch = this.t[ty][tx];
        if (ch === '=') Art.drawPlank(x, this, tx, ty);
        else if (ch === '^') x.drawImage(Art.thorn[this.thornDir(tx, ty)], tx * TILE, ty * TILE);
      }
    this.static = c;
  }
  thornDir(tx, ty) {
    if (this.isSolidChar(this.char(tx, ty + 1))) return 'up';
    if (this.isSolidChar(this.char(tx, ty - 1))) return 'down';
    if (this.isSolidChar(this.char(tx - 1, ty))) return 'right';
    if (this.isSolidChar(this.char(tx + 1, ty))) return 'left';
    return 'up';
  }
  thornBox(tx, ty) {
    const X = tx * TILE, Y = ty * TILE;
    switch (this.thornDir(tx, ty)) {
      case 'up': return [X + 1, Y + 4, 10, 8];
      case 'down': return [X + 1, Y, 10, 8];
      case 'right': return [X, Y + 1, 8, 10];
      default: return [X + 4, Y + 1, 8, 10];
    }
  }
}

// ---------- the player ----------
class Player {
  constructor(x, y) { this.w = 7; this.h = 21; this.reset(x, y); }
  reset(fx, fy, gdir = 1) {
    // fx, fy = feet centre
    this.gdir = gdir;
    this.x = fx - this.w / 2;
    this.y = gdir > 0 ? fy - this.h : fy;
    this.px = this.x; this.py = this.y;
    this.vx = 0; this.vy = 0; this.grounded = true; this.wasGrounded = true;
    this.coyote = 0; this.buffer = 0; this.face = 1; this.jumping = false; this.jumpT = 0;
    this.anim = 'idle'; this.animT = 0; this.runDist = 0; this.land = 0; this.airJumps = 0;
    this.dead = false; this.fx = 0; this.blinkT = 2; this.stepT = 0; this.flipCd = 0; this.frozen = false;
    this.airT = 0; this.fallStartY = this.y; this.lastLandV = 0;
    this.carryVx = 0; this.on = null; this.hang = null; this.grabCd = 0; this.wallSide = 0; this.wallCoyote = 0; this.wallLock = 0; this.sliding = false;
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  get feetY() { return this.gdir > 0 ? this.y + this.h : this.y; }
  step(G, inp, dt) {
    const R = G.rule, L = G.level, g = this.gdir;
    this.px = this.x; this.py = this.y;
    if (this.dead) return;
    // ride a moving platform
    if (this.on) {
      const o = this.on;
      if (L.plats.includes(o) && this.x + this.w > o.x && this.x < o.x + o.w) {
        this.moveX(L, o.x - o.px);
        this.y = o.y - this.h;
      } else this.on = null;
    }
    let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (this.frozen) mx = 0;
    if (this.grabCd > 0) this.grabCd -= dt;
    // hanging from a pendulum: follow the bob until jump lets go with its momentum
    if (this.hang) {
      const s = this.hang;
      this.x = s.bx - this.w / 2; this.y = s.by + 2;
      this.vx = s.vx; this.vy = s.vy; this.grounded = false; this.carryVx = 0;
      if (mx) this.face = mx;
      this.anim = 'apex';
      if (inp.jumpPressed) {
        this.lastSwing = s; this.hang = null; this.grabCd = 0.35; this.buffer = 0;
        this.vx = clamp(s.vx * 1.05 + mx * 30, -220, 220); this.vy = Math.min(s.vy * 0.6, 0) - 290; this.jumping = true; this.jumpT = 0;
        Sfx.play('jump');
      } else { this.checkHazards(G, L); return; }
    }
    if (this.wallLock > 0) { this.wallLock -= dt; mx = 0; }
    // ---- horizontal ----
    const ice = (R.ice || this.onIce) && this.grounded;
    let max = 96 * (R.speedMul || 1);
    if (R.windMax !== undefined && sign(mx) === sign(R.windDir) * -1 && R.windNow) max *= R.windMax;
    let acc;
    if (this.grounded) acc = mx ? (sign(this.vx) !== mx && Math.abs(this.vx) > 20 ? 1900 : 1050) : 1300;
    else acc = mx ? 820 : 360;
    if (ice) acc = mx ? 240 : 70;
    this.vx = approach(this.vx, mx * max, acc * dt);
    if (this.fx) this.vx += this.fx * dt;
    this.vx = clamp(this.vx, -220, 220);
    if (mx) this.face = mx;
    // ---- jumping ----
    if (inp.jumpPressed) this.buffer = 0.13; else this.buffer -= dt;
    if (this.grounded) { this.coyote = 0.1; this.airJumps = R.airJumps || 0; this.lastSwing = null; } else this.coyote -= dt;
    // wall slide / wall jump
    if (R.wallJump) {
      const midY = [this.y + 3, this.y + this.h - 4];
      const touchL = midY.some(yy => L.solid(Math.floor((this.x - 1) / TILE), Math.floor(yy / TILE)));
      const touchR = midY.some(yy => L.solid(Math.floor((this.x + this.w + 1) / TILE), Math.floor(yy / TILE)));
      this.wallSide = !this.grounded ? (touchR ? 1 : touchL ? -1 : 0) : 0;
      if (this.wallSide) this.wallCoyote = 0.1; else this.wallCoyote -= dt;
      if (this.wallSide) this.lastWall = this.wallSide;
      this.sliding = this.wallSide !== 0 && mx === this.wallSide && this.vy > 0;
      if (this.buffer > 0 && !this.grounded && this.coyote <= 0 && this.wallCoyote > 0) {
        const side = this.wallSide || this.lastWall;
        this.vy = -315; this.vx = -side * 140; this.face = -side; this.wallLock = 0.14; this.carryVx = 0;
        this.buffer = 0; this.jumping = true; this.wallCoyote = 0; this.sliding = false;
        R.onJump(G, this, 'wall'); Sfx.play('walljump');
        FX.dust(side > 0 ? this.x + this.w : this.x, this.y + this.h - 4, 5, -side, '#f3ead9', 1);
      }
    }
    if (this.buffer > 0 && !this.frozen) {
      if (this.coyote > 0) {
        if (R.canJump(this, 'ground')) { this.doJump(G, R.jumpV || 330); R.onJump(G, this, 'ground'); Sfx.play('jump'); }
        else if (inp.jumpPressed) { R.onJumpDenied(G, this); this.buffer = 0; }
      } else if (this.airJumps > 0 && R.canJump(this, 'air')) {
        this.airJumps--; this.doJump(G, 300); R.onJump(G, this, 'air'); Sfx.play('air');
        for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; FX.add({ x: this.cx, y: this.feetY, vx: Math.cos(a) * 55, vy: Math.sin(a) * 18, drag: 5, life: 0.35, col: '#ffffff', fade: 1 }); }
      }
    }
    if (this.jumping && !inp.jumpDown && this.vy * g < 0) { this.vy *= 0.45; this.jumping = false; }
    if (this.vy * g >= 0) this.jumping = false;
    this.jumpT += dt;
    // ---- gravity ----
    let gr = 980;
    if (this.vy * g > 0) gr *= 1.6;
    else if (Math.abs(this.vy) < 55 && inp.jumpDown) gr *= 0.5;
    gr *= R.gravMul || 1;
    this.vy += gr * g * dt;
    if (R.preMove) R.preMove(G, this, inp, dt);
    const maxFall = this.sliding ? 70 : 330 * (R.fallMul || 1);
    if (this.vy * g > maxFall) this.vy = maxFall * g;
    if (this.sliding && Math.random() < 0.15) FX.dust(this.wallSide > 0 ? this.x + this.w : this.x, this.y + 6, 1, 0, '#e8edf2', 1);
    // ---- move & collide ----
    this.wasGrounded = this.grounded;
    const preVy = this.vy;
    this.moveX(L, (this.vx + this.carryVx) * dt);
    this.grounded = false;
    this.belt = 0; this._ice = false;
    const wasOn = this.on;
    this.on = null;
    this.moveY(G, L, this.vy * dt);
    if (this.grounded) { this.carryVx = this.belt; this.onIce = this._ice; }
    if (this.grounded && !this.wasGrounded) this.onLand(G, preVy);
    if (wasOn && !this.on && !this.grounded && this.jumping) this.carryVx = (wasOn.x - wasOn.px) / dt;
    if (!this.grounded) this.airT += dt; else this.airT = 0;
    // ---- hazards ----
    this.checkHazards(G, L);
    // ---- anim ----
    this.animate(G, mx, dt);
  }
  doJump(G, v) {
    this.vy = -v * this.gdir; this.buffer = 0; this.coyote = 0; this.jumping = true; this.grounded = false; this.jumpT = 0;
    FX.dust(this.cx, this.feetY, 5, 0, '#f3ead9', this.gdir);
  }
  onLand(G, v) {
    const hard = Math.abs(v) > 200;
    this.land = hard ? 0.09 : 0.05;
    this.lastLandV = Math.abs(v);
    FX.dust(this.cx, this.feetY, hard ? 7 : 3, 0, '#f3ead9', this.gdir);
    if (hard) Sfx.play('land');
    G.rule.onLand && G.rule.onLand(G, this, Math.abs(v));
  }
  overlapsSolid(L, x, y) {
    const x0 = Math.floor(x / TILE), x1 = Math.floor((x + this.w - 0.001) / TILE);
    const y0 = Math.floor(y / TILE), y1 = Math.floor((y + this.h - 0.001) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (L.solid(tx, ty)) return { tx, ty };
    return null;
  }
  moveX(L, dx) {
    if (!dx) return;
    this.x += dx;
    const y0 = Math.floor(this.y / TILE), y1 = Math.floor((this.y + this.h - 0.001) / TILE);
    if (dx > 0) {
      const tx = Math.floor((this.x + this.w - 0.001) / TILE);
      for (let ty = y0; ty <= y1; ty++) if (L.solid(tx, ty)) { this.x = tx * TILE - this.w; this.vx = 0; this.touch(L, tx, ty); this.pushing = 1; return; }
    } else {
      const tx = Math.floor(this.x / TILE);
      for (let ty = y0; ty <= y1; ty++) if (L.solid(tx, ty)) { this.x = (tx + 1) * TILE; this.vx = 0; this.touch(L, tx, ty); this.pushing = -1; return; }
    }
    this.pushing = 0;
    // ice blocks: solid from the side; pushing one sets it sliding
    for (const o of L.plats) {
      if (o.type !== 'block') continue;
      if (this.y + this.h <= o.y + 0.5 || this.y >= o.y + o.h) continue;
      if (this.x + this.w <= o.x || this.x >= o.x + o.w) continue;
      if (dx > 0) { this.x = o.x - this.w; this.pushing = 1; } else { this.x = o.x + o.w; this.pushing = -1; }
      this.vx = 0;
      if (this.grounded && o.grounded && !o.vx) { o.vx = 60 * sign(dx); Sfx.play('thud'); }
      return;
    }
  }
  moveY(G, L, dy) {
    if (!dy) return;
    const g = this.gdir;
    const oldTop = this.y, oldBot = this.y + this.h;
    this.y += dy;
    const x0 = Math.floor(this.x / TILE), x1 = Math.floor((this.x + this.w - 0.001) / TILE);
    if (dy > 0) {
      const ty = Math.floor((this.y + this.h - 0.001) / TILE);
      for (let tx = x0; tx <= x1; tx++) {
        const oneWay = g > 0 && L.char(tx, ty) === '=' && oldBot <= ty * TILE + 0.01;
        if (L.solid(tx, ty) || oneWay) {
          this.y = ty * TILE - this.h; this.vy = 0;
          if (g > 0) { this.grounded = true; this.standOn(G, L, x0, x1, ty); } else this.bonk(L, tx, ty, dy);
          this.touch(L, tx, ty);
          return;
        }
      }
      if (g > 0)
        for (const o of L.plats) {
          if (this.x + this.w <= o.x + 0.5 || this.x >= o.x + o.w - 0.5) continue;
          if (oldBot <= Math.max(o.y, o.py) + 0.6 && this.y + this.h >= o.y) {
            this.y = o.y - this.h; this.vy = 0; this.grounded = true; this.on = o;
            return;
          }
        }
    } else {
      const ty = Math.floor(this.y / TILE);
      for (let tx = x0; tx <= x1; tx++) {
        const oneWay = g < 0 && L.char(tx, ty) === '=' && oldTop >= (ty + 1) * TILE - 0.01;
        if (L.solid(tx, ty) || oneWay) {
          // corner correction when heading up into a ledge
          if (g > 0 && this.cornerSlide(L, ty)) return;
          this.y = (ty + 1) * TILE; this.vy = 0;
          if (g < 0) { this.grounded = true; this.standOn(G, L, x0, x1, ty); } else this.bonk(L, tx, ty, dy);
          this.touch(L, tx, ty);
          return;
        }
      }
    }
  }
  cornerSlide(L, ty) {
    for (let d = 1; d <= 4; d++)
      for (const s of [-1, 1]) {
        const nx = this.x + d * s;
        if (!this.overlapsSolid(L, nx, this.y)) { this.x = nx; return true; }
      }
    return false;
  }
  bonk() { this.jumping = false; }
  standOn(G, L, x0, x1, ty) {
    for (let tx = x0; tx <= x1; tx++) {
      const c = L.char(tx, ty);
      if (c === 'x') G.touchCrumble(tx, ty);
      else if (c === 'I') this._ice = true;
      else if (c === '>') this.belt = 72;
      else if (c === '<') this.belt = -72;
    }
  }
  touch(L, tx, ty) {
    if (L.char(tx, ty) === 'i') { const k = ty * L.w + tx; if (!L.reveal.get(k)) L.reveal.set(k, 0.001); }
  }
  checkHazards(G, L) {
    const m = 1.5;
    const ax0 = this.x + m, ay0 = this.y + m, ax1 = this.x + this.w - m, ay1 = this.y + this.h - m;
    const x0 = Math.floor(ax0 / TILE), x1 = Math.floor(ax1 / TILE), y0 = Math.floor(ay0 / TILE), y1 = Math.floor(ay1 / TILE);
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx++)
        if (L.char(tx, ty) === '^') {
          const [bx, by, bw, bh] = L.thornBox(tx, ty);
          if (ax1 > bx && ax0 < bx + bw && ay1 > by && ay0 < by + bh) { G.kill('thorn'); return; }
        }
    for (const o of L.saws) if (ax1 > o.x + 2 && ax0 < o.x + 10 && ay1 > o.y + 2 && ay0 < o.y + 10) { G.kill('saw'); return; }
    if (this.gdir > 0 && this.y > L.h * TILE + 24) G.kill('fall');
    if (this.gdir < 0 && this.y + this.h < -24) G.kill('fall');
  }
  animate(G, mx, dt) {
    this.animT += dt;
    if (this.land > 0) this.land -= dt;
    this.blinkT -= dt;
    if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 3;
    const g = this.gdir;
    if (this.frozen) { this.anim = 'freeze'; return; }
    if (this.sliding) { this.anim = 'wall'; this.face = this.wallSide; return; }
    if (this.grounded) {
      if (Math.abs(this.vx) > 12 || mx) {
        if (mx && sign(this.vx) !== mx && Math.abs(this.vx) > 40) {
          this.anim = 'skid';
          if (Math.random() < 0.3) FX.dust(this.cx - mx * 3, this.feetY, 1, -mx, '#f3ead9', g);
        } else if (this.pushing && mx === this.pushing) this.anim = 'push';
        else {
          this.anim = 'run';
          const before = Math.floor(this.runDist / 3.6);
          this.runDist += Math.abs(this.vx) * dt;
          const now = Math.floor(this.runDist / 3.6);
          if (now !== before && now % 6 === 0) { Sfx.play('step'); if (Math.random() < 0.6) FX.dust(this.cx - this.face * 3, this.feetY, 1, -this.face, '#f3ead9', g); }
        }
      } else this.anim = this.land > 0 ? 'land' : 'idle';
      if (this.land > 0 && this.anim === 'run' && this.land > 0.06) this.anim = 'land';
    } else {
      const v = this.vy * g;
      this.anim = v < -70 ? 'rise' : v < 60 ? 'apex' : 'fall';
    }
  }
  frame() {
    const F = Man.frames;
    switch (this.anim) {
      case 'run': return F.run[Math.floor(this.runDist / 3.6) % Man.RUN_N];
      case 'idle': return this.blinkT < 0 ? F.blink[0] : F.idle[Math.floor(this.animT * 2.2) % 4];
      case 'push': return F.push[Math.floor(this.animT * 4) % F.push.length];
      case 'wall': return F.push[0];
      default: return (F[this.anim] || F.idle)[0];
    }
  }
}
