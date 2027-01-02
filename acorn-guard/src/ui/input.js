const moveKeys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
const gameKeys = new Set(['KeyQ','KeyE','KeyT','KeyU','KeyX','KeyN','KeyF','KeyC','KeyV','KeyG','KeyH','Enter','Space','Tab','Escape','KeyP',
  'Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9']);
// 6.0.0 feel: how far a press on a new run's sheet moves before it is a step, not a tap.
const WALK_PX=10;
// sheet: { node, on() }: while on, a press on that node that moves walks from where it was pressed (docs/V6.md section 12); a card row keeps its own
// swipe (its touch-action in style.css says which way), and a press that stays put is the tap it was.
export function makeInput(joy, blocked, action, modalKey, cancelSell, sheet=null) {
  const move = {x:0,z:0};
  const held = new Set();
  const side = window.matchMedia?.('(max-height:500px) and (orientation:landscape)') ?? {matches:false};
  const knob = joy.firstElementChild;
  let pending = null, swallow = false, pointer = null, originX=0, originY=0, stickX=0, stickZ=0, surface=null;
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
    pending = null;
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
  function start(id, x, y, target) {
    pointer = id;
    originX = x;
    originY = y;
    surface = target;
    try { surface.setPointerCapture(pointer); } catch {}
    joy.style.transform = `translate3d(${originX}px,${originY}px,0)`;
    knob.style.transform = 'translate3d(0,0,0)';
    joy.hidden = false;
  }
  window.addEventListener('pointerdown',e=>{
    swallow = false;
    if (e.button === 0 && pointer == null && !blocked() && sheet?.on() && sheet.node.contains(e.target)) {
      // The side panel of a short landscape screen is a column that scrolls down when it is longer than the screen; a bottom sheet never is.
      const row = e.target.closest('.ag-build-list'), column = sheet.node.querySelector('.ag-tray-body');
      const swipe = row && row.scrollWidth-row.clientWidth>1 ? 'x' : side.matches && column && column.scrollHeight>column.clientHeight+1 ? 'y' : '';
      pending = {id:e.pointerId, x:e.clientX, y:e.clientY, swipe};
      return;
    }
    if (e.button !== 0 || pointer != null || blocked() || e.target.closest?.('button,input,select,textarea,a,[data-widget],[role="dialog"]')) return;
    e.preventDefault();
    start(e.pointerId, e.clientX, e.clientY, e.target);
  });
  window.addEventListener('pointermove',e=>{
    if (pending?.id === e.pointerId) {
      if (pointer != null) { pending = null; return; }   // (another finger walks: this one only rests on the sheet)
      const dx=Math.abs(e.clientX-pending.x), dy=Math.abs(e.clientY-pending.y);
      if (Math.hypot(dx,dy) <= WALK_PX) return;
      const {x,y,swipe} = pending;
      pending = null;
      if (blocked() || !sheet.on() || (swipe === 'x' && dx > dy) || (swipe === 'y' && dy > dx)) return;
      swallow = true;          // the click this press would still make (the same button under the thumb) is not a tap any more
      cancelSell();
      start(e.pointerId, x, y, sheet.node);
    }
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
  window.addEventListener('click',e=>{ if (swallow && e.detail > 0) { e.preventDefault(); e.stopPropagation(); } swallow = false; },true);
  const end = e => { if (pending?.id === e.pointerId) pending = null; if (e.pointerId === pointer) release(); };
  window.addEventListener('pointercancel',end);
  window.addEventListener('pointerup',end);
  // (A touch held by a button of the sheet passes to the sheet as the walk starts: the button's own loss is not the walk's end.)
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
  return {move, clear};
}
