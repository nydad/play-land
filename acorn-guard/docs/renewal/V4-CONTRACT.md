# V4 contract: a compact Y map, 8 stages of 6 waves

Status: the working spec for the v4 build (2026-11-29 night). It replaces the "one road that keeps growing" part of
V3-PLAN.md / V3-CONTRACT.md. Everything else in V3 stays: the captain, walk-up sites (no pads), the trait roulette at
roulette points (Lv3, 5, 7, ...), uncapped levels, hero skills that unlock by stage, the forest's push (PRESSURE).

## 1. Why (the owner's words after playing v3)

- "스테이지 3부터는 너무 곳간에서 멀어지는거같아 무조건 길을 넓히는게 답은 아닌거같아 차라리 양쪽에서 나오도록 하되 중간에서
  하나로 연결되는 Y자 길같은걸로" → no more lengthening road. Two burrows, left and right, whose roads join into one trunk.
- "맵이 너무 커지고 타워지을곳이 많아지니까 효율도 떨어지고 별론거같아" → a small map, few and good sites.
- "웨이브가 10개씩 되는거 지겨운거같아 차라리 6~8개정도로 하고 좀더 속도감있게해줘 스테이지를 8까지" → 8 stages.
- He then chose (asked with sketches): **the burrows open one at a time** (stages 1-2 the left burrow only, stage 3 the
  right burrow opens and the Y is complete, after that the map stays and only the animals change), **about 24 tower
  sites**, **6 waves per stage, about 4 minutes a stage**.
- "스테이지가 넘어가면 ... 체력이 보통 늘어나면안되고 굉장히 늘어나야 의미가 생길거같아" → each stage must be clearly harder than
  the one before (section 6).
- Words: he says 스테이지, never 장. Player-facing text says "N스테이지" / "스테이지 N".

## 2. Map (src/data/map.js)

World units are metres; +x is right, +z is toward the bottom of the screen; the barn stays at (0,0) with its door at
`barn.doors.N = [0,-3.6]`. The whole fight is within about 28 m of the barn.

```
JUNCTION = [0,-19.5]
TRUNK (junction to barn door, shared by both roads, 28.9 m):
  [0,-19.5] [0,-14.5] [-6.5,-14.5] [-6.5,-8.5] [0,-8.5] [0,-3.6]
LEFT branch (burrow to junction, 34.5 m):
  [-21,-19] [-13,-19] [-13,-26] [-5,-26] [-5,-19.5] [0,-19.5]
RIGHT branch (burrow to junction, 35.5 m):
  [21,-21] [13,-21] [13,-27.5] [5,-27.5] [5,-19.5] [0,-19.5]
```

- `paths` has two ground roads, each a complete route from its burrow to the barn door:
  `{ id:'L', name:'왼쪽 숲길', chapter:1, air:false, points: LEFT + TRUNK[1:] }` (63.4 m) and
  `{ id:'R', name:'오른쪽 숲길', chapter:3, air:false, points: RIGHT + TRUNK[1:] }` (64.4 m).
  `path.chapter` is the stage at which the road opens. Add `trunkD` to each path (the distance along it where the shared
  trunk begins: 34.5 for L, 35.5 for R) and export `ROADS = ['L','R']`, `JUNCTION`. Keep `ROAD_ID` exported as `'L'`
  (the first road) so old imports keep working; nothing may assume it is the only road.
- `burrows`: one per road, never moving: `{ pathId:'L', chapter:1, x:-21, z:-19, yaw, spawnD:0, entryPointIndex:0 }`,
  `{ pathId:'R', chapter:3, x:21, z:-21, yaw, spawnD:0, entryPointIndex:0 }`. "The burrows of stage n" = those with
  `chapter <= n`. `BURROW` (dust 5 m, no site within 6 m, area damage x0.5) applies to every open burrow.
- `bounds = { minX:-28, maxX:28, minZ:-34, maxZ:12 }`.
- `regions` (where the captain may walk, which grove is open), any number of rectangles per stage:
  `{ chapter:1, rect:[-26,-32,4.5,10] }`, `{ chapter:1, rect:[4.5,-16,17,10] }`, `{ chapter:3, rect:[4.5,-32,26,-16] }`.
  Code that indexed `regions[4]` for "the whole map" uses `bounds`; code that treated `regions` as "one entry per
  chapter" iterates the stages (1..8) instead.
- No stream: `water = []`, `bridges = []` (keep the arrays and the code paths; the validator no longer needs a river).
- Sites (`plots`): 24 tower sites and 3 orchard sites. `chapter` is the stage that opens the site. Ids starting with
  `H` are high ground (range x1.35, the mound), ids starting with `T` are orchards (trees only), as today.

  | id | x | z | stage | | id | x | z | stage |
  |---|---|---|---|---|---|---|---|---|
  | A1 | -1 | -11.75 | 1 | | B4 | -2.25 | -25.5 | 2 |
  | A2 | -7.75 | -20 | 1 | | C1 | 9.5 | -22.5 | 3 |
  | A3 | -6 | -5.75 | 1 | | C2 | 15.75 | -25.25 | 3 |
  | A4 | -10.25 | -22 | 1 | | C3 | 2.25 | -25.5 | 3 |
  | A5 | 2.25 | -12.75 | 1 | | C4 | 9.5 | -30.25 | 3 |
  | A6 | -8.5 | -16.5 | 1 | | C5 | 15 | -18.25 | 3 |
  | A7 | -2.75 | -5.75 | 1 | | C6 | 8 | -19.5 | 3 |
  | A8 | -16.5 | -24 | 1 | | H2 | 5.5 | -12.5 | 4 (high) |
  | A9 | -2.25 | -22.25 | 1 | | D1 | 6 | -16.75 | 4 |
  | H1 | -12.25 | -13.25 | 2 (high) | | D2 | -9.75 | -28.75 | 4 |
  | B1 | 2.75 | -16.75 | 2 | | D3 | -11.75 | -16.5 | 4 |
  | B2 | -9.25 | -11 | 2 | | T1 | -9.5 | -2.5 | 1 (orchard) |
  | B3 | 1 | -22.25 | 2 | | T2 | 8.5 | -5.5 | 2 (orchard) |
  |  |  |  |  | | T3 | 9.5 | -9 | 3 (orchard) |

  These seats cover 11.5-27.5 m of road each with a 6.6 m reach (median 18 m; tools/site-seats.mjs explains the
  measure). A1 is the opening site (the best seat of stage 1). `heroStart = [1.5,-6]` (outside PAD.reach of every site).
  Sites may be nudged by up to 0.5 m if a clearance rule needs it; the count, the stage of each site and the spread
  (trunk and junction first, the right branch at stage 3) must stay.
- `pad` (the standing spot beside a site; there are no pad models): 2.25 m from the site centre, on walkable ground on
  its road side, at least 0.6 m nearer its own site centre than any other site's centre. Generate it by rule.
- Crate spots and scenery stay procedural (they already avoid roads and sites); keep their counts within the
  validator's limits scaled to the smaller map (decor 300-550, crate spots 24-36), and keep the forest gate that opens
  the right grove at stage 3.

## 3. Stages (src/data/chapters.js: `CHAPTERS`, 8 entries) and waves (src/data/waves.js: 8 x 6)

| stage | opens | towers unlocked | hero skills | new animals | finale (wave 6) |
|---|---|---|---|---|---|
| 1 | left road, sites A*, T1 | sling, cannon, tree | honey | mouse, weasel, ant | boar |
| 2 | sites H1, B*, T2 | lantern, fountain | + rally | mole, snail, raccoon | moleking |
| 3 | right road, sites C*, T3 | hive | + ult (barrage) | crow, caterpillar (butterfly) | crowking |
| 4 | sites H2, D* | shroom | (same) | beetle, hedgehog, ladybug | kingbeetle |
| 5 | - | mirror | + logRoll | crowned elites of every kind | boar and moleking together |
| 6 | - | - | all | - | crowking and kingbeetle together |
| 7 | - | - | all | - | boar, moleking and crowking |
| 8 | - | - | all | - | bear (the last wave of the game) |

- Each stage has exactly 6 waves; wave 6 is the finale. 48 waves in the run (`s.wave` global indices 1..48).
- Build the 48 waves from the 50 authored ones (groups, lessons, champions) so no animal mix is lost. Old chapter c,
  wave w is written c-w:
  stage 1 = 1-1, 1-2, 1-3, 1-5, 1-7, 1-8; stage 2 = 2-1, 2-2, 2-4, 2-6, 2-9, 2-10; stage 3 = 3-1, 3-2, 3-4, 3-6, 3-9,
  3-10; stage 4 = 4-1, 4-2, 4-4, 4-6, 4-9, 4-10; stage 5 = 5-1, 5-2, 5-3, 5-4, 5-5, then a finale made of 5-6's escort
  plus boar and moleking; stage 6 = 5-6, 5-7, 5-8, 4-8, 5-9, then 5-9's escort plus crowking and kingbeetle; stage 7 =
  3-8, 4-7, 5-10, 5-11 and one more late mix, then 5-11's escort plus boar, moleking and crowking; stage 8 = 5-8, 5-9,
  5-10, 5-11, 5-11 with more elites, then 5-12 (bear). Returning bosses use the stage's `bossHpMul`; a finale with two
  or three bosses staggers them 12-15 s apart. Lessons (`tip`) that mention things that no longer exist are rewritten.
- Sides. Stages 1-2: every group uses road `L`. From stage 3 every wave uses both roads: split a wave's groups between
  `L` and `R` so each side gets 40-60 % of the wave's health, alternate which side the heavier half takes from wave to
  wave, and send a boss down one road (alternate L/R between stages; stage 3's crowking comes out of the new right
  burrow; two bosses in one wave take one road each). Flyers follow their road as today.
- Pace (the owner: "좀더 속도감있게"): a stage should take about 4 minutes of bot play (3.5-5), the run about 35-40
  minutes. Countdown between waves 5 s (stage 1: 6 s), `TUNING.tempo` and `intervalMul` tightened so a wave's spawning
  lasts 18-32 s, `WAVE.autoNext` unchanged unless it stretches a stage. The briefing still waits for the player.
- Stage names, intro and clear lines: short natural Korean in the tone of the existing ones (해요체), about the forest
  road by the barn, the second burrow at stage 3, first frost / night / snow toward the end. No "N장".
- `unlockChapter` in src/data/towers.js follows the table. `chapterSkills`/`newChapterSkills` follow the table.
- `ENEMIES` DEBUT stages follow the table (tiers: a species returns one tier higher each later stage, capped at the
  last tier, as today).

## 4. Simulation (src/sim, src/game)

- `routes(map, stage)` returns every ground road with `open: path.chapter <= stage` (all open in endless),
  `spawnD: 0`, `burrow: true`, `trunkD`. Nothing grows; `entryPointIndex` is 0.
- State: `s.openPaths` lists the open road ids (as before v3). `s.road` stays as "the first open road"
  `{ pathId:'L', spawnD:0, endD }` for old readers, and `s.roads = [{ pathId, spawnD:0, endD, trunkD }]` lists the open
  ones; `chapterStart` carries `newPaths` (['R'] at stage 3) and `roads`.
- Spawning uses the group's `path`; a group whose road is not open yet is a data error (validator).
- Dust cover, the no-build radius and the spawn mouth use the animal's own road and burrow.
- Everything that measures road cover (site advice, `towerNeeds`, `recommend`, the first site, branch advice, the
  bots, the tray's "길을 얼마나 덮는지") sums over the open roads; the trunk therefore counts once per road that uses
  it, which is the traffic it really sees.
- The log roll rolls along the road nearest the captain toward that road's burrow; honey, barrage and rally are
  unchanged.
- PRESSURE (the forest's push) is unchanged: a walker's depth is measured on its own road.
- `practiceSim(stage)` builds the board for stages 1-8 (its garrison is a plausible defence of the stages before, on
  the 24 sites, with traits and levels to match the acorns a player has had by then).
- Saves: `RULES_VERSION = 15`; the checkpoint validates roads, sites and stage counts from the data, not from
  literals. Records are kept for 8 stages.
- No literal 5, 50 or 'N' may stand for "number of stages", "number of waves" or "the road" anywhere in src/.

## 5. View and UI

- Terrain draws each open road once (the trunk is not drawn twice), a burrow at the head of each open road (the right
  one appears at stage 3 with the gate of its grove opening and a camera tour to it), and the smaller map's edge.
- The minimap shows every open road and burrow; edge arrows and the "next wave" preview say which burrow (왼쪽 굴 /
  오른쪽 굴) a group comes from when both are open.
- HUD: "N스테이지 · i/6". Title, records, share card and the guide speak of 8 stages.
- The stage-clear screen says "스테이지 N 클리어!".

## 6. Difficulty (to be calibrated last, with tools/depth-study.mjs and tools/chapter-check.mjs)

- `TUNING` arrays have 8 entries. First guess: stages 1-4 take today's chapter 1-4 values, stages 5-8 start from
  chapter 5's and grow: `chapterHpMul` x1.25 per stage from stage 5, `bossHpMul` x1.2 per stage.
- Targets for the good bot on each stage's practice board (3 seeds, PRESSURE on): barn 100 / 90 / 80 / 70 / 60 / 50 /
  40 / 30 (+-12), no retries before stage 5, the front (90th percentile) between 0.7 and 0.92 in every stage; the
  normal bot clears stages 1-4 and needs retries from stage 5; total health per stage grows by at least x1.6 per
  stage from stage 2 on. A stage that is easier than the one before it is a bug.
- Peak animals on screen at most 300 (fieldLimit), sim tick under 2 ms at the peak.

## 7. Who edits what

- CORE (data, sim, validator, tests): src/data/**, src/sim/**, src/game/**, tools/**, tests/**. Must end with
  `node tools/validate-data.mjs` PASS and `npm test` green, the bots clearing stage 1 and a practice board for every
  stage.
- VIEW: src/view/**, src/art/**.
- UI: src/ui/**, src/main.js, src/style.css, index.html.
- Nobody commits, stashes or resets. The main session integrates, checks in a browser and deploys.
