# Acorn Guard — 모듈 계약

## 3.0.0 현행 규칙

모듈 간에 상태·명령·사건을 추가할 때는 호출부와 이 계약을 함께 갱신한다. 기존 §1–24는 버전별 API와 과거 결정을 기록한다. 아래 항목이 해당 절의 예시·수치보다 우선한다. [플레이 규칙](GAME.md) · [요구사항 대장](REQUIREMENTS.md)

| 경계 | 3.0.0에서 유지할 계약 |
| --- | --- |
| 지도·웨이브 | 네 굴 N/E/W/S의 적이 세 합류점을 거쳐 북문에 도착한다. 전투 터는 23곳이고 터의 `chapter`는 그 터의 초소 몸체와 발판이 들어가는 첫 숲 구역(`regions`)의 스테이지다. 스테이지 1에 12곳, 2에 7곳, 3에 2곳, 4에 2곳이 열리며 `validate-data`가 이를 검사한다(3.1.4: 가운데 터 `F4`와 `C3`이 더해졌고 터 사이 간격 하한은 4.5m에서 3.5m가 되었다). 21곳이던 3.1.1의 저장은 터 수로 알아보는 옛 판(`legacyBoards`)으로 읽혀 새 두 터가 빈 채 더해진다. 열린 터마다 몇 개든 지을 수 있고 초소·갈래에는 개수 제한(`limit`)이 없다. 공용 구간은 한 번만 그리고 사거리도 한 번만 센다. 비행 여부와 길 ID는 독립이다. |
| 진행·대장 | 20×6(스테이지 1–8은 손 구성, 9–20은 `src/data/late.js`의 규칙), 이야기 120. 끝없는 숲은 스테이지 8의 판·`TUNING`으로 49부터 센다(`ENDLESS.offset` = 스테이지 1–8의 48웨이브, 옛 저장과 같다). `SKILL_CHAPTER`의 honey/rally/ult/logRoll은 1/2/3/4에서 해금한다. 보급·카드·입력·저장 복원도 같은 조건을 쓴다. 대장 던지기 피해(`heroDamage`)는 (6 + 레벨당 1, 레벨 20까지) × `heroScale`이고, `heroScale`은 지금 웨이브의 동물 체력 배율을 1스테이지 첫 웨이브 값으로 나눈 몫(1 이상)이다. 스테이지 9–20에서는 늦은 스테이지의 체력 배율(`hpRatio`: 1 + 0.24d + 0.0133d²)을 그대로 따라 오른다. |
| 역할·짝 | `MATCHUP`(유형×피해 종류)·`ENEMIES[type].resist`(종 단위)·갈래의 `hunt {mul, tags}`('runner'·'rolling'·'healer'도 쓸 수 있고 카드의 6가지 유형 표시는 그대로)가 유형별 유불리를 정한다. 짝은 `SYNERGY`(감전·깨짐)와 벌집 `shred`·뒤집기 `bare`로 `combat.hit`이 계산하고, 짝 덕에 세진 `hit` 사건에는 `syn`(`shock`·`shatter`·`sting`·`flip`)이 붙는다(3.2.0: `sting`·`flip`은 갑옷이 멀쩡했을 때의 같은 한 방과 견줘 반올림한 피해가 실제로 달라질 때만 붙는다. 갑옷을 뚫는 뒤집기 덫의 터짐에는 안 붙는다). 독이 갑옷을 반·전부 깎으면 `status`(`shred`, `cut`) 사건이 나간다. `src/data/synergies.js`는 이 수치로 문장을 만든다. 확인은 `tools/tower-duel.mjs`와 `tests/roles.test.mjs`. |
| 결제·룰렛 | 빈 터에 0.35초 멈추면 선택 카드로 짓는다. 건설에는 개수 한도가 없고 값과 열린 터만 본다. 첫 방문의 Lv1 교환은 같은 권한을 쓴다. Lv3 갈래와 Lv4는 함께 산다. Lv5 구매와 각 유료 별은 확정 성장과 `starRoll` 하나를 낸다(별 5개째·8개째는 영수증에 `awaken: {tier, id, name, text}`가 붙는다: 3.1.5 초소 각성, 아래 §25 초소 각성). 모든 초소는 ★6 이후에도 구매한다. 처음 다섯 별의 값은 Lv5 값의 1.1·1.3·1.55·1.85·2.2배이며 이후에는 직전 정수 가격의 1.25배를 반올림한다. |
| 보정·복귀 | 초소 인스턴스에 일반 결과 연속 횟수, 판에 첫 대박 진행을 둔다. 일반 4연속 뒤 특성, 첫 대박 6회 이내. 지갑·난수·보너스·미확인 결과를 함께 보존한다. |
| 저장·공유 | `RULES_VERSION = 14`(스무 스테이지에서도 그대로: 옛 저장은 모두 읽힌다). 옛 진행은 별도 보관하며 옛 다섯 구간·여덟 구간 전체 시간(`legacyTotal`, `legacyTotal8`)을 새 스무 구간 기록과 분리한다. 구간별 기록은 이어진다. 플레이 규칙의 별 구매와 별도로 저장 입력 검증은 전투·지원 초소당 256개까지 읽는다(`STAR.saveMax`). |

## 1. Stack and conventions

- Plain JavaScript ES modules (no TypeScript). JSDoc typedefs where useful. Node 25 is installed.
- Runtime dependencies are `three@0.186.1`, `postprocessing@6.39.5`, and `n8ao@2.0.1`. Development uses `vite@6.4.5` and `playwright@1.64.1`. Do not add dependencies.
- Vite builds a relative `base: './'` page with deferred view and bot chunks. Ship `assets/` alongside the page. The offline worker precaches the build together.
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
| `src/view/**` | VIEW | Rendering, camera, FX, particles, damage numbers and ★N labels (glyph quads the view draws into the game canvas after the scene; no 2D canvas over the game). |
| `src/ui/**`, `src/style.css` | UI | DOM HUD, ALL DOM labels (prices, recommend band, "!" bubbles), trays, menus, cards, joystick+keyboard, minimap, pins, share links, records/settings/nick storage. |
| `src/audio/**` | AUDIO | Web Audio synthesized SFX + music. |
| `src/sim/bot*.js`, `tools/balance.mjs`, `tests/sim.test.mjs`, `tests/data.test.mjs` | BOT (later) | |
| `src/main.js`, `src/game/**`, `index.html`, `public/**`, `scripts/**`, `tests/smoke.mjs`, `tests/run.mjs` | INTEGRATION (later) | Glue, save/load, crash overlay, test handle. |

Never edit files you do not own. Never edit `package.json`, `vite.config.js`, `package-lock.json`, `docs/`.

## 3. Data schemas (`src/data/`)

### 3.1 `towers.js` (SIM)
```js
export const TOWER_ORDER = ['sling','cannon','tree','trap','fountain','hive','shroom','mirror']; // tray order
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
- Stat keys (document per tower at the top of the file): `dmg, rate, range, minRange, splash, knock, shots, burst:{count,dmg,splash}, pulse, slow, freezeEvery, freezeDur, wet, pierce, bees, sting, poison, poisonMax, shred, chains, jump, stun, beam:{base,mult,rampTime,beams}, traps, pop, surface, bare, hunt:{mul,tags}, yield, direct, waveBonus, crit, armorPierce, goldShare`.

### 3.2 `enemies.js` (SIM)
```js
export const ENEMIES = {
  mouse: { name: '들쥐', hp: 32, speed: 1.7, bite: 2, coin: 4, xp: 3, armor: 0, size: 0.55, traits: [], desc: '…', counter: '…' },
  …, boar: { …, boss: true, ability: { … } }, …
};
// traits: 'fast' | 'swarm' | 'flying' | 'hidden' | 'armored' | 'rolling' | 'healer' | 'transform' | 'thief' | 'event' | 'boss'
```
`xp` is explicit (independent of coin value and its multipliers). `size` = body radius for hits, numbers and art scale.
3.1.6: `soldierAnt` (전투개미: hp 58 ≈ 6.4 ants, armour 3, `armored`, `resist.spring` 0.7; not in `FODDER`, so never story-health capped) debuts in stage 8's `newEnemies`. `ENEMY_INTRO` carries two words that are not species, `elite` and `plated`. `TIERS` has seven rows (3.1.6 adds `silver` and `shadow`); see §25.

### 3.3 `map.js` (CONTENT)
```js
export const MAP = {
  bounds: { minX: -24, maxX: 25, minZ: -32, maxZ: 12 },
  footprint: { hero: 0.35, tower: 1.0, padRadius: 0.9, barn: 3.2 },   // shared collision numbers (SIM uses these)
  barn: { x: 0, z: 0, r: 3.2, doors: { N: [0,-3.6], E: [3.6,0], W: [-3.6,0], S: [0,3.6] } },
  heroStart: [-1.25, -10.25],
  regions: [ { chapter: 1, rect: [minX, minZ, maxX, maxZ] }, … ],
  paths: [ { id: 'N', chapter: 1, air: false, points: [[x,z], …] }, { id: 'E', chapter: 2, air: false, points: [...] }, … ],
  plots: [ { id: 'N1', chapter: 1, x, z, pad: [x,z] }, … ],
  barricades: [ { chapter: 2, x, z, len, yaw } ],
  burrows: [ { pathId: 'N', x, z, yaw } ],
  decor: [ { kind, x, z, yaw, s, chapter?, until? } ],   // chapter: appears from; until: disappears when that chapter opens
  crateSpots: [ { x, z, chapter } ],
};
```

### 3.4 `waves.js` (CONTENT)
```js
export const WAVES = [ /* WAVES[chapter-1][index] */ [ { groups: [ { enemy, count, interval, path, delay, elite, plated? } ], tip } , … ], … ];
```
`plated` (3.1.6, stages 9-20 only) is how many of the file's `count` bodies wear armour; absent where none do. See §25.
까마귀·까마귀 왕·나비는 같은 네 도로 위를 난다. 애벌레 본체는 그 자리에서 변신하고 추가 나비는 해당 굴에서 출현한다.

### 3.5 `chapters.js` (CONTENT)
```js
export const CHAPTERS = [ { id, name, intro, clear, unlock: [...families], newPaths: [...], newEnemies: [...], boss, buildTime, countdown, startMoney /* ch1 only */, gift /* ch2–20 */, bosses /* the finale lineup */, weather /* 'snow' from ch5 */ }, … /* 20 rows: 1–8 hand-written, 9–20 generated by late.js */ ];
```

### 3.6 `perks.js` (CONTENT) — effect protocol (SIM interprets exactly this)
```js
export const PERKS = [ { id, name, desc, rarity: 'common'|'rare'|'epic', max, tags: [...], effect }, … ];
```
Effect shapes (nothing else):
- `{ kind: 'towerStat', family: '<family>'|'all', stat, mul?|add? }` — stats: `rate` (mul), `dmg` (mul), `range` (mul), `splash` (mul), `slow` (add, fraction e.g. 0.08), `bees` (add), `chains` (add), `rampSpeed` (mul: heat ramps faster), `traps` (add: whole leaf traps on the road, v2.1), `yield` (mul), `crit` (add, probability).
- `{ kind: 'heroStat', stat: 'dmg'|'magnet'|'speed'|'auraR'|'cheer'|'ultCharge', mul?|add? }` (`cheer` add = extra attack-speed fraction).
- `{ kind: 'eco', stat: 'waveBonus'|'upgradeCost'|'coinValue'|'goldChance', mul?|add? }`.
- `{ kind: 'special', key: 'wetShock'|'shatter'|'plague'|'shrapnel'|'mark'|'chainPop'|'bossHunter'|'doubleShot' }`.
- `{ kind: 'instant', money, perChapter: true }` (money × current chapter).
- `{ kind: 'multi', effects: [ … ] }` (e.g. goldenAcorn = instant + eco coinValue).
Stacking: for each (target, stat) the sim recomputes from immutable base stats: `final = base × (1 + Σ(mul−1)) + Σadd` (percent bonuses add, never compound). Caps: crit ≤ 0.6, goldChance ≤ 0.5, doubleShot ≤ 0.5, upgradeCost multiplier ≥ 0.6, slow ≤ 0.7. Special magnitudes per stack: wetShock +0.5 elec vs wet (base 0.4), shatter +0.3 damage taken while frozen, plague 2 poison stacks in 2 m on death of a poisoned enemy, shrapnel 3 shards × 30% dmg (more stacks: +1 shard), mark +15% for 3 s, chainPop 8% chance, bossHunter +25% boss damage, doubleShot 15%. Family perks (e.g. `sling`) apply to that family's branches too.

### 3.7 `text.js` (CONTENT) — exports exactly `STORY`, `ENEMY_INTRO`, `TIPS`, `HOWTO`.
- `STORY = { tagline, chapters: [{ intro, clear }…5], finale: [lines…], lost, bossRule }`
- `ENEMY_INTRO = { [enemyId]: '두더지 · 땅속으로 오다가 다 함께 고개를 내밀어요 · …', … }` (bosses too)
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
- `sim.buildOptions(plotId)` → `[{ family, name, role, cost, affordable, locked, air, traps, armorGood }]` in `TOWER_ORDER` (`traps`: the Lv1 leaf trap stock on this plot, 0 for other families).
- `sim.recommendPlotId()` → plot id or null. `sim.todo()` → up to 2 Korean lines.
- World labels use `sim.towerTag(towerId)` for level, family, branchPending, DPS, next-level DPS gain or harvest, and payment/star costs. `sim.buildPerHundred(plotId,family)` gives the same Lv1 DPS per 100 acorns as the full build card.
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
               hitT /*s since last hit, 99 if never*/, hitX, hitZ, pouch /*value*/, ability, abilityT, pathId, d, spawnT,
               bare /*v2.1: s its armour still counts 0 after a flip trap*/ } ],
  towers: [ { id, plotId, type /*family*/, level, branch, branchId, x, z, yaw, targetId, fireT,
              beams: [{ targetId, heat }], stunned, disabled, wakeDwell, cheered, overdrive,
              range, targetMode: 'first'|'strong'|'close'|'last', dmgDealt, kills, invested, buildT /*s since built/upgraded*/ } ],
  plots: [ { id, chapter, x, z, padX, padZ, towerId, paid, open } ],
  projectiles: [ { id, kind, x, y, z, vx, vy, vz, targetId, owner } ],
  traps: [ { id, owner /*towerId*/, pathId, d /*route distance*/, x, z, armT /*s until it can pop*/ } ],   // v2.1 leaf traps, never saved
  coins: [ { id, x, y, z, value, golden, age, state: 'air'|'rest'|'magnet' } ],
  crates: [ { id, x, y, z, ttl, landed } ],
  buffs: { dmg, rate, range, cheap },   // 3.0.9 the supply slot's run-wide buffs (checkpointed; see §22)
  perks: { owned: [{ id, stacks }], offer: null | { id /*offerId*/, cards: [{ id, name, desc, rarity }] }, pending, rerolls },
  unlocked: [family…], openPaths: [pathId…],
  stats: { kills, leaks, collected, autoCollected, stolen, dmgDealt, combo, bestCombo, chapterTimes: [s…], chapterStats: {…}, picks: [perkId…] },
  endless: { wave },
}
```
Arrays keep a stable order (order-preserving compaction, not swap-remove); match by `id` anyway. Ids are unique per run and continue from the checkpoint after a restore.

Projectile `kind`: `'pinecone'` (hero & sling Lv1–3), `'rapid'`, `'sniper'`, `'chestnut'`, `'mortar'`, `'spike'`, `'jet'`, `'bee'`, `'hornet'`, `'ultCone'`. Leaf traps are not projectiles: they live in `state.traps` and announce themselves with `trapLay`/`trapPop`.

## 6. Events (`sim.drainEvents()`)

Every event has `type`. Positions are world meters. Order inside a batch = order of occurrence.

| type | fields |
| --- | --- |
| `reset` | `gen, reason ('retry'|'load'|'start')` — first event after (re)creation/restore; consumers drop all transient FX/labels/sound tails and resync from state |
| `checkpoint` | `kind ('wave'|'chapter')` |
| `chapterStart` | `chapter, newPaths, unlocked, gift` |
| `phase` | `phase, prev` |
| `waveStart` | `globalIndex, index, chapter, boss, called` (v2.1: `paths`, `crunch` ('pack'|'pincer'|null), `packs` [{enemy, path, count}], §23) |
| `waveSpawned` | `globalIndex` |
| `waveClear` | `globalIndex, bonus` |
| `callEarly` | `globalIndex, bonus` |
| `spawn` | `id, enemy, x, z, elite, boss, origin ('scheduled'|'summon'|'transform'|'event', §20.D D22)`; a frost fox's look-alike (3.1.7, §27): `boss: false, decoy: true, origin: 'decoy'`; 3.1.8 (§28): `affix` (a crowned elite's 정예 특성 id) and `wanted: true` only when set, `origin: 'ambush'` for an ambush body and `'split'` for a 분열 litter |
| `newEnemy` | `enemy` |
| `ambushWarn` | 3.1.8 (§28): AMBUSH.warn s before an ambush burst: `wave, pathId, in (s until the burst), count, enemy` |
| `ambush` | 3.1.8: the burst begins (its first body leaves the burrow this tick): `wave, pathId, count, enemy` |
| `wantedKill` | 3.1.8: a wanted elite fell before its escape distance: `id, x, z, amount` (the acorn rain; skills readied) |
| `wantedLost` | 3.1.8: a wanted elite passed its escape distance (told once): `id, x, z` |
| `split` | 3.1.8: a 분열 elite died and its litter was spawned: `id, x, z, count` (each also emits `spawn`, `origin: 'split'`) |
| `shot` | `owner ('hero'|towerId), family, branchId, kind, x, y, z, tx, ty, tz, targetId` |
| `hit` | `id, dmg, dtype, crit, blocked, resist, x, y, z, big, by ('tower'|'hero'|'ult'|'pop'; hero throws and honey are 'hero')`, and `syn` ('shock'\|'shatter'\|'sting'\|'flip') when a pairing changed this hit's damage. `blocked` (3.2.0): armour took at least `STATUS.blockMark` (15 %) of the hit (it was any amount); `resist`: the matchup left ≤ `STATUS.resistMark` (0.5). A crit keeps its `syn` (the number says both) |
| `dot` | `id, dmg, dtype` (per enemy per 0.25 s; the ember patch's tick every 0.5 s has `dtype: 'blast'`, which the view sums per patch into one "불씨 N" number and sounds as a crackle, the venom's `poison` is the green number and the drip) |
| `heal` | `id, amount` |
| `status` | `id, status ('frozen'|'stun'|'wet'|'revealed'|'rolling'|'shellBreak'|'enrage'|'burrow'|'surface'|'fly'|'bare'), on` (v2.1: moles emit `burrow`/`surface` on the shared beat; `bare` on/off around a flip) |
| `explode` | `x, z, r, kind ('chestnut'|'mortar'|'spike'|'ult'|'pop'|'shrapnel'|'bossSlam'), power (0..1)` |
| `chain` | `points: [[x,y,z]…], kind ('shroom'|'storm'|'coil')`, `shock`, and (3.1.5) `awake` (the tier of an awakened storm/coil tower; the first point is in the sky for a 낙뢰 strike) |
| `pulse` | `towerId, x, z, r, kind ('fountain'|'freeze')` |
| `trapLay` | `towerId, id, x, z, tx, tz` — a leaf trap tower flicked trap `id` from (x, z) onto the road at (tx, tz) (v2.1) |
| `trapPop` | `id, towerId, x, z, ids, rearm` — trap `id` popped under the animals `ids`; `rearm` when the double-shot card springs it again (v2.1). 3.1.5: `giant` (the radius, a giant trap of an awakened flip) and `mine` (an awakened carpet armed it again) appear only when true |
| `ability` | 3.1.5 an awakened tower's ability firing: `id` ('vital'\|'shower'\|'ember'\|'chainSpike'\|'iceField'\|'tsunami'\|'legion'\|'lethal'\|'bolt'\|'focus'\|'rainbow'), `towerId`, `x, z`, plus what the cue needs (`tx, tz, ex, ez, ids, r, t, n, stack, gen`). The traps' ('giantTrap', 'minefield') and the coil's ('overcharge') cues ride on `trapPop`/`chain` instead |
| `knock` | `id, dist` |
| `kill` | `id, enemy, x, y, z, elite, boss, value, by ('hero'|'tower'|'ult'|'dot'|'pop'), towerId`; a look-alike (§27): `boss: false, decoy: true, value: 0` |
| `transform` | `fromId, toIds, enemy` |
| `leak` | `id, enemy, bite, hp` |
| `bossStunWarn` | `id, x, z, r, remaining`. The marked circle stays in place until the stun lands after 1.5 s. |
| `bossLeak` | `id, enemy, bite, lost`. A fatal contact is followed by `lost`. |
| `coinSpawn` | `ids, x, z, value` |
| `coinPick` | `value, x, z, golden, streak` |
| `coinAuto` | `value` |
| `coinSteal` | `thiefId, value, count` |
| `pay` | `plotId, amount, progress` |
| `build` | `plotId, towerId, family` |
| `upgrade` | `plotId, towerId, level, branch, branchId` |
| `sell` | `plotId, refund` |
| `targetMode` | `towerId, mode` |
| `stun` | `towerIds, dur, by` (`by`: the boss id; the view and the UI turn it into a boss type with the `spawn` events, `view/disable-looks.js`) |
| `disable` | `towerId, dur, by` (same) |
| `wake` | `towerId, what ('stun'|'disable')` |
| `bossAbility` | `id, ability ('intro'|'roar'|'charge'|'burrow'|'surface'|'dig'|'swoop'|'summon'|'shell'|'takeoff'|'slam'|'enrage'; 3.1.7: 'acid'|'call'|'crouch'|'blink'|'freeze'|'clone'|'dark'|'hunt'|'curl'|'thorns'|'rain'), x, z, r` |
| `bossDarkWarn` | 3.1.7 (§27): the owl's dark circle begins: `id, x, z, r, remaining (the warning), dur (how long it lasts)` |
| `blink` | 3.1.7: the frost fox lands: `id, fromX, fromZ, x, z` |
| `queenCall` | 3.1.7: the ant king's call at half health: `by, enemy, count, pathIds` |
| `clone` | 3.1.7: the frost fox's look-alikes appear: `by, count` (each also emits `spawn` with `decoy`) |
| `decoyGone` | 3.1.7: a look-alike reached the door: `id, x, z` (no bite, no `leak`) |
| `levelUp` | `level` |
| `perkOffer` | `offerId, cards` |
| `perkPick` | `id` |
| `ultReady` | — |
| `ult` | `x, z, r` |
| `crateDrop` | `id, x, z, ttl` |
| `crateRoll` | `id, result ('acorns'|'dmg'|'rate'|'range'|'cheap'|'fever'|'ult'|'jackpot'), tier ('normal'|'big'|'jackpot'), reel, prizes [{ kind, amount }]` (3.0.9) |
| `crateOpen` | `id, reward (= result), tier, amount` |
| `crateExpire` | `id, x, z` (a crate left unopened) |
| `toad` | `id` |
| `chapterClear` | `chapter, time, stats, vacuumed` |
| `lost` | `chapter, globalIndex, reason ('barn'|'boss')` |
| `victory` | `stats` |
| `barnLow` | `hp` |
| `combo` | `count` (at 10, 25, 50, 100, 200) |
| `reject` | `cmd, reason` (when a command was rejected — UI shows the right toast) |
| `rush` | `id` — once, when an animal starts its barn rush (§20.5) |
| `honey` | `x, z, r, hits, boss, effective` (§20.16, D11) |
| `heroEvolve` | `stage` (1–4, §20.17). 3.1.3: the view bursts stars and the hero pops its new look (§8); the UI has no case of its own for it: the `levelUp` of that level picks it (the evolution whose `evolveAt` level it is) and makes its toast, the new look as the title and the level's gain on the second line (`src/ui/hero-looks.js`) |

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
export function makeBoss(type): Rig;                                  // boar, moleking, crowking, kingbeetle, bear, antking, frostfox, owl, hedgeking
export function makeTower(family, level, branch /*null|'A'|'B'*/): Rig;
export function makeBarn(): Rig;
export function makePad(): Rig;
export function makePlotBase(): THREE.Object3D;
export function makeProp(kind, variant): THREE.Object3D | Rig;
export function makeProjectileGeometry(kind): BufferGeometry;          // §5 kinds + 'acornCoin', 'goldCoin'
export function makeCrate(): Rig;
```
`Rig = { root: THREE.Group, parts: { [name]: THREE.Object3D }, update(dt, params) }`.
- **Hero looks (3.1.3).** `heroStage` (0–4, `s.hero.stage`: hero levels 1, 5, 10, 15, 20), `winter` (snow weather: `snowing(s)` in `view/weather.js`, stages 5+ and the endless forest), `snowCap` (the last stage, `isFinal(s.chapter)`) and `fever` are optional and default to the plain level 1 hero. The hero is still one skinned mesh on the shared enamel material (draw calls unchanged); the looks are parts on extra joints (`scarfBlue`, `scarfRed`, `scarfRedTail`, `medal`, `plate`, `crest`, `cape`, `capeHem`, `crown`, `snowCap`, `muffL`, `muffR`, `tipGlow`) that `update` shows or hides by joint scale (1 / 0, a hidden joint collapses its vertices), writing scalars only. A stage reached while the hero is on show (`heroStage` rises) pops its parts in (0 → 1 with a small overshoot, 0.55 s), raises both arms for 1.3 s and hops once; a rig that first sees a stage (a loaded game) just shows it. `parts.tipGlow` scales 0 → 1 with the fever (and a slow twinkle at stage 4), so the view reads `parts.tipGlow.scale.x` for its halo. Param names are unique to the hero because `Village.params` is one object shared by every rig.
- Draw-call budget: tower rig ≤ 3 meshes (merged static body, head, optional emissive/transparent), boss ≤ 5, hero ≤ 6, barn ≤ 6. Enemies are instanced by the view.
- `makeHero().update(dt, { speed, throwT, cheering, onPad, t, heroStage, winter, snowCap, fever })`, `makeTower().update(dt, { yaw, fireT, active, stunned, disabled, heat, t })` (must expose `parts.head`, `parts.muzzle`), (3.1.2: a stopped tower only wobbles (`stunned`) or leans and sinks (`disabled`) in the rig; its icons, ring, glow and mound or ice are the view's, `view/disable-marks.js`), `makeBoss().update(dt, { speed, ability, abilityT, hpFrac, flying, hitT, t })`, `makeBarn().update(dt, { hpFrac, hitT, t })`.

## 9. View API (`src/view/index.js`)

```js
const view = createView(canvas, { mobile, quality: 'auto'|'high'|'low', reducedMotion });
view.handle(initialEvents); view.init(state); await view.warmup(); // first run, under the loading cover
view.handle(events); view.update(state, dt, realDt, frameTime); view.render(); view.resize(w, h);
view.worldToScreen(x, y, z) → { x, y, onScreen };   // CSS px
view.setOverview(on); view.setSettings({ shake, flash, quality }); view.timeScale(); view.dispose();
```
On a `reset` event (or `state.gen` change) the view rebuilds dynamic objects from state and clears all transient FX. The view draws no text labels except damage numbers.

## 10. UI API (`src/ui/index.js`)

```js
const ui = createUI(document.getElementById('ui'), {
  onCommand(cmd),          // { type, … } exactly as §7
  onOverview(on),
  onSettings(settings),    // { sound, music, shake, flash, vibrate, quality, pace (1, or 2 in admin mode), admin, nick }
  onMenu(m),               // { action: 'newGame', difficulty } | { action: 'continue' } | { action: 'endless' } | { action: 'restart' } | { action: 'pause' } | { action: 'resume' } | { action: 'title' } | { action: 'share' }
  getSim(), worldToScreen(x, y, z),
});
ui.move;                   // { x, z } (cleared to 0 on modal open, pause, blur, visibility hidden, retry, title)
ui.update(state, dt); ui.handle(events);
ui.showTitle({ hasSave, saveInfo: { chapter, waveIndex, difficulty } | null, endlessUnlocked });
ui.hideTitle(); ui.setPaused(on); ui.toast(text); ui.setLogo(url /* optional image for the title */);
```

3.0.6 UI contract. `settings.admin` (password `0512`, `ui/share.js` `ADMIN_PASSWORD`) is stored with the other preferences on the device; `PACES` is `[1, 2]` and `paceOf(settings)` is the only pace the loop uses (2 only while `admin` is true; `saveSetting` and `loadSettings` fall a saved 1.5 or 2 back to 1 without it). The HUD speed button (G) and the settings speed row exist only in admin mode. The HUD's 초소 설명 button (`.ag-guide-btn`, key H) asks the UI to `menu({action:'pause'})` and shows the `towers` screen (`screens.towerGuide('run')`); its close, Esc, P or H sends `menu({action:'resume'})`. Opened from the pause menu (`towerGuide('pause')`, H there) it returns to that menu instead. It is refused while a briefing, card pick, loss or result screen is up. Its body (`towerBook`) reads `TOWERS`, `roles()` and `SYNERGIES` (`src/data/synergies.js`) and dims families the run has not unlocked (`state.unlocked`). The briefing's site line (`siteLine`) and its advice line read `state.plots[].open`, never a fixed count per stage.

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
8. **Targeting.** `first` = smallest remaining route distance to the barn (label "곳간에 가까운"); ties → lower id. Primary targets must be targetable (flying only by air-capable attacks; hidden only when revealed). Secondary hits: ground splash (cannon family, fountain pulses, jet pierce) hits ground enemies in radius including hidden, never flying; chains may jump to flying and hidden; ult and plague hit everything in radius. A target that hides after launch is still hit. v2.1: a leaf trap pop is not area damage — it hits a hidden animal in full and throws a mole above ground (a burrowed boss is only revealed, §22).
9. **Damage pipeline.** base (buffs & perks) → crit (×2) → vulnerability sum (mark, shatter, wet+elec, bossHunter) → rolling multiplier → armor: `armorEff = max(0, armor − shred) × (1 − armorPierce)`; phys/frost `max(0.2×d, d − armorEff)`, blast `max(0.4×d, d − 0.5×armorEff)`, pierce/elec/poison/beam ignore armor → round to 0.1. Bee/hornet stings are `poison` dtype. Ult, chainPop, shrapnel are `blast`. Damage that counts for stats and ult charge is effective damage capped at the enemy's remaining hp.
10. **Status composition.** Slow: strongest only, cap 0.7. Freeze/stun: refresh to max(remaining, new). Bosses: freeze → 60% slow for that duration; stun × 0.2; knock × 0.2. After a knock, the enemy is knock-immune for 0.5 s; `d` never < 0. Poison: one pool per enemy `{ stacks, dps (max of sources), shred (max of sources), t (refresh 4 s) }`, kill credit to the last applier. Healing: an enemy is healed only by the strongest ladybug in range, never by itself; clamp at max hp.
11. **Wake.** `stunned` and `disabled` are independent timers. Hero within 2.2 m of a tower clears `stunned` instantly; `disabled` clears after 0.3 s accumulated in `tower.wakeDwell` (resets when the hero leaves). Stunned/disabled towers do not attack or buff; trees still pay.
11a. **Disable looks (3.1.2, view only).** Every boss that stops towers has a row in `DISABLE_LOOK` (`src/view/disable-looks.js`: `stun`, `bury` and for the owl `dark`; colour, icon, label, what the player does), nine bosses (the four of 3.1.7 included). A new boss in `ENEMIES` needs a row (`tests/disable.test.mjs` fails without). The sim carries nothing for it: the stun circle (`hud.stunWarnings`), the marked towers (`hud.burial.towerIds`) and the events above name the boss (`by`, or the `s.bosses` entry holding the warning) and the view resolves its type. A `DisableBook` per consumer (view, UI) keeps `{look, dur}` per tower from the events and drops it when the tower's own `stunned`/`disabled` reaches 0; a state without an event (a forced state, a restore) wears the boar's orange. The bear sits (`bearSits`) only on the last story stage's victory; anywhere else it dies like the other bosses and a leftover seat goes on `chapterStart`.
12. **Coins.** One coin has one owner per tick in the order magnet → theft → expiry. Magnet coins are immune to theft/expiry and are credited on arrival or after 1.5 s of flight. Thieves take only `rest` coins: a raccoon pouch holds up to 12 coins (any value); crow king unlimited; on death the pouch value × 1.5 drops (no other multipliers re-applied). Expiry at age 20 s credits half value via a fractional carry. Drop value = round(base × growth × difficulty × coinMul × perk) ≥ 1, split into integer pieces that sum exactly. When more than 400 coins exist, new drops spawn as one coin carrying the whole value. On `chapterClear` every coin on the ground is vacuumed to the wallet at full value (`vacuumed`).
13. **XP and perks.** XP from `ENEMIES[*].xp` (not scaled). `xpNext(L) = round(xpBase × xpGrowth^(L−1))`. Level-ups queue in `perks.pending`; entering `perk` stores `suspended`; each offer has a new `offerId`; picking resumes the next offer or the suspended phase. Offers sample unique cards (rarity 60/30/10 → weight ×3 for owned families, only unlocked families, under `max`); fewer than 3 eligible → offer fewer; none → a fallback card `acornBag` (instant 100 × chapter). Rerolls: 1 per chapter.
14. **Ultimate.** Charge = effective damage by towers and hero (not the ult itself) ÷ (`TUNING.ultCost` × hpMul of `latest`). No charging while casting (1.6 s). Overflow discarded.
15. **Trees and markets.** At each wave start (after the checkpoint) every tree pays once: piles at its base (goldtree 20% golden pieces), markets pay directly. Wave clear bonus × (1 + waveBonus perks + the two strongest market bonuses).
16. **Chapter transition.** `nextChapter`: barn hp → max, rerolls → 1, tower statuses cleared, field cleared (coins were vacuumed at clear), `gift` added, money/towers/perks/hero level/xp/ult/plot paid carried. Chapter 5 clear → `victory` directly (no chapterClear card).
17. **Opening.** New game: chapter 1 `chapterIntro` 3 s (skippable) shows the burrow while wave 1 already spawns (wave 1 starts at intro start), then the camera returns to the hero at `MAP.heroStart` next to plots N5/N6 with a "여기 서서 초소를 세워요" hint. Chapters 2–5: intro 3 s → `build` 25 s → wave.
18. **Endless.** A new endless run opens the whole map and every tower family with 4000 acorns and 100 barn HP. After the intro, the player has 25 seconds to build before wave 1 and can call it early for the usual build bonus. Wave k (k = 1, 2, …) draws deterministically from the enemy pool with weights growing with k. The HP multiplier is 1.06^(k + 8) × chapterHpMul[4]. Every tenth wave brings a boss cycling boar → moleking → crowking → kingbeetle → bear → antking → frostfox → owl → hedgeking (3.1.7 appended the last four) with HP × 1.25^(k/10). Each wave has `globalIndex = 50 + k` and a checkpoint. Each defeated boss heals 10 barn HP up to its maximum. `endless.wave` tracks the best wave reached. Cap exponential growth to keep numbers finite.
19. **Entity counts.** The sim never drops gameplay entities. Rendering budgets are the view's job (dynamic instance capacity growth).
20. **Footprints.** hero radius 0.35, tower collision radius 1.0, pad radius 0.9 (interaction: hero center within it), pad offset ≥ 2.1 m from the plot center, barn radius 3.2. Validation uses these.

21. **Wave-start replay (rules 8, supersedes §14.2 and §15.5 for committed starts).** Opening checkpoints resume preparation, with `buildLeft` preserving any build time already spent. A checkpoint taken at Ready, call or countdown expiry records `waveStart: { called, bonus }` before payout. Continue and wave retry hold boost, fever, build grace and rain through the extra three-second countdown, then pay the recorded bonus once whether the player calls or waits.

## 14. v3 additions (after the completeness audit, 2026-11-27)

These rules fix confirmed audit findings. They win over anything above that disagrees.

1. **Range semantics.** Every range/radius check against an enemy — tower targeting, hero throw, reveal, leaf trap triggers (r = `TRAP.trigger`, v2.1), fountain pulses, splash and pierce areas, chain jumps, healer radius, crate/ult areas — passes when `distance(center, enemy) ≤ r + enemy.size`. (The lantern's tower-to-tower buffs are gone in v2.1.) New ranges: fountain pulse 5.0/5.3/5.6 (freeze 5.6/6.0; jet range unchanged), shroom 5.5/5.5/6.0 (storm 6.0/6.5, coil 6.0/6.5). Plot S6 sits at about (4, 8). Validator: every plot is within 5.2 m of a ground lane centerline unless it is an anti-air plot within 4 m of an air lane, and for each family's Lv1 reach (range + 0.5) the majority of the plots open in its unlock chapter cover ≥ 2 m of some lane.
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

## 15. v3.1 additions (after the fix verification, 2026-11-28)

1. ~~**Lantern buff reach.**~~ Removed in v2.1 with the lantern (§22).
2. **Boar roar radius is 6.0** (was 4.5; plots sit 5 m from the lane, so 4.5 could never stun).
3. **`buildOptions()[i].covers`** (boolean): false when that family's Lv1 reach from this plot (range + 0.5; fountain: pulse radius; leaf trap: the reach of its trap spots; tree: always true) covers less than 2 m of any lane it can act on (ground-only families ignore air lanes). The build tray shows a "길에 안 닿아요" warning on such cards (still buildable). `recommendPlotId()` never recommends an empty plot where no affordable unlocked family covers a lane.
4. **Chapter-clear checkpoint.** On `chapterClear` for chapters 1–4 (after the coin vacuum) the sim captures `checkpoints.wave` and `checkpoints.chapter` with `cleared: <chapter>` and emits `checkpoint`. Restoring a `cleared` checkpoint performs the `nextChapter` transition immediately (gift once, barn refill, the next chapter's intro/build) and then captures the usual chapter-start checkpoint. The integration's title `saveInfo` for such a save is `{ chapter: cleared + 1, waveIndex: 0 }`.
5. **Endless opening saves.** The initial chapter checkpoint restores the intro and the 25-second build phase. A wave-one checkpoint taken during preparation restores the built towers, wallet and remaining build time. Calling the wave then awards the bonus for that remaining time.
6. **`holdSell` with `on: false`** always succeeds and never emits `reject`.
7. **After `retry`** (wave or chapter) the sim emits a `checkpoint` event so the restored state is persisted immediately.
8. **View:** `view.replayFinale()` restarts the full festival sequence. (The lantern's buff sparkle and rings went with the lantern in v2.1.)
9. **No pause during `victory`.** Esc/P and blur-pause do nothing while phase is `victory` (the festival intro and the victory card own the screen).

## 16. v3.2 additions (after the round-2 verification, 2026-11-28)

1. **Wake on own pad.** A hero standing on a stunned/disabled tower's own pad wakes it (wake distance 2.6 m).
2. ~~**Lantern state fields.**~~ Removed in v2.1: towers no longer carry `detect`, `buffR` or `buffed`.
3. **Cleared-checkpoint restore** emits `chapterStart` and runs `chapterIntro` before `build`, like a normal `nextChapter`.
4. **Save safety.** A tab never overwrites a slot that holds a different run or a further-along checkpoint than the one it last read or wrote; it goes read-only for that slot and says so once. Failed writes are retried. The story save is removed at victory only after the record write succeeded.
5. **Confirmations.** Starting a new story run over an existing story save, starting a new endless run over an existing endless save, and restarting an endless run from the lost card all ask first.

## 17. v1.1 density pass (2026-11-28, after the first playtest: "밀도가 낮다")

Measured before (normal bot): kills/min 42 | 29 | 58 | 70 | 103 per chapter; hits/s 2.5 | 6.5 | 16 | 29 | 41; first kill at ~44 s; idle on-screen motion 0.8 %; no camera shake from cannons and no crits/hit-stop before chapter 4; 234 centre banners per run. Targets after (normal bot, same ~60 min): kills/min ≥ 80 | 80 | 100 | 110 | 130; hits/s ch1 ≥ 6, ch2 ≥ 10; peak concurrent enemies ch1 ≥ 60; first kill ≤ 8 s; purchase gap median ch1 ≤ 20 s, longest ≤ 60 s; level-ups ≈ 5 per chapter; idle motion ≥ 3 %.

1. **Wave groups may set `startD`** (meters along the path, default 0): those animals pop out of the bushes at that point (`spawn` event gets `bush: true`). Wave 1 opens with a small group at `startD` near the hero start so the first kill comes within seconds.
2. **Base crit.** Every damaging tower and the hero have a base crit chance of 6 % (×2, perks add on top). The crit flag and `hit.big` already exist.
3. **Event `multiKill { count, x, z }`** when ≥ 4 kills land within 0.35 s (x,z = centroid); at most one per 0.35 s window.
4. **Ult vs bosses.** Ult cones deal ×0.35 to bosses. `TUNING.ultCost` may be a number or a 5-element array (per chapter); charge uses the current chapter's value.
5. **Wave retry refill.** `retry { from: 'wave' }` restores the checkpoint and then raises barn hp to at least 50 % of max (story only). The lost card says so.
6. **Tuning may change `CHAPTERS[].startMoney` (chapter 1) and `waves.js` counts/intervals/startD** for density, in addition to `tuning.js`.
7. **One difficulty, rising curve (user decision).** The player never chooses or lowers difficulty: the title, endless start, pause settings and lost card have no difficulty controls; the sim's `difficulty` option stays internally `'normal'`; the `difficulty` command is removed from every UI path (the sim may keep accepting it for old tests). Records are a single table (no per-difficulty split); share links keep `d: 'normal'` for format compatibility. Difficulty comes from the curve instead: chapter 1 is dense but forgiving and each chapter is a little harder; target normal-bot chapter-end barn hp ≈ 90 | 80 | 70 | 60 | 50 and lazy-bot losses concentrated in chapters 4–5.
8. **Boss leak rule.** A boss that reaches the barn bites it and runs off (counts as gone for wave clear): boar 19, mole king 26, crow king 22 (15 on its stage 3 debut), king beetle 40. The debut crow flock takes 3.5 HP per ordinary leak. The bear (final boss) still ends the run on contact. Barn hp 0 is a loss as before. Boss intro text follows: chapters 1–4 "보스가 곳간에 닿으면 크게 털려요!", stage 8 "곰이 곳간에 닿으면 져요!".
9. **RULES_VERSION bump** for this pass; earlier playtest saves go to `-bad` (pre-release, acceptable).

## 18. v1.1 speed, luck and a compact map (2026-11-28, playtest: "좀 더 속도감 있게", "랜덤성으로 도파민", "모바일로 하기엔 맵이 초반부터 넓다")

Speed (the balance agent may retune every number here):
1. `HERO.speed` 6 → 7.2, `HERO.magnet` 2.8 → 3.6, coin magnet speed/accel ×1.5.
2. `PAD.dwell` 0.25 → 0.12 s, `PAD.arm` 0.8 → 0.35 s, `PAD.rate` ×1.5 (towers fill faster).
3. **Auto-next wave**: once every spawn of the current wave is out and the field is clear, the next wave starts after 2.5 s automatically and pays the early-call bonus for the countdown it skipped. Chapter-intro countdown 12 → 6 s. The call-early button stays.
4. `TUNING.speedMul` (5 per-chapter enemy speed multipliers, default 1.15).
5. Projectile speeds ×1.3.

Luck (all rolls from the deterministic run rng; checkpoint replay must reproduce them):
6. **Golden toad** (existing `toad`) from wave 2 (`toadFrom` 1), chance 0.45 per non-boss wave, a little faster; its kill emits `jackpot { x, z, amount, tier: 'toad' }`.
7. **Lucky drops**: each kill rolls 3 % for a golden acorn (×8 that kill's coins, tier `gold`) and 0.4 % for a jackpot pouch (×40, tier `mega`); event `jackpot { x, z, amount, tier }`. The coins drop as normal coin items (one item may carry a large value).
8. **Crate roulette** (superseded in 3.0.9 by the supply slot machine, §22): opening a crate used to roll `shower`, `ult`, `fever`, `star`, `xp` or `rain`.
9. **Fever** (`s.fever { gauge 0..1, t }`, persisted in checkpoints): each kill adds 1/40; the gauge decays 0.06/s after 2 s without a kill; when full, 8 s of fever: tower attack rate ×1.4, hero speed ×1.2, kill coins ×2. Events `fever { on: true, dur }` / `fever { on: false }`.
10. **Lucky stars**: every paid tower level-up rolls 20 % (3.0.9; 10 % before): the tower gains a star (+15 % damage, max 3, persisted, kept on branch). Event `luckyUpgrade { towerId, stars }`.
11. **Wave modifiers** from chapter 2: each non-boss wave rolls 30 % for one of `gold` (kill coins ×2), `swarm` (count ×1.5, hp ×0.6), `rush` (speed ×1.3, coins ×1.3); never two modified waves in a row; the next-wave preview knows it; event `waveMod { kind, wave }` at wave start.
12. **Card reroll**: one free reroll per chapter on the level-up cards (command `reroll`; the cards re-emit). Card rarity odds unchanged.

Compact map:
13. The whole map is scaled to about 0.72 around the barn so chapter 1 fits roughly 26 × 42 m and later chapters stay proportionally smaller; plots keep every validator rule (nudge them where needed); on a 390×844 portrait screen the start view shows the barn, the lane and at least two plots. The view (terrain, forest walls, decor, village, camera bounds) follows the map data.
14. RULES_VERSION bumps again (fever and stars are persisted).

## 19. v1.1 strategic depth (2026-11-28, fun audit "depth" lens 4/10, every item confirmed by a second verifier)

The audit found that one cheap build (sling → sniper on every plot) clears all 50 waves with nothing left to buy, new chapter towers are optional, branch choices are blind and several branches are strictly worse.
1. **Branch placement limits** (benchmark: Tower Defense Simulator's per-tower placement limits): a branch may carry `limit`; the sniper branch is limited to 8 towers. Choosing a full branch is rejected (`reject { reason: 'limit' }`); `towerInfo().branchChoice[]` shows `count/limit`.
2. **Lv5 boost (money sink)**: superseded by v3 paid stars. Previously banked overdrive and crate overdrive still expire on the combat clock.
3. **Targeting `strong`** ranks by max hp (ties by id), not current hp.
4. **Hidden enemies** that are not revealed take ×0.5 from splash, chain and beam damage (direct shots need a reveal anyway).
5. **Branch info**: `branchChoice[]` carries range, target count (shots/chains/beams/splash; v2.1 the carpet trap's pop radius counts as splash), air, traps (v2.1, was detect), damage type and dps × targets so the card can show three chips.
6. **Dominated branches**: queen bee splits its bees across enemies in range; water cannon Lv5 slow 0 → 0.3; coil Lv4 splash 0.6 and Lv5 stun 0.8 → 0.5; sniper Lv4 dmg 70 → 100; the sniper loses `detect` (hidden enemies are the lantern's, owl's and hero's job); mirror ramp time 3 → 1.5 s.
7. **Build-then-upgrade guard**: after a build on a pad, auto-pay for upgrading that tower waits 2 s (newcomers lost their money to an instant upgrade).
8. **Endless**: `ENDLESS.hpOffset` 20 → 8, starting money 2000 → 4000, and a 25 s build phase before endless wave 1 (supersedes the earlier "same opening" rule).
9. **Signature mechanics that never fired**: boar roar radius 6 → 9 m, crow king swoop radius 8 → 14 m; the hero-damage card leaves the offer pool from chapter 3.
10. **Ult damage** scales with the current wave's hp multiplier (it stays ×0.35 on bosses).
11. **Todo hints** skip "build anti-air/detection" when the previewed lane is already covered (`c.coverage`).
Balance (data) follow-ups go to the balance pass: boss spawn delays (~25 s ch1, ~40 s ch2–5, bear ~30 s), wave 48 beetle count, XP curve (~6 level-ups per chapter), chapter 2 danger, coin age.

## 20. v1.2 counters, threat and scarcity (2026-11-28, playtest: "너무 쉽다", "대포 하나만 키워도 1장이 다 깨진다", "몬스터가 위협적이지 않다", "공격 무기가 대포만 하면 되나? 설계가 애매하다", "강화 구조가 직관적이지 않다", "하나를 키울지 여러 개를 지을지 구분이 안 된다", "도토리 나무 가성비?", "겨냥 앞/뒤가 뭔지 모르겠다")

Design goal: every wave mixes at least two threats that need different towers; no single family (and no single tower) clears any chapter; leaks hurt; money is scarce enough that each purchase is a choice; upgrading versus building wide is a readable trade-off.

Counters (enforced by rules, shown on cards):
1. **Role table** in `src/data/towers.js`: each family gets `strong` and `weak` tag lists from {swarm, fast, armored, flying, hidden, tank} — sling strong [fast, flying, tank] weak [armored, swarm]; cannon strong [swarm, armored] weak [fast, flying, hidden]; fountain strong [fast] (support: slow) weak [tank]; trap (v2.1, replaces the lantern) strong [hidden, fast] weak [swarm, flying]; hive strong [armored, flying] weak [swarm]; shroom strong [swarm, armored] weak [tank]; mirror strong [tank, flying] weak [swarm]; tree economy. Enemies already carry traits; `fast` is any speed ≥ 2.8 m/s after chapter speed (weasel, rolling hedgehog, rushing animals), `tank` = elites and bosses.
2. **Cannon shells do not lead**: they lob to where the target stood when fired, with a flight time of about 0.6–0.8 s (lower `FLIGHT.speed.chestnut`, keep mortar slower still). Dense columns still get hit; a lone fast animal is usually out of the blast when it lands. Splash cannot hit flying or unrevealed hidden enemies (already true / §19.4).
3. **Weasels are the chapter 1 sling test**: fast and numerous enough that a cannon-only defence leaks them.

Threat:
4. **Bites matter again** (balance sets the values): small animals bite 1–2, so a leaking column visibly empties the barn.
5. **Barn rush**: an animal within 10 m of the barn along its path runs ×1.3 (`rush: true` on its state; event `rush { id }` once). Bosses are exempt.
6. **Champions early**: from wave 4 on, normal waves may carry 1–2 crowned elites (×4 hp, ×1.5 bite, `tank`), rolled deterministically like wave modifiers (balance sets the rate per chapter).
7. **Ult vs bosses is capped**: one barrage removes at most 15 % of a boss's max hp in total (sum over its cones), on top of §17.4's ×0.35.

Scarcity:
8. **Fever no longer doubles coins** (`FEVER.coins` 1; keep the attack-rate and speed buffs), cannot refill while active, and needs `FEVER.kills[chapter]` kills (per-chapter array) so it is up about 10–20 % of play.
9. Lucky drops become rare and loud (balance: mega ≈ 0.4 % × 40, gold smaller), crate coin rewards scale down; the economy target is a chapter-end wallet ≤ ~3k and purchases until the chapter ends.
10. **Acorn tree** yield scales with the chapter's coin scale (`TUNING.coinMul` relative to chapter 1) so it stays worth building; `towerInfo()` reports `yieldPerWave` and `paybackWaves` for an unbuilt or next-level tree.

Readable upgrades:
11. **Rising upgrade efficiency** (data): damage per acorn rises with level — roughly Lv2 1.05×, Lv3 1.1×, Lv4 1.2×, Lv5 1.35× of Lv1 for every attacking family/branch (balance tunes exact numbers). Building wide buys coverage (more lane segments, more roles); upgrading buys efficiency, range and the branch skill.
12. `towerInfo()` gains `next { dps, dpsGain, range, rangeGain, perHundred }` and `perHundred` for the current level (damage per second per 100 acorns invested), and `buildOptions()` gains `perHundred` and `strong`/`weak` for each card, so the UI can say "강화 240 · 초당 피해 +56%" and compare with a new build.
13. **Targeting modes** keep their ids; the UI names them by meaning: first "곳간 앞 적", last "막 들어온 적", strong "체력 큰 적", close "초소 곁 적", with a one-line description on change.

14. **Defence cards are explained**: the card panel says they last until the end of the run (they carry across chapters; common/rare stack to 3, epic 1); each card shows owned stacks ("가진 것 1/3 → 2/3"); the pause menu gets a "내 카드" list with each owned card, its stacks and the combined effect (e.g. 새총 연사 ×2 = +44 %). The sim already exposes `s.perks.owned`; add a pure helper that returns the combined effect per owned card.

Hero as a controller (playtest: "대장 데미지가 너무 약하다", then "대장은 데미지보단 느려지게 한다든가 그런 스킬류가 나은 것 같다"; measured hero damage share 11 % in chapter 1 → 1 % in chapter 5). Towers deal the damage; the hero slows, holds and supports:
15. **Staggering throws**: every hero hit slows the target by 15 % for 1.5 s (non-stacking, refreshes; bosses take half the slow). Hero damage scales mildly with chapter (about ×1.4 per chapter) so the hero still clears stragglers.
16. **Active skill "끈끈이 꿀단지"** (command `honey`, keyboard F / a HUD button next to the ult): drops a honey pool centred on the densest enemy group within 6 m of the hero (or at the hero if none): enemies inside 3.5 m are slowed 50 % for 4 s while in or after leaving it (flying enemies included — wet wings), light damage (hero damage × 1). Cooldown 10 s (`s.hero.honeyCd`, persisted); event `honey { x, z, r, hits }`. Bots use it on boss lanes and when ≥ 4 enemies are within reach of the barn.
17. **Controller evolutions** at hero levels 5, 10, 15 and 20 (automatic, permanent for the run; `s.hero.stage` persisted; event `heroEvolve { stage }`): throws slow 25 % → throws hit two enemies → throws make elites and bosses flinch (0.4 s stop, 4 s per-target cooldown) → honey pool radius 4.5 m and 6 s.
18. **Hero cards** stay in the offer pool for the whole run (remove `lastOfferChapter` on `heroDmg`), plus "넓은 꿀단지" (honey radius +25 %, max 2), "재빠른 꿀단지" (honey cooldown −20 %, max 2) and "큰 응원" stays.

Opening (playtest: "시작하자마자 몬스터가 굴에서 안 나오고 이상한 데서 시작해서 타워를 이상한 데 설치하게 유도된다"):
19. **Every story animal leaves its burrow**: remove every `startD` from story waves (the opener and any other); the bush-spawn path stays only for event/endless use if still needed, otherwise remove it. The chapter 1 intro tour pans from the north burrow along the lane to the barn before control starts.
20. **The first recommendation is a good plot**: the recommended first build is the open plot whose tower would cover the most lane length (range including body radius), ties broken toward the middle of the lane; the hero starts within ~4 m of its pad. The first mice reach that plot's range about 14–20 s after control starts with the extended sling, so the player builds first and sees the first kills next to their tower.

Acceptance (tools/strategy-probe.mjs + tools/fun-metrics.mjs): first kill in chapter 1 within 25 s by a tower or the hero near the recommended plot; no story spawn away from a burrow; cannon-only and single-tower defences fail chapter 1; every mono-family build (what is unlocked) fails by the chapter after its unlock; the mixed normal bot clears every chapter with barn ≈ 80/70/60/50/40 % (±15); hint-follower newcomers clear chapter 1 first try in ≥ 4/5 seeds and chapter 2 in ≥ 3/5; fever up 10–20 %; chapter-end wallet ≤ 3k for chapters 1–4; last purchase within 90 s of each chapter's end; normal-bot bosses die at 60–95 % of their path (boar, mole king, bear) and the crow king and king beetle are killed in ≥ 50 % of normal runs; honey is used at least once per wave on average by the normal bot and boss waves see the boss slowed ≥ 25 % of its path time; 55–65 min.

### 20.D Design-review decisions (rvx FIX-FIRST, 2026-11-28 — these OVERRIDE items 1–20 where they differ)

Review: `rvx-v12-design.md` in the session scratch. Decisions by the lead designer:
- **D1 Weaknesses are mechanical**, via one damage-type × archetype table in `src/data/constants.js` (`MATCHUP`), applied in `hit()` before armor: armored ← phys ×0.5, pierce ×0.8, poison ×1.2; runner ← blast ×0.6; flying ← ground-only towers cannot hit (existing). Archetypes are stable per species (shared helper `threatsOf(enemy, state)` used by preview, cards, hints and probes): `swarm` (ant), `runner` (weasel, rolling hedgehog), `armored` (snail, beetle, king beetle, bear), `flying`, `hidden`, `tank` (champions/elites/bosses). Role tags `strong`/`weak` are defined per family AND overridden per branch where the branch changes them (e.g. sniper: armored not weak; rapid: swarm not weak). Tutorial waves 1–2 are exempt from the two-threat rule.
- **D2** Drop "no lead / slower flight" (cannons already aim at the launch point); the runner ×0.6 blast factor carries the cannon weakness.
- **D3 Control recovery**: after a freeze or stun ends an enemy is immune to freeze/stun for 0.75 s; combined slow is capped at 70 %; bosses take half slow and have a cumulative knockback cap of 3 m per 10 s.
- **D4** The strategy probe adds branch mixtures, one damage family + supports (fountain/tree; v2.1 the lantern is gone), hero-only and hero+economy policies and reports the best result per family; acceptance uses the best policy.
- **D5 Threat ramp**: chapter 1 small bites are 1 (ants 0.5); rush ×1.25 and every non-boss animal's speed is capped at 5 m/s after all multipliers; rushing animals are telegraphed from 14 m (red "!"); bites (wave 1), rush (wave 3) and champions (wave 5) are introduced in separate lessons; ordinary early leakage is budgeted at 10–20 hp per wave.
- **D6 Champions** are chosen after count expansion: at most 1–2 eligible animals per wave (never bosses, event animals or authored elites), stored in the wave preview/checkpoint plan so retries reproduce them; their ×1.5 bite is applied in the leak resolver.
- **D7** Keep §19.4: unrevealed hidden enemies take ×0.5 from area damage (blast, chain, beam, pulse, shards, honey); §20.2's "cannot hit hidden" is withdrawn.
- **D8 Tree**: an independent yield table per chapter so a new tree pays back in 6–8 waves and each upgrade in 4–6; `paybackWaves` is `null` when it cannot repay within the remaining story waves (the UI then says "이번 판 안에 본전 못 찾아요").
- **D9 Efficiency budget**: rising efficiency is measured on each branch's primary metric — single-target dps per acorn for single-target families, crowd throughput (dps × typical targets) for area families, control-seconds for support; no Lv5 branch exceeds 1.35× its Lv1 efficiency on that metric; prism and storm are checked explicitly.
- **D10** Forecast, cards, hints and probes all use `threatsOf`; champions appear in the preview.
- **D11 Honey**: pool lives 4 s (evolved 6 s), slow lingers 1 s after leaving, cooldown never below 8 s (cards −10 % each, max 2 each), bosses take half slow, honey damage is light phys, hidden only if revealed (else ×0.5 per D7). Targeting prefers a boss within 6 m, else the densest group. Evolution flinch is 0.4 s after resistance. Measure *effective* casts (a boss affected or ≥ 3 threats slowed).
- **D12 Ult cap**: every cone carries a `castId`; a per-cast, per-boss allowance (15 % of max hp) clips damage before hp, statistics and threshold/summon processing.
- **D13 Boss bites**: boar 25, mole king 30, crow king 35, king beetle 40 (update §17.8 and the data); normal-bot boss kills target 60–85 % of the route with ≥ 6 s margin; report kill and escape cohorts separately.
- **D14 Economy budget**: budget every income source (kills, luck, crates, trees, markets, gifts, cards); lower ordinary income rather than jackpot size; coin values may be fractional internally (accumulated per enemy type) so swarms are not floored at 1 acorn each.
- **D15** Lucky stars go only to damaging towers (3.0.9: crates no longer give stars).
- **D16** `FEVER.kills` is a 5-element array read with `[chapter − 1]`, validated (positive, finite); endless uses the last entry; no gauge gain while fever is active.
- **D17 Upgrade display**: show marginal `ΔDPS / cost` for the next level beside new-build `DPS / cost`, under documented assumptions (single stationary target; mirror at full heat labelled "최대"; shared poison counted once); trees show payback instead.
- **D18** The owned-card helper uses the same modifier rules as `stat()` (two +20 % cards = +40 %).
- **D19** Targeting labels: first "곳간 앞 적", last "곳간에서 먼 적", strong "체력 큰 적", close "초소 곁 적".
- **D20 Acceptance**: a chapter × family matrix (mono builds — best policy per D4 — must fail by the chapter after their unlock or finish ≥ 25 % lower in barn hp than the mixed bot); first-attempt statistics reported separately; normal bot ≤ 1 retry per run; tune on seeds 1–5, validate on seeds 11–15.
- **D21 Opening clock**: spawning waits until control starts (skipped or not); first-kill gate 25 s, measured near the recommended plot.
- **D22** "Burrow only" applies to scheduled arrivals; spawn events carry `origin` (`scheduled`, `summon`, `transform`, `event`).
- **D23** RULES_VERSION bumps; `s.hero.stage`, `s.hero.honeyCd` and the champion plan are persisted and validated; the replay countdown freezes the honey cooldown like other timed effects (§13.21).
- **D24 Performance**: add a 10×-density stress case with healer clusters to the self-check; ladybug healing scans are bounded (≤ 8 neighbours); p95 sim tick under 8 ms on this desktop.


## 21. v2.0 difficulty, lane identity, luck and placement (2026-11-28, playtest: "난이도 너무 쉽지 않게", "대충 하면 못 깨는 느낌", "후반부는 운도 좋아야", "공격 타워마다 개성", "실력이 뛰어나면 깰 수는 있게", "배치와 강화 선택이 후반에 영향")

Rules version 10. Where this section differs from §20, it wins.

Matchups and roles:
1. `MATCHUP.swarm = { phys: 0.5 }` (ants resist pinecones; the rapid sling lists `swarm` as weak again) and `MATCHUP.tank = { beam: 1.5, pierce: 1.25 }`. Bosses carry `tank` as a species tag; a crowned elite gets the tank row in `hit()` through `matchupOf(enemy, dtype)` (`src/sim/roles.js`).
2. Shrooms are ground-only (`air: false`, weak `['tank', 'flying']`, strong `['swarm', 'armored', 'fast']`). Every shroom level deals 0.8× and every mirror level 1.25× of v1.2; hive stings and poison 1.25×; the sling's Lv2 hits 13. The D9 efficiency budget still holds for every branch.
3. Freeze Lv4 freezes every 4th pulse for 0.8 s, Lv5 every 3rd for 1 s.
4. Hints, recommendations and forecasts read the role table: `countersTrait`/`coversThreat` (`src/sim/towers.js`) count a tower against a threat it lists as strong (flying: an air-capable attacker not weak to flying; v2.1: hidden is an ordinary strength, the leaf trap's).

Lanes and waves:
5. From chapter 4 the story lanes have a character: S armored columns with healers (and the king beetle), W runners (rolling hedgehogs, weasels), E burrowers and shells (moles, snails, raccoons), N swarms, caterpillars and crowned elites (and the bear), A1/A2 crows. Wave raw-HP budgets and the validator's ratios are unchanged.
6. Every `line('weasel', …)` group has `minInterval: 0.6`.
7. **Surge**: from chapter `WAVE.surgeFrom` (4) an ordinary wave rolls a modifier with `WAVE.lateModChance` (0.4) from `WAVE.lateMods` (gold, swarm, rush, surge); chapters 2–3 keep `modChance`/`mods`. A surge needs two ground lanes. Its lane is `surgeLane(c, index, groups)` — derived from the run seed and wave index (never stored) — and that lane's groups spawn `surgeMul` (1.8)× while the other ground lanes spawn `surgeRest` (0.75)×; air lanes and bosses are unchanged; kills pay `surgeCoin` (1.2)×. `s.wave.nextSurge`/`s.wave.surge` name the lane, preview rows carry `surge: true`, `waveMod` carries `lane`. Checkpoints accept `surge` only from chapter `surgeFrom`; champion slots are validated against the surge counts.
8. **Retries re-roll luck**: `restore(…, 'retry')` resumes from `retrySeed(cp.rng, run.retries)`. The saved wave (modifier, surge lane, champions) stays; crits, drops, toads, crates and later previews roll again. A reload (`'load'`) stays deterministic.
9. **Overlap premium**: when animals (not the toad) are still on the road, `callBonus = floor(earlyBonus × COIN.overlapMul)` (1.5); `s.wave.callField` counts them. Checkpoint validation allows up to the premium.
10. At every chapter change the hero stands at `startPoint(c)` (the barn door facing the new road), off any pad.
11. **Endless** replays the story: wave k is story wave (k−1) mod 48 + 1 of stages 1–8 (never the late stages 9–20) with its own chapter's count and spacing scale, plus `ENDLESS.lapCount` (0.25) more animals per lap up to `maxLaps` (12); HP and boss growth as before. A one-chapter test forest keeps the random mix.

Advice:
12. `buildOptions()` rows carry `fit` ∈ [−0.25, 1]: the share of this chapter's remaining threat HP on the lanes the plot reaches that the family lists as strong, each (lane, threat) divided by 1 + the towers already answering it there, minus a quarter for weaknesses; swarms weigh 4× their HP. The "추천" ribbon adds 8× fit to its score.
13. `towerInfo().branchChoice[].recommended` marks the branch whose strong/weak tags best answer the chapter's remaining threats on the tower's lanes (`branchAdvice`; none on a tie within 10 %).
14. `sim.towerNeeds()` returns, per tower id, its lane's share of the remaining chapter threat per defender level (the next surge lane doubled). `recommend()` upgrades by it; the bots read it from chapter 3.
15. A non-boss flying leak sets `c.airLeak` (not persisted, cleared on restore); for 15 s `recommend()` returns `skyPlot()` (the open plot best covering that sky lane for an affordable air attacker, anti-air plots ×1.5) and the todo says "하늘길이 뚫렸어요 — …". From wave 2 of chapter 1 to chapter 2, a story run with three attackers and no tree gets the tree todo; a resting pile of 80+ acorns gets the coin todo.

Second playtest round (same release: "타워 밀도·설치할 곳·커버 범위", "여왕벌·말벌 고르기", "도토리가 느리다", "나무 위치", "업그레이드는 버튼으로", "높은 레벨의 메리트"):
16. The map has 41 plots: two more defence plots per road (N10/N11, E10/E11, W10/W11, S10/S11) and four orchard plots T1–T4 (`orchard: true`, one per chapter 1–4, off the roads; the validator exempts them from lane reach). On a map with orchards, `buildOptions()` locks the tree everywhere but an orchard and every other family on an orchard (`misplaced: true`; the tray hides those cards).
17. Every tower `range` is ×1.15 (`RANGE_SCALE` in `towers.js`); branch levels deal Lv4 ×1.08 and Lv5 ×1.18 (`HIGH_LEVEL`) on every damage field; `EFFICIENCY.curve` is `[1, 1.05, 1.1, 1.3, 1.6]`.
18. `createSim({ manualUpgrade: true })` (the game; tools and tests keep the pad payment): standing on a pad spends nothing. Command `upgrade { plotId }` (pad phases, hero on the pad) pays the rest of the next level and upgrades at once (`money` if short; `branch` while a Lv3 branch is unchosen); at Lv5 the next purchase is a star. With manual upgrades a `branch` command also buys Lv4 when affordable. `sim.manualUpgrade` exposes the setting; the bots press `upgrade` when it is on.
19. Branch descriptions say where the branch is good, then what it does.

Third playtest round ("현재 배포 버전도 살짝 빠듯해"; the deployed build was the v1.2 work-in-progress tuning):

20. Lane threat weights (`laneWeights`, read by plot fit, branch advice and growth fit) count HP × the animal's base speed: the damage a lane needs per second. Slow armoured bodies no longer outweigh the runners that reach the barn (chapter 2 east: sling fit 0.24 vs cannon 0.25, was 0.08 vs 0.40).
21. `recommend()` growth advice (`GROW` in `src/sim/towers.js`). "Calm" means a forecast, no uncovered need, and every forecast lane with two or more defenders. When calm: (a) the nearest open orchard plot while a story run has fewer trees than `min(chapter, GROW.trees = 2)`, at least three attackers, wave 2 reached and a sapling's acorns; (b) in the chapter's first `GROW.treeEarly` (4) waves and while the barn is at `GROW.treeBarn` (90 %) or more, the affordable tree level that repays within `GROW.treeWaves` (8) waves (chapter 1 trees stop at Lv`GROW.treeLevel1` = 3); (c) chapter 1: the affordable upgrade as before; (d) from chapter 2, while some lane's defenders average below `GROW.full` (4) levels, the attacker with the highest `towerNeeds` × `growthFit` — also when the player cannot pay for it yet (save for it). `growthFit` = 1 + 0.4 × (strong − ¼ weak share of the chapter's remaining lane weights) + 0.6 × (the same over the next wave's threat tags on the tower's lanes), at the tower's Lv4 roles. With one open lane every tower's need counts 1 before its fit.
22. The armour todo ("단단한 적 — …") shows only while an armoured preview row's lane has no tower that lists `armored` as strong (`coversThreat`). Such a row also breaks "calm" (item 21), and the empty-pad choice weighs it at half a need on its lane (never a reason to save up), so the marker and the line point at a pad that can hold the answer.
23. Empty orchard plots render a fenced sapling on tilled soil (`makeOrchardBase`, `src/art/village.js`) instead of the build marker.

Fourth round ("버섯 등 공격무기 특장점", "비싼 무기가 대포보다 못하면 실망", "가시 폭탄이 박격포보다 좋다", "대포를 덜 받는 몬스터를 유저가 알 수 있나"). `tools/tower-duel.mjs` puts one tower beside a straight road and streams one animal type at real chapter 4–5 spacing with HP scaled so supply outruns damage; it prints sustained damage per second per family/level/branch, per 100 acorns and against the best cannon branch, plus a real-HP ant swarm and a lone boss (damage of one pass). The efficiency curve (D9) still holds for every branch.

24. Shroom levels deal 2.2× the second-round numbers (it is ground-only and dearer than the hive). Hive levels deal 0.85× and mirror levels 1.15× of the second-round numbers. The storm lists `fast`/`armored` as strong (not swarm); the coil's bolt splash is 0.3/0.4 m.
25. Branch specials. Mortar: shells 232/363 base, splash 1.6/1.9 m, `armorPierce` 0.5, tags strong `armored`/`tank`. Burst: shards 4×33 / 6×46 (the efficiency metric counts 60 % of shards landing), tags strong `swarm`, weak also `tank`. Rapid sling: `hunt` 1.6 — ×1.6 damage on runners (fast archetype) and flyers (`huntable` in `src/sim/roles.js`). Hornet: `melt` 0.2/0.3 — a hornet-poisoned animal takes that much more damage from every source while poisoned (`pool.melt`). Lens: ramp 2.5 s (was 4). Mirror family tags strong `tank`/`armored`, weak `swarm`/`fast`; prism strong `armored`/`tank`/`flying`, weak `swarm`. Queen strong `flying`/`armored`/`fast`, weak `swarm`; hornet strong `tank`, weak `swarm` (the advice used to send armoured roads to the hornet, which the queen out-damages there).
26. Resistances show. `hit()` flags `resist` when the species/rolling matchup leaves ≤ 0.5 of the damage (the number gets a ⊘, a ring with a slash; 3.2.0: it was ▼, which read like 방어↓); the first time a tower family's hit leaves ≤ 0.25 on an animal type, the sim emits `resist { family, enemy }` once per family and animal (`STATUS.resistMark` 0.5 / `resistNote` 0.25). The UI shows it as a `resist` notice (priority 4, waits up to 10 s for its turn, 2.8 s on screen, the animal's icon): "<animal>에게 <tower>은/는 거의 안 들어요" over "<ENEMY_ANSWER>이/가 좋아요" (`src/data/text.js`). Enemy intros and counter lines name what does not work and what does.
27. Bots take the branch card the game marks 추천 when it marks one (the scripted branch otherwise; plots with a scripted reason keep it). In chapter 4 the normal and good bots trade the W2 and W11 slings for storm shrooms.
28. Fifth round (value check, 2026-11-29). `hunt` is `{ mul, tags }` per branch: sniper ×3 on `tank`/`armored` (none when deployed), rapid ×2.4 on `fast`/`flying` (was 1.6), coil ×1.8 on `tank`. `flying` prey is airborne only (`e.flying`): a walking caterpillar is not. The queen keeps its fourth-round values: the duels put it first per acorn, but strategy-probe `no-hive` (ten seeds) shows the hives already trailing Lv5 slings on the real chapter 5 west road (the sniper's reach covers two roads and a sky lane). The plague perk spreads the hornet's `melt` with its shred. `restore()` clears `resistSeen`, so a retry shows the resist notices again as a reload does. The bots keep the W6 hornet: the chapter 3 crow king flies over it on A1.
29. Combat and support towers can buy another permanent star after ★5. Previously banked overdrive runs down. A blast number shows ⊘ only while every animal merged into it resisted. 3.2.0: a blast's total takes its look from all its victims, not the last one hit: a pairing word if any victim's hit carried one (a fixed order picks between two), the small grey blocked look and the shield only while every victim was blocked.

Third-round acceptance (seeds 1–5 and 11–15, tools on the upgrade button): every chapter 1–2 bot and newcomer number sits below the deployed v1.2 build's tightness measured with its own tools; the normal bot clears every run with some chapter 4–5 retries; the lazy bot fails most runs; the hint follower passes chapter 1 first try in ≥ 4/5 and chapter 2 within two wave retries in ≥ 4/5; every 5-seed control check passes.

Economy and data: `coinMul [0.94, 0.26, 0.17, 0.18, 0.22]`, `treeMul [0.75, 0.8, 0.86, 0.92, 0.96]` (a new tree repays in 8–11 waves), `chapterHpMul [3.5, 7.2, 4.3, 2.95, 3.3]`, `bossHpMul [4.5, 2.1, 0.75, 0.86, 0.77]` (third round: chapters 1–2 eased below the deployed v1.2 build; fourth round, after the tower pass: chapters 3–5 raised so the normal bot still clears with some chapter 4–5 retries, chapter 2 eased so the hint follower still passes it). Bosses never roll a gold or mega jackpot tier (the roll is still drawn). Chapter 1 waves 4–8 bring tight ant swarms beside the weasel files.

Acceptance (`tools/strategy-probe.mjs`, `tools/fun-metrics.mjs`, seeds 1–5 and 11–15): the good bot clears every run; the normal bot clears most runs, with retries and a wide spread of barn HP in chapters 4–5; the lazy bot fails; cannon-only, single-tower and every mono build fail by the chapter after their unlock; `misplaced` (the worst-fit attacker on every chapter 3–5 plot) and every `no-<family>` control end worse than the mixed bot summed over the seeds; the hint follower clears chapter 1 first try in ≥ 4/5.

## 22. v2.1 leaf trap (낙엽 덫, replaces the lantern; playtest: "타워별 특성 잘 드러나도록 반딧불은 없어도될거같고 다른거 찾아서 잘 대체해줘")

The lantern only helped other towers. The leaf trap (`trap`, unlocked in chapter 2, 130) has its own verb: it lays traps on the road ahead of the animals. These rules win over anything above that mentions the lantern, the owl or `detect`.

1. **Data.** Levels carry `dmg` (pop damage), `rate` (traps laid per s), `range` (reach of its trap spots), `traps` (stock on the road), `stun` (the toss, D3 rules), `pop` (0: only the frontmost animal; > 0: every ground animal within `pop` m), `surface` (s a popped mole stays up), `bare` (s a popped animal's armour counts 0). Branch A flip: `armorPierce` 1, `bare` 3, `hunt` ×1.6 on tank/armored. Branch B carpet: `pop` 1.1/1.3, eight/ten traps. Role tags: strong [hidden, fast], weak [swarm, flying]; flip strong [armored, tank, hidden] weak [swarm, fast, flying] (it lays at the heaviest animal's feet, so runners slip past it); carpet strong [fast, hidden] weak [tank, flying]. `DAMAGE.spring` = `{ floor: 0.5, armor: 1, rolling: 1 }`, `MATCHUP.swarm.spring` 0.5. Constants `TRAP` (arm 0.35 s, spacing 0.9 m, trigger 0.35 m, lead 1.8 m, heavyLead 0.9 m, look 3 m, bossReveal 1.5 s, bossBare 0.5).
2. **Spots.** The road points `k × TRAP.spacing` (one lattice for every tower) inside the tower's reach on every open ground road, ranked per road by route distance (rank 0: where animals enter the reach). A spot is free when no trap of any tower lies within half a spacing of it.
3. **Laying** (`act()`, the shared cooldown at `rate` × cheer/rally × overdrive × fever; skipped while stunned or disabled): if the tower has fewer than `traps` on the road it lays one — at the first free spot ≥ 0.9 m ahead of the heaviest tank/armoured ground animal within reach + 3 m for the flip, else ≥ 1.8 m ahead of the newest ground arrival (`select(…, 'last')`, hidden included, never a flyer), else at the first free entrance spot. A full stock keeps the cooldown at 0. Laying never rolls the RNG and ignores `targetMode` (no target button). `startWave` refills every awake trap tower to its stock (`refillTraps`, entrance spots). On a first play the traps left from the previous wave stay where they were and only the missing ones are laid; after a retry or a reload every trap starts at the entrance spots, because `state.traps` is never saved and a checkpoint restore clears it. The stocks are full either way, and two loads of one save replay identically. A new chapter, a checkpoint restore and selling the owner clear (or compact) `state.traps`.
4. **Popping** (`traps()`, after projectiles): an armed trap pops when a ground animal with HP touches it (body + `TRAP.trigger`), hidden ones too. The crit rolls at the pop. Victims: the touching animal with the largest `d`, or every ground animal within `pop` m (carpet). `hit()` with `area = false` (full damage to hidden), the toss as `stun`, the mark perk, the flip's `bare`. A hidden mole gets `surfaceT = surface`; a hidden boss `reveal = 1.5 s`. The double-shot card re-arms the trap at its chance (one more RNG roll), else the trap is spent. Laid traps keep popping while the owner is stunned or disabled; kills, damage and ult charge go to the owner.
5. **Bare.** `enemy.bare` > 0 makes its armour count 0 for every hit (status `bare` on/off). Bosses get `bare × 0.5`. Tiers: a black animal's first pop only breaks the shield (a hidden mole still surfaces); a pop resets a purple animal's heal timer.
6. **Mole beat.** A non-boss animal with `ability.dig` (moles: 2.4 s / peek 1.2 s) is hidden while `s.t mod (dig + peek) < dig` and its `surfaceT` is 0 — one beat for every mole on the map. The mole king keeps its own 5 s / 5 s cycle. The hero reveals within 4.5 m (1 s linger); `reveal = max(own, new)`.
7. **Advice.** `countersTrait('hidden')` is the trap's strong tag; `coversThreat` reads `range`. `coversLane` reads `range` for every family. The chapter 2 east set-up points at a trap pad overlapping the guards, then at guards overlapping the trap. Todo lines: "두더지가 와요 — 동쪽 길에 낙엽 덫을 세워요", "… 길에 빈 터가 없어요 — 초소 하나를 팔고 낙엽 덫을 세워요", "두더지가 와요 — 낙엽 덫 값을 모아요", "빠른 적이 와요 — 낙엽 덫으로 튕겨요".
8. **Cards.** `trapStock` (두툼한 낙엽, towerStat `traps` add 1, max 3) replaces `lanternRadius`; `mark` and `doubleShot` name the sling and the trap.
9. **View and audio.** Piles `trap`/`trapFlip`/`trapCarpet` (projectile geometry) with a live-trap ring; a `leafBundle` arcs from the arm to the spot on `trapLay`; `trapPop` rings, leaves and a view-only hop (bosses squash); a flipped animal is drawn belly-up while stopped and bare, with a pale ring while bare. Sounds `trapLay`, `trapPop` (pitch steps along a carpet row), `flipOver` (status `bare`), `peek` (moles, status `revealed`).
10. **Saves.** `RULES_VERSION` stays 11 (v2.1 is unreleased). A development save that holds a lantern no longer validates and is quarantined like any corrupt slot.
11. **Card role lines** (`TOWERS[f].role`, one sentence per tower that says its verb): sling '한 마리씩 빠르게 쏴요 · 하늘도 맞혀요', cannon '펑! 땅 위에 몰린 무리를 한꺼번에 맞혀요', tree '웨이브마다 도토리가 열려요', trap '길에 낙엽 덫을 깔아요 · 밟으면 퐁!', fountain '물결로 적셔서 느리게 해요', hive '벌떼가 독침을 쏴요 · 갑옷을 뚫고 하늘도 쫓아요', shroom '번개가 땅 위 적들 사이를 튀어 다녀요', mirror '한 적을 오래 비출수록 뜨거워져요'.

## 23. v2.1 mid-chapter crunch (장 중간 고비; playtest: "2–3장은 기반을 잘 안 다지면 어렵게", "보스 기믹", TODO §6 "왕관 무리·양쪽 협공 웨이브")

Chapters 1-3 each have one set piece around their middle, so the curve has a peak before the boss and a weak road shows before the finale.

1. **Data** (`src/data/waves.js`). A wave may set `crunch: 'pack' | 'pincer'`; it is a lesson (its tip tells the player what comes and from where). Chapter 1 wave 5 `pack`: four crowned weasels in one file at 0.8 s (the first crowns of the run, replacing the single-champion lesson), timed with the second ant swarm. Chapter 2 wave 5 `pincer`: the boar returns on the north road with a snail column while raccoons and ant swarms press the east road at the same moment (the roar stops the north towers, so the north road's chapter 1 foundation is tested while the east road holds alone). Chapter 3 wave 4 `pincer`: every open road at once, each asking for its own tower. A crow flock (7, 30 crows after the chapter count) and weasels come down the young west road; two blue ant swarms under a smaller flock (5) press the east road built in chapter 2; a snail column walks the north road. Two flocks of 9 on the west and east roads broke the young west road on some fresh seeds (seed 11 lost the wave three times), and 7 a side charged the lazy bot's chapter 2 board only 6 barn on seeds 11-20; this shape bites the normal bot's board 4 a run and the lazy board 12.
2. **Crowned pack.** A group with `pack: true` (always `elite: true`) keeps its authored count like a boss: `groupCount`, `laneWeights`, `lanePressure` and the endless replay do not scale it, wave modifiers do not touch it, and its raw HP stays out of the validator's ramp. Every member spawns crowned (elite rules: HP ×4, size ×1.35, bite ×1.5, acorns ×3).
3. **Never rolled.** A crunch wave rolls no modifier (`rollModifier` returns null, as for a boss wave) and, being a lesson without `champions`, plans no random crowns.
4. **Told.** Preview rows carry `crunch` (the kind, or null) and count the pack's crowns in `champions` (so the forecast shows the crowns on the pack's road and the `tank` chip). `waveStart` carries `crunch` and `packs`. The HUD labels the forecast "다음 · 왕관 무리" / "다음 · 양쪽 협공" and replaces the wave-start line with "웨이브 N · 왕관 무리가 와요!" + "왕관 쓴 족제비 4마리가 북쪽 길로 함께 달려와요", or "웨이브 N · 북쪽·동쪽 길에서 한꺼번에 와요!" ("모든 길" when every open road of three or more comes) + "길마다 초소를 키워 둬요" (`CRUNCH` in `src/data/text.js`).
5. **Validator.** `crunch` only in waves 4-5 of chapters 1-3, on a lesson; a pack crunch has a pack group, a pincer has files on two roads whose spawn windows overlap. A pack has 2-4 crowned animals of a species met in an earlier wave (no boss, swarm or event animal) and appears only in a pack crunch. Chapter 1 weasels, the pack included, keep at least 0.8 s apart.

## 24. v2.1 chapter 5: the black tier in numbers and the mirror's targets (TODO §6)

1. **Black tier.** Chapter 1's species return to chapter 5 black (tier 4: HP ×2.2, the first hit on each does nothing). Wave 40 is a lesson ("검은 동물은 첫 한 방을 막아요. 연발 새총·줄줄이 덫처럼 여러 번 때리는 초소가 좋아요."), and waves 40-50 trade two plain south beetles each for black files of the same raw HP: mice on the north and east roads, weasels on the west road, ant swarms on the north road. About 510 black animals (was 84) besides the bear's ants; the raw HP ramp and every wave's spawn length are unchanged.
2. **Crowned beetles.** The north beetles of waves 46 and 48 wear crowns (wave 48 keeps three plain ones), so the north road, where the W39 lesson sends the mirror, carries crowned elites through the chapter.
3. **Mirror.** `TOWERS[f].target` names the target mode a new tower starts with; the mirror's is `'strong'` (a beam heats only on one body, and `'first'` kept jumping to the newest small animal at the front). `MATCHUP.tank.beam` 1.5 → 2. Lv5 duels per 100 acorns: crowned column prism 95.6 / lens 74.1 (queen 54.0, sniper 52.8); lone boss lens 17.1 (sniper 15.1).
4. **Numbers.** `chapterHpMul[4]` 2.3 → 2.2, `bossHpMul` king beetle 0.86 → 0.8, bear 0.77 → 1.0.
5. **Bots** (`src/sim/bot.js`, measurement only). The chapter 5 mirror plan names the free north bed N10 (N3 always holds the opening sling), then prisms on X2 and X1 at the barn approaches, then N6, N8, N4. A tree on an orchard plot is no longer sold for a mirror (orchard plots grow only trees, so the bot sold its trees and then found the mirror card locked).

## 22. Supply crates and the slot machine (3.0.9, PT-27..PT-29)

1. **Bonus upgrade chances doubled**: `LUCK.starChance` 0.1 → 0.2 (the lucky star every paid level-up may add) and `STAR.jackpotChance` 0.03 → 0.06 (the Lv5 roulette's jackpot: a draw ≥ 0.94 of one `random(c)`; ordinary results stay below 0.70, the family trait takes 0.70–0.94). The pity rule (`STAR.firstJackpotBy`) and the 4-ordinary-then-trait rule are unchanged.
2. **Cadence**: a crate drops after `CRATE.minTime`–`maxTime` = 90–140 s counted while a wave is out (3.0.5: 45–70 s); the first crate of a run after `firstMin`–`firstMax` = 45–70 s (`crateInterval(c, first)`); it lies `CRATE.ttl` = 24 s after landing (3.0.5: 18 s) and then leaves with `crateExpire`. Draw order is unchanged: interval, spot.
3. **The slot**: opening a crate (`openCrate`) takes exactly two draws from the run rng in this order, `rollSlot(c)` in `sim/luck.js`: the tier by weight (`SLOT.tiers`: normal 70, big 25 with `mul` 2, jackpot 5), then the symbol by weight over `slotSymbols(c)` (`SLOT.weights`: acorns 30, dmg 12, rate 12, range 12, cheap 14, fever 10, ult 10; a buff whose `SLOT.cap` is reached and, before stage `SKILL_CHAPTER.ult`, `ult` are left out of the table; a jackpot ignores its symbol draw). Events `crateRoll` (what the reels show) then `crateOpen`; every prize applies at once.
4. **Prizes** (`mul` = the tier's multiplier): `acorns` pays `cratePurse(c, wave)` = round(`CRATE.purse` × max(1, wave) × `TUNING.coinMul[stage − 1]`) as a 12-handful shower (normal) or `bigMul`× that as a 5 s rain (big; a rain already falling pays a shower instead). `dmg` +0.05 × mul and `rate` +0.05 × mul (fractions added to every tower), `range` +0.5 m × mul (metres on every tower's reach, before a hill's ×1.35), `cheap` +3 × mul charges (each paid upgrade or star spends one; while charges remain every upgrade price and star price takes `SLOT.cheapOff` = 20 % off). `fever` starts a `SLOT.feverTime` (10 s) × mul fever (`fever` event carries `dur`; checkpoints allow up to 2 × `SLOT.feverTime`). `ult` fills the barrage (queued while casting); a big one also clears the honey, rally and log cooldowns. A **jackpot (777)** pays every buff once, a 10 s fever and an acorn rain of `SLOT.jackpotPurse` (2) × purse. Caps (`SLOT.cap`, halved in 3.0.12 after the simulation pass): dmg 0.25, rate 0.15, range 1.5 m, cheap 12 charges; the last crate pays only what fits. `SLOT.legacyCap` (0.5, 0.3, 3, 12) is what a checkpoint from 3.0.6-3.0.11 may still carry: it validates and a load trims it to the caps.
5. **State and saving**: `state.buffs = { dmg, rate, range, cheap }`, zero at a run's start. Every checkpoint carries `buffs` (a save without them loads with none, no new rules version); a retry or a reload restores the buffs of that checkpoint, so a lost wave takes back its crates; a Lv5 purchase (`settleBoard`) commits the current buffs to both points with the rest of the board. `validateCheckpoint` accepts only the four keys, each a number in 0..`SLOT.legacyCap` (a load then trims it to `SLOT.cap`), `cheap` whole. A saved rain may hold up to the largest purse (`crateMaxPurse`).
6. **Effect on the towers**: `refresh(c)` (perks.js) adds `dmg` and `rate` to the "every tower" percent modifiers and `range` to its metres modifier, exactly like cards (they add to cards, never multiply), and multiplies `c.discount` by `1 − cheapOff` while `cheap > 0`; so `towerInfo`, forecasts, prices and the view all read them. Spending a charge, like a card, bumps `c.revision`.
7. **UI** (`ui/luck.js`): the slot machine is its own queue on the field (never a notice), three reels that stop one by one, the last one slowing on a big or jackpot; it waits while a card, menu or defeat covers the field and plays whole; reduced motion lands at once. The HUD chips (damage, speed, reach, discount) sit under the fever gauge, hold back what a spinning slot has not told yet, and explain themselves in a tooltip and on a tap. A crate on the field has a light pillar, rings, drifting stars and a time bubble; off screen a gold pin points to it; the minimap pings it.


## 23. The middle sites and the burrow levels (3.1.4, PT-42 and PT-43; design in docs/CONTENT-3.2.md §3)

1. **Two sites.** `F4` (-2.75, -14.75; pad -2.75, -12.5; stage 1) stands inside the trunk loop every road walks and `C3` (17.25, -9.75; pad 16.71, -7.72; stage 2) at the east+south merge: 23 sites, `[12, 7, 2, 2]` per stage, and the spacing rule between two sites (validate-data) is 3.5 m instead of 4.5 m. The garrison plan buys `F4` at stage 14 and `C3` at stage 15 (never named `W*`: bot.js keys on that prefix). **Saves:** a checkpoint of the 21-site board of 3.0.9-3.1.1 is told apart by its 21 plot rows (`legacyBoards` in checkpoint.js holds it beside the 24 and 30 site boards of rules 14's first versions), keeps every tower where it stood and gains the two new sites empty. RULES_VERSION stays 14.
2. **Levels.** `burrowLevel(path, stage)` (data/burrows.js) is 1 until the road's growth stage (`BURROW_GROWTH.stage`: N 5, E 6, W 7, S 8), 2 from it, then 3, 4 and 5 for every road at stages 9, 13 and 17 (`levelStage(level)`); `levelStartsAt(path, stage)` is the level that starts at exactly that stage, else 0. The endless forest asks for stage 8 and stays at level 2. `escortRow(stage)` is the `BURROW_GROWTH.escorts` row of a stage: its own row up to 8, then the latest row at or before it (keys 9, 13 and 17 carry `level`, `guard` and for 17 `rate` and `pace`).
3. **What a level brings** (`growthEscorts(stage, wave, finale)`, appended to every wave by data/waves.js `arrange` after its HP budget): level 3 adds one crowned guard per grown mouth to the finale wave only; level 4 raises the escorts to 4 ground + 3 air and gives the guard +3 armour; level 5 adds a guard to every wave but the first and makes the escorts leave the burrow 30% denser (`rate` 0.7 on their interval) and march `pace` 1.12 times as fast. The guard group is `{ enemy:'beetle', count:1, elite:true, escort:'guard', guard:true, hpScale, armor?, bonusXp }` (an elite beetle until the soldier ant of 3.1.6 replaces it). The groups carry `guard`, `armor` and `pace` **only when set**, so stages 1-8 and the endless waves are unchanged. **Order is part of the save contract:** the escort groups (ant, crow of N, E, W, S) come first and the guard groups are appended after all of them, because a checkpoint's crown plan `wave.nextChampions` names `[groupIndex, spawnIndex]` against the wave's group list, and a save written before the guards must keep pointing at the same crow (the guards sit behind every group such a save knows; the counts only grow, so its spawn indices stay inside).
4. **Sim.** `groupCount` keeps a guard's authored count (like a boss or a crowned pack: no swarm or surge multiplier). `scheduledGroups` slots carry `armor` and `pace`; `spawn(c, type, path, wave, elite, d, lateral, origin, fromId, hpScale, plated = false, armor = 0, pace = 1)` (`plated` is 3.1.6's, §26) adds `armor` to the species armour and keeps `pace` on the private record (`m.pace`, multiplies a non-boss body's speed before the `THREAT.maxSpeed` cap). No new field on an enemy entity and no new `c.rng` draw. The forecast row (`s.wave.preview[].escorts`) names a guard with `guard: true` and counts its crown in `champions`; a guard is never a champion candidate (`elite` groups are excluded). The damage forecast (damage-forecast.js) does not know a guard's extra armour.
5. **Looks** live in `data/burrow-looks.js`, which tools/stage-digest.mjs does not hash: the briefing lines (`LEVEL_LINES`), ring colours and arrow size per level (`LEVEL_MARKS`), the level-up burst and camera hold (`LEVEL_UP`), the eye flash and the clear room around a mouth (`MOUTH_CLEAR`: crates 3.8 m, forest props 3.1 m + their own size; map.js `nearMouth`, so the forest and the crates were laid again). Props (art/props.js): `grownBurrow3/4/5` (the twin mound of a level; level 2 keeps `grownBurrow`) and a middle piece on the seam between the twins at world yaw 0 (`burrowSkull`, `burrowFlag{N,E,W,S}` in the road's colour, `burrowTotem`); terrain.js places each level's props with `chapter` = its stage and `until` = the next level's, so only the current level's props are visible. View: `terrain.levelUp(s, chapter, paths)` grows the new props in (0.7 s, small overshoot) and `levelBurst` puffs the mouth in the level's colour; `camera.open(ids, tour, hold)` rests the intro tour on one mouth for `hold.seconds`, and `camera.shot(x, z, seconds)` (boss framing) looks at it for 1.5 s when the player starts the stage (the `phase` event leaving `chapterIntro`); `RoadCues.levelFx` (skipped for a mouth outside the camera frustum; `update` takes the frustum as its last argument) flashes the skull's eyes in the road colour (level 3), flickers the totem's eyes and coals and breathes black smoke through `fx.burst` (level 5) every frame, whether the road is in play or not.
6. **UI.** The briefing's `growthLine` says what a new level brings (every road at once from stage 9; a road's twin mouths still name the road); each road row of the briefing and the minimap's road disc show the level from 2 (`굴 3단계`, a digit in a bigger disc, bigger still on a map under 50 px); the HUD forecast calls a guard "왕관 쓴 굴지기" and the road's line "커진 북쪽 굴 3단계 · …".

## 25. Tower awakening (초소 각성, 3.1.5, PT-36, docs/CONTENT-3.2.md §4)

1. **Rule**: a Lv5 tower with `starUps.length >= AWAKEN_AT[0]` (5) bought stars is awakened (각성, tier 1, "Lv10"); with `AWAKEN_AT[1]` (8) tier 2 (각성 II, "Lv13"). The level-up roll (`levelRoll`) and the lucky stars (`t.stars`) do not count. Every one of the 14 branches has one ability. **Nothing is saved**: `model()` derives it from the branch id and the bought star count, so an existing save simply has it from its next load (RULES_VERSION stays 14; a checkpoint's towers carry no new field).
2. **Data** (`src/data/abilities.js`, outside TOWERS and `constants.js`, so tuning it never touches the stage digests' inputs): `ABILITIES[branchId] = { id, name, tiers: [row1, row2], text: [line1, line2] }`; a row is `{ id, tier, ...numbers }` (flags `timed` with `every` seconds, `kill` for abilities that fire on the tower's own kills). The texts are written from the same numbers. `abilityFor(table, branchId, bought)`, `awakenTier(bought)`, `awakenInfo(branchId, bought, table)` (the tray's data), `AWAKEN_NAME`. A sim created with `data.ABILITIES` uses that table instead (`{}` switches every ability off; tools/tower-duel.mjs and the tests use it).
3. **Sim**: `model(c, family, level, key, stars, reach, ups, nextSteps, bought)` returns `ability` (the tier's row or null) and folds the rows that change a plain number into its stats (queen `bees`, coil `chains`, carpet `pop` radius, lens `beam.rampTime`). `sim/awaken.js` plays the rest: counters and timers live in the tower memory (`m.ab`, created on first use), ground fields (`ember`, `ice`) in the private `c.fields`; both are cleared at **every wave start** (`resetAbilities` in `startWave`) and on a restore, so a reload plays a wave exactly as continuous play began it. Hooks: `act()` (timed rows: sling shower, jet tsunami, storm bolt, run at the tower's own speed, cheer and rally horn included, retried every 0.4 s while no target), `fire()` (sniper vital every n-th dart; mortar shells carry `ember`; the freeze fountain's n-th pulse lays an ice sheet), `impact()` (vital's line, ember), `traps()` (giant trap every n-th pop, carpet's second arming), `hit()` (queen's poison spread, coil's boss stun `bossStun`, flip's boss turn `bossBare`, jet's boss push `bossPush`), `lightning()` (storm's strike, `power`/`sky`), `beams()` (lens heat carry and full-heat pierce, prism's beams), `economy.deaths()` (burst's spikes, prism's stack on the tower's own kills; hornet's lethal venom on the body's `pool.lethal`: the awakened hornet whose venom is on it, whoever stung last (3.2.0; it was the last stinger)), `fieldsTick` after `dots` each tick. 3.2.0: the ice sheet's own 0.3 s freeze (★8) sets `m.sheetStop`: the rest it leaves (`controlImmune`) blocks only the sheet's next freeze, not the pulse's freeze, a stun or a flinch (`restless(m)` in combat.js), so ★8 never freezes less than ★5; a real freeze or stun clears the flag. A plain sting never shortens a longer venom (`pool.t = max`).
4. **Determinism**: an ability never draws `c.rng`: its crit and the burst's spike angles come from `mix(seed, index, salt)` (`sim/world.js`, a pure hash like `surgeLane`'s), and its hits use `towerPayload(c, t, b, false)` (no crit draw). The cost is O(1) on the common path (a counter, a timer); a grid query happens only when an ability fires. New fields exist only when used: `payload.line/big` (vital), `ember`, `spread`, `lethal` (the awakened hornet's tower id, so its sting puts the hornet on the body's pool), `bossStun`, `bossBare`, `bossPush`, `q.mines` on an armed trap, and (3.2.0) `e.shred` (the armour points the venom takes off a body now: `pool.shred × stacks`, set by `poison()`, zeroed when the venom lapses; the view's 방어↓ cue reads it) with `pool.lethal` and `m.sheetStop` on the private records.
5. **Events/receipts**: `ability` (the events table, §6), `trapPop.giant/mine`, `chain.awake`; the star roll that reaches ★5 or ★8 carries `receipt.awaken = { tier, id, name, text }` (an extra field on a pending receipt; validation ignores it).
6. **Numbers**: tools/tower-duel.mjs `--stars=N` sets N neutral bought stars (a duel with `--level=5` at a controlled star count), `--awaken` prints each ability on/off at the same stars at ★4, ★5 and ★8 in the scenarios of its role (support branches beside a Lv5 mortar); the targets are +25–40 % for tier 1 and +15–25 % more for tier 2. Re-measure after any change to the table (to try other numbers edit `data/abilities.js` and run `--awaken`; the tool has no table option). A row needs a stream the tower does not wipe whole as it enters range (a wiped stream reads alike with and without an ability, and for either tier: `swarm` for the burst and `flock` for the prism were such rows and are not used) and bodies that die (the roles matrix keeps every body alive on purpose, so no kill ability fires in it): the burst, prism, hornet and lens rows use the awakening-only scenarios `horde`, `brood`, `snails`, `band`, `pack`, `dash`, `crown`, `cohort`. The ★8 off column carries the extra stars' own growth too, so a tier's ratio moves with where an enemy's health meets the shells; `tests/awaken.test.mjs` pins only that tier II adds over tier I in those rows. The exact numbers are the 3.1.9 balance pass's to settle.
7. **View/UI**: `view/awaken-fx.js` (one cue per `ability` event; the ember and ice patches are drawn **from the sim's own `c.fields` every frame**: `sim.fields` is the live list, read only, which main.js hands to `view.update(s, dt, realDt, frameTime, fields)`, so the disc is exactly where the patch burns, follows a renewal and is gone at a wave start; the bodies standing in an ember patch get the amber tint 9 (`Enemies.fire.burning(e)`) and a flame, the tick's `dot` events are summed per patch into one "불씨 N" number), a gold ground ring and soft glow for awakened towers (`towerAccents`), the rig's own `awaken1`/`awaken2` gold-trim joints toggled by the `awaken` param (art/towers.js; Lv5 only, shared materials, no draw call); the tray's `ag-awaken` line (now and next; on a short landscape screen, where the tray scrolls, it sits right under the tower's name, before the numbers and chips), the branch card's "★5에서 각성" line, the star-roll card's "각성!"/"각성 II!" (`ag-star-reel.awaken`), the world tag's "★5 각성" / "별 강화 ★5 각성 · price"; audio `awaken` on every `ability` event.

## 26. 3.1.6 new species and variants: 전투개미, 갑옷 변종, 은빛 and 그림자 (CONTENT-3.2 §5, PT-37/PT-44)

1. **Late colour tiers by stage.** `TIERS` gains rows 5 (`silver`, 은빛, HP ×2.2 like black, speed ×1.17, coin ×1.7) and 6 (`shadow`, 그림자, HP ×2.2, speed ×1.18, coin ×1.8): the trait is their difficulty, and equal health keeps every road and front decision of the wave data as it was. `tierOf(type, stage)` keeps the species-debut ladder up to black (tier 4) and then reads the stage: 5 from stage `LATE_TIERS.silverFrom` = 13, 6 from `shadowFrom` = 17, for every species that has a tier. Silver: slows scale by `TIER_TRAIT.silverResist` (0.5), freezes and stuns last half as long (`frostResistOf(trait)` in `combat.js` and `moveEnemies`), and the first hit is still absorbed (`tierShields`: black and silver). Shadow: `blurredAt(id, age)` is true for `shadowBlur` (0.6 s) of every `shadowEvery` (3 s), shifted by `id % shadowPhases` (5) blur steps, so exactly a fifth of a crowd is blurred at any moment. `moveEnemies` sets `e.blur` (a field that exists only on shadow bodies); `targetScore` skips a blurred body unless the caller is a pulse (`secondary`), splash and lightning arcs reach it without the buried animal's half-damage cover, and traps pop under it. No random number is drawn.
2. **전투개미 squads.** Stage 8 (`DEBUT_SQUADS` in `waves.js`) puts one squad of 5 (north burrow, 14 s) in its second wave and one of 6 (west burrow, 20 s) in its fourth; stages 9-20 turn `squadShare(stage)` (0.30 at stage 9 to 0.60 at stage 20, `SQUADS` in `enemies.js`) of each wave's ants into squads of 5-6 (`squadSizes`): one soldier replaces `ENEMIES.soldierAnt.hp / ENEMIES.ant.hp` = 6.4 ants, taken from the largest ant files (a file keeps one). The variants are laid over the finished wave (after the road and front decisions of `arrange`), then, only where the variants left a wave's front shares inside `FRONT_MARGIN` (0.012) of the validator's limits (`roomy()` asks `validFrontShare(share, firstHeavy, margin)`, the rule `checkWaves` and the champion plan use too), `settle(true)` and `reinforce(true)` run once more so every front keeps its 0.4-0.6 share and parity. That second pass moves only what no crown plan can name (ants, a crowned file: `crownable(species)` in `enemies.js`, the same test as `championEligible`), never empties a file, and appends the groups it makes after the squads (`tail`), so no older group changes index, animal, road or count. Squads stand on the road with the lightest load per desired share and start 6/15/24/33 s into the wave. Stage 8 is the only authored debut; stages 1-7 carry no soldier ants (hero XP prices unchanged).
3. **갑옷 변종.** `PLATED` (`enemies.js`): species mouse, weasel, raccoon, hedgehog from stage 9, armour +3, HP ×1.25, share `platedShare(stage)` 0.15 → 0.40. `arrange` writes `plated: n` on the file (spread over a species' files by carry, so the wave total is exact; never on a crowned file or pack). A body's plated-ness is a pure function of its file and slot: `platedCount(g, count)` scales `plated` with a count modifier, `isPlated(j, count, plated)` spreads the n bodies evenly (Bresenham). `scheduledGroups` gives every slot `plated` (false for a crowned champion's slot), the spawner passes it to `spawn(..., hpScale, plated)`, which sets `armor + PLATED.armor`, `maxHp × PLATED.hp` and the entity field `plated: true` (only then; the `spawn` event carries `plated: true` too). The first plated body of a run emits `newPlated {enemy}` once: like `newElite` it is remembered on the run record (`run.platedSeen`, written only when set and saved with the run, so a reload does not tell it again; `readSave` accepts it absent or `true`). `roadHealth`, the tower-card forecast (`forecastGroup`) and the damage forecast (`traffic`: armour and HP per slot, blur) count it. Preview rows carry `plated: { species: count }` only when a road has some; `waveStart` carries `plated: total` only then.
4. **UI.** The forecast shows "갑옷 N" beside a species' face; the wave-start notice adds "갑옷 변종 N마리가 섞여 와요"; `newPlated` shows `ENEMY_INTRO.plated`; the briefing lists a "갑옷" row among the colour tiers (share, +3 armour, HP +25%); the almanac has an entry. Icons `soldierAnt` and `plated`.
5. **View.** `TIER_COATS` has six rows (silver: pale steel; shadow: near-black violet plus a violet rim light in the fur shader, tint state 8 = blurred, a pale lavender shimmer and a puff of smoke). Armour is drawn by one shared `plates` instance layer (acorn-cap helmet and bark shoulder plates, `makePlateGeometry`, the elite crowns' gold material) placed by `PLATE_FIT` per species. The soldier ant is `ant(p, true)` in `art/enemies.js` (about 970 triangles), with the ant's own lanes and hop in the view.
6. **Save compatibility.** One new optional run field (`run.platedSeen`, only once set), no new checkpoint field, `RULES_VERSION` stays 14; every checkpoint of the build before 3.1.6 keeps loading. A saved crown plan names `[group, spawn]` of the next wave and `readSave` checks that the group is still crown-eligible (`championEligible`) with that many slots. So the wave data of every story wave keeps the 3.1.5 groups where they were: the plated count is a property of the existing file, the squads and whatever the second balance pass adds come after every older group (`groups.push(...growthEscorts, ...squads, ...tail)`), and that pass never touches an eligible file. For all 120 waves each older group keeps its index, animal and road (an eligible one also its count, delay and interval; only ant counts differ). `tests/variants.test.mjs` pins this with a digest of every wave's 3.1.5 layout; when it was made, 6269 saves of the 3.1.5 build (stages 8-20 × 40 seeds, taken at every wave start and countdown change of a played stage, 3642 of them with a crown plan) all loaded. A wave's plan is still rolled fresh when it was not planned yet.

## 27. 3.1.7 four new leaders: 개미왕, 서리 여우, 수리부엉이, 고슴도치 대왕 (CONTENT-3.2 §6, PT-40)

1. **Rows.** `ENEMIES.antking` (30000 HP, armour 10, pace 0.8, `armored`), `frostfox` (16000, armour 2, pace 1.6), `owl` (20000, flies, armour 0), `hedgeking` (26000, armour 6): `boss()` rows whose `ability` objects hold every number below. Bites: 70, 40, 46, 60. They appear only as the finale leaders of stages 9-19 (and in the random fallback of `ENDLESS.bosses`, appended after the bear so the old rotation keeps its places); stage 20 stays the bear's.
2. **Lineup.** `LATE.leaders[stage]` (`late.js`) names the finale of stages 9-19: 9 antking+boar, 10 owl+kingbeetle, 11 frostfox+moleking+crowking, 12 hedgeking+antking, 13 owl+hedgeking, 14 boar+antking+crowking, 15 frostfox+moleking, 16 owl+kingbeetle, 17 antking+hedgeking+frostfox, 18 frostfox+boar, 19 owl+antking. `CHAPTERS[i].bosses` reads it; a stage keeps its wave set's boss count and roads (`finalRoads` and the start gaps do not change), and the owl is always the first slot of a set-6 stage (the flying slot, road W). Mid-stage visiting bosses stay the authored ones. The first stage each one comes has its own intro line (`FIRST_INTRO`, `chapters.js`).
3. **Health.** A leader takes the health weight of the slot it replaces: `tuning.js` `extendLate` writes `finaleHpByBoss[stage][leader] = slot health × LATE.leaderWeight[leader] / the leader's base health` for every stage with other leaders, where the slot health is the wave set's leader's base health times its own finale weight. So a wave's road and front shares, and every group a saved crown plan names, are exactly what they were (`tests/variants.test.mjs` pins the layout with a boss group named `'boss'`); `LATE.leaderWeight` and the lifts of §29 are the balance pass's knobs (leaderWeight is all 1 in 3.1.9; the pass moved the leaders with `LIFT.slots` and `LIFT.pace`).
4. **개미왕.** Every `summonEvery` (7 s) it queues `count` (4) 전투개미 at its own burrow. Ants and soldier ants within `aura` (6 m) get `m.pher` (0.25 s, renewed each tick): ×`auraSpeed` pace in `moveEnemies`, ×`auraGuard` of every hit (`guardOf`, `hit()`). Every `acidEvery` (12 s) the `acidCount` (2) nearest towers within `acidRadius` are marked (`hud.burial`, `warn` 1.5 s ahead) and stop `stun` (6 s) at the impact (`stun` event, `by` = its id; the hero's touch or the rally horn clears it): `stunMarked()`. At `callAt` (50%) every open ground burrow queues `callCount` (12) ants (`queenCall`, once; `hud.phase` 1).
5. **서리 여우.** Every `blinkEvery` (10 s) it crouches `blinkWarn` (1.2 s) on the spot (`m.hold`, speed 0) while `hud.blink {x, z, remaining, span}` marks the point `blinkDist` (6 m) ahead on its road, then `e.d` jumps there (`blink` event; never within 2 m of the door). Every `freezeEvery` (14 s) the `bury` (3) nearest towers within `radius` (9 m) are marked `warn` (2 s) ahead and `disabled` for `disable` (5 s) (`disable` events, ice look; the hero stands 0.3 s to break it). At `cloneAt` (50%) `clones` (2) look-alikes appear 3.6 m behind and ahead on its road (a second pair would stand 5.4 m out; the fox rig is about 4 m long, so closer twins would overlap it into one fox; each distance is clamped to `[0, length - 0.5]`): `spawn(..., decoy)` makes a boss body with `maxHp` = `cloneHp` (15%) of the real fox's, `e.decoy: true` (set only on them), no HUD entry (`s.bosses` names the real fox only, `removeEnemy` and `thresholds` skip them), no bounty, no `kill` stats and no random draw when killed (`kill` event with `decoy`, `value 0`), no bite at the door (`decoyGone`). The view blinks them out once a second on its own real-time clock (a frame drawn with dt 0, as in a pause, shows them); the bot ignores them.
6. **수리부엉이.** Flies (`FLIGHT.height`). Every `darkEvery` (14 s) a circle of `darkRadius` (7 m) is pushed on `hud.darkness` (`{x, z, r, remaining, left}`: `remaining` s until it falls, then `left` s (`darkDur`, 6)), centred on the tower nearest the owl within 14 m (else on the owl) and announced by `bossDarkWarn`. Inside a fallen circle every tower except the leaf trap reaches `darkReach` (0.5) of its range for that tick (`combat.act` scales `t.range` around `actTower` and restores it; `enemies.darkened(c, t)`); nothing is saved (a boss and its HUD are not), and the circle goes when the owl does. Every `summonEvery` (12 s) it calls `count` (4) crows. At `huntAt` (50%) the night hunt starts at once and again every `huntEvery` (20 s): for `huntDur` (6 s) `m.charge` doubles as the hunt timer (`speedMul` 1.4 in `moveEnemies`), `e.high` (set only from the first hunt) and `e.y` rise to 1.9 × `FLIGHT.height`, and the hero's throws and aiming (`targetScore`), the ultimate's cones (`areaHit` all), lightning arcs (`arcReaches`) and the hero's pinecones in flight skip it: only the towers that aim at the sky (`air`) hit it.
7. **고슴도치 대왕.** Every `curlEvery` (12 s) it curls (`m.curl`, `m.charge` = `curl` 3 s, `ability` `curl`): ×`speedMul` 2 pace, and while curled every hit except lightning (`dtype 'elec'`) is ×`curlGuard` (0.2). The `thorns` (3) nearest towers within `thornRadius` are marked `warn` (1.5 s) before it unrolls and stop `stun` (4 s) when it does (`thorns` ability, `stun` event). At `rainAt` (50%) the curl lasts `curl2` (5 s) and `thorns2` (5) towers are pricked (`rain` ability, once). `damage-forecast.js` prices its curl (×0.2, not for lightning).
8. **Private state.** `m.pher`, `m.hold`, `m.curl` (on the spawn record, never saved), `m.blinkD`, `m.huntWait`; `hud.blink`, `hud.darkness` exist only on the HUD of the boss that uses them. The enemy entity gains `decoy` and `high` only where used.
9. **View and UI.** Rigs in `art/bosses.js` (one skinned mesh each, `REAR` poses for the casts, the hedgehog king rolls and tucks, the owl spreads its wings for `dark` and beats fast on `hunt`); `DISABLE_LOOK` rows (§11a) colour the marks, `DisableMarks.zone` draws the owl's circle (a ring and moons before it falls; a violet disc, turning moons and a ring on every tower inside after) and `blink` the fox's frost mark; the boss HUD banner and the tower bubbles say "표시된 초록 초소가 부식돼요" / "사거리 절반 · 6초"; `BOSS_PHASE` (`text.js`) has the first-time lines of the call, the crouch, the look-alikes, the dark, the hunt, the curl and the thorn rain (acid and thorns use the stun line of `boss-hud.js`, the freeze the burial toast). Sounds: `acid` drip, `call`/`clone` summon, `blink`/`hunt` swoop, `freeze`, `dark` owl, `curl` charge, `thorns` slam.
10. **Save compatibility.** No new save field; `RULES_VERSION` stays 14. A boss and its HUD, the dark circles and the look-alikes are never in a checkpoint; the new species ids only matter to `seen` (validated against `ENEMIES`, which has them).

## 28. 3.1.8 의외성: 겨울 징조, 정예 특성, 매복, 현상수배 (CONTENT-3.2 §7, PT-41)

All four live in `src/data/omens.js` (data, a leaf below `enemies.js`) and are read by `src/sim/omen.js` (the omen's multipliers) and `src/sim/surprise.js` (the derived rolls). **Nothing is saved:** every roll is a pure function of `(c.s.run.seed, wave index, salt)` through `world.js` `mix()` (never `c.rng`; `tests/surprise.test.mjs` scans the source for a draw), of the chapter table and of the wave's own data, so the forecast, the live wave, a retry (`restore` replays `startWave` from the saved wave) and a reloaded save agree. No checkpoint field, no run field, `RULES_VERSION` stays 14 (`tests/surprise.test.mjs` greps a late save for `ambush`, `affix`, `wanted` and `omen` and finds none). The surprises exist only in story stages `SURPRISE_FROM` (9) to 20; stages 1-8 and endless are unchanged and the first-appearance lines the UI tells once are remembered in memory only (a reload may tell them again).

1. **겨울 징조.** `CHAPTERS[i].omen` (a key of `OMENS`, set by `chapters.js` `lateStage` from `STAGE_OMEN`; absent on stages 1-8, hashed by the stage digest) names one rule per late stage: 9 harvest, 10 gale, 11 iceroad, 12 hoarfrost, 13 night, 14 famine, 15 gale, 16 hoarfrost, 17 night, 18 iceroad, 19 harvest, 20 lastwinter (gale + famine). The three wave sets' repeats (9/12/15/18, 10/13/16/19, 11/14/17) and neighbours never share one; the icy road is kept out of the silver stages. `OMEN_FX[id]` is one frozen row of multipliers (`speed`, `bite`, `coin`, `frost`, `range`, `reveal`, `hp`, `armor` by species; two rules multiply); `omenFx(c)` reads it from `c.data.CHAPTERS[chapter-1].omen` on story mode only (a fixture whose chapters name none gets `null`). It reaches only the animals, never a boss. The single chokepoints: **speed** `moveEnemies` (non-boss `nominal`, and the forecast's `traffic`); **frost** `moveEnemies` (the slow's share) and `combat.frostResist(e, c)` (freeze and stun lengths: `hit()` and `awaken.js` pass `c`); **armour** `spawn()` (`+omen.armor[type]`, so the forecast's `bodiesAt` adds it too); **bite** `economy.leaks` (non-boss); **coin** `economy.baseBounty` (non-boss; the practice board's budget reads it too); **hp** `enemies.enemyHp` (non-boss, before the story-health cap, so `roadHealth` and every HP sum see it); **range** `combat.act` (a tower's `t.range` is multiplied for the tick like the owl's darkness; the trap's laying reach is not a sight line and is left alone; the damage forecast prices the shorter range; the range rings of the tower sheet still show the nominal reach) and **reveal** `enemies.reveal` (`HERO.reveal × omen.reveal`).
2. **정예 특성.** `AFFIXES` (heal, dash, split, barrier, burrow) with their numbers; `affixesFor(type)` lists what a species may wear (a flier neither digs nor leaves a litter, a caterpillar already transforms, a mole already digs, a ladybug already heals, a boss none). `surprise.crownTags(c, index, plan)` returns, aligned with the saved crown plan, `{affix, wanted}` per crown: a crown wears an affix with probability `AFFIX.share` (0.5, by `mix(seed, index, SALT.affix + slot key)`; never in a stage's first wave, never in an ambushed wave, never in a wave that has a wanted crown (waves 3 and 5: no crown of it wears one), so a wave has at most one new event and a body at most one; with those exclusions about one crown in two of the remaining crowns wears one, fewer over a whole stage) and the kind is a second hash over its species' eligible list; the saved plan is untouched. `scheduledGroups` copies the tags onto the crown's schedule slot (`slot.affix`, `slot.wanted`, only on crowns), the spawner passes them to `spawn(..., decoy, affix, wanted)`, which sets the entity fields `affix` / `wanted: true` and the spawn event's `affix` / `wanted` **only when set**, and the private record (`m.affix`, `m.pace *= dash`, `m.barrier` hits left, `m.dig` the dig beat, `m.wanted` the escape distance in metres). Effects: heal joins the ladybug's healer list in `moveEnemies` (same scan, same `STATUS.healNeighbours` cap, the elite's row has the ladybug's three numbers); dash is the pace; burrow reuses the mole beat on `c.s.t` (`m.dig` replaces `a.ability.dig`) and toggles `e.hidden` (the existing `burrow`/`surface` status events); barrier is a `hit()` multiplier that is spent per non-`dot` hit (a venom tick neither is halved nor spends one; the black tier's first-hit shield is checked before it); split is `economy.splitUp` in `deaths()` (3 `AFFIXES.split.child` at the elite's `d` and lateral, side by side, `spawn` with `origin: 'split'`, then a `split` event; no random draw). The forecast rows (`s.wave.preview[]`) carry `affixes` (ids in plan order) and `wanted: true` only when a road has some. The damage forecast does not price an affix.
3. **매복.** `surprise.ambushAt(c, index)`: story stage 9+, wave `local` in `1 .. lastIndex-1`, no boss in the wave's groups (a visiting leader counts) and no `crunch`, `mix(seed, index, SALT.ambush) < AMBUSH.chance` (0.42, so about one eligible wave in three), and **not if the wave before is ambushed** (recursive, depth at most five; the first wave of a stage never is). Nothing it reads is rolled by the run's luck, so a retry of a later wave decides the same. `startWave` calls `planAmbush(c, index, groups, mod, schedule)` on the schedule it just built: the open ground road with a burrow that has the least scheduled health (ties: by id) is the quiet road; the staple species is the ordinary ground species with the most scheduled health (never an elite, a plated body, a weasel runner file, a pack, a guard or an escort); its latest `count` bodies (until `AMBUSH.hp` = 8% of the wave's health, at least `minCount` 3, at most `maxCount` 14) leave their places and re-enter the same schedule as slots on the quiet road with `origin: 'ambush'`, `AMBUSH.gap` (0.3 s) apart from `at = max(AMBUSH.min, span × (0.4 + 0.2 × hash))` (`span` = the last scheduled spawn), so the wave's body count and `pendingSpawns` do not change and the spawner's one-body-per-tick burrow rule does the rest. The plan rides on `c.schedules.get(row).ambush` (`{path, at, warnAt, count, enemy, warned, fired}`, never saved: a checkpoint is the wave boundary). `spawner()` emits `ambushWarn` at `warnAt` (`in` = `AMBUSH.warn` = 4 s) and `ambush` at `at`; the bodies' `spawn` events carry `origin: 'ambush'`. The preview does not show it.
4. **현상수배.** In waves `WANTED.waves` (3 and 5, 1-based) of a late stage one planned crown (`floor(mix(seed, index, SALT.wanted) × plan.length)`; none if the plan is empty) is wanted, **unless the wave is ambushed** (never two new events in one wave); no crown of a wanted wave wears an affix (`crownTags` gives an affix only when the wave has no wanted crown). `spawn` sets `e.wanted = true` and `m.wanted = WANTED.escape (0.75) × route length`; `moveEnemies` sets `e.wanted = false` and emits `wantedLost` once when `e.d` passes it. `deaths()` calls `wantedPayout` for a body whose `e.wanted === true`: `amount = round(cratePurse(c, e.wave) × WANTED.purse)` (0.75) through `pourAcorns(c, amount, true)` (a rain around the hero; a second rain falls as a shower), every hero skill cooldown reset (as a big crate's ult prize does), then `wantedKill {id, x, z, amount}`. There is no slot roll; the rain's pieces draw positions from the run stream like any acorn drop (the payout itself is a function of the wave and the stage). A rain never exceeds `crateMaxPurse`, so `validRain` still accepts a checkpoint taken mid-rain.
5. **UI and view.** `briefing.js` `chapterBrief(stage)` returns `omen` ({id, name, icon, line, rules} or null) and `surprises` (three `{icon, text}` lines, only for stage 9); `screens.js` renders them as tips (the omen's in snow blue). `ui/index.js` keeps a chip in `.ag-streak` (`omenHud`: icon and name, the rule as its title and as a tap's notice), names the first appearance of each affix and of the first wanted elite once per session (`surprisesSaid`, not saved), shows the forecast's affix badges and gold ring after the crowns, and handles `ambushWarn` (a red banner, kind `ambush`, haptic), `wantedKill`, `wantedLost` and `split`. `view/disable-marks.js` draws `elite()` (a disc and ring in the affix colour, a glow, the glyph over the head; a healer's ring is its real 3 m; a wanted body's gold disc whose arc runs down toward its escape distance and a gold star) and `ambush()` (the named burrow's red disc, filling ring, expanding rings, glow and a `bang` glyph for the warning's seconds); `view/enemies.js` calls `elite()` for any visible body with `affix` or `wanted`; the glyphs (`plus`, `chevron`, `burst`, `shield`, `mound`, `bang`) join the icon atlas of `disable-looks.js` `ICONS` (15 of 16 cells). Everything reuses the effects' layers and the one icon layer; nothing allocates per frame. `audio` maps `ambushWarn` to the rush warning, `ambush` to the roar and `wantedKill` to the gold jackpot chime.
6. **Save compatibility.** No new save or checkpoint field; a checkpoint of the build before 3.1.8 loads and plays (the omen, the affixes, the ambush and the wanted ring are all recomputed from the seed and the wave). The stage digest changes (`CHAPTERS[i].omen` is a hashed field), which the 3.1.9 balance pass re-records.

## 29. 3.1.9 the balance pass (docs/balance-report.txt BALANCE-3.1.9)

No rule, save or checkpoint field changes (`RULES_VERSION` stays 14); every number below is data, and the practice boards and stage snapshots were re-recorded.

1. **Layout copy and lifts.** A saved crown plan names a wave's groups by `[groupIndex, slot]`, and a wave's layout is decided by health (`stage 2` regular 9.95 → 10.2 already moves two waves), so `waves.js` `arrange` reads `LAYOUT` (`tuning.js`: `chapterHpMul`, `bossHpMul`, `returnBossHp`, `finaleHpByBoss` copied from the 3.1.8 table before anything else touches it) and `late.js` `LIFT` multiplies the live `TUNING` after the copy: `animals` (`chapterHpMul`), `speed` (`speedMul`), `finale` (`bossHpMul`), `visiting` (`returnBossHp`), `slots` (a late finale's leaders by lineup position, on top of `LATE.leaderWeight`), `pace` (`TUNING.finaleBossSpeed[stage][species]`), `visitPace` (`returnBossSpeed`). A missing stage is 1. `tests/data.test.mjs` checks live = layout × lift for every stage; `tests/variants.test.mjs` still pins the layout.
2. **Leader pace.** `sim/enemies.js` `spawn` sets `m.bossPace` from `returnBossSpeed` for a visiting leader and from `finaleBossSpeed[chapter][type]` for a finale leader (1 when absent). A pace under 1 is allowed and used (the stage-15 mole king 0.85, the stage-18 boar 0.8): a leader's health is tied to its wave's front-share window (`checkWaves` keeps the first front's share in 0.4-0.5, a leader being most of a front's health), so pace is where the pass hands a stage from the leader that always leaks to the one it wants to leak (frost fox ×1.9 at 15 and ×1.8 at 18, owl ×2.2 at 13 and ×1.8 at 19, ant king ×1.8 at 12 and ×2.1 at 14, mole king ×1.5 at 11). Slot lifts that do move health: 10 owl ×6 and king beetle ×2, 11 mole king ×0.95, 13 owl ×2.5 and hedgehog king ×0.8, 16 owl ×9 and king beetle ×2.4 (the king beetle is the ballast that keeps the share), 9, 12, 15, 17, 18 as in `LIFT.slots`.
3. **What a leak costs (`LATE.bite`).** `economy.leaks`, story stages 9-20 only: a leaked animal bites `LATE.bite.animal` (1.2) times its species' bite (on top of the omen's `bite` and the crown's `WAVE.eliteBite`), a leaked leader `LATE.bite.leader[type]` (0.5 for the boar, mole king, crow king, ant king, frost fox, owl and hedgehog king; the king beetle has no entry and keeps its 80). Stages 1-8 and endless are unchanged. `targets.mjs` `ONE_LEAK` reads the smallest of them (19). `tools/stage-digest.mjs` hashes `LATE.bite` into the digests of stages 9-20 (not 1-8), so retuning it fails the "inputs changed" check until `stage-check --snap --record`.
4. **Famine** `RULES.famine.bite` 1.4 → 1.2 (the late animals' 1.2 stacks on it), in `omens.js` and the two player lines that name it; `AFFIX`, `AMBUSH` (chance 0.42, 8% of the wave, 3-14 bodies) and `WANTED` (purse 0.75) are unchanged: the samples fell every ambush body, guard and affixed elite, so the pass left them as designed (`balance-report.txt` 3d).
5. **Field limit.** The frost fox's look-alikes (`clones`) and a 분열 elite's litter (`splitUp`) only spawn while `s.enemies.length < WAVE.fieldLimit` (stage-check read 301 and 302 animals at the fox's half health and in a crowd).
6. **Gates (`tools/targets.mjs`).** `lateBites` (normal medians of stages 9-20: at most 3 of 12 untouched, mean ≤ 80), `goodClearsOk` and the good losses (≤ 3 of 24 late samples, not all one stage's), `loneSpike` (stage 11 the unique minimum of 9-19 in both profiles and more than `ONE_LEAK` under the typical stage), `nonBossShare` (≥ 10% of the late barn loss from non-leaders), `continuousBitten` (fun-metrics: ≥ 4 of the stages 13-19 end below barn 100) and `killWeight` (a killed soldier ant counts as `antsPerSoldier` = 58/9 ants in the kills-a-minute floor of 300 + 5 a stage). `stage-check` prints them and records the bite tables of the normal and good samples in `tools/stage-snapshots.json`; `validate-data` reads the recorded ones.
7. **3.2.0.** Every leader's health is halved (`LIFT.leaderHp`), the multi-leader finales' slot table is rewritten (levelled seats), leaders walk `LEADER_PACE` faster and the layout validators price leaders at `LAYOUT`: section 30.

## 30. 3.2.0 the boss track: half health, levelled seats, 마지막 질주 and 대장의 함성 (owner: "보스몬스터들이 체력이 너무 비정상적으로 많은거같아 절반정도로 낮춰줘야 될거같아")

No rule, save or checkpoint field changes (`RULES_VERSION` stays 14; a 3.1.9 save loads and plays); everything below is data and private state. The numbers are first-pass: the batch's full simulation and balance pass re-records the snapshots and tunes every knob named here.

1. **Half health, one knob.** `late.js` `LIFT.leaderHp` (0.5, a number, not a per-stage table) multiplies `bossHpMul` and `returnBossHp` in `tuning.js` `liftTuning` for stages 1-20, on top of `LIFT.finale` / `LIFT.visiting`: every finale leader, every visiting leader, the bear and (through stage 8's row) the endless forest's leaders. `LAYOUT` is untouched, so no wave group moves and a saved crown plan stays valid (`tests/variants.test.mjs`). `tests/data.test.mjs` checks live = layout x lift x `leaderHp` for every stage.
2. **Levelled seats.** `LIFT.slots` has an entry for every multi-leader finale (stages 5, 6, 7 and 9-19), applied in `liftTuning` after the layout copy: each leader holds 20-60% of its finale's leader health (a pair 59/41, a trio 45/30/25) and the finale's total is half of 3.1.9's (`tests/data.test.mjs` pins both with the 3.1.9 totals). A slot factor is `share wanted x half the 3.1.9 total / the leader's own half-health`: changing one share means changing its factor and keeping the sum. The role-by-role reasons are the comment on the table in `late.js`. Slot factors are allowed up to 30 (a decoration lifted to its seat); other lifts stay under 12.
3. **The validators' rule.** A wave's front share (`checkWaves`) and a stage's exposure-adjusted pressure (`checkPressure`, `pressureIndex`) are rules of the layout, so `tools/validate-data.mjs` prices leaders with `LAYOUT`: `layoutLeaders(tuning)` swaps in `LAYOUT.bossHpMul`, `returnBossHp` and `finaleHpByBoss` (the pressure rule, the animals as live), `layoutWave(tuning)` also `LAYOUT.chapterHpMul` (the front-share window, a wave priced entirely as the layout builder `waves.js roomy()` prices it). A leader's live health (`LIFT.finale`, `visiting`, `leaderHp`, `slots`) is therefore threat tuning, bounded by the measured gates of `tools/targets.mjs` and by nothing in `checkWaves` / `checkPressure`; `healthByRoad`'s own default stays live (tests that compare it to a spawn still do). `tests/data.test.mjs` shows that lifting every leader number changes no front share and no pressure index, and that for a wave without a leader the animals' lift moves a front share by under 0.002 (the story health cap on the mice and ants). 3.2.0 raised stage 10's `LIFT.animals` 1.2 -> 1.3: with leaders at `LAYOUT` the owl and king beetle of stage 10 no longer carry the pressure rule that 3.1.9's slot lifts met for it (0.763 of stage 9, 0.8 needed).
4. **Leader pace.** `late.js` `LEADER_PACE` (`early` 1.3 for stages 1-8, `late` 1.25 for 9-20, `still` bear and king beetle): in `liftTuning` a finale leader whose `LIFT.pace` entry is 1 (or missing) gets `finaleBossSpeed[stage][species]` = the default, a stage whose `returnBossSpeed` is 1 after `LIFT.visitPace` gets the default (an unused entry in a stage with no visiting leader). Entries above 1 and below 1 stay as the balance pass wrote them. `sim/enemies.js` `leaderPace(c, type, wave)` reads the table for the spawn (`m.bossPace`, as before) and for `damage-forecast.js`, which now prices a leader's walk with it and its wave's animals with `ROAR.mult` (assuming the leader lives through the wave).
5. **마지막 질주.** `constants.js` `LAST_STAND` = `{ at: 0.3, brace: 1, mult: 2.2, run: 6, except: ['bear'] }`. `moveEnemies` calls `lastStand(c, e, m, boost)` for every leader with a HUD record (a look-alike has none): the first tick its `hp` is at or below `at` x `maxHp` (and above 0) it sets `m.stand` 1, `m.standT` `brace`, `hud.stand` 1 and emits `bossAbility` `brace` and returns speed multiplier 0 for `brace` s (60 ticks, the trigger tick included); then `m.stand` 2, `hud.stand` 2, `bossAbility` `sprint`, multiplier `max(boost, mult)` for `run` s (360 ticks; `boost` is the leader's own speed-up: boar charge, curl, hunt, enrage: they never stack); then `m.stand` 3 for good (once per leader; healed above 30% and wounded again it does not repeat). The multiplier multiplies the leader's own pace (`bossPace`, tier, speedMul), so honey and slows (`e.slow`), freezes, stuns and the log roll still act on it, and the timers run while it is held. Bosses are outside `THREAT.maxSpeed` (only animals are capped), so the sprint is real. Private state: `m.stand`, `m.standT` (spawn record), `hud.stand`, `hud.standT` (HUD record, mirrored each tick while it lasts); nothing is saved (a boss and its HUD are not in a checkpoint). No random draw.
6. **대장의 함성.** `constants.js` `ROAR` = `{ mult: 1.08 }`. `moveEnemies` collects the waves of the leaders that are alive and have not reached the door (`c.s.bosses` entries; a look-alike is not one) into a module scratch array and multiplies, inside the animals' `THREAT.maxSpeed` cap, the pace of every non-boss animal of those waves (`e.wave`, the same global wave index: its escorts and what its summons and flank add, never another wave's animals); it ends the tick the last leader of the wave dies or leaks. `hud.roar` counts the animals quickened now (the bar's line shows only while it is above 0). The scratch arrays are rebuilt each tick: no per-frame allocation.
7. **HUD, view, sound.** The HUD record gains `stand`, `standT`, `road` (the share of the road still ahead, written each tick) and `roar`. `ui/boss-hud.js`: `phaseLines(type)` gives the lines on the bar (the king beetle's shells, the half-health phases, the bear's rage and the last stand at `LAST_STAND.at`); one marker per bar sits at `road`; the pill says `준비!` / `질주!` for the leader that braces or runs (and follows it), and gains `ag-sprint`; the banner has a roar line (`.ag-boss-roar`, `LEADER_RULES.roar`, `text.js`) while `hud.roar > 0`. `view/disable-marks.js` `roar()` (two marks on the existing `marks` layer, the leader's own colour) and `stand()` (ten dots along the road ahead with a sweep, the `bang` icon, a glow: marks, one icon and one glow per leader, no new layer or draw call); the colour is `view/disable-looks.js` `leaderLook(type)` (the bear's white slam, never a red). Sound: `brace` plays the roar, `sprint` the charge. `ui/index.js` tells `LEADER_RULES.roarToast` the first time a leader arrives in a run and `standToast` the first time one braces (`surprisesSaid`, in memory, not saved); the briefing's details list the two rules (`LEADER_RULES.briefing`).
8. **Stage digest.** `LAST_STAND` and `ROAR` are exports of `constants.js` and so part of the `rules` the digest hashes; the tuning (`bossHpMul`, `returnBossHp`, `returnBossSpeed`, `finaleBossSpeed`, `finaleHpByBoss`) was hashed already. Every recorded stage snapshot is stale until the final pass runs `stage-check --snap --record` ("inputs changed").

