import { createSim } from '../sim/index.js';

const KEY = 'acorn-guard-save-v1';

export function createSaveStore({ disabled, toast }) {
  let lastRaw, otherTab = false;
  const warned = new Set();
  function warn(message) {
    if (warned.has(message)) return;
    warned.add(message);
    toast(message);
  }
  function storageFailed() { warn('저장이 안 돼요'); }
  function stopWriting() {
    otherTab = true;
    warn('다른 탭에서 저장하고 있어요. 여기서는 저장을 쉬어요');
  }
  window.addEventListener('storage', event => {
    try {
      if (!disabled && (event.key === KEY || event.key === null) && event.storageArea === window.localStorage)
        stopWriting();
    } catch {
      storageFailed();
    }
  });

  function read() {
    if (disabled) return null;
    try {
      const storage = window.localStorage;
      lastRaw = storage.getItem(KEY);
      if (lastRaw === null) return null;
      try {
        const save = JSON.parse(lastRaw);
        if (!save) throw new Error('badSave');
        return createSim({ save });
      } catch (error) {
        if (!(error instanceof SyntaxError) && error.message !== 'badSave') throw error;
        if (!otherTab && storage.getItem(KEY) === lastRaw) {
          storage.setItem(KEY + '-bad', lastRaw);
          storage.removeItem(KEY);
          lastRaw = null;
        }
        warn('저장 기록을 읽을 수 없어서 새로 시작해요');
        return null;
      }
    } catch { storageFailed(); return null; }
  }

  function persist(sim, events) {
    if (disabled || otherTab || sim.state.run.practice) return;
    const victory = sim.state.mode === 'story' && events.some(e => e.type === 'victory');
    if (!victory && !events.some(e => e.type === 'checkpoint')) return;
    try {
      const storage = window.localStorage;
      const old = storage.getItem(KEY);
      if (lastRaw !== undefined && old !== lastRaw) { stopWriting(); return; }
      if (victory) {
        storage.removeItem(KEY);
        lastRaw = null;
      } else {
        const next = JSON.stringify(sim.save());
        if (old !== null && old !== next) storage.setItem(KEY + '-prev', old);
        storage.setItem(KEY, next);
        lastRaw = next;
      }
    } catch { storageFailed(); }
  }
  return { read, persist, get readOnly() { return otherTab; } };
}
