// node tools/play.js <stage> <out.png> [script json: [[key,downMs,holdMs],...]] [totalMs]
const { chromium } = require('playwright');
(async () => {
  const [,, stage, out, script = '[]', total = 1500] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1152, height: 648 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('ERR:', e.message));
  p.on('console', m => console.log('console:', m.text()));
  await p.goto('file://' + require('path').resolve('dist/index.html') + '?dev&stage=' + stage);
  await p.waitForTimeout(400);
  const ev = JSON.parse(script); const t0 = Date.now();
  const timeline = [];
  for (const [k, at, hold] of ev) { timeline.push([at, 'down', k]); timeline.push([at + hold, 'up', k]); }
  timeline.sort((a, b) => a[0] - b[0]);
  for (const [at, kind, k] of timeline) { const w = at - (Date.now() - t0); if (w > 0) await p.waitForTimeout(w); kind === 'down' ? await p.keyboard.down(k) : await p.keyboard.up(k); }
  const rest = +total - (Date.now() - t0); if (rest > 0) await p.waitForTimeout(rest);
  await p.screenshot({ path: out });
  const st = await p.evaluate(() => { const G = window.__G; return { scene: G.scene, x: G.player && G.player.x, y: G.player && G.player.y, deaths: G.deaths }; });
  console.log(JSON.stringify(st));
  await b.close();
})();
