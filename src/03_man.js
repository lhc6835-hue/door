// ---------- the man: a 1:1 copy of the reference grid (9 x 22), flat colours, no outline ----------
const MAN_PAL = {
  G: '#757a7e', // hair + sweater
  D: '#575f61', // dark hair band, arms
  S: '#f0d6bd', // skin
  s: '#eac8af', // nose / mouth
  E: '#193540', // eyes
  J: '#114f76', // jeans
  F: '#1b1d1a', // shoes
  d: '#41474a', // far arm (behind the body)
  k: '#d2b096', // far hand
};
// upper body exactly as the reference (rows 0..15)
const MAN_TOP = [
  'GGGGGD...',
  'GGGGGGD..',
  'SSSSSSGD.',
  'SSSSSSGD.',
  'SESESSGD.',
  'SSSSSSSss',
  'SSssSSSs.',
  '.SSSSSs..',
  '..GGGD...',
  'DGGGGGDD.',
  'DGGGGGDD.',
  'DGGGGGDD.',
  'DGGGGGDD.',
  'DGGGGGDD.',
  'DGGGGGDD.',
  'SGGGGGSS.',
];
const MAN_TOP_BLINK = MAN_TOP.map((r, i) => (i === 4 ? r.replace(/E/g, 'S') : r));

// The reference faces LEFT: eyes on the left half, the bump on the right is the ear,
// the dark band is the back of the head and the toes point left. Frames are built facing left
// (forward = -x) and mirrored when he walks right.
//
// Rig: head + torso + hip row are one rigid block that moves up/down as a whole (by),
// so the waist never breaks. Legs hang from the hip row and stretch/squash to absorb the bob.
// Arms are 2px strips hung from the shoulders: the near arm in front of the body (D, light hand),
// the far arm behind it, one shade darker (d, darker hand), so you can tell them apart.
// frame canvas 13 x 26; body grid sits at (2, 3); feet bottom at y = 25
const MAN_OX = 2, MAN_OY = 3;
const MAN_NATIVE_FACE = -1;
const MAN_BODY = MAN_TOP.map((r, i) => (i >= 9 ? '.GGGGG...' : r));
const MAN_BODY_BLINK = MAN_BODY.map((r, i) => (i === 4 ? r.replace(/E/g, 'S') : r));
function buildManFrame(P) {
  const [c, x] = mk(13, 26);
  const sh = P.shift || 0; // whole figure moved back (+x), e.g. to leave room for hands on a wall
  const put = (X, Y, ch) => { x.fillStyle = MAN_PAL[ch]; x.fillRect(MAN_OX + X + sh, MAN_OY + Y, 1, 1); };
  const by = P.by || 0;
  const arms = P.arms || [0, 0]; // hand offsets in px; + = backward (right), - = forward (left)
  // arm: upper arm stays at the shoulder, forearm follows the swing (1px steps, never a gap)
  const arm = (x0, sw, col, hand, raise, reach) => {
    if (reach) {
      // bent arm pressing forward: upper arm down from the shoulder, forearm level, palm flat
      for (let r = 0; r < 3; r++) { put(x0, 9 + r + by, col); put(x0 + 1, 9 + r + by, col); }
      for (let i = 1; i < reach; i++) { put(x0 - i, 11 + by, col); put(x0 - i, 12 + by, col); }
      put(x0 - reach, 10 + by, hand); put(x0 - reach, 11 + by, hand); put(x0 - reach, 12 + by, hand);
      return;
    }
    const h = Math.round(sw / 2);
    const offs = [0, 0, h, h, sw, sw];
    for (let r = 0; r < 6; r++) { put(x0 + offs[r], 9 + r + by, col); put(x0 + offs[r] + 1, 9 + r + by, col); }
    const hy = 15 + by - (raise || 0);
    put(x0 + sw, hy, hand); put(x0 + sw + 1, hy, hand);
  };
  // leg: 2px wide, hip row down to the foot; knee pushes forward when the foot is lifted
  const leg = (hx, dx, lift) => {
    const top = 17 + by, foot = 21 - lift;
    const n = foot - top;
    let fx = hx;
    if (n > 0) {
      dx = clamp(dx, -n, n);
      const knee = lift >= 2 ? -1 : 0;
      for (let k = 0; k < n; k++) {
        const t = n > 1 ? k / (n - 1) : 1;
        fx = hx + Math.round(dx * t + knee * Math.sin(Math.PI * t));
        put(fx, top + k, 'J'); put(fx + 1, top + k, 'J');
      }
    }
    put(fx - 1, foot, 'F'); put(fx, foot, 'F'); put(fx + 1, foot, 'F');
  };
  const L = P.legs || [[0, 0], [0, 0]]; // [near leg, far leg] as [dx, lift]
  // depth follows the swing: an arm swinging back (+x) passes BEHIND the body and goes into
  // shadow; an arm swinging forward (-x) passes IN FRONT of the body in its normal colour.
  const A = [
    { x0: 0, sw: arms[0], raise: P.raise && P.raise[0], reach: P.reach && P.reach[0] },
    { x0: 6, sw: arms[1], raise: P.raise && P.raise[1], reach: P.reach && P.reach[1] },
  ];
  for (const a of A) a.back = a.sw > 0 || (P.reach && !a.reach && a.x0 > 0);
  for (const a of A) if (a.back) arm(a.x0, a.sw, 'd', 'k', a.raise, a.reach);
  leg(5, L[1][0], L[1][1]);                            // far leg
  const body = P.blink ? MAN_BODY_BLINK : MAN_BODY;
  for (let r = 0; r < body.length; r++)
    for (let i = 0; i < body[r].length; i++) if (body[r][i] !== '.') put(i, r + by, body[r][i]);
  for (let i = 1; i <= 6; i++) put(i, 16 + by, 'J');
  leg(1, L[0][0], L[0][1]);                            // near leg
  for (const a of A) if (!a.back) arm(a.x0, a.sw, 'D', 'S', a.raise, a.reach);
  return c;
}

// one run cycle from a single phase, so every frame moves things by at most a pixel
function runPose(i, N) {
  const th = (i / N) * TAU;
  // each leg stays in its own lane: near leg reaches forward, far leg reaches back
  const legAt = (ph, fwd, back) => {
    const k = -Math.cos(ph);                                      // -1 = forward, +1 = back
    const dx = Math.round(k < 0 ? fwd * k : back * k);
    const sl = Math.sin(ph - 0.45);                               // the trailing foot leaves early
    const lift = sl < 0 ? Math.round(-3.2 * sl) : 0;
    return [dx, lift];
  };
  const by = Math.round(0.9 * Math.sin(2 * th - 0.4));          // low just after each contact
  const c = Math.cos(th);
  // arms swing against the legs, far enough to cross the body so the depth change shows
  const near = Math.round(3.4 * c);   // + = back (behind the body), - = forward (in front)
  const far = -near;
  return { legs: [legAt(th, 2.6, 1.2), legAt(th + Math.PI, 1.2, 2.6)], by, arms: [near, far] };
}

const Man = { frames: {}, pixels: new Map(), RUN_N: 12 };
(function buildMan() {
  const F = Man.frames;
  F.idle = [{}, {}, { by: 1 }, { by: 1 }].map(buildManFrame);
  F.blink = [buildManFrame({ blink: 1 })];
  F.run = [];
  for (let i = 0; i < Man.RUN_N; i++) F.run.push(buildManFrame(runPose(i, Man.RUN_N)));
  F.rise = [buildManFrame({ legs: [[-2, 2], [1, 1]], by: -1, arms: [-2, 2], raise: [1, 0] })];
  F.apex = [buildManFrame({ legs: [[-1, 2], [1, 2]], by: -1, arms: [-2, 2], raise: [1, 1] })];
  F.fall = [buildManFrame({ legs: [[-1, 0], [2, 1]], arms: [-2, 2], raise: [1, 1] })];
  F.land = [buildManFrame({ legs: [[-1, 0], [1, 0]], by: 1, arms: [-1, 1] })];
  F.skid = [buildManFrame({ legs: [[-3, 0], [-1, 0]], arms: [2, 2] })];
  const pushLegs = [[[-1, 0], [2, 0]], [[-1, 0], [2, 1]], [[-1, 0], [1, 0]], [[-2, 1], [1, 0]]];
  F.push = pushLegs.map((l, i) => buildManFrame({ shift: 3, legs: l, by: 1, arms: [0, 0], reach: [3, 0], blink: i === 3 && false }));
  F.freeze = [buildManFrame({})];
  for (const k in F) F[k].forEach(cv => Man.pixels.set(cv, cv.getContext('2d').getImageData(0, 0, cv.width, cv.height)));
  // jetpack worn on the back (right side of the left-facing frame)
  Man.jetpack = spriteFromMap([
    '.gg.',
    'gGGg',
    'gRRg',
    'gRrg',
    'gRRg',
    'gGGg',
    '.kk.',
  ], { g: '#4a4f57', G: '#9aa3ad', R: '#d8553f', r: '#f4d06a', k: '#2e3036' });
})();
const MAN_AX = 6, MAN_AY = 25; // anchor in frame: feet centre
