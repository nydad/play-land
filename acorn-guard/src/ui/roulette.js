/**
 * ui/index.js: pass {sfx,reducedMotion} as makeTray's seventh argument. On
 * upgradeRoll call tray.playUpgradeRoll(event, getSim()). Digit1/2 can first
 * try tray.pickTraitAt(0/1). tray.close() clears the reveal on pad exit/reset.
 * The tray sends pickTrait with the current plot, offerId and traitId.
 *
 * Standalone: mount createRoulette on the positioned tray, call showOffer with
 * its towerInfo on refresh and play(event, towerInfo) on a paid upgrade. play
 * resolves at reveal or cancellation. hide on context changes, destroy on teardown.
 * In audio/index.js route each sfx method through the live/sound/priority gate
 * to the corresponding createRouletteSfx(instrument) recipe. Allow tick starts
 * ~28 ms apart. The UI requests pick once the pad command succeeds.
 */
import './roulette.css';
import {art,button,el,label,number,visible} from './dom.js';
import {icon} from './icons.js';
import {SYMBOLS} from './slot/symbols.js';

const ring=['jackpot','up','trait','up','up','trait','up','up'];
const names={up:'강화',trait:'특성',jackpot:'대박'};
const steps=14, spinMs=990;

function makeTile(symbol,i) {
  const tile=el('span','ag-roll-tile');
  const angle=i*2*Math.PI/ring.length;
  tile.style.left=(50+38*Math.sin(angle))+'%';
  tile.style.top=(50-38*Math.cos(angle))+'%';
  tile.dataset.symbol=symbol;
  tile.title=names[symbol];
  if(symbol==='trait') tile.append(art('star'));
  else if(symbol==='jackpot') tile.append(art('gold'),art('elite'));
  else tile.append(art('acorn'),art('arrow'));
  return tile;
}

export function createRoulette(rootEl,{sfx,onPick,reducedMotion=false,offerHost=rootEl}={}) {
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>media.matches || (typeof reducedMotion==='function' ? reducedMotion() : reducedMotion?.matches ?? reducedMotion);
  const wheel=el('div','ag-roll-wheel');
  const tiles=ring.map(makeTile);
  const track=el('span','ag-roll-track');
  track.setAttribute('aria-hidden','true');
  track.append(...tiles);
  const face=el('span','ag-roll-face'), badge=el('span','ag-roll-badge');
  badge.setAttribute('role','status');
  const leaves=el('span','ag-roll-leaves');
  leaves.setAttribute('aria-hidden','true');
  for(let i=0;i<8;i++) {
    const leaf=el('i');
    leaf.style.setProperty('--angle',i*45+18+'deg');
    leaves.append(leaf);
  }
  const skipBtn=button('',skip,'ag-roll-skip');
  skipBtn.setAttribute('aria-label','강화 룰렛 결과 바로 보기');
  wheel.append(leaves,track,face,badge,skipBtn);
  wheel.hidden=true;
  rootEl.append(wheel);

  const choices=el('div','ag-roll-choices'), cards=el('div','ag-trait-cards');
  choices.append(el('b','','초소 특성 하나를 골라요'),cards);
  const receipt=el('div','ag-roll-receipt');
  receipt.setAttribute('role','status');
  choices.hidden=receipt.hidden=true;
  offerHost.append(choices,receipt);
  let info=null,offer=null,shownId=null,picked=false,lit=-1;
  let finish=null,resolveRoll=null,frame=0,dismiss=0,destroyed=false;

  function pickAt(index) {
    const option=offer?.options[index];
    if(choices.hidden || picked || !option || !onPick) return false;
    picked=true;
    const result=onPick(offer.offerId,option.id);
    if(result===false || result?.ok===false) {picked=false;return false;}
    for(const card of cards.children) card.disabled=true;
    sfx?.pick?.();
    return true;
  }
  function renderOffer() {
    const next=finish ? null : offer;
    if((next?.offerId ?? null)===shownId) return;
    shownId=next?.offerId ?? null;
    picked=false;
    cards.replaceChildren();
    visible(choices,!!next);
    if(!next) return;
    next.options.forEach((opt,i)=>{
      const card=button('',()=>{if(shownId===next.offerId) pickAt(i);},'ag-trait-card');
      card.setAttribute('aria-keyshortcuts',String(i+1));
      card.append(el('b','',opt.name),el('small','',opt.stacks+'중첩'),el('span','',opt.desc));
      cards.append(card);
    });
  }
  function showOffer(towerInfo) {
    if(destroyed) return;
    info=towerInfo;
    offer=info?.traitOffer ?? null;
    renderOffer();
  }
  function light(index) {
    if(lit>=0) tiles[lit].classList.remove('lit');
    lit=index;
    tiles[lit].classList.add('lit');
  }
  function endSpin() {
    cancelAnimationFrame(frame);
    finish=null;
    resolveRoll?.();
    resolveRoll=null;
  }
  function skip() {
    if(!finish) return false;
    finish();
    return true;
  }
  function hide() {
    clearTimeout(dismiss);
    endSpin();
    wheel.hidden=receipt.hidden=true;
    offer=info=null;
    renderOffer();
  }
  function play(event,towerInfo=info) {
    hide();
    if(destroyed || document.hidden) return Promise.resolve();
    info=towerInfo;
    offer=event.offer;
    const symbol=event.symbols;
    const matches=ring.map((s,i)=>s===symbol ? i : -1).filter(i=>i>=0);
    const target=matches[event.level%matches.length];
    const faceId=info?.branchId || info?.family || 'build';
    face.innerHTML=SYMBOLS[faceId]?.svg ?? icon(faceId);
    wheel.dataset.grade='';
    wheel.hidden=skipBtn.hidden=false;
    label(badge,'탭해 멈춤');

    return new Promise(resolve=>{
      resolveRoll=resolve;
      finish=()=>{
        endSpin();
        light(target);
        skipBtn.hidden=true;
        wheel.classList.toggle('ag-roll-still',!!reduced());
        wheel.dataset.grade=event.grade;
        label(badge,names[symbol]+' · '+event.level+'단계');
        sfx?.stop?.(event.grade);
        if(event.grade==='jackpot') sfx?.jackpot?.();
        if(event.granted?.length || event.refund>0) {
          receipt.replaceChildren(el('b','',names[symbol]+' · '+event.level+'단계'));
          for(const t of event.granted || []) {
            const chip=el('span','ag-trait-chip',t.name+' ×'+t.stacks);
            chip.title=t.desc;
            receipt.append(chip);
          }
          if(event.refund>0) receipt.append(el('span','','도토리 '+number(event.refund)+'개 돌려받았어요'));
          receipt.hidden=false;
        }
        renderOffer();
        dismiss=setTimeout(()=>{wheel.hidden=receipt.hidden=true;},
          event.grade==='normal' ? 1000 : 3200);
      };
      if(reduced()) {finish();return;}
      const start=performance.now();
      const indexAt=n=>(target-steps+n+ring.length*2)%ring.length;
      light(indexAt(0));
      sfx?.tick?.(0);
      let last=0;
      // Increasing intervals, one audible tick per displayed step even after a slow frame.
      function advance(now) {
        const t=(now-start)/spinMs;
        if(t>=1 || reduced()) {finish();return;}
        let n=last;
        while(n+1<steps) {
          const u=(n+1)/steps;
          if(t<0.36*u+0.64*u**3) break;
          n++;
        }
        if(n!==last) {light(indexAt(n));sfx?.tick?.(n);last=n;}
        frame=requestAnimationFrame(advance);
      }
      frame=requestAnimationFrame(advance);
    });
  }
  const onHidden=()=>{if(document.hidden) hide();};
  document.addEventListener('visibilitychange',onHidden);
  function destroy() {
    destroyed=true;
    hide();
    document.removeEventListener('visibilitychange',onHidden);
    wheel.remove();choices.remove();receipt.remove();
  }
  return {play,showOffer,pickAt,skip,hide,destroy};
}
