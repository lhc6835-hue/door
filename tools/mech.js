const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto('file://' + require('path').resolve('dist/index.html'));
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const o = {};
    let s = __sim(3, 120 * 8, () => ({ r: true })); o.mugung_deaths_running = s.deaths;
    s = __sim(4, 120 * 3, (f) => ({ r: f < 40 })); o.crumble_deaths_standing = s.deaths;
    s = __sim(7, 120 * 3, () => ({ r: true })); o.gravity_g = Game.player.gdir + ' y=' + Game.player.y.toFixed(0);
    s = __sim(9, 120 * 2, (f) => ({ j: true, jp: f === 1 })); o.jet_rise = (Game.level.start.y - Game.player.y).toFixed(0) + ' fuel=' + Game.rule.fuel.toFixed(0);
    s = __sim(10, 120 * 8, () => ({})); o.bees_deaths_idle = s.deaths;
    s = __sim(1, 120 * 3, (f) => ({ j: f % 30 < 10, jp: f % 30 === 0 })); o.limit_left = Game.rule.left;
    s = __sim(8, 120 * 3, (f) => ({ r: true, j: f > 60 && f < 120, jp: f === 61 })); o.ghost_revealed = [...Game.level.reveal.values()].filter(v => v > 0).length + ' deaths=' + s.deaths;
    s = __sim(6, 120 * 8, (f) => ({ l: false })); o.wind_state = Game.rule.state;
    return o;
  });
  console.log(r); await b.close();
})();
