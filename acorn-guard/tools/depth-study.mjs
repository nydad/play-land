// How deep does the horde get? (a tuning aid) One chapter on its practice board, bot-played with wave
// retries, measured the way a growing road should be judged: where along the open road the animals'
// health is actually removed. On a road that grows every chapter a horde that dies in the first third
// leaves the rest of the road (and every older post) idle, however long the road is.
//   node tools/depth-study.mjs --chapter=3 [--seeds=2] [--skill=good|normal|lazy] [--hp=1.5] [--boss=1.5]
//   --hp / --boss scale this chapter's chapterHpMul / bossHpMul for the run; AG_TUNE overrides TUNING keys.
//   --money=N hands the bot N extra acorns at the start (a stronger player than the bot).
// Prints per seed: clear, barn %, retries, minutes, and
//   depth  health-weighted mean position of the damage dealt (0 = burrow, 1 = barn door)
//   front  the furthest a ground animal got, 90th percentile over the fight (0..1)
//   work   total health spawned / acorns standing in posts at the end (how much the defence had to chew)
//   push   the forest's push (PRESSURE) at the end and at its highest
import { createBot } from '../src/sim/bot.js';
import { practiceSim } from '../src/game/practice.js';
import { TUNING } from '../src/data/tuning.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { DT } from '../src/data/constants.js';
import { routes } from '../src/sim/world.js';

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const chapter = Number(args.chapter ?? 1), seeds = Number(args.seeds ?? 2), from = Number(args.from ?? 1), skill = args.skill ?? 'good';
const hp = Number(args.hp ?? 1), boss = Number(args.boss ?? args.hp ?? 1), money = Number(args.money ?? 0);
const base = { ...TUNING, ...(process.env.AG_TUNE ? JSON.parse(process.env.AG_TUNE) : {}) };
const scaled = (list, k) => list.map((v, i) => i === chapter - 1 ? v * k : v);
const tuning = { ...base, chapterHpMul: scaled(base.chapterHpMul, hp), bossHpMul: scaled(base.bossHpMul, boss) };
const data = { MAP, CHAPTERS, WAVES, TUNING: tuning };
const route = routes(MAP, chapter).get('N'), span = route.length - route.spawnD;
const rows = [];
for (let seed = from; seed < from + seeds; seed++) {
  const sim = practiceSim(chapter, { seed, manualUpgrade: true, data }), s = sim.state, bot = createBot(sim, { skill, seed });
  const seen = new Map(), fronts = [];
  let losses = 0, ticks = 0, mass = 0, moment = 0, spawned = 0, leaked = 0, top = 1;
  s.money += money;
  while (s.phase !== 'chapterClear' && s.phase !== 'victory' && losses < 6 && ticks < 3600 * 60) {
    if (s.phase === 'lost') { losses++; if (losses < 6) sim.cmd({ type: 'retry', from: 'wave' }); seen.clear(); continue; }
    bot.tick(2 * DT);
    for (let i = 0; i < 2; i++) {
      if (!sim.step(DT)) break;
      ticks++;
      let front = 0;
      const alive = new Set();
      for (const e of s.enemies) {
        const at = Math.max(0, Math.min(1, (e.d - route.spawnD) / span));
        alive.add(e.id);
        const last = seen.get(e.id);
        if (!last) { spawned += e.maxHp; seen.set(e.id, { hp: e.hp, at }); continue; }
        if (e.hp < last.hp) { mass += last.hp - e.hp; moment += (last.hp - e.hp) * at; }
        last.hp = e.hp; last.at = at;
        if (!e.flying && !e.boss && at > front) front = at;
      }
      for (const [id, last] of seen) if (!alive.has(id)) {
        // Gone since the last tick: killed where it stood, unless it walked into the barn.
        if (last.at < 0.985) { mass += last.hp; moment += last.hp * last.at; } else leaked += last.hp;
        seen.delete(id);
      }
      if (s.enemies.length && ticks % 15 === 0) fronts.push(front);
      if (s.wave.pressure > top) top = s.wave.pressure;
    }
    sim.drainEvents();
  }
  fronts.sort((a, b) => a - b);
  const cleared = s.phase === 'chapterClear' || s.phase === 'victory';
  const invested = s.towers.reduce((n, t) => n + t.invested, 0);
  rows.push({ seed, cleared, barn: cleared ? Math.round(s.barn.hp / s.barn.maxHp * 100) : 0, losses, minutes: +(ticks * DT / 60).toFixed(1),
    depth: mass ? moment / mass : 0, front: fronts[Math.floor(fronts.length * 0.9)] ?? 0, work: invested ? spawned / invested : 0,
    leak: spawned ? leaked / spawned : 0, invested: Math.round(invested), towers: s.towers.length, push: s.wave.pressure ?? 1, top });
}
const mid = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
console.log(`ch${chapter} ${skill}${money ? ' +' + money + ' acorns' : ''} hp x${hp} boss x${boss} (chapterHpMul ${tuning.chapterHpMul[chapter - 1].toFixed(2)}, road ${span.toFixed(0)} m)`);
for (const r of rows) console.log(`  seed ${r.seed}: ${r.cleared ? 'clear' : 'FAIL '} barn ${String(r.barn).padStart(3)} retries ${r.losses} min ${r.minutes} depth ${r.depth.toFixed(2)} front ${r.front.toFixed(2)} work ${r.work.toFixed(1)} leak ${(r.leak * 100).toFixed(1)}% invested ${r.invested} posts ${r.towers} push ${r.push.toFixed(2)} (top ${r.top.toFixed(2)})`);
console.log(`  median: barn ${mid(rows.map(r => r.barn))} depth ${mid(rows.map(r => r.depth)).toFixed(2)} front ${mid(rows.map(r => r.front)).toFixed(2)} retries ${rows.map(r => r.losses).join('/')}`);
