# Mobile horde performance

## 3.3.0 detail: the small lives and cues of the field

View, audio and CSS only (the simulation adds nothing to a tick). Every effect is pooled (fixed arrays, the effects' particle and mark layers, the ambient `round` and `wings` layers) and capped by the graphics rung; `tests/phone-perf.test.mjs` pins the caps and that the per-frame paths allocate nothing, `tests/detail.test.mjs` the behaviour.

| What | full | phone (economy) | crowded |
|---|---|---|---|
| perched birds (`view/world-life.js`), 5 instances each, not drawn past 30 m | 6 | 3 | 0 |
| butterflies by day (3 instances each, a third under reduced motion) | 8 | 4 | 0 |
| fireflies, night omens and the autumn dusk (one glow each) | 14 | 7 | 0 |
| ground snow on the snow stages, particles a second (none under reduced motion) | 5 | 2 | 0 |
| acorn pops a frame (`fx.acornPop`) | 4 | 2 | 1 |
| confetti shower after a stage clear, pieces a second (3.4 s; none under reduced motion) | 34 | 14 | 6 |
| the shot's family bits at the muzzle (`SHOT_BITS`) | 1-3 | half | none |
| the fountain's ripples (rings per jet or pulse) | 3 | 2 | 1 |
| the footstep's second particle (a flick of grass or powder) | yes | snow only | snow only |

- **Animals.** The hit pose (`animal-fx.js hitPose`: one damped spring, a hop and a lean) runs only for a body hit in the last 0.26 s and the fidgets only for a frozen, stunned or honey-held body; both write into one shared object and the strength halves with `feel.motion`. A death's family pieces (feathers, shell bits, leaves) take the same `room()` as the old poof and number about the same (9-11 against 10-14).
- **Ambient.** In the snow stages the falling leaves go from 100 to 16 (6 crowded), which pays for the rest. The evening of `view/mood.js` is colour and intensity writes on parameters the scene already has (one `apply` a frame while a rule rules, as before; none otherwise once the day has settled).
- **Flags.** The cloth of the plots' pennants, the burrow banners, the bunting and the stage prop is one material, so all of the map's cloth is one more batch (+1 draw call) and the barn's bunting is one more skinned mesh on the barn's rig (+1), and the wave is two sines in the cloth's vertex shader. A tower's flag is left still: cloth on a skinned tower would add a draw call to each one.
- **Buttons.** One delegated `pointerup`; the press animation is CSS, off under `.ag-lean` and reduced motion.
- **Measured** (`tools/bench-player.mjs`, phone 390x844, 4x CPU throttle, SwiftShader, the practice stages 5 and 14 at seed 3, 10 s of play after the seek, 10 runs of each build interleaved with the build before): main-thread JS per frame p50 / p95 / p99, median of runs: stage 5 **18.8 / 39.3 / 55.8 ms before, 17.0 / 29.6 / 41.6 after** (13 towers, about 135 animals; the baseline's own p95 ranged 27-47 ms between runs), stage 14 **18.6 / 32.4 / 43.9 before, 20.8 / 38.1 / 47.6 after** (23 towers, about 137 animals; the baseline's p50 ranged 15.8-18.9 and the build with the evening tint switched off measured 19.6-21.8, so the tint is not what moved it). Draw calls 54 -> 56 and 58 -> 59, triangles unchanged within 2%, the governor settles on the same rung 7 (crowded) in every run. Read the stage 14 difference (+1 to +2 ms at p50, about +10%) as a real but small cost with no single cause found on this machine: nothing on the crowded rung adds more than a few instances a frame.

## 3.2.3 the boomerang, the burning log and the horn's gauge

No new material, mesh class or draw call (the boomerang is one more `Layers` instanced layer per hero look, the fire reuses the effect layers) and nothing allocates per frame; the sim adds nothing to a quiet tick.

- **The boomerang** (`view/items.js`): at most four are live (1.8 throws a second, a twin from Lv10, 0.8 s a flight): per boomerang one instance in a layer of its look (`boomerang`, `boomerang2`, `boomerang3`, 64 slots each, created on first use), one glow and one beam. In the sim a flight is one `grid.near` of a 0.45 m radius per tick and per boomerang (a `Set` of ids per throw, cleared at the turn, no per-tick allocation).
- **The fire trail** (`view/awaken-fx.js trail`): drawn from the sim's field list like the ember patch, with its own caps by graphics rung: patches 12 / 8 / 5 (full, phone, crowded), flame tongues per patch 6 or 7 / 4 / 3, two marks, a lit-ground mark and a glow each, a spark every 4th / 7th frame. At the full rung that is at most about 190 instances a frame, at the phone rung about 100, at the crowded rung about 50, while a cast lasts (4.5 s a patch, 6.5 s at Lv29); nine ember patches draw about 300. The fields are shared with the ember and ice patches (`MAX_FIELDS` 64, the oldest goes first); a trail is 8-12 of them. Burning bodies reuse the ember's flame cap (10 / 4 / 0) and one summed number per cast.
- **The burning log** adds three flame tongues (two instances each) and a glow to a log that is already drawn, for the 1.4-2 s it rolls.
- **The horn's gauge** (`ui/index.js hornHud`) writes through `label`, `bar` and `flag` (guarded) only when its key (percent, seconds, state) changes; its only loop is the `.active` icon beat, which the lean look stops (`.ag-lean #ui .ag-rally.active .ag-icon`, `tests/phone-perf.test.mjs`). `autoRally` scans the grid every tenth tick and only while the gauge is full.

## 3.2.0 flow: the card button, the star strip and the landscape side panel

Nothing here adds a layer, mesh, material or draw call, and nothing allocates per frame.

- **The card button** (`ui/index.js hud`) writes its text and `disabled` only when `cardWaitLine` changes them (`label`, and a guarded `disabled` flip), at the HUD's .12 s beat; no animation (the lean look would stop it anyway).
- **The star strip** (`ui/stars.js`) is the one existing node; while a roll shows it projects its tower with the camera's shared `screenPoint` (no allocation) and writes `style.transform` only when the point moved a pixel (a standing hero: one write a roll). Its width is measured once a roll (`offsetWidth`, at the spin's start and at the landing) and read nowhere else. The only animation is a 0.14 s opacity fade-in (`ag-strip-in`), off in the lean look and under reduced motion. A jackpot is the old card: no new cost.
- **The side panel** is the same node and the same CSS transition as the sheet (a `transform` slide), so it is composited. `syncSide()` reads three offset metrics once when the panel opens or closes or the window changes size (the `ResizeObserver` and the tray refresh already ran there), never per frame; it compares the window's two stored numbers (`sideW`, `sideH`), so a refresh that finds nothing new builds no string; `CameraFollow.update` gains one multiply and one subtract while `sideShift > 0`, nothing otherwise.
- The build list is a column of rows in the panel (no horizontal scroller, no `scrollLeft` writes); `tests/phone-perf.test.mjs` still passes (no `:has()`).

## 3.2.0 ember patch, number styles and the 방어↓ cue (display track)

What drew a few more things on the field, and what it costs. Nothing here touches the simulation's per-tick work except two comparisons in `hit()` (the pairing's counterfactual runs only for a body whose armour is reduced) and one field write in `poison()`.

- **Ember patches come from the sim's field list** (`sim.fields`, read each frame) instead of event-mirrored pooled rows: no per-patch state in the view beyond a `WeakMap` of when each field was first drawn and a pool of at most one burn-sum row per patch. Which bodies stand in a patch is stamped once a frame in a `Map` (a frame counter per enemy id: nothing is cleared per frame, and ids that left are forgotten only once the map passes 640 entries); with no ember on the field the pass costs nothing.
- **Fixed caps by graphics rung** (`view/awaken-fx.js`): patches drawn 9 / 5 / 3 (full, phone, crowded), flame tongues per patch 9 or 14 (tier I, II) / 5 or 8 / 3 or 4, coals 10 or 15 / 6 or 9 / 3 or 5, burning bodies' flames 10 / 4 / 0, sparks every 3rd / 6th / 6th frame and only while `fx.room()` has room. A patch outside the camera frustum is skipped. The flames are the only new layer: one instanced draw (`effects.js` `flames`, a 8×6 teardrop of 96 triangles) that is not drawn while no flame is on the field.
- **방어↓ chevrons** (`Enemies.shredMark`): 2 or 4 or 6 boxes of the shared confetti layer a body, at most 14 / 7 / 3 bodies a frame; no mesh and no state per body (the cue reads `e.shred`, which `poison()` mirrors from the pool).
- `tools/bench-ember.mjs` (Node, real `Effects` layers, nine ember patches, three hundred bodies; `node tools/bench-ember.mjs [reference tree] [--tier=0|1|2]`): `AwakenFx` per frame, mean / p95 ms and instances submitted. 3.1.9's AwakenFx: 0.019 / 0.007 (it drew nine discs). This tree: full rung 0.115 / 0.144 ms (128 marks, 222 flames, 62 glows), phone rung 0.036 / 0.046 ms (46 / 70 / 22), crowded rung 0.016 / 0.018 ms (17 / 20 / 9). On a phone at 4× throttle that is 0.15 ms (full) or 0.05 ms (phone rung) of a 16.7 ms frame. The marks layer holds 128 instances and grows once when a frame needs more (nine patches at the full rung reach exactly 128).
- The in-page check (`tools/bench-player.mjs`, phone 390×844 at 4×, draws stubbed, every ★5 mortar set to ★8 through `--eval` so the board burns all the time; builds alternated before, after, before, after, two reps each, the container shared with other jobs). Stage 20: frame interval p50 / p95 / p99 33.3 / 50 / 66.7 ms before (twice) and 33.3 / 50 / 66.6 and 33.3 / 50.1 / 83.3 after; main-thread time per frame (`js`) p50 / p95 17.9 / 32.2 and 18.6 / 34.0 before, 18.5 / 33.0 and 19.3 / 41.4 after; draw calls 56 before and 60 after (the flame layer, counted in each pass that draws it). The after runs also carried more animals at the busiest moment (262–268 against 224–227: the deterministic bench diverges from 3.1.9 once the sim fixes move play), so the half millisecond is no more than the extra bodies; stage 14 (one rep pair, 3.1.9 against an earlier tree) read p50 / p95 33.3 / 66.7 before and 33.3 / 50.1 after. The spread between reps of one build (p95 50–117 ms, 9–53 long tasks) is larger than any difference between the builds. A physical phone is still the measurement that is missing.
- Number labels: `Numbers.add` takes a 13th argument and a number remembers a pairing word (a string or null); the atlas gains two preloaded glyphs (불씨, ⊘) of its 72 cells and loses ▼; no allocation per label, no new atlas texture.

## 3.2.0 leader marks (view only)

The leaders' roar and last stand draw nothing new: `view/disable-marks.js` `roar()` adds two marks to the existing `marks` layer under each leader that still has animals to quicken (a soft disc and a slow ring, one leader is three at most), and `stand()` adds, only while a leader braces or runs, ten dots along the road ahead (two marks each, the sweep), one `bang` icon on the existing icon layer and one glow on the existing glow layer. No layer, material, mesh or draw call is added (`tests/phone-perf.test.mjs` still passes); the dots are placed with one scratch point (`this.dot`), so nothing is allocated per frame. The boss bar's lines and marker are a handful of DOM nodes made once per leader type (`ui/boss-hud.js`), and the marker and the label are written only when their rounded value changes. The boss rows (3.2.0 round 2) are three nodes built by the page's skeleton: a leader's record, the order (an insertion sort over a handful of records) and every `label` / `bar` / `flag` write skip an unchanged value, so nothing is allocated per refresh after a leader's first sight; the off-screen leader pointers reuse the pin nodes and three pooled targets, and write `--hp` and `--leader` only when they change; the compact numbers (`data/units.js`) are two string operations on a label that is laid out when its value changes, and the atlas paints 만, 억 and 조 once with the rest.

## 3.2.0 the world's mood (view only)

What the late stages show of their omen rules (`view/mood.js`, `data/winter.js`, CONTRACT section 31) moves **existing parameters only**: the fog's colour and density, the sky colour, the hemisphere and sun colours and intensities, the picture's saturation (`HueSaturationEffect`), six new mixes at the end of the ground shader (`moodA`, `moodB`: no new texture read), the rig material's `emissiveIntensity`, the numbers `emitSnow` reads (the same flakes: same rate, only their sideways speed, fall speed, life and start change) and the colour and scale of the same hundred ambient leaves. It adds no mesh, light, material, texture or particle; stages 1-8 and endless write nothing at all (a stage with no ruling rule returns before `apply()`). The phone tier (`stage.economy`) is **light and colour only**: `mood.out.rich` is false and the lamps' extra glow sprites (four at the barn, one per decor lantern, on the desktop tiers) are not drawn.

- **Cost of the code.** `Mood.update` is 2.3 µs a frame while a rule rules and 1.3 µs with none (Node, a loaded 4-core host; `heapUsed` did not grow over a million frames), no allocation (the weights are two fixed objects, the colours seven made once).
- **Frames, same simulation** (stage 8, 390×844 DPR 3, 4× CPU throttle, `tools/bench-player.mjs phone --stages=8 --reps=2`, two rounds alternated base `97d6e0f` / this build, medians of four repetitions; stage 8 plays the same simulation in both builds, and this build shows the stage-8 snow at 0.4 where the ground was bare): `js` p50 / p95 16.1 / 36.9 → 17.9 / 43.7 ms, render p50 7.4 → 8.1 ms, interval p50 33.3 → 33.3 ms (p95 58 → 75 ms), 274 → 253 frames in 10 s, draw calls 56.5 → 59, animals 227.5 → 226.5. The host was shared (load average 10-14 on four cores): the repetitions of one build spread over `js` p95 26-51 ms and over triangles 170k-327k (the hero's walk), so this is **no change the noise does not cover**, not a proven zero.
- **Frames, rules on or off** (stage 20, the same bench, a build whose mood goal is multiplied by 0 or 1 at runtime so the simulation is identical, two rounds alternated, four repetitions each): `js` p50 / p95 22.1 / 54.8 ms off → 22.4 / 54.2 ms on, render p50 10.8 / 10.8 ms, draw calls 56.5 / 56, animals 169.5 / 170.5. The interval medians moved 33.4 → 49.9 ms with one slow repetition each way (a `js` p95 of 121 ms in one, 23 ms in another): the rules change uniforms, not draws, so the GPU work is identical, and the difference is the host. The late stages' own frames (stages 14 and 20, the breather shifts the waves by 12 s so the bench's seek step lands in another moment: 112-170 animals against 190-250 before) are in the same range as before at p50 (33.3-33.4 ms).
- **Not measured:** the ground shader's six extra mixes on a real GPU (the bench stubs the draws; they are a few ALU operations per ground fragment and are skipped by no branch, so they cost the same on every stage), and a physical phone.

## 3.2.3 the score (audio only)

The music's scheduler (`audio/music.js`) still wakes every 25 ms and plans 0.12 s ahead; nothing moves on the render thread. What it costs: one `planBar` object a bar (about every 2 s), no allocation per note beyond what the synth already made (every option object is built once; the strings of a groove are read by index), and `room(t)`, a loop over 96 floats, at most six times a step. Notes per second (offline renders of stages 1, 3, 5, 8, 9, 12, 15, 18, 20, 120 s each, 3.2.2 to 3.2.3): build phase 6.2 to 8.5, wave 11.2 to 13.7, boss 16.5 to 17, finale 14.5 to 16.8; the most notes in one step 5 / 6 / 7 / 6 to 6 / 7 / 8 / 8; the most sounding at once 8 / 9 / 10 / 10 to 8 / 9 / 9 / 10 of the synth's ten (the pool is never over-run). The build phase's harp is one more gain node (six layer buses, was five). `tests/music.test.mjs` pins the voice count and the loop-free minute; an offline Web Audio render of 24 s per stage and mode finds no NaN and levels within 1.7 dB RMS of 3.2.2. Not measured: a physical phone's audio thread.

## 3.1.3 hero looks (art only)

The hero's looks by level (levels 5, 10, 15, 20), the winter earmuffs and snow cap and the fever tail glow are parts on extra joints of the same skinned mesh, so the draw count does not move: `src/art/measure.mjs` still reports one mesh and one material for the hero (limit 6), and `/?chapter=8&nosave&fixed&nofx&stats` reads 44 draws at hero stages 1, 2, 3 and 4 alike (stage 0 reads 43 because the stage ring, glow and orbiting stars that `heroGlow` draws are not on yet). What grows is the hero's vertex count, 3,202 → 4,940 vertices and 4,488 → 6,768 triangles (a hidden part is a joint at scale 0, so its triangles are still submitted, collapsed to a point; the shadow pass submits them again), and the bone count, 11 → 24, which takes the hero's bone texture from 8×8 to 16×16 texels (4 KB a frame). That is about 1.4% of the 332k triangles a stage 8 frame submits (the extra 2,280 triangles, drawn in the main and the shadow pass). `makeHero().update` writes scalars only: every look joint and per-stage list is resolved once in `makeHero`, the tail-tip halo reuses one `Vector3`, and `tests/hero-looks.test.mjs` holds that structurally (the scene graph, the part identities and the draw counts are unchanged over 6,000 varied updates, and a source scan finds no constructor, closure or array literal in the body of `update`). There is no heap-growth test for it on purpose: a scavenge frees short-lived garbage, so a `new THREE.Vector3()` per update grew `heapUsed` by only 0.4 MB over 300,000 calls and such a test cannot fail; code review holds the rest. The tail-tip halo is one `fx.glow` instance while the fever or the level 20 twinkle is on. Not measured: a real phone's GPU (the numbers above are the software GPU's draw and triangle counts).

3.2.0 adds the Lv25 fur mantle, ruff and icy scarf and the Lv29 acorn crown, halo and motes the same way (extra joints of the one skinned mesh, none of them a draw call, `update()` writes scalars only): the hero goes from 4,940 to 6,106 vertices, 6,768 to 8,116 triangles and 24 to 31 bones (the bone texture stays 16×16), about 0.4% of a stage 8 frame's triangles (the tufts and motes are five-sided and three-ringed, the halo a four-sided lathe strip). The level 29 glow is one more `fx.glow` instance from the existing pool, and the level 25 log is the same pooled log at a larger scale.

## 3.0.11 phone frames, second pass

Owner: "최종적으로 너가 시뮬레이션 다 돌려보고 렉 최대한 없게 모바일에서 잘 동작할수있게 구성해줘", "모바일에서 성능이 우선이긴해". The 33.3 ms p95 target on the 4×-throttled phone is **still not met at stages 5–20**: the median p95 went from 66.7–75 to 50–66.7 ms there (six alternating repetitions per stage), stage 3 stays at a median of 50 ms (its worst repetition fell from 66.7 to 50.1 ms), and the share of intervals over 33.5 ms fell from 25–47% to 6–32%. On a 2.5×-throttled phone (a mid-range one) the same build holds a 33.4 ms p95 at stage 3 and 41.7–50 ms at stages 5–20, with 5–10% late intervals at stages 5–20 against 13–23% for 3.0.10. The desktop is untouched at 16.7 / 16.8 ms. **A physical phone has still not been measured.**

### Method (3.0.10's, plus three flags)

Same container, browser, viewports, three repetitions per cell as above, builds alternated cell by cell. This pass ran two rounds of three, the second with the build order swapped, and takes the median of the six (stage 3 and the desktop: the three of the first round). New in `tools/bench-player.mjs`:

- `--throttle=2.5` sets the CPU throttle (default 4): the 4× phone is this container's worst case, 2.5× is a middling phone.
- `--tier=<rung>` plants the rung a device remembers from its last session before the page loads; `--early` samples from the moment the throttle goes on instead of 12 simulated seconds later; `summary.rungLog` is [seconds since the throttle, rung] for every change the governor wrote.
- `tools/shot-busy.mjs <dist>`: screenshots of a busy stage-20 wave at 390×844 and 740×360 (DPR 3, the phone tier) with the damage numbers, ★N labels and tags in view.

**Noise.** The host is shared: the same build moved its stage-20 p95 from 50 to 133 ms between repetitions (one first-round repetition of every stage ran in a slow stretch: the ranges below keep it). Compare builds only by the medians of alternated repetitions, and by the late share, which moves less than p95 does.

### Before and after, phone 4×

Interval p50 / p95 / p99 ms (median over repetitions), the range of the repetitions' p95, `js` p50 / p95 ms per frame, "late" is the share of intervals over 33.5 ms (median, and the range), long tasks per repetition (median).

| Stage | Interval, 3.0.10 | p95 range | Interval, 3.0.11 | p95 range | js 3.0.10 → 3.0.11 | Late 3.0.10 → 3.0.11 | Long tasks | Frames in 10 s |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 33.4 / 50.1 / 66.7 | 50–66.7 | 33.3 / 50 / 66.7 | 33.5–50.1 | 17.8 / 30.9 → 14 / 26.6 | 25% (18–34) → 6% (5–17) | 16 → 3 | 270 → 297 |
| 5 | 33.4 / 66.7 / 108.3 | 50.1–83.3 | 33.3 / 50.1 / 83.3 | 50–83.3 | 19.1 / 38.2 → 15.8 / 30.8 | 36% (16–42) → 17% (13–49) | 41.5 → 15 | 241 → 277 |
| 8 | 33.4 / 75 / 116.7 | 66.6–116.7 | 33.3 / 50 / 83.3 | 50–133.3 | 22.8 / 49.5 → 19.4 / 36 | 47% (29–70) → 22% (10–95) | 48 → 20.5 | 225 → 274 |
| 14 | 33.4 / 75 / 100 | 50.1–83.4 | 33.4 / 66.7 / 91.7 | 50–116.6 | 21.4 / 45 → 21.7 / 45.6 | 36% (28–51) → 30% (15–79) | 38 → 38.5 | 243 → 249 |
| 20 | 33.4 / 75 / 100 | 66.6–100 | 33.4 / 66.7 / 83.4 | 50–133.3 | 22.3 / 47.5 → 21.9 / 40.3 | 42% (29–66) → 32% (15–89) | 48.5 → 38.5 | 232 → 252 |
| Desktop 8 | 16.7 / 16.7 / 16.8 | 16.7–16.8 | 16.7 / 16.8 / 16.8 | 16.7–16.8 | 4.7 / 7.5 → 5 / 8.1 | 0% → 0% | 0 → 0 | 599 → 600 |
| Desktop 20 | 16.7 / 16.8 / 33.4 | 16.8 | 16.7 / 16.8 / 33.3 | 16.8 | 5.4 / 8.9 → 5.5 / 9.3 | 0% → 0% | 0 → 0 | 588 → 590 |

Every 4× phone cell ended on the lowest automatic rung in both builds (pixel ratio 0.85, shadows at 8 Hz), so the art is equal; draw calls (44–64) and triangles did not change. The desktop governor, which 3.0.10 pushed down to rungs 1–4 in these cells, now stays on rungs 0–1 at the same 16.7 ms (so the desktop columns compare more draws and triangles, not fewer). Stage 14 did not move at the median; its late share fell by six points.

Phone at a 2.5× throttle, two repetitions each (3.0.10 → 3.0.11): p95 33.4 → 33.4 (stage 3), 50 → 41.7 (5), 58.4 → 41.7 (8), 58.4 → 50 (14), 58.4 → 50 (20); late 2% → 1%, 13% → 5%, 17% → 5%, 23% → 7%, 18% → 10%; individual repetitions at stages 3, 5 and 8 reached p95 33.4.

### What cost frames (new findings)

- **The rig batches' "0.4 ms each" was an upload, not a draw.** `BatchedMesh` marks its list of drawn instances (the indirect texture) for upload in every render pass, whether or not the list changed, and each upload is a texture parameter reset plus a `texSubImage2D`. Hiding the three smallest groups (1, 2 and 21 instances) was worth 1.3 ms a frame at 3.0.10 and is worth 0.3 ms now: the cost followed the number of groups because every group uploaded every pass. Merging groups through per-instance wind/fade flags (the plan in the brief) is therefore not needed and was not built. Texture uploads (`texSubImage2D`) per rendered frame at stage 20 on the phone tier, counted by wrapping the context: about 21 at 3.0.10, 15 with the guard as first written (it kept the texture it saw at construction, and `setInstanceCount` swaps in a new one when a batch outgrows its 64-instance capacity, which the four biggest groups do), 12 with the guard following the swap (`steadyIndirect` re-reads `_indirectTexture` every pass; a test grows a batch to pin it).
- **The overlay canvas.** Commit at stage 20 fell from 1225–1296 ms to 651–687 ms in ten seconds with the damage-number canvas gone; `drawImage` and the label rasters left the profile.
- **Tag writes.** 1,170 style writes in ten seconds became about 500 (the tags' own writes 1,045 → 234 plus 225 of the layer's); the edge pins and arrows now skip a one-pixel move and a two-degree turn. `UpdateLayoutTree` itself moved little (754–796 → 710–773 ms): the rest is CSS transitions (the fever meter, the wallet number) and the boss HP bar.
- **Endless HUD loops.** Ready-skill halos, the ult glow, the urgent skill, the fever halo, the low-barn pulse, the horn icon and the crate bob restyle and repaint every frame, and the wallet's gain bounce created two animations every 160 ms while acorns came in. They are the lean look below.
- **Simulation.** `entityMemory.get` served enemies, towers, shots and coins from one function and went megamorphic (3.9% of a Node stage-20 run), and `moveEnemies` looked the wave modifier up in a `Map` for every animal every tick. State digests of stages 8 and 20 (the bot's seek plus 1,800 more steps) are identical to 3.0.10's, and every determinism lock of `node tests/run.mjs` passes, and `sim.step` at 300 animals is 14% cheaper (median 0.211 → 0.181 ms over five alternated Node runs, which move ±20% between runs).
- **The p95 is set by frames where everything is slow at once.** At stage 20 the slowest 8% of frames take `js` 41.5 ms against 20.1 for the rest: render 16.4 vs 9.1, update 10.2 vs 5.9, ui 5.5 vs 1.9, sim 8.7 vs 2.7. After a late frame the loop runs more simulation ticks to catch up, and the software GPU process of this container (88% of a core in `top`, even with the draws stubbed) shares the four cores with the page.
- **Where a frame goes now** (stage 20, trace, ms of 10 s of a busy main thread): JavaScript 6,460, Commit 690, style 770, Layerize 390, Layout 300, Paint 290. As shares of the CPU profile: `WebGLRenderer.render` 24% (`setProgram` 10%), the view update 15%, the HUD 10%, the simulation 9%; no function is above 4% of self time.

### Changes

- **Numbers and ★N labels in the scene** (`view/glyphs.js`, `view/numbers.js`): a glyph atlas (digits, the Korean words, a vector star, shield and arrow) is painted once into an RGBA texture whose red channel is a glyph's fill and green channel its fill with the dark outline; `Numbers.draw` lays labels out exactly as before (CSS pixels, the same overlap rules, pop and drift) and writes outline and fill quads into one instanced buffer, which `Stage.drawOverlay` draws in one call after the scene. No `#fx2d` canvas, no per-frame text painting (`bench-effects.mjs`: 0 text paints after warm-up, 94 quads at the peak). It is the same path on every device. The label's sharpness now follows the game canvas's pixel ratio (0.85–1.25 on a phone, the same as the scene around it) instead of the 2D canvas's own cap of 1.5; the outline scales with the text instead of a fixed 4.5 px. `view.numberLabels()` returns what the last frame placed (`shot-game.mjs` uses it).
- **World tags** (`ui/pan.js`): plot tags, hill signs and alert bubbles ride one panning layer whose `translate` follows the median drift of the tags; a tag is rewritten only when it is more than a pixel off.
- **Rig batches** (`view/art.js`): the indirect list is uploaded only when it changes (`steadyIndirect`, pinned to three 0.186.1's internals and inert on any other build), and a rig part whose matrix did not change does not touch the matrix texture. Culling per instance is kept.
- **Lean look** (`.ag-lean` on the page, set by `view/renderer.js` for a phone presenting at 30 Hz or the 낮음 setting): the HUD's endless pulses stand still (the state they signal stays: a lit halo, a larger urgent button) and the wallet's gain bounce is skipped.
- **Simulation** (bit-identical): one side-memory accessor per kind of body, the wave modifier read once per run of animals. **View**: the enemies' facing vector comes from the camera matrix (`getWorldDirection` updated the camera's world matrix again each frame: 1.4%).
- **Rung memory** (`view/tiers.js`): see below.
- Tried and **not done**: merging the rig batch groups through per-instance wind/fade flags (not needed after the upload fix); slowing the HUD refresh on lean rungs (1–2% for a visible lag in the wave bar); a faster `place()` for animal poses (about 1%).

### The graphics rung a returning phone starts on

The rung is remembered per device class for a week, and a session that ended on the lowest rung started there next time. The two errors are not symmetric. Measured with `--tier --early` on stage 5 at 4× and at 2.5×, starting from a remembered rung 7 and from 6, 5 and 4 (30 seconds each, the governor's rung changes in seconds):

| Start rung | 4×: rung changes | 4×: late share, first / last two thirds | 2.5×: rung changes | 2.5×: late share |
| ---: | --- | --- | --- | --- |
| 7 | none | 11% / 11% | none | 3% / 3% |
| 6 | 7 at 0.45 s | 14% / 12% | 7 at 0.51 s | 2% / 2% |
| 5 | 6 at 0, 7 at 1.9 s | 10% / 15% | 6 at 0.56, 7 at 12.5 s | 3% / 3% |
| 4 | 5 at 0.4, 6 at 2.3, 7 at 4.4 s | 14% / 17% | 5 at 0.42 s | 4% / 1% |

At stage 3 and 2.5× every start was down on rung 6–7 within 2.4 s (the first seconds of a stage load are hitchy), a climb began after about 24 s (from 7 to 6; from 6 to 5 at 30 s) and one that started on 7 stayed there for the 30 seconds. A rung that is too high costs one two-second window at most (0.45 s here; 4.4 s from rung 4 to 7); a rung that is too low costs 20 s or more for each rung climbed back, and a failed climb doubles the wait. So a returning device now starts **one rung better than the rung it ended on** (`RETURN_LIFT = 1` in `tiers.js`, never better than the device's floor): ending on rung 7 means starting on 6, which a 4× phone leaves again within half a second, and a mid-range phone keeps. The graphics setting still overrides it.

### What is left

- **4× phone, stages 5–20: p95 50–66.7 ms against 33.3**, 17–32% of intervals late (3.0.10: 36–47%). The cost is flat: no function above 4% of self time, a browser pipeline of 26% of the main thread (Commit 690 ms, style 770, Layerize 390 in ten seconds), draw submission about a quarter of the JavaScript. The next measurable steps are each worth 1–2%: the HUD's own refresh on lean rungs, a faster pose placement for animals (`makeRotationFromEuler`), the remaining style writes of the fever meter and boss bar, and checkpoints (`capture`) that make a simulation tick spike at wave boundaries.
- **Not measured: a real phone** (GPU, thermals, compositor). The bench stubs the draw calls; the screenshots were taken with the software GPU. Run `bench-player.mjs` with a device attached over CDP and compare the rung the governor settles on there.
- Screenshots of the phone tier at a busy stage-20 wave: `node tools/shot-busy.mjs <dist>` (damage numbers, ★N labels and tags readable at 390×844 and 740×360; the numbers are softer than 3.0.10's 1.5-ratio canvas at the lowest rung's 0.85 pixel ratio).

## 3.0.10 phone frames without a bot

Owner: "렉이좀 심한거같고", "전체적으로 후반가면 렉이좀 심해진다", "모바일에서 성능이 우선이긴해 편의상 pc로 하고있는거긴해". The 33.3 ms p95 target was **not met at any measured stage**: it fell from 83–100 ms to 50–67 ms at stages 5–20 and stayed at 50 ms at stage 3 on the throttled phone. The desktop is untouched at 16.8 ms. The remaining cost is listed at the end.

### Method (repeatable)

Linux container, 4 cores, no GPU, Playwright 1.64.1, Chromium from `/opt/pw-browsers/chromium`, `vite build` then `vite preview` on port 5800. Phone: 390×844, DPR 3, touch, CDP CPU throttling 4×. Desktop: 1720×907, DPR 1. A fresh browser context per cell, automatic graphics, the game's default follow camera, three repetitions per cell, the median of the repetitions in the table.

- **No bot in the frame loop.** The shipped good bot plays the practice stage at 30 steps a second up to twelve seconds before the busiest ten seconds of that stage, then is removed (`dock.bot(false)`). A scripted player (`HUMAN` in `tools/bench-player.mjs`) owns the run: it walks the hero between sites through `ui.move`, buys the nearest affordable upgrade or a build on an empty site with the HUD's own commands, picks the first perk card, uses ult, honey and horn when ready and a crowd is there. Twelve simulated seconds run through the shipping animation loop, then ten wall-clock seconds are sampled. The barn is made unbreakable so a lost stage never freezes the window.
- **Busiest ten seconds**: `node tools/bench-peaks.mjs 3,5,8,14,20 3` runs the same bot in Node and prints the step to seek to (seed 3: 5918, 4734, 3836, 4157, 3912). Peak live animals in the windows: 91, 120, 300, 298, 300.
- **What is measured.** Presentation interval = the animation-timeline timestamp of each real view render, p50 / p95 / p99. `js` = main-thread time from the start of a frame's work to the end of the view render call (`view.update`, `view.render`, HUD and simulation are also kept apart). Long tasks over 50 ms, draw calls, triangles (counted by three.js before the GL call), live animals.
- **No GPU here.** WebGL runs on SwiftShader on the same four cores and costs ~230 ms a frame at the lowest rung (still ~165 ms at DPR 0.25), so by default `bench-player.mjs` stubs the draw calls (`--gpu=stub`; the counters still count them): the interval is then bound by the main thread, which is what the CPU throttle models. Triangle and draw-call counts are the same in both modes. **A physical phone's GPU, thermals and compositor were not measured.**
- **Noise.** Intervals come in multiples of 16.7 ms and the p95 of one cell moves by one or two of them between repetitions (the table gives the range). Compare two builds by alternating them cell by cell, never from single cells: the same build moved from p95 66.7 to 83.4 ms between two runs.

```sh
cd acorn-guard
npx vite build --outDir /tmp/ag-dist
node tools/bench-player.mjs /tmp/ag-dist after --devices=phone --reps=3        # stages 3,5,8,14,20
node tools/bench-player.mjs /tmp/ag-dist after-d --devices=desktop --stages=8,20 --reps=3
# where the time goes (build with --minify false for names):
node tools/bench-player.mjs <dist> prof --devices=phone --stages=20 --reps=1 --profile --trace=inv
node tools/profile-top.mjs tools/out/player-pass/prof/phone-20-r1.cpuprofile 40 --inclusive
node tools/profile-frames.mjs tools/out/player-pass/prof/phone-20-r1.cpuprofile   # slow frames against the rest
node tools/trace-top.mjs tools/out/player-pass/prof/phone-20-r1.trace.json         # style, layout, commit, paint
# ablations: --css='#ui{display:none}'  --params=nofx  --eval='window.benchRenderer.shadowMap.enabled=false'  --dom
```

### Before and after

3.0.9 (`6254f7e`) against 3.0.10, phone 4× unless noted. Interval is p50 / p95 / p99 ms, the p95 range is over the three repetitions, `js` is p50 / p95 ms per frame, "late" is the share of intervals over 33.5 ms, long tasks are per repetition.

| Stage | Interval, 3.0.9 | p95 range | Interval, 3.0.10 | p95 range | js 3.0.9 → 3.0.10 | Late 3.0.9 → 3.0.10 | Long tasks 3.0.9 → 3.0.10 | Frames in 10 s |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 16.7 / 50.0 / 100.0 | 49.9–50.1 | 33.3 / 50.0 / 50.1 | 33.4–50.1 | 12.2 / 24.7 → 14.5 / 24.6 | 6–13% → 4–17% | 6, 13, 16 → 0, 13, 4 | 376 → 293 |
| 5 | 33.4 / 83.4 / 116.7 | 83.3–100 | 33.3 / 50.0 / 66.8 | 50.0–50.1 | 16.7 / 38.7 → 16.6 / 31.7 | 36–63% → 17–25% | 76, 45, 45 → 22, 11, 16 | 238 → 271 |
| 8 | 33.4 / 99.9 / 133.3 | 83.3–100 | 33.4 / 66.6 / 83.3 | 50.1–66.7 | 21.5 / 48.4 → 19.8 / 36.1 | 45–56% → 27–34% | 70, 55, 44 → 37, 26, 23 | 221 → 259 |
| 14 | 33.4 / 83.2 / 100.0 | 66.7–83.4 | 33.4 / 66.7 / 83.3 | 66.6–66.7 | 21.7 / 42.7 → 20.5 / 38.5 | 40–49% → 28–30% | 47, 61, 70 → 27, 32, 33 | 225 → 260 |
| 20 | 50.0 / 100.0 / 116.7 | 83.4–100 | 33.3 / 50.1 / 66.8 | 50.1–66.6 | 33.7 / 69.4 → 20.1 / 36.6 | 52–83% → 23–29% | 81, 100, 53 → 19, 23, 20 | 187 → 266 |
| Desktop 8 | 16.7 / 16.8 / 33.3 | 16.7–16.8 | 16.7 / 16.8 / 16.8 | 16.7–16.8 | 5.1 / 8.4 → 5.2 / 7.9 | 0% → 0% | 1, 0, 0 → 0, 0, 0 | 594 → 598 |
| Desktop 20 | 16.7 / 16.8 / 16.8 | 16.8 | 16.7 / 16.8 / 16.8 | 16.8 | 6.7 / 11.0 → 5.9 / 9.4 | 0% → 0% | 0, 0, 0 → 0, 0, 0 | 596 → 597 |

Animals live in the window: 91 / 120 / 300 / 298 / 300 (phone), 300 / 300 (desktop). Both builds ended every phone cell on the lowest automatic rung (pixel ratio 0.85, shadows at 8 Hz), so the comparison is at equal art. Draw calls (43, 53, 62, 57, 61) and median triangles (177–290k, 183–274k) did not change. Heap changes were within ±14 MiB in both with no trend.

Read the stage 3 row carefully: 3.0.9 averaged 37.6 frames a second there, with a p99 of 100 ms; 3.0.10 presents a steady 30 (p99 50 ms, long tasks nearly gone) because 60 Hz at pixel ratio 1 fails the same p95 test that always cut the art. On a phone that holds 60 Hz it stays at 60.

### What cost frames

Stage 20 on the throttled phone at 3.0.9, from CPU profiles and traces: the main thread was **99.4% busy**, JavaScript 51% of it and the browser's own style, commit, layout and paint 38–49%.

- **`:has()` restyled the whole HUD.** Rules such as `#ui:has(.ag-boss:not([hidden]))` and `.ag-game:has(.ag-star-reel.field:not([hidden]))` are re-tested when `hidden` flips anywhere in the HUD, and the trace showed the whole HUD (up to 252 elements) invalidated about 100 times in ten seconds. `UpdateLayoutTree` took 1.70 s of the 10 s and fell to 0.89 s when every `:has()` rule was cut from the built CSS. Ten state classes set once per update replace the gameplay rules (`relate()` in `ui/index.js`, `shape()` in `ui/tray.js`); the overlay panels keep theirs. In the final build the classes agreed with the original selectors (`Element.matches`) at every 40 ms sample of three stages, and the position and style of 544 HUD elements matched the 3.0.9 build in six states in portrait and landscape (a 1 px rounding of the pause panel and a toast that ended at a different moment were the only differences).
- **★N labels were repainted every frame.** Past five bought stars a tower shows "★N" on the 2D overlay; the exact path repaints stroked text whenever a moving label sits between pixels. `paintStar` was **15%** of the main thread at stage 20 (1.6 s of 10 s). Economy tiers (every phone) now blit one cached raster at whole canvas pixels; full quality keeps the exact path.
- **World tags** wrote two registered custom properties each (`--x`, `--y`): 2,200 writes in ten seconds, each a parse and a style invalidation, and a 3D transform that kept every tag on its own layer. One `translate` write now.
- **Forced layouts**: the HUD keep-out boxes were re-read twice a second and each read forced a layout of the HUD (`Layout` took 0.23–0.28 s of the 10). They are read when a control appears or goes, otherwise every 1.9 s.
- **Not a cause**, measured and left alone: CSS animations (removing them changed nothing), the damage-number rasters (1% at stage 8). Freezing the shadow map, removing the environment map and dropping the post passes each moved p95 by less than the run-to-run spread.

Stage 20 per frame at p50 / p95 (ms, throttled), 3.0.10 with 3.0.9 in brackets: `update` 5.8 / 9.7 (6.8 / 12.7), `render` 9.4 / 16.8 (19.8 / 42.3), HUD 1.6 / 4.5 (2.1 / 7.7), simulation 3.5 / 7.6 (4.3 / 13.2).

### Changes

- `tools/bench-player.mjs`, `bench-peaks.mjs`, `profile-top.mjs`, `profile-frames.mjs`, `trace-top.mjs`: the method above. `bench-common.mjs` holds what `bench-player.mjs` and `shot-busy.mjs` share (flags, the preview server, the three.js hook, the seek steps). (`bench-frames.mjs` keeps the Windows bot-seek harness.)
- `view/numbers.js` star-label blit; `ui/index.js` + `ui/tray.js` + `style.css` state classes instead of `:has()`; `ui/world.js` one translate write and lazier keep-out measuring.
- **Automatic graphics** (`view/tiers.js`, a pure policy with tests): a rung is a cost level and a presentation rate. A phone starts on its light rung before the first frame (level 2, pixel ratio 1.25; pixel ratio 1 when it has four cores or fewer, or 4 GB or less); a desktop starts at full quality. The governor keeps the old rule (p95 past 21 ms or 8% late frames, in two-second windows) but its ladder is 0–4 at 60 Hz, then **30 Hz at level 4**, then levels 5 and 6 at 30 Hz: a steady 33 ms reads as smoother than a mix of 17, 33 and 50 ms, and it halves the HUD, scene and canvas work per second. Healthy frames climb a rung per 20 s, a failed climb backs off (doubling, stopping after two) as before. The rung is remembered per device class in `localStorage` for a week (`acorn-guard-tier-3-mobile`, was a per-tab `sessionStorage` level). `main.js` paces by `view.paceHz()`. The 그래픽 select still overrides: 낮음 is level 5 at 60 Hz and 높음 is full quality at 60 Hz, and neither moves.
- Tried and **reverted**: `perObjectFrustumCulled = false` on the rig batches saved ~1.5 ms a frame on the phone but made each frame submit 240–320k more triangles (177k → 425k at stage 3). The draw-stubbed benchmark cannot see that cost and a GPU-bound phone pays it.

### What is left

Every stage still misses 33.3 ms at p95; 20–30% of intervals are over 33.5 ms at stages 5–20. The cost is now flat (no single function above 3% of self time, apart from the browser's own pipeline):

- **Scene submission, 19–25% of the phone's main thread.** About 60 draw calls on 30 materials; every material switch uploads its uniforms (`setProgram` 9–12%, shadow and environment textures re-bound each time). The 14 rig batches (`BatchedMesh`, towers, hero, barn, props, hill bases) cost ~0.4 ms each on the phone: hiding them alone halved `render` at stage 3 (11.4 → 5.6 ms). Fewer batch groups, or sharing their materials, is the next lever.
- **The browser's pipeline, ~35%.** Style recalculation (still 8%: the world tags and pins, 10–17 elements a frame), commit 10–13% (about half of it the full-screen damage-number canvas), layerize, layout, paint. Moving numbers and ★N labels into the WebGL scene as instanced glyph quads would remove the overlay canvas.
- **Simulation, ~9%**: 0.17 ms a tick at stage 20 in Node, 3 ticks per 50 ms frame (`moveEnemies` 17% of it, the side-table symbol reads 4%). Bit-identical rewrites are possible but each is 1–2% of the phone's main thread.
- The four-core container shares its cores with the browser's compositor and GPU threads, and the 4× throttle models CPU only: **a physical phone is the next measurement**, with the same `bench-player.mjs` on a device attached over CDP.

## 3.0.0 production frames

The desktop target held in all four stages. The fixed build measured 16.8 ms or better at p95. On the throttled phone, p95 fell from 83.5–116.8 ms to 66.8–83.5 ms. The phone still missed the 33.3 ms p95 target.

### Peak waves

Windows, Intel Core i7-8700K, GeForce GTX 1080 Ti, Playwright 1.64.1, Chromium 156.0.8078.4, ANGLE Direct3D 11 with hardware multi-draw. Each cell used a fresh browser context, automatic quality and the default overview. Desktop used 1720×907 at DPR 1. Phone used 390×844 at emulated DPR 3 with touch and CDP 4× CPU throttling. Both ran on the desktop GPU. Measurements started only with the resource monitor at OK. Another worker ran intermittent Node stage checks on the machine. Host CPU samples for each measurement appear below.

Each cell covers about ten wall-clock seconds at normal play speed, with a 1 ms CDP CPU sampling interval. Times are p50 / p95 / p99 in milliseconds between **game presentations**, using the browser's animation-timeline timestamp at the real view render. The long-task column counts browser main-thread tasks over 50 ms, in revision order. JS submission time and presentation intervals are separate measurements.

| Device | Stage | Perf merge 2e0d60e | Release 9db8877 | Fixed 226049c | Long tasks, merge / release / fixed |
| --- | ---: | --- | --- | --- | --- |
| Desktop | 3 | 16.7 / 16.8 / 16.9 | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 16.8 | 0 / 0 / 0 |
| Desktop | 5 | 16.7 / 16.8 / 16.9 | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 16.8 | 0 / 0 / 0 |
| Desktop | 7 | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 18.4 | 16.7 / 16.8 / 16.9 | 0 / 0 / 0 |
| Desktop | 8 | 16.7 / 16.8 / 16.9 | 16.7 / 16.8 / 16.9 | 16.7 / 16.8 / 16.8 | 0 / 0 / 0 |
| Phone 4× | 3 | 50.1 / 100.1 / 133.5 | 50.0 / 116.8 / 150.1 | 33.4 / 66.8 / 116.8 | 93 / 72 / 33 |
| Phone 4× | 5 | 50.1 / 100.1 / 150.1 | 66.7 / 116.8 / 183.5 | 50.0 / 83.5 / 116.8 | 94 / 96 / 85 |
| Phone 4× | 7 | 66.7 / 116.8 / 133.5 | 50.1 / 100.1 / 133.4 | 50.0 / 83.4 / 100.1 | 100 / 97 / 78 |
| Phone 4× | 8 | 66.8 / 116.8 / 150.2 | 50.0 / 83.5 / 116.7 | 33.4 / 66.8 / 116.7 | 106 / 64 / 57 |

Each entry below gives **peak live animals · median renderer calls · median triangles · JS heap change in MiB · host CPU range in percent**. Calls and triangles include shadow and post passes. Heap is the change in V8 used heap without a forced collection. A negative value includes a collection during the sample. The four release phone CPU profiles recorded about 215 ms in V8 garbage collection across 40 s, compared with 103 ms after the fix. Longer sessions are needed to measure retained growth.

| Device and stage | Perf merge | Release | Fixed |
| --- | --- | --- | --- |
| Desktop 3 | 109 · 81 · 753k · +1.9 · 22–43 | 125 · 97 · 872k · -11.7 · 31–66 | 129 · 83 · 871k · +2.2 · 40–99 |
| Desktop 5 | 169 · 98 · 933k · +5.6 · 18–26 | 164 · 101 · 959k · +6.6 · 33–48 | 164 · 87 · 959k · -2.5 · 59–76 |
| Desktop 7 | 197 · 98 · 962k · +6.2 · 22–86 | 187 · 103 · 996k · -2.0 · 20–27 | 187 · 90 · 999k · +7.2 · 16–39 |
| Desktop 8 | 227 · 99 · 1001k · +6.4 · 20–28 | 239 · 100 · 999k · +1.9 · 16–26 | 214 · 87 · 994k · +4.2 · 19–38 |
| Phone 4× 3 | 109 · 77 · 750k · -1.8 · 21–34 | 126 · 76 · 748k · -2.9 · 22–31 | 125 · 56 · 534k · -4.4 · 19–50 |
| Phone 4× 5 | 170 · 77 · 828k · +6.3 · 21–90 | 164 · 80 · 853k · +1.3 · 20–30 | 164 · 61 · 633k · +9.8 · 21–51 |
| Phone 4× 7 | 202 · 78 · 849k · -2.5 · 20–76 | 185 · 82 · 868k · +5.5 · 20–38 | 188 · 62 · 670k · +12.5 · 24–85 |
| Phone 4× 8 | 217 · 78 · 874k · -3.0 · 20–24 | 236 · 79 · 879k · -10.3 · 18–38 | 220 · 60 · 671k · +13.4 · 21–29 |

The harness fast-forwards the real practice simulation with the shipped good bot in 1/30-second steps, discards seek events, then returns control to the normal game loop for twelve simulation seconds before sampling. We selected a dense ten-second window per stage from a seeded practice run. The release and fix use identical seek positions and seeds, 11 for stages 3, 5 and 7, and 23 for stage 8. The archived campaign's own peak windows use seed 11. Global waves were 17 / 30 / 41 / 47 on the merge and 17 / 30 / 42 / 46 on the release and fix. Crowd counts can vary with live bot decisions and hit stops. As an additional comparison on the **same** stage-8 seed and wave 46, the merge reached 187 animals on the phone and measured 116.8 ms p95. The release reached 236 animals and measured 83.5 ms.

### What cost frames

- **The phone bottleneck already existed at the perf merge.** Its four heavy waves measured 100.1–116.8 ms p95. Stage 5 regressed from 100.1 to 116.8 ms in the release. The median live crowd grew from 127 to 155, median submissions grew from 77 to 80, and median triangles grew from 828k to 853k. Stage 3 also missed an additional display interval at p95, while stages 7 and 8 improved. The measurements support a stage- and workload-dependent regression.
- **Submitting the field and drawing feedback cost more than stepping the simulation.** In the release stage-5 phone profile, 156 presentations incurred about 1.70 s of Three.js renderer-module self time, 1.05 s in Three.js core, 521 ms in Canvas drawImage, 282 ms in getBoundingClientRect and 117 ms in measureText. The view render call took 43.0 ms at p95 and view update took 24.0 ms. After the fix they took 32.5 and 14.7 ms. The fixed stage-8 median fell to 60 renderer calls and 671k triangles.
- **Several features were already present at the perf merge.** The archived code already submitted three separately tinted instances per bought star within one batch, updated the boss HUD every frame, and emitted winter snow at 15 flakes per simulation second. The release changed the carried garrison and added stun warning rings. In the stage-8 release seek the garrison carried 73 bought and 12 lucky stars. All bought counts were at or below five, so the ★N overflow canvas label was absent in that sampled pose. Ordinary damage-number raster blits were the measured overlay cost. In the four release phone profiles, the reel UI modules together accounted for roughly 33 ms of sampled self time across 40 s. The winter weather module accounted for roughly 3 ms across the two winter profiles. These counts exclude work inside their callees. The release already cached merge-lane junction distances until the open routes changed.

### Changes and limits

- The overview submits four static forest instance streams when all four strips are in view. Close views retain strip culling. Flat road cues draw both faces in one pass. A bought or lucky tower star uses one colored instance, with the original rim, face depth, crown and purchase animation. Offscreen star rows skip submission. Billboards reuse the camera axes and stable instance colors skip conversion and buffer upload.
- Repeated damage labels share a bounded raster cache across targets. Fonts and pixel-ratio changes invalidate the cache. Boss status uses the 120 ms HUD tick and responds to phase changes. HUD keep-out measurements run before the next frame's DOM writes. Log playback passes its short log list directly to items. A real-speed bot now uses the live catch-up cap of three fixed ticks at 1× pace. Explicit accelerated practice retains its test clock. The fixed-tick simulation and its replay digest are unchanged.
- At normal load the game keeps its original quality. In a fixed-high stage-8 opening pose at 2000×1400 drawing-buffer pixels, **99.92% of RGB pixels matched exactly** and 0.026% differed by more than eight channel levels. The high-quality real-GPU check reported no shader errors. In a separate desktop quality probe, injected 50 ms frame samples reduced renderer passes from 27 to 21, then 5 and 2. Shadows dropped from 2048² to 512² at tier 2. A DPR-2 desktop now steps through 1.5 and 1.0. Only auto can take the final 0.85 rung, after tier 5 still measures above 35 ms p95. It updates shadows at up to 8 Hz, lowers ambient leaves from 100 to 20, caps live particles at 180 and gives damage labels 12 slots, including six reserved for priority cues. Fixed high retained 27 passes, DPR 2 and 2048² shadows under the same injected load.
- **Phone floor.** In a stage-8 isolation run on the first optimized build, the throttled phone measured 83.4 ms p95 with the complete field. Suppressing both WebGL and overlay drawing while retaining view updates measured 50.1 ms. Suppressing view updates too, while the bot, simulation, DOM HUD and audio controller continued, measured 33.4 ms with 240 animals. Per-cell CPU ranges were 20–28%, 20–23% and 27–72%, respectively. The remaining wall-time budget includes simulation, UI, browser scheduling, instance preparation and draw submission on the main thread. Further DPR cuts alone cannot recover that budget. This is a measured limit of these runs on the emulated device. Physical-phone GPU and thermal performance remain unmeasured.

A second release/fix series turned off the CPU profiler while keeping the frame, heap and renderer counters. These repeats show the run-to-run spread on the shared host.

| Phone stage | Release p50 / p95 / p99 ms | Fixed-path repeat p50 / p95 / p99 ms |
| ---: | --- | --- |
| 3 | 50.0 / 83.4 / 100.0 | 33.4 / 66.8 / 100.1 |
| 5 | 50.1 / 116.8 / 150.1 | 33.3 / 66.7 / 100.0 |
| 7 | 50.1 / 83.5 / 100.1 | 50.0 / 66.8 / 83.5 |
| 8 | 66.6 / 100.1 / 133.5 | 50.1 / 83.5 / 116.7 |

### Reproduce on the shared Windows host

Use PowerShell from the repository root. Extract the historical game below the current game's installed dependencies. The harness starts a local Vite preview and kills its Chromium and preview process trees after each invocation.

```powershell
$archive = 'acorn-guard/tools/out/frame-reference'
New-Item -ItemType Directory -Force $archive | Out-Null
git archive --format=tar -o "$archive/merge.tar" 2e0d60e acorn-guard
tar -xf "$archive/merge.tar" -C $archive
Push-Location "$archive/acorn-guard"
npx.cmd vite build --sourcemap
Pop-Location
Set-Location acorn-guard
node tools/bench-frames.mjs tools/out/frame-reference/acorn-guard/dist merge merge
npx.cmd vite build --sourcemap
node tools/bench-frames.mjs dist fixed release
node tools/bench-frames.mjs dist fixed-timing release phone 3,5,7,8 --timing-only
```

For the release, repeat the archive/build step at `9db8877` and pass its dist directory with campaign `release`. Each invocation writes per-stage frame rows, host load samples and, when enabled, Chrome DevTools CPU profiles under `tools/out/frame-pass/<label>/`. The committed build passed all 374 tests, including the unchanged seed-90210 lock, the data validator and the standalone production build.

## Previous CPU-only measurements

Baseline `82b6c32`, Windows desktop, Node 25.5.0. The simulation now takes 0.173 ms at p95 with 250 animals, down from 0.214 ms. The largest reduction in a presentation burst was updating the particle pool, from 0.980 to 0.132 ms at p95. These are CPU measurements. Sustained frame rate, thermal behavior, visual quality and GPU time on a mid-range phone still need device verification.

## Matched measurements

| Work and unit | Before | After |
| --- | ---: | ---: |
| Sim tick, 150 animals, median / p95 ms | 0.1257 / 0.2266 | 0.0718 / 0.1449 |
| Sim tick, 250 animals, median / p95 ms | 0.1536 / 0.2138 | 0.1085 / 0.1732 |
| Sim tick, 300 animals, median / p95 ms | 0.1938 / 0.3198 | 0.1300 / 0.1992 |
| Nine world tags, four unchosen branches, median / p95 µs | 431.4 / 685.5 | 2.0 / 5.3 |
| Same-family new-build comparison, median / p95 µs | 46.6 / 88.7 | 2.2 / 2.7 |
| Full eight-family build options, median / p95 µs | 46.3 / 117.4 | 22.9 / 55.3 |
| HUD cycle queries with upgrade sheet open, median / p95 µs | 770.7 / 1052.5 | 158.6 / 324.9 |
| Particle emission and update, mean / p95 ms | 0.7436 / 1.0457 | 0.0832 / 0.1537 |
| Particle update alone, mean / p95 ms | 0.7269 / 0.9802 | 0.0786 / 0.1318 |
| Number ingestion, update and draw, mean / p95 ms | 0.0588 / 0.4088 | 0.0116 / 0.0263 |
| Number update and draw alone, mean / p95 ms | 0.0088 / 0.0201 | 0.0078 / 0.0155 |

Sim timings use 22 stage-five practice towers and exactly the named number of living animals for all 1,800 measured ticks per revision and load. The harness alternates revisions and discards warm-up. The HUD fixture times 1,000 warm cycles, advances the clock to make advice cold, and includes one full tower sheet in both revisions. It measures the sum of query work even though the new HUD spreads that work across frames.

The effects fixture uses 250 hit and knock events every 12 frames plus eight ordinary hits per frame. Values are medians of three alternating runs, each with 240 warm-up and 480 measured frames. Three.js updates real instance buffers. A counting Canvas2D sink measures JavaScript and draw calls. Rasterization, DOM layout, shader execution and the audio device are outside these timings.

## Determinism on the original five-stage build

For each fixed tick the verifier hashes the complete ordered event batch and public state, including empty batches. The state digest also includes the final save. Each revision received the same commands, including untargeted honey, barrage and rally. The raw generated map matched byte for byte under JSON serialization.

| Seed | Fixed ticks | Events | Matching event SHA-256 | Matching state and save SHA-256 |
| ---: | ---: | ---: | --- | --- |
| 3 | 1,500 | 5,093 | `b3f39d06550cb7da67a1148d658ea5f0f5c36757e66760434c8e1c28040c07d8` | `23b1d7d76de2a268cf66a320dde73db7b0aa1a6b8e0fcdb4ca43c22fdbbefe88` |
| 11 | 1,500 | 5,336 | `a2d485b32c5f5c5ab19b989a0d01e0e8814bbef0868974e0230f40a31a6345eb` | `27e734ca788ed8b30fa145667da7362015b2bd0c4462b648149d269ec8264469` |
| 47 | 1,500 | 5,121 | `128e65a5bba2dd04fb430d0df24d0175c94c978ef2d8da0281d96d04d7958466` | `2775f74f4e5afe50139408a5e745f51775c031026732b10ff1b2ff322cbcba62` |

The original 180-tick lock at seed 90210 was `b3c9dd736c2bfc74748a31a4883bf4a15c255528c1aeb2f62cd067a7f2923b4d`.

## Eight-stage campaign merge

The verification run compared the merged build with an archive of `381a59d`. Each stage-five replay spawned enemies on all four roads and compared ordered event batches and public state at every tick, plus the final save. The generated maps also matched byte for byte under JSON serialization.

| Seed | Fixed ticks | Events | Matching event SHA-256 | Matching state and save SHA-256 |
| ---: | ---: | ---: | --- | --- |
| 3 | 1,500 | 5,860 | `44ebfd969273406e244ed1031f152c758bef52f872ee0707eaa27abacfc70063` | `e7f7033fb4c0af0290efb1f9149cb07396dc90238d5c0f19fb1a84c64c95b20a` |
| 11 | 1,500 | 6,272 | `a9407d050637baefeb1733b354f1befc36d2aea8be2102bf31effbeadf4ec2f4` | `411a8981f5395abb35eed620b690d841f267c2b7b8a13c23b73ba4e17020ef06` |
| 47 | 1,500 | 5,705 | `729e1c61da3610e4d6789c8344a0beccbdb8648b0147acb101e54156e05a5d82` | `3743ee3d4e54c913caf35db4f552e680b487675a7791591da65c4e60cb707148` |

After all three comparisons passed, the 180-tick test at seed 90210 was re-recorded from the merged build. The same fixture independently produced `798aed344c673c4473732847797eb37482a5e96f766772cbc1fdbc30791af1c7` on the archived campaign.

## Findings and changes

The audit IDs below cover the 18 high, 26 medium and 19 low findings in the supplied review. Some findings describe the same work from different profiles. Counts refer to a single operation, frame, or fixture as indicated. Combined CPU measurements above include interactions between the changes.

### Simulation

| Audit finding | Change and evidence |
| --- | --- |
| moveEnemies-per-enemy, sim-jit-tier-churn, jit-shape-churn | Each spawn caches species, tier and route. The motion loop collects active healers and detects a possible leak. Healing updates only selected patients and emits accumulated heals in spawn order. A healthy horde without healers drops the separate healer search and per-body healing pass. Fourteen short runs recorded about 43 → 37–38 V8 bailouts and 177–178 → 115–116 scavenges. The leak loop had zero observed bailouts in the final run. |
| bound-counters-dictionary-mode | Clamp at the original write sites, before events and checkpoint capture. Fast-property towers increased from 0/22 to 22/22. Hero, stats and perks also regained fast properties. |
| grid-map-buckets, buffer-reset-realloc | A reusable 20×20 bucket window has a sparse fallback. A bucket keeps its array and an active count, clears inactive references, and preserves insertion order. A 250-body rebuild plus 50 queries fell from 36.44 to 21.08 µs median and from 32,683 to 2,280 allocated bytes per operation. |
| Barrage and honey density queries | Count matching bodies in-place with the existing radius, predicate and tie order. With 250 clustered candidates, honey fell from 0.682 to 0.229 ms and barrage acquisition from 0.500 to 0.235 ms median. |
| weakmap-side-tables, coins-grid-rebuild | Per-entity side memory uses a non-enumerable symbol. Enemy, coin and projectile memory lookups no longer probe WeakMaps. Coin buckets reuse storage. Resting piles are still visited in their original order to preserve joins, theft and pickup. |
| sim-event-payload-objects | Six frequent event types append the final record directly. A hit, shot, knock, status, damage-over-time or heal event goes from two event objects to one. Ordered payloads are covered by the transcript. |
| callstate-double-scan | Remove the intermediate recalculation and count animals only for an available call. Unavailable calls went from two body scans to zero, 0.404 to 0.019 µs per update in the probe. |
| options-fit-key, recommend-memo-per-tick | One tower-layout key per open build menu replaces eight. Tower lane membership is cached for the lifetime of the modeled range. Full options and complete HUD timings appear above. The per-tick recommendation API used by bots keeps its original freshness. |
| map-decor-at-import | Pre-index scenery clearance candidates and reuse fixed geometry in the seeded placement loop. Fresh-process map import fell from 128.65 to 71.92 ms median across 15 runs per revision. The same 353 decor objects were generated. |

### Rendering and feedback

The scene inventory uses stage five, 22 towers, a camera at the hero start and 250 spread coins. Geometry and eligible object counts come from the real Three.js scene and frusta.

| Audit finding | Change and evidence |
| --- | --- |
| R1, MR-02 | Mobile auto starts with ink, LOW SMAA, AO and bloom off, and byte composer targets. The full-resolution post operations fall from seven to four, then to one with SMAA bypassed. At the initial 1.25 DPR cap the portrait target falls from 740,610 to 513,785 pixels and the landscape target from 599,400 to 416,250. Low uses 1.0 DPR. The two composer buffers fall from eight to four bytes per pixel each. |
| R2 | Use a texel-snapped receiver box and remove distant foliage from the economy caster set. Shadow maps fall from 1024² to 512². Eligible tree triangles fall from 121,824 to 5,904 at 390×844 and from 58,896 to 3,936 at 740×360. The lowest tier refreshes moving shadows at up to 30 Hz. |
| R3 | On the multi-draw backend, rigid tower joints use normal batches. Tower meshes fall from 36 to 2, shadow meshes from 35 to 1, and tower skin proxies from 34 to 0. The portable backend retains packed skins because separate joints there would each require an ordinary draw. Across 56 tower configurations and two poses on both backends, nondegenerate triangle counts matched. The maximum relative bounds and area-weighted moment error was below 4.3×10⁻⁸. |
| R4, MR-01 | Frame-time p95 and missed deadlines replace the mean-FPS trigger. A synthetic 45 Hz trace used to stay at full cost and now reaches the lowest tier in about six seconds. Restoration requires at least 20 healthy seconds, backs off after failure and stops retrying a twice-failed tier. Auto remembers its choice per tab and device class. Fixed high stayed high through a 30 Hz trace. |
| R6 | Weld identical painted vertices on towers and the barn. Lv5A cannon vertices fall from 9,392 to 4,046, fountain from 7,604 to 2,358 and sling from 6,842 to 3,357. Barn vertices fall from 55,017 to 28,515. |
| R7, view-map-iteration | Apply recoil before the tower's regular sync. A firing tower goes from two syncs to one. The idle village fixture goes from 24 to 10 syncs per frame. Transient-map cleanup uses keys or records directly. Flash, tint and tier now use one instance attribute upload per body layer, down from three. |
| R8, R9 | Ground draws after order-zero opaque geometry. Horizon bounds skip whole strips outside the close camera. Eligible strip draws fall from 16 to 4 in portrait and from 16 to 8 in landscape. The overview retains the horizon. |
| Coin visuals | Cull coin spheres before animation/submission. The 250-coin fixture submits 80 in portrait and 115 in landscape. Median coin-update CPU fell from 0.113 to 0.058 ms and from 0.093 to 0.051 ms respectively. |
| R11, ui-08 | Full circles need zero per-fragment angle calculations, down from one. Empty decal corners discard before blending. A mark skips one composed Object3D transform. The hero marker uses the camera's cached height, removing one viewport layout read per update. |
| R12, LB-4, terrain-cpu-copies | Two 1536² masks become two 1024² masks. GPU storage falls from 18 to 8 MiB, retained CPU backing from 18 to 0 MiB after upload, and the two scratch arrays from 18 to 8 MiB. Context restoration regenerates the mask bytes. |
| Particle burst budgets | Clamp requests before random, trigonometric and transform work. Mobile economy allows 96 emissions per frame and 600 live particles, with 16 slots reserved for priority cues. Full quality allows 384 and 3,000. Reduced motion halves emissions. The burst fixture peaked at 2,904 → 284 particles. Explosion rings and the first impact, boss tells, and individual mesh flashes survive the cap. |
| R5, MR-08, view-number-labels | Merge ordinary and critical blast totals separately. Prioritize boss, crit, purchase, barn and multi-kill feedback. Cache label rasters, lower the overlay DPR to 1.25 on mobile auto and 1.0 on low, and clear a finished frame once. Peak labels fell from 60 to 28, strokes across 480 frames from 18,436 to 64, and clears over 60 idle frames from 60 to 0. |
| Barn hits, audio-node-churn and trap sales | Twenty simultaneous leaks generate four HUD animations instead of 80 and one world ring instead of 20. Individual leaks still reach the records. Group repeated hit sounds before voice allocation. In a 720-frame audio fixture nodes fell from 6,213 to 4,428, gain nodes from 4,154 to 2,369 and distinct wobble arrays from 148 to 3. Selling the last trap reduced its retained audio records from one to zero. The jackpot reel and purchase/multi-kill cues keep their own delivery paths. |

### HUD, pacing and entry

| Audit finding | Change and evidence |
| --- | --- |
| ui-refresh-query-burst, ui-refresh-advice-rebuild, ui-01 | Nearby labels use `towerTag`, the open panel keeps `towerInfo`, and one fresh-build comparison models only its own family. Nine labels with four branch choices fell from 431.4 to 2.0 µs median. All five levels are tested against the full panel. |
| ui-02, MR-10 | Replace the separate 200 ms marker timer with the HUD's recommendation. Scheduled requests fall from approximately 13.3 to 8.3 per second. At 60 Hz the HUD, tray, world labels and map occupy separate frames in each 120 ms cycle. A pad change refreshes its sheet immediately. Todo lines refresh about twice per second. |
| ui-03 | Reuse cards, panels and event listeners. A warm tower-to-build switch created 128 → 0 DOM elements, installed 57 → 0 listeners and assigned SVG markup 16 → 0 times. Recommended-card centering moves its two rect reads to the next frame. The portrait skill glide uses a resize observation and batched rect reads. |
| ui-04, ui-05, MR-09, ui-11 | World-position CSS properties stop inheriting through descendants. Four repeating glows move off animated box-shadow onto opacity/scale with reduced-motion handling. HUD keep-out nodes are collected once instead of querying the full tree about twice per second. |
| ui-06 | Group map circles by family/color and draw bosses above the horde. With 250 animals and 22 towers, fill/stroke calls fell from 329 to 50, total Canvas method calls from 1,007 to 736. The small map redraws at about 4.2 Hz instead of 8.3 Hz. |
| catchup-and-pace, MR-05 | A 250 ms hitch used to request 15 live ticks at 1× and 30 at 2×. Live catch-up is bounded to 3 or 5 fixed ticks at 1× or 2× (3.0.7: 1.5× is gone, and 2× exists in admin mode only). Excess wall time is dropped. Bot and test-speed controls retain their clock behavior. |
| MR-03 | A time deadline caps a 120 or 90 Hz display at about 60 scene presentations per second. A native 30 Hz display still receives 30. The Node integration test drives all four frequencies. Fractional-pose interpolation at 1.5× is deferred because it also requires synchronizing hits, targets, recoil and world labels to interpolated poses. |
| ui-13, MR-06 | Continuous paused and covered-perk draws fall from one per vsync to zero once held. Resize and settings changes each redraw once. Hidden pages cancel the frame callback and discard elapsed hidden time. Briefings finish their road tour before holding. Festival, victory and jackpot presentation keep their existing clocks. |
| LB-1, LB-2, LB-5, R10, MR-04 | Paint loading status before creating WebGL. Consume initial events before the first pose so run-entry rig builds fall from two to one. In five fresh Node processes per revision, median terrain construction fell from 243 to 193 ms and terrain plus stage-five village entry from 484 to 440 ms. Scene compilation goes from zero to one covered `compileAsync` call against the actual target, followed by covered post draws. Future chapter templates warm one at a time while reading the briefing. At 250 same-type animals, body buffer growths fell from three to one and 500 health-bar growths from two to zero. GL compile time remains unmeasured. |
| LB-3, LB-7, LB-10 | The static title import graph falls from 86 local files and three rendering packages to 49 local files and zero rendering packages. The view is requested after the title paints. The bot loads on demand. The 279,550-byte title image becomes a separately cacheable file and the logo is preloaded. Ship the generated `assets/` directory with the HTML. |
| LB-6 | Preload the Jua subset containing all supported characters in shipped source text. The original subset was 123,572 bytes. The regenerated eight-stage subset is 124,548 bytes, compared with 369,096 bytes for the full font. The full Jua face remains available for future content and player text. Regenerate with `python scripts/subset-font.py` when copy changes (3.2.0 round 2: regenerated, 136,888 bytes, 763 glyphs: the copy since the last rebuild had 59 glyphs that were missing (and one that was no longer used), among them 억 and 씨, which the canvas that paints the damage numbers drew in a system font; `tests/ui.test.mjs` now checks the atlas's glyphs against the subset). |
| LB-8 | A preloaded navigation uses one request and avoids a duplicate fetch. Matching ETags cause zero cache-body writes instead of one. Hashed chunks are served from cache. The standalone worker precaches every emitted asset, including deferred chunks. The hub waits for old clients to close before pruning old chunk URLs. The four-second network-first fallback is preserved. |
| MR-12 | The standalone Android manifest now declares the game category, changing the Android Game Mode category opt-in from absent to present. |

The remaining medium/low items need a separate integration decision. **ui-07** retains the three HUD vignette layers to preserve flash, reduced-motion and no-postprocessing behavior. **MR-07** retains the existing fatal context-loss/reload dialog and checkpoint recovery. Transparent whole-renderer recovery and Android WebView process recovery need lifecycle testing. The native Android keep-screen-on flag in **MR-06** remains app-wide. **LB-9** leaves the AO library in the deferred view chunk. A separate asynchronous AO module would change quality-switch initialization. Persistent resting-coin indexing would also require preserving pile insertion order across movement, pickup and theft.

## Verification and integration

Run these from `acorn-guard/`. To reproduce the campaign replay, extract `acorn-guard/` from `git archive 381a59d` and pass the extracted game directory to `--before`. The original five-stage timings used `82b6c32` as their baseline. Keep both render fixture roots under the same installed Three.js dependencies, or resolve the lockfile versions for both through a Node loader.

```sh
node tests/run.mjs
node tools/validate-data.mjs
node tools/bench-horde.mjs --before=<reference-acorn-guard> --verify
node tools/bench-horde.mjs --before=<reference-acorn-guard>
node tools/bench-ui.mjs [reference-acorn-guard]
node tools/bench-effects.mjs [reference-acorn-guard]
node tools/bench-render.mjs [reference-acorn-guard]
```

The eight-stage merge passed all 342 game tests and data validation. Both the standalone Vite build and the hub site build succeeded. The standalone worker precached all nine emitted assets. In headless Chrome, a fresh hub install launched a stage-five wave offline and served the view, Three.js, postprocessing and bot chunks from its worker. Physical-phone frame rate and raster appearance still need device testing.
