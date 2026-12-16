// 손가락·마우스로 좌우로 밀기(상대 조종), 톡 누르기(공중제비), 키보드(←→ / A D, 스페이스, Esc).
export class Input {
  constructor(el, { onPress, onPause } = {}) {
    this.el = el;
    this.du = 0;
    this.axisL = false;
    this.axisR = false;
    this.flip = false;
    this.dragging = null;
    this.onPress = onPress;
    this.onPause = onPause;
    this.enabled = false;
    el.addEventListener('pointerdown', (e) => this.down(e));
    window.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('pointercancel', (e) => this.up(e));
    window.addEventListener('keydown', (e) => this.key(e, true));
    window.addEventListener('keyup', (e) => this.key(e, false));
    window.addEventListener('blur', () => { this.axisL = this.axisR = false; this.dragging = null; });
  }

  // 화면 너비 기준으로 미터: 폰 세로 화면을 한 번 가로지르면 길 폭보다 조금 더
  get scale() { return 13 / Math.max(320, Math.min(window.innerWidth, 680)); }

  down(e) {
    if (!this.enabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.dragging = { id: e.pointerId, x: e.clientX };
    this.el.setPointerCapture?.(e.pointerId);
    this.flip = true; // 공중에서 누르면 공중제비(땅에서는 무시)
    this.onPress?.();
    e.preventDefault();
  }
  move(e) {
    if (!this.dragging || e.pointerId !== this.dragging.id) return;
    const dx = e.clientX - this.dragging.x;
    this.dragging.x = e.clientX;
    this.du += dx * this.scale;
  }
  up(e) {
    if (this.dragging && e.pointerId === this.dragging.id) this.dragging = null;
  }
  key(e, on) {
    const k = e.key;
    if (k === 'Escape' || k === 'p' || k === 'P') {
      if (on && !e.repeat) this.onPause?.();
      return;
    }
    if (!this.enabled) return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { this.axisL = on; e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { this.axisR = on; e.preventDefault(); }
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
      if (on && !e.repeat) { this.flip = true; this.onPress?.(); }
      e.preventDefault();
    }
  }

  // 한 틱에 쓸 입력을 꺼낸다(밀어 둔 거리와 톡은 한 번만 쓴다)
  take() {
    const out = { du: this.du, axis: (this.axisR ? 1 : 0) - (this.axisL ? 1 : 0), flip: this.flip };
    this.du = 0;
    this.flip = false;
    return out;
  }
  clear() { this.du = 0; this.flip = false; this.dragging = null; this.axisL = this.axisR = false; }
}
