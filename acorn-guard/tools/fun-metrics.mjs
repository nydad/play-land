import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { availableParallelism } from 'node:os';
import { pathToFileURL } from 'node:url';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { TUNING } from '../src/data/tuning.js';

const skills = ['normal', 'good', 'lazy'];
const monitor = 'E:/workspace/resmon/logs/status.json';
const step = 1 / 60;
const paused = new Set(['perk', 'lost', 'victory', 'chapterClear']);
const actionEvents = new Set(['build', 'upgrade', 'sell', 'perkPick', 'ult', 'wake', 'crateOpen']);
const investmentEvents = new Set(['build', 'upgrade', 'pay', 'sell']);
const outcomes = {
  jackpot: ['gold', 'mega', 'toad'],
  crateRoll: ['shower', 'ult', 'fever', 'star', 'xp', 'rain'],
  waveMod: ['gold', 'swarm', 'rush'],
};
const labels = {
  minutes: '시간(분)', losses: '패배', retries: '재시도', killsMin: '처치/분', hitsSec: '타격/초',
  peak: '동시 적 최대', concurrent: '동시 적 중앙', firstKill: '첫 웨이브 첫 처치(초)',
  buysMin: '구매/분', buyGap: '구매 간격 중앙(초)', buyMax: '구매 간격 최대(초)', actionsMin: '행동/분',
  levels: '레벨업', levelGap: '레벨업 간격 중앙(초)', ults: '폭격', charge: '폭격 충전 중앙(초)',
  moving: '이동 시간(%)', metersMin: '이동 m/분', hp: '종료 곳간(%)', damaged: '피해 웨이브 수',
  fever: '피버 시작', feverSec: '피버 시간(초)', stars: '행운 별', rerolls: '다시 뽑기',
  toads: '두꺼비 등장', toadKills: '두꺼비 처치', luckMin: '행운 순간/분', bigMin: '큰 순간/분',
  bigMax: '큰 순간 간격 최대(초)', earned: '도토리 수입', spent: '도토리 지출', wallet: '종료 지갑',
  spentPct: '수입 대비 지출(%)',
};

function parse(argv) {
  const options = { skill: 'normal', seeds: 3, chapters: [1, 2, 3, 4, 5], json: null };
  for (const arg of argv) {
    const m = /^--(skill|seeds|chapters|json)=(.+)$/.exec(arg);
    if (!m) throw Error('옵션을 확인해 주세요. ' + arg);
    const [, key, value] = m;
    if (key === 'seeds') {
      options.seeds = Number(value);
      if (!/^\d+$/.test(value) || !Number.isSafeInteger(options.seeds) || options.seeds < 1)
        throw Error('씨앗 수는 양의 정수로 입력해 주세요.');
    } else if (key === 'chapters') {
      const range = /^([1-5])(?:-([1-5]))?$/.exec(value);
      if (!range || Number(range[2] ?? range[1]) < Number(range[1])) throw Error('장 범위는 1-5처럼 입력해 주세요.');
      options.chapters = [1, 2, 3, 4, 5].filter(n => n >= +range[1] && n <= +(range[2] ?? range[1]));
    } else options[key] = value;
  }
  if (![...skills, 'all'].includes(options.skill)) throw Error('솜씨는 normal, good, lazy, all 중 하나로 골라 주세요.');
  return options;
}

function chapter(id, start) {
  return { id, start, ticks: 0, kills: 0, hits: 0, moved: 0, meters: 0, actions: 0,
    ults: 0, retries: 0, losses: 0, earned: 0, spent: 0, feverTicks: 0,
    firstWave: null, firstWaveAt: null, firstKill: null, hp: null, wallet: null, clear: false,
    buys: [], ups: [], big: [], charges: [], luck: new Set(), waves: new Set(), crowd: [], counts: {} };
}
function bump(obj, key) { obj[key] = (obj[key] ?? 0) + 1; }

function play({ seed, skill }, supported) {
  const sim = createSim({ seed, mode: 'story', difficulty: 'normal', practice: true });
  const s = sim.state;
  const chapters = [], origins = new Map(), retries = new Map(), chapterRestarts = new Set();
  const features = new Set(supported);
  if (typeof s.perks?.rerolls === 'number') features.add('reroll');
  let ticks = 0, row, latest = 0, cast = null, feverOn = false;
  let wallet = s.money, capital = 0;
  const towerCapital = () => s.towers.reduce((v, t) => v + t.invested, 0) + s.plots.reduce((v, p) => v + p.paid, 0);

  function drain() {
    const events = sim.drainEvents();
    if (row?.id !== s.chapter) {
      row = chapter(s.chapter, ticks);
      chapters.push(row);
    }
    let reset = false, invested = false, sold = false, refund = 0;
    for (const e of events) {
      if (actionEvents.has(e.type)) row.actions++;
      if (investmentEvents.has(e.type)) invested = true;
      switch (e.type) {
        case 'reset':
          reset = true;
          cast = null;
          origins.clear();
          latest = s.wave.latest;
          feverOn = (s.fever?.t ?? 0) > 0;
          break;
        case 'chapterStart':
          origins.clear();
          row.big.push(ticks);
          break;
        case 'waveStart':
          latest = e.globalIndex;
          if (e.index === 0 && row.firstWave === null) {
            row.firstWave = latest;
            row.firstWaveAt = ticks;
          }
          if (e.called) row.actions++;
          break;
        case 'spawn': {
          const wave = e.wave ?? s.enemies.find(enemy => enemy.id === e.id)?.wave ?? latest;
          origins.set(e.id, wave);
          if (e.enemy === 'toad') {
            features.add('toad');
            bump(row.counts, 'toads');
            row.luck.add(ticks);
          }
          break;
        }
        case 'hit': row.hits++; break;
        case 'kill':
          row.kills++;
          if (e.enemy === 'toad') bump(row.counts, 'toadKills');
          if (row.firstKill === null && row.firstWave !== null && (e.wave ?? origins.get(e.id)) === row.firstWave)
            row.firstKill = (ticks - row.firstWaveAt) * step;
          break;
        case 'leak':
          if (e.bite > 0) row.waves.add(e.wave ?? origins.get(e.id) ?? latest);
          break;
        case 'sell': sold = true; refund += e.refund; break;
        case 'build': case 'upgrade': row.buys.push(ticks); break;
        case 'levelUp': row.ups.push(ticks); row.big.push(ticks); break;
        case 'ult': cast = ticks; row.ults++; row.big.push(ticks); break;
        case 'ultReady':
          if (cast !== null) row.charges.push((ticks - cast) * step);
          cast = null;
          break;
        case 'bossAbility':
          if (e.ability === 'intro') row.big.push(ticks);
          break;
        case 'lost': row.losses++; break;
        case 'chapterClear': case 'victory':
          if (!row.clear) row.big.push(ticks);
          row.clear = true;
          row.hp = 100 * s.barn.hp / s.barn.maxHp;
          row.wallet = s.money;
          break;
        case 'jackpot': case 'crateRoll': case 'waveMod': {
          const kind = e.tier ?? e.result ?? e.kind;
          features.add(e.type);
          bump(row.counts, e.type + '.' + kind);
          row.luck.add(ticks);
          if (e.type === 'crateRoll' || (e.type === 'jackpot' && ['mega', 'toad'].includes(kind)))
            row.big.push(ticks);
          break;
        }
        case 'luckyUpgrade':
          features.add(e.type); bump(row.counts, 'stars'); row.luck.add(ticks);
          break;
        case 'fever':
          features.add(e.type); feverOn = e.on;
          if (e.on) { bump(row.counts, 'fever'); row.luck.add(ticks); row.big.push(ticks); }
          break;
      }
    }
    // A purchase and a coin pickup can share a tick. Invested + partly paid
    // captures the real debit including excess returned when a discount lands.
    // Commands drain individually, so a sale cannot hide another purchase.
    let spent = 0;
    if (invested || reset) {
      const next = towerCapital();
      if (!sold && !reset) spent = next - capital;
      capital = next;
    }
    if (!reset) {
      row.spent += spent;
      row.earned += s.money - wallet + spent - refund;
    }
    wallet = s.money;
  }
  drain();
  const driver = Object.create(sim);
  driver.cmd = cmd => {
    const result = sim.cmd(cmd);
    drain();
    if (result.ok && cmd.type === 'reroll') {
      features.add('reroll'); bump(row.counts, 'rerolls'); row.actions++;
    }
    return result;
  };
  const bot = createBot(driver, { skill, seed });
  let stalled = 0;
  while (s.phase !== 'victory') {
    if (s.phase === 'lost') {
      const wave = s.wave.latest, n = retries.get(wave) ?? 0;
      if (n >= 5) break;
      const from = n >= 1 && !chapterRestarts.has(s.chapter) ? 'chapter' : 'wave';
      if (from === 'chapter') chapterRestarts.add(s.chapter);
      const result = driver.cmd({ type: 'retry', from });
      if (!result.ok) throw Error('다시 하기에 실패했어요. ' + result.reason);
      retries.set(wave, n + 1);
      row.retries++;
    }
    bot.tick(0.1);
    const before = ticks;
    for (let i = 0; i < 6; i++) {
      const { x, z } = s.hero;
      const activeFever = s.fever ? s.fever.t > 0 : feverOn;
      const n = sim.step(step);
      ticks += n;
      if (n) {
        row.ticks += n;
        if (activeFever) row.feverTicks += n;
        if (s.hero.moving) row.moved += n;
        row.meters += Math.hypot(s.hero.x - x, s.hero.z - z);
        bump(row.crowd, s.enemies.length);
      }
      drain();
      if (!n || paused.has(s.phase)) break;
    }
    stalled = before === ticks ? stalled + 1 : 0;
    if (stalled > 1000 || ticks > 30000 * 60) throw Error('진행 시간을 초과했어요. ' + skill + '/' + seed);
  }
  const overall = measure(chapters, features);
  return { skill, seed, cleared: s.phase === 'victory', stoppedAt: s.chapter, features: [...features],
    chapters: Object.fromEntries(chapters.map(c => [c.id, measure([c], features)])), overall };
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b), half = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
}
function gaps(times) { return times.slice(1).map((t, i) => (t - times[i]) * step); }
function crowdMedian(hist, ticks) {
  let count = 0, lower;
  for (let n = 0; n < hist.length; n++) {
    count += hist[n] ?? 0;
    if (lower === undefined && count > Math.floor((ticks - 1) / 2)) lower = n;
    if (count > ticks / 2) return (lower + n) / 2;
  }
  return null;
}
function measure(rows, features) {
  const sum = key => rows.reduce((v, r) => v + r[key], 0);
  const list = key => rows.flatMap(r => r[key]);
  const first = rows[0], last = rows.at(-1), ticks = sum('ticks'), minutes = ticks * step / 60;
  const buys = list('buys'), ups = list('ups'), big = list('big'), purchaseGaps = gaps(buys);
  const counts = {}, hist = [], waves = rows.flatMap(r => [...r.waves]).sort((a, b) => a - b);
  for (const r of rows) {
    for (const [key, n] of Object.entries(r.counts)) counts[key] = (counts[key] ?? 0) + n;
    r.crowd.forEach((n, i) => { hist[i] = (hist[i] ?? 0) + n; });
  }
  const earned = sum('earned'), spent = sum('spent');
  const stats = { minutes, losses: sum('losses'), retries: sum('retries'),
    killsMin: sum('kills') / minutes, hitsSec: sum('hits') / (ticks * step),
    peak: hist.length - 1, concurrent: crowdMedian(hist, ticks), firstKill: first.firstKill,
    buysMin: buys.length / minutes, buyGap: median(purchaseGaps), buyMax: purchaseGaps.length ? Math.max(...purchaseGaps) : null,
    actionsMin: sum('actions') / minutes, levels: ups.length, levelGap: median(gaps(ups)),
    ults: sum('ults'), charge: median(list('charges')), moving: 100 * sum('moved') / ticks,
    metersMin: sum('meters') / minutes, hp: last.hp, damaged: waves.length,
    luckMin: rows.reduce((n, r) => n + r.luck.size, 0) / minutes,
    bigMin: big.length / minutes, bigMax: Math.max(...gaps([first.start, ...big, last.start + last.ticks])),
    earned, spent, wallet: last.wallet, spentPct: earned ? 100 * spent / earned : null };
  for (const [feature, keys] of Object.entries(outcomes)) {
    for (const key of keys) {
      const name = feature + '.' + key;
      stats[name] = features.has(feature) ? counts[name] ?? 0 : null;
    }
  }
  Object.assign(stats, counts);
  for (const [key, feature] of Object.entries({ fever: 'fever', feverSec: 'fever', stars: 'luckyUpgrade',
    rerolls: 'reroll', toads: 'toad', toadKills: 'toad' })) {
    stats[key] = features.has(feature) ? (key === 'feverSec' ? sum('feverTicks') * step : counts[key] ?? 0) : null;
  }
  if (!['toad', 'jackpot', 'crateRoll', 'fever', 'luckyUpgrade', 'waveMod'].some(k => features.has(k))) stats.luckMin = null;
  return { clear: last.clear, stats, damageWaves: waves };
}

// The sim has no event registry. Literal emitters distinguish a supported but
// rare outcome (zero) from an older build without the event (null). drain() also
// recognizes dynamically emitted events as soon as one is observed.
async function supportedEvents() {
  const dir = new URL('../src/sim/', import.meta.url);
  const files = (await readdir(dir)).filter(name => name.endsWith('.js'));
  const sources = await Promise.all(files.map(name => readFile(new URL(name, dir), 'utf8')));
  const names = new Set();
  for (const source of sources)
    for (const match of source.matchAll(/\.emit\s*\(\s*['"](\w+)['"]/g)) names.add(match[1]);
  return ['jackpot', 'crateRoll', 'waveMod', 'fever', 'luckyUpgrade', 'toad'].filter(k => names.has(k));
}

async function simulate(options) {
  const health = JSON.parse((await readFile(monitor, 'utf8')).replace(/^\uFEFF/, ''));
  if (health.state !== 'OK') throw Error('공유 PC 상태가 ' + health.state + '라서 측정을 시작할 수 없어요.');
  const supported = await supportedEvents();
  const selected = options.skill === 'all' ? skills : [options.skill];
  const jobs = selected.flatMap(skill => Array.from({ length: options.seeds }, (_, i) => ({ skill, seed: i + 1 })));
  const count = Math.min(6, availableParallelism(), jobs.length);
  const workers = [];
  try {
    const batches = await Promise.all(Array.from({ length: count }, (_, lane) => {
      const worker = new Worker(new URL(import.meta.url), {
        workerData: { fun: true, jobs: jobs.filter((_, i) => i % count === lane), supported },
      });
      workers.push(worker);
      return new Promise((resolve, reject) => {
        let batch;
        worker.once('error', reject);
        worker.once('message', result => { batch = result; });
        worker.once('exit', code => {
          if (code === 0 && batch) resolve(batch);
          else reject(Error('측정 작업이 중단됐어요. ' + code));
        });
      });
    }));
    return batches.flat().sort((a, b) => skills.indexOf(a.skill) - skills.indexOf(b.skill) || a.seed - b.seed);
  } finally {
    await Promise.all(workers.map(w => w.terminate()));
  }
}

function summary(runs, chapters) {
  const result = {};
  for (const skill of new Set(runs.map(r => r.skill))) {
    const peers = runs.filter(r => r.skill === skill);
    const columns = {};
    for (const ch of [...chapters, 'overall']) {
      const entries = peers.map(r => ch === 'overall' ? r.overall : r.chapters[ch]).filter(Boolean);
      const keys = new Set([...Object.keys(labels), ...entries.flatMap(r => Object.keys(r.stats))]);
      const stats = {};
      for (const key of keys) {
        const values = entries.map(r => r.stats[key]).filter(Number.isFinite);
        stats[key] = values.length ? { n: values.length, median: median(values), min: Math.min(...values), max: Math.max(...values) } : null;
      }
      columns[ch] = { reached: entries.length, clears: entries.filter(r => r.clear).length, stats };
    }
    result[skill] = columns;
  }
  return result;
}

const fmt = n => Number.isFinite(n) ? String(Number(n.toFixed(2))) : 'n/a';
function range(stat) {
  if (!stat) return 'n/a';
  const center = fmt(stat.median);
  return stat.min === stat.max ? center : center + ' [' + fmt(stat.min) + '–' + fmt(stat.max) + ']';
}

function targets(runs, summary, chapters) {
  const checks = [];
  const normal = runs.filter(r => r.skill === 'normal'), good = runs.filter(r => r.skill === 'good');
  function check(name, target, values, applies, skill = 'normal') {
    checks.push({ name, skill, target, values, status: !applies ? 'n/a' : values.every(v => v.pass) ? 'PASS' : 'FAIL' });
  }
  function metric(name, key, limits, scope = chapters) {
    const selected = scope.filter(ch => ch === 'overall' || chapters.includes(ch));
    if (!selected.length) return;
    const bounds = selected.map(ch => limits(ch));
    const describe = ([lo, hi]) => lo === null ? '≤' + hi : hi === null ? '≥' + lo : lo + '–' + hi;
    const values = selected.map((ch, i) => {
      const col = summary.normal?.[ch], stat = col?.stats[key];
      const [lo, hi] = bounds[i];
      return { ch, value: stat?.median ?? null, pass: !!stat && stat.n === normal.length && col.clears === normal.length &&
        (lo === null || stat.median >= lo) && (hi === null || stat.median <= hi) };
    });
    const descriptions = bounds.map(describe);
    check(name, new Set(descriptions).size === 1 ? descriptions[0] : descriptions.join('/'), values, normal.length);
  }
  metric('처치/분', 'killsMin', ch => [[80, 80, 100, 110, 130][ch - 1], null]);
  metric('타격/초', 'hitsSec', ch => [ch === 1 ? 6 : 10, null], [1, 2]);
  metric('동시 적 최대', 'peak', () => [60, null], [1]);
  metric('첫 처치(초)', 'firstKill', () => [null, 8], [1]);
  metric('구매 간격 중앙(초)', 'buyGap', () => [null, 20], [1]);
  metric('구매 간격 최대(초)', 'buyMax', () => [null, 60], [1]);
  metric('레벨업', 'levels', () => [4, 6]);
  metric('폭격 충전(초)', 'charge', () => [35, 60]);
  metric('행운 순간/분', 'luckMin', () => [1, null]);
  metric('큰 순간 간격 최대(초)', 'bigMax', () => [null, 60], [...chapters, 'overall']);
  metric('전체 시간(분)', 'minutes', () => [55, 62], ['overall']);
  metric('종료 곳간(%)', 'hp', ch => [100 - 10 * ch - 15, 100 - 10 * ch + 15]);
  metric('수입 대비 지출(%)', 'spentPct', () => [80, null], [5]);
  function allSeeds(name, skill, peers, target, predicate) {
    const passed = peers.filter(predicate).length;
    check(name, target, [{ ch: 'overall', value: peers.length ? passed + '/' + peers.length : null, pass: passed === peers.length }],
      peers.length, skill);
  }
  allSeeds('보통 완주', 'normal', normal, '모든 판 재시도 ≤1', r => r.cleared && r.overall.stats.retries <= 1);
  allSeeds('잘함 무패', 'good', good, '모든 판 패배 0', r => r.cleared && !r.overall.stats.losses);
  return checks;
}

function print(report) {
  const { chapters } = report.options;
  console.log('규칙 ' + report.rules + ' · 씨앗 1–' + report.options.seeds +
    ' · 중앙값 [최소–최대] · 두 값이 같으면 한 번만 표시해요.');
  const columnIds = [...chapters, 'overall'];
  const heading = ch => ch === 'overall' ? '전체' : ch + '장';
  for (const [skill, columns] of Object.entries(report.summary)) {
    const peers = report.runs.filter(r => r.skill === skill);
    console.log('\n' + skill + ' | ' + columnIds.map(heading).join(' | '));
    console.log('통과한 판 | ' + columnIds.map(ch => columns[ch].clears + '/' + peers.length).join(' | '));
    const extra = new Set(Object.values(columns).flatMap(c => Object.keys(c.stats).filter(k => !Object.hasOwn(labels, k))));
    for (const key of [...Object.keys(labels), ...extra]) {
      console.log((labels[key] ?? key) + ' | ' + columnIds.map(ch => {
        const stat = columns[ch].stats[key];
        return range(stat) + (stat && stat.n !== peers.length ? ' (n=' + stat.n + ')' : '');
      }).join(' | '));
    }
    for (const r of peers) {
      console.log('피해 웨이브 · 씨앗 ' + r.seed + ' | ' + columnIds.map(ch => {
        const data = ch === 'overall' ? r.overall : r.chapters[ch];
        return data ? data.damageWaves.join(',') || '없음' : 'n/a';
      }).join(' | '));
    }
  }
  console.log('\nv1.1 목표 | 기준 | ' + columnIds.map(heading).join(' | ') + ' | 판정');
  for (const row of report.checks) {
    console.log([row.name, row.target, ...columnIds.map(ch => {
      const v = row.values.find(v => v.ch === ch);
      if (!v) return '·';
      if (v.value === null) return 'n/a';
      return (typeof v.value === 'number' ? fmt(v.value) : v.value) + (v.pass ? '' : ' ×');
    }), row.status].join(' | '));
  }
}

export async function runFunMetrics(argv = []) {
  const options = parse(argv);
  const runs = await simulate(options);
  const totals = summary(runs, options.chapters);
  const report = { schema: 1, rules: RULES_VERSION, tuning: TUNING, options, runs, summary: totals,
    checks: targets(runs, totals, options.chapters) };
  print(report);
  if (options.json) {
    await mkdir(dirname(options.json), { recursive: true });
    await writeFile(options.json, JSON.stringify(report, null, 2) + '\n');
  }
  return report;
}

if (!isMainThread && workerData?.fun) {
  parentPort.postMessage(workerData.jobs.map(job => play(job, workerData.supported)));
} else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { await runFunMetrics(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
