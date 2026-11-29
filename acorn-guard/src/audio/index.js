import { createBeam, createSynth } from './synth.js';
import { effects } from './effects.js';
import { createScore } from './music.js';
import { createSlotSfx, SLOT_SFX_NAMES } from './slot-sfx.js';
import { COMBAT } from '../content/combat.js';

const slot = new Set(SLOT_SFX_NAMES);
const weapon = { sling:['sling','sniper','rapid'], cannon:['cannon','mortar','spike'],
  fountain:[null,null,'jet'], hive:['bee','bee','hornet'], lantern:['lantern','lantern','owl'],
  tree:['falling','falling','falling'] };
const status = { frozen:'freeze', stun:'dizzy', wet:'drip', revealed:'lantern', rolling:'rustle',
  shellBroken:'shell', enraged:'roar' };
const melodic = new Set(['horn','waveClear','lost','victory','bossDefeat','ready',...slot]);
const uiSounds = new Set(['click','open','close','error','reelStart','reelStop','line','near','big','nudge']);

export function createAudio() {
  let synth, score, beam, mode = 'calm', act = 1, sound = true, music = true, active = false;
  const gates = new Map();
  const live = () => synth?.ctx.state === 'running' && !globalThis.document?.hidden;
  function sync() { score?.run(!!(music && active && live())); }
  function hush() {
    active = false;
    beam?.stop(true); synth?.clear('sfx'); gates.clear(); score?.run(false);
  }
  async function power() {
    if (!synth) return;
    const ctx = synth.ctx;
    if (document.hidden || (!sound && !music)) {
      beam.stop(true); synth.clear('sfx'); score.run(false);
      try { await ctx.suspend(); } catch {}
    } else {
      try { await ctx.resume(); } catch {}
      sync();
    }
  }
  function unlock() {
    if (!synth) {
      const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AC) return;
      let ctx;
      try { ctx = new AC(); } catch { return; }
      synth = createSynth(ctx); score = createScore(synth); beam = createBeam(synth);
      synth.sfx.gain.value = sound ? 1 : 0;
      synth.music.gain.value = music ? .62 : 0;
      score.setMode(mode,false,act);
      document.addEventListener('visibilitychange', power);
      ctx.addEventListener('statechange', sync);
    }
    return power();
  }
  function setSettings(settings = {}) {
    const oldSound = sound, oldMusic = music;
    sound = settings.sound ?? sound; music = settings.music ?? music;
    if (!synth || (oldSound === sound && oldMusic === music)) return;
    synth.sfx.gain.setTargetAtTime(sound ? 1 : 0, synth.ctx.currentTime, .014);
    synth.music.gain.setTargetAtTime(music ? .62 : 0, synth.ctx.currentTime, .04);
    if (!sound) { beam.stop(true); synth.clear('sfx'); }
    if (!music) score.run(false);
    void power();
  }
  function play(cue, arg, point, priority = 2, key = cue) {
    if (!cue || !sound || !live()) return;
    const now = synth.ctx.currentTime;
    const prev = gates.get(key);
    const interval = cue === 'rustle' ? .22 : cue === 'hit' ? .023 : .045;
    if (prev && now - prev.at < interval) { prev.boost(); return; }
    if ((cue === 'big' || cue === 'judgement') && music) score.duck();
    const boost = synth.effect((point?.xU ?? 0) / COMBAT.unitsPerMeter, 1, priority, melodic.has(cue),
      s => slot.has(cue) ? createSlotSfx({...s,transpose:score.transpose})[cue](arg) : effects[cue](s,arg));
    gates.set(key, {at:now,boost});
    if (gates.size > 64) for (const [k,g] of gates) if (now - g.at >= interval) gates.delete(k);
  }
  function ui(name,arg) {
    if (uiSounds.has(name)) play(name,arg,null,5,name === 'reelStop' ? name + arg : name);
  }
  function handle(events) {
    for (const {type,payload:p} of events) {
      switch (type) {
        case 'reset': hush(); break;
        case 'holdChanged': play('hold',p.on,null,4); break;
        case 'towerPlaced': play('place',null,p.point,4); break;
        case 'towerMerged': case 'seedsFed': play('merge',null,p.point,4,'merge/' + p.towerId); break;
        case 'starChosen': play('evolve',Number(BigInt(p.star) > 9n ? 9n : BigInt(p.star)),p.point,5); break;
        case 'pathExtended': play('pathGrow',null,null,5); break;
        case 'judgementAnnounced': play('judgement',null,null,6); break;
        case 'barnLeaked': play('leak',null,p.point,5); break;
        case 'waveStarted': case 'rallyStarted': play('horn',null,null,5); break;
        case 'logStarted': play('falling',null,p.point,3); break;
        case 'logEnded': play('land',null,p.point,3); break;
        case 'skillReady': play('ready',null,null,3); break;
        case 'waveCleared': if (!events.some(e => e.type === 'victory')) play('waveClear',null,null,5); break;
        case 'lost': case 'victory': play(type,null,null,7); break;
        case 'enemySpawned': play(p.boss ? 'roar' : 'rustle',null,p.point,p.boss ? 6 : 0); break;
        case 'bossActed': play(p.action === 'enrage' ? 'roar' : p.action,null,p.point,6); break;
        case 'attackFired': play(weapon[p.family]?.[p.branch === 'A' ? 1 : p.branch === 'B' ? 2 : 0],null,p.from); break;
        case 'attackResolved': play(({pulse:'splash',chain:'lightning',blast:'mediumBlast'})[p.kind],null,p.point); break;
        case 'hit': play(p.blocked ? 'armor' : p.crit ? 'crit' : p.by === 'dot' ? 'drip' : 'hit',false,p.point,1); break;
        case 'statusChanged': if (p.on) play(status[p.status],null,p.point,1); break;
        case 'healed': play('heal',null,p.point,1); break;
        case 'enemyKilled': play(p.boss ? 'bossDefeat' : p.elite ? 'bigPop' : 'pop',p.elite ? 420 : 680,p.point,p.boss ? 7 : 2); break;
      }
    }
  }
  function update(state) {
    active = true;
    mode = state.phase === 'victory' ? 'finale' : state.phase !== 'wave' ? 'calm'
      : state.enemies.some(e => e.boss) ? 'boss' : 'wave';
    act = state.wave.act;
    score?.setMode(mode,false,act); sync();
    if (sound && live()) beam.update(state.towers,state.run.combatTick);
  }
  return {unlock,handle,update,setSettings,ui,hush};
}
