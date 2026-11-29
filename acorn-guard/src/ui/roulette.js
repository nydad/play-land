/**
 * The trait roulette: a big prize wheel in the middle of the screen that really turns under a fixed
 * pointer and slows onto the result. It turns only at a post's roulette points (Lv3, Lv5, Lv7, ...): its
 * wedges are the traits that post can still take, and the one under the pointer is the one it gets (the
 * narrow gold wedge is 대박: two traits). The sim decided the result before the wheel starts.
 *
 *  - spin (about 1.2 s, tap to see the result): the world runs in slow motion behind a dim (timeScale 0.1).
 *  - result: the trait as a card ("공격 속도 +20%") and the stat before -> after; the world waits, a tap closes.
 *  - an older kind of roll (a choice between two cards) is still shown if the sim ever offers one.
 * When it closes, onReveal(event) lets the 3D view celebrate on the tower (events marked `deferred`).
 *
 * The tray owns it: play(event, towerInfo, context) on a paid upgrade, showOffer(towerInfo) on refresh
 * (a pending offer without the overlay shows as cards inside the tray), hide() on context changes.
 */
import './roulette.css';
import {art,button,el,label,number,visible} from './dom.js';
import {icon} from './icons.js';
import {SYMBOLS} from './slot/symbols.js';
import {TRAIT_BY_ID} from '../data/tower-traits.js';

// The older wheel (grades): wedges clockwise from the top in degrees.
const WEDGES=[
  {symbol:'jackpot',from:-8,to:8},{symbol:'up',from:8,to:58},{symbol:'trait',from:58,to:106},{symbol:'up',from:106,to:156},
  {symbol:'up',from:156,to:204},{symbol:'trait',from:204,to:252},{symbol:'up',from:252,to:302},{symbol:'up',from:302,to:352},
];
const names={up:'강화',trait:'특성',jackpot:'대박'};
const cheers={up:'강화!',trait:'특성!',jackpot:'대박!'};
const paint={jackpot:['#ffc93f','#ffc93f'],trait:['#bfe38c','#bfe38c'],up:['#fff3d8','#f6deb1']};
const confetti={normal:['#ffd66b','#fff3d8','#e8a45c'],trait:['#bfe38c','#ffd66b','#8ccf6a','#fff3d8'],
  jackpot:['#ffc93f','#ff8f5a','#8fd9f2','#bfe38c','#fff3d8','#f79ac0']};
const TURN=1080, SPIN_MS=1250, SLOW=0.1;
const POINTER='<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 28 3.4 11.5C1.2 6.4 5 2 12 2s10.8 4.4 8.6 9.5Z" fill="#e8553a" stroke="#3b2414" stroke-width="2.4" stroke-linejoin="round"/><circle cx="12" cy="9.6" r="3.1" fill="#ffe7b8" stroke="#3b2414" stroke-width="1.4"/></svg>';

// The trait wheel: a narrow 대박 wedge at the top and seven wedges that go round the traits on offer.
const tints=['#fff3d8','#cfe9a8','#ffe1a8','#cfe6f5','#f8d6c8','#e6dcf7','#d9f0dc'];
function traitWedges(ids) {
  const list=[{symbol:'jackpot',from:-8,to:8}], each=344/7;
  for(let i=0;i<7;i++) {
    const id=ids[i%ids.length];
    list.push({symbol:'trait',id,tint:tints[(i%ids.length)%tints.length],from:8+i*each,to:8+(i+1)*each});
  }
  return list;
}
function discPaint(list) {
  let a=0, n=0;
  const stops=[];
  for(const w of list) {
    const b=a+w.to-w.from;
    const color=w.tint ?? paint[w.symbol][w.symbol==='up' ? n++%2 : 0];
    stops.push('#8d5c36 '+a+'deg '+(a+1)+'deg',color+' '+(a+1)+'deg '+b+'deg');
    a=b;
  }
  return 'conic-gradient(from '+list[0].from+'deg,'+stops.join(',')+')';
}
function makeWedge(w) {
  const node=el('span','ag-roll-wedge');
  node.dataset.symbol=w.symbol;
  node.style.setProperty('--turn',(w.from+w.to)/2+'deg');
  if(w.symbol==='jackpot') node.append(art('gold'));
  else if(w.id) node.append(el('b','',TRAIT_BY_ID.get(w.id)?.tag ?? '특성'),art('star'));
  else node.append(el('b','',names[w.symbol]),art(w.symbol==='trait' ? 'star' : 'arrow'));
  return node;
}
// The headline says what the trait does; the name is flavour.
export function traitCard(opt,click,state='') {
  const data=TRAIT_BY_ID.get(opt.id);
  const card=click ? button('',click,'ag-trait-card') : el('div','ag-trait-card');
  if(state) card.classList.add('ag-trait-'+state);
  const chip=state==='won' ? '획득!' : opt.stacks>1 ? opt.stacks+'중첩' : '새 특성';
  card.append(el('b','',data?.short ?? opt.name),el('small','',chip),el('span','',opt.name+' · '+(data?.desc ?? opt.desc)));
  return card;
}

export function createRoulette(rootEl,{sfx,onPick,onReveal,haptic,reducedMotion=false,offerHost=rootEl,stageHost}={}) {
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>media.matches || (typeof reducedMotion==='function' ? reducedMotion() : reducedMotion?.matches ?? reducedMotion);
  const host=stageHost ?? rootEl.closest('#ui') ?? document.body;

  const overlay=el('div','ag-roll');
  overlay.hidden=true;
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-label','강화 룰렛');
  const stage=el('div','ag-roll-stage'), title=el('b','ag-roll-title');
  const wheel=el('div','ag-roll-wheel');
  const bulbs=el('span','ag-roll-bulbs');
  for(let i=0;i<16;i++) {
    const bulb=el('i');
    bulb.style.setProperty('--turn',i*22.5+'deg');
    bulbs.append(bulb);
  }
  // The frame keeps the rim and its shadow still; only the disc inside it turns.
  const track=el('span','ag-roll-track'), disc=el('span','ag-roll-disc'), litWedge=el('span','ag-roll-lit');
  track.setAttribute('aria-hidden','true');
  track.append(disc);
  let wedges=WEDGES;
  function dress(list) {
    wedges=list;
    disc.replaceChildren(litWedge,...list.map(makeWedge));
    disc.style.background=discPaint(list);
  }
  dress(WEDGES);
  const pointer=el('span','ag-roll-pointer');
  pointer.innerHTML=POINTER;
  const face=el('span','ag-roll-face'), faceArt=el('span','ag-roll-face-art'), faceLevel=el('b');
  face.append(faceArt,faceLevel);
  const cheer=el('b','ag-roll-cheer');
  cheer.hidden=true;
  wheel.append(bulbs,track,face,pointer,cheer);
  const panel=el('div','ag-roll-panel');
  panel.setAttribute('role','status');
  const hint=el('small','ag-roll-hint');
  const burstBox=el('div','ag-roll-burst');
  burstBox.setAttribute('aria-hidden','true');
  stage.append(title,wheel,panel,hint);
  overlay.append(stage,burstBox);
  host.insertBefore(overlay,host.querySelector(':scope > .ag-overlay'));

  // A pending offer met without the overlay (a save, walking back to the pad) is picked inside the tray.
  const choices=el('div','ag-roll-choices'), cards=el('div','ag-trait-cards');
  choices.append(el('b','','초소 특성 하나를 골라요'),cards);
  choices.hidden=true;
  offerHost.append(choices);

  let info=null,offer=null,shownId=null,picked=false;
  let mode='idle',current=null,resolveRoll=null,frame=0,timer=0,destroyed=false,landedAt=0,touchedAt=0;

  function pickAt(index) {
    const from=mode==='choose' ? current.event.offer : mode==='idle' && !choices.hidden ? offer : null;
    const option=from?.options[index];
    if(picked || !option || !onPick) return false;
    // The tap that stopped the wheel must not also pick the card that slides in under it.
    if(mode==='choose' && performance.now()-landedAt<550) return false;
    picked=true;
    const result=onPick(from.offerId,option.id);
    if(result===false || result?.ok===false) {picked=false;return false;}
    sfx?.pick?.();
    haptic?.(24);
    if(mode==='choose') {
      // Show which one was taken, then hand over to the tower.
      mode='won';
      [...panel.querySelectorAll('.ag-trait-card')].forEach((card,i)=>{
        card.disabled=true;
        card.classList.add(i===index ? 'ag-trait-won' : 'ag-trait-lost');
        if(i===index) label(card.children[1],'획득!');
      });
      label(hint,'');
      burst(14,confetti.trait);
      timer=setTimeout(close,850);
    } else for(const card of cards.children) card.disabled=true;
    return true;
  }
  function renderOffer() {
    const next=mode==='idle' ? offer : null;
    if((next?.offerId ?? null)===shownId) return;
    shownId=next?.offerId ?? null;
    picked=false;
    cards.replaceChildren();
    visible(choices,!!next);
    if(!next) return;
    next.options.forEach((opt,i)=>{
      const card=traitCard(opt,()=>{if(shownId===next.offerId) pickAt(i);});
      card.setAttribute('aria-keyshortcuts',String(i+1));
      cards.append(card);
    });
  }
  function showOffer(towerInfo) {
    if(destroyed) return;
    info=towerInfo;
    offer=info?.traitOffer ?? null;
    // Someone else settled the offer on screen (a bot, a restored save): let go.
    if(mode==='choose' && !picked && offer?.offerId!==current.event.offer.offerId) close();
    renderOffer();
  }
  function turnTo(angle) { disc.style.transform='rotate('+angle.toFixed(2)+'deg)'; }
  // The wedge under the pointer (top) when the disc is turned by `angle`.
  function wedgeAt(angle) {
    const local=(((-angle-wedges[0].from)%360)+360)%360+wedges[0].from;
    return wedges.findIndex(w=>local>=w.from && local<w.to);
  }
  function flick() {
    pointer.animate?.([{transform:'rotate(-19deg)'},{transform:'rotate(0deg)'}],{duration:110,easing:'ease-out'});
  }
  function burst(count,colors) {
    if(reduced()) return;
    const box=wheel.getBoundingClientRect(), cx=box.left+box.width/2, cy=box.top+box.height/2;
    for(let i=0;i<count;i++) {
      const bit=el('i'), a=Math.random()*Math.PI*2, far=box.width*(0.45+Math.random()*0.75);
      bit.style.left=cx+'px';
      bit.style.top=cy+'px';
      bit.style.background=colors[i%colors.length];
      bit.style.setProperty('--dx',Math.cos(a)*far+'px');
      bit.style.setProperty('--dy',Math.sin(a)*far-box.width*0.18+'px');
      bit.style.setProperty('--spin',(Math.random()*720-360)+'deg');
      bit.style.animationDelay=Math.random()*90+'ms';
      if(i%3===0) bit.classList.add('ag-roll-leafbit');
      burstBox.append(bit);
    }
    setTimeout(()=>{if(mode==='idle') burstBox.replaceChildren();},1500);
  }
  function statRow(stat) {
    const row=el('p','ag-roll-stat');
    row.append(el('span','',stat.label),el('s','',stat.from),el('i','','→'),el('b','',stat.to));
    return row;
  }
  function showResult() {
    const {event,context}=current, grade=event.grade;
    panel.replaceChildren();
    const lines={normal:event.level+'단계가 됐어요',
      trait:event.offer ? event.level+'단계 + 특성 하나를 골라요' : event.level+'단계 · 특성을 얻었어요',
      jackpot:event.level+'단계 · 대박! 특성을 '+(event.granted?.length>1 ? '둘이나' : '')+' 얻었어요'};
    panel.append(el('b','ag-roll-line',lines[grade]));
    if(context?.stat) panel.append(statRow(context.stat));
    if(event.offer) {
      const list=el('div','ag-trait-cards');
      event.offer.options.forEach((opt,i)=>{
        const card=traitCard(opt,()=>pickAt(i));
        card.setAttribute('aria-keyshortcuts',String(i+1));
        card.style.setProperty('--deal',(0.18+i*0.09)+'s');
        list.append(card);
      });
      panel.append(list);
    } else if(event.granted?.length) {
      const list=el('div','ag-trait-cards');
      event.granted.forEach((opt,i)=>{
        const card=traitCard(opt,null,'won');
        card.style.setProperty('--deal',(0.18+i*0.09)+'s');
        list.append(card);
      });
      panel.append(list);
    }
    if(event.refund>0) panel.append(el('small','ag-roll-note','더 얻을 특성이 없어 도토리 '+number(event.refund)+'개를 돌려받았어요'));
    label(hint,event.offer ? '하나를 골라요 · 고를 때까지 숲이 기다려요' : '탭하면 닫혀요');
  }
  function land() {
    if(mode!=='spin') return;
    cancelAnimationFrame(frame);
    const {event,rest,target}=current, grade=event.grade, w=wedges[target];
    turnTo(rest);
    litWedge.style.background='conic-gradient(from '+w.from+'deg,#fff 0 '+(w.to-w.from)+'deg,transparent 0)';
    overlay.dataset.grade=grade;
    overlay.classList.add('ag-roll-landed');
    overlay.classList.toggle('ag-roll-still',!!reduced());
    label(cheer,cheers[event.symbols]);
    cheer.hidden=false;
    sfx?.stop?.(grade);
    if(grade==='jackpot') sfx?.jackpot?.();
    haptic?.(grade==='normal' ? 16 : grade==='trait' ? 34 : 70);
    burst(grade==='normal' ? 16 : grade==='trait' ? 30 : 56,confetti[grade]);
    showResult();
    landedAt=performance.now();
    clearTimeout(timer);
    if(event.offer) mode='choose';
    else if(grade==='normal') {mode='landed';timer=setTimeout(close,1700);}
    else {mode='won';timer=setTimeout(close,grade==='jackpot' ? 3800 : 2800);}
  }
  function close() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    const done=current;
    current=null;
    mode='idle';
    picked=false;
    overlay.hidden=cheer.hidden=true;
    overlay.classList.remove('ag-roll-landed','ag-roll-still','ag-roll-traits');
    delete overlay.dataset.grade;
    burstBox.replaceChildren();
    if(done?.event.deferred) onReveal?.(done.event);
    resolveRoll?.();
    resolveRoll=null;
    renderOffer();
  }
  // The tray calls skip before buying again: a tap on 강화 never stacks a second spin on the first.
  function skip() {
    if(mode==='idle') return false;
    if(mode==='spin') land();
    else if(mode==='landed' || mode==='won') close();
    return true;
  }
  function hide() {
    if(mode!=='idle') close();
    offer=info=null;
    renderOffer();
  }
  function play(event,towerInfo=info,context=null) {
    if(mode!=='idle') close();
    if(destroyed || document.hidden) {if(event.deferred) onReveal?.(event);return Promise.resolve();}
    info=towerInfo;
    offer=event.offer;
    const symbol=event.symbols, seed=event.level*37+(Number(event.towerId) || 0)*17;
    // A roulette point shows the traits on offer and stops on the one the post gets.
    const traits=!event.offer && event.wheel?.length ? event.wheel : null;
    dress(traits ? traitWedges(traits) : WEDGES);
    const won=event.granted?.[0]?.id;
    const matches=wedges.map((w,i)=>(traits && symbol==='trait' ? w.id===won : w.symbol===symbol) ? i : -1).filter(i=>i>=0);
    const target=matches.length ? matches[seed%matches.length] : 0, w=wedges[target];
    // Rest a little off the wedge's middle (never past its edge) so two spins do not stop alike.
    const rest=-((w.from+w.to)/2+((seed%19)-9)/9*((w.to-w.from)/2-4));
    current={event,context,rest,target};
    const faceId=info?.branchId || info?.family || 'build';
    faceArt.innerHTML=SYMBOLS[faceId]?.svg ?? icon(faceId);
    label(faceLevel,event.level+'단계');
    label(title,(info?.branchName || info?.name || '초소')+(traits ? ' 특성 룰렛' : ' 강화 룰렛'));
    litWedge.style.background='none';
    overlay.classList.remove('ag-roll-landed','ag-roll-still');
    overlay.classList.toggle('ag-roll-traits',!!traits);
    delete overlay.dataset.grade;
    cheer.hidden=true;
    panel.replaceChildren();
    if(traits) panel.append(el('b','ag-roll-line','어떤 특성이 붙을까요?'));
    label(hint,'탭하면 바로 결과를 봐요');
    overlay.hidden=false;
    shownId=null;
    renderOffer();
    mode='spin';

    return new Promise(resolve=>{
      resolveRoll=resolve;
      if(reduced()) {land();return;}
      const start=performance.now();
      let angle=rest-TURN, wedge=wedgeAt(angle), ticks=0;
      turnTo(angle);
      sfx?.tick?.(0);
      // Fast at first, then slower and slower: one tick and one flick of the pointer per wedge that passes.
      function advance(now) {
        if(mode!=='spin') return;
        const t=(now-start)/SPIN_MS;
        if(t>=1) {land();return;}
        angle=rest-TURN*(1-t)**3;
        turnTo(angle);
        const under=wedgeAt(angle);
        if(under!==wedge) {wedge=under;sfx?.tick?.(++ticks);flick();}
        frame=requestAnimationFrame(advance);
      }
      frame=requestAnimationFrame(advance);
    });
  }
  function tapOn(target) {
    const card=target?.closest?.('.ag-trait-card');
    if(card) {
      if(card.tagName==='BUTTON' && !card.disabled) pickAt([...card.parentElement.children].indexOf(card));
      return;
    }
    if(mode==='spin') land();
    // A plain result can be closed at once; a won trait stays long enough to be read.
    else if(mode==='landed' || (mode==='won' && performance.now()-landedAt>500)) close();
  }
  // Touches are handled here, not by the click that follows: a browser sends no click for a tap made
  // while another finger (the joystick thumb) is still resting on the screen.
  overlay.addEventListener('touchend',e=>{
    const touch=e.changedTouches[0];
    if(!touch) return;
    if(e.cancelable) e.preventDefault();
    touchedAt=performance.now();
    tapOn(document.elementFromPoint(touch.clientX,touch.clientY));
  },{passive:false});
  overlay.addEventListener('click',e=>{
    if(performance.now()-touchedAt<600 || e.target.closest('.ag-trait-card')) return;
    tapOn(e.target);
  });
  const onHidden=()=>{if(document.hidden && mode!=='idle') close();};
  document.addEventListener('visibilitychange',onHidden);
  function destroy() {
    destroyed=true;
    hide();
    document.removeEventListener('visibilitychange',onHidden);
    overlay.remove();choices.remove();
  }
  return {play,showOffer,pickAt,skip,hide,destroy,
    active:()=>mode!=='idle',
    // The world behind the wheel: slow while it turns, waiting while a trait is chosen or shown.
    timeScale:()=>mode==='idle' ? 1 : mode==='spin' || mode==='landed' ? SLOW : 0};
}
