// node tools/hop.js <stage> '<json list of hops>'
// hop: {from:[x,feetY], to:[minX,maxX,feetY] | to:'lift', wait:maxFrames, run:frames, tol:px, pre:frames}
// For each hop: stand at `from` (world clock advanced by `pre` frames first), wait w frames, run right r frames
// then jump holding h frames, steering right until over the target, and report the (w,r,h) combos that land.
const { chromium } = require('playwright');
(async () => {
  const [,, st, hopsJson] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + require('path').resolve('dist/index.html')); await p.waitForTimeout(300);
  const out = await p.evaluate(([st, hops]) => hops.map(hp => {
    const ok = [];
    const [fx, fy] = hp.from, maxW = hp.wait ?? 240, pre = hp.pre ?? 0;
    for (let w = 0; w <= maxW; w += 6)
      for (const r of hp.runs || [0, 8, 16])
        for (let h = 6; h <= 90; h += 6) {
          let res = 'air', phase = 0, n = 0;
          __sim(st, pre + w + r + 300, (f, pl, G) => {
            if (f === 0) { pl.reset(fx * 12, fy * 12, 1); G.respawn = { x: fx * 12, y: fy * 12, g: 1 }; }
            if (f < pre) { pl.reset(fx * 12, fy * 12, 1); return {}; }
            if (res !== 'air') return {};
            if (pl.dead) { res = 'dead'; return {}; }
            n++;
            if (phase === 0) { if (n >= w) phase = 1; return {}; }
            if (phase === 1) { if (n >= w + r) { phase = 2; return { r: true, jp: true, j: true }; } return { r: true }; }
            const k = n - w - r;
            if (k > 3 && pl.grounded) {
              const fyNow = (pl.y + pl.h) / 12;
              if (hp.to === 'lift') res = pl.on ? 'ok' : 'miss';
              else res = pl.cx / 12 >= hp.to[0] && pl.cx / 12 <= hp.to[1] && Math.abs(fyNow - hp.to[2]) < 0.2 ? 'ok' : 'miss';
              return {};
            }
            const over = hp.to !== 'lift' && pl.cx / 12 > hp.to[0] + 0.6;
            return { r: !over, j: k < h };
          });
          if (res === 'ok') { ok.push(`w${w}r${r}h${h}`); break; }
        }
    return `${JSON.stringify(hp.from)} -> ${JSON.stringify(hp.to)}: ${ok.length ? ok.length + ' ok, e.g. ' + ok.slice(0, 4).join(' ') : 'NONE'}`;
  }), [+st, JSON.parse(hopsJson)]);
  console.log(out.join('\n')); await b.close();
})();
