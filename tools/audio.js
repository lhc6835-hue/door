const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto('file://' + require('path').resolve('dist/index.html'));
  await p.waitForTimeout(300);
  await p.keyboard.press('Space');
  await p.waitForTimeout(2500);
  const r = await p.evaluate(() => ({ state: Sfx.ctx && Sfx.ctx.state, decoded: Object.keys(Sfx.buf).length, total: Object.keys(AUDIO_DATA).length, music: Music.cur, garden: Sfx.buf.bgm_garden && Sfx.buf.bgm_garden.duration.toFixed(1), scene: __G.scene }));
  console.log(r);
  await p.evaluate(() => { __G.startStage(8); });
  await p.waitForTimeout(800);
  await p.keyboard.down('Space'); await p.waitForTimeout(900);
  console.log(await p.evaluate(() => ({ music: Music.cur, jetLoop: !!Sfx.loops.jet, burn: __G.rule.burn })));
  await b.close();
})();
