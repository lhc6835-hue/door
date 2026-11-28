// random-input soak test: node tools/fuzz.js <from> <to> <seconds per stage>
const { chromium } = require('playwright');
(async () => {
  const [,, a = 1, z = 30, secs = 12] = process.argv;
  const b = await chromium.launch();
  const keys = ['ArrowLeft', 'ArrowRight', 'Space', 'ArrowUp', 'ArrowDown', 'KeyR', 'Escape', 'Enter', 'KeyZ'];
  const jobs = [];
  for (let st = +a; st <= +z; st++) jobs.push((async () => {
    const p = await b.newPage({ viewport: { width: 768, height: 432 } });
    const errs = [];
    p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
    await p.goto('file://' + require('path').resolve('dist/index.html') + '?dev&stage=' + st);
    await p.waitForTimeout(300);
    let seed = st * 99991;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const t0 = Date.now(); const held = new Set();
    let lastFrame = await p.evaluate(() => __G.time);
    while (Date.now() - t0 < +secs * 1000) {
      const k = keys[Math.floor(rnd() * keys.length)];
      if (k === 'ArrowRight' || k === 'Space') { if (held.has(k)) { await p.keyboard.up(k); held.delete(k); } else { await p.keyboard.down(k); held.add(k); } }
      else if (rnd() < 0.3) await p.keyboard.press(k);
      if (rnd() < 0.1) await p.mouse.click(rnd() * 768, rnd() * 432);
      await p.waitForTimeout(40 + rnd() * 120);
    }
    const now = await p.evaluate(() => ({ t: __G.time, scene: __G.scene, paused: __G.paused, trans: !!__G.trans, idx: __G.idx }));
    const advancing = now.t > lastFrame + 1;
    await p.close();
    return { st, errs: [...new Set(errs)], advancing, ...now };
  })());
  for (const r of await Promise.all(jobs)) if (r.errs.length || !r.advancing) console.log(JSON.stringify(r));
  console.log('done');
  await b.close();
})();
