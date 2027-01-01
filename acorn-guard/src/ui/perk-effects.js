import {PERKS} from '../data/perks.js';
import {V6} from '../data/v6/index.js';
import {PERK_RULE} from '../data/constants.js';
import {TOWERS} from '../data/towers.js';
import {number} from './dom.js';
// The sim's pure helper (CONTRACT §20.14, D18) wins; the local copy keeps the page working without it.
import * as simPerks from '../sim/perks.js';

// Every card of both lists (6.0.0: a new run draws data/v6/cards.js; an id never means two things).
export const ALL_CARDS=[...PERKS,...V6.cards.filter(c=>!PERKS.some(p=>p.id===c.id))];
export const perkById=new Map(ALL_CARDS.map(p=>[p.id,p]));
export function perkCopy(offer,chapter) {
  const card=perkById.get(offer.id) ?? offer;
  const effects=card.effect?.effects ?? [card.effect];
  const gift=effects.find(e=>e?.kind==='instant');
  if(!gift) return {duration:'이번 판 내내',desc:offer.desc};
  const amount=number(gift.money*(gift.perChapter?chapter:1));
  const value=effects.find(e=>e?.stat==='coinValue');
  return value ? {duration:'즉시 · 이번 판 내내',desc:'도토리 '+amount+'개를 바로 받고, 이번 판 내내 도토리 값이 '+Math.round((value.mul-1)*100)+'% 올라요.'} :
    {duration:'즉시',desc:'도토리 '+amount+'개를 바로 받아요.'};
}
const towerStat={rate:'공격 속도',dmg:'피해',range:'사거리',splash:'폭발 반지름',slow:'느려짐',bees:'벌',chains:'번개 튀는 수',
  rampSpeed:'빛이 뜨거워지는 빠르기',traps:'덫 수',crit:'치명 확률',restraw:'쓰러져 있는 시간'};
const heroStat={dmg:'대장 부메랑 피해',magnet:'도토리 당기는 거리',speed:'대장 달리기',auraR:'응원 거리',cheer:'응원 공격 속도',
  ultCharge:'불 통나무가 차는 빠르기',honeyR:'꿀단지 넓이',honeyCd:'꿀단지 대기 시간',rallyT:'나팔 소리 길이',rallyCd:'나팔 대기 시간'};
const ecoStat={waveBonus:'웨이브 보너스',upgradeCost:'강화 값',coinValue:'도토리 값',goldChance:'황금 도토리 확률',barnDamage:'곳간이 받는 피해'};
const pointStats=new Set(['slow','crit','cheer','goldChance']);
const countStats=new Set(['bees','chains','traps']);
const pct=v=>(v>=0?'+':'−')+Math.round(Math.abs(v)*100)+'%';
const pts=v=>(v>=0?'+':'−')+Math.round(Math.abs(v)*100)+'%p';
const special={
  wetShock:n=>'젖은 적 전기 피해 +'+Math.round(n*PERK_RULE.wetShock*100)+'%p',
  shatter:n=>'얼은 적이 받는 피해 +'+Math.round(n*PERK_RULE.shatter*100)+'%',
  plague:n=>'독 '+PERK_RULE.plagueStacks*n+'겹이 퍼져요',
  shrapnel:n=>'파편 '+(PERK_RULE.shards+n-1)+'개',
  mark:n=>'표시된 적 피해 +'+Math.round(n*PERK_RULE.mark*100)+'%',
  chainPop:n=>Math.round(n*PERK_RULE.popChance*100)+'% 확률로 펑',
  bossHunter:n=>'보스 피해 +'+Math.round(n*PERK_RULE.bossHunter*100)+'%',
  doubleShot:n=>Math.round(Math.min(PERK_RULE.maxDouble,n*PERK_RULE.doubleShot)*100)+'% 확률로 한 발 더',
};
function one(e,n) {
  if(!e) return [];
  if(e.kind==='multi') return e.effects.flatMap(child=>one(child,n));
  if(e.kind==='instant') return ['도토리를 바로 받았어요'];
  if(e.kind==='special') return [special[e.key]?.(n) ?? ''];
  const names=e.kind==='towerStat'?towerStat:e.kind==='heroStat'?heroStat:ecoStat;
  let what=names[e.stat] || e.stat;
  if(e.kind==='towerStat') what=(e.family==='all'?'모든 초소':(TOWERS[e.family]?.name || e.family))+' '+what;
  // Percent bonuses add up (CONTRACT §3.6, D18): two +20% cards make +40%, never +44%.
  if(e.mul!=null) return [what+' '+pct((e.mul-1)*n)];
  if(e.add!=null) {
    if(countStats.has(e.stat)) return [what+' +'+e.add*n];
    return [what+' '+(pointStats.has(e.stat)?pts(e.add*n):pct(e.add*n))];
  }
  return [];
}
function combinedEffect(id,stacks) {
  const card=perkById.get(id);
  if(!card) return '';
  return one(card.effect,stacks).filter(Boolean).join(' · ');
}
export function ownedCards(state) {
  const owned=state?.perks?.owned || [];
  let rows=null;
  if(typeof simPerks.ownedEffects==='function') {
    try {rows=simPerks.ownedEffects(owned,ALL_CARDS);} catch {rows=null;}
  }
  const bySim=new Map((Array.isArray(rows)?rows:[]).map(r=>[r.id,r]));
  return owned.map(o=>{
    const card=perkById.get(o.id),row=bySim.get(o.id);
    // 6.0.0 a rule card says its rule, and its second copy's sentence once the run holds it.
    if(card?.rule) return {id:o.id,stacks:o.stacks,max:card.max,name:card.name,rarity:card.rarity,effect:o.stacks>1 ? card.more : card.desc,rows:[]};
    // Instant cards read better as what already happened than as a formula.
    const parts=Array.isArray(row?.effects) ? row.effects.map(e=>e.kind==='instant' ?
      '고를 때 도토리를 '+(e.perChapter?'스테이지 번호 × ':'')+e.money+'개 받았어요' : e.text).filter(Boolean) : null;
    // rows (3.2.0): each effect's words with its downside flagged, so "내 카드" can write a keystone's minus in red.
    const rows=Array.isArray(row?.effects) ? row.effects.filter(e=>e.kind!=='instant' && e.text).map(e=>({text:e.text,down:!!e.down})) : [];
    return {id:o.id,stacks:o.stacks,max:row?.max ?? card?.max ?? 1,name:row?.name || card?.name || '도토리 주머니',
      rarity:row?.rarity || card?.rarity || 'common',effect:parts?.length ? parts.join(' · ') : row?.summary || combinedEffect(o.id,o.stacks),rows};
  });
}
