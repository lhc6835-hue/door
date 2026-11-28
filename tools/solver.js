// beam-search solver over real game physics: node tools/solver.js 11,12,...
const { chromium } = require('playwright');
const stages = process.argv[2].split(',').map(Number);
const BEAM = +(process.argv[3] || 40), MAXSTEP = +(process.argv[4] || 400);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto('file://' + require('path').resolve('dist/index.html'));
  await p.waitForTimeout(300);
  for (const st of stages) {
    const t0 = Date.now();
    const r = await p.evaluate(([st, BEAM, MAXSTEP]) => {
      const G = Game; G.startStage(st - 1); G.intro = 0;
      const L = G.level;
      // distance field from the door over open cells
      const W = L.w, H = L.h, dist = new Float32Array(W * H).fill(1e9);
      const open = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !(['#', 'I', '<', '>', 'v', 'V', 'x', 'i'].includes(L.t[y][x])) && L.t[y][x] !== '^';
      const q = []; const dx0 = Math.floor(L.door.x / 12), dy0 = Math.floor((L.door.y - 1) / 12);
      dist[dy0 * W + dx0] = 0; q.push([dx0, dy0]);
      while (q.length) { const [x, y] = q.shift(); const d = dist[y * W + x]; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = L.def.wrap ? (x + a + W) % W : x + a, ny = y + c; if (open(nx, ny) && dist[ny * W + nx] > d + 1) { dist[ny * W + nx] = d + 1; q.push([nx, ny]); } } }
      const h = (pl) => { const tx = Math.floor(pl.cx / 12), ty = Math.floor((pl.y + pl.h - 6) / 12); const d = dist[clamp(ty, 0, H - 1) * W + clamp(tx, 0, W - 1)]; return d > 1e8 ? 999 : d; };
      const snapS = () => {
        const pl = G.player;
        return {
          p: Object.assign({}, pl, { on: pl.on ? L.plats.indexOf(pl.on) : -1 }), clock: L.clock,
          plats: L.plats.map(o => Object.assign({}, o)), tog: L.tog, phase: [...L.phase],
          crumble: [...L.crumble].map(([k, v]) => [k, Object.assign({}, v)]), reveal: [...L.reveal], items: L.items.map(i => [i.taken, i.back]),
          rule: Object.fromEntries(Object.entries(G.rule).filter(([k, v]) => typeof v !== 'function' && (typeof v !== 'object' || v === null))),
          respawn: Object.assign({}, G.respawn), cps: L.checkpoints.map(c => c.on), deaths: G.deaths, exit: G.exit, cam: Object.assign({}, G.cam),
          icicles: L.icicles.map(k => Object.assign({}, k)), balls: L.balls.map(b => Object.assign({}, b)), spawn: L.spawners.map(x => x.t), hist: G.rule.hist ? G.rule.hist.slice() : null,
        };
      };
      const load = s => {
        L.plats = s.plats.map(o => Object.assign({}, o)); L.clock = s.clock; L.tog = s.tog; L.phase = new Set(s.phase);
        L.crumble = new Map(s.crumble.map(([k, v]) => [k, Object.assign({}, v)])); L.reveal = new Map(s.reveal);
        L.items.forEach((it, i) => { it.taken = s.items[i][0]; it.back = s.items[i][1]; });
        Object.assign(G.rule, s.rule); G.respawn = Object.assign({}, s.respawn); L.checkpoints.forEach((c, i) => (c.on = s.cps[i]));
        G.deaths = s.deaths; G.exit = s.exit; Object.assign(G.cam, s.cam);
        L.icicles = s.icicles.map(k => Object.assign({}, k)); L.balls = s.balls.map(b => Object.assign({}, b)); L.spawners.forEach((x, i) => (x.t = s.spawn[i])); if (s.hist) G.rule.hist = s.hist.slice();
        Object.assign(G.player, s.p); G.player.on = s.p.on >= 0 ? L.plats[s.p.on] : null;
      };
      const ACT = [{ r: 1 }, { r: 1, j: 1 }, { l: 1 }, { l: 1, j: 1 }, {}, { j: 1 }];
      const CH = 12;
      let beam = [{ s: snapS(), prevJ: false, path: [] }];
      let best = 1e9;
      for (let step = 0; step < MAXSTEP; step++) {
        const next = [];
        for (const node of beam) {
          for (let ai = 0; ai < ACT.length; ai++) {
            const a = ACT[ai];
            load(node.s);
            let dead = false, won = false;
            for (let f = 0; f < CH; f++) {
              Input.down.left = !!a.l; Input.down.right = !!a.r; Input.down.jump = !!a.j;
              if (f === 0 && a.j && !node.prevJ) G.pendingJump = true;
              G.step(1 / 120);
              if (G.player.dead) { dead = true; break; }
              if (G.exit) { won = true; break; }
            }
            if (won) return { cleared: true, steps: step, path: node.path.concat(ai).join('') };
            if (dead) continue;
            const pl = G.player;
            let support = pl.grounded;
            if (!support) {
              const tx = Math.floor(pl.cx / 12);
              for (let k = 0; k < 26 && !support; k++) { const ty = Math.floor((pl.y + pl.h) / 12) + k; if (ty >= L.h - 1) break; if (L.char(tx, ty) === '^') break; if (L.solid(tx, ty) || L.char(tx, ty) === '=' || L.char(tx, ty) === 'a' || L.char(tx, ty) === 'b') support = true; }
              if (!support) support = L.plats.some(o => o.x < pl.cx + 30 && o.x + o.w > pl.cx - 30 && o.y > pl.y) || L.vents.some(v => Math.abs(v.x + 12 - pl.cx) < 30);
            }
            const sc = h(pl) * 12 + (support ? 0 : 40);
            next.push({ s: snapS(), prevJ: !!a.j, path: node.path.concat(ai), sc, key: Math.round(pl.x / 6) + ',' + Math.round(pl.y / 6) + ',' + (pl.grounded ? 1 : 0) + ',' + Math.sign(Math.round(pl.vx / 30)) + ',' + Math.round(L.clock * 2) % 64 + ',' + (L.tog || '') });
          }
        }
        if (!next.length) { load(beam[0].s); return { cleared: false, reason: 'all dead', step, x: (G.player.x / 12).toFixed(1), y: (G.player.y / 12).toFixed(1), tog: L.tog }; }
        next.sort((x, y) => x.sc - y.sc);
        const seen = new Set(); beam = [];
        for (const n of next) { if (seen.has(n.key)) continue; seen.add(n.key); beam.push(n); if (beam.length >= BEAM) break; }
        best = Math.min(best, beam[0].sc);
        FX.clear();
      }
      load(beam[0].s);
      return { cleared: false, reason: 'timeout', bestH: best / 12, x: (G.player.x / 12).toFixed(1), y: (G.player.y / 12).toFixed(1) };
    }, [st, BEAM, MAXSTEP]);
    console.log(st, JSON.stringify(Object.assign({}, r, { path: r.path ? r.path.length + ' chunks' : undefined })), ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  await b.close();
})();
