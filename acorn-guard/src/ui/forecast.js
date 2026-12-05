import {ENEMIES,PLATED,tierName,tierOf} from '../data/enemies.js';
import {AFFIXES,WANTED} from '../data/omens.js';
import {burrowLevel} from '../data/burrows.js';
import {GUARD_NAME} from '../data/burrow-looks.js';
import {art,el} from './dom.js';
import {road} from './briefing.js';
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
// The crowns a road row shows (0-9) and the escort file of a species in it (a burrow guard is no escort of its species).
const crownCount=row=>Math.max(0,Math.min(9,Number.isFinite(row.champions)?row.champions|0:0));
const escortOf=(row,id)=>row.escorts?.find(g=>g.enemy===id && !g.guard);
// 3.3.0 손님: the visitor squad this road brings ({enemy,count}, sim/waves.js preview), if any, and whether a species is it.
const squadOf=(row,id)=>row.squads?.find(g=>g.enemy===id);
// Returns the row, its spoken line (title and aria-label) and, for a road with a grown burrow, the hint line that says so.
export function wayRow(row,chapter) {
  const r=road(row.pathId),way=el('span','ag-way'+(row.surge?' surge':'')+(row.moved?' moved':'')),sign=el('b','ag-way-sign'),arrow=art('arrow'),items=el('span','ag-way-items');
  arrow.dataset.side=r.side;sign.append(arrow,r.short);way.append(sign,items);
  let burrow='';
  if(row.escorts?.length) {
    const extra=row.escorts.map(g=>(g.guard ? GUARD_NAME : ENEMIES[g.enemy].name)+' '+g.count+'마리').join(' · ');
    const level=burrowLevel(row.pathId,chapter);
    burrow='커진 '+r.short+'쪽 굴'+(level>=3 ? ' '+level+'단계' : '')+' · '+extra+' 추가';
  }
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
  const names=[];let armour=0;
  for(const id of row.enemies) {
    if(!ENEMIES[id]) continue;
    const a={id,name:tierName(id,chapter),tier:tierOf(id,chapter)};
    const kind=el('span','ag-kind');kind.append(animalFace(a));
    const extra=escortOf(row,id), plated=row.plated?.[id] ?? 0, guest=squadOf(row,id);
    if(extra) kind.append(el('small','','+'+extra.count));
    if(guest) kind.append(el('small','ag-visit','×'+guest.count));
    // v3.1.6 갑옷 변종: "갑옷 6" next to the face of a species that brings armoured ones.
    if(plated) {kind.append(el('small','ag-plated',PLATED.prefix+' '+plated));armour+=plated;}
    items.append(kind);
    names.push((extra ? a.name+' (커진 굴에서 '+extra.count+'마리 더 와요)' : a.name)+(guest ? ' (손님 '+guest.count+'마리)' : '')+(plated ? ' ('+PLATED.prefix+' '+plated+'마리)' : ''));
  }
  if(armour) items.append(el('small','ag-plated ag-way-armor',PLATED.prefix+' '+armour));
  const words=r.name+(row.surge?'(몰이)':'')+(row.moved?' ('+MOVED.text+': 평소와 다른 굴의 무리가 와요)':'')+': '+[crowns && '왕관 쓴 정예 '+crowns+'마리'+(marks.length?' ('+marks.join('·')+')':''),...names].filter(Boolean).join(', ');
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
export const BRIEF={sign:30,mark:15,armor:40,gap:3};
const armourOf=row=>Object.values(row.plated ?? {}).reduce((n,k)=>n+k,0);
export const briefWidth=row=>BRIEF.sign+(crownCount(row)+(row.affixes?.length ?? 0)+(row.wanted?1:0)+(row.squads?.length ?? 0))*BRIEF.mark+(armourOf(row)?BRIEF.armor:0);
export function briefLines(rows,lineWidth,lead=0) {
  let lines=rows.length?1:0,used=lead;
  for(const row of rows) {
    const w=briefWidth(row);
    if(used>0 && used+BRIEF.gap+w>lineWidth) {lines++;used=w;} else used+=(used>0?BRIEF.gap:0)+w;
  }
  return lines;
}
export function forecastLoad(rows) {
  let px=0;
  for(const row of rows) {
    const marks=crownCount(row)+(row.affixes?.length ?? 0)+(row.wanted?1:0);
    const kinds=(row.enemies ?? []).filter(id=>ENEMIES[id]);
    px+=30+(row.moved?MOVED.width:0)+marks*17+kinds.length*18+kinds.reduce((n,id)=>n+(row.plated?.[id]?38:0)+(escortOf(row,id)?14:0)+(squadOf(row,id)?17:0),0);
  }
  return px+3*Math.max(0,rows.length-1);
}
