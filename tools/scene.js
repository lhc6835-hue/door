// node tools/scene.js out.png "<js run after load>" [waitMs]
const { chromium } = require('playwright');
(async () => {
  const [,, out, js, wait = 600, q = ''] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1152, height: 648 } });
  p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto('file://' + require('path').resolve('dist/index.html') + q);
  await p.waitForTimeout(400);
  await p.evaluate(js);
  await p.waitForTimeout(+wait);
  await p.screenshot({ path: out }); await b.close();
})();
