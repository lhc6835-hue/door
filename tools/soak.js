// long-run memory check: node tools/soak.js $(pwd)/dist/index.html <seconds> <sample every N s>
// keeps a lit lantern on screen, runs back and forth, samples canvas count/bytes, heap and game speed
const { chromium } = require('playwright');
(async () => {
  const [,, file, secs = 60, every = 30] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1152, height: 648 } });
  await p.addInitScript(() => {
    window.__canvasBytes = 0; window.__canvasCount = 0;
    const orig = Document.prototype.createElement;
    Document.prototype.createElement = function (t, ...r) {
      const el = orig.call(this, t, ...r);
      if (String(t).toLowerCase() === 'canvas') {
        window.__canvasCount++;
        let w = 300, h = 150;
        Object.defineProperty(el, 'width', { get() { return w; }, set(v) { window.__canvasBytes += (v * h - w * h) * 4; w = v; HTMLCanvasElement.prototype.__lookupSetter__ ? 0 : 0; Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width').set.call(el, v); } });
        Object.defineProperty(el, 'height', { get() { return h; }, set(v) { window.__canvasBytes += (w * v - w * h) * 4; h = v; Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'height').set.call(el, v); } });
        window.__canvasBytes += w * h * 4;
      }
      return el;
    };
  });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + file + '?dev&stage=1'); await p.waitForTimeout(500);
  // keep a lit lantern on screen the whole time, and keep the player running back and forth
  await p.evaluate(() => { __G.level.checkpoints.forEach(c => (c.on = true)); });
  const t0 = Date.now(); let lastT = await p.evaluate(() => __G.time), lastW = Date.now();
  while (Date.now() - t0 < secs * 1000) {
    await p.keyboard.down('ArrowRight'); await p.waitForTimeout(700); await p.keyboard.up('ArrowRight');
    await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(700); await p.keyboard.up('ArrowLeft');
    if (Date.now() - lastW > every * 1000) {
      const m = await p.evaluate(() => ({ t: __G.time, canvases: window.__canvasCount, canvasMB: (window.__canvasBytes / 1048576).toFixed(0), heapMB: (performance.memory.usedJSHeapSize / 1048576).toFixed(0) }));
      const fps = ((m.t - lastT) / ((Date.now() - lastW) / 1000)).toFixed(2);
      console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s  canvases=${m.canvases}  canvasMB=${m.canvasMB}  heapMB=${m.heapMB}  gameTime/realTime=${fps}`);
      lastT = m.t; lastW = Date.now();
    }
  }
  console.log('errors', [...new Set(errs)]);
  await b.close();
})();
