import {CHAPTERS} from '../data/chapters.js';
import {BURROW_GROWTH,burrowLevel,levelStartsAt} from '../data/burrows.js';
import {LEVEL_LINES} from '../data/burrow-looks.js';
import {HIGH_GROUND,RALLY,SKILL_CHAPTER} from '../data/constants.js';
import {ENEMIES,PLATED,TIERS,TRANSFORMS,platedShare,tierOf,tierName,withTransform} from '../data/enemies.js';
import {MAP} from '../data/map.js';
import {ROAD_SIDES} from '../data/road-cues.js';
import {CLEARINGS,FOREST,LOGICAL,SITE_BASE} from '../data/endless-forest.js';
import {BOSS_GIMMICK,ENEMY_COUNTERS,LEADER6,MOUSE6,SKILL_BRIEF,SPRING_TEXT,SURPRISE,VISITOR_HINTS,enemyName} from '../data/text.js';
import {AFFIX,AFFIXES,AMBUSH,SURPRISE_FROM,TWIST,WANTED,omenOfStage,twistOfStage} from '../data/omens.js';
import {TOWERS} from '../data/towers.js';
import {VISITORS,debutIn} from '../data/visitors.js';
import {WAVES} from '../data/waves.js';
import {isLate,hpRatio,speedRatio} from '../data/late.js';
import {ROAD_SHUFFLE} from '../data/roads.js';
import {routes,mergeAt,nearestOnRoute} from '../sim/world.js';
import {boardOf,campaignOf,rulesOf,strengthOf} from '../data/campaigns.js';
import {tablesFor,v6Of} from '../data/v6/index.js';
import {SHAPE} from '../data/v6/waves.js';
import {SHAPE_LINES} from '../data/text.js';
import {HEAD_WORD,MOVES,boardOfPaths,dealtWave,lastBoard,slotOnStage} from '../data/spring/layout.js';

// Chapter briefing rows, read from the wave table: which animals use which road, what works on them
// and what does not. Nothing here lists an animal or a lane by hand, so renamed or tiered animals
// and lanes that move follow the data.
// A road is named after the side of the barn its burrow is on. The default camera looks north, so N is
// the top of the screen: a road chip's arrow points to where its animals come from (↑북 →동 ←서 ↓남).
// 3.4.0 자라는 끝없는 숲: the endless forest's four new roads are named after the landmark by their clearing and point to their corner
// (↗솔 ↙꽃 ↖풍 ↘버). ORDER and SHORT are the eight logical roads only (data/endless-forest.js LOGICAL): a burrow site of a road (Nx, NEb, ...)
// is named, sorted and pointed as its road (SITE_BASE), so a burrow that moved is still "북쪽 길" everywhere it is written.
const ORDER=LOGICAL.map(r=>r.id);
const SHORT=Object.fromEntries(ORDER.map(id=>[id,ROAD_SIDES[id][0]]));
// The logical road of a lane: itself, the road whose burrow site it is, or '' for a lane of no road (a test forest's; shown by its id).
const sideOf=id=>SHORT[id] ? id : SITE_BASE[id] ?? '';
// v2.1: every lane is a road on the ground; flyers follow the roads above the walkers. A line never breaks inside
// its name ('남쪽 길' with a no-break space: the briefing's boss line left '길' alone on a 320 px phone).
export function road(id) {
  const side=sideOf(id);
  return {id,side,short:SHORT[side] ?? id,name:(side ? ROAD_SIDES[side] : id)+'\u00a0길'};
}
function rank(id) {
  const i=ORDER.indexOf(sideOf(id));
  return i>=0 ? i : ORDER.length;
}
export const byRoad=(a,b)=>rank(a)-rank(b);
const inOrder=rows=>rows.sort((a,b)=>byRoad(a.id,b.id));
// "북쪽·동쪽" for some roads, in compass order.
export const roadNames=ids=>[...new Set([...ids].sort(byRoad).map(id=>{const side=sideOf(id);return side ? ROAD_SIDES[side] : id;}))].join('·');
// TIERS[].tint as a CSS colour, for the ring that marks a tiered animal.
export const tierColor=tier=>'#'+TIERS[tier].tint.toString(16).padStart(6,'0');
// ENEMIES[].counter reads "what fails · what works" for an animal that shrugs a tower off.
// 6.0.0 (docs/V6.md): on a new run the ground towers scratch a flyer, so its line says they hit it poorly.
export const counterLine=(id,s=null)=>{const line=ENEMIES[id].counter;return v6Of(s) && id==='mouse' ? MOUSE6.counter : line && v6Of(s) ? line.replace('는 못 맞혀요','는 잘 못 맞혀요').replace('번개가 닿지 않아요','번개가 잘 닿지 않아요') : line;};
export function matchup(id,unlocked=Object.keys(TOWERS),s=null) {
  const e=ENEMIES[id],parts=counterLine(id,s).split(' · ');
  const family=(id==='mouse' && v6Of(s) ? MOUSE6.families : ENEMY_COUNTERS[id])?.find(f=>unlocked.includes(f));
  return {family,good:TOWERS[family]?.name,bad:parts.length>1?parts[0]:'',tip:parts.length>1?'':e.desc};
}
// `advise`: whether the line ends in the tower to build (6.0.0: a new run leaves that to the player).
export function briefCounter(brief,unlocked,advise=true,s=null) {
  // A new burrow's new animal comes first. Later stages without newcomers can feature the boss.
  const animal=brief.animals.find(a=>a.isNew && a.family) ?? brief.boss ?? brief.animals.find(a=>a.family);
  if(!animal) return null;
  const lane=animal.road ?? (brief.roads.find(r=>r.isNew && r.animals.some(a=>a.id===animal.id))
    ?? brief.roads.find(r=>r.animals.some(a=>a.id===animal.id)))?.name;
  const {family,good,bad}=matchup(animal.id,unlocked,s);
  // (A new run that names no tower still says something worth knowing: a leader's rule, or what this animal is like.)
  const hint=advise ? good+' 추천' : bad ? '' : ENEMIES[animal.id].boss ? LEADER6.rule : ENEMIES[animal.id].desc;
  return family && {family,text:[lane,animal.name,bad,hint].filter(Boolean).join(' · ')};
}
// What a boss does to the defence, in one sentence (text.js, numbers from ENEMIES[].ability).
const bossGimmick=(id,s)=>BOSS_GIMMICK[id]?.(ENEMIES[id]?.ability ?? {},s) ?? '';
// v2.1 colour tiers among some animals: [{tier,prefix,color,note,ids,names}] from the mildest. A caterpillar
// brings its butterflies, which wear the same chapter's tier.
function tiersOf(ids,chapter) {
  const rows=[],all=[...ids];
  for(const id of ids) if(TRANSFORMS[id] && !all.includes(TRANSFORMS[id])) all.push(TRANSFORMS[id]);
  for(const id of all) {
    const tier=tierOf(id,chapter);
    if(!tier) continue;
    rows[tier]??={tier,prefix:TIERS[tier].prefix,color:tierColor(tier),note:TIERS[tier].note,ids:[]};
    rows[tier].ids.push(id);
  }
  const order=Object.keys(ENEMIES),byKind=(a,b)=>order.indexOf(a)-order.indexOf(b);
  return rows.filter(Boolean).map(r=>({...r,ids:r.ids.sort(byKind),names:r.ids.map(id=>ENEMIES[id].name)}));
}
// v3.1.6 갑옷 변종 (stage 9+): the armoured share of the stage's animals as one more row of the tier list, with the animals that wear it.
function platedOf(ids,chapter) {
  const worn=PLATED.species.filter(id=>ids.includes(id)),share=platedShare(chapter);
  if(!share || !worn.length) return [];
  return [{tier:-1,prefix:PLATED.prefix,color:'#9fb0bd',ids:worn,names:worn.map(id=>ENEMIES[id].name),
    note:'약 '+Math.round(share*100)+'%가 갑옷을 둘러요 · 갑옷 +'+PLATED.armor+', 체력 '+Math.round((PLATED.hp-1)*100)+'% 더'}];
}
const lanes=routes(MAP);
// 3.8.0 봄숲: a 2부 board's lanes, once per board object.
const boardLanes=new WeakMap([[MAP,lanes]]);
const lanesOf=map=>{let l=boardLanes.get(map);if(!l) boardLanes.set(map,l=routes(map));return l;};
// v2.1 high ground opened in this chapter, each with the two roads it sits between (map.js), among the roads open then. 3.8.0: on a 2부 board
// (`map`), among its dealt heads (`open`).
function hillsOf(chapter,map=MAP,open=map.paths.filter(r=>r.chapter<=chapter && !r.air).map(r=>r.id)) {
  const lanes=lanesOf(map);
  return map.plots.filter(p=>p.high && p.chapter===chapter).map(p=>({id:p.id,
    between:open.map(id=>[id,nearestOnRoute(lanes.get(id),p.x,p.z,mergeAt(lanes,id,open)).dist]).sort((a,b)=>a[1]-b[1]).slice(0,2).map(([id])=>id).sort(byRoad)}));
}
// v2.2 (playtest: "Y자가 이런의미가 아닌데"): each new road of the chapter and the older road it meets (the one it
// shares the longest last stretch with). Only a join on the last approach is right in front of the barn.
// 3.8.0: on a 2부 board, the stage's new heads (`fresh`) among its dealt heads (`open`); an older road is an open one that is not new.
function mergesOf(chapter,map=MAP,fresh=CHAPTERS[chapter-1]?.newPaths ?? [],open=null) {
  const lanes=lanesOf(map),paths=open ? map.paths.filter(r=>open.includes(r.id) && !r.air) : map.paths.filter(r=>r.chapter<=chapter && !r.air);
  const older=r=>open ? !fresh.includes(r.id) : r.chapter<chapter;
  const rows=[];
  for(const id of fresh) {
    const route=lanes.get(id);
    if(!route || route.air) continue;
    let into=null,run=0;
    for(const other of paths) {
      if(other.id===id) continue;
      const shared=route.shared.get(other.id) ?? 0;
      if(older(other) && shared>run) { into=other.id; run=shared; }
    }
    if(into) rows.push({id,into,front:run<=route.length-route.lengths.at(-2)+1e-6});
  }
  return rows;
}
// The line about building sites, read from the sim's own plots (3.0.6): the old rule (seven open sites in stage 1, two
// more each stage) is not assumed, so a run with every site open says neither '점선' nor '새 터'.
export function siteLine(s) {
  const plots=s.plots ?? [],open=plots.filter(p=>p.open).length,planned=plots.length-open;
  if(!open) return '';
  const fresh=s.chapter>1 ? plots.filter(p=>p.open && p.chapter===s.chapter).length : 0;
  if(planned) return fresh ? '새 터 '+fresh+'곳이 열렸어요' : '터 '+open+'곳에 초소를 지을 수 있어요. 점선은 앞으로 열릴 터예요.';
  return s.chapter===1 ? '터 '+open+'곳 어디에나 초소를 지을 수 있어요.' : '';
}
// "+35%": what a hill pad adds to range, detection and pulse radius (HIGH_GROUND.range).
export const hillRange=Math.round((HIGH_GROUND.range-1)*100);
// Teach each hero skill in the stage where the player can first use it.
const skillsOf=chapter=>[
  {id:'honey',key:'F',name:'끈끈이 꿀단지',text:'무리를 느리게 해서 초소가 한 번 더 쏠 시간을 벌어요.'},
  {id:'rally',key:'자동',name:'응원 나팔',text:SKILL_BRIEF.rally(RALLY)},
  {id:'ult',key:'Space',name:'불 통나무',text:SKILL_BRIEF.fireLog()},
].filter(skill=>SKILL_CHAPTER[skill.id]===chapter);
// { roads:[{id,side,short,name,isNew,busiest,animals:[{id,name,isNew,tier}]}],
//   animals:[{id,name,isNew,tier,good,bad,tip}] (this chapter's newcomers), tiers:[{tier,prefix,color,note,ids,names}],
//   boss:{id,name,road,wave,last,tip,gimmick}|null (the last wave's), returning:[same] (a boss of an earlier
//   chapter that comes back mid-chapter), hills:[{id,between}], skills:[{id,key,name,text}],
//   merges:[{id,into,front}] (v2.2: a new road and the older road it meets, front: right before the barn) }
// 3.8.0 봄숲: chapterBrief takes the state (campaign, seed, stage) or, as before, a 1부 stage number. A 2부 stage reads its own rows and walks its
// groups onto the dealt heads (dealOf), so the roads, what is new and the merges name the real ones; its tiers read the stage's strength.
// 4.0.0 풍차 언덕: the board the state shows (layout.js boardOfPaths: the deal before wave 1, a moved burrow's board after its move).
// 6.0.0 a new run's card names two bodies, the ones this stage weighs most in (heads x health), not every animal it has.
// And a road's row its leaders, its newcomers and its heaviest, three faces in all: eight names a row were four rows nobody read.
const few=(ids,heavy,fresh,most=3)=>{
  const first=ids.filter(id=>ENEMIES[id].boss || fresh.includes(id)),rest=ids.filter(id=>!first.includes(id)).sort((a,b)=>(heavy.get(b) ?? 0)-(heavy.get(a) ?? 0));
  return [...first,...rest].slice(0,Math.max(most,Math.min(4,first.length)));
};
const hurting=(seen,waves,strength,fresh)=>{
  const weight=new Map();
  for(const wave of waves) for(const g of wave.groups) if(ENEMIES[g.enemy] && !ENEMIES[g.enemy].boss) weight.set(g.enemy,(weight.get(g.enemy) ?? 0)+g.count*ENEMIES[g.enemy].hp*(g.hpScale ?? 1)*(g.elite ? 4 : 1));
  return strength<2 ? seen : [...new Set([...fresh.filter(id=>seen.includes(id)),...seen.filter(id=>weight.has(id)).sort((a,b)=>weight.get(b)-weight.get(a)).slice(0,2)])].slice(0,3);
};
export function chapterBrief(arg) {
  const s=typeof arg==='number' ? {mode:'story',chapter:arg,run:{}} : arg,chapter=s.chapter,rules=rulesOf(s);
  const spring=campaignOf(s)==='spring',strength=strengthOf(s),deal=spring ? boardOfPaths(s.run.seed,chapter,s.openPaths) : null;
  const data=tablesFor(s,rules.data),stages=data.CHAPTERS,ch=stages[chapter-1],waves=(data.WAVES[chapter-1] || []).map(wave=>deal ? dealtWave(wave,deal.heads) : wave);
  const newPaths=deal ? ch.newPaths.map(slot=>deal.heads[slot]) : ch.newPaths;
  const unlocked=stages.slice(0,chapter).flatMap(stage=>stage.unlock);
  const roads=new Map(),firstRoad=new Map(),seen=[],bosses=[];
  waves.forEach((wave,i)=>{
    for(const g of [...wave.groups].sort((a,b)=>a.delay-b.delay)) {
      const e=ENEMIES[g.enemy];
      if(!e) continue;
      let r=roads.get(g.path);
      if(!r) roads.set(g.path,r={...road(g.path),isNew:newPaths.includes(g.path),busiest:false,ids:[],count:0,heavy:new Map()});
      if(e.boss) {
        if(!r.ids.includes(g.enemy)) r.ids.push(g.enemy);
        // 4.0.0 봄 잔치: a leader's 2부 name where it has one (text.js SPRING_NAMES: the 봄곰).
        bosses.push({id:g.enemy,name:enemyName(g.enemy,s,e.name),road:r.name,wave:i+1,last:i===waves.length-1,tip:e.counter || '',gimmick:bossGimmick(g.enemy,s)});
        continue;
      }
      r.count+=g.count;
      r.heavy.set(g.enemy,(r.heavy.get(g.enemy) ?? 0)+g.count*e.hp);
      for(const id of withTransform(g.enemy)) {
        if(!r.ids.includes(id)) r.ids.push(id);
        if(!firstRoad.has(id)) {seen.push(id);firstRoad.set(id,r.name);}
      }
    }
  });
  // 3.3.0 손님: the visitor that debuts in this stage is in no authored wave; it joins the list of what to answer (it has no road of its own).
  const guest=spring ? null : debutIn(chapter);
  if(guest && !seen.includes(guest)) seen.push(guest);
  const list=inOrder([...roads.values()]);
  if(list.length>1) list.reduce((a,b)=>b.count>a.count?b:a).busiest=true;
  const face=id=>({id,name:enemyName(id,s,tierName(id,strength)),isNew:ch.newEnemies.includes(id),tier:tierOf(id,strength)});
  // v2.1: the chapter's own boss (CHAPTERS[].boss, at its last appearance) closes the chapter; another
  // chapter's boss in a wave before it is an old one returning.
  const boss=bosses.findLast(b=>b.id===ch.boss) ?? bosses.find(b=>b.last) ?? null;
  // 1부's burrows grow by stage (data/burrows.js); a 2부 burrow does not grow in act 1, and no 1부 omen, twist, supply or guest is 2부's.
  // 3.9.0: 2부 grows them from stage 5 by opening slot (the dealt head of the slot BURROW_GROWTH names; layout.js slotOfHead).
  const grownSlot=ORDER.find(id=>BURROW_GROWTH.stage[id]===chapter),grown=spring ? deal.heads[grownSlot] ?? null : grownSlot;
  const levelOf=id=>spring ? burrowLevel(slotOnStage(s.run.seed,chapter,id) ?? id,chapter) : burrowLevel(id,chapter);
  // 3.1.4: the stage a level 3, 4 or 5 starts says what it brings (every road levels up at once); a road's twin mouths name the road.
  const levelUp=levelStartsAt('N',chapter);
  return {
    growthLine:levelUp>=3 ? LEVEL_LINES[levelUp] : grown ? ROAD_SIDES[sideOf(grown)]+' 굴이 커졌어요! 양쪽 구멍에서 땅과 하늘 동물이 더 몰려와요.' : '',
    lateLine:spring ? '' : lateLine(chapter),
    roadLine:roadLine(chapter),
    // 6.0.0 what kind of stage this is (data/v6/waves.js SHAPE): { icon, text }, from stage 6 on.
    shape:v6Of(s) ? SHAPE_LINES[SHAPE[spring ? 'spring' : 'winter'][chapter-6]] ?? null : null,
    supplyLine:spring ? forestGiftLine(chapter,rules) : supplyLine(chapter),
    rulesSeen:rulesSeen(chapter,rules),
    omen:spring ? null : omenOfStage(chapter),
    twist:spring ? null : twistLine(chapter),
    surprises:spring ? springSurprises(chapter,rules) : surpriseLines(chapter),
    guest:spring ? null : guestLine(chapter),
    roads:list.map(({ids,count,heavy,...r})=>({...r,level:levelOf(r.id),animals:(v6Of(s) && chapter>1 ? few(ids,heavy,ch.newEnemies,chapter<6 ? 3 : 2) : ids).map(face)})),
    animals:(v6Of(s) ? hurting(seen,waves,strength,ch.newEnemies) : seen).map(id=>({...face(id),road:firstRoad.get(id),...matchup(id,unlocked,s)})),
    tiers:[...tiersOf(seen,strength),...platedOf(seen,strength)],
    boss,finales:bosses.filter(b=>b.last),returning:bosses.filter(b=>!b.last),
    hills:spring ? hillsOf(chapter,boardOf(s),deal.openPaths) : hillsOf(chapter),skills:skillsOf(chapter),
    merges:spring ? mergesOf(chapter,boardOf(s),newPaths,deal.openPaths) : mergesOf(chapter),
    ...(spring && {dealLine:dealLine(s,ch,deal),restLine:restLine(s,deal),moveLine:MOVES[chapter] && !MOVES[chapter-1] ? SPRING_TEXT.moveRule : '',
      // 4.0.0 봄 잔치 전날: the gathering ground's rule line (sim/zones.js storyGathering).
      // (6.0.0: the stage's own intro has just said the first half.)
      groundLine:ch.zone==='gathering' ? v6Of(s) ? SPRING_TEXT.gathering.split(' · ')[1] : SPRING_TEXT.gathering : ''}),
  };
}
// 3.8.0 봄숲: at most one line on how this stage's board was dealt (from stage 2: stage 1 always opens the north road at home). The stage's new
// road says which road came first and, off its home burrow, where; a stage with no new road names an open road whose burrow moved since the last
// (4.0.0: since the last stage's last board, after its burrow moves). The first stage of the run of stages with burrow moves (MOVES: 13) says the
// rule once (moveLine).
const homeOf=head=>SITE_BASE[head] ?? head;
export function dealLine(s,ch,deal) {
  if(s.chapter<2) return '';
  const slot=ch.newPaths[0];
  if(slot) {
    const head=deal.heads[slot],side=ROAD_SIDES[homeOf(head)];
    return head===homeOf(head) ? SPRING_TEXT.dealFirst(side) : SPRING_TEXT.dealFirstAt(side,HEAD_WORD[head]);
  }
  const before=new Map(Object.values(lastBoard(s.run.seed,s.chapter-1).heads).map(head=>[homeOf(head),head]));
  const moved=Object.values(deal.heads).find(head=>before.has(homeOf(head)) && before.get(homeOf(head))!==head);
  return moved ? SPRING_TEXT.dealMoved(ROAD_SIDES[homeOf(moved)],HEAD_WORD[moved]) : '';
}
// A tower of the player's on a site that rests on this board (dealOf: no dealt head in reach) sells at full price: said only then.
export const restLine=(s,deal)=>s.towers?.some(t=>deal.resting.includes(t.plotId)) ? SPRING_TEXT.resting : '';
// 3.3.0 길 섞기: the stage where all four roads open says, once, that the burrows a wave comes out of can change from wave to wave (sim/roads.js);
// the forecast's "바뀜" tag marks a road that changed.
export const roadLine=chapter=>chapter===ROAD_SHUFFLE.from ? '굴에서 나오는 길이 웨이브마다 바뀔 수 있어요 · 다음 웨이브 판을 보세요' : '';
// Stages 9-20 (late.js) rise by one rule, so the briefing says how much tougher and faster the animals are than in stage 8.
export function lateLine(chapter) {
  if(!isLate(chapter)) return '';
  const hp=Math.round(hpRatio(chapter)*10)/10,pace=Math.round((speedRatio(chapter)-1)*100);
  return '동물이 스테이지 8보다 '+hp+'배 튼튼하고 '+pace+'% 빨라요.';
}
// 3.3.0 손님: the stage where a visitor species debuts says so once: it comes as a small squad from any open road in about one wave in three, and the
// forecast names it before it comes. {icon,text} or null. Later stages do not repeat it (the forecast and the 도감 do).
// 3.5.0 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the line also says what it does and how to answer it, its forecast hint without the name
// (VISITOR_HINTS: "rule: answer"). 3.5.0 review: the "what works" half of its counter alone ("굴 가까운 초소로 일찍 깨요", "다른 종류 초소가 번갈아
// 맞혀요") read as an order with no reason at the top of the briefing, the rule half (briefCounter) two phone screens below.
export function guestLine(chapter) {
  const id=debutIn(chapter);
  if(!id) return null;
  const good=(VISITOR_HINTS[id] ?? '').split(' · ').slice(1).join(' · ');
  return {icon:id,text:'새 손님 · '+ENEMIES[id].name+' 무리가 가끔 어느 길로든 불쑥 와요'+(good ? ' · '+good : '')+' · 예보에 미리 나와요 · '+(VISITORS.species[id].size[0])+'~'+(VISITORS.species[id].size[1])+'마리'};
}
// 3.2.0 눈보라: a late stage's briefing says a twist comes, when and that the wave before it has a longer breather, never which twist it is (the
// toast names it as it lands). {icon,text} or null.
export function twistLine(chapter) {
  if(!twistOfStage(chapter)) return null;
  return {icon:'omenTwist',text:'눈보라 · '+TWIST.wave+'번째 웨이브에 날씨가 바뀌어요 · 그 앞에서 '+TWIST.breather+'초 더 쉬어요'};
}
// 3.2.0 겨울 보급: every late stage opens with a free card pick (sim/perks.js grantSupply), and a keystone card is always among the three.
export function supplyLine(chapter) {
  return isLate(chapter) ? '겨울 보급 · 시작할 때 카드 한 장을 골라요. 결단 카드는 좋은 점과 나쁜 점이 함께 있어요.' : '';
}
// 3.2.2 (audit D13): the briefing says what the winter's rules are (the supply card, the twist) in the first late stage, where they are new, and folds
// those two cards into the details from the next late stage on: seven rule cards above the roads pushed the road list 115-136 px down a phone's screen. A
// run reaches the second late stage only through the first, so "seen" needs no record. The stage's own 겨울 징조 changes every stage and stays in view.
// 3.8.0: only where the campaign has the late rules (rules.late: 1부; 2부 has none).
export const rulesSeen=(chapter,rules=rulesOf({mode:'story'}))=>rules.late && isLate(chapter) && chapter>SURPRISE_FROM;
// v3.1.8 의외성: the stage's 겨울 징조 is in every late briefing (`omen`: {id,name,icon,line}); the first late stage also says what else can
// surprise (the elite affixes, the ambush, the wanted elite), once. [{icon,text}].
export function surpriseLines(chapter) {
  if(chapter!==SURPRISE_FROM) return [];
  const [affix,ambush,wanted]=SURPRISE.briefing;
  return [{icon:affix.icon,text:affix.text({names:AFFIX.order.map(id=>AFFIXES[id].name).join(' · ')})},
    {icon:ambush.icon,text:ambush.text(AMBUSH)},{icon:wanted.icon,text:wanted.text(WANTED)}];
}
// 3.9.0 봄숲: 2부's surprises come one a stage (rules.surprises: 현상수배 at 10, 매복 at 11; the affix at 14 is 4.0.0's), each said once, there.
export function springSurprises(chapter,rules) {
  const [,ambush,wanted]=SURPRISE.briefing,at=rules.surprises ?? {};
  return [...(chapter===at.wanted ? [{icon:wanted.icon,text:wanted.text(WANTED)}] : []),...(chapter===at.ambush ? [{icon:ambush.icon,text:ambush.text(AMBUSH)}] : [])];
}
// 3.9.0 봄숲: the forest gift's line on the stages that hand one out (rules.gifts: 5, 9, 13; a keystone among the cards at 9 and 13).
export const forestGiftLine=(chapter,rules)=>rules.gifts?.stages.includes(chapter) ?
  SPRING_TEXT.forestGift+(rules.gifts.keystone?.includes(chapter) ? ' · '+SPRING_TEXT.forestKeystone : '') : '';
// 3.4.0 자라는 끝없는 숲 (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고"): the endless briefing says once how the forest
// grows, from the data (the clearings' waves, the move period), and the forecast says that the first wave down a new road brings only its scouts
// (sim/forest.js forestGroups: a road that opens that wave takes no file, only its escort pair).
export const FOREST_LINE='끝없는 숲은 자라요: '+CLEARINGS.map(c=>c.from).join('·')+'웨이브에 새 길이 열리고, '+FOREST.period+'웨이브마다 굴이 옮겨 가요.';
export const SCOUT_TIP='새 길에서는 정찰대만 먼저 와요';
// 4.0.0 풍차 언덕: is site `id` the road a forest change opens? An opening can move a burrow too (k97 opens 동남쪽 길 as k94's extra burrow move
// goes back: endless-forest.js extraAt), and that one says 이사, not 새 길 (forecast.js forestTag reads it too).
export const opensRoad=(change,id)=>change?.kind==='open' && SITE_BASE[id]===LOGICAL[change.opened]?.id;
// Endless has no wave table: the roads of the next wave come from the sim's preview.
export function endlessBrief(s) {
  const roads=new Map(),ids=[];
  // 3.4.0: the next wave is the forest's change (w.forestNext, `in` 0): the road it opens says 열려요 and its first wave brings only scouts; a
  // burrow it moves says 이사 (4.0.0: also one that goes back as a road opens, k97 after 풍차 언덕's last extra move: opensRoad).
  const change=s.wave?.forestNext?.in===0 ? s.wave.forestNext : null, dug=id=>!!change?.to.includes(id);
  for(const row of s.wave?.preview || []) {
    let r=roads.get(row.pathId);
    const isNew=dug(row.pathId) && opensRoad(change,row.pathId);
    if(!r) roads.set(row.pathId,r={...road(row.pathId),level:burrowLevel(row.pathId,s.chapter),isNew,
      moved:dug(row.pathId) && !isNew,busiest:false,animals:[]});
    for(const id of row.enemies || []) {
      if(!ENEMIES[id] || r.animals.some(a=>a.id===id)) continue;
      r.animals.push({id,name:tierName(id,strengthOf(s)),isNew:false,tier:tierOf(id,strengthOf(s))});
      if(!ids.includes(id)) ids.push(id);
    }
  }
  const animals=ids.map(id=>({id,name:tierName(id,strengthOf(s)),...matchup(id,s.unlocked)}));
  return {roads:inOrder([...roads.values()]),animals,tiers:tiersOf(ids,strengthOf(s)),boss:null,finales:[],returning:[],hills:[],skills:[],merges:[],
    forestLine:FOREST_LINE,scoutLine:change?.kind==='open' ? SCOUT_TIP : ''};
}
