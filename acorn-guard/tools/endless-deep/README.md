# The 3.6.0 deep forest

These fixtures are for the deep-forest gate (docs/SEQUEL.md §8, 끝없는 숲 게이트, and gate 6 of M1-build.md). Every file here was written by 3.6.0 code (`3befe60`) through `tools/endless-econ.mjs --src=<ag360>/acorn-guard/src`, where `<ag360>` is a `git worktree` of `3befe60`.

- `s{1..6}-k121.json` and `s{1..6}-k130.json` are endless checkpoints, written as k121 and k130 start. Each is `sim.save()`, the envelope that the game keeps in localStorage and that `readSave` reads, with `run.practice` false.
- `tests/_fixtures/endless-360-k130.json` is a byte-for-byte copy of `s1-k130.json`. The game reads it at k130: `readSave` keeps endless wave 130, and `createSim({save})` resumes at k130 in the countdown.

Each milestone plays these files on to k170 with the build under test and with 3.6.0, the same bot on the same board:

```
node tools/endless-econ.mjs --from=tools/endless-deep/s<s>-k<start>.json --waves=170 --spend=focus --openCards=1 --keepBarn=0
node tools/endless-econ.mjs --from=tools/endless-deep/s<s>-k<start>.json --waves=170 --spend=focus --openCards=1 --keepBarn=0 --src=<ag360>/acorn-guard/src
```

## How they were made

1. **To k97, with the real barn held full.** The run stops as k97 starts, right after the checkpoint is written. Its rows k1–96 match the baseline run's (`tools/endless-baseline-360.json`) value for value: 576 rows out of 576. This took 4.9 min with `AG_WORKERS=2`.

   ```
   node tools/endless-econ.mjs --seeds=1-6 --waves=96 --spend=focus --openCards=1 --saveAt=97 --saveDir=<tmp>/deep360 --src=<ag360>/acorn-guard/src
   ```

2. **Top up at k97, then play on with the real barn.** The run continues with `--keepBarn=0` and writes the k121 and k130 checkpoints. This took 14.2 min with `AG_WORKERS=2`.

   ```
   node tools/endless-econ.mjs --seeds=1-6 --from=<tmp>/deep360/s{seed}-k97.json --topUp=50 --waves=170 --spend=focus --openCards=1 --keepBarn=0 --saveAt=121,130 --saveDir=tools/endless-deep --src=<ag360>/acorn-guard/src
   ```

   `--topUp=<key>` fills the wallet until `spendFocus` has brought every key to `<key>`. The key is a tower's stars plus its rank offset: 0 for the top four by DPS, 10 for the next three, 25 for the rest. Key 30 is the brief's shape: four towers at ★30, three at ★20 and the rest at ★5. Key 50 is four at ★50, three at ★40 and the rest at ★25. The wallet pays first, and the k97 row records what was added (`topUp`).

   The k97 checkpoints themselves are not kept. Step 1 writes them again in under 5 minutes.

## The top-up: key 50 for every seed

**The brief's shape adds nothing.** At k97 the focus bot's boards are already past it. The Lv5 stars are ★37–39 on the top four, ★27–28 on the next three and ★12–13 on the other sixteen, so every key is 37–39. `--topUp=30` therefore buys nothing, and with the real barn every seed falls before k130.

**The top-up was raised in steps of 5** until no seed fell before 130. Each sweep run is step 2's command with `--waves=145`: the real barn from k97, and the save and reload at k121 and k130 (`--saveAt=121,130`) that write the fixtures. "≥145" means the run reached k145, where the sweep stopped.

| seed | k97 wallet | key 30 (no top-up) | key 40: top-up, fall | key 45: top-up, fall | key 50: top-up, fall |
| --- | --- | --- | --- | --- | --- |
| 1 | 25,501 | 120 | 1,662,768, 122 | 6,320,168, **128** | 13,915,254, ≥145 |
| 2 | 71,671 | 116 | 902,165, 122 | 5,905,869, 136 | 13,310,289, ≥145 |
| 3 | 77,043 | 122 | 1,171,243, 129 | 5,572,452, 139 | 13,906,681, ≥145 |
| 4 | 52,509 | 128 | 768,604, 119 | 5,199,785, 137 | 12,631,345, ≥145 |
| 5 | 41,466 | 126 | 1,188,561, 129 | 6,074,351, ≥145 | 14,631,837, ≥145 |
| 6 | 39,533 | 123 | 1,594,144, 126 | 6,532,280, ≥145 | 15,419,382, ≥145 |

- **Key 50 is the smallest step at which every seed reaches 145**, the wave of 3.7.0's festival (숲지기 잔치). At key 45, seed 1 still falls at 128 after its k121 reload, before 130. Seeds 2–4 fall at 136–139, inside winter. Gate 6 needs at least 3 of 6 seeds to reach 145 from k121, which cannot happen if 3.6.0 itself does not get there. Key 50 is therefore used for all six seeds.
- **The reload decides seed 1 at key 45.** A load replays its wave from the countdown on a cleared field (the header of `tools/endless-econ.mjs`), so a run that saves and reloads at k121 is not the run that plays straight through. Without `--saveAt`, seed 1 at key 45 gets the same top-up (6,320,168) and reaches k145 with no fall; with the k121 reload it falls at 128. Key 30 falls at k120 either way, before the first reload.
  - Key 50 still stands: the gate starts from the files the reload writes, which is what the sweep measured.
  - One load can move a deep run's fall by 17 waves or more, so read gate 6 by its median and its 3-of-6 line, not by one seed's fall.
- **After the top-up** every seed stands at exactly ★50 ×4, ★40 ×3 and ★25 ×16. That is 23 Lv5 towers, and the wallet is 0.

### The boards in the files

| seed | k121 barn | k121 wallet | k121 Lv5 stars | k130 barn | k130 wallet | k130 Lv5 stars |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 100/100 | 5,270 | 52 52 52 52 · 41 41 41 · 26 ×16 | 34/100 | 284,938 | 53 53 52 52 · 42 42 42 42 · 27 ×15 |
| 2 | 100/100 | 257,249 | 52 51 51 51 50 · 41 41 · 26 ×16 | 100/100 | 388,535 | 53 53 53 52 50 · 42 42 · 27 ×16 |
| 3 | 100/100 | 453,976 | 52 52 52 51 · 41 41 41 · 26 ×16 | 73/100 | 146,503 | 53 53 53 53 · 42 42 42 · 27 ×16 |
| 4 | 100/100 | 13,126 | 52 52 52 52 · 42 42 42 · 27 ×6, 26 ×10 | 100/100 | 290,671 | 54 53 53 53 · 43 43 43 · 28 ×16 |
| 5 | 100/100 | 277,615 | 52 52 52 51 · 41 41 41 · 26 ×16 | 91/100 | 374,531 | 53 53 53 52 · 42 42 42 · 27 ×16 |
| 6 | 100/100 | 329,013 | 52 52 52 51 · 41 41 41 · 26 ×16 | 100/100 | 150,144 | 53 53 53 53 · 43 43 43 · 28 ×16 |

Every board has 23 towers, all at Lv5.

### 3.6.0 from these files (gate 6's reference)

Each run goes to k170 with the real barn and falls at the wave shown. "Leader" is the longest a leader lived while the virtual barn stood, and "fever" is the share of the run's time with fever on. These are gate 5's and gate 6's lines, which `endless-econ` checks for a run from a checkpoint.

| seed | from k121: fall | leader | fever | from k130: fall | leader | fever |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 159 | 79.7 s | 17.8% | 159 | 135.3 s | 16.7% |
| 2 | 159 | 92.8 s | 15.7% | 160 | 87.0 s | 14.7% |
| 3 | 162 | 75.1 s | 18.1% | 159 | 100.2 s | 18.3% |
| 4 | 160 | 77.2 s | 13.7% | 159 | 74.4 s | 13.4% |
| 5 | 161 | 87.1 s | 18.1% | 159 | 98.3 s | 18.0% |
| 6 | 159 | 97.2 s | 18.9% | 161 | 62.0 s | 16.9% |
| median | 159.5 | | | 159 | | |

- **Both starts:** the gate-6 command above with `--src`, 12 runs in about 15 minutes with `AG_WORKERS=2` and 3. The falls were first read from k121 with that command and from k130 from the tail of step 2, which reloads its own k130 file just as `--from` does. When the runs were made again in M0 for the leader and fever columns, every fall came out the same.
- **What 3.6.0 does:**
  - every seed reaches 145 from both starts, and every seed falls at k159–162;
  - fever is on 13–19% of the time, under gate 6's 30%;
  - the longest leader lives 62–135 s, under gate 5's 150 s. The closest is seed 1 from k130, at 135.3 s in k141.

## The 3.6.0 endless band (gate 5's reference)

`tools/endless-baseline-360.json` is gate 5's baseline. `tools/endless-baseline-360/s{1..6}.jsonl.gz` are the rows it was written from, kept so that a later line can be read from 3.6.0 without a 55-minute re-run. `--summary` reads them as they are.

```
node tools/endless-econ.mjs --seeds=1-6 --waves=170 --spend=focus --openCards=1 --src=<ag360>/acorn-guard/src --out=<tmp>/base360.jsonl --writeBaseline=tools/endless-baseline-360.json
```

- **Re-recorded once, in M0, for three new lines.** The rows gained `leaderLife`, `playT` and `feverT`, and the baseline gained each seed's first leak after k30, its longest leader life and its fever share. All 1,020 rows match the first recording value for value on every earlier column (`sec`, the wall clock, aside), and every earlier key of the baseline is unchanged.
- **The new lines on 3.6.0:**

| seed | fall | first leak after k30 | longest leader life while the virtual barn stood | longest in all | fever on |
| --- | --- | --- | --- | --- | --- |
| 1 | 124 | 72 | 78.5 s (k14) | 199.0 s (k168) | 19.1% |
| 2 | 122 | 62 | 93.5 s (k120) | 173.8 s (k141) | 17.1% |
| 3 | 129 | 46 | 51.1 s (k126) | 181.4 s (k168) | 19.8% |
| 4 | 119 | 112 | 44.9 s (k84) | 147.5 s (k133) | 12.8% |
| 5 | 122 | 59 | 49.5 s (k72) | 159.0 s (k168) | 19.5% |
| 6 | 128 | 74 | 60.1 s (k120) | 220.4 s (k141) | 18.2% |

- **Why the leader line stops at the fall.** After the virtual barn falls, the held real barn lets the forest run on past the board, and five of six 3.6.0 seeds then have a leader live over 150 s. The summary checks the line while the virtual barn stands, where 3.6.0's worst is 93.5 s.
- **Fever** is on 17.3% of the time over all six runs.

### Seeds 1–12 (M1 verify D8)

`tools/endless-baseline-360-12.json` is the 12-seed baseline that M1's fall rule reads with `--band=median`. Seeds 7–12 were played with the same 3.6.0 command, one seed at a time, and their rows are `tools/endless-baseline-360/s{7..12}.jsonl.gz`. The baseline was written from all twelve row files with `--summary`. Its seeds 1–6 are the M0 file's entries, key for key, and the M0 file is unchanged.

```
node tools/endless-econ.mjs --seed=<s> --waves=170 --spend=focus --openCards=1 --src=<ag360>/acorn-guard/src --out=<tmp>/s<s>.jsonl
node tools/endless-econ.mjs --summary=tools/endless-baseline-360/s1.jsonl.gz,…,s12.jsonl.gz --seeds=1-12 --waves=170 --spend=focus --openCards=1 --src=<ag360>/acorn-guard/src --writeBaseline=tools/endless-baseline-360-12.json
```

| seed | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | --- | --- | --- | --- | --- | --- |
| fall | 132 | 124 | 162 | 120 | 125 | 135 |

- Over seeds 1–12, the falls are 119–162 and the median is 124.5. No seed holds to k170.
- Fever is on 17.3% of the time over the twelve runs.

## The 3.7.0 endless band, seeds 1–12 (M2's reference)

`tools/endless-baseline-370-12.json` is the 3.7.0 band that M2's endless gates read with `--band=median`. `tools/endless-baseline-370/s{1..12}.jsonl.gz` are its rows. They are M1's final band run, which was played on the 3.7.0 code. On a worktree of `v3.7.0` (`<ag370>`), seeds 2, 4, 8 and 9 were played again and match row for row (`sec`, the wall clock, aside). `--summary` over the twelve files then writes this JSON byte for byte.

```
node tools/endless-econ.mjs --seeds=<s> --waves=170 --spend=focus --openCards=1 --src=<ag370>/acorn-guard/src --out=<tmp>/s{seed}.jsonl
node tools/endless-econ.mjs --summary=tools/endless-baseline-370/s1.jsonl.gz,…,s12.jsonl.gz --seeds=1-12 --waves=170 --spend=focus --openCards=1 --src=<ag370>/acorn-guard/src --writeBaseline=tools/endless-baseline-370-12.json
```

| seed | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fall | held | 129 | 126 | held | 126 | 122 | 132 | 163 | held | 121 | 126 | held |

- **Falls.** Four seeds hold to k170. The median fall is 130.5; 3.6.0's is 124.5.
- **Other lines.**
  - quick leaders: 107 of 276 (38.8%);
  - fever: on 17.2% of the time;
  - crates: 1,459 (3.6.0: 1,405);
  - the longest leader life while the virtual barn stands: 125.9 s (seed 4).

## The 3.6.0 phone bench

- **Build.** `npx vite build --outDir <tmp>/dist360` inside `<ag360>/acorn-guard`.
- **Command.** `node tools/bench-player.mjs <tmp>/dist360 base360 --save=tests/_fixtures/endless-360-k130.json --reps=3 --devices=phone`
- **Summary file.** `tools/out/bench-base360.json`, which is `tools/out/player-pass/base360/summary.json` force-added because `tools/out/` is ignored.
- **Device and camera.** A 390×844 phone with 4× CPU throttling and the stub GPU (SwiftShader). The camera was pinned at (0, 43.49, 29.45).

| rep | interval p50/p95/p99 (ms) | calls p50/p95/p99 | js p50/p95/p99 (ms) | animals peak |
| --- | --- | --- | --- | --- |
| 1 | 33.3 / 50 / 66.7 | 51 / 58 / 59 | 20.8 / 35.8 / 48.7 | 300 |
| 2 | 33.3 / 50 / 50.1 | 50 / 57 / 57 | 19.3 / 34.9 / 43 | 300 |
| 3 | 33.4 / 66.6 / 83.4 | 50 / 57 / 58 | 24.5 / 42.5 / 59.4 | 300 |

- **p95.** The median p95 is 50 ms and the worst is 66.6 ms. M1's median p95 must stay at or below 66.6 ms.
- **calls.** The median p50 is 50, so M1 may have 51 at most.

## 1부 hold baseline (stages 9–14)

This is the 1부 reference for SEQUEL §8's 2부 hold line: per wave, a 2부 wave may hold at most this share + 10 points. It is measured with `tools/hold-check.mjs`, which plays the `stage-check --snap` samples: the same opening, options and bot.

**What counts as held.** A body is held in a tick when either of these is true:

- it is frozen or stunned;
- a slow leaves it half its pace or less. This is the slow as `moveEnemies` applies it: at most `STATUS.maxSlow` (0.7), times its colour's frost resistance.

**The two readings.**

- `total`: a body's held ticks add up to more than 10 s.
- `stretch`: one unbroken hold lasts more than 10 s.

```
node tools/hold-check.mjs --chapters=9-14 --profiles=normal --seeds=1-6      # 36 samples, 2.3 min on one worker
```

Every sample cleared its stage. Shares are in %. Median, p90 and max are taken over the stage's waves, every seed's waves together.

| normal, seeds 1–6 | waves | bodies | total: share | median | p90 | max | stretch: share | median | p90 | max |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| stage 9 | 36 | 10,178 | 13.6 | 13.8 | 20.4 | 26.6 | 10.5 | 10.8 | 19.3 | 23.4 |
| stage 10 | 36 | 11,454 | 12.2 | 11.9 | 18.4 | 20.1 | 9.6 | 10.0 | 16.6 | 19.5 |
| stage 11 | 36 | 10,344 | 9.1 | 7.7 | 17.2 | 24.7 | 8.3 | 7.6 | 16.0 | 24.7 |
| stage 12 | 36 | 10,592 | 11.2 | 12.4 | 18.7 | 27.0 | 10.6 | 12.2 | 18.2 | 26.1 |
| stage 13 | 36 | 11,966 | 2.2 | 1.5 | 5.4 | 6.0 | 0.5 | 0.0 | 1.9 | 3.3 |
| stage 14 | 36 | 11,217 | 1.0 | 0.0 | 3.6 | 6.6 | 0.1 | 0.0 | 0.4 | 1.7 |
| **9–14** | 216 | 65,751 | **8.0** | 7.5 | 17.6 | 27.0 | **6.4** | 5.8 | 16.3 | 26.1 |

- **The seeds of `--snap` agree.** On seeds 1–2 alone (`--seeds=1-2`, 1.0 min), 9–14 gives `total` 9.3% (median 9.8, p90 18.7, max 27.0) and `stretch` 7.6%.
- **Why stages 13–14 drop.** Silver bodies come in from stage 13, and silver feels half of every slow. A 0.7 slow on a silver body is 0.35, so it is never held unless it is frozen or stunned.
- **Not counted:**
  - a body's own stops, such as a fox crouching or a hare between hops;
  - a winter omen's 얼음 길.

### The continuous reading (`fun-metrics --stops`, M2's baseline)

`tools/stops-baseline-1bu.json` is the baseline M2-build gate 6's stops line reads. `fun-metrics --stops` uses the same rule as `hold-check` (one function, `heldNow`, and the `total` reading), but it watches fun-metrics' continuous normal-bot run from stage 1 to the victory, the way gate 6 plays a spring run, rather than one `--snap` sample per stage. 1부 is frozen, so the file stays valid for M2 code.

```
node tools/fun-metrics.mjs --chapters=9-14 --stops --write=tools/stops-baseline-1bu.json      # 3 seeds, about 1 min with AG_WORKERS=3
```

Recorded on 3.7.0 (`a7b614c`; `src` as `894dc2f`). A second run wrote the same file. Shares are in %. The median, p90 and max are taken over the stage's waves, every seed's waves together.

| normal, seeds 1–3 | waves | bodies | share | median | p90 | max |
| --- | --- | --- | --- | --- | --- | --- |
| stage 9 | 18 | 5,306 | 9.8 | 10.1 | 16.1 | 17.6 |
| stage 10 | 18 | 5,453 | 11.4 | 10.7 | 18.9 | 22.0 |
| stage 11 | 18 | 5,202 | 6.6 | 5.4 | 17.1 | 19.1 |
| stage 12 | 18 | 5,204 | 13.6 | 13.2 | 20.2 | 20.5 |
| stage 13 | 18 | 5,990 | 3.3 | 4.3 | 5.9 | 7.9 |
| stage 14 | 18 | 5,232 | 1.1 | 0.2 | 4.8 | 7.4 |
| **9–14** | 108 | 32,387 | **7.55** | 6.5 | 16.7 | 22.0 |

- **It agrees with the `--snap` reading** (8.0%, median 7.5, p90 17.6), and silver bodies pull stages 13–14 down here as well.
- **The line.** As above, a 2부 wave may hold at most the pooled share + 10 points: 7.55 + 10 = **17.55%** per wave.
