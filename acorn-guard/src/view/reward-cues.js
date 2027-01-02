import { PERK_RULE, SLOT } from '../data/constants.js';
import { PERKS } from '../data/perks.js';
import { priceOf, v6Of } from '../data/v6/index.js';

const effectsOf = new WeakMap();
// The effects by card id of the list this run draws from (6.0.0: a new run has its own).
function perkEffects(state) {
  const list = v6Of(state)?.cards ?? PERKS;
  let map = effectsOf.get(list);
  if (!map) effectsOf.set(list, map = new Map(list.map(p => [p.id, p.effect])));
  return map;
}

function priceModifier(effect, stacks) {
  if (effect?.kind === 'multi')
    return effect.effects.reduce((sum, child) => sum + priceModifier(child, stacks), 0);
  if (effect?.kind !== 'eco' || effect.stat !== 'upgradeCost') return 0;
  return ((effect.mul ?? 1) - 1 + (effect.add ?? 0)) * stacks;
}

export function upgradeDiscount(state) {
  const effects = perkEffects(state);
  let discount = 1;
  for (const own of state.perks.owned) discount += priceModifier(effects.get(own.id), own.stacks);
  // 3.0.9: the supply slot's discount charges take SLOT.cheapOff off on top of the cards (perks.js refresh()).
  return Math.max(PERK_RULE.minPrice, discount) * (state.buffs?.cheap > 0 ? 1 - SLOT.cheapOff : 1);
}

export function jackpotFundsPurchase(state, amount) {
  const v6 = v6Of(state), alike = (family, id = Infinity) => state.towers.reduce((n, t) => n + (t.type === family && t.id <= id), 0);
  if (state.plots.some(plot => plot.open && plot.towerId == null)) {
    for (const family of state.unlocked) if (amount >= priceOf(v6, family, 1, state.towers.length, alike(family) + 1)) return true;
  }
  const discount = upgradeDiscount(state);
  return state.towers.some(t => {
    if (t.level >= 5) return false;
    const plot = state.plots.find(p => p.id === t.plotId);
    return !!plot?.open && amount >= Math.round(priceOf(v6, t.type, t.level + 1, 0, alike(t.type, t.id)) * discount) - plot.paid;
  });
}

// 3.6.0 손맛 한 방: a mega jackpot (LUCK.megaChance, the rarest roll) always gets its cue, the burst, the chime and the '대박! +N' banner, even when
// nothing is left to buy (every site at Lv5); a gold or a toad one keeps the gate above.
export const jackpotCue = (state, e) => e.tier === 'mega' || jackpotFundsPurchase(state, e.amount);

// 3.6.0 the common pops are quieter (owner: "게임도 더 재밌게 해봐 재밌게"): the sim says every sweep of WAVE.multiKillMin (4) bodies and up, which late in a
// fight is several a second; the HUD's ×N pill, the world's ×N word with its freeze and the chime (audio/index.js) come only for ×`early` and up in
// stages 1 to `earlyStages`, and ×`late` and up from the next stage on and in the endless forest. ×`big` and up is gold (.ag-multi-big).
export const MULTI_POP = Object.freeze({ early: 6, earlyStages: 3, late: 12, big: 30 });
export const multiShows = (state, count) =>
  count >= (state?.mode !== 'endless' && (state?.chapter ?? 1) <= MULTI_POP.earlyStages ? MULTI_POP.early : MULTI_POP.late);
export const multiBig = count => count >= MULTI_POP.big;

const feverRuns = new WeakMap();

// UI and audio receive the same ordered batch, which can contain both an expiry and a restart.
export function feverCues(events, state) {
  let run = feverRuns.get(state);
  if (!run) {
    run = { active: false, announced: 0, starts: new Map() };
    feverRuns.set(state, run);
    if (state.run?.id) {
      try {
        const saved = JSON.parse(sessionStorage.getItem('acorn-guard-fever-' + state.mode));
        if (saved?.id === state.run.id) run.announced = saved.chapter;
      } catch {}
    }
  }
  if (run.batch === events) return run.starts;
  run.batch = events;
  run.starts.clear();
  for (const e of events) {
    if (e.type === 'reset') run.active = e.reason !== 'start' && state.fever?.t > 0;
    if (e.type !== 'fever') continue;
    if (e.on && !run.active) {
      const first = run.announced !== state.chapter;
      run.starts.set(e, first ? 'first' : 'repeat');
      if (first) {
        run.announced = state.chapter;
        if (state.run?.id) {
          try { sessionStorage.setItem('acorn-guard-fever-' + state.mode,
            JSON.stringify({ id: state.run.id, chapter: state.chapter })); } catch {}
        }
      }
    }
    run.active = e.on;
  }
  run.active = state.fever?.t > 0;
  return run.starts;
}
