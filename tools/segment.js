// node tools/segment.js <stage> '[[fromX, feetY, edgeX, targetMinX, targetFeetY], ...]'  (tile units)
// for each hop, tries hold lengths and reports which ones land on the target without dying
const { chromium } = require('playwright');
(async () => {
  const [,, st, segs] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + require('path').resolve('dist/index.html')); await p.waitForTimeout(300);
  const r = await p.evaluate(([st, segs]) => {
    const out = [];
    for (const [fx, fy, edge, tmin, tfy] of segs) {
      const ok = [];
      for (let hold = 4; hold <= 160; hold += 4) {
        for (const runIn of [0, 1]) {
          let jumped = false, h = 0, res = 'air';
          __sim(st, 360, (f, pl, G) => {
            if (f === 0) { pl.reset(fx * 12, fy * 12, 1); G.respawn = { x: fx * 12, y: fy * 12, g: 1 }; }
            if (res !== 'air') return {};
            if (pl.dead) { res = 'dead'; return {}; }
            if (jumped && pl.grounded) { res = (pl.cx / 12 >= tmin && Math.abs(pl.y + pl.h - tfy * 12) < 2) ? 'ok' : 'miss'; return {}; }
            const front = (pl.x + pl.w) / 12;
            if (!jumped) { if (front >= edge - (runIn ? 0.0 : 0.3) && pl.grounded) { jumped = true; h = hold; return { r: true, jp: true, j: true }; } return { r: true }; }
            h--; return { r: true, j: h > 0 };
          });
          if (res === 'ok') ok.push(hold + (runIn ? '' : 'e'));
        }
      }
      out.push(`${fx}->${tmin}: ${ok.length ? ok.join(',') : 'NONE'}`);
    }
    return out.join('\n');
  }, [+st, JSON.parse(segs)]);
  console.log(r); await b.close();
})();
