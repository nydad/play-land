// 6.0.0 흉내쟁이 여우, heard (ANIMALS.md section 4, 소리): 뿅 at the change; its shots are the copied tower's own thump a third too high, with a breath of fur in it; a tower sneezes; a yelp at the pop.
const KICK = { cannon: 130, sling: 420, trap: 300, shroom: 210, hive: 520, dandelion: 480, mirror: 620, fountain: 340 };
export const FOX_SOUND = {
  limits: { foxFake: [1, 0.4], foxShot: [1, 0.2], foxSneeze: [1, 0.3], foxPop: [1, 0.4], foxBored: [1, 0.5], foxHop: [1, 0.4] },
  effects: {
    foxFake(s) { s.tone(380, 0.1, 0.09, { to: 1400, wave: 'triangle' }); s.tone(1400, 0.16, 0.06, { at: 0.09, to: 760, wave: 'triangle' }); s.noise(1600, 0.24, 0.1, { at: 0.02, to: 500 }); },
    foxShot(s, type) { const f = 1.26 * (KICK[type] ?? 300); s.tone(f, 0.13, 0.13, { to: f * 0.5, wave: 'triangle' }); s.noise(700, 0.09, 0.08, { to: 1800, attack: 0.03 }); },
    foxSneeze(s) { s.noise(1500, 0.1, 0.05, { to: 2600, attack: 0.07 }); s.noise(2600, 0.14, 0.13, { at: 0.16, to: 700, q: 0.9 }); s.tone(700, 0.12, 0.05, { at: 0.16, to: 360, wave: 'triangle' }); },
    foxPop(s) { s.noise(1700, 0.16, 0.18, { to: 400 }); s.tone(620, 0.12, 0.11, { to: 1250, wave: 'triangle', at: 0.04 }); s.tone(1250, 0.26, 0.1, { to: 420, wave: 'triangle', at: 0.15, wobble: [14, 60] }); },
    foxBored(s) { s.tone(520, 0.3, 0.06, { to: 300, wave: 'triangle', wobble: [6, 50] }); },
  },
  cues: {
    foxFake: (play, e) => play('foxFake', e, 5), foxShot: (play, e) => { play('foxShot', { x: e.fx, z: e.fz }, 4, e.copy); if (e.tower) play('foxSneeze', e, 4); },
    foxOut: (play, e) => play(e.why === 'bored' ? 'foxBored' : 'foxPop', e, 6),
  },
};
