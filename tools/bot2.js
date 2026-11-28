// hazard-aware bot: generic bot + saws + time freeze + autorun
const { chromium } = require('playwright');
const stages = process.argv[2].split(',').map(Number);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto('file://' + require('path').resolve('dist/index.html'));
  await p.waitForTimeout(300);
  for (const st of stages) {
    const r = await p.evaluate((st) => {
      let hold = 0, dither = 0, maxX = 0;
      const S = (L, x, y) => L.solid(Math.floor(x / 12), Math.floor(y / 12)) || L.char(Math.floor(x / 12), Math.floor(y / 12)) === '=';
      const haz = (L, x, y) => L.char(Math.floor(x / 12), Math.floor(y / 12)) === '^';
      const res = __sim(st, 120 * 120, (f, pl, G) => {
        const L = G.level, R = G.rule;
        if (pl.dead) { hold = 0; return {}; }
        maxX = Math.max(maxX, pl.x);
        const front = pl.x + pl.w, feet = pl.y + pl.h;
        // saw danger: where will each saw be soon?
        let block = false, jumpOver = false;
        for (const o of L.saws) {
          const sc = R.timeScale ? 1 : 1;
          for (const dt of [0, 0.15, 0.3, 0.45]) {
            const k = 0.5 - 0.5 * Math.cos(2 * Math.PI * ((L.clock + dt) / o.period + o.phase));
            const sx = o.x0 + o.dx * k, sy = o.y0 + o.dy * k;
            const ahead = sx + 12 > pl.x - 2 && sx < front + 34;
            const vert = sy + 12 > pl.y - 30 && sy < feet;
            if (ahead && vert) {
              if (o.dy === 0 && sy > feet - 14) jumpOver = jumpOver || (sx > front + 6 && sx < front + 30);
              else block = true;
            }
          }
        }
        let right = true, want = false;
        // lifts: ride quietly, leave when ground is close ahead; board only when the lift is in reach
        if (pl.on && pl.on.type === 'lift') {
          let land = false;
          for (let k = 1; k <= 4 && !land; k++) for (let r = -2; r <= 3; r++) if (L.solid(Math.floor((front + k * 12) / 12), Math.floor((feet + r * 12) / 12)) && !L.solid(Math.floor((front + k * 12) / 12), Math.floor((feet + (r - 1) * 12) / 12))) { if (r <= 1) land = true; break; }
          if (!land) return {};
          const atEdge = front + 2 > pl.on.x + pl.on.w;
          if (atEdge) hold = 70;
          if (hold > 0) hold--;
          return { r: true, j: hold > 0, jp: atEdge };
        }
        if (pl.grounded && L.plats.some(o => o.type === 'lift' && o.x > pl.x - 40 && o.x < front + 120)) {
          const tile = Math.floor((front + 1) / 12), row = Math.floor((feet + 3) / 12);
          const nearEdge = !(L.solid(Math.floor((front + 14) / 12), row));
          if (nearEdge) {
            const ok = L.plats.some(o => o.type === 'lift' && o.x < front + 30 && o.x + o.w > front + 10 && o.y > feet - 30 && o.y < feet + 26 && Math.abs((o.x - o.px)) < 0.6 || (o.type === 'lift' && o.x < front + 22 && o.x + o.w > front + 4 && Math.abs(o.y - feet) < 20));
            if (!ok) return {};
          }
        }
        if (pl.grounded) {
          const wall = S(L, front + 6, pl.y + 4) || S(L, front + 6, feet - 4) || haz(L, front + 6, feet - 4);
          const tile = Math.floor((front + 1) / 12), row = Math.floor((feet + 3) / 12);
          const edge = !(L.solid(tile, row) || L.char(tile, row) === '=');
          if (wall || edge || jumpOver) want = true;
        } else if (pl.vy > 0) {
          let below = false; for (let k = 0; k < 6; k++) { const ty = Math.floor((feet + 2 + k * 12) / 12); if (ty >= L.h - 1) break; if (L.char(Math.floor(pl.cx / 12), ty - 1) === '^') break; if (L.solid(Math.floor(pl.cx / 12), ty) || L.char(Math.floor(pl.cx / 12), ty) === '=') { below = true; break; } }
          let ahead = false; for (let k = 0; k < 6; k++) { const ty = Math.floor((feet + 2 + k * 12) / 12); if (ty >= L.h - 1) break; if (L.solid(Math.floor((pl.cx + 18) / 12), ty)) { ahead = true; break; } }
          if (below && !ahead) right = false;
        }
        if (block && pl.grounded && !want) {
          // wait; if time only runs while moving, shuffle in place
          if (R.timeScale) { dither++; return { r: dither % 16 < 8, l: dither % 16 >= 8 }; }
          return {};
        }
        if (want) hold = 70;
        if (hold > 0) hold--;
        const k = { r: right, j: hold > 0, jp: want };
        if (st === 15 && R.dir < 0) { k.l = true; k.r = false; }
        return k;
      });
      return { st, cleared: res.cleared, deaths: res.deaths, t: res.f ? (res.f / 120).toFixed(1) : '-', x: (Game.player.x / 12).toFixed(1), maxX: (maxX / 12).toFixed(1), cp: (Game.respawn.x / 12).toFixed(1) };
    }, st);
    console.log(JSON.stringify(r));
  }
  await b.close();
})();
