// ---------- touch controls (phones / tablets) ----------
const Touch = {
  on: false, el: null, pad: null, jump: null, padIds: new Map(), jumpIds: new Set(),
  detect() {
    try { return (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window || navigator.maxTouchPoints > 0; } catch (e) { return false; }
  },
  init() {
    this.on = this.detect();
    if (!this.on) return;
    document.body.classList.add('touch');
    const root = document.createElement('div');
    root.id = 'touch';
    root.innerHTML = `
      <div id="tpad" aria-label="이동">
        <span class="half l"><svg viewBox="0 0 10 10"><path d="M7 1 L2 5 L7 9 Z"/></svg></span>
        <span class="half r"><svg viewBox="0 0 10 10"><path d="M3 1 L8 5 L3 9 Z"/></svg></span>
      </div>
      <div id="tjump" aria-label="점프"><svg viewBox="0 0 10 10"><path d="M1 7 L5 2 L9 7 Z"/></svg></div>`;
    document.body.appendChild(root);
    this.el = root; this.pad = root.querySelector('#tpad'); this.jump = root.querySelector('#tjump');
    const K = Input.keys;
    const padUpdate = () => {
      let l = false, r = false;
      const rect = this.pad.getBoundingClientRect();
      for (const x of this.padIds.values()) { if (x < rect.left + rect.width / 2) l = true; else r = true; }
      K.TouchLeft = l; K.TouchRight = r;
      this.pad.classList.toggle('l-on', l); this.pad.classList.toggle('r-on', r);
    };
    this.pad.addEventListener('pointerdown', e => {
      e.preventDefault(); Sfx.init();
      this.pad.setPointerCapture(e.pointerId);
      const wasL = K.TouchLeft, wasR = K.TouchRight;
      this.padIds.set(e.pointerId, e.clientX); padUpdate();
      if (K.TouchLeft && !wasL) Input.queue.push('TouchLeft');
      if (K.TouchRight && !wasR) Input.queue.push('TouchRight');
    });
    this.pad.addEventListener('pointermove', e => { if (this.padIds.has(e.pointerId)) { this.padIds.set(e.pointerId, e.clientX); padUpdate(); } });
    const padEnd = e => { this.padIds.delete(e.pointerId); padUpdate(); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => this.pad.addEventListener(t, padEnd));
    this.jump.addEventListener('pointerdown', e => {
      e.preventDefault(); Sfx.init();
      this.jump.setPointerCapture(e.pointerId);
      if (!this.jumpIds.size) Input.queue.push('TouchJump');
      this.jumpIds.add(e.pointerId); K.TouchJump = true; this.jump.classList.add('on');
    });
    const jEnd = e => { this.jumpIds.delete(e.pointerId); if (!this.jumpIds.size) { K.TouchJump = false; this.jump.classList.remove('on'); } };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => this.jump.addEventListener(t, jEnd));
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('gesturestart', e => e.preventDefault());
  },
  show(v) {
    if (!this.el) return;
    if (this.el.hidden === !v) return;
    this.el.hidden = !v;
    if (!v) { this.padIds.clear(); this.jumpIds.clear(); Input.keys.TouchLeft = Input.keys.TouchRight = Input.keys.TouchJump = false; this.pad.classList.remove('l-on', 'r-on'); this.jump.classList.remove('on'); }
  },
};
KEYMAP.left.push('TouchLeft');
KEYMAP.right.push('TouchRight');
KEYMAP.jump.push('TouchJump');
