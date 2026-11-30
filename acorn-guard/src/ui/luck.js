import { FEVER } from '../data/constants.js';
import { FEEL } from '../view/feel.js';
import { art, bar, cachedArt, flag, label, visible } from './dom.js';

export const feverEffect='초소 공격 속도 +'+Math.round((FEVER.rate-1)*100)+'%, 대장 이동 속도 +'+Math.round((FEVER.speed-1)*100)+'%';
export const feverNotice=(seconds=FEVER.duration)=>seconds+'초 동안 '+feverEffect;
export const feverFill='연속 처치로 채워요';
export const modifiers = {
  gold: ['황금 웨이브', 'gold', '도토리가 두 배예요'],
  swarm: ['떼거리 웨이브', 'ant', '작은 친구들이 떼로 와요'],
  rush: ['급행 웨이브', 'rush', '친구들이 더 빨리 와요'],
  surge: ['몰이 웨이브', 'warn', '한 길로 몰려와요. 그 길 초소를 키워요'],
};
// Ground lanes by burrow side, for the surge lane of a wave (v2).
export const laneNames = { N: '북쪽', E: '동쪽', W: '서쪽', S: '남쪽' };
const rewards = {
  shower: ['도토리 폭죽', 'coin'], ult: ['폭격 충전', 'ult'], fever: ['피버!', 'fever'],
  star: ['행운 별!', 'sparkle'], xp: ['경험치 선물', 'hero'], rain: ['도토리 비', 'rain'],
};

export function makeLuckHud(root, reduced, onReveal, onReelEnd) {
  const gauge = root.querySelector('.ag-fever'), fill = gauge.querySelector('i');
  const gaugeText = gauge.querySelector('b'), description=gauge.querySelector('small');
  const edge = root.querySelector('.ag-gold-edge'), reel = root.querySelector('.ag-reel');
  const win=reel.querySelector('.ag-reel-window'), prize=reel.querySelector('.ag-reel-strip'), caption=reel.querySelector('b');
  const basket=art('crate');
  const reelArt=cachedArt();
  basket.classList.add('ag-basket');
  win.prepend(basket);
  let ring = -1, duration = FEVER.duration, timer, cycling, flash;

  function sync(fever) {
    const active = fever.t > 0;
    flag(edge, 'active', active);
    flag(gauge, 'active', active);
    flag(gauge, 'near', !active && fever.gauge >= 0.8);
    const remaining = active ? Math.min(100, Math.ceil(100 * fever.t / duration)) : 0;
    const percent = active ? remaining : Math.round(fever.gauge * 100);
    bar(fill, percent / 100);
    const seconds=Math.ceil(fever.t);
    if (gauge._percent !== percent || gauge._active !== active || gauge._seconds !== seconds) {
      gauge._percent = percent; gauge._active = active; gauge._seconds=seconds;
      gauge.setAttribute('aria-valuenow', percent);
      gauge.setAttribute('aria-valuetext', active ? '피버 ' + seconds + '초 · '+feverEffect : feverFill+' · '+percent + '%');
      label(description,active ? feverEffect : feverFill);
      gauge.title=active ? feverEffect : feverFill;
      label(gaugeText, active ? '피버 '+seconds + '초' : '피버');
    }
    if (remaining !== ring) {
      ring = remaining;
      gauge.style.setProperty('--remaining', remaining + '%');
    }
  }
  function cancelReel() {
    clearTimeout(timer);clearInterval(cycling);
    visible(reel, false);
    flag(reel, 'landed', false);
  }
  function roll({reel: order, result}) {
    const stop = order.indexOf(result);
    if (stop < 0 || !rewards[result]) return false;
    cancelReel();
    prize.replaceChildren();
    visible(reel,true);
    label(caption,'바구니를 열어요');
    const land=()=>{
      clearInterval(cycling);
      flag(reel,'landed',true);
      prize.replaceChildren(reelArt(rewards[result][1]));
      label(caption,rewards[result][0]);
      onReveal?.(result);
      timer = setTimeout(() => { cancelReel(); onReelEnd(); }, 1050);
    };
    if (reduced.matches) land();
    else {
      let i=0;
      const advance=()=>prize.replaceChildren(reelArt(rewards[order[i++%order.length]][1]));
      advance(); cycling=setInterval(advance,90); timer=setTimeout(land,FEEL.reelTime*1000);
    }
    return true;
  }
  return {
    sync, roll, cancelReel,
    startFever(dur) { duration = dur || FEVER.duration; },
    jackpot() {
      if (root.classList.contains('ag-no-flash')) return;
      flash?.cancel();
      flash = edge.animate([{opacity:reduced.matches ? 0.28 : 0.87}, {}], {duration:450});
    },
    reset() {
      cancelReel(); flash?.cancel(); duration = FEVER.duration;
      flag(edge, 'active', false);
    },
  };
}
