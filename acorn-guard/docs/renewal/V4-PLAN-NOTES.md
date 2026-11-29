> Note (2026-11-29 23:36): this plan was written for cutting the old 240 m growing road into 8 stages, BEFORE the owner chose the compact Y map. The map and stage design are superseded by V4-CONTRACT.md. Still useful: the list of places that assume five chapters, what the bots, practice boards and tools index by chapter, and the test failures to expect.

# Acorn Guard: 8 stages of 6-7 waves (plan)

Snapshot: working tree of `E:\workspace\play-land\acorn-guard` at 2026-11-29 23:16 (branch `slot-renewal`, save rules 14, 220 tests green). The other session changed sim/data until 23:09 (the forest's push `PRESSURE`, hive and mirror numbers), so every `file:line` below is a snapshot: find the quoted text, not the number. The working tree mixes CRLF and LF files (`core.autocrlf=true`); match text without assuming a line ending.

## 0. Verdict

The intended approach works, with one forced change to the cut and six edited wave rows.

- Cut: `[6,6,6,7,6,7,6,6]` (global waves 1-6, 7-12, 13-18, 19-25, 26-31, 32-38, 39-44, 45-50), not 6,6,6,6,6,6,7,7. Reason: `TUNING.countMul` is `[25, 24.7, 8.5, 8, 3]` and the wave rows are authored for those scales. A stage has one multiplier, so it may only hold rows of one scale class (25 / 8 / 3). That forces stage ends after old waves 18 and 38: 18 = 6+6+6, 20 = 7+6+7, 12 = 6+6.
- All 50 waves stay. Three rows move (so that every stage ends on a boss wave) and six rows get a small edit. With those edits the validator's existing rhythm rules still pass unchanged: first wave of a stage 0.80-0.98 of the last finale, middle waves 1.035-1.18, finale 1.25-1.35.
- The road stays 240.4 m with no new vertex. Burrows sit on existing corners (point indices 18, 16, 13, 10, 7, 5, 3, 0).

What was checked, all on scratch copies (the repo was not edited):

| Check | Result |
| --- | --- |
| Map with 8 folds, 8 regions, re-staged sites, through the 8-stage validator | `checkMap` passes (55 sites; also with 2 added sites, 57) |
| Re-cut waves and 8 stage records through `checkWaves` / `checkChapters` | pass, strict ratio rules kept |
| Sim core on that data, no code change: 8 stages, save round trip at every clear card | runs to wave 50 (`src/sim` is already generic for 8 long arrays) |
| `npm test` after the data change only | 193/220 pass, 27 fail |
| ... plus the practice garrison, bot regroup and first-guess tuning of §3 | 198/220 pass; the 22 left are listed in §3.7 |
| Normal bot on each stage's practice board, 3 seeds, mean minutes with retries | clears all 8: 4.2 / 5.2 / 5.0 / 5.6 / 5.1 / 6.7 / 5.5 / 8.0 = about 45 (today, same tool: 7.5 / 12.8 / 10.5 / 14.7 / 19.0 = about 65) |

Not checked: the view, the UI, the browser build, a full bot run through all stages (the tools are 5-chapter only), real-phone frame rate.

Biggest obstacles:
1. Scale classes (above) fix the cut and make stages 2 and 5 "bridges" between old chapters with very different HP and coin scales (chapterHpMul 2.95 vs 11.2). Their numbers are judgment calls, not interpolation.
2. Late stages are bound by how fast the garrison kills, not by the schedule. With about 300 animals alive (`fieldLimit`) the spawner stretches a 37 s wave: stage 6 waves took 34, 38, 49, 39, 57, 63, 59 s and stage 8 waves 39, 40, 55, 97, 98, 127 s. A lower tempo, a weaker boss and 13 % fewer animals together took about half a minute off stage 6 and one minute off stage 8. What moved stage 8 more: wave health -27 % with the bear at -38 % (9.1 -> 7.0 min), and `fieldLimit: 420` on top (6.3 min). See D9.
3. The bot (`src/sim/bot.js`), the practice boards and all measuring tools index by chapter 1-5. Nothing can be tuned until they are regrouped.

Scratch aids (may be deleted, the plan does not depend on them): `C:\Users\hik90\AppData\Local\Temp\claude\12e2888882de86ca\0eb23597-94f7-4a17-acea-a77a22480f63\scratchpad\an\` holds `mkmap.mjs`, `proposal.mjs`, `applyA.mjs`, `applyB.mjs`, `applyBot.mjs` (the exact edits used in the dry run); `C:\Users\hik90\AppData\Local\Temp\claude\12e2888882de86ca\0eb23597-94f7-4a17-acea-a77a22480f63\scratchpad\copy8\` is the patched copy of `src`, `tests` and `tools`.

## 1. Stage table

"Old row" = old chapter.wave; `*` = edited row (list below). All wave rows are in `src/data/waves.js:17-80`.

| St | Name | Old rows, in order | Global | Finale boss | Towers unlocked | New skill | New animals | Road m (new) | Sites |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 도토리 곳간 | 1.1 1.2 1.3 1.4 1.5 1.8* | 1-6 | boar | sling, cannon, tree | honey | mouse, weasel, ant | 60.9 | 14 |
| 2 | 다람쥐 마을 | 1.6 1.7 2.1 2.2 2.3 2.5* | 7-12 | moleking (first visit) | lantern | rally | mole, snail | 89.4 (+28.5) | 8 |
| 3 | 개울가 | 2.4 2.6 2.7 2.8 2.9 2.10* | 13-18 | boar (returns) | fountain | ult | raccoon | 119.4 (+30) | 5 |
| 4 | 개울 건너 | 3.1 3.2 3.3 3.4 3.5 3.6 3.10* | 19-25 | crowking | hive | - | crow, caterpillar, butterfly | 145.4 (+26) | 8 |
| 5 | 버섯 숲 어귀 | 3.7 3.8 3.9 4.1 4.2 4.3* | 26-31 | moleking (returns) | shroom | logRoll | beetle, hedgehog | 175.4 (+30) | 5 |
| 6 | 버섯 숲 | 4.4 4.5 4.6 4.7 4.8 4.9 4.10 | 32-38 | kingbeetle | - | - | ladybug | 194.4 (+19) | 7 |
| 7 | 서리 내린 언덕 | 5.1 5.2 5.3 5.4 5.5 5.6* | 39-44 | crowking (returns, with the 48 crowned animals already in 5.6) | mirror | - | - | 215.4 (+21) | 5 |
| 8 | 첫눈 오는 날 | 5.7 5.8 5.9 5.10 5.11 5.12 | 45-50 | bear | - | - | - | 240.4 (+25) | 5 |

Bosses run 1-2-1-3-2-4-3-5: every stage ends on exactly one boss, so the rule "finale = one boss = `CHAPTERS[i].boss`" stays as it is and nothing needs a "no boss" branch. A returning boss needs no code: its health is `bossHpMul[stage]`. It looks the same as before (no tint); the lesson line announces it.

Edited rows (exact):

| Row | waves.js line | Change | Raw HP |
| --- | --- | --- | --- |
| 1.8 | 28 | delete the last group `runners(3, 30)`; row moves to the end of stage 1 | 449 -> 383 |
| 2.5 | 35 | `wave(` -> `lesson('두더지 왕이 초소 밑으로 숨어요. 흔들리는 초소 곁에 잠깐 서요.',`; append `line('mouse', 1, 20, 20), boss('moleking', 34)`; row moves to the end of stage 2 | 578 -> 610 |
| 2.4 | 34 | unchanged (raccoon lesson), becomes the first row of stage 3 | 552 |
| 2.10 | 40 | `boss('moleking', 40)` -> `boss('boar', 40)`; tip -> `'멧돼지 대장이 친구들을 데리고 돌아왔어요. 더 튼튼해졌어요. 포효하면 초소 곁으로 가서 깨워요.'` | 1164 |
| 3.10 | 52 | `line('snail', 12, 4, 43)` -> `line('snail', 5, 4, 43)`; row moves to the end of stage 4 | 2920 -> 2150 |
| 4.3 | 57 | `line('beetle', 7, 0, 36)` -> `line('beetle', 9, 0, 36)`; append `boss('moleking', 32)`; `wave(` -> `lesson('두더지 왕이 버섯 숲 밑으로 돌아왔어요. 등불을 켜 두고 흔들리는 초소 곁에 서요.',` | 3080 -> 3600 |
| 5.6 | 72 | `line('beetle', 18, 0, 45.9)` -> `line('beetle', 25, 0, 45.9)`; append `boss('crowking', 40)`; `wave(` -> `lesson('까마귀 왕이 왕관 쓴 까마귀 떼를 데리고 돌아왔어요. 하늘을 겨누는 초소를 응원해요.',` | 10510 -> 12330 |

Stage records (`src/data/chapters.js:11-52`), per stage: `skills` = honey / +rally / +ult / same / all four / all / all / all; `gift` = none (startMoney 720) / 450 / 400 / 250 / 200 / 150 / 200 / 150 (today 950+200+250+350 = 1750, new 1800); `buildTime` 0 then 20 (was 25); `countdown` 6 then 5 (was 8, 8, 7, 7, 7); `tour.seconds` 5 (3.5 is allowed and saves 10 s over a run).

Copy (draft, the owner may reword). Existing lines are reused where the place is the same:

| St | intro | clear |
| --- | --- | --- |
| 1 | (today's chapter 1) | (today's chapter 1) |
| 2 | (today's chapter 2 intro) | 두더지 왕이 흙 속으로 돌아갔어요. 개울가 친구들이 울타리를 열어 줘요. |
| 3 | 숲길이 개울가까지 열렸어요. 너구리가 도토리를 노려요. 옹달샘 분수로 발을 묶어요. | 멧돼지 대장이 씩씩대며 돌아갔어요. 개울 건너 친구들이 다리를 내려 줘요. |
| 4 | (today's chapter 3 intro) | (today's chapter 3 clear) |
| 5 | 숲길이 버섯 숲 어귀까지 열렸어요. 단단한 장수풍뎅이가 와요. 번개 버섯을 세워요. | 두더지 왕이 버섯 밑에서 꾸벅꾸벅 졸아요. 숲 안쪽에서 큰 날갯소리가 들려요. |
| 6 | 숲길이 커다란 버섯 사이로 한 굽이 더 이어져요. 무당벌레가 친구들을 치료해요. | (today's chapter 4 clear) |
| 7 | 숲길이 서리 내린 언덕까지 열렸어요. 왕관 쓴 무리가 와요. 햇살 거울로 오래 비춰요. | 까마귀 왕이 멀리 날아갔어요. 하늘에서 첫눈이 한 송이씩 내려요. |
| 8 | (today's chapter 5 intro) | (today's chapter 5 clear) |

## 2. Map (`src/data/map.js`)

Folds (line 15): each fold starts at its burrow, as today.

```js
const folds = [
  [[-7,-31.5],[-7,-24],[6.5,-24],[6.5,-16.5],[-6.5,-16.5],[-6.5,-9.5],[0,-9.5],barn.doors.N],
  [[-25,-21],[-25,-31.5]],
  [[-29,-15],[-15,-15],[-15,-21]],
  [[-20,2],[-20,-5],[-29,-5]],
  [[-23,9],[-10,9],[-10,2]],
  [[-12,17],[-23,17]],
  [[1,25],[-12,25]],
  [[8,27],[8,17],[1,17]],
];
```

| St | Burrow (x,z) | Point index | spawnD | New stretch |
| --- | --- | --- | --- | --- |
| 1 | -7,-31.5 | 18 | 179.5 | home loop, unchanged |
| 2 | -25,-21 | 16 | 151 | 10.5 + 18 m, bend at (-25,-31.5) |
| 3 | -29,-15 | 13 | 121 | 14 + 6 + 10 m, crosses the creek on the footbridge |
| 4 | -20,2 | 10 | 95 | 7 + 9 + 10 m (today's chapter 3 burrow) |
| 5 | -23,9 | 7 | 65 | 13 + 7 + 10 m, crosses the big bridge |
| 6 | -12,17 | 5 | 46 | 11 + 8 m (today's chapter 4 burrow) |
| 7 | 1,25 | 3 | 25 | 13 + 8 m |
| 8 | 8,27 | 0 | 0 | 10 + 7 + 8 m (today's chapter 5 burrow) |

Stretches are 19-30 m. With existing corners only, a shortest stretch of about 19 m cannot be avoided; a longer one needs a new vertex.

Regions (line 7). A later region must overlap the earlier ones by 2 m or more: a site or standing spot must lie inside one rectangle with a 1 m / 0.9 m margin, so two rectangles that only touch leave a dead strip (found in the dry run).

```js
const regions = [
  { chapter: 1, rect: [-13,-33,13,9] },
  { chapter: 2, rect: [-35,-34.5,-7,-19] },
  { chapter: 3, rect: [-36,-23,-7,-9] },
  { chapter: 4, rect: [-36,-19,-7,5] },
  { chapter: 5, rect: [-33,-1,2,13.5] },
  { chapter: 6, rect: [-33,-1,2,22] },
  { chapter: 7, rect: [-33,-1,4,28] },
  { chapter: 8, rect: [bounds.minX,bounds.minZ,bounds.maxX,bounds.maxZ] },
];
```

Sites (line 41, read at 22:23, 55 sites). Move rows between `beds(n, [...])` groups only; do not change a coordinate. A site must be 6 m or more from the burrow of its own stage and of every later stage, which is why W1, W6, W11 wait for stage 4, S1, S11, S3, H4 for stage 6, and E13, S13 for stage 7.

| St | Sites |
| --- | --- |
| 1 | H0 N1 N2 N3 N4 N5 N6 N7 N8 N10 N11 N12 N13 T1 (unchanged) |
| 2 | E1 E2 E3 E5 E11 S4 H1 T2 |
| 3 | E4 E6 E10 W2 W10 |
| 4 | W1 W3 W4 W5 W6 W11 H2 T3 |
| 5 | S2 S7 S10 S12 H3 |
| 6 | S1 S3 S5 S6 S11 H4 T4 |
| 7 | E13 S13 W12 W13 H5 |
| 8 | E12 X1 X2, plus two new rows: `['X3',4.5,14.25,1.59,1.59]`, `['X4',11.5,16.5,-2.25,0]` |

Without X3 and X4 the last stage opens 3 sites; both seats pass the validator (decision D4). Stages 3 and 8 have no high-ground site.

Other map lines:

| Line | Now | Becomes |
| --- | --- | --- |
| 31 | water `chapter:3` | stays 3 (the creek appears with stage 3) |
| 33 | footbridge `chapter:3` | stays 3 |
| 34 | big bridge `chapter:3` | 4 |
| 114 | `accepted < 8` crate spots per region | `accepted < 5` (8 regions x 5 = 40; the validator wants 35-45) |
| 128 | `regions[4].rect` meaning "the whole map" | `regions.at(-1).rect`. Left as is, every prop is clipped to region 5 and the forest drops from 565 props to 84 |
| 167-168 | festival `landmark(..., 5, ...)` | 8 |
| 193 | edge trees `[34,34,40,36,62]` | `[34,26,16,34,20,24,24,56]` |
| 194-206 | mushroom look `chapter === 4`, `scatter(4, 10, ...)`, `firstChapter(x,z) === 4`, `place(..., 4)` | a set `{5, 6}`; use `chapter` in those calls, 5 big mushrooms per stage, filter caps by `d.chapter === chapter` |
| 205 | brush `[31,27,30,65,32]` | `[31,20,12,28,30,36,18,30]` |
| 207 | closed forest `[0,60,70,64,100]` | `[0,44,22,62,30,36,34,90]` |

Result in the dry run: 582 props (500-800 required), 40 crate spots, 87 gate pieces (61 today; gates are generated from the rectangles). The forest layout changes everywhere because one random stream feeds crates and props.

## 3. Every place that assumes five chapters

### 3.1 `src/data/tuning.js:5-15`

| Key | Today | First guess | Rule |
| --- | --- | --- | --- |
| countMul | 25, 24.7, 8.5, 8, 3 | 25, 24.7, 24.7, 8.5, 8.25, 8, 3, 3 | the scale class of the stage's rows |
| intervalMul | 0.065, 0.06, 0.17, 0.23, 0.5 | 0.065, 0.06, 0.06, 0.17, 0.2, 0.23, 0.5, 0.5 | same |
| tempo | 0.8, 0.78, 0.75, 0.78, 0.82 | 0.58, 0.5, 0.5, 0.56, 0.52, 0.47, 0.54, 0.49 | mean spawn time per wave 34-42 s (today 45-66 s) |
| coinMul | 0.50, 0.171, 0.113, 0.129, 0.165 | 0.5, 0.23, 0.171, 0.113, 0.117, 0.129, 0.165, 0.165 | each stage pays what its rows pay today (stage 2 evens its two kinds of rows out) |
| waveStep | 8.8 x4, 22 | 8.8 x6, 22, 22 | same |
| chapterHpMul | 2.95, 11.2, 10, 7.35, 4.4 | 1.8, 5.1, 6.3, 6.5, 5.1, 3.3, 2.2, 1.7 | old value x (new spawn time / old spawn time) x 0.85, stages 6-8 a further 10-20 % down for pace; stages 2 and 5 are bridges |
| bossHpMul | 6.3, 20, 4.3, 5.5, 1.35 | 3.6, 5, 28, 3.3, 9.3, 2.8, 7.2, 0.6 | boss health in thousands: 8.6, 35, 67, 40, 65, 126, 86, 90 (today 15, 140, 52, 248, 203) |
| speedMul | 1.05, 1.365, 1.58, 1.68, 1.65 | 1.05, 1.2, 1.365, 1.58, 1.63, 1.68, 1.65, 1.65 | |
| ultCost | 4995, 5440.5, 7722, 18427.5, 21411 | 4995, 5200, 5440.5, 7722, 11900, 18427.5, 21411, 21411 | |
| treeMul | 0.75, 0.8, 0.86, 0.92, 0.96 | 0.75, 0.78, 0.8, 0.86, 0.89, 0.92, 0.96, 0.96 | |

`fieldLimit`, `xpBase`, `xpGrowth` unchanged. Totals this keeps (computed from the data): kill acorns 47,053 (today 47,088), wave purses 19,669 (identical), hero XP 78,940 (78,213), animals 16,384 (16,467). Total animal health drops from 72.8 M to 33.5 M because the waves are shorter. Damage needed per second, first wave to finale of each stage, in thousands: 0.3-0.6, 2.0-3.2, 5.3-11.3, 5.5-13.4, 10-22, 19-51, 18-46, 27-73 (today's chapter finales: 0.9, 12.9, 27.5, 68.5, 112.7).

The 0.85 comes from one measurement: with it, stage 1 leaves the normal bot a barn of 2-25 (the good bot keeps 100 at 1.7), about what chapter 1 leaves today (6-44). Stages 2-8 were only run on practice boards, which are too rich (barn 84-100 everywhere), so their difficulty is an untested guess; only their minutes were measured.

### 3.2 Other data (worker A)

| File:line | Now | Becomes |
| --- | --- | --- |
| `src/data/chapters.js:11-52` | 5 records | 8 records per §1 |
| `src/data/waves.js:17-80` | 5 arrays of 8/10/10/10/12 | 8 arrays per §1 |
| `src/data/constants.js:5` | `chapterDmg: 1.4` (hero damage x1.4 per chapter, 3.84 at the end) | `1.21` (3.80 at stage 8) |
| `:69` | `lateModFrom: 4` | `6` |
| `:73` | `retryGift` 40, 70, 110, 170, 240 | 40, 55, 70, 110, 140, 170, 240, 240. Left short, stages 6-8 silently give 0 |
| `:75` | `champChance` .45 .55 .6 .65 .7; `champTwo` .15 .25 .35 .45 .55 | .45 .5 .55 .6 .62 .65 .7 .7; .15 .2 .25 .35 .4 .45 .55 .55 |
| `:102` | `PRESSURE.stage: 0.92`, applied at every stage start (now 7 times, was 4) | keep; revisit in tuning (D7) |
| `:103` | `FEVER.kills` 104, 98, 98, 110, 130 | 104, 100, 98, 98, 104, 110, 130, 130 |
| `:109-111` | `ENDLESS.offset: 50`, 5 bosses | unchanged (still 50 story waves) |
| `src/data/enemies.js:52-54` | tier = chapter - debut chapter | add `ERA = [1,2,2,3,3,4,5,5]`; tier = `ERA[chapter-1] - DEBUT[type]`, `DEBUT` unchanged. Colours then change every two stages and each wave keeps today's tier (D3) |
| `src/data/towers.js:77, 87, 106, 124` | `unlockChapter` fountain 2, hive 3, shroom 4, mirror 5 | 3, 4, 5, 7 (lantern stays 2) |
| `src/data/perks.js:53, 56`, `src/data/text.js:75` | copy says 장 | 스테이지 (the UI already does); amounts unchanged (D6) |
| `tools/validate-data.mjs:26` | `bosses` used per chapter | add `stageBosses = ['boar','moleking','boar','crowking','moleking','kingbeetle','crowking','bear']`, use it at line 374 |
| `:30` | `chapterSizes = [8,10,10,10,12]` | `[6,6,6,7,6,7,6,6]` |
| `:42, 200, 202, 213, 307, 371, 439, 480, 482-483, 491` | literal 5 | one constant `STAGES = 8` |
| `:87` | every chapter needs a high-ground site with two views | only stages that have a high-ground site |
| `:334` | authored crowned groups only when `i===4` | `i>=6` |
| `:348` | spawn length `i===4 ? [40,70]` | `i>=6 ? [40,70]` |
| `:375` | `buildTime` 0/25, `countdown` 8/7 | 0/20, 6/5 |
| `tests/data.test.mjs:39-51, 56, 99` | five-long samples, `'... in chapter 4'` for S6 | eight-long samples, `'... in chapter 6'` |

### 3.3 Sim (worker B)

The lookups are already per chapter and work with 8 long arrays. Four of them fall back without an error when an array is short: `waves.js:214` (intervalMul -> 1), `:216` (tempo -> 1), `enemies.js:109` (speedMul -> 1.15), `economy.js:45` (waveStep -> 8.8); `combat.js:132` (ultCost) and `waves.js:85` (countMul) give NaN. The validator catches all of them once it is on 8.

| File:line | Now | Becomes |
| --- | --- | --- |
| `src/sim/checkpoint.js:17-18` | `RULES_VERSION=14` | 15, with a comment line "15 (v3.2): eight stages" |
| `src/sim/todo.js:66` | tree hint while `s.chapter<=2` | `<=3` |
| `src/sim/perks.js:12, 172`, `src/ui/perk-effects.js:60` | copy 장마다, ×장 | 스테이지 |
| `src/sim/waves.js:64` | no wave modifiers while `chapter<2` | keep (modifiers start at global wave 7, were 9) |
| `src/sim/waves.js:229` | spacing floor `g.minInterval` ignores tempo | keep now; lever for later (D8) |
| `src/sim/bot.js:7-21, 40-41, 58-59` | `orders` and `extras` with 5 rows, `orders.slice(1,4)`, `orders[4]` | 8 rows: a (site, family) pair goes in the row of the later of the site's stage and the family's unlock stage; `orders.slice(1,6)`, `orders[6]`, then `orders[7]` |
| `src/sim/bot.js:71, 84, 86, 205, 235` | `chapter<3`, `<=3`, `>=3` | `<4`, `<=4`, `>=4` |
| `:118, 142, 179, 388` | `chapter===5` | `>=7` |
| `:153, 172, 216` | `chapter===4` | `===5 \|\| ===6`; line 153 counts sites by the prefix `S`, but S4 is now a stage 2 site: use an explicit list |
| `:164` | `chapter>=4` | `>=5` |
| `:213, 214` | `chapter===3`, `>=3` | `===4`, `>=4` |
| `:215` | `chapter===2` | `===2 \|\| ===3` |
| `:337` | `chapter<=2` | `<=3` |
| `src/game/practice.js:11-20` | 4 garrison rows | 7 rows, same regroup rule; a tower may not appear before its family unlocks. With the old rows on the new data a jump to stage 6-8 throws (measured) |
| `:34` | `cp.seen` from `newEnemies` and `boss` | wrap in `[...new Set(...)]`: bosses now repeat, and a repeated id is a `badSave` (measured at stages 4-5) |
| `:35, 36` | `300 * (chapter - 1)`, `1 + (chapter - 1) * 5` | `170 * (chapter - 1)`, `1 + Math.round((chapter - 1) * 20 / 7)` |
| `src/game/save.js:42` | `Math.min(5, ...)` | `CHAPTERS.length` |
| `src/ui/share.js:40, 53, 94, 126, 156` | `<= 5`, `slice(0,5)`, `Array(5)`, `slice(0,5)`, `i <= 5` | 8 (from `CHAPTERS.length`); see §4 for the key |

### 3.4 View, UI, audio, main (worker C)

| File:line | Now | Becomes |
| --- | --- | --- |
| `src/main.js:24, 219` | `bounded(..., 1, 1, 5)` for `?chapter=` and `dock.jump` | `CHAPTERS.length` |
| `src/ui/screens.js:163` | record table `i<5` | `CHAPTERS.length` |
| `src/ui/screens.js:195` | copy 장이 바뀌어도 | 스테이지 |
| `src/view/terrain.js:531` | endless uses stage `5` | `this.map.burrows.length` |
| `src/view/terrain.js:543-544` | snow when `ch === 5`, `s.wave.total ?? 12` | last stage, `?? 6`; optionally a light frost (0.04-0.09) on stage 7 |
| `src/view/effects.js:491` | snowflakes when `s.chapter === 5` | last stage |
| `src/audio/index.js:46` | `state.chapter === 5` | last stage |
| `src/audio/music.js:3-6` | 5 rows of `{transpose, bpm}`; stages 6-8 would fall back to row 1 | 8 rows, e.g. 0/106, 2/108, -1/110, -3/112, 3/113, 5/115, -5/116, 7/118 |
| `tests/smoke.mjs:76` | `jump(5)` | `jump(8)` |

Already generic (no change): `STORY.chapters` (`src/data/text.js:5`), the checkpoint checks (`src/sim/checkpoint.js:131-157` read `CHAPTERS.length` and `WAVES`), minimap and regions (`src/ui/world.js:26-33`), ground shader rectangles (`terrain.js:199-213`), gates, burrow props, camera overview and tour, briefing (`src/ui/briefing.js`), boss banner and bar, skill unlock pop. The UI text already says 스테이지.

### 3.5 Tools (worker D)

| File:line | Now |
| --- | --- |
| `tools/fun-metrics.mjs:48, 61-63` | default chapters `[1..5]`, option pattern `[1-5]` |
| `:539, 549, 551, 555, 559-560, 565` | per-chapter targets: kills/min list of 5, total 55-65 min, barn `90 - 10 * ch`, wallet `[1,2,3,4]`, boss checks `[1,2,5]` and `ch === 3 \|\| ch === 4` |
| `tools/strategy-probe.mjs:556, 579, 594, 622-625` | "five chapters cleared", checks on chapter 2 |
| `tools/balance.mjs:40-41, 291, 307-333, 376, 458-463, 529-537` | option pattern, `end===5`, early = chapters 1-3, five knobs |
| `tools/chapter-check.mjs:106`, `tools/shot-game.mjs:79, 89, 212-251`, `tools/site-seats.mjs:55, 118, 125` | chapter 2/4, 3, 5 special cases; `ch <= 5` loops |

### 3.6 Tests: fixtures with five-long arrays (worker B)

`tests/v12.test.mjs:31`, `tests/v2.test.mjs:27` (`Array(5).fill(1)`), `tests/v2.test.mjs:396` (`[1,1,1,1,1]`), `tests/v2.test.mjs:42` (rules 14 -> 15), `:406` (`tempo > 0.5`; the first guess has 0.47-0.5, relax to `>= 0.4`), `tests/v12.test.mjs:220` (`FEVER.kills.length, 5`), `tests/sim.test.mjs:947` (`chapter:5` -> last stage), `:1131` (`chapterTimes.length, 5`). `tests/depth.test.mjs` builds its own five-chapter data and stays green.

### 3.7 Tests that fail after the change (measured)

Worker A's four: "ultCost accepts ... five", "speedMul ... five", "story chapter multipliers ...", "S6 covers the forest road ..." (all `tests/data.test.mjs`).

Worker B's eighteen:

| Test | Cause |
| --- | --- |
| save: "wave 30 replays its overlap call bonus exactly once" | stage 4 now starts at global wave 19 |
| save: "wave 2 rejects impossible skipped countdown time" | numbers written for countdown 8 |
| sim: "bot routes reach opened pads ... all 29 towers" | fake state `chapter:5` |
| sim: "all five chapters transition ..." | loops 5, expects old skill order |
| sim: "newElite fires once per run ...", "endless exhausted perk pool ..." | depend on production waves and tuning; inspect |
| v12: "§20.8 / D16 fever ..." | length 5 |
| v2: "v2 plot fit ...", "v2 growth advice ..." | build on E6 in stage 2; E6 is a stage 3 site (use E5) |
| v2: "v2 practice boards carry ..." | expects the old garrison rows |
| v2: "a champion in the last slot ..." | looks for beetles in `WAVES[3][2]`; use an ordinary stage 6 wave |
| v2: "high ground extends range ..." | wants two separate stretches; accept one of 20 m like the validator |
| v2: "v2.1 tiers ...", "v2.1 tier traits ..." | blue, purple, black are now stages 4, 6, 7 |
| v2: "v2.1 tempo ..." | five-long arrays and the 0.5 bound |
| v2: "v2.1 log roll ...", "a log breaks on its twelfth walker ..." | use stage 4; the log roll opens at 5 |
| v2: "practice, continue and retry derive skill access ..." | old skill schedule |

Old row -> new place, for re-pointing any test: 1.1-1.5 -> 1.1-1.5; 1.8 -> 1.6; 1.6, 1.7 -> 2.1, 2.2; 2.1-2.3 -> 2.3-2.5; 2.5 -> 2.6; 2.4 -> 3.1; 2.6-2.10 -> 3.2-3.6; 3.1-3.6 -> 4.1-4.6; 3.10 -> 4.7; 3.7-3.9 -> 5.1-5.3; 4.1-4.3 -> 5.4-5.6; 4.4-4.10 -> 6.1-6.7; 5.1-5.6 -> 7.1-7.6; 5.7-5.12 -> 8.1-8.6.

## 4. Save compatibility

- `RULES_VERSION` 14 -> 15 in `src/sim/checkpoint.js:18`. A story or endless save from rules 14 is refused on load, as at every earlier bump ("저장 기록을 읽을 수 없어서 새로 시작해요", the old blob is kept under `-bad`).
- The checkpoint shape does not depend on the stage count: `chapter` is checked against `CHAPTERS.length`, `stats.chapterTimes` is an open list, `plots` must match the map (57 with X3 and X4).
- Records (`acorn-guard-records-v1`, `src/ui/share.js:5`) hold `times[5]`. Old splits are for other wave ranges and must not sit under the new stage numbers. Recommendation: new key `acorn-guard-records-v2` with `times[8]`; on first read copy `total` and `endless` from v1 for both groups (fair, assisted), drop `times`, leave v1 in place. `total` matters: endless mode unlocks from it (`src/main.js:107`).
- Shared record links (`#r=`): `validRecord` allows up to 5 split times (`share.js:40`); allow 8. Old links stay valid.
- Per-chapter best towers in the save envelope: `normalizeMvpRows` keeps keys 1-5 (`share.js:156`); keep 1-8.
- At release: `public/sw.js` cache name, `package.json` version, Android versionCode (lead).

## 5. Work split

Before anyone starts: the other session stops and commits; `npm test` is green. All workers branch from that commit.

| Worker | When | Owns (nobody else edits these) |
| --- | --- | --- |
| A, data | first, alone | `src/data/*.js`, `tools/validate-data.mjs`, `tests/data.test.mjs` |
| B, sim and saves | after A | `src/sim/**`, `src/game/**`, `src/ui/share.js`, `src/ui/perk-effects.js`, `tests/{sim,depth,v12,v2,save,practice}.test.mjs` |
| C, screen | after A, beside B | `src/view/**`, `src/audio/**`, `src/main.js`, `src/style.css`, `src/ui/**` except B's two files, `tests/smoke.mjs` |
| D, tools then tuning | tools after A, beside B and C; tuning after B and C are merged | `tools/**` except the validator; in the tuning step also `src/data/tuning.js`, `src/data/chapters.js` (gift, buildTime, countdown), the per-stage rows of `src/data/constants.js`, `src/sim/bot.js` |

Worker A, in this order:
1. `tools/validate-data.mjs` per §3.2 (it then fails on the current data, which is expected).
2. `src/data/map.js` per §2.
3. `src/data/waves.js` and `src/data/chapters.js` per §1.
4. `src/data/tuning.js`, `constants.js`, `enemies.js`, `towers.js`, `perks.js`, `text.js` per §3.1 and §3.2.
5. `tests/data.test.mjs`.

Must leave passing: `node tools/validate-data.mjs` prints `8 chapters, 50 waves` and `PASS`; `node --test tests/data.test.mjs` all green; `node tools/chapter-check.mjs --chapter=1 --seeds=2` prints two result rows (the sim boots on the new data). Expected to stay red until B is done: about 23 tests in the other files (the 18 of §3.7 and a few that the practice-board fix clears).

Worker B, in this order: `src/game/practice.js`; `src/sim/bot.js`; `checkpoint.js` rules 15; `todo.js`; records (`save.js`, `share.js`, key v2 and the copy of `total` and `endless`); then the tests of §3.6 and §3.7. B does not change tuning numbers to make a test pass; a test that only passes with other numbers goes in B's report.
Must leave passing: `npm test` with no failure and no skipped test; `node tools/chapter-check.mjs --chapter=N --seeds=2` prints its result rows for N = 1 to 8 without an exception (a `FAIL` row is a tuning matter: report it); one new test that walks all eight stages through their phases (the renamed "all five chapters ..." test).

Worker C: §3.4, then look at the game.
Must leave passing: `npx vite build`; `node tests/smoke.mjs`; `node tools/v3-check.mjs`; screenshots at 390x844 of `?chapter=1`, `?chapter=4`, `?chapter=8&nosave` and of the record book with eight rows. Machine rules: read `E:\workspace\resmon\logs\status.json` first and start a browser only on `OK`, one browser at a time, stop it by process tree.

Worker D, tools step: §3.5. Options accept `--chapters=1-8`; every per-chapter list has 8 entries or is computed. New targets: total 35-48 min, stage 4-6 min, normal-bot barn at stage end `95 - 8 * stage` within 15, at least two damaged waves per stage, good bot no loss.
Must leave passing: `node tools/fun-metrics.mjs --seeds=1 --skill=normal --chapters=1-2` and `node tools/strategy-probe.mjs --seeds=1` run to the end (they need B's bot; D rebases on B before the final check).

Worker D, tuning step (alone): `AG_WORKERS=2 node tools/fun-metrics.mjs --seeds=5 --skill=all`, change numbers, repeat. `AG_TUNE='{"chapterHpMul":[...]}' node tools/chapter-check.mjs --chapter=N` overrides any `TUNING` key for one run without editing a file. After every change: `node tools/validate-data.mjs` and `npm test`. Deliver the last fun-metrics table and the numbers changed.

Lead: review (`rv` for everything; `rvx` for B's diff is justified, it changes save rules and migrates records), docs (`docs/renewal/V3-PLAN.md`, `CHANGELOG.md`, `docs/GAME.md`, `TODO.md`), version, deploy.

## 6. Risks and decisions

Decisions (recommendation first):

| # | Question | Recommendation | Other option |
| --- | --- | --- | --- |
| D1 | Finale of the three stages without their own boss | reuse bosses in the order of §1; no "no boss" branch anywhere | crowned-pack finales: needs `boss: null` handled in the validator, practice, tools |
| D2 | Which boss ends stage 2 | moleking there, boar returns at stage 3 (no boss twice in a row) | boar again at stage 2 and row 2.10 untouched (one edit fewer) |
| D3 | Tier colours | by era, two stages per colour: balance of each wave unchanged | one colour per stage: the first animals are black from stage 5 and about 20 % tougher from stage 3 |
| D4 | Last stage has 3 sites | add X3 and X4 | move W12 to stage 8 (4 and 4), no new site |
| D5 | Old records | new key, keep total and endless | keep the key: old chapter splits show as stage splits |
| D6 | Cards that pay per stage (300 and 100 x stage number) | leave: at most 2400 instead of 1500, small beside 16,000 kill acorns in stage 8 | scale down to 190 and 60 (the validator and a sim test pin 300 and 100) |
| D7 | The push eases x0.92 at each stage start, now 7 times | leave, measure | 0.95 |
| D8 | Weasel files keep a 0.6-0.84 s spacing floor that tempo does not shrink, so stage 2-3 waves vary 29-53 s | leave | scale the floor by tempo in `waves.js:229`: all waves 23-36 s, weasel files twice as dense |
| D9 | Stages 6 and 8 run about 6.7 and 8 minutes, over the 4-6 target | accept in the first pass; in the tuning step lower `chapterHpMul` of stages 6-8 first (the push raises health again if the player then dominates), then raise `fieldLimit` (300 -> 360-420), but only after a phone frame-rate check | fewer animals (`countMul`): measured, little effect |
| D10 | Fountain now opens at global wave 13 (was 9), barrage at 13 (was 19), log roll at 26 (was 29) | as in §1 | lantern and fountain together at stage 2 |

Risks:
- Balance is not known. Stage 1 is measured and is about as hard as today's chapter 1. Stages 2 and 5 are bridges, the practice boards say nothing useful, and the push (`PRESSURE`, up to x3 health when the player holds the road) hides errors on the easy side but not on the hard side.
- Stage 2 opens with old rows 1.6 and 1.7 at about 2.3 times their old health per animal (bridge scale, red tier) and with wave modifiers allowed. Watch the first two waves of stage 2 in the tuning step.
- The bot regroup is mechanical. The dry-run rows cleared every practice stage but were not tuned; the plan for stage 2 has no fountain and puts its first lantern at N1.
- B is the largest task (bot, practice, records, 18 tests). If it must be split: bot and practice plus `tests/v2.test.mjs` and `tests/practice.test.mjs` to a fifth worker, with `src/sim/bot.js` and `src/game/practice.js` moved to that worker's ownership.
- The forest layout and crate spots all move (one random stream). Screens and docs that show the old forest go stale; nothing in the tests pins a prop position.
- Endless mode uses the last stage's tuning row and replays the story rows, so it now meets 8 story bosses per lap and the shorter tempo. Not measured.
- Line numbers above will drift while the other session keeps editing; the dry run was built against the 22:23-22:44 files and the tower numbers changed at 23:09.
