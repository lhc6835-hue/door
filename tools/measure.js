const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto('file://' + require('path').resolve('dist/index.html'));
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    // flat jump from standing, full hold
    const out = {};
    let s = __sim(10, 200, (f) => ({ j: f >= 2 && f < 120, jp: f === 2 }));
    const y0 = s.log[0][1]; out.height = y0 - Math.min(...s.log.map(l => l[1]));
    // running jump distance: run 60 frames, jump, measure x travel till landing at same height
    s = __sim(10, 400, (f) => ({ r: true, j: f >= 60 && f < 200, jp: f === 60 }));
    const xs = s.log[59][0]; let land = s.log.findIndex((l, i) => i > 62 && l[2]); out.dist = s.log[land][0] - xs; out.airFrames = land - 60;
    // double jump height (stage 2 rule)
    s = __sim(2, 300, (f) => ({ j: (f >= 2 && f < 60) || (f >= 64 && f < 200), jp: f === 2 || f === 64 }));
    const y2 = s.log[0][1]; out.dbl = y2 - Math.min(...s.log.map(l => l[1]));
    s = __sim(2, 400, (f) => ({ r: true, j: (f >= 30 && f < 70) || (f >= 74 && f < 200), jp: f === 30 || f === 74 }));
    out.dblDist = s.log[s.log.findIndex((l, i) => i > 35 && l[2])][0] - s.log[29][0];
    return out;
  });
  console.log(r); await b.close();
})();
