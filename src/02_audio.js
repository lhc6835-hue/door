// ---------- sound: CC0 samples (see CREDITS) + music ----------
// AUDIO_DATA (name -> base64 mp3) is injected by the build.
const SFX_CFG = {
  jump: { v: 0.42 }, air: { v: 0.5 }, land: { v: 0.4 }, step: { v: 0.14, r: [0.9, 1.15] },
  deny: { v: 0.35 }, die: { v: 0.7 }, spawn: { v: 0.3 }, check: { v: 0.45 }, pick: { v: 0.45 },
  door: { v: 0.5 }, dooropen: { v: 0.45 }, crack: { v: 0.12, gap: 0.12 }, crumble: { v: 0.16, r: [0.75, 0.8], gap: 0.2 },
  flip: { v: 0.4 }, gust: { v: 0.55 }, syll: { v: 0.32 }, caught: { v: 0.55 },
  select: { v: 0.35 }, ok: { v: 0.4 },
  ding: { v: 0.4 }, tick: { v: 0.35 }, toggle: { v: 0.4 }, dark: { v: 0.35 }, copy: { v: 0.35 }, walljump: { v: 0.45 },
  tock: { v: 0.25 }, grab: { v: 0.35 }, windup: { v: 0.4 },
  icicle: { v: 0.4 }, boing: { v: 0.35, r: [0.95, 1.1] }, thud: { v: 0.2, gap: 0.15 }, freeze: { v: 0.45 },
  // air-conditioner vents reuse the gust/power-down samples, much quieter and never stacked
  venton: { v: 0.1, src: 'gust', gap: 0.5 }, ventoff: { v: 0.08, src: 'dark', gap: 0.5 },
};
const Sfx = {
  ctx: null, out: null, sfxBus: null, musicBus: null, muted: false, buf: {}, loops: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      this.ctx = new C();
      this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : 1; this.out.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(this.out);
      this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = 0.38; this.musicBus.connect(this.out);
      // iOS needs a sound started inside the gesture to unlock
      const s = this.ctx.createBufferSource(); s.buffer = this.ctx.createBuffer(1, 1, 22050); s.connect(this.out); s.start(0);
      this.decodeAll();
    } catch (e) { this.ctx = null; }
  },
  decodeAll() {
    if (typeof AUDIO_DATA === 'undefined') return;
    // decode one clip at a time, asynchronously, sound effects before music,
    // so the first tap never blocks the page while megabytes of audio are unpacked
    const names = Object.keys(AUDIO_DATA).sort((a, b) => (a.startsWith('bgm_') ? 1 : 0) - (b.startsWith('bgm_') ? 1 : 0));
    const next = () => {
      const k = names.shift();
      if (!k) return;
      const done = b => { this.buf[k] = b; if (k.startsWith('bgm_')) Music.ready(k); setTimeout(next, 0); };
      const fail = () => setTimeout(next, 0);
      fetch('data:audio/mpeg;base64,' + AUDIO_DATA[k]).then(r => r.arrayBuffer()).then(ab => {
        const pr = this.ctx.decodeAudioData(ab, done, fail);
        if (pr && pr.catch) pr.catch(() => {});
      }).catch(fail);
    };
    next();
  },
  setMuted(m) { this.muted = m; if (this.out) this.out.gain.value = m ? 0 : 1; },
  last: {},
  play(n, arg, vol = 1) {
    if (!this.ctx || this.muted) return;
    if (n === 'door') { this.play('dooropen'); }
    const cfg = SFX_CFG[n], b = cfg && this.buf[cfg.src || n];
    if (!b || !cfg) return;
    // the same sound never stacks on itself within a short gap (many tiles can fire in one frame)
    const now = this.ctx.currentTime, gap = cfg.gap ?? 0.03;
    if (this.last[n] !== undefined && now - this.last[n] < gap) return;
    this.last[n] = now;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b;
    let rate = 1;
    if (cfg.r) rate = cfg.r[0] + Math.random() * (cfg.r[1] - cfg.r[0]);
    if (n === 'syll' && arg) rate = arg / 440;
    s.playbackRate.value = rate;
    g.gain.value = cfg.v * vol;
    s.connect(g); g.connect(this.sfxBus);
    s.start();
  },
  // looping sounds: jetpack thrust, bee swarm
  loop(n, on, vol = 1, rate = 1) {
    if (!this.ctx) return;
    let L = this.loops[n];
    if (on && !L && this.buf[n]) {
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
      s.buffer = this.buf[n]; s.loop = true; s.loopStart = 0.04; s.loopEnd = this.buf[n].duration - 0.04;
      g.gain.value = 0; s.connect(g); g.connect(this.sfxBus); s.start();
      L = this.loops[n] = { s, g };
    }
    if (!L) return;
    const t = this.ctx.currentTime;
    L.g.gain.setTargetAtTime(on ? vol : 0, t, on ? 0.03 : 0.08);
    L.s.playbackRate.setTargetAtTime(rate, t, 0.05);
  },
};

const Music = {
  cur: null, want: null, node: null, gain: null,
  ready(k) { if (this.want === k && this.cur !== k) this.start(k); },
  set(k) {
    if (this.want === k) return;
    this.want = k;
    if (Sfx.ctx && Sfx.buf[k]) this.start(k);
  },
  start(k) {
    const ctx = Sfx.ctx, t = ctx.currentTime;
    if (this.node) {
      const old = this.node, og = this.gain;
      og.gain.setTargetAtTime(0, t, 0.25);
      setTimeout(() => { try { old.stop(); } catch (e) {} }, 1500);
    }
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = Sfx.buf[k]; s.loop = true;
    // mp3 frames add a little padding at both ends; trim it so the loop is seamless
    s.loopStart = 0.05; s.loopEnd = s.buffer.duration - 0.05;
    g.gain.value = 0; g.gain.setTargetAtTime(1, t, 0.4);
    s.connect(g); g.connect(Sfx.musicBus);
    s.start(t, 0.05);
    this.node = s; this.gain = g; this.cur = k;
  },
};
