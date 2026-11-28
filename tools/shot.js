// usage: node tools/shot.js <html> <out.png> [w h wait evalJS]
const { chromium } = require('playwright');
(async () => {
  const [,, html, out, w = 768, h = 432, wait = 300, js] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  p.on('console', m => console.log('console:', m.text()));
  p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto('file://' + require('path').resolve(html));
  await p.waitForTimeout(+wait);
  if (js) { await p.evaluate(js); await p.waitForTimeout(300); }
  await p.screenshot({ path: out });
  await b.close();
})();
