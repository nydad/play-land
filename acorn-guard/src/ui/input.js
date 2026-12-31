const moveKeys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
const gameKeys = new Set(['KeyQ','KeyE','KeyT','KeyU','KeyX','KeyN','KeyF','KeyC','KeyV','KeyG','KeyH','Enter','Space','Tab','Escape','KeyP',
  'Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9']);
export function makeInput(joy, blocked, action, modalKey, cancelSell) {
  const move = {x:0,z:0};
  const held = new Set();
  const knob = joy.firstElementChild;
  let pointer = null, originX=0, originY=0, stickX=0, stickZ=0, surface=null;
  function combine() {
    let x = stickX, z = stickZ;
    if (held.has('KeyA') || held.has('ArrowLeft')) x--;
    if (held.has('KeyD') || held.has('ArrowRight')) x++;
    if (held.has('KeyW') || held.has('ArrowUp')) z--;
    if (held.has('KeyS') || held.has('ArrowDown')) z++;
    const length = Math.max(1, Math.hypot(x,z));
    move.x = x/length;
    move.z = z/length;
  }
  function release() {
    const id = pointer;
    pointer = null;
    if (id != null && surface?.hasPointerCapture(id)) surface.releasePointerCapture(id);
    surface = null;
    joy.hidden = true;
    stickX = stickZ = 0;
    combine();
  }
  function clear() {
    held.clear();
    release();
    cancelSell();
  }
  window.addEventListener('pointerdown',e=>{
    if (e.button !== 0 || pointer != null || blocked() || e.target.closest?.('button,input,select,textarea,a,[data-widget],[role="dialog"]')) return;
    e.preventDefault();
    grab(e, e.clientX, e.clientY, e.target);
  });
  function grab(e, x, y, on) {
    pointer = e.pointerId;
    originX = x;
    originY = y;
    surface = on;
    try { surface.setPointerCapture(pointer); } catch {}
    joy.style.transform = `translate3d(${originX}px,${originY}px,0)`;
    knob.style.transform = 'translate3d(0,0,0)';
    joy.hidden = false;
  }
  window.addEventListener('pointermove',e=>{
    if (e.pointerId !== pointer) return;
    const dx=e.clientX-originX, dz=e.clientY-originY, d=Math.hypot(dx,dz);
    const radius=56, dead=7, strength=Math.max(0,Math.min(1,(d-dead)/(radius-dead)));
    const k=Math.min(1,radius/(d || 1));
    if(d>radius) {
      originX=e.clientX-dx*k;
      originY=e.clientY-dz*k;
      joy.style.transform=`translate3d(${Math.round(originX)}px,${Math.round(originY)}px,0)`;
    }
    knob.style.transform = `translate3d(${Math.round(dx*k)}px,${Math.round(dz*k)}px,0)`;
    stickX = dx/(d || 1)*strength;
    stickZ = dz/(d || 1)*strength;
    combine();
  });
  const end = e => { if (e.pointerId === pointer) release(); };
  window.addEventListener('pointercancel',end);
  window.addEventListener('pointerup',end);
  // A finger handed over from a sheet (grab) leaves the sheet's capture first: only the stick's own surface losing it ends the drag.
  window.addEventListener('lostpointercapture',e=>{ if (e.target === surface) end(e); });
  window.addEventListener('keydown',e=>{
    if (e.metaKey || e.altKey || e.ctrlKey || e.isComposing) return;
    if (blocked()) { modalKey(e); return; }
    if (e.target.matches?.('input,textarea,select')) return;
    // Let focused HUD/tray buttons keep native keyboard behaviour (Tab moves focus, Enter/Space presses).
    const focusedControl = e.target.closest?.('button,a[href],[role="button"],[tabindex]:not([tabindex="-1"])');
    if (focusedControl && ['Tab', 'Enter', 'NumpadEnter', 'Space'].includes(e.code)) return;
    if (!moveKeys.has(e.code) && !gameKeys.has(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (moveKeys.has(e.code)) { held.add(e.code); combine(); }
    else action(e.code);
  });
  window.addEventListener('keyup',e=>{
    if (e.code === 'KeyX') cancelSell('keyboard');
    if (e.key === 'Meta') clear();
    else if (held.delete(e.code)) combine();
  });
  // A mouse/touch click must not leave focus on the button, or Space/Enter would keep re-pressing it.
  // Keyboard activation (detail 0) keeps focus for keyboard users.
  window.addEventListener('click',e=>{ if (e.detail > 0) e.target.closest?.('button')?.blur(); });
  window.addEventListener('blur',clear);
  window.addEventListener('orientationchange',clear);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) clear(); });
  document.addEventListener('contextmenu',e=>{ if (!e.target.matches?.('input,textarea')) e.preventDefault(); });
  document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
  window.addEventListener('wheel',e=>{ if(e.ctrlKey) e.preventDefault(); },{passive:false});
  return {move, clear, grab};
}
