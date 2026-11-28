// ---------- input ----------
const KEYMAP = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  jump: ['Space', 'KeyZ', 'KeyK', 'ArrowUp', 'KeyW'],
  confirm: ['Enter', 'Space', 'KeyZ'],
  back: ['Escape', 'Backspace'],
  restart: ['KeyR'],
  pause: ['Escape', 'KeyP'],
  mute: ['KeyM'],
  full: ['KeyF'],
};
const Input = {
  keys: {}, queue: [], down: {}, pressed: {}, pad: {}, padPrev: {},
  mouse: { x: 0, y: 0, clicked: false, moved: false },
  anyPressed: false,
  init(canvas) {
    window.addEventListener('keydown', e => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.queue.push(e.code);
      this.keys[e.code] = true;
      Sfx.init();
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => { this.keys = {}; });
    const pos = e => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * VW;
      this.mouse.y = ((e.clientY - r.top) / r.height) * VH;
    };
    canvas.addEventListener('mousemove', e => { pos(e); this.mouse.moved = true; });
    canvas.addEventListener('mousedown', e => { pos(e); this.mouse.clicked = true; Sfx.init(); });
    canvas.addEventListener('touchstart', e => { const t = e.changedTouches[0]; pos(t); this.mouse.clicked = true; Sfx.init(); e.preventDefault(); }, { passive: false });
  },
  poll() {
    // gamepad
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = {};
    for (const g of pads) {
      if (!g) continue;
      const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      const b = i => g.buttons[i] && g.buttons[i].pressed;
      p.left = p.left || ax < -0.4 || b(14);
      p.right = p.right || ax > 0.4 || b(15);
      p.up = p.up || ay < -0.5 || b(12);
      p.down = p.down || ay > 0.5 || b(13);
      p.jump = p.jump || b(0);
      p.confirm = p.confirm || b(0);
      p.back = p.back || b(1);
      p.restart = p.restart || b(3);
      p.pause = p.pause || b(9);
    }
    const q = this.queue; this.queue = [];
    this.anyPressed = q.length > 0;
    for (const a in KEYMAP) {
      const d = KEYMAP[a].some(k => this.keys[k]) || !!p[a];
      const pr = KEYMAP[a].some(k => q.includes(k)) || (!!p[a] && !this.padPrev[a]);
      if (p[a] && !this.padPrev[a]) this.anyPressed = true;
      this.down[a] = d;
      this.pressed[a] = pr;
    }
    this.padPrev = p;
  },
  endFrame() { this.mouse.clicked = false; this.mouse.moved = false; for (const a in this.pressed) this.pressed[a] = false; },
};
