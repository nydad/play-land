// 3.4.0 endless-forest economy harness (owner: "도토리 나오는양이 말도안되게 많이나와 몇억씩나와 120탄넘어가니까"): a scripted bot plays the endless
// forest for --waves waves and records, per endless wave, the acorns it paid out (kills, lucky kills, clear bonus, crates, early calls), what the
// hero picked up, the wallet, what the board cost and its stars, and a crude board/forest ratio. It is how the knee and half slope of
// data/endless-pay.js were chosen and how they are checked: the summary ends with the 3.4.0 checks (exit code 1 when one fails).
//
//   node tools/endless-econ.mjs --seeds=1-3 --waves=250          three seeds in parallel, then the summary
//   node tools/endless-econ.mjs --seed=1 --waves=60 --out=x.jsonl one seed; the JSONL goes to tools/out/endless-econ-s<seed>.jsonl by default
//   node tools/endless-econ.mjs --summary=a.jsonl,b.jsonl         the summary of runs already recorded (.jsonl.gz too: the 3.6.0 baseline's own
//                                                                 rows are tools/endless-baseline-360/s1.jsonl.gz ... s6.jsonl.gz)
//   node tools/endless-econ.mjs --model --waves=300               no bot: the analytic income of every wave (MU × every animal killed once)
// Options: --at=31,50,100,120,150,200,250 (summary waves), --src=<path of another checkout's src> (measure that build with the same bot,
// e.g. 3.3.0 for a before/after), --keepBarn=0, --spend=greedy|wave|focus|none, --calls=1 (let the bot call waves early), --dt=0.1,
// --stopAfter=N (end a run N waves after its virtual barn fell). focus is the 3.4.2 human proxy: stars piled on the four best towers.
// --openCards=1 (3.5.0): open a waiting card mid-wave as a player can (sim openPerks; the bot alone picks cards only when the field clears, and
//   lingering guest squads clear it less often: with --spend=focus that cost seeds 2/4/5/9/11 a third of their cards and moved their fall to k72-78).
//
// What the bot does that a player does not (harness only; the sim itself is never changed):
// - The good bot calls a wave as soon as no plot of the current chapter needs building; no plot belongs to the forest's chapter 8, so it would
//   call wave 1 with nothing built. Its callWave commands are dropped and the waves come on their own timers (--calls=1 keeps them).
// - A greedy spender buys through the sim's own pad command (real prices, real star spins) every 0.1 s: the garrison seats, lowest
//   level+stars first, a Lv5 fountain or trap counted 4 deeper so damage stars come first.
// - The real barn is held full. A build before 3.6.0 (--src) walks a bear about to reach it 40 m back (a leaking bear ended the run outright, and the
//   virtual barn falls); from 3.6.0 the bear leaks and bites ENDLESS_PAY.bearBite like any other leak. A virtual 100-HP barn
//   arms after 3 waves in a row with no leak (from wave 10), takes every later leak's bite and heals per leader kill: vEnd is the first wave it
//   would have fallen (null: the board held).
// 3.6.0 빠른 사냥 (data/endless-pay.js mark.quick, quickRoad): every wave's row counts the leaders that left a mark (`felled`), the quick ones among
// them (`quick`: felled with more than ENDLESS_PAY.mark.quickRoad of their road left, two marks each), the road share each had left (`falls`) and
// the marks the run holds (`marks`). A build whose leaderMark has no `quick` (--src of 3.6.0 before it) is read by the leader's own road share at
// its fall (its HUD record), so the same columns say how many of its falls would have been quick. The summary gives the quick share per 48-wave lap
// (k25-48, 49-96, 97-144...), over k49-120 (the calibration window) and k25-72, the marks held at k50, 100 and 120, and with several seeds the
// share over all of them and where each run fell. 3.6.0's reference fall (waves 117-123 on seeds 1-6) is --spend=focus --openCards=1.
// 3.7.0 M0 (docs/SEQUEL.md §8, the endless gates), checkpoints and the 3.6.0 baseline:
//   --saveAt=97,121,130 --saveDir=<dir>   when each listed wave starts, write the run's checkpoint to <dir>/s<seed>-k<wave>.json (default dir
//     tools/out/saves): sim.save(), the envelope the game keeps in localStorage and readSave reads, with run.practice false (the harness's
//     practice flag only hands it the sim's context; the game never saves a practice run). The run then goes on FROM THAT FILE, exactly as
//     --from would, so `--from=<that file>` plays the rows after it again, value for value (`sec`, the wall clock, aside).
//   --from=<checkpoint.json>             start from a checkpoint (one of the above, a fixture or a save the game wrote) instead of wave 1; the
//     seed is the save's own unless --seed says it; `{seed}` in the path takes each seed of --seeds (--from=tools/endless-deep/s{seed}-k121.json).
//   --baseline=<json>                    compare the summary with a baseline (the 3.7.0 gates): per seed the virtual barn's fall within
//     [base-3, base+12]; over all seeds the quick share of k49-120 within 42% ±5 and the crates within 1.1x the baseline's (over the waves both
//     ran). It prints the table and exits 1 on a miss.
//     Per seed also the first leak after k30 no earlier than base-3. A run must be whole: one that stopped before --waves (or --stopAfter's
//     wave) with no lost row, or whose process failed, is a miss, never a pass (its fall would come from the rows it wrote before it stopped).
//   --band=median                        with --baseline (M1's verify, D8): judge the fall on the seeds' distribution instead of seed by seed,
//     the run's median fall within [median(base)-3, median(base)+12] and at most a quarter of the seeds holding to the end (3 of 12); a held
//     run counts as falling the wave after its last (171 for --waves=170). The per-seed fall lines are then printed as report lines. The
//     default, --band=seed, is M0's per-seed line. The 12-seed baseline is tools/endless-baseline-360-12.json (3.6.0, seeds 1-12).
//   --writeBaseline=<json>               write the summary as such a baseline (tools/endless-baseline-360.json, from 3.6.0 code with --src).
//     Besides each seed's fall, quick share and crates it keeps the zone columns of the year (docs/SEQUEL.md §8, M1-build.md's tools): for k1-24 and every
//     24-wave window from k25 (the zone the year math puts there: pine, flower, windmill, brook, winter, then the next year), the rebuilds, the
//     crates and the damage share by family in the window and over every other wave the runs played. --baseline prints them beside the run's.
//   --skill=good|normal|lazy             the bot's skill (default good; gate 5's pine line reports the normal bot's rebuilds).
//   --topUp=<key>                        with --from (the deep forest's k97 start): before the loaded wave, top the wallet up until spendFocus
//     has completed its target shape, every key at <key>: the top --focusA towers at ★key, the next --focusB at ★(key - --offB), the rest at
//     ★(key - --offR); 30 is the owner-like shape, four ★30, three ★20, the rest ★5. What the wallet held pays first; the row of the loaded
//     wave says how much was added (`topUp`). A larger key is a larger top-up.
// 3.7.0 M1 (Track B, the wheel):
//   --log=<types>                        print every event of these types as the run meets it, with its endless wave (`s1 k145 festival
//     {"year":1}`); `omen` is no event: it prints the omen that rules each wave as it starts (sim/omen.js omenFx, '-' for none). The deep forest's
//     check reads the winter omens and the 숲지기 festival from it: --log=omen,zoneEnter,festival,crateDrop.
//   --baseline also checks the M1 pine line (M1-build.md gate 5 as M1's verify D6 redefined it): the fire+cannon share of the damage over all
//     seeds in k25-48 is at least the baseline's in the same window (3.6.0 itself goes from 38% in k1-24 to 19.9% there, so the old line of +10
//     points over k1-24 is withdrawn); the rebuilds per seed in k25-48 are reported, not judged (the bot's selling rule decides them: run
//     --skill=normal to read them). The logs that land on resin are counted outside this tool.
// A load is not a pause: loading a wave-start checkpoint replays that wave from its retry countdown on a cleared field (checkpoint.js restore,
// as the game does when a player comes back), so a run that saved and loaded at wave N differs from one that never did from N on. The
// harness keeps no plan of its own across a load: the good bot is made again on the loaded sim (its random draws seeded from the run's seed,
// its plan read from the board), the focus ranking is read again from the board, and the virtual barn starts again (arming after
// three quiet waves from the loaded one). That is all the harness holds besides the checkpoint, so a load from the file and a load in the
// writing run continue alike.
// Every row also counts the crates dropped (`crates`), the towers sold and built (`sells`, `builds`; `rebuilds`: builds on a plot whose tower
// was sold in the same 24-wave window, the window of a zone from k25) and the damage by tower family (`dmg`, from each tower's dmgDealt) and by
// the hero's own hits (from the sim's hit and dot events: `log` the thrown log's crush, `fire` its embers, `burst` the blast where it lands,
// `throw` the acorn throw); `rest` is everything else (a chain pop that no standing tower set off, the hero's included, and what a tower
// sold during the wave dealt since the wave began).
// The gates' leader and fever lines (M1-build.md gates 5 and 6, docs/SEQUEL.md §8): `leaderLife` is the longest a leader (a boss, not a
// look-alike) lived, from its spawn to its kill or leak, of those that ended in the wave, or its age so far if it is still on the field at the
// row; `playT` is the sim seconds of the row and `feverT` those with fever on. The summary checks that no leader lives more than 150 s while the
// virtual barn stands and, for a run started from a checkpoint (gate 6's deep forest), that fever is on at most 30% of its time; it prints
// the fever share of every run, and --baseline keeps both beside 3.6.0's.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';
import { ENDLESS_PAY as OWN_PAY } from '../src/data/endless-pay.js';

const HERE=dirname(fileURLToPath(import.meta.url));
const arg=Object.fromEntries(process.argv.slice(2).map(a=>{ const [k,...v]=a.replace(/^--/,'').split('='); return [k,v.length ? v.join('=') : '1']; }));
const SRC=resolve(arg.src ?? resolve(HERE,'../src'));
const at=(arg.at ?? '31,50,100,120,150,200,250').split(',').map(Number);
const maxWave=Number(arg.waves ?? 250);
const OKU=1e8;
// Korean acorn counts the way the owner reads them (만, 억, 조).
const fmt=n=>{ if (n===null || n===undefined || !Number.isFinite(n)) return '-'; const a=Math.abs(n);
  return a>=1e12 ? (n/1e12).toFixed(2)+'조' : a>=1e8 ? (n/1e8).toFixed(2)+'억' : a>=1e4 ? (n/1e4).toFixed(1)+'만' : String(Math.round(n)); };
const seedList=s=>s.split(',').flatMap(part=>{ const [a,b]=part.split('-').map(Number); return b ? Array.from({length:b-a+1},(_,i)=>a+i) : [a]; });
// 3.7.0 M0, the forest year (docs/SEQUEL.md F10): k1-24 is no zone; from k25 a zone every 24 waves, pine, flower, windmill, brook,
// winter, then the next year. windowOf numbers the 24-wave windows (-1: k1-24); zoneOf names one.
const YEAR={from:25,zoneLength:24,zones:['pine','flower','windmill','brook','winter']};
const windowOf=k=>k<YEAR.from ? -1 : Math.floor((k-YEAR.from)/YEAR.zoneLength);
const zoneOf=w=>w<0 ? {from:1,to:YEAR.from-1,zone:null,year:null} : {from:YEAR.from+w*YEAR.zoneLength,to:YEAR.from+(w+1)*YEAR.zoneLength-1,
  zone:YEAR.zones[w%YEAR.zones.length],year:Math.floor(w/YEAR.zones.length)+1};
// --out names the JSONL; with several seeds each run writes its own, `-s<seed>` before the extension (or at `{seed}` in the name).
const outFor=seed=>resolve(arg.out ? (arg.out.includes('{seed}') ? arg.out.replaceAll('{seed}',seed) : arg.out) : resolve(HERE,`out/endless-econ-s${seed}.jsonl`));
const outOf=(seed,many)=>many && arg.out && !arg.out.includes('{seed}') ? outFor(seed).replace(/(\.jsonl)?$/,`-s${seed}$1`) : outFor(seed);

async function load() {
  const from=p=>import(pathToFileURL(resolve(SRC,p)).href);
  const [{ createSim },{ createBot },K,{ ENEMIES, TRANSFORMS, tierOf, platedWeight },{ baseBounty, clearBonus },{ waveSpec, groupCount },
    { enemyHp },{ padCommand },{ garrisons },{ ENDLESS_PAY:PAY },{ readSave, restore },{ MAX_MONEY },{ omenFx }]=await Promise.all(['sim/index.js','sim/bot.js','data/constants.js',
    'data/enemies.js','sim/economy.js','sim/waves.js','sim/enemies.js','sim/towers.js','data/garrisons.js','data/endless-pay.js','sim/checkpoint.js','sim/world.js',
    'sim/omen.js'].map(from));
  // Per endless wave k: heads, total health and the bounty if every animal is killed once (no luck, no wave modifier), from the sim's own
  // wave table, group counts, health and bounty.
  function potential(c,k) {
    const index=K.ENDLESS.offset+k, groups=waveSpec(c,index).groups;
    let heads=0, hp=0, bounty=0;
    for (const g of groups) {
      const n=groupCount(c,g,null,c.s.chapter,null), into=TRANSFORMS[g.enemy];
      hp+=enemyHp(c,g.enemy,g.path,index,g.elite,null,g.hpScale)*platedWeight(g,n);
      // 3.6.0: a winter leader in a replayed leader's seat pays the seat's bounty (economy.deaths' m.seat).
      bounty+=n*baseBounty(c,g.seat ?? g.enemy,index,g.elite,1,tierOf(g.enemy,c.s.chapter));
      heads+=n;
      if (into) {
        const kids=n*ENEMIES[g.enemy].ability.children;
        hp+=kids*enemyHp(c,into,g.path,index,false,null);
        bounty+=kids*baseBounty(c,into,index,false,1,tierOf(into,c.s.chapter));
        heads+=kids;
      }
    }
    return {heads,hp,bounty,clear:clearBonus(c,index)};
  }
  // createSim's practice hook hands over the private context (practice runs are never saved by the game). It runs only for a new run, so a
  // checkpoint is loaded into a new practice run's context with the two calls createSim({save}) makes (readSave, then restore as a 'load'), and
  // the result is checked against createSim({save}) itself, the game's own load (game/save.js parseEntry): the same save() and state, or stop.
  function endlessSim(seed,save=null) {
    let c=null;
    const options={manualUpgrade:true,nearTowers:true,practice:true};
    const sim=createSim({seed,mode:'endless',...options},ctx=>{ c=ctx; });
    if (save) {
      if ((save.checkpoints?.wave ?? save.checkpoints?.chapter)?.mode!=='endless') throw Error('Not an endless-forest save');
      readSave(c,save);
      c.s.run.practice=true;
      restore(c,c.cp.wave??c.cp.chapter,'load');
      sim.drainEvents();
      const game=createSim({save,...options});
      if (JSON.stringify(game.save())!==JSON.stringify(sim.save()) || JSON.stringify(game.state)!==JSON.stringify(sim.state))
        throw Error('The harness loaded the checkpoint differently from createSim({save})');
    }
    return {sim,c};
  }
  return {createBot,K,PAY,padCommand,garrisons,potential,endlessSim,MAX_MONEY,omenFx};
}

// The checkpoint --from names for a seed (`{seed}` in the path takes it).
const fromFor=seed=>arg.from ? resolve(arg.from.replaceAll('{seed}',seed)) : null;

async function play(seed) {
  const {createBot,K,PAY,padCommand,garrisons,potential,endlessSim,MAX_MONEY,omenFx}=await load();
  const logTypes=new Set(arg.log && arg.log!=='1' ? arg.log.split(',') : []);
  const OFFSET=K.ENDLESS.offset, dt=Number(arg.dt ?? 0.1), keepBarn=arg.keepBarn!=='0', spendMode=arg.spend ?? 'greedy', calls=arg.calls==='1', openCards=arg.openCards==='1';
  const skill=arg.skill ?? 'good';
  if (!['good','normal','lazy'].includes(skill)) throw Error('--skill takes good, normal or lazy');
  const out=outFor(seed);
  mkdirSync(dirname(out),{recursive:true}); writeFileSync(out,'');
  const saveAt=new Set((arg.saveAt ?? '').split(',').filter(Boolean).map(Number)), saveDir=resolve(arg.saveDir ?? resolve(HERE,'out/saves'));
  if ([...saveAt].some(k=>!Number.isSafeInteger(k) || k<1)) throw Error('--saveAt takes endless waves: --saveAt=97,121,130');
  const topUpKey=arg.topUp===undefined ? null : Number(arg.topUp);
  if (topUpKey!==null && (!arg.from || spendMode!=='focus' || !Number.isSafeInteger(topUpKey) || topUpKey<0))
    throw Error('--topUp=<key> tops up a run loaded with --from, played with --spend=focus: --topUp=30');
  // 3.6.0: the quick line (this checkout's when the build measured has none) and each leader's HUD record by id, to read its road share where its
  // leaderMark has no `quick`.
  const quickRoad=PAY.mark?.quickRoad ?? OWN_PAY.mark.quickRoad, huds=new Map();
  let fallRoad=null, callsDropped=0;
  let sim, c, s, bot;
  const seats=garrisons.flatMap(g=>g.orders).map(([id,type,branch])=>({id,type,branch}));
  function spend() {
    const h=s.hero, keep=h.padPlotId;
    for (let guard=0;guard<400;guard++) {
      const rows=seats.map(r=>{ const p=c.plotById.get(r.id), t=p && c.towerById.get(p.towerId);
        let depth=t ? t.level+(t.starUps?.length ?? 0) : 0;
        if (t?.level===5 && (t.type==='fountain' || t.type==='trap')) depth+=4;
        return {...r,p,t,depth}; }).filter(r=>r.p).sort((a,b)=>a.depth-b.depth);
      let bought=false;
      for (const {id,type,branch,t} of rows) {
        h.padPlotId=id;
        const cmd=!t ? {type:'build',family:type} : t.level===3 && !t.branch ? {type:'branch',branch} : {type:'upgrade'};
        if (!padCommand(c,{...cmd,plotId:id})) { bought=true; break; }
      }
      h.padPlotId=keep;
      if (!bought) break;
    }
  }
  // 3.4.2 --spend=focus (a human proxy, owner's k65 board: four ★30, three ★20, the rest ★5): build and level every open seat like greedy until
  // each is Lv5 (no star before that), then stars by a key = stars + offset of the tower's DPS rank among the Lv5 attack towers
  // (sim.towerInfo(t.id).dps, re-ranked once a wave): the top --focusA (4) offset 0, the next --focusB (3) offset --offB (10), every other
  // tower --offR (25). The lowest key buys; when it cannot be afforded the bot saves for it (no fall-through to cheaper stars).
  const FA=Number(arg.focusA ?? 4), FB=Number(arg.focusB ?? 3), OB=Number(arg.offB ?? 10), OR=Number(arg.offR ?? 25);
  let rank=new Map(), rankedAt=-1;
  function rerank() {
    const rows=s.towers.filter(t=>t.level===5).map(t=>{ const i=sim.towerInfo(t.id); return {id:t.id,dps:i?.dps ?? 0,attack:i?.kind==='attack' ? 1 : 0}; })
      .sort((a,b)=>(b.attack-a.attack) || (b.dps-a.dps));
    rank=new Map(rows.map((r,i)=>[r.id,r.attack ? i : 1e3])); rankedAt=cur;
  }
  // cap (--topUp): buy no star whose key is already at cap.
  function spendFocus(cap=Infinity) {
    const h=s.hero, keep=h.padPlotId;
    for (let guard=0;guard<400;guard++) {
      const rows=seats.map(r=>{ const p=c.plotById.get(r.id), t=p && c.towerById.get(p.towerId);
        return {...r,p,t,depth:t ? t.level+(t.starUps?.length ?? 0) : 0}; }).filter(r=>r.p && r.p.open);
      const low=rows.filter(r=>!r.t || r.t.level<5).sort((a,b)=>a.depth-b.depth);
      let bought=false;
      for (const {id,type,branch,t} of low) {
        h.padPlotId=id;
        const cmd=!t ? {type:'build',family:type} : t.level===3 && !t.branch ? {type:'branch',branch} : {type:'upgrade'};
        if (!padCommand(c,{...cmd,plotId:id})) { bought=true; break; }
      }
      if (!bought && !low.length) {
        if (rankedAt!==cur || rank.size===0) rerank();
        const off=i=>i<FA ? 0 : i<FA+FB ? OB : OR;
        const top=rows.filter(r=>r.t?.level===5).map(r=>{ const i=rank.get(r.t.id) ?? 1e3; return {id:r.id,i,key:(r.t.starUps?.length ?? 0)+off(i)}; })
          .sort((a,b)=>(a.key-b.key) || (a.i-b.i))[0];
        if (top && top.key<cap) { h.padPlotId=top.id; if (!padCommand(c,{type:'upgrade',plotId:top.id})) bought=true; }
      }
      h.padPlotId=keep;
      if (!bought) break;
    }
  }
  const routeLen=id=>c.paths.get(id).length;
  const vFrom=10, armAfter=3;
  let armed=null, quiet=0, vbarn=100, vEnd=null, bearPushes=0;
  const blank=()=>({kill:0,luck:0,clear:0,crate:0,call:0,picked:0,stolen:0,kills:0,spawned:0,leaks:0,bites:0,starsBought:0,felled:0,quick:0,falls:[],crates:0,
    sells:0,builds:0,rebuilds:0});
  let acc=blank(), cur=0;
  // 3.4.3 acorn yardstick (tools/fun-metrics.mjs rows of the same name): where on its road each animal of the wave died, a leak counting as 100.
  const lives=new Map();
  let depths=[];
  // 3.7.0 M0: each tower's dmgDealt and the run's at the last row, for the row's damage by family; the hero's hits since the last row (by the
  // payload's `by`: hit events, and dot events of the embers' fire type); the window each plot's tower was sold in (rebuilds).
  const dealt=new Map(), HERO_BY={log:'log',fire:'fire',ult:'burst',hero:'throw'}, soldIn=new Map();
  let dealtAll=0, hero={};
  // Gates 5 and 6: when each leader on the field came on (sim time), the row's longest leader life, its sim seconds and those with fever on.
  const leaders=new Map();
  let leaderLife=0, playT=0, feverT=0, lastT=0;
  // A new run, or the run loaded from a checkpoint (the harness state it starts again: see the header).
  function begin(save) {
    ({sim,c}=endlessSim(seed,save)); s=sim.state;
    const realCmd=sim.cmd.bind(sim);
    sim.cmd=cmd=>{ if (!calls && cmd?.type==='callWave') { callsDropped++; return {ok:false,reason:'harness'}; } return realCmd(cmd); };
    bot=createBot(sim,{seed,skill});
    if (keepBarn) { s.barn.maxHp=1e9; s.barn.hp=1e9; }
    rank=new Map(); rankedAt=-1;
    armed=null; quiet=0; vbarn=100; vEnd=null; bearPushes=0;
    acc=blank(); cur=0; depths=[]; lives.clear(); huds.clear(); fallRoad=null;
    dealt.clear(); for (const t of s.towers) dealt.set(t.id,t.dmgDealt); dealtAll=s.stats.dmgDealt; hero={}; soldIn.clear();
    leaders.clear(); leaderLife=0; playT=0; feverT=0; lastT=s.t;
  }
  const ended=id=>{ if (leaders.has(id)) { leaderLife=Math.max(leaderLife,s.t-leaders.get(id)); leaders.delete(id); } };
  function damage() {
    const by={};
    let towers=0;
    for (const t of s.towers) {
      const d=t.dmgDealt-(dealt.get(t.id) ?? 0);
      if (d>0) { by[t.type]=(by[t.type] ?? 0)+d; towers+=d; }
      dealt.set(t.id,t.dmgDealt);
    }
    let own=0;
    for (const [k,d] of Object.entries(hero)) if (d>0) { by[k]=d; own+=d; }
    hero={};
    const rest=s.stats.dmgDealt-dealtAll-towers-own;
    dealtAll=s.stats.dmgDealt;
    if (rest>0.5) by.rest=rest;
    for (const k of Object.keys(by)) by[k]=Math.round(by[k]);
    return by;
  }
  // --saveAt: the checkpoint of the wave that has just started, as the game would store it; the run goes on from the parsed file.
  function writeSave(k) {
    const save=sim.save();
    save.run.practice=false;
    const text=JSON.stringify(save), file=resolve(saveDir,`s${seed}-k${k}.json`);
    mkdirSync(saveDir,{recursive:true}); writeFileSync(file,text);
    console.log(`s${seed} k${k} checkpoint written: ${file}`);
    return JSON.parse(text);
  }
  // --topUp: spendFocus buys up to the shape on a wallet refilled to the sim's cap until a pass buys nothing; the wallet pays first, the rest is
  // the top-up. The wave's checkpoint takes the board and the wallet as any purchase does (settleBoard).
  function topUp(key) {
    const held=s.money;
    let cost=0;
    for (let pass=0;pass<1000;pass++) {
      s.money=MAX_MONEY;
      spendFocus(key);
      if (s.money===MAX_MONEY) break;
      cost+=MAX_MONEY-s.money;
    }
    s.money=Math.max(0,held-cost);
    c.settleBoard();
    const added=Math.max(0,cost-held), off=i=>i<FA ? 0 : i<FA+FB ? OB : OR;
    const short=s.towers.filter(t=>t.level===5 && (t.starUps?.length ?? 0)<key-off(rank.get(t.id) ?? 1e3));
    acc.topUp=added;
    console.log(`s${seed} top-up to key ${key}: the board took ${fmt(cost)} (${cost}), the wallet held ${fmt(held)}, topped up ${fmt(added)} (${added}); `+
      `Lv5 stars ${s.towers.filter(t=>t.level===5).map(t=>t.starUps?.length ?? 0).sort((a,b)=>b-a).join(',')}`+
      `${short.length ? `; ${short.length} short of the shape (star cap)` : ''}`);
  }
  const from=fromFor(seed), saved=new Set();
  if (from) {
    const save=JSON.parse(readFileSync(from,'utf8'));
    if (save.run?.seed!==seed) throw Error(`${from} is a seed ${save.run?.seed} run, not seed ${seed}`);
    begin(save);
    // A listed wave that is the one loaded is not written again (the run already starts from it).
    saved.add(s.wave.next-OFFSET);
    console.log(`s${seed} from ${from}: endless wave ${s.wave.next-OFFSET}, wallet ${fmt(s.money)}, ${s.towers.length} towers, barn ${s.barn.hp}/${s.barn.maxHp}`);
    if (topUpKey!==null) topUp(topUpKey);
  } else begin(null);
  const pct=q=>depths.length ? +depths[Math.min(depths.length-1,Math.floor(q*depths.length))].toFixed(1) : null;
  const t0=Date.now(), pots=new Map();
  function board() {
    let dps=0, stars=0, top=null;
    for (const t of s.towers) {
      const info=sim.towerInfo(t.id), n=t.starUps?.length ?? 0;
      dps+=info.dps ?? 0; stars+=n;
      if (t.level===5 && (!top || n>top.n)) top={n,next:info.starCost,max:info.starMax,family:t.branchId};
    }
    return {dps,stars,top};
  }
  function flush(k) {
    if (!k) return;
    if (armed===null && k>=vFrom) { quiet=acc.leaks===0 ? quiet+1 : 0; if (quiet>=armAfter) armed=k+1; }
    const p=pots.get(k), b=board(), spent=s.towers.reduce((n,t)=>n+t.invested,0);
    for (const [id,t] of leaders) if (s.enemies.some(e=>e.id===id)) leaderLife=Math.max(leaderLife,s.t-t); else leaders.delete(id);
    const rec={k,seed,t:+s.t.toFixed(1),...acc,dmg:damage(),pay:acc.kill+acc.clear+acc.crate+acc.call,wallet:s.money,spent,earned:spent+s.money,
      towers:s.towers.length,lv5:s.towers.filter(t=>t.level===5).length,stars:b.stars,topStars:b.top?.n ?? 0,topNext:b.top?.next ?? null,
      topMax:b.top?.max ?? null,topFamily:b.top?.family ?? null,boardDps:Math.round(b.dps),waveHp:p?.hp ?? null,potBounty:p?.bounty ?? null,
      heads:p?.heads ?? null,...(depths.sort((a,b)=>a-b),{depthP50:pct(0.5),depthP90:pct(0.9),
      farPct:depths.length ? +(100*depths.filter(d=>d>=50).length/depths.length).toFixed(1) : null,hpPerAcorn:p && spent ? +(p.hp/spent).toFixed(3) : null}),dist:s.towers.filter(t=>t.level===5).map(t=>t.starUps?.length ?? 0).sort((a,b)=>b-a).join(','),ratio:p ? +(b.dps*60/p.hp).toFixed(4) : null,field:s.enemies.length,marks:s.endless?.marks ?? 0,armed,vbarn:+vbarn.toFixed(1),vEnd,bearPushes,
      leaderLife:+leaderLife.toFixed(1),playT:+playT.toFixed(1),feverT:+feverT.toFixed(1),
      ...(s.phase==='lost' && {lost:true}),sec:+((Date.now()-t0)/1000).toFixed(1)};
    appendFileSync(out,JSON.stringify(rec)+'\n');
    if (k<=3 || k%10===0) console.log(`s${seed} k${k} pay ${fmt(rec.pay)} picked ${fmt(acc.picked)} wallet ${fmt(s.money)} spent ${fmt(spent)} `+
      `stars ${b.stars} top★${rec.topStars} next★${fmt(rec.topNext)} R ${rec.ratio?.toFixed(2)} leaks ${acc.leaks} d50 ${rec.depthP50} d90 ${rec.depthP90} far ${rec.farPct}% hp/acorn ${rec.hpPerAcorn} marks ${rec.marks} [${rec.sec}s]`);
    acc=blank(); depths=[]; leaderLife=0; playT=0; feverT=0;
  }
  const PAUSED=new Set(['perk','lost','victory','chapterClear']), ticksPer=Math.round(dt*60);
  let done=false;
  while (!done) {
    // focus: the good bot buys stars itself out of a saved wallet (bot.js starJob) and would spread them, so it ticks with the wallet hidden
    // (whatever it takes back by selling an idle tower is kept); every purchase is spendFocus's.
    if (spendMode==='focus') { const held=s.money; s.money=0; bot.tick(dt); s.money+=held; } else bot.tick(dt);
    if (spendMode==='greedy') spend();
    else if (spendMode==='focus') spendFocus();
    if (keepBarn) {
      s.barn.hp=s.barn.maxHp;
      // 3.6.0: a bear that reaches the barn bites ENDLESS_PAY.bearBite and the run goes on: its leak bites the virtual barn like any other.
      if (!PAY.bearBite) for (const e of s.enemies) if (e.type==='bear' && routeLen(e.pathId)-e.d<4) {
        e.d=Math.max(0,e.d-40); bearPushes++; if (armed!==null && cur>=armed) { vbarn=0; vEnd??=cur; }
      }
    }
    let load=null;
    for (let i=0;i<ticksPer && !done && !load;i++) {
      if (openCards && s.phase==='wave' && s.perks.pending>0 && !s.perks.offer) sim.cmd({type:'openPerks'});
      sim.step(1/60);
      if (s.t>lastT) { playT+=s.t-lastT; if (s.fever.t>0) feverT+=s.t-lastT; }
      lastT=s.t;
      events: for (const e of sim.drainEvents()) {
        // The wave the board stands at (a wave's start emits zoneEnter and festival before its own waveStart).
        if (logTypes.has(e.type) && e.type!=='waveStart') console.log(`s${seed} k${s.wave.latest-OFFSET} ${e.type} ${JSON.stringify({...e,type:undefined})}`);
        switch (e.type) {
          case 'waveStart': {
            flush(cur); cur=e.globalIndex-OFFSET;
            if (logTypes.has('waveStart')) console.log(`s${seed} k${cur} waveStart`);
            if (logTypes.has('omen')) console.log(`s${seed} k${cur} omen ${omenFx(c,e.globalIndex)?.id ?? '-'}`);
            // 3.4.2 --stopAfter=N: end the run N waves after the virtual barn fell (the sweep only needs where it fell).
            const end=cur>maxWave || (arg.stopAfter!==undefined && vEnd!==null && cur>vEnd+Number(arg.stopAfter));
            // --saveAt: the rest of this tick's events belong to the run left behind; the loaded run replays the wave.
            if (saveAt.has(cur) && !saved.has(cur)) { saved.add(cur); const save=writeSave(cur); if (!end) { load=save; break events; } }
            if (end) done=true; else pots.set(cur,potential(c,cur));
            if (spendMode==='wave') spend();
            break;
          }
          case 'kill': if (e.boss && !e.decoy) { fallRoad=huds.get(e.id)?.road ?? null; huds.delete(e.id); }
            ended(e.id);
            if (lives.has(e.id)) { const en=lives.get(e.id); depths.push(100*Math.min(1,en.d/routeLen(en.pathId))); lives.delete(e.id); }
            if (!e.decoy) { acc.kills++; acc.kill+=e.value;
            if (e.boss && armed!==null && cur>=armed && vbarn>0) vbarn=Math.min(100,vbarn+K.ENDLESS.heal); } break;
          case 'jackpot': if (e.tier!=='toad') acc.luck+=e.amount; break;
          case 'crateRoll': acc.crate+=e.prizes.filter(p=>p.kind==='acorns').reduce((n,p)=>n+p.amount,0); break;
          case 'crateDrop': acc.crates++; break;
          case 'waveClear': acc.clear+=e.bonus; break;
          case 'callEarly': acc.call+=e.bonus; break;
          case 'coinPick': acc.picked+=e.value; break;
          case 'coinSteal': acc.stolen+=e.value; break;
          case 'leaderMark': acc.felled++; if (e.quick ?? (fallRoad!==null && fallRoad>quickRoad)) acc.quick++;
            if (fallRoad!==null) acc.falls.push(+fallRoad.toFixed(3));
            fallRoad=null; break;
          case 'spawn': { if (e.boss) { const hud=s.bosses.find(b=>b.id===e.id); if (hud) huds.set(e.id,hud); }
            if (e.boss && !e.decoy) leaders.set(e.id,s.t);
            acc.spawned++; const en=e.boss || e.decoy || e.enemy==='toad' ? null : s.enemies.find(x=>x.id===e.id); if (en) lives.set(e.id,en); break; }
          case 'leak': if (lives.delete(e.id)) depths.push(100); acc.leaks++; acc.bites+=e.bite;
            if (armed!==null && cur>=armed && vbarn>0) { vbarn=Math.max(0,vbarn-e.bite); if (!vbarn) vEnd??=cur; } break;
          case 'bossLeak': ended(e.id); break;
          case 'starRoll': acc.starsBought++; sim.acknowledgeStar(e.receipt); break;
          case 'hit': if (HERO_BY[e.by]) hero[HERO_BY[e.by]]=(hero[HERO_BY[e.by]] ?? 0)+e.dmg; break;
          case 'dot': if (e.dtype==='fire') hero.fire=(hero.fire ?? 0)+e.dmg; break;
          case 'sell': acc.sells++; soldIn.set(e.plotId,windowOf(cur)); break;
          case 'build': acc.builds++; if (soldIn.has(e.plotId) && soldIn.get(e.plotId)===windowOf(cur)) acc.rebuilds++; soldIn.delete(e.plotId); break;
          case 'lost': console.log(`s${seed} LOST at k${cur}`); done=true; break;
        }
      }
      if (PAUSED.has(s.phase)) break;
    }
    if (load) { begin(load); continue; }
    if (s.phase==='lost') { done=true; flush(cur); }
  }
  console.log(`s${seed} done in ${((Date.now()-t0)/1000).toFixed(0)} s; calls dropped ${callsDropped}, bears walked back ${bearPushes}; ${out}`);
  return out;
}

// The summary of recorded runs: per seed, at each --at wave, that wave's payout and pick-up, the pick-up averaged over k-4..k+5 (the spec's
// "per-wave income": a lap replays light and heavy stage waves), the wallet, all acorns earned so far, the most-starred tower and its next star;
// then the first wave that paid 1억 on its own, and the checks of the 3.4.0 spec.
// A file may be gzipped (.gz: the 3.6.0 baseline's rows, tools/endless-baseline-360/s<seed>.jsonl.gz).
const readRows=f=>(f.endsWith('.gz') ? gunzipSync(readFileSync(f)).toString('utf8') : readFileSync(f,'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse);
// The seeds whose process failed (an uncaught error exits 1): the parent fills it before the summary, which never passes such a run.
const failedSeeds=new Map();
// The last wave a whole run reaches: --waves; with --summary and no --waves, the baseline's (null: not known, not checked).
function wavesWanted() {
  if (arg.waves!==undefined) return maxWave;
  if (!arg.summary) return maxWave;
  if (!arg.baseline) return null;
  const was=argsOf(JSON.parse(readFileSync(resolve(arg.baseline),'utf8')).args);
  return was.waves===undefined ? 250 : Number(was.waves);
}
// Whole: the run reached the last wave, its real barn fell (a lost row), or --stopAfter ended it that many waves after the virtual barn fell.
// Anything else stopped early (a crash, or a cut file) and is never read as a pass: its fall would come from the rows it wrote before it stopped.
function wholeRun(rows,waves) {
  const last=rows.at(-1).k, vEnd=rows.find(r=>r.vEnd)?.vEnd ?? null;
  return waves===null || last>=waves || rows.some(r=>r.lost) || (arg.stopAfter!==undefined && vEnd!==null && last>=vEnd+Number(arg.stopAfter));
}
// Gate 5's leader line: no leader lives more than this while the virtual barn stands. Gate 6's fever line: a deep run (one started from a
// checkpoint) has fever on at most this share of its time.
const LEADER_MAX=150, FEVER_MAX=30;
function summary(files) {
  // A seed whose process failed before it opened its file has none.
  const runs=files.map(f=>{ try { return readRows(f); } catch (error) { if (error.code==='ENOENT') return []; throw error; } });
  const checks=[], hunt={falls:[],quick:[0,0],early:[0,0],fever:[0,0]}, seeds=[], waves=wavesWanted(), newChecks=[];
  for (const [seed,code] of failedSeeds) newChecks.push([`seed ${seed}: its process failed (${code}, the error above), so its run is not whole`,false]);
  for (const [i,rows] of runs.entries()) {
    if (!rows.length) { newChecks.push([`${relative(process.cwd(),resolve(files[i]))} has no rows`,false]); continue; }
    const by=new Map(rows.map(r=>[r.k,r])), seed=rows[0].seed;
    const avg=k=>{ let sum=0,n=0; for (let j=k-4;j<=k+5;j++) { const q=by.get(j); if (q) { sum+=q.picked; n++; } } return n ? sum/n : null; };
    const lost=rows.find(r=>r.lost)?.k ?? null;
    console.log(`\nseed ${seed} (${rows[0].k>1 ? 'from wave '+rows[0].k+', ' : ''}last wave ${rows.at(-1).k}${lost ? ', the barn fell' : ''}`+
      `${rows.some(r=>r.vEnd) ? ', virtual barn fell at '+rows.find(r=>r.vEnd).vEnd : ', virtual barn held'})`);
    console.log(['k','paid','picked','picked±5','wallet','earned','top★','next★','R','leaks'].join('\t'));
    for (const k of at) { const r=by.get(k); if (!r) continue;
      console.log([k,fmt(r.pay),fmt(r.picked),fmt(avg(k)),fmt(r.wallet),fmt(r.earned),r.topStars,fmt(r.topNext),r.ratio?.toFixed(2),r.leaks].join('\t')); }
    const first=rows.find(r=>r.pay>=OKU || r.picked>=OKU), wallet=rows.find(r=>r.wallet>=OKU), earned=rows.find(r=>r.earned>=OKU);
    const maxStars=Math.max(0,...rows.map(r=>r.topStars));
    console.log(`first wave paying 1억: ${first ? 'k'+first.k : 'none to k'+rows.at(-1).k} · wallet 1억: ${wallet ? 'k'+wallet.k : 'none'} · `+
      `1억 earned in all: ${earned ? 'k'+earned.k : 'none'} · most stars on a tower: ${maxStars}`);
    // A pay band is read only while the board still holds (3.4.2: the forest now wins, often before k200; --model prices the waves past it).
    const fell=rows.find(r=>r.vEnd)?.vEnd ?? Infinity, bite=rows.find(r=>r.k>30 && r.leaks>0);
    console.log(`first leak after k30: ${bite ? 'k'+bite.k : 'none'} · virtual barn fell: ${fell<Infinity ? 'k'+fell : 'held'}`);
    const whole=wholeRun(rows,waves);
    if (!whole) newChecks.push([`seed ${seed} stopped at k${rows.at(-1).k}, before k${waves}, with no lost row (a crash or a cut file): not a whole run`,false]);
    // Gates 5 and 6: the longest leader life while the virtual barn stood and over the whole run, and the share of the run's time with fever on
    // (rows from before M0's last columns have neither).
    const timed=rows.some(r=>r.leaderLife!==undefined);
    const longest=list=>list.reduce((m,r)=>(r.leaderLife ?? 0)>(m?.leaderLife ?? -1) ? r : m,null);
    const held=timed ? longest(rows.filter(r=>r.k<fell)) : null, ever=timed ? longest(rows) : null;
    const fever=[rows.reduce((n,r)=>n+(r.feverT ?? 0),0),rows.reduce((n,r)=>n+(r.playT ?? 0),0)];
    if (timed) {
      hunt.fever[0]+=fever[0]; hunt.fever[1]+=fever[1];
      console.log(`longest leader life: ${held ? `${held.leaderLife} s (k${held.k})` : '-'} while the virtual barn stood, ${ever.leaderLife} s (k${ever.k}) in all · `+
        `fever on ${fever[1] ? (100*fever[0]/fever[1]).toFixed(1) : '-'}% of ${(fever[1]/60).toFixed(1)} min`);
      newChecks.push([`seed ${seed} no leader lives more than ${LEADER_MAX} s while the virtual barn stands (longest ${held?.leaderLife ?? 0} s)`,(held?.leaderLife ?? 0)<=LEADER_MAX]);
      const share=fever[1] ? 100*fever[0]/fever[1] : 0;
      if (rows[0].k>1) newChecks.push([`seed ${seed} fever on at most ${FEVER_MAX}% of the time from k${rows[0].k} (${share.toFixed(1)}%)`,share<=FEVER_MAX]);
    }
    // 3.6.0 빠른 사냥: the share of the leaders that left a mark that fell quick, by lap and over the calibration windows; the marks held.
    const share=(lo,hi)=>{ let f=0,q=0; for (const r of rows) if (r.k>=lo && r.k<=hi) { f+=r.felled ?? 0; q+=r.quick ?? 0; } return f ? `${q}/${f} ${(100*q/f).toFixed(0)}%` : '-'; };
    const laps=[[25,48]]; for (let lo=49;lo<=rows.at(-1).k;lo+=48) laps.push([lo,lo+47]);
    console.log(`quick falls: ${laps.map(([lo,hi])=>`k${lo}-${hi} ${share(lo,hi)}`).join(' · ')} · k49-120 ${share(49,120)} · k25-72 ${share(25,72)}`);
    console.log(`marks held: ${[50,100,120].map(k=>`k${k} ${by.get(k)?.marks ?? '-'}`).join(' · ')}`);
    for (const r of rows) {
      if (r.k>=49 && r.k<=120) { hunt.quick[0]+=r.quick ?? 0; hunt.quick[1]+=r.felled ?? 0; }
      if (r.k>=25 && r.k<=72) { hunt.early[0]+=r.quick ?? 0; hunt.early[1]+=r.felled ?? 0; }
    }
    hunt.falls.push(fell<Infinity ? fell : 'held');
    // 3.7.0 M0: what the baseline keeps and compares (crate counts are recorded from M0 on; older rows have none).
    const counted=rows.some(r=>r.crates!==undefined);
    if (counted) console.log(`crates dropped: ${rows.reduce((n,r)=>n+(r.crates ?? 0),0)} (k${rows[0].k}-${rows.at(-1).k})`);
    let q=0, f=0;
    for (const r of rows) if (r.k>=49 && r.k<=120) { q+=r.quick ?? 0; f+=r.felled ?? 0; }
    seeds.push({seed,firstK:rows[0].k,lastK:rows.at(-1).k,fall:fell<Infinity ? fell : null,lost,whole,quick:[q,f],firstLeak:bite?.k ?? null,
      leaderLife:timed ? {held:held?.leaderLife ?? 0,all:ever.leaderLife} : null,fever:timed ? fever : null,
      crateWaves:counted ? rows.filter(r=>r.crates).map(r=>[r.k,r.crates]) : null,rows});
    const band=(k,lo,hi)=>{ const v=avg(k); if (v!==null && k+5<fell) checks.push([`seed ${seed} k${k} ${fmt(v)} within ${fmt(lo)}-${fmt(hi)}`,v>=lo && v<=hi]); };
    band(120,15e4,45e4); band(200,150e4,500e4);
    checks.push([`seed ${seed} no wave pays 1억 before k250`,!first || first.k>=250]);
    checks.push([`seed ${seed} no tower above 256 stars`,maxStars<=256]);
  }
  // 3.6.0 빠른 사냥 over every seed: the quick share of the calibration windows and where each run fell.
  if (runs.length>1) {
    const pct=([q,f])=>f ? `${q}/${f} ${(100*q/f).toFixed(0)}%` : '-';
    console.log(`\nall seeds: quick falls k49-120 ${pct(hunt.quick)} · k25-72 ${pct(hunt.early)} · virtual barn fell ${hunt.falls.join(', ')}`+
      `${hunt.fever[1] ? ` · fever on ${(100*hunt.fever[0]/hunt.fever[1]).toFixed(1)}% of the time` : ''}`);
  }
  if (checks.length) {
    console.log('\n3.4.0 checks (data/endless-pay.js):');
    for (const [line,ok] of checks) console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${line}`);
    if (checks.some(([,ok])=>!ok)) process.exitCode=1;
  }
  if (newChecks.length) {
    console.log('\n3.7.0 checks (whole runs; gate 5\'s leader line; gate 6\'s fever line, for a run from a checkpoint):');
    for (const [line,ok] of newChecks) console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${line}`);
    if (newChecks.some(([,ok])=>!ok)) process.exitCode=1;
  }
  if (arg.writeBaseline) writeBaseline(resolve(arg.writeBaseline),seeds);
  if (arg.baseline) compareBaseline(resolve(arg.baseline),seeds);
}

// 3.7.0 M0, the endless band (docs/SEQUEL.md §8): the fall of each seed's virtual barn within [base-3, base+12], the quick share of k49-120
// over every seed at D's 42% ±5, and no more than 1.1 times the baseline's crates; per seed the first leak after k30 no earlier than base-3
// (docs/SEQUEL.md §8). A seed whose run is not whole misses.
const FALL_BAND=[-3,12], QUICK_BAND={target:42,tol:5}, CRATE_MUL=1.1, LEAK_BAND=-3;
// --band=median (M1 verify D8): the run's median fall within [median(base)+lo, median(base)+hi], and at most `held` of the seeds holding to the end.
const MEDIAN_BAND={lo:-3,hi:12,held:0.25};
const median=list=>{ const a=[...list].sort((x,y)=>x-y), n=a.length; return !n ? null : n%2 ? a[(n-1)/2] : (a[n/2-1]+a[n/2])/2; };
// The settings a baseline and the run compared with it must share.
const SAME=['waves','spend','openCards','calls','keepBarn','dt','focusA','focusB','offB','offR','skill'];
const argsOf=list=>Object.fromEntries(list.map(a=>{ const [k,...v]=a.replace(/^--/,'').split('='); return [k,v.length ? v.join('=') : '1']; }));
// A virtual barn that held is read as falling the wave after the run's last, so a forest that got easier misses the band's top.
const fallOf=r=>r.fall ?? r.lastK+1;
// No leak after k30 reads the same way.
const leakOf=r=>r.firstLeak ?? r.lastK+1;
const feverPct=f=>f && f[1] ? +(100*f[0]/f[1]).toFixed(1) : null;
const cratesIn=(waves,lo,hi)=>(waves ?? []).reduce((n,[k,c])=>n+(k>=lo && k<=hi ? c : 0),0);
const pctOf=([q,f])=>f ? 100*q/f : null;
// The zone columns (docs/SEQUEL.md §8: rebuilds and the damage share in and out of each zone; crates per 24 waves), over every seed: k1-24, then each 24-wave window the runs reached, with the zone the year math
// puts there: the waves each seed played in it, the rebuilds and crates per seed and in all, and the damage share by family (the hero's own
// hits and `rest` beside the tower families) in the window and over every other wave the runs played.
const shares=by=>{ const total=Object.values(by).reduce((a,b)=>a+b,0);
  return Object.fromEntries(Object.entries(by).filter(([,d])=>d>0).sort((a,b)=>b[1]-a[1]).map(([k,d])=>[k,+(100*d/total).toFixed(1)])); };
function zoneColumns(seeds) {
  const sums=new Map(), all={}, add=(by,dmg)=>{ for (const [k,d] of Object.entries(dmg ?? {})) by[k]=(by[k] ?? 0)+d; };
  const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
  for (const {seed,rows} of seeds) for (const r of rows) {
    const w=windowOf(r.k);
    if (!sums.has(w)) sums.set(w,{dmg:{},waves:{},rebuilds:{},crates:{}});
    const z=sums.get(w);
    add(z.dmg,r.dmg); add(all,r.dmg);
    z.waves[seed]=(z.waves[seed] ?? 0)+1;
    z.rebuilds[seed]=(z.rebuilds[seed] ?? 0)+(r.rebuilds ?? 0);
    z.crates[seed]=(z.crates[seed] ?? 0)+(r.crates ?? 0);
  }
  return [...sums].sort((a,b)=>a[0]-b[0]).map(([w,z])=>{
    const out=Object.fromEntries(Object.entries(all).map(([k,d])=>[k,d-(z.dmg[k] ?? 0)]));
    return {...zoneOf(w),waves:z.waves,rebuilds:{all:sum(z.rebuilds),...z.rebuilds},crates:{all:sum(z.crates),...z.crates},
      damageIn:shares(z.dmg),damageOut:shares(out)};
  });
}
function buildOf(src) {
  const git=(...a)=>execFileSync('git',['-C',src,...a],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
  let rev=null;
  try { rev=git('rev-parse','--short','HEAD')+(git('status','--porcelain','--','.') ? '-dirty' : ''); } catch { /* not a checkout */ }
  let version=null;
  try { version=JSON.parse(readFileSync(resolve(src,'../package.json'),'utf8')).version; } catch { /* none */ }
  return {version,rev};
}
function writeBaseline(file,seeds) {
  const broken=[...failedSeeds.keys(),...seeds.filter(s=>!s.whole).map(s=>s.seed)];
  if (broken.length) { console.log(`\nno baseline written: seeds ${broken.join(', ')} did not run whole`); process.exitCode=1; return; }
  const quick=seeds.reduce((a,s)=>[a[0]+s.quick[0],a[1]+s.quick[1]],[0,0]);
  const fever=seeds.every(s=>s.fever) ? seeds.reduce((a,s)=>[a[0]+s.fever[0],a[1]+s.fever[1]],[0,0]) : null;
  const base={note:'tools/endless-econ.mjs --writeBaseline; compared by --baseline (docs/SEQUEL.md §8, the endless band)',...buildOf(SRC),
    // --src is the version and rev above (a checkout's path is no setting).
    args:process.argv.slice(2).filter(a=>!/^--(writeBaseline|baseline|out|quiet|summary|src)(=|$)/.test(a)),
    seeds:Object.fromEntries(seeds.map(s=>[s.seed,{firstK:s.firstK,lastK:s.lastK,fall:s.fall,lost:s.lost,quick:s.quick,
      quickShare:pctOf(s.quick)===null ? null : +pctOf(s.quick).toFixed(1),firstLeak:s.firstLeak,leaderLife:s.leaderLife,
      fever:s.fever ? {on:+s.fever[0].toFixed(1),play:+s.fever[1].toFixed(1),share:feverPct(s.fever)} : null,
      crates:s.crateWaves ? cratesIn(s.crateWaves,s.firstK,s.lastK) : null,crateWaves:s.crateWaves}])),
    quick:{felled:quick[1],quick:quick[0],share:+(pctOf(quick) ?? 0).toFixed(1)},
    fever:fever ? {on:+fever[0].toFixed(1),play:+fever[1].toFixed(1),share:feverPct(fever)} : null,
    zones:zoneColumns(seeds)};
  mkdirSync(dirname(file),{recursive:true});
  writeFileSync(file,JSON.stringify(base,null,1)+'\n');
  console.log(`\nbaseline written: ${file} (${base.version ?? '?'} ${base.rev ?? '?'}, seeds ${seeds.map(s=>s.seed).join(',')})`);
}
function compareBaseline(file,seeds) {
  const base=JSON.parse(readFileSync(file,'utf8')), misses=[], byMedian=arg.band==='median';
  if (arg.band!==undefined && !['seed','median'].includes(arg.band)) throw Error('--band takes seed (per seed, the default) or median');
  const falls=[];
  console.log(`\nbaseline ${relative(process.cwd(),file)}: ${base.version ?? '?'} ${base.rev ?? '?'}, ${base.args.join(' ')}`);
  const was=argsOf(base.args), now=argsOf(process.argv.slice(2));
  for (const key of SAME) if (was[key]!==now[key]) console.log(`  note: --${key} is ${now[key] ?? 'unset'} here and ${was[key] ?? 'unset'} in the baseline`);
  const head=['seed','fall base','band','fall now','','leak base','leak now','','quick base','quick now','crates base','crates now','leader s','fever %','waves'];
  const table=[];
  let crateBase=0, crateNow=0, crateOk=true;
  const ids=[...new Set([...Object.keys(base.seeds).map(Number),...seeds.map(s=>s.seed)])].sort((a,b)=>a-b);
  for (const id of ids) {
    const b=base.seeds[id], r=seeds.find(s=>s.seed===id);
    const failed=failedSeeds.has(id) || (r && !r.whole);
    if (!b || !r || failed) {
      table.push([id,b ? fallOf(b) : '-','',r ? fallOf(r) : '-','MISS','','','','','','','','','',!b ? 'not in the baseline' : !r ? 'not in this run' : `not whole (stopped at k${r.lastK})`]);
      misses.push(`seed ${id} ${!b ? 'has no baseline' : !r ? 'did not run' : 'did not run whole'}`); continue;
    }
    const bf=fallOf(b), rf=fallOf(r), lo=bf+FALL_BAND[0], hi=bf+FALL_BAND[1], ok=rf>=lo && rf<=hi;
    // --band=median: the seed's own band is a report line (`out`), the median below is judged.
    if (!ok && !byMedian) misses.push(`seed ${id} fell at ${rf} outside [${lo}, ${hi}]`);
    falls.push({base:bf,run:rf,held:r.fall===null});
    // An older baseline keeps no first leak: shown, not compared.
    const bl=b.firstLeak===undefined ? null : leakOf(b), rl=leakOf(r), leakOk=bl===null || rl>=bl+LEAK_BAND;
    if (!leakOk) misses.push(`seed ${id} first leaked at k${rl}, before k${bl+LEAK_BAND}`);
    const from=Math.max(b.firstK,r.firstK), to=Math.min(b.lastK,r.lastK);
    const cb=cratesIn(b.crateWaves,from,to), cn=r.crateWaves ? cratesIn(r.crateWaves,from,to) : null;
    if (cn===null || !b.crateWaves) crateOk=false; else { crateBase+=cb; crateNow+=cn; }
    const q=([n,d])=>d ? `${(100*n/d).toFixed(0)}%` : '-';
    const pair=(x,y)=>`${x ?? '-'}/${y ?? '-'}`;
    table.push([id,b.fall===null ? `held(${bf})` : bf,`${lo}-${hi}`,r.fall===null ? `held(${rf})` : rf,ok ? 'ok' : byMedian ? 'out' : 'MISS',
      bl===null ? 'n/a' : b.firstLeak===null ? `none(${bl})` : bl,r.firstLeak===null ? `none(${rl})` : rl,bl===null ? '' : leakOk ? 'ok' : 'MISS',q(b.quick),q(r.quick),
      b.crateWaves ? cb : 'n/a',cn ?? 'n/a',pair(b.leaderLife?.held,r.leaderLife?.held),pair(b.fever?.share,feverPct(r.fever)),`k${from}-${to}`]);
  }
  const widths=head.map((h,i)=>Math.max(h.length,...table.map(row=>String(row[i]).length)));
  const line=row=>'  '+row.map((v,i)=>String(v).padStart(widths[i])).join('  ');
  console.log(line(head));
  for (const row of table) console.log(line(row));
  if (byMedian) {
    // Over the seeds both ran whole (a seed that did not is already a miss above).
    const bm=median(falls.map(f=>f.base)), rm=median(falls.map(f=>f.run)), held=falls.filter(f=>f.held).length;
    const most=Math.floor(MEDIAN_BAND.held*falls.length), lo=bm===null ? null : bm+MEDIAN_BAND.lo, hi=bm===null ? null : bm+MEDIAN_BAND.hi;
    const medOk=rm!==null && rm>=lo && rm<=hi, heldOk=held<=most;
    if (!medOk) misses.push(rm===null ? 'no fall to take the median of' : `median fall ${rm} outside [${lo}, ${hi}]`);
    if (!heldOk) misses.push(`${held} of ${falls.length} seeds held to the end, more than ${most}`);
    console.log(`  fall by the median (--band=median), ${falls.length} seeds: baseline ${bm ?? '-'}, run ${rm ?? '-'}, band ${lo ?? '-'}-${hi ?? '-'} ${medOk ? 'ok' : 'MISS'}; `+
      `held to the end ${held} of ${falls.length} (at most ${most}) ${heldOk ? 'ok' : 'MISS'}; the per-seed bands above are report lines`);
  }
  const quick=seeds.reduce((a,s)=>[a[0]+s.quick[0],a[1]+s.quick[1]],[0,0]), share=pctOf(quick);
  const quickOk=share!==null && Math.abs(share-QUICK_BAND.target)<=QUICK_BAND.tol;
  if (!quickOk) misses.push(`quick share ${share===null ? 'n/a' : share.toFixed(1)+'%'} outside ${QUICK_BAND.target}% ±${QUICK_BAND.tol}`);
  console.log(`  quick share k49-120, all seeds: ${quick[0]}/${quick[1]} ${share===null ? 'n/a' : share.toFixed(1)+'%'} (baseline ${base.quick.share}%), `+
    `band ${QUICK_BAND.target-QUICK_BAND.tol}-${QUICK_BAND.target+QUICK_BAND.tol}% ${quickOk ? 'ok' : 'MISS'}`);
  const cratesOk=crateOk && crateNow<=CRATE_MUL*crateBase;
  if (!cratesOk) misses.push(crateOk ? `crates ${crateNow} above ${CRATE_MUL}x the baseline's ${crateBase}` : 'crate counts missing (a run or baseline recorded before M0)');
  console.log(`  crates, all seeds over the waves both ran: ${crateOk ? crateNow : 'n/a'} (baseline ${crateOk ? crateBase : 'n/a'}, at most ${crateOk ? Math.floor(CRATE_MUL*crateBase) : 'n/a'}) ${cratesOk ? 'ok' : 'MISS'}`);
  const fever=seeds.every(s=>s.fever) ? seeds.reduce((a,s)=>[a[0]+s.fever[0],a[1]+s.fever[1]],[0,0]) : null;
  console.log(`  leader s: the longest leader life while the virtual barn stood, baseline/run (the line: ${LEADER_MAX} s at most, in the 3.7.0 checks above); `+
    `fever %: the share of the run's time with fever on, baseline/run; all seeds ${base.fever?.share ?? '-'}/${feverPct(fever) ?? '-'}%`);
  // The zone columns, baseline then run, and the M1 pine line under them.
  if (base.zones) {
    const zones=zoneColumns(seeds), pair=(a,b)=>`${a ?? '-'}/${b ?? '-'}`;
    console.log('  zones, baseline/run: rebuilds, crates, fire+cannon share in the window (out of it), top families in the window');
    for (const b of base.zones) {
      const r=zones.find(z=>z.from===b.from), fc=d=>d ? +((d.fire ?? 0)+(d.cannon ?? 0)).toFixed(1) : null;
      const top=Object.keys(b.damageIn).slice(0,3).map(k=>`${k} ${pair(b.damageIn[k],r?.damageIn[k] ?? 0)}`).join(', ');
      console.log(`    ${`k${b.from}-${b.to}`.padEnd(9)} ${(b.zone ?? '-').padEnd(8)} rebuilds ${pair(b.rebuilds.all,r?.rebuilds.all)}  crates ${pair(b.crates.all,r?.crates.all)}  `+
        `fire+cannon ${pair(fc(b.damageIn),fc(r?.damageIn))}% (${pair(fc(b.damageOut),fc(r?.damageOut))}%)  ${top}`);
    }
  }
  // 3.7.0 M1 the pine line (M1-build.md gate 5, redefined by M1's verify D6): resin doubles a fire's burn, so the zone leans on fire and cannon at
  // least as much as 3.6.0 did in the same waves (the share over every seed in k25-48 against the baseline's); the rebuilds are reported.
  {
    const zones=zoneColumns(seeds), fc=d=>d ? (d.fire ?? 0)+(d.cannon ?? 0) : null, first=z=>z.zone==='pine' && z.year===1;
    const pine=zones.find(first), was=fc(base.zones?.find(first)?.damageIn), now=fc(pine?.damageIn), ok=now!==null && was!==null && now>=was;
    if (!ok) misses.push(`pine fire+cannon ${now===null ? 'n/a' : now.toFixed(1)+'%'} under the baseline's ${was===null ? 'n/a' : was.toFixed(1)+'%'} in k25-48`);
    console.log(`  pine k25-48: fire+cannon ${now?.toFixed(1) ?? '-'}% (baseline ${was?.toFixed(1) ?? '-'}%, at least that) ${ok ? 'ok' : 'MISS'}; `+
      `rebuilds per seed (skill ${arg.skill ?? 'good'}, reported) ${seeds.map(({seed})=>`s${seed} ${pine?.rebuilds[seed] ?? 0}`).join(', ')}`);
  }
  console.log(misses.length ? `baseline: ${misses.length} miss${misses.length===1 ? '' : 'es'}: ${misses.join('; ')}` : 'baseline: every line within its band');
  if (misses.length) process.exitCode=1;
}

// --model: no bot. MU × the bounty of every animal killed once (the bot measured 1.35-1.5 times that: lucky kills and wave modifiers), plus the
// clear bonus, for every endless wave; and where a wave would first pay 1억.
async function model() {
  const {endlessSim,potential}=await load(), MU=Number(arg.mu ?? 1.4);
  const {c}=endlessSim(1), rows=[];
  for (let k=1;k<=maxWave;k++) { const p=potential(c,k); rows.push({k,income:MU*p.bounty+p.clear,hp:p.hp,heads:p.heads}); }
  const smooth=k=>{ const w=rows.slice(Math.max(0,k-6),k+5); return w.reduce((n,r)=>n+r.income,0)/w.length; };
  console.log(`model: MU ${MU} × every kill's bounty + clear bonus (src ${SRC})`);
  console.log(['k','income','±5','heads','forest HP'].join('\t'));
  for (const k of at) if (rows[k-1]) console.log([k,fmt(rows[k-1].income),fmt(smooth(k)),rows[k-1].heads,fmt(rows[k-1].hp)].join('\t'));
  const first=rows.find(r=>r.income>=OKU);
  console.log(`first wave paying 1억: ${first ? 'k'+first.k : 'none to k'+maxWave}`);
}

if (arg.model) await model();
else if (arg.summary) summary(arg.summary.split(','));
else {
  // --from alone plays the save's own seed.
  const own=arg.from && !arg.seeds && !arg.seed && !arg.from.includes('{seed}') ? String(JSON.parse(readFileSync(fromFor(0),'utf8')).run.seed) : null;
  const seeds=seedList(arg.seeds ?? arg.seed ?? own ?? '1');
  if (seeds.length===1) { const out=await play(seeds[0]); if (!arg.quiet) summary([out]); }
  else {
    // One process per seed (250 waves take about three and a half minutes each), then one summary. AG_WORKERS caps how many run at once.
    const self=fileURLToPath(import.meta.url), pass=process.argv.slice(2).filter(a=>!/^--(seeds?|out)=/.test(a));
    // A child runs --quiet (no summary, so no check sets its exit code): anything but 0 is a failure (Node exits 1 on an uncaught error). The
    // other seeds still run and the summary still prints, but it marks the seed failed and the command exits 1.
    const one=seed=>new Promise(done=>{
      const out=outOf(seed,true), child=spawn(process.execPath,[self,`--seed=${seed}`,`--out=${out}`,'--quiet',...pass],{stdio:['ignore','inherit','inherit']});
      child.on('error',error=>{ failedSeeds.set(seed,error.message); done(out); });
      child.on('exit',(code,signal)=>{ if (code!==0) failedSeeds.set(seed,signal ? `signal ${signal}` : `exit ${code}`); done(out); });
    });
    const files=[], queue=[...seeds.keys()];
    await Promise.all(Array.from({length:Math.min(seeds.length,Number(process.env.AG_WORKERS) || seeds.length)},async()=>{
      while (queue.length) { const i=queue.shift(); files[i]=await one(seeds[i]); }
    }));
    summary(files);
  }
}
