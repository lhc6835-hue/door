// node tools/trace.js <stage> "<js keyFn body>" frames every
const { chromium } = require('playwright');
(async () => {
  const [,, st, body, frames = 600, every = 20] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto('file://' + require('path').resolve('dist/index.html'));
  await p.waitForTimeout(300);
  const r = await p.evaluate(([st, body, frames, every]) => {
    const fn = new Function('f', 'pl', 'G', body);
    const out = [];
    const res = __sim(+st, +frames, (f, pl, G) => { const k = fn(f, pl, G) || {}; if (f % every === 0 || k.jp) out.push(`${f} x=${(pl.x / 12).toFixed(2)} y=${(pl.y / 12).toFixed(2)} g=${pl.grounded ? 1 : 0} ${pl.dead ? 'DEAD' : ''}${k.jp ? ' JUMP' : ''}`); return k; });
    out.push('cleared=' + res.cleared + ' deaths=' + res.deaths);
    return out.join('\n');
  }, [st, body, frames, every]);
  console.log(r); await b.close();
})();
