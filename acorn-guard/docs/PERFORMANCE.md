# Mobile horde performance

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
| catchup-and-pace, MR-05 | A 250 ms hitch used to request 15 live ticks at 1× and 30 at 2×. Live catch-up is bounded to 3, 4 or 5 fixed ticks at 1×, 1.5× or 2×. Excess wall time is dropped. Bot and test-speed controls retain their clock behavior. |
| MR-03 | A time deadline caps a 120 or 90 Hz display at about 60 scene presentations per second. A native 30 Hz display still receives 30. The Node integration test drives all four frequencies. Fractional-pose interpolation at 1.5× is deferred because it also requires synchronizing hits, targets, recoil and world labels to interpolated poses. |
| ui-13, MR-06 | Continuous paused and covered-perk draws fall from one per vsync to zero once held. Resize and settings changes each redraw once. Hidden pages cancel the frame callback and discard elapsed hidden time. Briefings finish their road tour before holding. Festival, victory and jackpot presentation keep their existing clocks. |
| LB-1, LB-2, LB-5, R10, MR-04 | Paint loading status before creating WebGL. Consume initial events before the first pose so run-entry rig builds fall from two to one. In five fresh Node processes per revision, median terrain construction fell from 243 to 193 ms and terrain plus stage-five village entry from 484 to 440 ms. Scene compilation goes from zero to one covered `compileAsync` call against the actual target, followed by covered post draws. Future chapter templates warm one at a time while reading the briefing. At 250 same-type animals, body buffer growths fell from three to one and 500 health-bar growths from two to zero. GL compile time remains unmeasured. |
| LB-3, LB-7, LB-10 | The static title import graph falls from 86 local files and three rendering packages to 49 local files and zero rendering packages. The view is requested after the title paints. The bot loads on demand. The 279,550-byte title image becomes a separately cacheable file and the logo is preloaded. Ship the generated `assets/` directory with the HTML. |
| LB-6 | Preload the Jua subset containing all supported characters in shipped source text. The original subset was 123,572 bytes. The regenerated eight-stage subset is 124,548 bytes, compared with 369,096 bytes for the full font. The full Jua face remains available for future content and player text. Regenerate with `python scripts/subset-font.py` when copy changes. |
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
