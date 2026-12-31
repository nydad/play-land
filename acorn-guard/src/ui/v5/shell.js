// 5.0.0 one front for the two HUDs. main.js keeps talking to one `ui`; this hands each call to the v5 screens while they are up and to the old campaigns'
// HUD (ui/index.js) otherwise. The v5 title is the game's front door: the old title is a page behind '지난 이야기' (#ui.v5-past), its saves untouched.
import { createV5 } from './index.js';

export function createShell(old, root, hooks) {
  const v5 = createV5(root, hooks), lean = on => root.classList.toggle('v5-past', on);
  let pastShown = false;
  return {
    get active() { return v5.active; }, get screen() { return v5.screen; }, get stage() { return v5.stage; }, v5,
    get move() { return v5.active ? v5.move : old.move; },
    timeScale: dt => v5.active ? v5.timeScale(dt) : 1,
    // The view's director speaks through here; null (its silence) leaves the text to run out.
    v5Banner: entry => !!entry && v5.v5Banner({ ...entry, from: 'view', tone: { boss: 'bad', loss: 'bad', win: 'good' }[entry.tone] ?? entry.tone }),
    // A screen that waits for an answer keeps the run as it is: losing the window's focus does not lay the pause card over it.
    get waiting() { return v5.active && v5.waiting; },
    measure() { v5.active ? v5.measure() : old.measure?.(); },
    update(s, dt, drawn) { v5.active ? v5.update(s, dt) : old.update(s, dt, drawn); },
    handle(events) { v5.active ? v5.handle(events) : old.handle(events); },
    land(events) { v5.active ? v5.handle(events) : old.land(events); },
    setPaused(on) { v5.active ? v5.setPaused(on) : old.setPaused(on); },
    // The old HUD goes back to its title as well, so nothing of an old run is left behind the new one.
    showTitle(data, to) { old.showTitle(data); pastShown = false; lean(false); v5.showTitle(to); },
    showPast(data) { v5.leave(); pastShown = true; lean(true); old.showTitle(data); },
    updateTitle(data) { if (pastShown) old.updateTitle(data); },
    hideTitle(run) { pastShown = false; lean(false); if (run?.v5) v5.start(); else { if (v5.active) v5.leave(); old.hideTitle(run); } },
    presentTitleNotice: message => pastShown && old.presentTitleNotice(message),
    toast(message) { v5.active ? v5.say(message) : old.toast(message); },
    storageFailed() { v5.active ? v5.say('이 기기에 저장이 안 된다', '', 'bad') : old.storageFailed(); },
    setLogo: url => old.setLogo(url),
  };
}
