// ---------- UI: hud, title, select, pause, clear ----------
const CHAPTERS = ['정원', '사무실', '겨울 골목', '시계방', '오래된 저택', '공사장', '놀이공원', '비 오는 옥상', '하얀 방', '끝'];
const UI = {
  text(ctx, s, x, y, col = '#fff', size = 11, align = 'left', bold = false, shadow = 'rgba(20,16,30,0.55)') {
    if (bold && /[가-힣]/.test(s)) bold = false;
    ctx.font = `${size}px ${bold ? 'GalmuriB' : 'Galmuri11'}`;
    ctx.textBaseline = 'top'; ctx.textAlign = align;
    if (shadow) { ctx.fillStyle = shadow; ctx.fillText(s, x, y + Math.max(1, size / 11)); }
    ctx.fillStyle = col; ctx.fillText(s, x, y);
    ctx.textAlign = 'left';
  },
  width(ctx, s, size = 11, bold = false) { if (bold && /[가-힣]/.test(s)) bold = false; ctx.font = `${size}px ${bold ? 'GalmuriB' : 'Galmuri11'}`; return ctx.measureText(s).width; },
  hit(x, y, w, h, pad = 0) { const m = Input.mouse; return m.x >= x - pad && m.x < x + w + pad && m.y >= y - pad && m.y < y + h + pad; },
  skull(ctx, X, Y, col) {
    ctx.fillStyle = col;
    ['.###.', '#####', '#.#.#', '#####', '.#.#.'].forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') ctx.fillRect(X + i, Y + j, 1, 1); });
  },
  btn: [],
  button(ctx, id, x, y, w, h, draw) {
    const hov = this.hit(x, y, w, h, Touch.on ? 6 : 0);
    prect(ctx, x, y, w, h, hov ? 'rgba(255,255,255,0.28)' : 'rgba(30,28,40,0.5)', 2);
    draw(hov);
    if (hov && Input.mouse.clicked) { Input.mouse.clicked = false; return true; }
    return false;
  },
};

// ---- in-stage HUD ----
UI.hud = function (ctx, G) {
  const n = String(G.idx + 1).padStart(2, '0');
  const name = STAGES[G.idx].name;
  const nw = UI.width(ctx, n, 11, true);
  const w = UI.width(ctx, name) + nw + 16;
  HUD.plate(ctx, 8, 8, w, 13);
  UI.text(ctx, n, 13, 9, '#ffe7a3', 11, 'left', true, null);
  UI.text(ctx, name, 18 + nw, 9, '#ffffff', 11, 'left', false, null);
  G.rule.hud(ctx, G, 25);
  // right: deaths + time + buttons
  const tStr = fmtTime(G.stageTime);
  const dStr = String(G.deaths);
  const rw = UI.width(ctx, tStr) + UI.width(ctx, dStr) + 26;
  const rx = VW - 8 - 30 - 4 - rw;
  HUD.plate(ctx, rx, 8, rw, 13);
  UI.skull(ctx, rx + 5, 12, 'rgba(255,255,255,0.8)');
  UI.text(ctx, dStr, rx + 13, 9, '#fff', 11, 'left', false, null);
  UI.text(ctx, tStr, rx + rw - 5, 9, 'rgba(255,255,255,0.8)', 11, 'right', false, null);
  // restart + pause buttons
  if (UI.button(ctx, 'r', VW - 38, 8, 13, 13, () => {
    ctx.fillStyle = '#fff'; ctx.fillRect(VW - 35, 12, 1, 5); ctx.fillRect(VW - 34, 11, 4, 1); ctx.fillRect(VW - 34, 17, 4, 1); ctx.fillRect(VW - 30, 12, 1, 3); ctx.fillRect(VW - 31, 15, 3, 1); ctx.fillRect(VW - 30, 14, 1, 1);
  })) { if (!Game.player.dead && !Game.exit) Game.kill('reset'); }
  if (UI.button(ctx, 'p', VW - 21, 8, 13, 13, () => { ctx.fillStyle = '#fff'; ctx.fillRect(VW - 17, 11, 2, 7); ctx.fillRect(VW - 13, 11, 2, 7); })) Game.paused = true;
  // intro card
  if (G.intro > 0) {
    const k = G.intro > 1.6 ? (2 - G.intro) / 0.4 : G.intro < 0.4 ? G.intro / 0.4 : 1;
    const e = ease.outCubic(clamp(k, 0, 1));
    ctx.globalAlpha = e;
    const y = Math.round(78 - (1 - e) * 6);
    UI.text(ctx, n, VW / 2, y, '#ffe7a3', 22, 'center', true);
    UI.text(ctx, name, VW / 2, y + 28, '#ffffff', 22, 'center', true);
    ctx.globalAlpha = 1;
  }
};
Game.restartStage = function () { if (!this.trans) this.go(() => this.startStage(this.idx), snap(this.player.cx - this.view.x), snap(this.player.cy - this.view.y)); };

// ---- pause ----
UI.pause = function (ctx, G) {
  ctx.fillStyle = 'rgba(22,18,32,0.6)'; ctx.fillRect(0, 0, VW, VH);
  UI.text(ctx, '잠깐', VW / 2, 52, '#fff', 22, 'center', true);
  const items = ['계속', '처음부터', '스테이지 선택', Sfx.muted ? '소리 켜기' : '소리 끄기'];
  if (Full.supported()) items.push(Full.active() ? '전체화면 끄기' : '전체화면');
  const N = items.length;
  items.forEach((s, i) => {
    const y = 92 + i * 20, w = 110, x = VW / 2 - w / 2;
    const hov = UI.hit(x, y - 3, w, 17);
    if (hov && Input.mouse.moved) G.pauseSel = i;
    const on = G.pauseSel === i;
    if (on) prect(ctx, x, y - 3, w, 17, 'rgba(255,255,255,0.16)', 2);
    UI.text(ctx, s, VW / 2, y, on ? '#ffe7a3' : 'rgba(255,255,255,0.75)', 11, 'center');
    if (hov && Input.mouse.clicked) { G.pauseSel = i; UI.pauseDo(G); }
  });
  if (Input.pressed.down) { G.pauseSel = (G.pauseSel + 1) % N; Sfx.play('select'); }
  if (Input.pressed.up && !Input.pressed.jump) { G.pauseSel = (G.pauseSel + N - 1) % N; Sfx.play('select'); }
  if (Input.pressed.confirm) UI.pauseDo(G);
  else if (Input.pressed.pause) G.paused = false;
};
UI.pauseDo = function (G) {
  Sfx.play('ok');
  if (G.pauseSel === 0) G.paused = false;
  else if (G.pauseSel === 1) { G.paused = false; G.restartStage(); }
  else if (G.pauseSel === 2) { G.paused = false; G.go(() => { G.scene = 'select'; G.sel = G.idx % 10; }); }
  else if (G.pauseSel === 3) { Sfx.setMuted(!Sfx.muted); Store.data.muted = Sfx.muted; Store.save(); }
  else Full.toggle();
};

// ---- title ----
const Title = {
  level: null, man: null,
  init() {
    this.level = new Level({ w: 200, h: 18, build(g) { g.ground(0, 199, 15); g.set(24, 14, 'D'); g.set(18, 14, 'P'); } });
  },
  draw(ctx, G, dt) {
    const L = this.level, t = G.time;
    const camX = snap(t * 8), camY = L.h * TILE - VH;
    BG.draw(ctx, camX, camY, L, t);
    ctx.save(); ctx.translate(-snap(camX % (100 * TILE)), -camY);
    ctx.drawImage(L.static, 0, 0);
    for (const d of L.decor) Art.drawDecor(ctx, d, t, 0);
    ctx.restore();
    // a door and the man in screen space, standing on the ground line
    const gy = 15 * TILE - camY;
    const dx = 236;
    ctx.drawImage(Art.door.closed, dx - 10, gy - Art.door.closed.height + 1);
    drawGlow(ctx, dx, gy - 12, 18, '#ffe7a3', 0.25 + 0.05 * Math.sin(t * 2));
    const fr = (t % 4) > 3.85 ? Man.frames.blink[0] : Man.frames.idle[0];
    ctx.save(); ctx.translate(204, gy); ctx.scale(-MAN_NATIVE_FACE, 1); ctx.drawImage(fr, -MAN_AX, -MAN_AY); ctx.restore();
    // logo
    const ly = 42;
    ctx.font = '44px GalmuriB'; ctx.textBaseline = 'top'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(46,62,84,0.28)'; ctx.fillText('문턱', VW / 2 + 2, ly + 3);
    ctx.fillStyle = '#3a4a5e';
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillText('문턱', VW / 2 + ox, ly + oy);
    ctx.fillStyle = '#fff9ec'; ctx.fillText('문턱', VW / 2, ly);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(VW / 2 - 24, ly + 52, 48, 1);
    if (Math.floor(t * 1.6) % 2 === 0) UI.text(ctx, Touch.on ? '화면을 눌러 시작' : '아무 키나 누르세요', VW / 2, ly + 62, '#ffffff', 11, 'center');
    if (Input.anyPressed || Input.mouse.clicked) { Sfx.init(); Sfx.play('ok'); G.go(() => { G.scene = 'select'; Select.focusLatest(G); }); }
  },
};

// ---- stage select ----
const Select = {
  draw(ctx, G) {
    const t = G.time;
    if (G.page === 1) BGO.draw(ctx, t * 6, 0, null, t); else if (G.page === 2) { BGW.draw(ctx, t * 6, 0, null, t); BGW.drawSnow(ctx, t, t * 6, 0); } else if (G.page === 3) BGC.draw(ctx, t * 6, 0, null, t); else BG.draw(ctx, t * 6, 0, Title.level, t);
    ctx.fillStyle = 'rgba(24,30,40,0.35)'; ctx.fillRect(0, 0, VW, VH);
    if (UI.button(ctx, 'back', 8, 8, 34, 15, hov => UI.text(ctx, '처음', 25, 10, hov ? '#ffe7a3' : '#fff', 11, 'center', false, null))) { Sfx.play('select'); G.go(() => { G.scene = 'title'; }); }
    const page = G.page;
    const avail = !!STAGES[page * 10];
    UI.text(ctx, `${page + 1}장`, VW / 2, 20, '#ffe7a3', 11, 'center', true);
    UI.text(ctx, CHAPTERS[page], VW / 2, 33, '#ffffff', 22, 'center', true);
    // page dots
    for (let i = 0; i < 10; i++) { ctx.fillStyle = i === page ? '#ffffff' : 'rgba(255,255,255,0.35)'; ctx.fillRect(VW / 2 - 29 + i * 6, 62, i === page ? 3 : 2, 2); }
    // arrows
    const arrow = (x, d) => { ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) ctx.fillRect(x + (d > 0 ? i : -i), 112 - (3 - i), 1, (3 - i) * 2 + 1); };
    if (page > 0) { arrow(18, -1); if (UI.hit(6, 96, 24, 32) && Input.mouse.clicked) this.flip(G, -1); }
    if (page < 9) { arrow(VW - 18, 1); if (UI.hit(VW - 30, 96, 24, 32) && Input.mouse.clicked) this.flip(G, 1); }
    // doors
    const dw = 20, gapX = 50, gapY = 58, x0 = VW / 2 - gapX * 2, y0 = 80;
    for (let i = 0; i < 10; i++) {
      const n = page * 10 + i + 1;
      const cx = x0 + (i % 5) * gapX, cy = y0 + Math.floor(i / 5) * gapY;
      const done = Store.data.cleared[n];
      const open = avail && STAGES[n - 1] && Select.unlocked(n);
      const sel = G.sel === i;
      const DS = page === 1 ? Art.officeDoor : page === 2 ? Art.winterDoor : page === 3 ? Art.clockDoor : Art.door;
      const img = done ? DS.open : DS.closed;
      const hov = UI.hit(cx - 16, cy - 4, 32, 50);
      if (hov && Input.mouse.moved) G.sel = i;
      const shake = this.shake && this.shake.i === i && this.shake.t > 0 ? Math.round(Math.sin(this.shake.t * 60) * 2) : 0;
      const lift = sel && open ? Math.round(-1 - Math.sin(t * 5) * 0.8) : 0;
      if (sel && open) drawGlow(ctx, cx, cy + 12, 22, '#ffe7a3', 0.3);
      ctx.globalAlpha = open ? 1 : 0.35;
      ctx.drawImage(img, cx - Math.floor(img.width / 2) + shake, cy + lift);
      ctx.globalAlpha = 1;
      if (!open && STAGES[n - 1]) this.lock(ctx, cx + shake, cy + 9);
      if (sel && !open && STAGES[n - 1]) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(cx - 9, cy + 41, 18, 1); }
      UI.text(ctx, String(n), cx, cy + 27, sel && open ? '#ffe7a3' : open ? '#ffffff' : 'rgba(255,255,255,0.45)', 11, 'center', true);
      if (done) UI.text(ctx, fmtTime(done.best), cx, cy + 39, 'rgba(255,255,255,0.7)', 11, 'center');
      if (sel && open) { ctx.fillStyle = '#ffe7a3'; ctx.fillRect(cx - 9, cy + 41 + (done ? 11 : 0), 18, 1); }
      if (hov && Input.mouse.clicked) { if (open) this.enter(G, i); else if (STAGES[n - 1]) this.deny(i); }
    }
    if (this.shake && this.shake.t > 0) this.shake.t -= 1 / 60;
    const selN = page * 10 + G.sel + 1;
    if (!avail) UI.text(ctx, '아직 열리지 않은 장이에요', VW / 2, 196, 'rgba(255,255,255,0.8)', 11, 'center');
    else if (!this.unlocked(selN)) UI.text(ctx, '앞 스테이지를 깨면 열려요', VW / 2, 196, 'rgba(255,255,255,0.8)', 11, 'center');
    else UI.text(ctx, Touch.on ? '문을 눌러서 들어가기' : '방향키로 고르고 스페이스로 들어가기', VW / 2, 196, 'rgba(255,255,255,0.6)', 11, 'center', false);
    // keys
    if (Input.pressed.right) { if (G.sel % 5 === 4 || G.sel === 9) this.flip(G, 1); else { G.sel++; Sfx.play('select'); } }
    if (Input.pressed.left) { if (G.sel % 5 === 0) this.flip(G, -1); else { G.sel--; Sfx.play('select'); } }
    if (Input.pressed.down && G.sel < 5) { G.sel += 5; Sfx.play('select'); }
    if (Input.pressed.up && G.sel >= 5 && !Input.pressed.confirm) { G.sel -= 5; Sfx.play('select'); }
    if (Input.pressed.confirm && avail) { if (this.unlocked(selN)) this.enter(G, G.sel); else this.deny(G.sel); }
    if (Input.pressed.back) G.go(() => { G.scene = 'title'; });
  },
  flip(G, d) {
    const p = clamp(G.page + d, 0, 9);
    if (p !== G.page) { G.page = p; Sfx.play('select'); G.sel = d > 0 ? Math.floor(G.sel / 5) * 5 : Math.floor(G.sel / 5) * 5 + 4; }
  },
  unlocked(n) { return n === 1 || !!Store.data.cleared[n - 1]; },
  deny(i) { Sfx.play('deny'); this.shake = { i, t: 0.25 }; },
  lock(ctx, x, y) {
    // small padlock over the door
    ctx.fillStyle = '#2a2430'; ctx.fillRect(x - 4, y + 2, 9, 7);
    ctx.fillStyle = '#e8c46c'; ctx.fillRect(x - 3, y + 3, 7, 5);
    ctx.fillStyle = '#2a2430'; ctx.fillRect(x, y + 4, 1, 2);
    ctx.fillStyle = '#c9cfd6'; ctx.fillRect(x - 2, y - 1, 1, 3); ctx.fillRect(x + 2, y - 1, 1, 3); ctx.fillRect(x - 1, y - 2, 3, 1);
  },
  // open the select screen on the furthest stage you can play
  focusLatest(G) {
    let n = 1;
    while (STAGES[n] && this.unlocked(n + 1)) n++;
    G.page = Math.floor((n - 1) / 10); G.sel = (n - 1) % 10;
  },
  enter(G, i) {
    const n = G.page * 10 + i;
    if (!STAGES[n] || !this.unlocked(n + 1)) return;
    Sfx.play('ok');
    const x0 = VW / 2 - 100;
    G.go(() => G.startStage(n), x0 + (i % 5) * 50, 92 + Math.floor(i / 5) * 58);
  },
};

// ---- stage clear ----
UI.clear = function (ctx, G, dt) {
  const r = G.result;
  r.t += dt;
  BG.draw(ctx, G.view ? G.view.x : 0, G.view ? G.view.y : 0, G.level, G.time);
  ctx.fillStyle = 'rgba(24,30,40,0.45)'; ctx.fillRect(0, 0, VW, VH);
  const e = ease.outBack(clamp(r.t / 0.5, 0, 1));
  const y = Math.round(58 + (1 - e) * 10);
  ctx.globalAlpha = clamp(r.t / 0.3, 0, 1);
  UI.text(ctx, String(G.idx + 1).padStart(2, '0') + '  ' + STAGES[G.idx].name, VW / 2, y, '#ffe7a3', 11, 'center', true);
  UI.text(ctx, '통과', VW / 2, y + 16, '#ffffff', 33, 'center', true);
  const line = (k, label, val, yy) => {
    const a = clamp((r.t - 0.35 - k * 0.15) / 0.25, 0, 1);
    ctx.globalAlpha = a;
    UI.text(ctx, label, VW / 2 - 60, yy, 'rgba(255,255,255,0.7)', 11, 'left');
    UI.text(ctx, val, VW / 2 + 60, yy, '#ffffff', 11, 'right', true);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(VW / 2 - 60, yy + 14, 120, 1);
  };
  line(0, '시간', fmtTime(r.time) + (r.best ? '  최고' : ''), y + 64);
  line(1, '넘어진 횟수', String(r.deaths), y + 82);
  ctx.globalAlpha = clamp((r.t - 0.9) / 0.3, 0, 1);
  const next = STAGES[G.idx + 1];
  const live = r.t > 0.6;
  const btns = [['목록', 'list'], ['다시', 'again']];
  if (next) btns.push(['다음', 'next']);
  const bw = 56, gap = 8, tot = btns.length * bw + (btns.length - 1) * gap;
  let act = null;
  btns.forEach(([label, id], i) => {
    const bx = Math.round(VW / 2 - tot / 2 + i * (bw + gap)), by = y + 106;
    const main = id === 'next' || (!next && id === 'list');
    if (UI.button(ctx, id, bx, by, bw, 17, hov => UI.text(ctx, label, bx + bw / 2, by + 3, main || hov ? '#ffe7a3' : '#fff', 11, 'center', false, null)) && live) act = id;
  });
  if (!Touch.on) UI.text(ctx, next ? '스페이스  다음     R  다시     Esc  목록' : 'Esc  목록     R  다시', VW / 2, y + 130, 'rgba(255,255,255,0.5)', 11, 'center', false, null);
  ctx.globalAlpha = 1;
  if (live && !act) {
    if (Input.pressed.confirm && next) act = 'next';
    else if (Input.pressed.restart) act = 'again';
    else if (Input.pressed.back || (Input.pressed.confirm && !next)) act = 'list';
  }
  if (act === 'next') G.go(() => G.startStage(G.idx + 1));
  else if (act === 'again') G.go(() => G.startStage(G.idx));
  else if (act === 'list') G.go(() => { G.scene = 'select'; G.page = 0; G.sel = G.idx % 10; });
};

// ---- iris transition ----
UI.trans = function (ctx, G, dt) {
  const tr = G.trans;
  if (!tr) return;
  tr.t += dt;
  const D = 0.38;
  let k = clamp(tr.t / D, 0, 1);
  if (tr.phase === 'out' && k >= 1) { try { tr.fn(); } catch (err) { console.error(err); } tr.phase = 'in'; tr.t = 0; k = 0; tr.cx = VW / 2; tr.cy = VH / 2; if (G.scene === 'play') { tr.cx = snap(G.player.cx - G.cam.x); tr.cy = snap(G.player.cy - G.cam.y); } }
  const maxR = 260;
  const r = tr.phase === 'out' ? maxR * (1 - ease.inCubic(k)) : maxR * ease.outCubic(k);
  ctx.fillStyle = '#1d1a26';
  ctx.beginPath();
  ctx.rect(0, 0, VW, VH);
  ctx.arc(tr.cx, tr.cy, Math.max(0, r), 0, TAU, true);
  ctx.fill('evenodd');
  if (tr.phase === 'in' && k >= 1) G.trans = null;
};
