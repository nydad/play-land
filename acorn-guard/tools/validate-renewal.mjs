import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { relative, sep } from 'node:path';
import { RULESET as rules, CONTENT_HASH, FAMILY_ORDER } from '../src/content/index.js';
import { ko, BANNED_WORDS } from '../src/content/text.ko.js';
import { waveDefinition, judgementAnnouncement, nextHpScaleQ } from '../src/content/waves.js';
import { pathPiece } from '../src/content/path.js';
import { buildStrips } from '../src/content/machine.js';

// Each group is independent so a missing integration cannot hide a content failure.
function check(label, fn) {
  try {
    fn();
    console.log('PASS ' + label);
  } catch (error) {
    process.exitCode = 1;
    console.error('FAIL ' + label + '\n' + error.stack);
  }
}
const eq = assert.deepStrictEqual;
const byFamily = value => Object.fromEntries(FAMILY_ORDER.map(f => [f, value]));
const root = fileURLToPath(new URL('../', import.meta.url));
async function core(name) {
  try { return await import('../src/core/' + name + '.js'); }
  catch (e) {
    const path = e.url?.startsWith('file:') ? relative(root, fileURLToPath(e.url)).split(sep).join('/') : '';
    if (e.code !== 'ERR_MODULE_NOT_FOUND' || !path.startsWith('src/core/')) throw e;
    console.log('SKIP: waiting for ' + path + ' (' + name + ' checks)');
    return null;
  }
}

// An independent canonical serializer also rejects ambiguous JSON before hashing it.
function canonical(v) {
  if (v === null || ['string', 'boolean'].includes(typeof v)) return JSON.stringify(v);
  if (typeof v === 'number') {
    assert(Number.isSafeInteger(v) && !Object.is(v, -0), 'integer rule value: ' + v);
    return String(v);
  }
  if (Array.isArray(v)) return '[' + Array.from(v, canonical).join(',') + ']';
  assert(v && Object.getPrototypeOf(v) === Object.prototype, 'plain JSON object expected');
  return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
}
check('canonical JSON, integer units and UTF-8 FNV-1a content hash', () => {
  eq(rules.id, 'ag-renewal-1');
  eq(Object.keys(rules).sort(),
    'id familyOrder families enemies tiers storyWaves endless path machine combat stars text'.split(' ').sort());
  eq([rules.combat.bp, rules.combat.unitsPerMeter, rules.combat.milliHpPerHp, rules.combat.ticksPerSecond], [10000, 6000, 1000, 60]);
  let h = 2166136261n;
  for (const byte of Buffer.from(canonical(rules), 'utf8')) h = BigInt.asUintN(32, (h ^ BigInt(byte)) * 16777619n);
  eq(CONTENT_HASH, h.toString(16).padStart(8, '0'));
});

const roles = ['fast', 'flying', 'tank', 'armored', 'swarm', 'hidden'];
const patterns = ['homing', 'blast', 'pulse', 'chain', 'beam'];
const fields = ('pattern dtype air rangeU minRangeU periodTicks damageM count radiusU jumpU slowBp wetTicks freezeEvery ' +
  'freezeTicks stunTicks knockU poisonDpsM poisonMax heatMaxBp rampTicks detectU allyRangeBp allyDamageBp critBp').split(' ');
function stats(b) {
  eq(Object.keys(b).sort(), [...fields].sort());
  assert(patterns.includes(b.pattern) && Object.hasOwn(rules.combat.damage, b.dtype));
  assert.equal(typeof b.air, 'boolean');
  for (const key of fields.slice(3)) assert(Number.isSafeInteger(b[key]) && b[key] >= 0, key);
  assert(b.rangeU > b.minRangeU && b.periodTicks >= 1 && b.count >= 1 && b.damageM > 0);
  assert(b.critBp <= 10000 && b.slowBp <= 10000 && b.heatMaxBp >= 10000);
}
check('8 families, 16 first-star branches, 48 referenced trait cards', () => {
  eq(FAMILY_ORDER, ['sling','cannon','fountain','hive','shroom','mirror','lantern','tree']);
  eq(Object.keys(rules.families), FAMILY_ORDER);
  eq([rules.stars.levelsPerStar, rules.stars.seedsPerLevel, rules.stars.levelDamageBp], [4, 3, 1800]);
  const vectors = [
    [7000,38,33000,'sniper','rapid'], [22000,100,36000,'mortar','burst'],
    [4000,72,30000,'freeze','jet'], [4250,60,36000,'queen','hornet'],
    [32000,67,33000,'storm','coil'], [5025,15,39000,'lens','prism'],
    [2000,60,32400,'bell','owl'], [8000,90,30000,'goldtree','market'],
  ];
  const ids = [];
  for (const [i, f] of FAMILY_ORDER.entries()) {
    const def = rules.families[f], b = def.base, { A, B } = def.branches;
    eq(f, def.id);
    assert(ko(def.nameKey));
    assert([...def.strong, ...def.weak].every(tag => roles.includes(tag)));
    stats(b);
    eq([b.damageM, b.periodTicks, b.rangeU, A.id, B.id], vectors[i]);
    for (const p of [A, B]) {
      assert(ko(p.nameKey));
      const value = { ...b, ...p.set };
      for (const [key, n] of Object.entries(p.add)) value[key] += n;
      stats(value);
    }
    const pairs = [...def.starPairs, rules.stars.repeatPairs[f]];
    eq(pairs.map(pair => pair.map(id => id.slice(f.length + 1))), [['reach','craft'],['focus','tempo'],['large','small']]);
    pairs.forEach((pair, i) => {
      for (const id of pair) {
        const c = rules.stars.traits[id];
        eq([c.id, c.family, c.slot, c.repeatable], [id, f, i + 2, i === 2]);
        assert(ko(c.nameKey) && ko(c.descriptionKey));
        assert(['set','add','mulBp','bonusVsTag'].includes(c.op));
        assert(c.op === 'bonusVsTag' ? ['tank','other'].includes(c.field) : c.field === 'damageBp' || fields.includes(c.field));
        ids.push(id);
      }
    });
  }
  eq(ids.sort(), Object.keys(rules.stars.traits).sort());
});

check('15 enemy species, five tiers, boss and child references', () => {
  const types = 'mouse weasel ant snail raccoon mole crow caterpillar butterfly beetle hedgehog ladybug boar crowking bear'.split(' ');
  eq(Object.keys(rules.enemies).sort(), [...types].sort());
  for (const type of types) {
    const e = rules.enemies[type];
    eq(e.id, type);
    assert(ko(e.nameKey) && ko('enemyDescription.' + type));
    for (const k of ['baseHpM','speedUPerSec','radiusU','baseCoin','bite','debutAct']) assert(e[k] > 0, type + '.' + k);
    assert(e.armorM >= 0 && e.debutAct <= 3);
    assert(e.traits.every(tag => ko('tag.' + tag)));
    for (const child of [e.ability.childType, e.ability.summonType].filter(Boolean)) assert(!rules.enemies[child].boss);
    if (!e.boss) assert([1,2].includes(e.bite));
  }
  eq(types.filter(t => rules.enemies[t].boss).map(t => [t, rules.enemies[t].baseHpM, rules.enemies[t].bite]),
    [['boar',2400000,25], ['crowking',12000000,35], ['bear',150000000,50]]);
  eq(rules.tiers.map(t => [t.trait, t.hpBp, t.speedBp, t.coinBp]), [
    [null,10000,10000,10000], ['enrage',12500,10400,11500], ['frost',15000,10800,13000],
    ['regen',18000,11200,14500], ['shield',22000,11600,16000]]);
  for (const tier of rules.tiers) assert(ko(tier.nameKey) && ko(tier.descriptionKey));
  eq(rules.combat.elite.bite, 5);
});

check('30 story formations, six W-2 announcements and winter scaling', () => {
  const pairs = [
    'mouse ant|ant mouse|mouse weasel|weasel ant|mouse weasel|snail ant|ant raccoon|weasel snail|raccoon mouse|ant mouse',
    'crow mouse|caterpillar weasel|snail crow|raccoon mole|crow snail|mole ant|caterpillar crow|snail raccoon|mole weasel|crow caterpillar',
    'beetle ant|hedgehog crow|ladybug beetle|caterpillar hedgehog|beetle ladybug|mole hedgehog|crow beetle|ladybug caterpillar|hedgehog mole|beetle ladybug',
  ].flatMap(row => row.split('|'));
  eq(rules.storyWaves.length, 30);
  const debut = {}, announced = [];
  for (const [i, w] of rules.storyWaves.entries()) {
    const number = i + 1, act = 1 + Math.floor(i / 10), j = 1 + i % 10;
    eq(waveDefinition(number), w);
    eq(w.number, number);
    eq(w.groups.slice(0, 2).map(g => g.type).join(' '), pairs[i]);
    const boss = j === 10 ? ['boar','crowking','bear'][act - 1] : null;
    eq([w.bossType, w.groups.length], [boss, boss ? 3 : 2]);
    for (const [index, g] of w.groups.entries()) {
      assert(rules.enemies[g.type]);
      debut[g.type] ??= act;
      if (index === 2) eq(g, { type: boss, count: 1, firstTick: 901, gapTicks: 1 });
      else eq([g.count, g.firstTick, g.gapTicks], [(index ? 4+act+j : 6+2*act+j) * (g.type === 'ant' ? 2 : 1),
        index ? 721 : 1, g.type === 'ant' ? 16 : g.type === 'weasel' ? 42 : 54]);
    }
    const a = judgementAnnouncement(number);
    if (a) {
      announced.push(a.announcedAt);
      eq(a, { wave: number + 2, announcedAt: number, goal: 2, markedTotal: 3, lineU: 24000 });
    }
    if (number % 5 === 0) {
      assert(announced.includes(number - 2));
      eq([w.judgement.wave, w.judgement.goal, w.judgement.markedTotal, w.judgement.lineU], [number,2,3,24000]);
    } else eq(w.judgement, null);
  }
  eq(announced, [3,8,13,18,23,28]);
  debut.butterfly = debut.caterpillar;
  for (const e of Object.values(rules.enemies)) eq(e.debutAct, debut[e.id], e.id + ' debut');
  eq([40,50,60,70].map(w => waveDefinition(w).bossType), ['boar','crowking','bear','boar']);
  for (const number of [31,35,40,41,101,151,1001]) {
    const w = waveDefinition(number), lap = Math.floor((number - 31) / 10), source = waveDefinition(21+(number-31)%10);
    eq(w.number, number);
    for (const i of [0,1]) {
      const g = source.groups[i];
      eq(w.groups[i], { ...g, count: Math.round(g.count * (1+Math.min(lap+1,8)/8)),
        gapTicks: Math.max(10, g.gapTicks-Math.min(lap+1,12)) });
    }
    eq(w.judgement !== null, number % 5 === 0);
    if (w.judgement) eq(judgementAnnouncement(number - 2).wave, number);
  }
  eq(nextHpScaleQ('1000000'), '1060000');
  eq(nextHpScaleQ('900719925474099301'), '954763121002545259');
});

check('Korean display, accessibility, rejection text and banned words', () => {
  eq(BANNED_WORDS, ['슬롯','잭팟','베팅','도박','대박','룰렛']);
  function walk(node, path) {
    if (typeof node !== 'string') {
      for (const [key, value] of Object.entries(node)) walk(value, path ? path + '.' + key : key);
      return;
    }
    for (const word of BANNED_WORDS) assert(!node.includes(word), path + ' contains ' + word);
    assert(node.trim(), 'empty text at ' + path);
  }
  walk(rules.text, '');
  eq(ko('machine.lines', {family: ko('family.sling'), count: 2}), '솔방울 새총 출동 2장');
  eq(ko('hud.barn', {n: 91}), '곳간 도토리 91/100');
  const reasons = ('badArg unknownCommand wrongRun actionConflict staleRevision phase revealBusy offerOpen insufficientAcorns ' +
    'staleOffer offerClosed nudgeUsed noChange holdOccupied missingCard stalePath invalidPlot occupied missingTower ' +
    'sameTarget familyMismatch insufficientSeeds noStarChoice staleChoice invalidChoice noDefense invalidRoad cooldown ' +
    'boardBusy invalidStrip noCheckpoint locked').split(' ');
  for (const reason of reasons) assert(ko('error.' + reason));
});

// Expand authored corners independently of core, including when only content exists.
function expand(vertices) {
  const tiles = [vertices[0]];
  for (const [x, z] of vertices.slice(1)) {
    let [tx, tz] = tiles.at(-1);
    assert((tx === x) !== (tz === z), 'nonzero cardinal segment');
    const dx = Math.sign(x-tx), dz = Math.sign(z-tz);
    while (tx !== x || tz !== z) { tx += dx; tz += dz; tiles.push([tx,tz]); }
  }
  return tiles;
}
function geometry(tiles, plots) {
  const road = new Set(tiles.map(String)), sites = new Set(plots.map(String)), degree = new Map();
  eq(road.size, tiles.length, 'repeated path tile');
  eq(sites.size, plots.length, 'repeated plot');
  for (const site of sites) assert(!road.has(site), 'road on plot ' + site);
  for (const [i, tile] of tiles.slice(1).entries()) {
    const prev = tiles[i];
    eq(Math.abs(tile[0]-prev[0]) + Math.abs(tile[1]-prev[1]), 1);
    for (const point of [prev,tile]) degree.set(String(point), (degree.get(String(point)) ?? 0) + 1);
  }
  eq([...degree.values()].filter(n => n === 1).length, 2);
  assert([...degree.values()].every(n => n <= 2));
  for (const [x,z] of plots) assert([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz]) => road.has(String([x+dx,z+dz]))));
}
check('authored path connectivity, two endpoints, stable prefix and disjoint plots', () => {
  const { initial, tileU } = rules.path;
  eq(initial.vertices, [[0,0],[8,0],[8,-2],[0,-2]]);
  eq(initial.plots, [[2,-1],[4,1],[6,-3],[2,-3]]);
  const initialTiles = expand(initial.vertices);
  eq((initialTiles.length - 1) * tileU, 216000);
  function visit(vertices, plots, depth) {
    const tiles = expand(vertices);
    geometry(tiles, plots);
    if (depth === 3) return;
    const [x,z] = tiles.at(-1);
    for (const shape of ['inner','outer']) {
      const outer = shape === 'outer', newZ = z - (outer ? 6 : 2);
      const added = pathPiece(shape, {x,z}, rules.path);
      eq(added.vertices, [[x,newZ],[8-x,newZ]]);
      const sites = [[2,newZ-1],[6,newZ-1]];
      if (outer) sites.push([3,newZ+1],[5,newZ+1]);
      eq(added.plots, sites);
      const next = [...vertices, ...added.vertices], nextTiles = expand(next);
      eq(nextTiles.slice(0,tiles.length), tiles);
      eq((nextTiles.length-tiles.length) * tileU, outer ? 168000 : 120000);
      visit(next, [...plots,...added.plots], depth+1);
    }
  }
  visit(initial.vertices, initial.plots, 0);
});

const strips = rules.machine.initialStrips, lines = rules.machine.lines;
const [S,C,F] = FAMILY_ORDER;
const active = [S,C,F];
const initialHist = [414,642,501,111,36,15,6,0,3];
function windowAt(stops) {
  const at = (r,n) => strips[r][(stops[r] + n + strips[r].length) % strips[r].length];
  return {grid: stops.map((_,r) => [at(r,0),at(r,1),at(r,2)]),
    top: stops.map((_,r) => at(r,-1)), bottom: stops.map((_,r) => at(r,3))};
}
const natural = {grid: [[F,S,S],[C,C,F],[F,S,S]], top: [C,C,F], bottom: [S,F,S]};
const nudged = {grid: [[S,S,S],[C,C,F],[F,S,S]], top: [F,C,F], bottom: [C,F,S]};

check('strip construction, 1,728-board histogram and seed-1 windows', () => {
  eq(strips, [[S,S,S,C,C,C,F,F,F,S,C,F], [C,C,C,F,F,F,S,S,S,C,F,S], [F,F,F,S,S,S,C,C,C,F,S,C]]);
  eq(rules.machine.initialWeights, Array.from({length:3}, () => ({...byFamily(0), sling:4,cannon:4,fountain:4})));
  eq([rules.machine.pityThreshold,rules.machine.spinStep,rules.machine.holdCost], [4,5,3]);
  for (let mask=0; mask < 2**FAMILY_ORDER.length; mask++) {
    const families = FAMILY_ORDER.filter((_,i) => mask & (1 << i));
    if (families.length < 2) continue;
    const row = Object.fromEntries(FAMILY_ORDER.map(f => [f, families.includes(f) ? 4 : 0]));
    const built = buildStrips([row,row,row]);
    for (const [r,strip] of built.entries()) {
      const rotated = families.map((_,i) => families[(i+r) % families.length]);
      eq(strip.slice(-families.length), rotated);
      eq(strip.slice(0,3*families.length), rotated.flatMap(f => Array(3).fill(f)));
    }
  }
  eq(lines, [[[0,0],[1,0],[2,0]],[[0,1],[1,1],[2,1]],[[0,2],[1,2],[2,2]],
    [[0,0],[0,1],[0,2]],[[1,0],[1,1],[1,2]],[[2,0],[2,1],[2,2]],[[0,0],[1,1],[2,2]],[[0,2],[1,1],[2,0]]]);
  const hist = Array(9).fill(0);
  for (const a of strips[0].keys()) for (const b of strips[1].keys()) for (const c of strips[2].keys()) {
    const {grid} = windowAt([a,b,c]);
    const matches = lines.filter(cells => new Set(cells.map(([r,j]) => grid[r][j])).size === 1);
    hist[matches.length]++;
  }
  eq(hist, initialHist);
  eq(windowAt([11,1,2]), natural);
  eq(windowAt([0,1,2]), nudged);
  console.log('  lineHistogram = [' + hist.join(', ') + ']');
});

const rng = await core('rng');
if (rng) check('core RNG scope and draw vectors', () => {
  const vectors = [
    [1,'slot',1,0,1425620740,[1970772767,2054869585,360982538]],
    [1,'reward',1,0,818477151,[3663283530,1507793274,3405615260]],
    [1,'combat',1,0,313792040,[4122712881,2246343693,1541844906]],
    [1,'spawn',1,0,3845014889,[3405560906,2707622058,2333446446]],
    [1,'slot',1,1,1442398359,[687668501,3237998499,2793746610]],
    [0,'slot',10,0,2659399635,[43873119,2567572139,550387123]],
  ];
  for (const [seed,name,w,k,initial,values] of vectors) {
    eq(rng.derive(seed,name,w,k), initial);
    const s = {word:initial,cursor:0};
    eq(values.map(() => rng.next32(s)), values);
    eq(s.cursor, 3);
  }
  const s = {word:vectors[0][4],cursor:0};
  eq(strips.map(strip => rng.uniform(s, strip.length)), [11,1,2]);
  const rejected = {word:vectors[1][4],cursor:0};
  eq([rng.uniform(rejected, 2147483649), rejected.cursor], [1507793274, 2]);
});

const machine = await core('machine');
if (machine) check('core natural and nudged payout, intersecting lines, eight cards and simultaneous guarantees', () => {
  eq(machine.buildStrips(rules.machine.initialWeights), strips);
  const evaluate = (grid,pity = byFamily(0)) => machine.evaluateBoard(grid,pity,active);
  const seed = (s,c,f) => ({...byFamily(0),sling:s,cannon:c,fountain:f});
  const n = evaluate(natural.grid), m = evaluate(nudged.grid);
  eq([n.lines,n.seedDelta,n.celebration,n.nearCells], [[],seed(4,2,3),0,[[0,0],[2,0]]]);
  eq([m.lines,m.seedDelta,m.celebration,m.nearCells], [[{lineId:3,family:S,cells:lines[3]}],seed(2,2,2),1,[]]);
  const cross = evaluate([[C,S,F],[S,S,S],[F,S,C]]);
  eq(cross.lines.map(l => l.lineId), [1,4]);
  eq([cross.celebration, cross.seedDelta], [2,seed(0,2,2)]);
  const all = evaluate(Array.from({length:3}, () => [S,S,S]));
  eq(all.lines, lines.map((cells,lineId) => ({lineId,family:S,cells})));
  eq([all.celebration,all.seedDelta], [3,seed(0,0,0)]);
  const pity = {...byFamily(3),sling:2}, saved = {...pity};
  const g = evaluate(nudged.grid,pity);
  eq([g.guaranteed,g.nextPity], [[C,F],{...pity,sling:0,cannon:0,fountain:0}]);
  eq(pity, saved);
});

const board = await core('board');
if (board) check('core path extension preserves occupied plots, distances and segment IDs', () => {
  for (const shape of ['inner','outer']) {
    const path = board.createPath(rules.path);
    path.plots[2].towerId = 17;
    const before = structuredClone(path), event = board.extendPath(path,shape);
    eq([path.revision,path.barnId,path.entranceId], [1,'t/0/0',shape === 'inner' ? 't/8/-4' : 't/8/-8']);
    for (const field of ['tiles','segments','plots']) eq(path[field].slice(0,before[field].length),before[field]);
    eq(event.addedTiles,path.tiles.slice(before.tiles.length));
    eq(event.addedSegments,path.segments.slice(before.segments.length));
    eq(event.addedPlots,path.plots.slice(before.plots.length));
    for (const p of event.addedPlots) eq([p.openedAt,p.towerId,p.id],[1,null,'p/'+p.x+'/'+p.z]);
    for (const [i,tile] of path.tiles.entries()) {
      eq(tile.id,'t/'+tile.x+'/'+tile.z);
      if (i) eq(path.segments[i-1],{from:path.tiles[i-1].id,to:tile.id,startU:(i-1)*12000,endU:i*12000});
    }
    eq(board.samplePath(path,24000).point,{xU:24000,zU:0});
    if (shape === 'inner') eq(board.coverageIntervals(path,{xU:72000,zU:-36000},rules.families.sling.base.rangeU),
      [[109351,174740],[281260,336000]]);
  }
});

const combat = await core('combat');
if (combat) check('core applies first-star patches and uncapped additive trait growth', () => {
  const observation = {towers:[], run:{combatTick:0}};
  const t = {family:S, point:{xU:0,zU:0}, level:'1', branch:null, traits:[]};
  for (const f of FAMILY_ORDER) for (const branch of ['A','B']) {
    const patch = rules.families[f].branches[branch];
    const effective = combat.deriveStats({...t,family:f,branch},observation,rules);
    for (const [key,value] of Object.entries(patch.set)) {
      eq(effective[key],['damageM','poisonDpsM'].includes(key) ? String(value) : value,f + '/' + patch.id + '/' + key);
    }
  }
  const repeats = 9007199254740993n, level = (repeats+3n)*4n;
  const grown = {...t,level:String(level),branch:'A',traits:[
    {id:'sling.craft',count:'1'},{id:'sling.tempo',count:'1'},{id:'sling.large',count:String(repeats)},
  ]};
  const factor = 10000n + (level-1n)*1800n + 3000n;
  const expected = bp => String((14000n*bp+5000n)/10000n);
  const b = combat.deriveStats(grown,observation,rules);
  eq([b.damageM,b.periodTicks],[expected(factor),59]);
  const large = rules.stars.traits['sling.large'];
  eq([large.op,large.field,large.value],['bonusVsTag','tank',2000]);
});

const facade = await core('index');
function sender(sim) {
  let n = 0;
  return (type,payload = {}) => sim.cmd({ runId:sim.state.run.id, expectedRevision:sim.state.run.revision,
    actionId:'validator/'+(++n), type, payload });
}
if (facade) check('live commands, hold cost, payouts and unchanged cursors after refusals', () => {
  const sim = facade.createSim({seed:1}), send = sender(sim);
  const reject = (type,payload,reason) => {
    const before = sim.save();
    eq(send(type,payload),{ok:false,reason});
    eq(sim.save(),before,'rejected ' + type + ' changed an envelope, including RNG cursors');
  };
  eq(sim.odds().denominator,1728);
  eq(sim.odds().lineHistogram,initialHist);
  assert(send('spin').ok);
  const offerId = sim.state.machine.offer.id;
  eq(sim.state.machine.stops,[11,1,2]);
  eq(sim.state.machine.grid,natural.grid);
  eq(sim.state.machine.peek,{top:natural.top,bottom:natural.bottom});
  reject('spin',{},'offerOpen');
  const before = sim.save(), p = {offerId,reel:0,dir:-1}, preview = sim.previewNudge(p);
  eq(preview.grid,nudged.grid);
  eq(sim.save(),before,'preview changed the run');
  assert(send('nudge',p).ok);
  eq(sim.state.machine.stops,[0,1,2]);
  eq(sim.state.machine.grid,nudged.grid);
  eq(sim.save().snapshot.rng,before.snapshot.rng);
  reject('nudge',p,'nudgeUsed');
  assert(send('claim',{offerId}).ok);
  eq(sim.state.hand.map(c => [c.family,c.source]),[[S,'starter'],[S,'line']]);
  eq(sim.state.seeds,{...byFamily('0'),sling:'2',cannon:'2',fountain:'2'});
  assert(send('hold',{offerId,reel:0,on:true}).ok);
  eq([sim.state.wallet.acorns,sim.state.machine.price,sim.odds().denominator],['10','8',144]);
  assert(send('spin').ok);
  eq(sim.state.wallet.acorns,'2');
  eq(sim.state.machine.grid[0],nudged.grid[0]);
  eq(sim.state.machine.heldReel,null);
  eq(sim.save().snapshot.rng.slot.cursor,3,'held reel consumes a draw');
  assert(send('claim',{offerId:sim.state.machine.offer.id}).ok);
  reject('spin',{},'insufficientAcorns');
});
if (facade) check('choosePath(inner) keeps the original sling and opens a second firing interval', () => {
  // Keep the real command boundary and act transition. A tiny fixture moves each
  // scheduled animal to the barn on its first tick, with three marks on trial waves.
  const fixture = structuredClone(rules);
  for (const wave of fixture.storyWaves.slice(0,10)) {
    wave.groups = [{type:'mouse',count:wave.judgement ? 3 : 1,firstTick:1,gapTicks:1}];
    if (wave.bossType) wave.groups.push({type:wave.bossType,count:1,firstTick:1,gapTicks:1});
  }
  for (const type of ['mouse','boar']) fixture.enemies[type].speedUPerSec = 216000 * fixture.combat.ticksPerSecond;
  const sim = facade.createSim({seed:1,ruleset:fixture}), send = sender(sim);
  assert(send('place',{cardId:sim.state.hand[0].id,plotId:'p/6/-3',pathRevision:0}).ok);
  const id = sim.state.towers[0].id;
  for (let w=1; w<=10; w++) {
    eq(sim.state.wave.number,w);
    if (w === 3 || w === 8) {
      eq(sim.drainEvents().filter(e => e.type === 'judgementAnnounced').map(e => e.payload), [judgementAnnouncement(w)]);
      const upcoming = sim.state.wave.forecast.find(f => f.number === w + 2);
      eq(upcoming.bossType,w === 8 ? 'boar' : null);
      eq(upcoming.judgement.goal,2);
    }
    assert(send('startWave').ok);
    sim.stepTicks(3);
  }
  eq(sim.state.phase,'actPath');
  assert(send('choosePath',{shape:'inner',pathRevision:0}).ok);
  eq([sim.state.phase,sim.state.board.plots[2].towerId],['actReel',id]);
  eq(sim.towerInfo(id).intervals,[[109351,174740],[281260,336000]]);
});
