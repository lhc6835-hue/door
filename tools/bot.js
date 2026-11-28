const { chromium } = require('playwright');
const stages = (process.argv[2] || '1,2,3,4,5,6,7,8,10,11,14,15,19,20').split(',').map(Number);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto('file://' + require('path').resolve('dist/index.html'));
  await p.waitForTimeout(300);
  if (process.env.TR) await p.evaluate(() => { window.TR = 1; });
  for (const st of stages) {
    const r = await p.evaluate((st) => {
      let hold = 0, airDone = false, lastDeaths = 0, maxX = 0, stall = 0;
      const S = (L, x, y) => L.solid(Math.floor(x / 12), Math.floor(y / 12)) || (L.char(Math.floor(x / 12), Math.floor(y / 12)) === '=');
      const haz = (L, x, y) => L.char(Math.floor(x / 12), Math.floor(y / 12)) === '^';
      const tr = [];
      const res = __sim(st, 120 * 90, (f, pl, G) => {
        if (window.TR && f % 30 === 0) tr.push(`${f} ${(pl.x/12).toFixed(1)},${(pl.y/12).toFixed(1)} ${pl.grounded?'G':'A'}${pl.dead?' D':''}`);
        const L = G.level, R = G.rule, g = pl.gdir;
        if (pl.dead) { hold = 0; return {}; }
        maxX = Math.max(maxX, pl.x);
        // rule-aware waiting
        if (R.syl && (R.state === 'look' || R.state === 'turn' || (R.state === 'sing' && R.idx >= 8))) return {};
        if (R.windDir && pl.grounded && (R.state !== 'calm' || R.t > R.dur - 1.0)) {
          // stop before an edge or before jumping
          const fx = pl.x + pl.w + 8;
          const ground = S(L, fx, g > 0 ? pl.y + pl.h + 2 : pl.y - 2);
          if (!ground || S(L, fx, pl.y + 10)) return {};
        }
        const front = pl.x + pl.w;
        const feet = g > 0 ? pl.y + pl.h : pl.y;
        const solidBelow = (x) => { for (let k = 0; k < 7; k++) { const ty = Math.floor((feet + g * (2 + k * 12)) / 12); if (ty >= L.h - 1 || ty < 1) break; const tx = Math.floor(x / 12); if (L.char(tx, ty - g) === '^') break; if (L.solid(tx, ty) || L.char(tx, ty) === '=' || (L.reveal && L.reveal.has(ty * L.w + tx))) return true; } return false; };
        let want = false, right = true;
        if (pl.grounded) {
          airDone = false;
          const wall = S(L, front + 6, pl.y + 4) || S(L, front + 6, pl.y + pl.h - 4) || haz(L, front + 6, feet - g * 4);
          const tile = L.char(Math.floor((front + 1) / 12), Math.floor((feet + g * 3) / 12));
          const edge = !(L.solid(Math.floor((front + 1) / 12), Math.floor((feet + g * 3) / 12)) || tile === '=');
          if (wall || edge) want = true;
        } else if (pl.vy * g > 0) {
          // descending: if solid ground is right under us, stop pushing to avoid overshooting
          if (solidBelow(pl.cx) && !solidBelow(pl.cx + 18)) right = false;
        }
        if (want) hold = 80;
        let jp = want;
        if (!pl.grounded && !airDone && pl.airJumps > 0 && pl.vy * g > -20) {
          const wall = S(L, front + 8, pl.y + pl.h - 2);
          if (!solidBelow(pl.cx + 10) || wall) { jp = true; hold = 80; airDone = true; }
        }
        if (hold > 0) hold--;
        if (R.input && R.input !== undefined && st === 5) return { l: right, j: hold > 0, jp };
        return { r: right, j: hold > 0, jp };
      });
      return { tr: window.TR ? tr.join(' | ') : undefined, st, cleared: res.cleared, deaths: res.deaths, t: res.f ? (res.f / 120).toFixed(1) : '-', x: (Game.player.x / 12).toFixed(1), y: (Game.player.y / 12).toFixed(1), maxX: (maxX/12).toFixed(1), left: Game.rule.left, cp: Game.respawn.x/12, items: Game.level.items.map(i=>i.taken?1:0).join('') };
    }, st);
    console.log(JSON.stringify(r));
  }
  await b.close();
})();
