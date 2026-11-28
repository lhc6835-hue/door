const { chromium, devices } = require('playwright');
(async () => {
  const SP = process.argv[2];
  const b = await chromium.launch();
  for (const [name, landscape] of [['land', true], ['port', false]]) {
    const d = devices['iPhone 13'];
    const vp = landscape ? { width: d.viewport.height, height: d.viewport.width } : d.viewport;
    const ctx = await b.newContext({ ...d, viewport: vp, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    p.on('pageerror', e => console.log('ERR:', e.message));
    await p.goto('file://' + require('path').resolve('dist/index.html') + '?dev&stage=1');
    await p.waitForTimeout(500);
    const cdp = await ctx.newCDPSession(p);
    const box = async sel => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
    const pad = await box('#tpad'), jb = await box('#tjump');
    const x0 = await p.evaluate(() => __G.player.x);
    const rp = { x: pad.x + pad.w * 0.8, y: pad.y + pad.h / 2, id: 1 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [rp] });
    await p.waitForTimeout(700);
    const jp = { x: jb.x + jb.w / 2, y: jb.y + jb.h / 2, id: 2 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [rp, jp] });
    await p.waitForTimeout(150);
    const yMid = await p.evaluate(() => __G.player.y);
    await p.screenshot({ path: `${SP}/mob_${name}.png` });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(600);
    const st = await p.evaluate(() => ({ x: __G.player.x, y: __G.player.y, scale: SCALE, cw: getComputedStyle(document.getElementById('game')).width }));
    console.log(name, JSON.stringify({ x0, yMid, ...st, pad, jb }));
    await ctx.close();
  }
  await b.close();
})();
