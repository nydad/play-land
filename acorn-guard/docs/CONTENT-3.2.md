# 도토리 수비대 3.2 콘텐츠 설계

Owner requests PT-35 to PT-44 (docs/REQUIREMENTS.md). This file is the single spec every implementation track reads. Player-facing text is Korean; the technical spec is English. Research notes behind it (read-only maps of the code, 2026-12-01) are summarised inline with file anchors.

Ground rules for every track:
- Deterministic sim (DT 1/60, seeded RNG). New randomness is derived with a `mix(seed, index, salt)` hash like `surgeLane` (sim/waves.js), never by drawing `c.rng` in a new place, so existing streams do not shift.
- New per-enemy runtime state goes in the private side record `m = c.mob.get(e)`. A new field on the enemy entity `e`, on towers, on `s.wave` or `s.bosses` is set **only when used** (tests/sim.test.mjs 'mixed horde keeps its fixed-tick event and state replay hash' hashes the state).
- Save compatibility: checkpoints stay loadable (RULES_VERSION stays 14). Anything derived from saved data (seed, wave index, champion slots, stars) needs no save field.
- Every surprise is telegraphed: at least 3 s on the map plus a HUD line, and a briefing line on first appearance. Never two new surprise events in one wave, never in wave 1 of a stage.
- Phone performance (docs/PERFORMANCE.md): new looks reuse the shared enamel/fur materials and instanced layers; per-frame code allocates nothing; particles go through `fx.room()` budgets.
- Balance is re-measured once at the end (3.1.9): interim patches may leave the stage-snapshot digest tests stale (tests/data.test.mjs checkPressure, validate-data "inputs changed"). Every other test stays green.

## 1. 곰 버그 (PT-35) and boss disable colours (PT-39) → 3.1.2

### Bear
Root cause (reproduced): view/index.js:441 calls `enemies.kill(e, s.mode !== 'endless')`; view/enemies.js:555 marks any story bear death `sit`, and `updateDead` never ages a `sit` entry out. Since 3.0.9 stage 8 is not the last stage, so the stage-8 bear sits on the road through stages 9–19. The sim is clean.
Fix (view only): sit only on the final story stage (`isFinal(s.chapter)` from data/late.js) — otherwise the bear dies like other bosses (tumble, pop, small escape); also drop any `sit` entry on `chapterStart` unless the phase is victory, and release its rig. Stage 8's clear text already says the bear retreats: play a short "retreat into the snow" (the bear tumbles, then a snow puff) instead of the sitting pose.

### Disable colour language
Today: stun = grey tint + three tiny gold stars + one orange thin warning ring for every boss; burial = no tint, no 3D warning, a tilt and dust. Plan: every boss has a signature colour and an icon; the warning, the affected towers and the HUD all use it.

| 보스 | 무력화 | 색 | 아이콘 | 풀기 |
| --- | --- | --- | --- | --- |
| 멧돼지 대장 | 포효 기절 | 주황 `#ff9a3c` | 별 | 대장 손길 |
| 두더지 왕 | 흙에 묻힘 | 흙갈색 `#b8814a` | 삽/흙더미 | 곁에 0.3초 |
| 까마귀 왕 | 울음 기절 | 보라 `#a77bff` | 깃털 | 대장 손길 |
| 대왕 풍뎅이 | 충격 기절 | 전기 노랑 `#ffe14d` | 번개 | 대장 손길 |
| 대왕 곰 | 포효 기절 / 내려찍기 묻힘 | 진홍 `#ff5c5c` / 눈흰 `#dff1ff` | 별 / 눈더미 | 손길 / 0.3초 |
| 개미왕 (새) | 개미산 부식 | 산성 초록 `#8be04a` | 물방울 | 대장 손길 |
| 서리 여우 (새) | 얼림 | 얼음 `#9fe9ff` | 눈송이 | 곁에 0.3초 |
| 수리부엉이 (새) | 어둠 (사거리 절반) | 남보라 `#6f6cff` | 달 | 저절로 |
| 고슴도치 대왕 (새) | 가시 기절 | 분홍 `#ff6fb5` | 가시 | 대장 손길 |

Implementation (view/ui only; no digest change):
- A table `src/view/disable-looks.js`: `DISABLE_LOOK[bossType] = { stun:{color,icon,label}, bury:{...} }` plus a `lookFor(event)` that resolves the boss id in `stun{towerIds,dur,by}` / `disable{towerId,dur,by}` / warnings to its type (view keeps `id → type` from spawn/intro events). The view keeps a per-tower `{look, until}` record (not sim state) and clears it when the tower's `stunned`/`disabled` reaches 0.
- Warning: the stun circle becomes a translucent filled disc + ring in the boss colour (view/index.js:759); burial targets (`hud.burial.towerIds`) get a pulsing ring + countdown arc on each targeted tower in the boss colour (today they have no 3D mark).
- Affected tower: tint in the boss colour via `batches.sync(record, tint, flash, gray)` (village.js:121; same for buried), a ground ring, and the icon orbiting/bobbing over it (replace the three tiny stars with three larger icon glyphs or tinted stars). Buried/frozen towers also get a mound/ice-block accent (one shared accessory layer).
- UI: the bubble over each disabled tower takes the colour and says what to do ("곁에서 파내요", "손길로 깨워요"); minimap marks disabled towers with coloured dots; a first-time toast per boss names it ("곰이 포효했어요: 빨간 초소를 깨워요"); the boss HUD banner accent uses the colour. Add the bear's missing roar line and an enrage cue (red glow + toast "곰이 화났어요! 개미 떼가 몰려와요").
- New bosses (section 5) add their rows to the same table.

## 2. 대장 외형 (PT-38) → 3.1.3

The hero is one skinned mesh built in art/hero.js (11 bones, enamel material). Extra parts on existing joints cost no draw calls (tested). Looks change by hero level and season; toggled by scaling part joints (0 ⇄ 1) in `makeHero().update`, no allocations.

| 대장 레벨 | 모습 | 한 줄 |
| --- | --- | --- |
| 1 | 도토리 투구, 파란 목도리 (지금) | — |
| 5 | 목도리가 빨갛게, 가슴에 도토리 훈장 | "대장이 훈장을 받았어요" |
| 10 | 나무 가슴받이 + 투구 깃털 | "대장이 갑옷을 입었어요" |
| 15 | 초록 망토(금테), 뛰면 펄럭 | "망토가 생겼어요" |
| 20 | 황금 도토리 왕관 + 발밑 금빛 고리, 꼬리 끝 반짝 | "숲의 왕이 되었어요" |

- Winter stages (weather snow, stage 5+): fluffy earmuffs on the ears; stage 20: a tiny snow cap on the helmet.
- Evolution moment on reaching 5/10/15/20: sparkle burst + toast + short pose (both arms up).
- Fever: tail tip glows; rally horn: horn pose (the existing cheer pose).
- Title-screen/doc gallery: `src/artgallery.js` shows the five looks.

## 3. 지도: 가운데 터와 굴 (PT-42, PT-43) → 3.1.4

### Two new sites
No point near the barn passes today's site rules (all trunk pockets are taken). Chosen:
- `F4` at (-2.75, -14.75), pad (-2.75, -12.5), opens stage 1: inside the trunk loop, covers all four roads' shared trunk. Needs the site spacing rule 4.5 → 3.5 m (tools/validate-data.mjs:264).
- `C3` at (17.25, -9.75), pad (16.71, -7.72), opens stage 2: at the east+south merge C. Spacing 4.0 to C1.
With both, the placement-test floors pass (22.043 / 22.017 / 33.987; tests/placement.test.mjs). Bookkeeping: validate-data roster and per-stage counts [12,7,2,2]; tests/sites.test.mjs OPEN_BY_STAGE [12,19,21,23,…]; practice.test counts; **checkpoint legacyBoards must add the current 21-site board** so existing saves load (checkpoint.js:262/304); garrison orders (src/data/garrisons.js) place F4 and C3 from stage 14 so bot/practice boards use them; docs counts (GAME, DESIGN, README, CONTRACT).

### Burrows that grow with the story
Not every stage: four looks at milestones, so entering stage 5, 9, 13 and 17 feels like a step up.

| 굴 단계 | 스테이지 | 모습 | 게임 |
| --- | --- | --- | --- |
| 1 | 1–4 | 흙구멍 (지금) | — |
| 2 | 5–8 | 쌍굴 + 흙덩이 (지금의 커진 굴) | 호위 개미·까마귀 (지금) |
| 3 | 9–12 | 뼈·돌 테두리, 어둠 속 두 눈이 길 색으로 번쩍 | 마지막 웨이브에 왕관 쓴 굴지기 하나 |
| 4 | 13–16 | 가시 뿌리 아치 + 길 색 깃발 | 호위가 한 마리씩 더, 굴지기 갑옷 |
| 5 | 17–20 | 뿔 해골 토템, 불씨 빛, 검은 연기 | 웨이브마다 굴지기, 호위 빨라짐 |

- Looks live in a new module (not hashed by tools/stage-digest.mjs); the gameplay rows extend `BURROW_GROWTH.escorts` (hashed; re-recorded in 3.1.9).
- On a level-up stage the camera tour lingers on one mouth with a burst; the briefing says "굴이 3단계가 되었어요: 왕관 쓴 굴지기가 나와요"; the minimap disc and the briefing road row show the level number.
- Decor/crate clearance around mouths grows with the bigger mounds (map.js nearMouth).

## 4. 초소 각성: 레벨 10부터 (PT-36) → 3.1.5

"Level" = 단계 + 산 별: 5단계 ★5 is **Lv10 (각성)**, ★8 is **Lv13 (각성 II)**. Practice boards reach ★5 median around stage 13–14 and ★8 around stages 19–20; a focused player gets there earlier. The ability is derived from `branchId` and the bought star count (`starUps.length`) in `model()` (sim/towers.js:52) — no new save field. Data table: new `src/data/abilities.js` keyed by branch id (not inside TOWERS/constants, which are hashed; it will be hashed by the 3.1.9 re-record anyway).

| 갈래 | 각성 (★5) | 각성 II (★8) | Hook |
| --- | --- | --- | --- |
| 저격 망루 | 급소 사격: 4발마다 관통 탄, 일직선 3마리, 정예·보스 2.5배 | 3발마다 | counter in fire() |
| 연발 새총 | 솔방울 소나기: 6초마다 사거리 안 모든 적에게 한 발씩(1.5배) | 4초마다 | timer on m |
| 박격포 | 불씨 포탄: 떨어진 곳 2.2m가 3초 탐(초당 탄 피해 15%) | 4초, 2.8m | pools pattern |
| 가시 폭탄 | 연쇄 가시: 이 초소가 잡은 적이 가시 4개로 터짐 | 6개 | on-kill in deaths() |
| 뒤집기 덫 | 거대 덫: 3번째 덫마다 거대 덫, 보스 2.5초 뒤집기·일반 적 1초 기절 | 2번째마다 | traps() |
| 줄줄이 덫 | 지뢰밭: 터진 덫이 한 번 더 장전 | 튕김 반경 +30% | traps() |
| 얼음 샘 | 빙결 지대: 3번째 물결마다 길에 4초 얼음판(40% 느림) | 얼음판에 들어온 적 바로 얼림(보스 제외) | m.pulses |
| 물대포 | 해일: 8초마다 사거리 안 땅 적을 3m 밀기(보스 1m) | 6초마다, 피해 2배 | timer on m |
| 여왕벌 | 벌떼 군단: 벌 +4, 독이 옆 적 1마리로 번짐 | 2마리로 번짐 | fire()/dots |
| 말벌 | 치명 독: 녹은 적이 죽으면 3m 안 적에게 녹임 4초 | 4.5m, 6초 | on-kill |
| 천둥 버섯 | 낙뢰: 7초마다 사거리 2배 안 체력 큰 적에게 벼락(4배) 후 튐 | 5초마다 | timer on m |
| 감전 버섯 | 과충전: 기절이 2마리 더 튐, 보스도 0.5초 | 3마리 | lightning() |
| 돋보기 | 태양 집광: 표적을 바꿔도 열이 남음, 다 뜨거우면 6m 관통 | 열 오르는 속도 1.5배 | beams() |
| 프리즘 | 무지개 분광: 처치마다 4초 동안 빛줄기 +1(최대 +3) | 최대 +5 | beams() |

- Telegraph to the player: the tray shows the next unlock ("★5에서 각성: 급소 사격") and, once unlocked, the ability line; the star-roll result card announces "각성!" on reaching ★5/★8.
- Look: awakened towers get a gold trim + soft glow (one hidden joint toggled by tier, no new material); Lv13 adds a second ring. The ability firing has a distinct cue (big volley, bolt from the sky, wave splash) reusing fx layers.
- Measurement: `tools/tower-duel.mjs` gains `--stars=N` (sets `starUps` directly for a controlled duel) to check each ability's gain; target: awakening adds about +25–40% effective output for its role, II another +15–25%.

## 5. 새 적과 변종 (PT-37, PT-44) → 3.1.6

Today tier colours saturate at stage 8 (everything is 검은) and stages 9–19 replay three wave sets: that is the "content shortage". Three layers of variety:

1. **전투개미 (new species `soldierAnt`)** — bigger red-black ant with helmet plates and mandibles (new model from `ant(p,true)`), armour 3, HP ≈ 6.5× an ant (not fodder-capped), marches in squads of 5–6. Debuts in stage 8 (two waves), then late stages turn part of the ant groups into soldier squads (rising share 30% → 60% from stage 9 to 20, bodies converted by HP so wave budgets hold). Weak to 여왕벌 독·박격포·번개; strong vs 솔방울·덫. Intro: "전투개미: 투구를 쓴 개미 분대예요. 독과 박격포로 깨요."
2. **갑옷 변종 (armoured variants of existing animals)** — from stage 9 a deterministic share of 들쥐·족제비·너구리·고슴도치 wear acorn-cap helmets and bark plates: armour +3, HP ×1.25, name prefix "갑옷" (갑옷 들쥐 …). Share 15% at stage 9 rising to 40% at 20. Shown in the wave preview ("갑옷 6"). Drawn with one shared accessory layer (like the elite crowns layer), so it costs one draw call total.
3. **늦은 색 단계 (two more colour stages)** — after 검은 (stage 8–12): **은빛** (stages 13–16: "은빛 털: 느려짐·얼음이 반만 들어요 + 첫 한 방 막기") and **그림자** (stages 17–20: "그림자: 3초마다 0.6초 흐려져 겨냥이 안 돼요(덫·범위는 들어요)"). Shader coats only (free). tests/v2.test.mjs TIERS locks are updated deliberately.

## 6. 새 보스 넷 (PT-40) → 3.1.7

Each new boss has one readable gimmick, a disable colour (section 1) and a 50% phase line. Base numbers are starting points; 3.1.9 tunes them.

| 보스 | 생김새 | 기본 | 기믹 | 50%에서 |
| --- | --- | --- | --- | --- |
| **개미왕** `antking` | 왕관 쓴 거대한 붉은 개미, 큰 턱 | 체력 30000, 갑옷 10, 느림 0.8 | 7초마다 전투개미 분대(4) 낳기; 6m 안 개미류 페로몬(빠르기 +25%, 받는 피해 −20%); 12초마다 가장 가까운 초소 2곳에 개미산(1.5초 예고, 초록) → 6초 부식(공격 멈춤, 손길로 닦음) | 여왕의 부름: 열린 굴마다 개미 12마리 |
| **서리 여우** `frostfox` | 큰 꼬리의 은빛 여우 | 체력 16000, 갑옷 2, 빠름 1.6 | 10초마다 1.2초 서리 자국 예고 후 길 앞으로 6m 순간이동; 14초마다 곁 초소 3곳 얼림(얼음, 0.3초 머물러 깨기, 5초) | 분신 둘: 진짜와 똑같이 생긴 분신(체력 15%, 물지 않음), 분신은 1초마다 깜빡 |
| **수리부엉이** `owl` | 큰 눈의 회색 부엉이, 하늘 | 체력 20000, 하늘, 갑옷 0 | 14초마다 1.5초 예고 후 7m 원을 6초 어둡게: 안의 초소 사거리 절반(남보라); 12초마다 까마귀 4 부름 | 밤 사냥: 6초 동안 하늘로 높이 올라 하늘 초소만 맞힘, 빠르기 1.4배 |
| **고슴도치 대왕** `hedgeking` | 가시 왕관의 커다란 고슴도치 | 체력 26000, 갑옷 6 | 12초마다 3초 웅크림(번개 외 피해 −80%, 구르며 빠르기 2배); 풀 때 가장 가까운 초소 3곳에 가시(1.5초 예고, 분홍) → 4초 기절 | 가시 비: 웅크림이 5초, 가시가 5곳 |

Placement: authored stages 1–8 keep their bosses. Late stages (9–19) keep each wave set's boss count and roads (set 5: two, set 6: two with one flying slot, set 7: three) but swap in new leaders, so the repeats of sets 5/6/7 play differently. Stage 20 stays the bear (with the king beetle visiting).

| 스테이지 | 묶음 | 보스 |
| --- | --- | --- |
| 9 | 5 | 개미왕 (첫 등장) + 멧돼지 대장 |
| 10 | 6 | 수리부엉이 (첫 등장, 하늘 자리) + 대왕 풍뎅이 |
| 11 | 7 | 서리 여우 (첫 등장) + 두더지 왕 + 까마귀 왕 |
| 12 | 5 | 고슴도치 대왕 (첫 등장) + 개미왕 |
| 13 | 6 | 수리부엉이 + 고슴도치 대왕 |
| 14 | 7 | 멧돼지 대장 + 개미왕 + 까마귀 왕 |
| 15 | 5 | 서리 여우 + 두더지 왕 |
| 16 | 6 | 수리부엉이 + 대왕 풍뎅이 |
| 17 | 7 | 개미왕 + 고슴도치 대왕 + 서리 여우 |
| 18 | 5 | 서리 여우 + 멧돼지 대장 |
| 19 | 6 | 수리부엉이 + 개미왕 |
| 20 | 8 | 대왕 곰 (+ 대왕 풍뎅이 방문) |

Registration checklist per boss (from the code map): ENEMIES `boss()` row; art/bosses.js builder + `builders` map + art/measure.mjs + artgallery; ui/icons.js symbol; data/text.js ENEMY_INTRO, ENEMY_COUNTERS, BOSS_GIMMICK; ui/index.js ability/stun lines; view/feel.js SHAKING_ABILITIES; audio ability map; sim/enemies.js abilities() branch reusing warnStun/warnBurial/bury/advanceStuns/summon/flank; tuning bossHpMul/returnBossHp/finaleHpByBoss for the late stages; validate-data finales table and tests/data.test.mjs late lineup assertions (they compare to the set's authored lineup: change them to the new table); bot.js air-boss handling (today keyed on `crowking`, make it any flying boss); damage-forecast boss paths; ENDLESS.bosses.

## 7. 의외성과 난이도 (PT-41) → 3.1.8

Design references: Hades heat/pacts (named, shown-up-front rules), Diablo champions (elite affixes with colour), Left 4 Dead director (panic events with a warning), Slay the Spire elites (risk/reward), Into the Breach (everything telegraphed). All derived from (run seed, wave index, salt); a retry replays the same event, so it is learnable.

1. **겨울 징조 (stage mutators, stages 9–20)** — each late stage opens with one named rule shown in the briefing and as a HUD chip; authored per stage so set repeats differ: 질풍(동물 10% 빠름), 서릿발(들쥐·개미가 갑옷), 굶주림(새면 곳간을 1.4배 물음, 처치 도토리 +15%), 얼음 길(느려짐·얼음이 40% 덜 듦), 밤(초소 사거리 −10%, 대장이 드러내는 반경 2배), 풍년(처치 도토리 +25%, 동물 체력 +10%). Stage 20: 마지막 겨울(질풍 + 굶주림).
2. **정예 특성 (elite affixes, stages 9+; one crowned elite in two)** — a coloured aura ring + icon: 치유 후광(초록: 3m 친구 치료), 질주(노랑: 1.3배), 분열(주황: 죽으면 졸개 3), 방벽(강철: 처음 받는 피해 4번 절반), 굴파기(갈색: 땅속으로 숨었다 나옴). Shown in the wave preview before the wave. Never in an ambushed wave and never in a wave with a wanted crown (one new event per wave).
3. **매복 (ambush)** — from stage 9, about one ordinary wave in three: 4 s before, the quietest road's burrow pulses red and a banner says "동쪽 굴에서 기습!"; a burst (≈8% of the wave's HP, taken from the schedule) comes out there. Never wave 1, never a boss wave, never two in a row.
4. **현상수배 (wanted elite)** — in late stages one planned crown in waves 3 and 5 wears a gold "현상수배" ring; killing it before it passes 75% of its road pays a big deterministic acorn rain (no slot roll), otherwise it just bites. Optional skill reward.
5. Bosses' own surprises (section 6): fox blink and clones, owl darkness and night hunt, hedgehog curl, ant king's call.

Difficulty targets for 3.1.9 (measured with stage-check boards, fun-metrics continuous runs, strategy-probe controls):
- Stages 1–8 stay inside today's windows (tools/targets.mjs).
- Late stages: the normal bot's median barn below 100 on at least 9 of 12 late board stages and at least 4 of the 7 stages 13–19 in continuous play; the jackpot-free good bot still clears (loses at most 3 of 24 late samples); stage 11 stops being a lone spike.
- PT-31 controls still fail (one tower type, bad sites, single tower).
- A non-boss share of barn loss appears (affixes, ambushes), not only boss leaks.

## 8. Patch order

| 판 | 내용 |
| --- | --- |
| 3.1.2 | 곰 버그, 보스별 무력화 색·아이콘·경고 |
| 3.1.3 | 대장 외형 (레벨 5·10·15·20, 겨울 귀마개) |
| 3.1.4 | 가운데 터 둘(F4, C3), 굴 단계 (모습·브리핑·미니맵·굴지기) |
| 3.1.5 | 초소 각성 (★5 = Lv10, ★8 = Lv13) |
| 3.1.6 | 전투개미, 갑옷 변종, 은빛·그림자 단계 |
| 3.1.7 | 새 보스 넷과 늦은 스테이지 보스 편성 |
| 3.1.8 | 겨울 징조, 정예 특성, 매복, 현상수배 |
| 3.1.9 | 전체 시뮬레이션과 밸런스, 스냅숏 재기록 |
| 3.2.0 | 정리(/simplify), 문서, APK 두 개, GitHub 릴리스 |
