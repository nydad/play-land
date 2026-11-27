# Acorn Guard — Module Contract (v2, after design review)

This file is the single source of truth for how modules talk to each other. Several agents build modules in parallel against it. If you need something that is not here, do NOT invent a cross-module dependency silently — add a clearly marked `// CONTRACT-GAP:` comment where you stub it and mention it in your final report. You MAY add fields/events (never rename/remove); report every addition.

Game rules and numbers live in [DESIGN.md](DESIGN.md) (Korean). Identifiers and engineering rules here win over DESIGN.md if they disagree. §13 lists the resolved edge-case rules; every agent must read it.

## 1. Stack and conventions

- Plain JavaScript ES modules (no TypeScript). JSDoc typedefs where useful. Node 25 is installed.
- Runtime deps (installed): `three@0.186.1`, `postprocessing@6.39.5`, `n8ao@2.0.1`. Dev: `vite@6.4.5`, `vite-plugin-singlefile@2.1.0`, `playwright@1.64.1`. Do not add dependencies.
- Build: Vite, single-file HTML (`vite.config.js` already set). `base: './'`.
- All user-facing text is Korean, short polite 해요체 (see DESIGN.md).
- Units: meters, seconds, radians. World: x = east, z = south (screen-down), y = up. Ground at y = 0.
- Yaw: rotation around +y; yaw 0 faces +z. Facing a target: `yaw = Math.atan2(tx - x, tz - z)`.
- Reference project for style/patterns: `../tuna-land/` (same author). Read freely, copy helpers freely. Never import from it at runtime.
- Every number in sim state is finite. No `Infinity`/`NaN` anywhere in state (use `null` or the documented sentinel).

## 2. Directory ownership

| Path | Owner | Notes |
| --- | --- | --- |
| `src/sim/**` (except `bot*.js`) | SIM | Pure logic. MUST NOT import three, DOM, `window`, `document`, `localStorage`, `performance`, `Date`, `Math.random`. Runs in Node. |
| `src/data/towers.js`, `src/data/enemies.js`, `src/data/constants.js` | SIM | Tower/enemy/global numbers. |
| `src/data/map.js`, `waves.js`, `perks.js`, `chapters.js`, `text.js`, `tuning.js`, `tools/validate-data.mjs` | CONTENT | Pure data (imports only other `src/data/*`). |
| `src/art/**`, `art.html`, `src/artgallery.js`, `tools/shot-art.mjs` | ART | Procedural three.js models. No game logic. |
| `src/view/**` | VIEW | Rendering, camera, FX, particles, damage numbers (`<canvas id="fx2d">` overlay it creates). |
| `src/ui/**`, `src/style.css` | UI | DOM HUD, ALL DOM labels (prices, recommend band, "!" bubbles), trays, menus, cards, joystick+keyboard, minimap, pins, share links, records/settings/nick storage. |
| `src/audio/**` | AUDIO | Web Audio synthesized SFX + music. |
| `src/sim/bot*.js`, `tools/balance.mjs`, `tests/sim.test.mjs`, `tests/data.test.mjs` | BOT (later) | |
| `src/main.js`, `src/game/**`, `index.html`, `public/**`, `scripts/**`, `tests/smoke.mjs`, `tests/run.mjs` | INTEGRATION (later) | Glue, save/load, crash overlay, test handle. |

Never edit files you do not own. Never edit `package.json`, `vite.config.js`, `package-lock.json`, `docs/`.

## 3. Data schemas (`src/data/`)

### 3.1 `towers.js` (SIM)
```js
export const TOWER_ORDER = ['sling','cannon','tree','lantern','fountain','hive','shroom','mirror']; // tray order
export const TOWERS = {
  sling: {
    family: 'sling', name: '솔방울 새총', role: '한 마리씩 빠르게 쏴요', unlockChapter: 1,
    baseCost: 100, limit: null,                 // limit counted per FAMILY (tree: 5)
    air: true, dtype: 'phys', ground: true,      // defaults for Lv1–3
    levels: [ { dmg: 7, rate: 1.6, range: 5.5 }, { ... }, { ... } ],   // Lv1..Lv3: COMPLETE stat objects
    branches: {
      A: { id: 'sniper', name: '저격 망루', desc: '…', air: true, dtype: 'pierce', levels: [ {…Lv4}, {…Lv5} ] },
      B: { id: 'rapid',  name: '연발 새총', desc: '…', levels: [ {…}, {…} ] },
    },
  }, ...
};
export const COST_MULT = [1, 0.9, 1.6, 2.8, 5.0];
export function levelCost(family, level) {}   // integer: Math.round(baseCost * COST_MULT[level-1])
```
- A tower's identity is ALWAYS its family (`sling`, `cannon`, …). Branch ids (`sniper`, `rapid`, …) are labels for Lv4–5 only. Limits, perk targeting and art (`makeTower(family, level, branch)`) all use the family.
- Every level object is complete (no inheritance between levels). A branch may override `air`, `dtype`, `ground` for its levels; otherwise family defaults apply.
- Stat keys (document per tower at the top of the file): `dmg, rate, range, minRange, splash, knock, shots, burst:{count,dmg,splash}, pulse, slow, freezeEvery, freezeDur, wet, pierce, bees, sting, poison, poisonMax, shred, chains, jump, stun, beam:{base,mult,rampTime,beams}, detect, fear, rangeBuff, dmgBuff, owls:{count,dmg,rate,armorPierce}, yield, direct, waveBonus, crit, armorPierce, goldShare`.

### 3.2 `enemies.js` (SIM)
```js
export const ENEMIES = {
  mouse: { name: '들쥐', hp: 32, speed: 1.7, bite: 2, coin: 4, xp: 3, armor: 0, size: 0.55, traits: [], desc: '…', counter: '…' },
  …, boar: { …, boss: true, ability: { … } }, …
};
// traits: 'fast' | 'swarm' | 'flying' | 'hidden' | 'armored' | 'rolling' | 'healer' | 'transform' | 'thief' | 'event' | 'boss'
```
`xp` is explicit (independent of coin value and its multipliers). `size` = body radius for hits, numbers and art scale.

### 3.3 `map.js` (CONTENT)
```js
export const MAP = {
  bounds: { minX: -50, maxX: 50, minZ: -48, maxZ: 52 },
  footprint: { hero: 0.35, tower: 1.0, padRadius: 0.9, barn: 3.2 },   // shared collision numbers (SIM uses these)
  barn: { x: 0, z: 0, r: 3.2, doors: { N: [0,-3.6], E: [3.6,0], W: [-3.6,0], S: [0,3.6] } },
  heroStart: [0, -9],
  regions: [ { chapter: 1, rect: [minX, minZ, maxX, maxZ] }, … ],
  paths: [ { id: 'N', chapter: 1, air: false, points: [[x,z], …] }, { id: 'A1', chapter: 3, air: true, points: [...] }, … ],
  plots: [ { id: 'N1', chapter: 1, x, z, pad: [x,z] }, … ],
  water: [ { chapter: 3, rect: [...] } ], bridges: [ { chapter: 3, rect: [...] } ],
  barricades: [ { chapter: 2, x, z, len, yaw } ],
  burrows: [ { pathId: 'N', x, z, yaw } ],
  decor: [ { kind, x, z, yaw, s, chapter?, until? } ],   // chapter: appears from; until: disappears when that chapter opens
  crateSpots: [ { x, z, chapter } ],
};
```

### 3.4 `waves.js` (CONTENT)
```js
export const WAVES = [ /* WAVES[chapter-1][index] */ [ { groups: [ { enemy, count, interval, path, delay, elite } ], tip } , … ], … ];
```
Spawn groups of `crow`/`crowking` use air paths; every other spawn group uses ground paths. (`butterfly` is never spawned by a group: it comes from a caterpillar and keeps the caterpillar's route while flying — route geometry and flight are separate properties.)

### 3.5 `chapters.js` (CONTENT)
```js
export const CHAPTERS = [ { id, name, intro, clear, unlock: [...families], newPaths: [...], newEnemies: [...], boss, buildTime, countdown, startMoney /* ch1 only */, gift /* ch2–5 */ }, … ];
```

### 3.6 `perks.js` (CONTENT) — effect protocol (SIM interprets exactly this)
```js
export const PERKS = [ { id, name, desc, rarity: 'common'|'rare'|'epic', max, tags: [...], effect }, … ];
```
Effect shapes (nothing else):
- `{ kind: 'towerStat', family: '<family>'|'all', stat, mul?|add? }` — stats: `rate` (mul), `dmg` (mul), `range` (mul), `splash` (mul), `slow` (add, fraction e.g. 0.08), `bees` (add), `chains` (add), `rampSpeed` (mul: heat ramps faster), `detect` (mul), `yield` (mul), `crit` (add, probability).
- `{ kind: 'heroStat', stat: 'dmg'|'magnet'|'speed'|'auraR'|'cheer'|'ultCharge', mul?|add? }` (`cheer` add = extra attack-speed fraction).
- `{ kind: 'eco', stat: 'waveBonus'|'upgradeCost'|'coinValue'|'goldChance', mul?|add? }`.
- `{ kind: 'special', key: 'wetShock'|'shatter'|'plague'|'shrapnel'|'mark'|'chainPop'|'bossHunter'|'doubleShot' }`.
- `{ kind: 'instant', money, perChapter: true }` (money × current chapter).
- `{ kind: 'multi', effects: [ … ] }` (e.g. goldenAcorn = instant + eco coinValue).
Stacking: for each (target, stat) the sim recomputes from immutable base stats: `final = base × (1 + Σ(mul−1)) + Σadd` (percent bonuses add, never compound). Caps: crit ≤ 0.6, goldChance ≤ 0.5, doubleShot ≤ 0.5, upgradeCost multiplier ≥ 0.6, slow ≤ 0.7. Special magnitudes per stack: wetShock +0.5 elec vs wet (base 0.4), shatter +0.3 damage taken while frozen, plague 2 poison stacks in 2 m on death of a poisoned enemy, shrapnel 3 shards × 30% dmg (more stacks: +1 shard), mark +15% for 3 s, chainPop 8% chance, bossHunter +25% boss damage, doubleShot 15%. Family perks (e.g. `sling`) apply to that family's branches too.

### 3.7 `text.js` (CONTENT) — exports exactly `STORY`, `ENEMY_INTRO`, `TIPS`, `HOWTO`.
- `STORY = { tagline, chapters: [{ intro, clear }…5], finale: [lines…], lost, bossRule }`
- `ENEMY_INTRO = { [enemyId]: '두더지 · 땅속으로 와요 · 반딧불 등이 찾아내요', … }` (bosses too)
- `TIPS = [string…]`, `HOWTO = [{ title, body, icon }…]`.

### 3.8 `tuning.js` (CONTENT creates, balance tool rewrites)
```js
export const TUNING = { chapterHpMul: [1,1,1,1,1], bossHpMul: [1,1,1,1,1], countMul: [1,1,1,1,1], coinMul: [1,1,1,1,1],
                        xpBase: 15, xpGrowth: 1.16, ultCost: 1500 };
```

## 4. Simulation API (`src/sim/index.js`)

```js
const sim = createSim({ seed, difficulty: 'normal', mode: 'story'|'endless', save: null /* persisted envelope */, data: null /* optional injected data for tests */ });
```
- `sim.state` — live state (§5), read-only for consumers.
- `sim.setMove(x, z)` — desired direction; non-finite → (0,0); length > 1 → normalized; (0,0) = stand.
- `sim.cmd(cmd)` → `{ ok: true } | { ok: false, reason }`. Commands are objects `{ type, ...fields }` (§7). Invalid input never mutates state.
- `sim.step(dt)` — dt in sim seconds. Non-finite or ≤ 0 → no-op. Clamped to 0.25. Fixed 1/60 s ticks with an accumulator; at most 15 ticks per call. If a tick enters `perk`, `lost` or `victory`, the remaining batch is discarded (accumulator reset). Returns ticks run.
- `sim.drainEvents()` → `Event[]` then clears.
- `sim.checkpoints` → `{ wave: Checkpoint|null, chapter: Checkpoint|null }` — immutable JSON clones captured automatically (§13.3). A `checkpoint` event is emitted whenever one is captured.
- `sim.save()` → persisted envelope `{ v: 1, rules: RULES_VERSION, run: state.run, checkpoints }` (integration stores it). `createSim({ save })` validates and restores from `save.checkpoints.wave` (or chapter), keeping `save.run` meta; on validation failure it throws `Error('badSave')`.
- `sim.towerInfo(towerId)` → `{ family, name, level, branchId, branchName, dps, dpsNote ('' | '가열 최대' | '독 최대'), utility /* string for support/economy */, range, dmgDealt, kills, targetMode, nextCost, paid, armed, nextPreview: { dps, desc }|null, branchChoice: [{ key:'A', id, name, desc, cost }, { key:'B', … }]|null, sellValue }`.
- `sim.buildOptions(plotId)` → `[{ family, name, role, cost, affordable, locked, limitReached, air, detect, armorGood }]` in `TOWER_ORDER`.
- `sim.recommendPlotId()` → plot id or null. `sim.todo()` → up to 2 Korean lines.
- `RULES_VERSION` exported (integer, bump when rules/ids change).

## 5. State shape (`sim.state`)

```js
{
  gen,                     // increments on every restore/retry (consumers must reset on change; also a 'reset' event)
  t,                       // sim seconds this run (excludes pauses; records & balance use this clock)
  run: { seed, startDifficulty, difficulty, assisted, practice, retries },   // NOT rolled back by retry
  mode: 'story'|'endless', difficulty, chapter /*1..5*/,
  phase: 'chapterIntro'|'build'|'countdown'|'wave'|'perk'|'chapterClear'|'lost'|'victory',
  phaseT,                  // seconds left in chapterIntro/build, else 0
  suspended: null | { phase, phaseT },   // while phase === 'perk'
  wave: {
    latest,                // globalIndex of the most recently started wave (0 before the first)
    latestIndex,           // 0-based index in chapter of `latest` (-1 before the first)
    total,                 // waves in this chapter (endless: null)
    next,                  // globalIndex of the next wave to start, or null (no more in chapter)
    nextIn,                // seconds until `next` auto-starts, or null (countdown not running yet / no next)
    running: [ { globalIndex, spawning, alive } ],   // waves not yet cleared
    canCall, callBonus,    // call `next` now for this bonus
    preview: [ { pathId, air, enemies: [enemyId…], traits: [trait…] } ],   // what `next` will bring
    hpMul,                 // HP multiplier of `latest` (FX scaling)
  },
  money,                   // integer
  barn: { x, z, hp, maxHp, hitT /* seconds since last leak, null if never */ },
  hero: { x, z, yaw, speed, moving, level, xp, xpNext, ult /*0..1*/, ultReady, casting, throwT,
          magnetR, revealR, auraR, padPlotId /* after dwell, else null */, padDwell, armT /* payment arming 0..0.8 */ },
  bosses: [ { id, type, hp, maxHp, phase } ],
  enemies: [ { id, type, wave /*origin globalIndex, inherited by descendants*/, x, y, z, yaw, hp, maxHp, armor, size,
               elite, boss, flying, hidden, revealed, rolling, frozen, stunned, slow, wet, poison /*stacks*/,
               hitT /*s since last hit, 99 if never*/, hitX, hitZ, pouch /*value*/, ability, abilityT, pathId, d, spawnT } ],
  towers: [ { id, plotId, type /*family*/, level, branch, branchId, x, z, yaw, targetId, fireT,
              beams: [{ targetId, heat }], stunned, disabled, wakeDwell, cheered, buffed, overdrive,
              range, targetMode: 'first'|'strong'|'close'|'last', dmgDealt, kills, invested, buildT /*s since built/upgraded*/ } ],
  plots: [ { id, chapter, x, z, padX, padZ, towerId, paid, open } ],
  projectiles: [ { id, kind, x, y, z, vx, vy, vz, targetId, owner } ],
  coins: [ { id, x, y, z, value, golden, age, state: 'air'|'rest'|'magnet' } ],
  crates: [ { id, x, y, z, ttl, landed } ],
  perks: { owned: [{ id, stacks }], offer: null | { id /*offerId*/, cards: [{ id, name, desc, rarity }] }, pending, rerolls },
  unlocked: [family…], openPaths: [pathId…],
  stats: { kills, leaks, collected, autoCollected, stolen, dmgDealt, combo, bestCombo, chapterTimes: [s…], chapterStats: {…}, picks: [perkId…] },
  endless: { wave },
}
```
Arrays keep a stable order (order-preserving compaction, not swap-remove); match by `id` anyway. Ids are unique per run and continue from the checkpoint after a restore.

Projectile `kind`: `'pinecone'` (hero & sling Lv1–3), `'rapid'`, `'sniper'`, `'chestnut'`, `'mortar'`, `'spike'`, `'jet'`, `'bee'`, `'hornet'`, `'owl'`, `'ultCone'`.

## 6. Events (`sim.drainEvents()`)

Every event has `type`. Positions are world meters. Order inside a batch = order of occurrence.

| type | fields |
| --- | --- |
| `reset` | `gen, reason ('retry'|'load'|'start')` — first event after (re)creation/restore; consumers drop all transient FX/labels/sound tails and resync from state |
| `checkpoint` | `kind ('wave'|'chapter')` |
| `chapterStart` | `chapter, newPaths, unlocked, gift` |
| `phase` | `phase, prev` |
| `waveStart` | `globalIndex, index, chapter, boss, called` |
| `waveSpawned` | `globalIndex` |
| `waveClear` | `globalIndex, bonus` |
| `callEarly` | `globalIndex, bonus` |
| `spawn` | `id, enemy, x, z, elite, boss` |
| `newEnemy` | `enemy` |
| `shot` | `owner ('hero'|towerId), family, branchId, kind, x, y, z, tx, ty, tz, targetId` |
| `hit` | `id, dmg, dtype, crit, blocked, x, y, z, big` |
| `dot` | `id, dmg, dtype` (per enemy per 0.25 s) |
| `heal` | `id, amount` |
| `status` | `id, status ('frozen'|'stun'|'wet'|'revealed'|'rolling'|'shellBreak'|'enrage'|'burrow'|'surface'|'fly'), on` |
| `explode` | `x, z, r, kind ('chestnut'|'mortar'|'spike'|'ult'|'pop'|'shrapnel'|'bossSlam'), power (0..1)` |
| `chain` | `points: [[x,y,z]…], kind ('shroom'|'storm'|'coil')` |
| `pulse` | `towerId, x, z, r, kind ('fountain'|'freeze'|'lantern')` |
| `knock` | `id, dist` |
| `kill` | `id, enemy, x, y, z, elite, boss, value, by ('hero'|'tower'|'ult'|'dot'|'pop'), towerId` |
| `transform` | `fromId, toIds, enemy` |
| `leak` | `id, enemy, bite, hp` |
| `bossLeak` | `id, enemy` (immediately followed by `lost`) |
| `coinSpawn` | `ids, x, z, value` |
| `coinPick` | `value, x, z, golden, streak` |
| `coinAuto` | `value` |
| `coinSteal` | `thiefId, value, count` |
| `pay` | `plotId, amount, progress` |
| `build` | `plotId, towerId, family` |
| `upgrade` | `plotId, towerId, level, branch, branchId` |
| `sell` | `plotId, refund` |
| `targetMode` | `towerId, mode` |
| `stun` | `towerIds, dur, by` |
| `disable` | `towerId, dur, by` |
| `wake` | `towerId, what ('stun'|'disable')` |
| `bossAbility` | `id, ability ('intro'|'roar'|'charge'|'burrow'|'surface'|'dig'|'swoop'|'summon'|'shell'|'takeoff'|'slam'|'enrage'), x, z, r` |
| `levelUp` | `level` |
| `perkOffer` | `offerId, cards` |
| `perkPick` | `id` |
| `ultReady` | — |
| `ult` | `x, z, r` |
| `crateDrop` | `id, x, z` |
| `crateOpen` | `id, reward ('money'|'ult'|'overdrive'), amount` |
| `toad` | `id` |
| `chapterClear` | `chapter, time, stats, vacuumed` |
| `lost` | `chapter, globalIndex, reason ('barn'|'boss')` |
| `victory` | `stats` |
| `barnLow` | `hp` |
| `combo` | `count` (at 10, 25, 50, 100, 200) |
| `reject` | `cmd, reason` (when a command was rejected — UI shows the right toast) |

## 7. Commands (`sim.cmd({ type, … })`)

| type | fields | allowed phases | rejects |
| --- | --- | --- | --- |
| `build` | `plotId, family` | build, countdown, wave, chapterClear | phase, notOnPad, occupied, locked, limit, money, badArg |
| `branch` | `plotId, branch ('A'|'B')` | same | phase, notOnPad, empty, notLv3, hasBranch, badArg |
| `sell` | `plotId` | same | phase, notOnPad, empty |
| `targetMode` | `plotId, mode` | same | phase, notOnPad, empty, badArg |
| `callWave` | — | build, countdown, wave | phase, noCall |
| `ready` | — | build | phase |
| `ult` | — | countdown, wave | phase, notReady |
| `pickPerk` | `offerId, index` | perk | phase, staleOffer, badIndex |
| `reroll` | `offerId` | perk | phase, staleOffer, noReroll |
| `skipIntro` | — | chapterIntro | phase |
| `nextChapter` | — | chapterClear | phase |
| `retry` | `from ('wave'|'chapter')` | lost | phase, noCheckpoint |
| `difficulty` | `value` | any except perk/lost/victory | badArg, notLower |

Upgrading is NOT a command: standing still on a built tower's pad pays automatically after arming (§13.6). The bot uses the same commands. Pausing is outside the sim (integration stops calling `step`; UI blocks commands while paused).

## 8. Art API (`src/art/index.js`)

All builders return Rigs or Object3Ds whose geometries and materials are CACHED and SHARED by key inside art (never dispose them in the view). Origin at feet (y = 0), facing +z.

```js
export { PAL, H } from './palette.js';
export function makeHero(): Rig;
export function makeEnemyGeometry(type): { geometry, size, height };  // + 'snail_cracked', 'mound', 'hedgehog_ball'
export function makeCrownGeometry(): BufferGeometry;
export function makeBoss(type): Rig;                                  // boar, moleking, crowking, kingbeetle, bear
export function makeTower(family, level, branch /*null|'A'|'B'*/): Rig;
export function makeBarn(): Rig;
export function makePad(): Rig;
export function makePlotBase(): THREE.Object3D;
export function makeProp(kind, variant): THREE.Object3D | Rig;
export function makeProjectileGeometry(kind): BufferGeometry;          // §5 kinds + 'acornCoin', 'goldCoin'
export function makeCrate(): Rig;
```
`Rig = { root: THREE.Group, parts: { [name]: THREE.Object3D }, update(dt, params) }`.
- Draw-call budget: tower rig ≤ 3 meshes (merged static body, head, optional emissive/transparent), boss ≤ 5, hero ≤ 6, barn ≤ 6. Enemies are instanced by the view.
- `makeHero().update(dt, { speed, throwT, cheering, onPad, t })`, `makeTower().update(dt, { yaw, fireT, active, stunned, disabled, heat, t })` (must expose `parts.head`, `parts.muzzle`), `makeBoss().update(dt, { speed, ability, abilityT, hpFrac, flying, hitT, t })`, `makeBarn().update(dt, { hpFrac, hitT, t })`.

## 9. View API (`src/view/index.js`)

```js
const view = createView(canvas, { mobile, quality: 'auto'|'high'|'low', reducedMotion });
view.init(state); view.handle(events); view.update(state, dt, realDt); view.render(); view.resize(w, h);
view.worldToScreen(x, y, z) → { x, y, onScreen };   // CSS px
view.setOverview(on); view.setSettings({ shake, flash, quality }); view.timeScale(); view.dispose();
```
On a `reset` event (or `state.gen` change) the view rebuilds dynamic objects from state and clears all transient FX. The view draws no text labels except damage numbers.

## 10. UI API (`src/ui/index.js`)

```js
const ui = createUI(document.getElementById('ui'), {
  onCommand(cmd),          // { type, … } exactly as §7
  onOverview(on),
  onSettings(settings),    // { sound, music, shake, flash, vibrate, quality, nick }
  onMenu(m),               // { action: 'newGame', difficulty } | { action: 'continue' } | { action: 'endless' } | { action: 'restart' } | { action: 'pause' } | { action: 'resume' } | { action: 'title' } | { action: 'share' }
  getSim(), worldToScreen(x, y, z),
});
ui.move;                   // { x, z } (cleared to 0 on modal open, pause, blur, visibility hidden, retry, title)
ui.update(state, dt); ui.handle(events);
ui.showTitle({ hasSave, saveInfo: { chapter, waveIndex, difficulty } | null, endlessUnlocked });
ui.hideTitle(); ui.setPaused(on); ui.toast(text); ui.setLogo(url /* optional image for the title */);
```

## 11. Audio API (`src/audio/index.js`) — done
`createAudio()` → `{ unlock(), handle(events, state), update(state, dt), ui(name), setSettings({ sound, music }) }`. On `reset` it stops tails/loops.

## 12. Main loop (integration)

```js
function frame(now) {
  const realDt = Math.min(0.25, Math.max(0, (now - last) / 1000)); last = now;
  if (!paused) { sim.setMove(ui.move.x, ui.move.z); sim.step(realDt * view.timeScale()); }
  const ev = sim.drainEvents();
  view.handle(ev); ui.handle(ev); audio.handle(ev, sim.state); persist(ev);   // persist on 'checkpoint'
  view.update(sim.state, realDt * view.timeScale(), realDt); ui.update(sim.state, realDt); audio.update(sim.state, realDt);
  view.render(); requestAnimationFrame(frame);
}
```
Hidden tab → pause. Records and the "1 hour" budget are measured in sim seconds (`state.t`).

## 13. Resolved rules (all agents)

1. **Tick order** (each fixed tick): hero move → wake checks → pad dwell/arming/payment → wave spawner → enemy movement & statuses → boss abilities → towers act → projectiles move/resolve → DoTs → deaths (drops, xp, transforms, chainPop/plague) → leaks → coins (spawn arcs → magnet capture → theft → expiry) → crates → wave completion → terminal check → level-up check. Terminal precedence: if the barn hp ≤ 0 or a boss leaked this tick → `lost` (latched; nothing else from this tick resolves, pending level-ups dropped). `lost`/`victory` freeze the sim.
2. **Waves.** Each started wave has `{ globalIndex, spawning, cursor, pendingSpawns, alive }`. Every enemy stores its origin `wave`; descendants (butterflies, summons) inherit it. A wave clears exactly once when it has finished spawning and `alive === 0` → `waveClear` + bonus. The countdown to `next` starts when `latest` finishes spawning (12 s ch1–2, 10 s ch3–5) and runs even while enemies live. `callWave` starts `next` now and pays `floor(nextIn × (2 + 0.2 × next))`; also allowed during `build` (bonus = remaining build time × same rate). No call when `next` is null. Chapter clears when the boss wave has spawned and every wave is cleared.
3. **Checkpoints.** Captured automatically at the tick a wave starts, BEFORE its start effects (call bonus, tree income, spawns): money, barn hp, hero level/xp/ult, towers (family, level, branch, invested, targetMode, dmgDealt, kills), plots paid (+ pay carry), perks (owned, rerolls), unlocked, openPaths, chapter stats, run stats, rng state, nextId, chapter, mode, difficulty, wave pointer. NO field entities. Chapter checkpoint = the first wave checkpoint of the chapter (taken after the gift). Restore: field cleared, hero at `MAP.heroStart` (chapter 1) or at the barn's door nearest the chapter's new path, phase `countdown` with `nextIn = 3`, emits `reset`. Survives JSON round-trip exactly.
4. **Boss rule.** A boss reaching the barn → `bossLeak` + `lost` (reason 'boss') regardless of barn hp. Shown to the player at boss intro: "보스가 곳간에 닿으면 져요!". Boss HP = `ENEMIES[boss].hp × TUNING.bossHpMul[ch] × difficulty` (NO per-wave growth). Boss summons are normal enemies of the boss's wave and remain after the boss dies. Boss HP thresholds are one-shot flags (process every crossed threshold in order in one tick; flight is permanent).
5. **Build** is atomic on acceptance: money deducted, tower created at Lv1 immediately (`buildT = 0` drives the pop animation). No pending build state.
6. **Payment.** Money is an integer. `tower.invested` = acorns in completed levels; `plot.paid` = acorns toward the next level (+ fractional `payCarry`). Arming: after the hero stands still (speed < 0.3) on a built tower's pad for 0.8 s (`hero.armT`), payment flows at max(price × 1.2, 80)/s using a fractional carry; whole acorns move. Price = `round(levelCost × upgradeCost multiplier)` evaluated each tick; when `paid ≥ price` the level completes and any excess returns to the wallet. At Lv3 without a branch nothing flows until `branch`. Sell refund = `floor(0.7 × (invested + paid))`; paid and carry clear atomically.
7. **Projectiles** carry their full payload at fire time (dmg after buffs/perks, dtype, crit already rolled, splash, knock, effects, family, owner). Selling/upgrading the owner never changes or cancels a projectile in flight (stats credit dropped if the owner is gone). Homing kinds retarget to the nearest valid enemy within 3 m when the target dies, else fly to the last point and resolve there. Max life 4 s.
8. **Targeting.** `first` = smallest remaining route distance to the barn (label "곳간에 가까운"); ties → lower id. Primary targets must be targetable (flying only by air-capable attacks; hidden only when revealed). Secondary hits: ground splash (cannon family, fountain pulses, jet pierce) hits ground enemies in radius including hidden, never flying; chains may jump to flying and hidden; ult and plague hit everything in radius. A target that hides after launch is still hit.
9. **Damage pipeline.** base (buffs & perks) → crit (×2) → vulnerability sum (mark, shatter, wet+elec, bossHunter) → rolling multiplier → armor: `armorEff = max(0, armor − shred) × (1 − armorPierce)`; phys/frost `max(0.2×d, d − armorEff)`, blast `max(0.4×d, d − 0.5×armorEff)`, pierce/elec/poison/beam ignore armor → round to 0.1. Bee/hornet stings are `poison` dtype. Ult, chainPop, shrapnel are `blast`. Damage that counts for stats and ult charge is effective damage capped at the enemy's remaining hp.
10. **Status composition.** Slow: strongest only, cap 0.7. Freeze/stun: refresh to max(remaining, new). Bosses: freeze → 60% slow for that duration; stun × 0.2; knock × 0.2. After a knock, the enemy is knock-immune for 0.5 s; `d` never < 0. Poison: one pool per enemy `{ stacks, dps (max of sources), shred (max of sources), t (refresh 4 s) }`, kill credit to the last applier. Healing: an enemy is healed only by the strongest ladybug in range, never by itself; clamp at max hp.
11. **Wake.** `stunned` and `disabled` are independent timers. Hero within 2.2 m of a tower clears `stunned` instantly; `disabled` clears after 0.3 s accumulated in `tower.wakeDwell` (resets when the hero leaves). Stunned/disabled towers do not attack or buff; trees still pay.
12. **Coins.** One coin has one owner per tick in the order magnet → theft → expiry. Magnet coins are immune to theft/expiry and are credited on arrival or after 1.5 s of flight. Thieves take only `rest` coins: a raccoon pouch holds up to 12 coins (any value); crow king unlimited; on death the pouch value × 1.5 drops (no other multipliers re-applied). Expiry at age 20 s credits half value via a fractional carry. Drop value = round(base × growth × difficulty × coinMul × perk) ≥ 1, split into integer pieces that sum exactly. When more than 400 coins exist, new drops spawn as one coin carrying the whole value. On `chapterClear` every coin on the ground is vacuumed to the wallet at full value (`vacuumed`).
13. **XP and perks.** XP from `ENEMIES[*].xp` (not scaled). `xpNext(L) = round(xpBase × xpGrowth^(L−1))`. Level-ups queue in `perks.pending`; entering `perk` stores `suspended`; each offer has a new `offerId`; picking resumes the next offer or the suspended phase. Offers sample unique cards (rarity 60/30/10 → weight ×3 for owned families, only unlocked families, under `max`); fewer than 3 eligible → offer fewer; none → a fallback card `acornBag` (instant 100 × chapter). Rerolls: 1 per chapter.
14. **Ultimate.** Charge = effective damage by towers and hero (not the ult itself) ÷ (`TUNING.ultCost` × hpMul of `latest`). No charging while casting (1.6 s). Overflow discarded.
15. **Trees and markets.** At each wave start (after the checkpoint) every tree pays once: piles at its base (goldtree 20% golden pieces), markets pay directly. Wave clear bonus × (1 + waveBonus perks + the two strongest market bonuses).
16. **Chapter transition.** `nextChapter`: barn hp → max, rerolls → 1, tower statuses cleared, field cleared (coins were vacuumed at clear), `gift` added, money/towers/perks/hero level/xp/ult/plot paid carried. Chapter 5 clear → `victory` directly (no chapterClear card).
17. **Opening.** New game: chapter 1 `chapterIntro` 3 s (skippable) shows the burrow while wave 1 already spawns (wave 1 starts at intro start), then the camera returns to the hero at `MAP.heroStart` next to plots N5/N6 with a "여기 서서 초소를 세워요" hint. Chapters 2–5: intro 3 s → `build` 25 s → wave.
18. **Endless.** A new run (`mode: 'endless'`) on the whole map: all regions/paths/plots open, all families unlocked, money 2000, barn 100. Wave k (k = 1, 2, …): generated deterministically from the enemy pool (weights grow with k), HP mul = 1.06^(k + 20) × chapterHpMul[4], every 10th wave a boss cycling boar → moleking → crowking → kingbeetle → bear with HP × 1.25^(k/10); `globalIndex = 50 + k`; checkpoint each wave; +10 barn hp (cap max) per boss defeated. `endless.wave` = best wave reached. Guard every growth with `Math.min` so numbers stay finite.
19. **Entity counts.** The sim never drops gameplay entities. Rendering budgets are the view's job (dynamic instance capacity growth).
20. **Footprints.** hero radius 0.35, tower collision radius 1.0, pad radius 0.9 (interaction: hero center within it), pad offset ≥ 2.1 m from the plot center, barn radius 3.2. Validation uses these.

## 14. v3 additions (after the completeness audit, 2026-11-27)

These rules fix confirmed audit findings. They win over anything above that disagrees.

1. **Range semantics.** Every range/radius check against an enemy — tower targeting, hero throw, reveal/detection, lantern fear, fountain pulses, splash and pierce areas, chain jumps, healer radius, crate/ult areas — passes when `distance(center, enemy) ≤ r + enemy.size`. Tower-to-tower buffs (lantern range/damage buff) pass when `distance(plot centers) ≤ r + 1.0`. New ranges: lantern detect 5.4/5.8/6.2 (bell 6.2/7.0, owl 6.2/6.6), fountain pulse 5.0/5.3/5.6 (freeze 5.6/6.0; jet range unchanged), shroom 5.5/5.5/6.0 (storm 6.0/6.5, coil 6.0/6.5). Plot S6 sits at about (4, 8). Validator: every plot is within 5.2 m of a ground lane centerline unless it is an anti-air plot within 4 m of an air lane, and for each family's Lv1 reach (range + 0.5) the majority of the plots open in its unlock chapter cover ≥ 2 m of some lane.
2. **Chapter-start checkpoint.** `nextChapter` (after the gift) captures `checkpoints.chapter` and `checkpoints.wave` (wave pointer = the chapter's first wave) and emits `checkpoint`. Restoring a checkpoint whose pointer is a chapter's first wave resumes in `build` with the chapter's buildTime (chapter 1 resumes with its opening timeline); any other wave checkpoint resumes in `countdown` with `nextIn = 3`.
3. **Command `{ type: 'holdSell', plotId, on }`** (same phases/rejects as `sell`): while on and the hero is on that pad, payment arming is suspended (`hero.armT` held at 0, nothing paid). Cleared by `on: false`, leaving the pad, or `sell`. The UI sends on=true when the sell hold starts and on=false when it is cancelled.
4. **`state.endless.current`** = the endless wave k being played (0 before the first); `state.endless.wave` stays the best reached. The HUD shows `current`.
5. **Event `newElite`** — emitted on the first elite spawn of a run. `ENEMY_INTRO.elite` holds its chip text ("왕관 쓴 정예 · 네 배 튼튼해요 · 도토리도 세 배"); the almanac lists elites.
6. **`enemy.hitT`** is refreshed only by direct hits (projectile, pulse, chain, beam tick, explosion, ult, hero). DoT ticks never refresh it, so poisoned enemies do not strobe.
7. **Butterflies** from one caterpillar get distinct lateral offsets (about ±0.5 m) and ~0.6 m route spacing.
8. **Preview traits** for a path include `'flying'` when the wave sends caterpillars on it.
9. **Crate ult reward** collected during a cast is queued and applied when the cast ends.
10. **todo()**: counter hints name only unlocked families (armored: cannon → +hive (ch3) → +shroom (ch4) → +mirror (ch5)). The coin hint shows only while ≥ 30 acorns' worth of coins have rested on the ground for ≥ 3 s, and every line stays at least 3 s once shown.
11. **Separate save slots.** Story: `acorn-guard-save-v1`; endless: `acorn-guard-endless-v1` (each with its own `-prev`/`-bad`). Title data: `ui.showTitle({ hasSave, saveInfo, endless: { unlocked, save: { wave, difficulty } | null } })`; menu action `{ action: 'endless', difficulty, resume }`. Endless offers the difficulty picker; the title labels an endless save as "끝없는 숲 · 웨이브 N", never as a story chapter.
12. **Multi-tab lease.** Only a tab with a running (non-title) game takes the lease: it writes `acorn-guard-lease` = `{ tab, at }` every 5 s. A tab refuses to save only while another tab's lease is fresher than 15 s; when that lease goes stale it resumes saving (toast once). Title-only tabs never block others.
