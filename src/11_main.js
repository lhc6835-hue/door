// ---------- boot & loop ----------
(function main() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const W = document.documentElement.clientWidth || innerWidth, H = document.documentElement.clientHeight || innerHeight;
    if (Touch.on) {
      // phones: fill the width (portrait) or the screen (landscape); keep the backing store a whole multiple
      const portrait = H > W;
      const fit = portrait ? W / VW : Math.min(W / VW, H / VH);
      const s = Math.max(1, Math.ceil(fit * dpr));
      SCALE = s;
      canvas.width = VW * s; canvas.height = VH * s;
      canvas.style.width = Math.floor(VW * fit) + 'px'; canvas.style.height = Math.floor(VH * fit) + 'px';
      document.body.classList.toggle('portrait', portrait);
      return;
    }
    const s = Math.max(1, Math.floor(Math.min((W * dpr) / VW, (H * dpr) / VH)));
    SCALE = s;
    canvas.width = VW * s; canvas.height = VH * s;
    canvas.style.width = (VW * s) / dpr + 'px'; canvas.style.height = (VH * s) / dpr + 'px';
  }
  Touch.init();
  Full.init();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  resize();
  Store.load();
  if (Store.data.muted) Sfx.setMuted(true);
  Input.init(canvas);
  Motes.init();
  Title.init();
  const G = Game;
  const q = new URLSearchParams(location.search);
  // developer shortcut (tests): ?dev&stage=N jumps straight into a stage
  if (q.has('dev') && q.has('stage')) G.startStage(clamp(+q.get('stage') - 1, 0, STAGES.length - 1));
  let last = performance.now(), acc = 0;
  function frame(now) {
    try {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      Input.poll();
      G.time += dt;
      if (Input.pressed.full) Full.toggle();
      if (Input.pressed.mute) { Sfx.setMuted(!Sfx.muted); Store.data.muted = Sfx.muted; Store.save(); }
      if (G.scene === 'play') {
        if (!G.trans && !G.paused) {
          if (Input.pressed.pause) { G.paused = true; G.pauseSel = 0; Input.pressed.pause = false; Input.pressed.confirm = false; }
          else if (Input.pressed.restart && !G.exit && !G.player.dead) G.kill('reset');
        }
        if (Input.pressed.jump) G.pendingJump = true;
        if (!G.paused) {
          acc = Math.min(acc + dt, 0.25); // never try to catch up more than a quarter second
          let n = 0;
          while (acc >= STEP && n < 24) { G.step(STEP); acc -= STEP; n++; }
        }
      }
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      ctx.imageSmoothingEnabled = false;
      if (G.scene === 'title') Title.draw(ctx, G, dt);
      else if (G.scene === 'select') Select.draw(ctx, G);
      else if (G.scene === 'play') {
        G.drawWorld(ctx, G.paused ? 1 : acc / STEP);
        UI.hud(ctx, G);
        if (G.paused) UI.pause(ctx, G);
      } else if (G.scene === 'clear') UI.clear(ctx, G, dt);
      UI.trans(ctx, G, dt);
      Touch.show(G.scene === 'play' && !G.paused && !G.exit);
      {
        const R = G.rule, live = G.scene === 'play' && !G.paused && G.player && !G.player.dead && !G.trans;
        Sfx.loop('jet', !!(live && R && R.jet && R.burn), 0.14);
        let bv = 0;
        if (live && R && R.bees && R.delay <= 0) bv = clamp(1 - (G.player.cx - R.x) / 320, 0, 1) * 0.3;
        Sfx.loop('buzz', bv > 0.01, bv, 2.2);
        if (Sfx.ctx) Music.set(G.scene === 'title' || G.scene === 'select' ? 'bgm_title' : ['bgm_garden', 'bgm_office', 'bgm_winter', 'bgm_clock'][Math.min(3, Math.floor(G.idx / 10))]);
      }
      Input.endFrame();
    } catch (err) {
      // one bad frame must not stop the game: log it, reset stuck input/transition state and keep going
      console.error(err);
      try { Input.endFrame(); } catch (e2) {}
      if (G.trans && !(G.trans.t >= 0)) G.trans = null;
    }
    requestAnimationFrame(frame);
  }
  const fontsReady = document.fonts ? Promise.all([document.fonts.load('11px Galmuri11'), document.fonts.load('11px GalmuriB')]) : Promise.resolve();
  fontsReady.catch(() => {}).then(() => requestAnimationFrame(frame));
  window.__G = G;
})();
// deterministic simulation hook used by the test tools
window.__sim = function (stage, frames, keyFn) {
  const G = Game;
  G.startStage(stage - 1);
  G.intro = 0;
  const log = [];
  for (let f = 0; f < frames; f++) {
    const k = keyFn(f, G.player, G);
    Input.down.left = !!k.l; Input.down.right = !!k.r; Input.down.jump = !!k.j;
    if (k.jp) G.pendingJump = true;
    G.step(STEP);
    log.push([G.player.x, G.player.y, G.player.grounded, G.player.dead]);
    if (G.exit) return { cleared: true, f, deaths: G.deaths, log };
  }
  return { cleared: false, deaths: G.deaths, x: G.player.x, y: G.player.y, log };
};
