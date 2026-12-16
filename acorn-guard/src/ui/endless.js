import {ENDLESS_PAY} from '../data/endless-pay.js';
import {percent} from '../data/units.js';
import {HUNT} from '../data/text.js';
import {ENDLESS} from '../data/constants.js';
import {omenRule} from '../data/omens.js';
import {OVERLAP,YEAR,ZONE_TEXT,YEAR_TEXT,builtZoneAt,isBuilt,overlapAt,winterOmen,zoneAt} from '../data/forest-year.js';

// 3.6.0 끝없는 숲의 목표들, the HUD's side: a new record told once per run, the leader hunt's marks (a notice per mark and a chip while any are held),
// the 25-wave milestones and the result screen's numbers (screens.js endlessRows). Pure: no DOM and no storage here, so the tests read every line.
// The sim keeps the marks (s.endless.marks, absent until the first one: an older save, a story run or an endless run before wave 25 has none) and
// emits {type:'leaderMark', marks, bonus, enemy, id, x, z} on a leader's fall from endless wave 25 (and quick: true, add: 2 when it fell before
// ENDLESS_PAY.mark.quickRoad of its road, 빠른 사냥) and {type:'milestone', k, picks} at k 25, 50, 75...;
// this side never needs them to exist: no marks reads as 0, and a missing event shows nothing.

// A mark's share of the damage a leader takes (ENDLESS_PAY.mark.boss, kept out of constants.js so the story's stage digests stay as they are; 8%
// until that table names it). The bonus is the marks times that share: 3 marks, +24%.
export const markShare=()=>ENDLESS_PAY.mark?.boss ?? 0.08;
export const marksOf=s=>s?.mode==='endless' && s.endless?.marks>0 ? s.endless.marks|0 : 0;
export const huntBonus=marks=>marks>0 ? marks*markShare() : 0;
// The notice of a new mark: [title, line] (HUNT.mark: "대장 사냥 표식 3개!", "이제 모든 대장이 24% 더 아파해요 · ..."); the first of a run says the rule
// instead (HUNT.firstMark). The event's own bonus wins over the local sum when it has one.
export function markNotice(marks,bonus=huntBonus(marks),first=false) {
  return first ? HUNT.firstMark(percent(markShare())) : HUNT.mark(marks,percent(Number.isFinite(bonus) ? bonus : huntBonus(marks)));
}
// 3.6.0 빠른 사냥: the notice of a quick fall's marks: [title, line] ("빠른 사냥! 표식 +2 · 모두 6개", "이제 모든 대장이 48% 더 아파해요"); the first of a
// run says why, and the mark rule with it (HUNT.firstQuick: "빠른 사냥! 표식 +2", "금빛 눈금이 사라지기 전이라 두 개예요 · 표식마다 대장이 8%씩 더
// 아파해요"). 3.6.0 review: the title of a later one carries the run's count (the strip never queues a title twice: HUNT.quick).
export function quickNotice(add,marks,bonus=huntBonus(marks),first=false) {
  const gain=add>0 ? add|0 : ENDLESS_PAY.mark.quick;
  return first ? HUNT.firstQuick(gain,percent(markShare())) : HUNT.quick(gain,percent(Number.isFinite(bonus) ? bonus : huntBonus(marks)),marks|0);
}
// The notice a leaderMark event brings (ui/index.js): [title, line, how it is queued], or null for an event with no marks. `said` is the run's set of
// things told once (index.js surprisesSaid, cleared with the run): the first quick fall says why and the mark rule, and counts as the run's first
// mark too, so a plain fall after it says the count, not the rule as if it were news; the first plain mark says the rule and leaves the quick one's
// why to come. 3.6.0 review: those two firsts are the hunt's teaching lines (MARK_RULE_NOTICE); the rest are MARK_NOTICE.
export function leaderMarkNotice(e,said) {
  if(!(e?.marks>0)) return null;
  const first=key=>!said.has(key) && !!said.add(key);
  if(!e.quick) {
    const rule=first('leaderMark');
    return [...markNotice(e.marks,e.bonus,rule),rule ? MARK_RULE_NOTICE : MARK_NOTICE];
  }
  const why=first('quickMark');
  if(why) said.add('leaderMark');
  return [...quickNotice(e.add,e.marks,e.bonus,why),why ? MARK_RULE_NOTICE : MARK_NOTICE];
}
// The chip beside the buff chips while marks are held: the count in its small type ("×3"), the bonus as its value ("+24%"), and the tooltip a tap says.
// Short on purpose: a phone's streak column is 106 px wide (120 px on a short landscape screen) and a chip never wraps, so "×15 +120%" still fits it.
export function markChip(marks) {
  const bonus='+'+percent(huntBonus(marks))+'%';
  return {name:'×'+marks,value:bonus,tip:'대장 사냥 표식 '+marks+'개 · 대장이 받는 피해 '+bonus+' · 이번 판 내내'};
}

// The milestones come every MILESTONE_EVERY endless waves (25, 50, 75...). The notice: [title, line]; the wave still to go from k to the next one
// (k 30: 20 waves to 50; on a milestone itself, the whole stretch to the one after it).
export const MILESTONE_EVERY=25;
export const milestoneNotice=k=>HUNT.milestone(k);
export function nextMilestone(k) {
  const at=(Math.floor(Math.max(0,k|0)/MILESTONE_EVERY)+1)*MILESTONE_EVERY;
  return {at,left:at-Math.max(0,k|0)};
}

// The new record: "새 기록! 웨이브 31 · 지난 최고 30".
export const recordNotice=(wave,prev)=>['새 기록! 웨이브 '+wave,'지난 최고 '+prev];
// The best the record book (share.js records()) holds for the group this run's record goes to, or null when the run keeps no record (a practice run
// is never saved, and the story has no wave record).
// 3.7.0: nor does the admin's deep-forest board (run.admin, game/save.js mergeRecord).
export function storedBest(s,book) {
  if(s?.mode!=='endless' || s.run?.practice || s.run?.admin) return null;
  const best=book?.[s.run?.assisted ? 'assisted' : 'fair']?.endless;
  return Number.isFinite(best) && best>0 ? best : 0;
}
// Once per run (a retry keeps it; a new run or a load starts it again). `start` takes the stored best when the run begins or loads and the run's own
// furthest wave (s.run.endlessBest): the book saves every endless wave start (game/save.js), so a resumed run that already holds the record finds its
// own wave there and has nothing to pass; a run with no previous best (a first forest, a practice run) has nothing to pass either. `pass` is asked at
// each endless wave start and gives the notice the first time the wave goes past the previous best, then never again in the run. `prev` stays for the
// result screen's 새 기록 tag.
export function makeRecordWatch() {
  let prev=0,armed=false;
  return {
    start(stored,runBest=0) {
      prev=stored>0 ? stored : 0;
      armed=prev>0 && !((runBest ?? 0)>=prev);
    },
    pass(wave) {
      if(!armed || !(wave>prev)) return null;
      armed=false;
      return recordNotice(wave,prev);
    },
    get prev() {return prev;},
    get armed() {return armed;},
  };
}

// How each is queued (ui/notices.js): the record and the milestone outrank the strip's everyday lines and may wait out a busy moment, as the forest's
// notices do (ui/index.js FOREST_NOTICE); the milestone comes with its card pick, so it shows over the card. A mark comes as the leader falls, among
// the kill's own lines and the fever: a jackpot's rank, a moment's wait.
// 3.6.0 review: the run's first mark and first quick fall are the hunt's only telling of its rule (why two, 8% a mark), and they were told once when
// queued: behind the fever the same fall starts (5), a burial line (7), the guest rules (5) and the resist lines that wait for ever (4, queued
// earlier) one expired unseen in 8 s and never came back. Like a guest's rule (notices.js GUEST_RULE_NOTICE) they outrank the crowd and wait until
// they are seen, a little longer on the strip for their longer line.
export const RECORD_NOTICE=Object.freeze({overModal:true,priority:5,duration:3200,ttl:12000});
export const MILESTONE_NOTICE=Object.freeze({overModal:true,priority:5,duration:3600,ttl:12000});
export const MARK_NOTICE=Object.freeze({priority:4,duration:2600,ttl:8000});
export const MARK_RULE_NOTICE=Object.freeze({priority:5,duration:3600,ttl:Infinity});

// 3.7.0 숲의 한 해 (data/forest-year.js): the wheel's lines and chips. Each line is [title, line], split where the text has its ' · ' (or after the '!').
const split=text=>{const at=text.indexOf(' · ');return at<0 ? [text,''] : [text.slice(0,at),text.slice(at+3)];};
// The zone band of a zoneEnter {zone, year}: "솔숲에 들어왔어요!", "송진에선 느려지고 불이 오래 타요". Null for a zone with no words or an unbuilt one
// (4.0.0: 풍차 언덕's words are written before its zone is built).
export const zoneBand=e=>isBuilt(e?.zone) && ZONE_TEXT[e.zone]?.enter ? split(ZONE_TEXT[e.zone].enter) : null;
// 4.0.0 셋째 해: a zoneEnter of a zone that keeps half of the last zone's ground (forest-year.js overlapAt, from k289) has a second band after its own:
// "두 숲이 겹쳐요!", "지난 숲의 땅이 반쯤 남아요". Null for any other.
export const overlapBand=e=>e?.year>=OVERLAP.fromYear && isBuilt(OVERLAP.zones[e.zone]) ? split(YEAR_TEXT.overlap.enter) : null;
// The countdown before a built zone's first wave (sim/towers.js, REFUND): "숲이 바뀌기 전이에요", "초소 셋까지 제값에 팔아요".
export const refundNotice=()=>split(YEAR_TEXT.refund);
// The 숲지기 festival {year}: "숲지기 1년 잔치!", "황금 보급이에요 · 빛기둥으로 달려가요" (the crate's light: run to it).
export function festivalNotice(e) {
  const text=YEAR_TEXT.festival(Math.max(1,e?.year|0)),at=text.indexOf('! ');
  return at<0 ? [text,''] : [text.slice(0,at+1),text.slice(at+2)];
}
// Once a device (its localStorage key, ui/index.js): a save that loads past the first zone (its next wave beyond k48) has passed 솔숲, maybe before
// the wheel turned at all, and holds what the zones gave on the way.
export const YEAR_NOTICE_KEY='acorn-guard-forest-year-notice';
export const yearNotice=()=>split(YEAR_TEXT.notice);
export const yearNoticeDue=(s,reason)=>reason==='load' && s?.mode==='endless' && !s.run?.admin &&
  (s.wave?.next!=null ? s.wave.next-ENDLESS.offset : (s.endless?.current ?? 0)+1)>YEAR.from+YEAR.zoneLength-1;
// The records' endless line beside the best wave (screens.js): "1년째 · 솔숲" for a best in a built zone, "2년째" in an unbuilt one, null below k25.
export function yearRecord(best) {
  const z=zoneAt(best);
  return z ? YEAR_TEXT.record(z.year,isBuilt(z.id) ? ZONE_TEXT[z.id].name : null) : null;
}
// The omen row's chips in the endless forest (ui/index.js omenHud): `now`, the rule of the wave being played (솔숲's 송진, whose tap says the rule;
// 겨울숲's omen of the epoch, 겨울 징조), and `next`, 겨울숲's next omen from two waves before it rules (`in`: from the forecast's wave to its first).
// {id, name, icon, line, head} each, or null.
// 4.0.0: 풍차 언덕's rule chip ('굴 이사') as 솔숲's; and from year 3 a zone that keeps half the last zone's ground (overlapAt) shows '두 숲이 겹쳐요'
// (its tap: "지난 숲의 땅이 반쯤 남아요"), after the zone's own chip when it has one (no overlapping zone has a next omen: 겨울숲 overlaps nothing).
export function zoneChips(s) {
  if(s?.mode!=='endless') return {now:null,next:null};
  const k=s.endless?.current ?? 0,seed=s.run?.seed,zone=builtZoneAt(k),omen=winterOmen(seed,k);
  const rule=zone?.id==='pine' || zone?.id==='windmill' ? ZONE_TEXT[zone.id] : null;
  const now=rule ? {id:'zone:'+zone.id,name:rule.chip,icon:'forest',line:rule.rule,head:rule.name} : omen ? {...omenRule(omen),head:'겨울 징조'} : null;
  const overlap=overlapAt(k) ? {id:'zone:overlap',name:YEAR_TEXT.overlap.chip,icon:'forest',line:split(YEAR_TEXT.overlap.enter)[1],head:ZONE_TEXT[zone.id].name} : null;
  if(overlap) return now ? {now,next:overlap} : {now:overlap,next:null};
  const from=s.wave?.next!=null ? s.wave.next-ENDLESS.offset : k+1;
  let next=null;
  for(let n=0;n<=2 && !next;n++) {
    const at=from+n,z=builtZoneAt(at);
    if(at>k && z?.id==='winter' && z.local===z.epoch*6) next={...omenRule(winterOmen(seed,at)),head:'다음 징조',in:n};
  }
  return {now,next};
}
// The zone band and the festival outrank the strip's lines and show over a card, as the forest's own banners do; the band comes with the
// forest's change and the milestone (k25: 7 s of the same rank ahead of it, k145 the festival's too), so it may wait 20 s. The refund line is the
// countdown's, gone with it; the load notice waits until it is seen.
export const ZONE_NOTICE=Object.freeze({overModal:true,priority:5,duration:3600,ttl:20000});
export const FESTIVAL_NOTICE=Object.freeze({overModal:true,priority:6,duration:3600,ttl:15000});
export const REFUND_NOTICE=Object.freeze({priority:4,duration:3200,ttl:8000});
export const YEAR_NOTICE=Object.freeze({overModal:true,priority:5,duration:4200,ttl:Infinity});
