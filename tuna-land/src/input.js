// 화면 아무 데나 누르고 끌면 그 자리에 조이스틱이 온다. PC는 WASD/방향키.
// 터치 화면에는 쉬고 있는 조이스틱이 늘 흐리게 떠 있다(세로는 아래 가운데, 가로는 왼쪽 아래. 자리는 style.css의 .joy-home).
// 손가락을 떼면 손잡이가 튕겨 돌아가고 조이스틱은 제자리로 미끄러진다. 마우스만 쓰는 기기에서는 누를 때만 조이스틱이 뜬다.

// 반지름: 화면 짧은 변의 15%를 52~76px로 묶는다. 손잡이는 고리 안에만 있고, 손가락이 더 가면 고리가 따라온다
const R_SHARE = 0.15;
const R_MIN = 52;
const R_MAX = 76;
// 반응: 반지름의 10%(손끝 떨림 때문에 10px 아래로는 줄이지 않는다)까지는 서 있고 60%부터 최고 속도, 그 사이는 곧게 오른다(방향은 아날로그)
const DEAD = 0.1;
const DEAD_PX = 10;
const FULL = 0.6;

const media = (q) => {
  try {
    return !!(window.matchMedia && window.matchMedia(q).matches);
  } catch {
    return false;
  }
};

export class Input {
  constructor(el, ui) {
    this.ui = ui;
    this.keys = new Set();
    this.touch = null;
    this.override = null; // 자동 플레이/테스트용
    this.onFirst = null;
    // 짧게 톡 누른 것(끌지 않고 0.22초 안에 뗀 손가락, 스페이스). 게임이 프레임마다 한 번 걷어 간다(takeTap)
    this.tapped = false;
    this.radius = R_MIN;
    // 터치 화면이면 쉬는 조이스틱을 띄운다. 처음에는 기기 정보로 짐작하고, 손가락이 한 번이라도 닿으면 그때부터 켠다
    this.touchUI = media('(pointer: coarse)') || media('(any-pointer: coarse)');
    // 이번 접속에서 조이스틱으로 한 번이라도 움직였나('끌어서 이동' 안내는 그때 지운다)
    this.moved = false;
    this.wide = window.innerWidth > window.innerHeight;
    this.layout();

    el.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      // 두 번째 손가락이 조이스틱을 빼앗지 않게. 새 주 포인터면 이전 터치가 끝난 것을 놓친 것이니 받는다
      if (this.touch && this.touch.id !== e.pointerId && !e.isPrimary) {
        this.tapped = true;
        return;
      }
      if (e.pointerType === 'touch' && !this.touchUI) {
        this.touchUI = true;
        this.layout();
      }
      if (this.onFirst) this.onFirst();
      this.touch = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: e.timeStamp };
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* 일부 브라우저는 캡처를 거부한다 */
      }
      ui.showJoystick(e.clientX, e.clientY);
    });
    el.addEventListener('pointermove', (e) => {
      const t = this.touch;
      if (!t || t.id !== e.pointerId) return;
      t.x = e.clientX;
      t.y = e.clientY;
      let dx = t.x - t.ox;
      let dy = t.y - t.oy;
      const d = Math.hypot(dx, dy);
      const R = this.radius;
      if (d > R) {
        // 손가락이 멀리 가면 조이스틱 중심도 따라간다
        t.ox += (dx / d) * (d - R);
        t.oy += (dy / d) * (d - R);
        dx = t.x - t.ox;
        dy = t.y - t.oy;
      }
      ui.moveJoystick(t.ox, t.oy, dx, dy, this.strength(Math.min(d, R)));
      if (!this.moved && d > this.dead()) {
        this.moved = true;
        ui.joyTip(false);
      }
    });
    const end = (e) => {
      if (this.touch && this.touch.id === e.pointerId) {
        this.touch = null;
        ui.hideJoystick();
      }
    };
    el.addEventListener('pointerup', (e) => {
      // iOS는 touchend/click에서만 오디오를 다시 깨울 수 있다
      if (this.onFirst) this.onFirst();
      const t = this.touch;
      if (t && t.id === e.pointerId && e.timeStamp - t.at < 220 && Math.hypot(e.clientX - t.x0, e.clientY - t.y0) < this.dead()) this.tapped = true;
      end(e);
    });
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);

    window.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName;
      if (tag && /^(input|textarea)$/i.test(tag)) return;
      // 대화 상자에서는 이동 키를 가로채지 않는다. 메뉴·완성 카드·캠프 계획이 각자 키를 쓰고 게임은 멈춰 있다.
      if (e.target && e.target.closest && e.target.closest('[role="dialog"]')) return;
      // 마우스로 누른 버튼에 포커스가 남아도 이동 키는 받는다. 스페이스/엔터만 버튼 몫
      if (tag && /^button$/i.test(tag) && (e.code === 'Space' || e.code === 'Enter')) return;
      // 맥은 Cmd를 누른 채 뗀 키의 keyup을 보내지 않는다. 화면을 찍는 동안 이동 키를 놓아도 키가 눌린 채 남을 수 있다.
      // Cmd와 함께 누른 키는 받지 않고, Cmd를 떼면 눌린 키를 다 놓은 것으로 친다(아래 keyup)
      if (e.metaKey) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (this.onFirst) this.onFirst();
      if (e.code === 'Space' && !e.repeat) this.tapped = true;
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'Meta') this.keys.clear();
      else this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.reset();
    });
    // 화면을 돌리면 손가락 자리가 뜻을 잃는다: 놓은 것으로 치고 쉬는 자리를 새로 잡는다. 크기만 바뀌면 자리만 다시 잡는다
    window.addEventListener('resize', () => {
      const wide = window.innerWidth > window.innerHeight;
      if (wide !== this.wide) this.reset();
      this.wide = wide;
      this.layout();
    });
    window.addEventListener('orientationchange', () => {
      this.reset();
      // iOS는 회전 직후 resize에서 예전 크기를 알려 준다
      setTimeout(() => this.layout(), 250);
    });
  }

  // 반지름과 쉬는 자리를 화면 크기에 맞춘다
  layout() {
    const s = Math.min(window.innerWidth, window.innerHeight);
    this.radius = Math.round(Math.max(R_MIN, Math.min(R_MAX, s * R_SHARE)));
    this.ui.layoutJoystick(this.radius, this.touchUI, !this.moved);
  }

  dead() {
    return Math.max(DEAD * this.radius, DEAD_PX);
  }

  // 손잡이가 중심에서 d(px)만큼 갔을 때의 세기 0..1
  strength(d) {
    const dead = this.dead();
    if (d <= dead) return 0;
    return Math.min(1, (d - dead) / (FULL * this.radius - dead));
  }

  // 탭을 떠나거나 창이 포커스를 잃으면 누르고 있던 키·손가락을 놓은 것으로 친다
  reset() {
    this.tapped = false;
    this.keys.clear();
    this.touch = null;
    this.ui.hideJoystick();
  }

  takeTap() {
    const t = this.tapped;
    this.tapped = false;
    return t;
  }

  get() {
    if (this.override) return this.override;
    let x = 0;
    let y = 0;
    const k = this.keys;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
    const t = this.touch;
    if (t) {
      const dx = t.x - t.ox;
      const dy = t.y - t.oy;
      const d = Math.hypot(dx, dy);
      const m = this.strength(d);
      if (m > 0) {
        x += (dx / d) * m;
        y -= (dy / d) * m;
      }
    }
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    return { x, y };
  }
}
