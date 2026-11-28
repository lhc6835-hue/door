const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + require('path').resolve('dist/index.html')); await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const s = __sim(27, 400, (f) => ({ j: f >= 2 && f < 300, jp: f === 2 }));
    const land = s.log.findIndex((l, i) => i > 5 && l[2]);
    const sh = __sim(27, 400, (f) => ({ j: f >= 2 && f < 300, jp: f === 2 }));
    // drop from 4 tiles higher: time to fall extra 48px at fall gravity
    return { airFrames: land - 2, airSec: (land - 2) / 120, distFlat: ((land - 2) / 120 * 96).toFixed(0) };
  });
  console.log(r); await b.close();
})();
