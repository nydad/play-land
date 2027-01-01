import {ENEMIES,PLATED,tierName,tierOf} from '../data/enemies.js';
import {AFFIXES,WANTED} from '../data/omens.js';
import {burrowLevel} from '../data/burrows.js';
import {HEAD_WORD} from '../data/spring/layout.js';
import {HORDE_TEXT,SPRING_TEXT} from '../data/text.js';
import {GUARD_NAME} from '../data/burrow-looks.js';
import {LOGICAL,SITE_BASE} from '../data/endless-forest.js';
import {YEAR,YEAR_TEXT,ZONE_TEXT,builtStartAhead} from '../data/forest-year.js';
import {ROAD_SIDES} from '../data/road-cues.js';
import {art,el} from './dom.js';
import {opensRoad,road,roadNames} from './briefing.js';
import {animalFace} from './screens.js';

// The wave forecast's road row (3.1.9). A road is its sign (↑북 →동 ←서 ↓남: N is the top of the default camera) and, beside it, a
// wrapping list (.ag-way-items) of what comes down it: the crowns, their affix badges and the wanted ring, then each species as one
// .ag-kind (its face with its "+N" escort count and its "갑옷 N" tag, which never part). The style sheet wraps the list inside the
// panel, so a long road takes a second line beside its sign instead of running under the call card or past the panel's edge.
// A road that brings armoured animals also ends in one .ag-way-armor tag, the road's armoured total: a collapsed panel (3.2.2: every phone, and a short
// landscape screen since 3.1.9) has no room to list every animal, so it shows each road as a brief (sign, crowns, marks, that total) and the style sheet
// swaps the animals for the tag; a tap lists them whole.
// The tag's text and its width in px at the list's glyph sizes (11 px bold, 3 px of padding each side, 1 px of margin).
export const MOVED={text:'바뀜',width:30};
// 3.4.0 자라는 끝없는 숲: the row of a road whose burrow is dug for the very wave it forecasts (sim/waves.js preview's w.forestNext, `in` 0) wears
// a tag, on its brief too (the change is the news of that wave): "이사" where a burrow moved, "새 길" where a road opens. The text and its width
// in px at the brief's glyph sizes (11 px bold, 3 px of padding each side, 1 px of margin; measured at 360 px within 1 px).
export const FOREST_TAGS={move:{text:'이사',width:28},open:{text:'새 길',width:35}};
// The tag of a row ('move' | 'open' | null): its burrow site is one the change digs (forestAhead's `to`; an opening digs only the new road's).
// 4.0.0 풍차 언덕: k97 opens 동남쪽 길 as k94's extra burrow move goes back (endless-forest.js extraAt), so only the opened road's site says 새 길
// (briefing.js opensRoad).
export function forestTag(row,ahead) {
  if(!ahead || ahead.in!==0 || !ahead.to?.includes(row.pathId)) return null;
  return opensRoad(ahead,row.pathId) ? 'open' : 'move';
}
const noTag=()=>null;
// The forest's next change in words (the chip's title and aria-label, and the first hint line while the chip shows), from forestAhead:
// "2웨이브 뒤 북쪽·남쪽 굴 이사" or "2웨이브 뒤 솔숲 길이 열려요" (`in` 0: "곧"). 3.4.0 review: just the facts, so the road names come before the
// hint line's cut (wave-hints.js: 22 characters; the longest, two new roads moving, is 21) and 길 is said once.
// 4.0.0 풍차 언덕: a 2부 burrow move (sim/forest.js springAhead, `spring`) says it by its road's side: "다음 웨이브에 솔숲 굴이 이사 가요".
const sideOfHead=head=>ROAD_SIDES[SITE_BASE[head] ?? head];
export function forestDetail(ahead) {
  if(ahead.spring) return SPRING_TEXT.moveDetail(sideOfHead(ahead.to[0]));
  const when=ahead.in>0 ? ahead.in+'웨이브 뒤 ' : '곧 ';
  if(ahead.kind==='open') return when+road(LOGICAL[ahead.opened].id).name+'이 열려요';
  return when+roadNames(ahead.moved.map(ri=>LOGICAL[ri].id))+' 굴 이사';
}
// The small tree chip on the forecast's title line ({text, detail} or null): two waves and one wave before a change it counts down ("숲 변화 ·
// 2웨이브 뒤", "1웨이브 뒤"); in the wave before it, until the change has happened (the hold: `pending`), it says "곧". Once the forest has
// changed the chip goes and the rows' tags say what changed.
// 3.7.0 숲의 한 해: `k` is the endless wave the forecast is for (null off the endless forest). Two waves and one wave before a built zone (data/
// forest-year.js) the chip names it ("숲 변화 · 2웨이브 뒤 · 솔숲", "곧" while its wave's change waits) and its detail leads with it ("2웨이브 뒤 솔숲에
// 들어가요"; with the burrows' news of the same wave, "1웨이브 뒤 솔숲 · 솔숲 길이 열려요", so the news is within the hint line's 22 characters);
// before the first zone (k1-22) it is the calendar ("다음 숲까지 5웨이브"), `quiet`: it leaves the hint line alone for those 22 waves.
// 4.0.0 풍차 언덕: a 2부 burrow move's chip ("굴 이사 · 다음 웨이브") shows only while it is to happen (`pending`).
export function forestChip(ahead,pending,k=null) {
  if(ahead?.spring) return pending ? {text:SPRING_TEXT.moveChip,detail:forestDetail(ahead)} : null;
  const zone=k>0 ? builtStartAhead(k) : null;
  if(zone && (zone.in>0 || pending)) {
    const name=ZONE_TEXT[zone.id].name,when=zone.in>0 ? zone.in+'웨이브 뒤 ' : '곧 ',same=ahead?.in===zone.in;
    return {text:YEAR_TEXT.forecast(zone.in,name),detail:when+name+(same ? ' · '+forestDetail(ahead).slice(when.length) : '에 들어가요'),zone:zone.id};
  }
  if(!ahead || (ahead.in===0 && !pending)) return k>0 && k<YEAR.from ? {text:YEAR_TEXT.calendar(YEAR.from-k),detail:YEAR_TEXT.calendar(YEAR.from-k),quiet:true} : null;
  return {text:'숲 변화 · '+(ahead.in>0 ? ahead.in+'웨이브 뒤' : '곧'),detail:forestDetail(ahead)};
}
// The banner of a forestShift (sim/forest.js): [title, line].
// 4.0.0 풍차 언덕: a 2부 burrow move's: "굴이 이사했어요!", "이번엔 솔숲 굴이 솔숲 위쪽에 생겼어요" (layout.js HEAD_WORD).
export function forestBanner(e) {
  if(e.spring) return [SPRING_TEXT.moveTitle,SPRING_TEXT.dealMoved(sideOfHead(e.to),HEAD_WORD[e.to])];
  if(e.kind==='open') return ['숲이 넓어졌어요!',road(e.road).name+'이 열렸어요'+(e.plots?.length ? ' · 새 초소 자리 '+e.plots.length+'곳' : '')];
  return ['숲이 움직였어요!',roadNames(e.moved)+' 굴이 자리를 옮겼어요 · 새 굴에서 와요'];
}

// 3.4.0 the hold (the owner: "끝없는숲 모드에서는 숲모양 변형을 좀 주고 주기적으로 구멍 위치도"): before a wave that changes the forest the change
// waits for the field to clear (sim/forest.js holdForest). No countdown runs and the wave cannot be called, so the call bar stays and says why
// (`call`), a toast says it once (`toast`; the hint line has its own shorter line, sim/todo.js), and once the forest has changed the countdown's
// title names the longer breather (`breather`, FOREST.breather). A save from before a change loads on its wave's forest: `FOREST_RESTORED`.
export const FOREST_HOLD=Object.freeze({call:'숲 정리 중',toast:'남은 동물을 모두 돌려보내면 숲이 바뀌어요',breather:'숲이 바뀐 뒤 정비 시간'});
export const FOREST_RESTORED=Object.freeze(['숲이 그새 바뀌었어요','끝없는 숲이 커지고 굴이 옮겨 갔어요. 지도를 확인해요']);
// Is the change of the next wave still to happen (the forecast's change is for the very next wave, w.forestNext.in 0, and the board, sim.forestK,
// does not show it yet)? And is it holding now: the latest wave has left its burrows and no countdown runs? Both derived from the state on every
// refresh: nothing is saved for them.
// 4.0.0 풍차 언덕: a 2부 burrow move's board is the sim's springWave (the local wave whose board is on the field).
export function forestPending(live,sim) {
  const ahead=live?.wave?.forestNext;
  if(!ahead || ahead.in!==0) return false;
  return ahead.spring ? (sim?.springWave ?? 1)<ahead.k : sim?.forestK!=null && sim.forestK!==ahead.k;
}
export function forestHolding(live,sim) {
  const w=live?.wave,phase=live?.phase==='perk' ? live.suspended?.phase : live?.phase;
  return forestPending(live,sim) && phase==='wave' && w.nextIn==null && !w.running.some(row=>row.spawning);
}

// The crowns a road row shows (0-9) and the escort file of a species in it (a burrow guard is no escort of its species).
const crownCount=row=>Math.max(0,Math.min(9,Number.isFinite(row.champions)?row.champions|0:0));
const escortOf=(row,id)=>row.escorts?.find(g=>g.enemy===id && !g.guard);
// 3.3.0 손님: the visitor squad this road brings ({enemy,count}, sim/waves.js preview), if any, and whether a species is it.
const squadOf=(row,id)=>row.squads?.find(g=>g.enemy===id);
// Returns the row, its spoken line (title and aria-label) and, for a road with a grown burrow, the hint line that says so.
// `tag`: the row's forest tag (forestTag), if any.
// 3.8.0: `strength`, the stage whose colour tiers the animals wear (2부: its strength stage; 1부 and endless: the stage).
// 3.9.0 솔숲: a 2부 stage's burrows grow by opening slot. 4.0.0: `slotOf`, the slot of a head on any board of the stage (layout.js slotOnStage).
export function wayRow(row,chapter,tag=null,strength=chapter,slotOf=null) {
  const r=road(row.pathId),way=el('span','ag-way'+(row.surge?' surge':'')+(row.moved?' moved':'')+(tag?' forest-'+tag:'')),sign=el('b','ag-way-sign'),arrow=art('arrow'),items=el('span','ag-way-items');
  arrow.dataset.side=r.side;sign.append(arrow,r.short);way.append(sign,items);
  let burrow='';
  if(row.escorts?.length) {
    const extra=row.escorts.map(g=>(g.guard ? GUARD_NAME : ENEMIES[g.enemy].name)+' '+g.count+'마리').join(' · ');
    const level=burrowLevel(slotOf ? slotOf(row.pathId) : row.pathId,chapter);
    // (3.4.0: the burrow is named as its road is, "커진 북쪽 굴", "커진 솔숲 굴": a new road's short is its landmark's first letter.)
    burrow='커진 '+(ROAD_SIDES[r.side] ?? r.id)+' 굴'+(level>=3 ? ' '+level+'단계' : '')+' · '+extra+' 추가';
  }
  // 3.4.0: the forest's tag leads the road's list, on the brief as well as in the listed form.
  if(tag) items.append(el('small','ag-forest-tag',FOREST_TAGS[tag].text));
  // 3.3.0 길 섞기: a road that carries another burrow's animals than the stage's plan has it (sim/roads.js) wears a small "바뀜" tag first. The tag
  // shows where the animals are listed; the collapsed brief has no room for it and rings the road's sign in amber instead (style sheet, .moved).
  if(row.moved) items.append(el('small','ag-moved',MOVED.text));
  const crowns=crownCount(row);
  for(let i=0;i<crowns;i++) items.append(art('elite'));
  // 3.1.8: a crown's affix (a coloured badge with a shape) and the gold ring of a wanted one, right after the crowns.
  const badges=(row.affixes??[]).filter(id=>AFFIXES[id]);
  const marks=[...badges.map(id=>AFFIXES[id].name),...(row.wanted?[WANTED.name]:[])];
  for(const id of badges) items.append(art(AFFIXES[id].icon));
  if(row.wanted) items.append(art('wanted'));
  // 3.3.0: a visitor squad is one more mark of its road in the collapsed panel (its face; the listed form has the face and "×N" among the animals).
  for(const g of row.squads??[]) if(ENEMIES[g.enemy]) {
    const mark=art(g.enemy);mark.classList.add('ag-guest-mark');mark.title=ENEMIES[g.enemy].name+' '+g.count+'마리';items.append(mark);
  }
  // 6.0.0 떼: a mass that comes down this road is its loudest news: '떼 24' in the animals' red, on the brief too.
  const mass=(row.hordes ?? []).reduce((n,h)=>n+h.count,0);
  if(mass) {const tag=el('small','ag-horde-tag',HORDE_TEXT.tag(mass));tag.prepend(art(row.hordes[0].enemy));items.append(tag);}
  const names=[];let armour=0;
  for(const id of row.enemies) {
    if(!ENEMIES[id]) continue;
    const a={id,name:tierName(id,strength),tier:tierOf(id,strength)};
    const kind=el('span','ag-kind');kind.append(animalFace(a));
    const extra=escortOf(row,id), plated=row.plated?.[id] ?? 0, guest=squadOf(row,id);
    if(extra) kind.append(el('small','','+'+extra.count));
    if(guest) kind.append(el('small','ag-visit','×'+guest.count));
    // v3.1.6 갑옷 변종: "갑옷 6" next to the face of a species that brings armoured ones.
    if(plated) {kind.append(el('small','ag-plated',PLATED.prefix+' '+plated));armour+=plated;}
    items.append(kind);
    names.push((extra ? a.name+' (커진 굴에서 '+extra.count+'마리 더 와요)' : a.name)+(guest ? ' (손님 '+guest.count+'마리)' : '')+(plated ? ' ('+PLATED.prefix+' '+plated+'마리)' : ''));
  }
  // 6.0.0 how many animals the road brings in all, where the animals are listed.
  if(row.count) items.append(el('small','ag-way-count',row.count+'마리'));
  if(armour) items.append(el('small','ag-plated ag-way-armor',PLATED.prefix+' '+armour));
  const forest=tag==='open' ? ' (새 길: 처음 열린 길이에요)' : tag==='move' ? ' (이사: 굴이 새 자리로 옮겼어요)' : '';
  const words=r.name+(row.surge?'(몰이)':'')+(row.moved?' ('+MOVED.text+': 평소와 다른 굴의 무리가 와요)':'')+forest+': '+[crowns && '왕관 쓴 정예 '+crowns+'마리'+(marks.length?' ('+marks.join('·')+')':''),...names].filter(Boolean).join(', ');
  way.title=words;way.setAttribute('role','img');way.setAttribute('aria-label',words);
  return {way,words,burrow};
}

// How much room a forecast's roads take on one line, in px at the short-landscape glyph sizes (a road's sign, its crowns and marks at
// 17 px, each animal's face at 18 px, a "갑옷 N" tag at 38 px and a "+N" escort count at 14 px, 3 px between roads; measured on the real
// rows it is at most 7 px short). A short landscape screen keeps its panel small (the hero stands right below it), so it has room for
// one line of roads under the label and no more. ui/index.js tags the forecast with .ag-load-N, N = loadClass(load): the number of
// FOLD_LOADS the load is over (.ag-load-0 is a load that fits any screen). A road list that is too long for the line does not vanish: the
// panel shows each road as a brief instead (its sign, its crowns, affix badges and wanted ring, and the road's armoured total, a few
// dozen px a road; the longest real wave takes 410 px of it, and a brief that is wider than the line wraps by road, never under the call
// card), and a tap lists every animal whole. The style sheet's container query on the band picks the form: a load in class j (above
// FOLD_LOADS[j-1], at most FOLD_LOADS[j]) lists the animals when the band's content is wider than FOLD_LOADS[j] + FOLD_REACH (the line is
// the band less the call card, the panel's padding and 8 px of air; the band's width already counts the skill pad and a notch), and a
// browser without container queries shows the brief. The last class (the row never grows past 640 px, about 495 px of line) is a brief on
// every screen.
export const FOLD_LOADS=[110,150,190,230,270,310,350,390,430,470];
export const FOLD_REACH=150;
// 3.2.2: an upright phone's collapsed panel has no card beside its roads (the call is a bar under them), so the line the animals have is the band
// less the panel's own padding: this much (the band's 3 px each side, the panel's 2 px, the label button's 7 px, and a few px of air).
export const FOLD_BAR_REACH=26;
export const loadClass=load=>FOLD_LOADS.filter(limit=>load>limit).length;
// Whether a forecast of this load lists its animals on one line, in a band whose content is this wide.
export function roadsFit(load,bandWidth,reach=FOLD_REACH) {
  const j=loadClass(load);
  return j===0 || (j<FOLD_LOADS.length && bandWidth>FOLD_LOADS[j]+reach);
}
// 3.2.2: the collapsed panel shows each road as a brief (its sign, a 14 px icon for each crown, affix badge and the wanted ring, the armoured total's
// tag), the briefs side by side with 3 px between them, wrapping by road (never inside one). briefWidth is one brief in px at the compact glyph sizes
// (measured on the real rows in a browser, within 2 px); briefLines is how many lines the briefs of a forecast take in a line this wide (the panel's
// own text, the label, leads the first line when it shares it: `lead` px). The style sheet is the truth: this is the node-checkable copy of it.
// 3.4.0: `more` is the "+N" chip that stands for the roads a crowded brief folds away (foldBriefs), and a forest tag adds its width (FOREST_TAGS).
export const BRIEF={sign:30,mark:15,armor:40,gap:3,more:26,horde:58};
const armourOf=row=>Object.values(row.plated ?? {}).reduce((n,k)=>n+k,0);
export const briefWidth=(row,tag=null)=>BRIEF.sign+(crownCount(row)+(row.affixes?.length ?? 0)+(row.wanted?1:0)+(row.squads?.length ?? 0))*BRIEF.mark+(armourOf(row)?BRIEF.armor:0)+(row.hordes?.length?BRIEF.horde:0)+
  (tag ? FOREST_TAGS[tag].width : 0);
function lineCount(widths,lineWidth,lead) {
  let lines=widths.length?1:0,used=lead;
  for(const w of widths) {
    if(used>0 && used+BRIEF.gap+w>lineWidth) {lines++;used=w;} else used+=(used>0?BRIEF.gap:0)+w;
  }
  return lines;
}
export function briefLines(rows,lineWidth,lead=0,tagOf=noTag) {
  return lineCount(rows.map(row=>briefWidth(row,tagOf(row))),lineWidth,lead);
}
// 3.4.0 (the endless forest grows to eight roads; 3.2.2's owner: "다음 웨이브 설명창이 화면을 너무 다 가려"): an upright phone's collapsed brief keeps to
// BRIEF_LINES lines. When a forecast's briefs need more, roads fold away behind one "+N" chip (a tap still lists every road whole), the last ones
// first in this order: a road that brings only its burrow's escorts (no animal of its own), then a plain road (its sign alone), then any other.
// A road the forest tags, a surge road and the last road standing never fold. Returns the folded rows (none when the briefs fit).
export const BRIEF_LINES=2;
const escortOnly=row=>!!row.escorts?.length && !crownCount(row) && (row.enemies ?? []).every(id=>!ENEMIES[id] || escortOf(row,id));
const plainBrief=row=>briefWidth(row)===BRIEF.sign;
export function foldBriefs(rows,lineWidth,tagOf=noTag,maxLines=BRIEF_LINES) {
  const shown=[...rows],folded=[];
  const fits=()=>lineCount([...shown.map(row=>briefWidth(row,tagOf(row))),...(folded.length?[BRIEF.more]:[])],lineWidth,0)<=maxLines;
  const rank=row=>escortOnly(row) ? 0 : plainBrief(row) ? 1 : 2;
  const order=rows.filter(row=>!tagOf(row) && !row.surge).reverse().sort((a,b)=>rank(a)-rank(b));
  for(const row of order) {
    if(fits() || shown.length<2) break;
    shown.splice(shown.indexOf(row),1);folded.push(row);
  }
  return folded;
}
export function forecastLoad(rows,tagOf=noTag) {
  let px=0;
  for(const row of rows) {
    const marks=crownCount(row)+(row.affixes?.length ?? 0)+(row.wanted?1:0),tag=tagOf(row);
    const kinds=(row.enemies ?? []).filter(id=>ENEMIES[id]);
    px+=30+(row.moved?MOVED.width:0)+(tag?FOREST_TAGS[tag].width:0)+marks*17+kinds.length*18+kinds.reduce((n,id)=>n+(row.plated?.[id]?38:0)+(escortOf(row,id)?14:0)+(squadOf(row,id)?17:0),0);
  }
  return px+3*Math.max(0,rows.length-1);
}
