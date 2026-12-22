// Folds a run's character, charms, duos, relics and dojo upgrades into flat stats.
import { charmById, charmValue, duoById, DUOS, modOn } from '../data/charms.js'
import { boonById } from '../data/boons.js'
import { CHARACTERS } from '../data/characters.js'
import { UPGRADES } from '../data/upgrades.js'
import { relicById } from '../data/relics.js'

// MAX HP with each treasure off the road (sim/treasures.js). They change a move and add no numbers,
// so this stands in for the HP and healing of the plain ones they pushed off the street.
export const GROW = 6

export function computeBuild(run) {
  const ch = CHARACTERS[run.char]
  const s = {
    maxHp: run.arcade ? ch.arcadeHp : ch.hp,
    dmg: 1,
    batMul: 1,
    finMul: 1,
    specialMul: 1,
    airMul: 1,
    throwMul: 1,
    flyMul: 1,
    crit: 0.05,
    critMul: 1.8,
    speed: 1,
    atkSpeed: 1,
    spiritGain: 1,
    dodges: 1,
    dodgeDist: 1,
    dodgeRefill: 0.5, // seconds per DODGE back
    dodgeRefillMul: 1,
    perfectWin: 1,
    coinMul: 1,
    scoreMul: 1,
    dmgTaken: 1,
    reflectMul: 1,
    healMul: 1,
    wave: 1,
    // MINOR boons (data/boons.js)
    comboTime: 0, // seconds on top of the 2.4 s combo clock
    juggleCap: 0, // juggle hits on top of five
    pickReach: 1,
    itemUses: 0,
    itemMul: 1,
    roomSp: 0,
    sweetWin: 1,
    chargeSpeed: 1,
    poundMul: 1,
    v: {}, // id -> value
    has: new Set(),
    mods: new Set(), // charms whose move change is on (EPIC or LV3)
    schools: new Set(),
  }
  for (const c of run.charms) {
    const def = charmById[c.id]
    if (!def) continue
    s.has.add(c.id)
    s.schools.add(def.school)
    s.v[c.id] = charmValue(c)
    if (modOn(c)) s.mods.add(c.id)
  }
  for (const [id, n] of Object.entries(run.boons || {})) boonById[id]?.apply(s, n)
  for (const d of run.duos || []) s.has.add(d)
  for (const r of run.relics) s.has.add(r)
  const v = s.v,
    h = (k) => s.has.has(k)
  // charms with flat stat effects
  if (h('iron_bat')) s.batMul += v.iron_bat / 100
  if (h('wind_bat')) s.atkSpeed += v.wind_bat / 100
  if (h('iron_swing')) {
    s.finMul += v.iron_swing / 100
    s.flyMul *= 2
  }
  if (h('wind_dodge')) {
    s.dodges += 1
    s.dodgeDist += v.wind_dodge / 100
  }
  if (h('iron_special')) s.specialMul += v.iron_special / 100
  if (h('wind_special')) s.spiritGain += v.wind_special / 100
  // duos
  if (h('rod')) s.dmgTaken *= 0.8
  if (h('guardian')) s.reflectMul += 0.5
  if (h('gale')) s.flyMul *= 1.5
  // relics
  if (h('pouch')) s.maxHp += 25
  if (run.arcade) s.maxHp += GROW * run.relics.filter((id) => relicById[id]?.road).length
  if (h('claw')) s.crit += 0.15
  if (h('coin')) s.coinMul += 0.4
  if (h('beads')) {
    s.airMul += 0.6
    s.wave *= 2
  }
  if (h('soda')) {
    s.speed += 0.15
    s.atkSpeed += 0.1
  }
  if (h('mask')) s.spiritGain += 0.4
  if (h('crane')) s.perfectWin += 0.6
  if (h('star')) s.scoreMul *= 1.5
  if (h('club')) {
    s.dmg += run.arcade ? 0.1 : 0.25
    if (!run.arcade) s.maxHp -= 15
  }
  if (h('fang')) s.critMul = 2.5
  if (h('mitt')) {
    s.sweetWin += 1
    s.chargeSpeed += 0.25
  }
  if (h('gloves')) {
    s.throwMul += 0.6
  }
  if (h('spikes')) {
    s.poundMul += 0.8
    if (!run.arcade) s.speed += 0.05
  }
  if (h('horn')) s.comboTime += 1.5
  if (h('tape')) {
    s.itemUses += 2
    s.itemMul += 0.4
  }
  if (h('honey')) s.healMul += 0.5
  if (h('fan')) {
    s.dodges += 1
    s.dodgeRefillMul *= 0.75
  }
  if (h('lid')) {
    s.dmgTaken *= 0.85
    s.reflectMul += 0.5
  }
  // dojo upgrades
  for (const u of UPGRADES) {
    const lv = run.meta?.[u.id] || 0
    if (lv && u.apply) u.apply(s, lv)
  }
  ch.apply?.(s, run.arcade)
  if (h('gloves')) s.flyMul *= 1.3
  // BOSS TREASURES: the rule they take away stays away, whatever else would give it back
  if (h('cork')) {
    s.chargeSpeed *= 2
    s.sweetWin = 0
  }
  if (h('blade')) s.healMul *= 0.5 // its +40% is read per hit (procs.dmgMul)
  if (h('sandals')) {
    s.dodges += 2
    s.perfectWin = 0
  }
  s.dodgeRefill *= s.dodgeRefillMul
  s.maxHp -= run.maxHpPenalty || 0
  s.maxHp = Math.max(30, Math.round(s.maxHp))
  return s
}

// Duos the run can be offered: both schools owned, not taken yet.
export function availableDuos(run) {
  const schools = new Set(run.charms.map((c) => charmById[c.id]?.school))
  return DUOS.filter((d) => d.need.every((n) => schools.has(n)) && !(run.duos || []).includes(d.id))
}
export { duoById }
