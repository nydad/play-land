// 6.0.0 새 동물과 숲의 장난감: the door they all go through (data/v6/wild, sim/wild, view/wild, audio/wild, ui/wild.js, art/wild; docs/V6.md section 20). Each thing has a test file of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { ENEMIES } from '../src/data/enemies.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { ENEMY_INTRO, ENEMY_COUNTERS } from '../src/data/text.js';
import { TOWERS } from '../src/data/towers.js';
import { V6, tablesOf } from '../src/data/v6/index.js';
import { xpNext } from '../src/sim/perks.js';
import { THINGS, WILD, wildOn } from '../src/data/v6/wild/index.js';
import { WILD_SPECIES } from '../src/data/v6/wild/species.js';
import { WILD_EFFECTS, WILD_LIMITS, wildHeard } from '../src/audio/wild/index.js';
import { WILD_PROPS, makeWildGeometry } from '../src/art/wild/index.js';
import { hordeName, wildSays } from '../src/ui/wild.js';
import { createPlayer } from '../tools/v6-players.mjs';

// The rule set with these things on (and no others), whatever the tables say today.
export const withThings = (...on) => ({ ...V6, wild: { ...WILD, ...Object.fromEntries(THINGS.map(k => [k, { ...WILD[k], on: on.includes(k) }])) } });
const OFF = withThings(), ALL = withThings(...THINGS);
const base = camp => CAMPAIGNS[camp].data;
const rowsOf = camp => Object.entries(WILD.places[camp]).flatMap(([stage, row]) => Object.entries(row).filter(([k]) => /^[1-6]$/.test(k)).map(([wave, r]) => ({ camp, stage: +stage, wave: +wave, ...r })));
const PLACED = [...rowsOf('winter'), ...rowsOf('spring')];

test('6.0.0 새 것들: off, no table moves and no run knows them', () => {
  for (const camp of ['winter', 'spring']) {
    const off = tablesOf(OFF, camp, base(camp)), none = tablesOf({ ...V6, wild: undefined }, camp, base(camp));
    assert.deepEqual(off.WAVES, none.WAVES); assert.deepEqual(off.CHAPTERS, none.CHAPTERS); assert.deepEqual(off.TUNING, none.TUNING);
  }
  const sim = practiceSim(4, { seed: 3, v6: true, data: { V6: OFF } }), who = createPlayer(sim, { kind: 'careful', seed: 3 });
  for (let i = 0; i < 500; i++) { who.tick(0.1); sim.step(0.1); for (const e of sim.drainEvents()) assert.doesNotMatch(e.type, /^(ball|plank|thread|spiderling|tangle|fox|tiger|tree|ice)/); }
  assert.equal(sim.state.wild, undefined);
  assert.ok(sim.state.enemies.every(e => e.trick === null));
});

test('6.0.0 새 것들: a run without the flag has no field and no body of them', () => {
  const sim = createSim({ seed: 3, holdIntro: false, v6: false });
  for (let i = 0; i < 300; i++) { sim.step(0.1); sim.drainEvents(); }
  assert.ok(sim.state.enemies.length && sim.state.enemies.every(e => !('trick' in e)));
  assert.equal(sim.state.wild, undefined);
  for (const camp of ['winter', 'spring']) for (const stage of base(camp).WAVES) for (const wave of stage) for (const g of wave.groups) assert.ok(!ENEMIES[g.enemy].wild && !g.trick, 'the old waves hold none');
});

test('6.0.0 새 것들: the places', () => {
  for (const camp of ['winter', 'spring']) {
    const stages = base(camp).WAVES.length, places = WILD.places[camp], on = tablesOf(ALL, camp, base(camp)).WAVES, was = tablesOf(OFF, camp, base(camp)).WAVES;
    // One in stage 1, one in stage 2, and a wave of theirs (or a leader's seat) at least every second stage to the end.
    assert.ok(places[1] && places[2], camp + ' opens with one each');
    for (let s = 1; s < stages; s++) assert.ok(places[s] || places[s + 1], `${camp} ${s}-${s + 1} has one`);
    for (const [stage, row] of Object.entries(places)) {
      for (const q of row.spots ?? []) { assert.ok(THINGS.includes(q.thing) && 'NEWS'.includes(q.path) && q.d > 5 && q.waves.every(w => w >= 1 && w <= 6)); for (const w of q.waves) assert.ok(!row[w] || row[w].needs.includes(q.thing) || Object.values(row).length, stage + ' spot'); }
      for (const [from, to] of Object.entries(row.seat ?? {})) {
        assert.ok(ENEMIES[from].boss && ENEMIES[to].boss);
        const last = on[stage - 1].at(-1).groups.filter(g => ENEMIES[g.enemy].boss).map(g => g.enemy), before = was[stage - 1].at(-1).groups.filter(g => ENEMIES[g.enemy].boss).map(g => g.enemy);
        assert.deepEqual(last, before.map(id => id === from ? to : id), camp + ' ' + stage + ' seat');
        assert.ok(before.includes(from), camp + ' ' + stage + ' has that seat');
        assert.deepEqual(tablesOf(ALL, camp, base(camp)).CHAPTERS[stage - 1].bosses.includes(to), true);
      }
    }
  }
  // A thing that ships alone is met again and again: each of the herds has its own waves, whatever else is off.
  for (const camp of ['winter', 'spring']) {
    const mine = rowsOf(camp).filter(r => r.needs.every(k => k === 'ball' || k === 'plank')).map(r => r.stage).sort((a, b) => a - b), last = base(camp).WAVES.length;
    for (let i = 0; i <= mine.length; i++) assert.ok((mine[i] ?? last) - (mine[i - 1] ?? 1) <= 4, `${camp}: no herd with a trick between ${mine[i - 1]} and ${mine[i]}`);
  }
  for (const r of PLACED) {
    const name = `${r.camp} ${r.stage}-${r.wave}`, stage = tablesOf(ALL, r.camp, base(r.camp)).WAVES[r.stage - 1][r.wave - 1], before = tablesOf(OFF, r.camp, base(r.camp)).WAVES[r.stage - 1][r.wave - 1];
    assert.ok(r.needs.length && r.needs.every(k => THINGS.includes(k)), name);
    assert.ok(r.tip && r.tip.length <= 46 && /[!?.]$/.test(r.tip), name + ' has a short line: ' + r.tip);
    // Old ones leave where new ones enter: never more bodies than the wave had, but for a handful.
    const n = list => list.groups.reduce((sum, g) => sum + g.count, 0);
    assert.ok(n(stage) <= n(before) * 1.12 + 8, `${name}: ${n(stage)} bodies, it had ${n(before)}`);
    assert.ok(stage.groups.filter(g => g.trick || ENEMIES[g.enemy].wild).every(g => 'NEWS'.includes(g.path)), name);
  }
});

test('6.0.0 새 것들: the hero\'s levels cost what they cost without them', () => {
  for (const campaign of ['winter', 'spring']) {
    const prices = V => { const c = { data: { ...base(campaign), ...tablesOf(V, campaign, base(campaign)) } }; return Array.from({ length: 50 }, (_, i) => xpNext(c, i + 1)); };
    assert.deepEqual(prices(ALL), prices(OFF), campaign);
  }
});

test('6.0.0 새 것들: every thing plays its first place, twice the same, and leaves nothing behind', () => {
  for (const key of THINGS) {
    const at = PLACED.find(r => r.needs.length === 1 && r.needs[0] === key);
    assert.ok(at, key + ' has a place of its own first');
    const over = { ...V6.overlay, [at.camp]: { ...V6.overlay[at.camp], [at.stage]: {} } }, { needs, ...row } = at;
    const spots = (WILD.places[at.camp][at.stage].spots ?? []).map(q => ({ ...q, waves: [1] })), places = { winter: {}, spring: {}, [at.camp]: { [at.stage]: { spots, 1: { ...row, needs } } } };
    const rules = { ...withThings(key), overlay: over }, v6 = { ...rules, wild: { ...rules.wild, places } };
    const play = () => {
      const set = { seed: 5, v6: true, holdIntro: false, manualUpgrade: true, campaign: at.camp, data: { V6: v6 } }, sim = at.stage > 1 ? practiceSim(at.stage, set) : createSim(set), who = createPlayer(sim, { kind: 'careful', seed: 5 });
      const seen = new Set(); let live = 0, note = '';
      for (let i = 0; i < 420; i++) {
        who.tick(0.1); sim.step(0.1); sim.state.barn.hp = Math.max(sim.state.barn.hp, 50);
        for (const e of sim.drainEvents()) { if (/^(ball|plank|thread|fox|tiger|tree|ice)/.test(e.type)) { seen.add(e.type); note += e.type + (e.n ?? ''); assert.ok(Number.isFinite(e.x ?? 0) && Number.isFinite(e.z ?? 0), e.type); } }
        if (sim.state.wild?.[key]?.length) { live++; if (i % 20 === 0) note += JSON.stringify(sim.state.wild[key]); }
      }
      assert.ok(live > 20, key + ' was on the field');
      sim.cmd({ type: 'restart' });
      return note + sim.state.enemies.length;
    };
    assert.equal(play(), play(), key + ' is the same twice');
  }
});

test('6.0.0 새 것들: words, shapes and sounds are there and small', () => {
  for (const key of THINGS) {
    const text = WILD[key].text, lines = [];
    (function walk(o) { for (const [k, v] of Object.entries(o)) if (k === 'kind') continue; else if (typeof v === 'string') lines.push(v); else if (v && typeof v === 'object') walk(v); })({ ...text, says: Object.values(text.says ?? {}).flatMap(l => Array.isArray(l[0]) ? l : [l]).map(l => l.slice(0, 2)), icon: undefined });
    for (const line of lines) { assert.ok(line.length <= 48, line); assert.doesNotMatch(line, /[A-Za-z]|습니다|십시오/, line); }
    assert.ok(text.icon && Object.keys(text.says).length, key + ' says something once');
    assert.equal(typeof WILD[key].on, 'boolean');
  }
  for (const [id, row] of Object.entries(WILD_SPECIES)) {
    assert.equal(ENEMIES[id], row); assert.ok(THINGS.includes(row.wild) && ENEMY_INTRO[id] && ENEMY_COUNTERS[id].every(t => TOWERS[t]), id);
  }
  for (const name of Object.keys(WILD_PROPS)) { const g = makeWildGeometry(name); assert.ok(g.attributes.color && g.attributes.position.count <= 900, name + ' ' + g.attributes.position.count); }
  for (const name of Object.keys(WILD_LIMITS)) assert.equal(typeof WILD_EFFECTS[name], 'function', name);
  // Whatever is heard is an effect that exists.
  const heard = [], e = { type: '', x: 0, z: 0, fx: 0, fz: 0, n: 20, k: 3, birds: 9, great: true, why: 'pop', hits: 3, by: 'hero' };
  for (const type of ['ballDrop', 'ballKick', 'ballBurst', 'ballRam', 'plankPush', 'plankFall', 'plankEnd', 'threadSnatch', 'tangle', 'threadWhirl', 'threadSling', 'foxFake', 'foxShot', 'foxOut', 'tigerSmell', 'tigerLock', 'tigerLand', 'treeRam', 'iceCrack', 'iceBreak']) {
    const before = heard.length; wildHeard({ ...e, type }, name => heard.push(name), {}); assert.ok(heard.length > before, type + ' is heard');
  }
  assert.ok(heard.every(name => WILD_EFFECTS[name]));
  assert.equal(hordeName({ trick: 'ball', skin: 'pumpkin' }), WILD.ball.text.pumpkin.name);
  assert.equal(hordeName({}), '');
  // A line is said once a run, and only when its thing is on in the shipped rules.
  const said = [], told = new Set(), tell = { enqueue: title => said.push(title), told: k => !told.has(k) && !!told.add(k), haptic() {} }, s = { mode: 'story', run: { v6: true } };
  for (let i = 0; i < 2; i++) for (const key of THINGS) for (const type of Object.keys(WILD[key].text.says)) wildSays({ ...e, type }, s, tell);
  assert.equal(said.length, THINGS.filter(k => wildOn(V6, k)).reduce((n, k) => n + Object.keys(WILD[k].text.says).length, 0));
});
