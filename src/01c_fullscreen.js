// ---------- fullscreen ----------
// Browsers only allow fullscreen from a user gesture, so we enter it on the first key/tap
// and keep out of the way if the player leaves it on purpose.
const Full = {
  wanted: true, was: false,
  active() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  supported() { const e = document.documentElement; return !!(e.requestFullscreen || e.webkitRequestFullscreen); },
  enter() {
    if (this.active() || !this.supported()) return;
    const e = document.documentElement;
    try {
      const p = e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : e.webkitRequestFullscreen();
      if (p && p.then) p.then(() => this.lockLandscape()).catch(() => {}); else this.lockLandscape();
    } catch (err) {}
  },
  exit() {
    try { const p = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen && document.webkitExitFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (err) {}
  },
  toggle() { if (this.active()) { this.wanted = false; this.exit(); } else { this.wanted = true; this.enter(); } },
  lockLandscape() {
    try { if (Touch.on && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (err) {}
  },
  gesture() { if (this.wanted) this.enter(); },
  init() {
    const onChange = () => {
      const a = this.active();
      if (this.was && !a) this.wanted = false; // the player left fullscreen: respect that
      this.was = a;
      window.dispatchEvent(new Event('resize'));
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    const g = () => this.gesture();
    window.addEventListener('keydown', e => { if (e.code !== 'Escape' && e.code !== 'KeyF') g(); }, true);
    window.addEventListener('pointerdown', g, true);
    window.addEventListener('touchend', g, true);
  },
};
