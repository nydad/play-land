import { WAVE } from '../data/constants.js';
import { ROAD_SIDES } from '../data/road-cues.js';
import { STORY, bearRule } from '../data/text.js';
import { TOWERS } from '../data/towers.js';
import { due, forecastNeeds, options, recommend, recentAirLeak, skyPlot, towerIdle, unanswerable, towerMemory } from './towers.js';
import { RESTING } from '../data/endless-forest.js';
import { mayRest, movingBoard } from './forest.js';
import { lengthInRange, COVERED } from './world.js';
import { isScarecrow, keeps, standing, stopsTowers } from './ward.js';

const coinHint='도토리를 주워요';
const saveForTrap='두더지가 와요 — 낙엽 덫 값을 모아요';
const saveForCannon='다음 무리를 막을 밤송이 대포 값을 모아요';
const counters={cannon:'대포',hive:'벌집',shroom:'번개',mirror:'햇살',sling:'새총',trap:'덫',dandelion:'민들레',scarecrow:'허수아비'};
// 3.4.0 자라는 끝없는 숲 (the owner: "끝없는숲 모드에서는 숲모양 변형을 좀 주고 주기적으로 구멍 위치도"): while the forest's change waits for the
// field to clear (the hold, sim/forest.js c.forestHoldAt) the line says what it waits for; a tower that rests (쉬는 초소, towerIdle) sells for its
// full price, and the line says that too.
export const FOREST_TODO=Object.freeze({hold:'동물을 다 돌려보내면 숲이 바뀌어요',idle:'쉬는 초소는 제값에 팔 수 있어요'});
// 3.8.0 봄숲: on a 2부 board the resting sites are the stage's (mayRest), not the endless list.
const resting=c=>movingBoard(c) && c.s.towers.some(t=>(c.rules?.deal ? mayRest(c,c.plotById.get(t.plotId),towerMemory(c,t).base) : RESTING.includes(t.plotId)) && towerIdle(c,t));
function counterHint(c) {
  const s=c.s;
  const preview=s.wave.preview;
  if (!preview.length) return;
  const needs=forecastNeeds(c);
  // v2: the armour line only while an armoured row's lane has no tower that lists armour as strong;
  // otherwise every snail wave sent newcomers to build cannons on fast-animal roads.
  const armor=forecastNeeds(c,['armored']).length>0;
  if (!needs.length && !armor) return;
  // v2.1: every pad beside the moles' road is taken. Selling one is the way out; say so instead of
  // sending the player to build a leaf trap that cannot reach that road.
  const stuck=unanswerable(c,needs.filter(n=>n.trait==='hidden'))[0];
  if (stuck && ROAD_SIDES[stuck.row.pathId]) return ROAD_SIDES[stuck.row.pathId]+' 길에 빈 터가 없어요 — 초소 하나를 팔고 낙엽 덫을 세워요';
  const pad=c.plotById.get(s.hero.padPlotId);
  const plot=pad && !pad.towerId ? pad : c.plotById.get(recommend(c));
  if (!plot || plot.towerId) {
    if (!plot && s.plots.some(p=>p.open && !p.towerId)) {
      if (needs.some(n=>n.trait==='hidden') && s.unlocked.includes('trap') && s.money<TOWERS.trap.baseCost)
        return saveForTrap;
      if (needs.some(n=>n.trait==='swarm') && s.unlocked.includes('cannon') && s.money<TOWERS.cannon.baseCost)
        return saveForCannon;
    }
    if (needs.some(n=>n.trait==='hidden')) return '흙더미 곁에 가면 두더지가 고개를 내밀어요';
    return;
  }
  // Match the trait weights and tray-order tie break of ui/tray.js.
  const traits=new Set(preview.flatMap(row=>row.threats ?? row.traits));
  if (preview.some(row=>row.air)) traits.add('flying');
  if (needs.some(n=>n.trait==='fast')) traits.add('fast');
  if (s.wave.nextMod==='swarm') traits.add('swarm');
  const uncovered=trait=>needs.some(n=>n.trait===trait);
  let card, best=-1;
  for (const o of options(c,plot.id)) {
    if (o.locked || !o.covers) continue;
    // Role table (§20.1): a card answers a threat it lists as strong. v2.1: a threat nobody answers yet on
    // a road this card reaches from here (answers) outweighs one that is merely on the forecast, or the
    // line stayed silent about the swarm while the mole card won on a mole somebody already answers.
    const open=trait=>o.answers.includes(trait);
    const score=16*Number(open('hidden')) + 8*Number(open('flying') || open('swarm') || open('fast'))
      + 8*Number(traits.has('hidden') && o.strong.includes('hidden') && uncovered('hidden')) + 4*Number(traits.has('flying') && o.air)
      + 4*Number(armor && o.armorGood) + 4*Number(traits.has('swarm') && o.strong.includes('swarm'))
      + 4*Number(traits.has('fast') && o.strong.includes('fast'))
      + 2*Number(o.affordable);
    if (score>best) { card=o; best=score; }
  }
  if (!card) return;
  const names=families=>families.filter(id=>s.unlocked.includes(id)).map(id=>counters[id]).join('·');
  if (uncovered('hidden') && card.strong.includes('hidden')) {
    const routes=needs.filter(n=>n.trait==='hidden').map(n=>n.row.pathId);
    const reached=routes.find(id=>card.lanes.includes(id));
    const lane=ROAD_SIDES[reached ?? routes[0]];
    // On a hill the trap reaches the road from farther away: name the hill, or the line reads as a mistake.
    // v2.1: only a hill whose trap reaches that road (H1's trap sees the north road, not the east one).
    return '두더지가 와요 — '+(lane ? lane+' 길'+(plot.high && reached ? '이 보이는 언덕에 ' : '에 ') : '')+'낙엽 덫을 세워요';
  }
  if (uncovered('flying') && card.air) return '하늘로 날아와요 — '+card.name+' 초소에서 막아요';
  if (uncovered('swarm') && card.family==='cannon') return '다음은 떼로 와요 — 밤송이 대포를 세워요';
  if (uncovered('swarm') && card.family==='fountain') return '떼로 몰려와요 — 옹달샘 분수로 늦춰요';
  if (uncovered('swarm') && card.answers.includes('swarm')) return '떼로 몰려와요 — '+card.name+' 초소가 좋아요';
  if (uncovered('fast') && card.family==='sling') return '빠른 족제비가 와요 — 솔방울 새총을 세워요';
  if (uncovered('fast') && card.family==='trap') return '빠른 적이 와요 — 낙엽 덫으로 튕겨요';
  if (uncovered('fast') && card.family==='fountain') return '빠른 적이 와요 — 옹달샘 분수로 늦춰요';
  if (armor && card.armorGood) {
    return '단단한 적 — '+names([card.family,...['cannon','hive','shroom','mirror'].filter(id=>id!==card.family)])+' 초소가 좋아요';
  }
}
// 3.4.0 짚 허수아비: the next wave brings a leader that stops towers, and no standing scarecrow shelters a tower on that leader's road.
const wardLine='허수아비를 세우면 대장이 멈추게 할 초소를 지켜요';
function wardHint(c) {
  const s=c.s;
  if (!s.unlocked?.includes('scarecrow')) return;
  const roads=s.wave.preview.filter(row=>row.enemies?.some(stopsTowers)).map(row=>row.pathId);
  if (!roads.length) return;
  const onRoad=s.towers.filter(t=>!isScarecrow(t) && roads.some(id=>lengthInRange(c.paths.get(id),t,towerMemory(c,t).base)>=COVERED));
  if (!onRoad.length) return;
  const kept=new Set(s.towers.filter(standing).flatMap(t=>keeps(c,t)));
  if (!onRoad.some(t=>kept.has(t.id))) return wardLine;
}
function restingPile(c,least=30) {
  let total=0;
  for (const q of c.s.coins) {
    if (q.state==='rest' && q.age-c.coinMem.get(q).restSince>=3-1e-9) total+=q.value;
    if (total>=least) return true;
  }
  return false;
}
function candidates(c) {
  const s=c.s, lines=[];
  if (s.phase==='lost') return ['괜찮아요, 다시 지켜 봐요'];
  if (s.phase==='victory') return ['숲 친구들과 도토리 축제를 열어요!'];
  if (s.barn.hp<WAVE.barnLow) lines.push('곳간이 위험해요!');
  // Both of them alive (stages 11 and 15) and a tower stopped: either could have done it, so the line names neither.
  const mole=s.bosses.some(b=>b.type==='moleking'), fox=s.bosses.some(b=>b.type==='frostfox');
  const off=s.towers.some(t=>t.disabled);
  if (off && mole && fox) lines.push('초소가 멈췄어요! 곁에 가서 깨워요');
  else if (off && mole) lines.push('두더지 왕이 초소를 들쑤셔요! 가서 쫓아요');
  else if (off && fox) lines.push('서리 여우가 초소를 얼렸어요! 곁에 서서 깨요');
  else if (s.towers.some(t=>t.stunned||t.disabled)) lines.push('초소가 기절했어요! 곁에 가서 깨워요');
  if (s.bosses.length && !lines.length) lines.push(s.bosses.some(b=>b.type==='bear')?bearRule(s.mode,s):STORY.bossRule);
  if (c.forestHoldAt!=null) lines.push(FOREST_TODO.hold);
  if (resting(c)) lines.push(FOREST_TODO.idle);
  if (!s.towers.length) lines.push('깃발 터 옆에서 카드를 눌러요');
  // v2: crows are slipping through. Point at the pad beside their road, or at the air towers.
  const air=recentAirLeak(c);
  if (air) lines.push(skyPlot(c,air.path) ? '날아서 빠져나갔어요 — 그 길 빈 터에 새총·벌집을 세워요'
    : '날아서 빠져나갔어요 — 하늘을 맞히는 새총·벌집을 키워요');
  const counter=counterHint(c);
  if (counter) lines.push(counter);
  const ward=wardHint(c);
  if (ward) lines.push(ward);
  // v2 surge: name the piled lane while there is still time to grow its towers.
  if (s.wave.nextMod==='surge' && ROAD_SIDES[s.wave.nextSurge])
    lines.push(ROAD_SIDES[s.wave.nextSurge]+' 길로 몰려와요 — 그 길 초소를 키워요');
  const collect=restingPile(c);
  // A big resting pile is worth a reminder at any time; a small one before the first pickup.
  if (collect && (!s.stats.collected || counter===saveForTrap || counter===saveForCannon || restingPile(c,80)))
    lines.push(coinHint);
  if (s.towers.length && !c.everUpgrade) lines.push(c.manualUpgrade ? '초소 옆에 서서 강화 버튼(U)을 눌러요' : '초소 옆에 서 있으면 강화돼요');
  if (!lines.length && s.towers.length && s.money>0) {
    const t=c.towerById.get(c.plotById.get(recommend(c))?.towerId);
    // v2 growth advice can point at a level the player is still saving for.
    if (t) lines.push(due(c,t)>s.money ? '추천 초소를 키울 도토리를 모아요' : '추천 초소 옆에 서서 강화해요');
  }
  if (!lines.length && collect) lines.push(coinHint);
  return lines.slice(0,2);
}
export function todo(c) {
  const now=c.s.t, previous=c.todoLines;
  const visible=previous.filter(row=>now<row.until);
  for (const line of candidates(c)) {
    if (visible.length===2) break;
    if (!visible.some(row=>row.line===line)) {
      visible.push(previous.find(row=>row.line===line) ?? {line,until:now+3});
    }
  }
  c.todoLines=visible;
  return visible.map(row=>row.line);
}
