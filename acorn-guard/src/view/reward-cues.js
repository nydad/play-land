import { PERK_RULE, SLOT } from '../data/constants.js';
import { PERKS } from '../data/perks.js';
import { levelCost, TOWERS } from '../data/towers.js';

const perkEffects = new Map(PERKS.map(p => [p.id, p.effect]));

function priceModifier(effect, stacks) {
  if (effect?.kind === 'multi')
    return effect.effects.reduce((sum, child) => sum + priceModifier(child, stacks), 0);
  if (effect?.kind !== 'eco' || effect.stat !== 'upgradeCost') return 0;
  return ((effect.mul ?? 1) - 1 + (effect.add ?? 0)) * stacks;
}

export function upgradeDiscount(state) {
  let discount = 1;
  for (const own of state.perks.owned) discount += priceModifier(perkEffects.get(own.id), own.stacks);
  // 3.0.9: the supply slot's discount charges take SLOT.cheapOff off on top of the cards (perks.js refresh()).
  return Math.max(PERK_RULE.minPrice, discount) * (state.buffs?.cheap > 0 ? 1 - SLOT.cheapOff : 1);
}

export function jackpotFundsPurchase(state, amount) {
  if (state.plots.some(plot => plot.open && plot.towerId == null)) {
    for (const family of state.unlocked) {
      const { limit } = TOWERS[family];
      if (amount >= levelCost(family, 1) &&
          (limit == null || state.towers.filter(t => t.type === family).length < limit)) return true;
    }
  }
  const discount = upgradeDiscount(state);
  return state.towers.some(t => {
    if (t.level >= 5) return false;
    const plot = state.plots.find(p => p.id === t.plotId);
    if (!plot?.open || amount < Math.round(levelCost(t.type, t.level + 1) * discount) - plot.paid) return false;
    if (t.level !== 3 || t.branch) return true;
    return Object.entries(TOWERS[t.type].branches).some(([key, branch]) =>
      branch.limit == null || state.towers.filter(other => other.type === t.type && other.branch === key).length < branch.limit);
  });
}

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
