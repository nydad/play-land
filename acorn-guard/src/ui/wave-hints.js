import {label, visible} from './dom.js';

export function stageNotices(queue,current,now) {
  const keep=n=>n.kind==='evolve' || n.kind==='resist';
  const waiting=queue.filter(keep);
  if (current && keep(current) && current.ends>now) waiting.unshift({...current,duration:current.ends-now});
  return waiting;
}

// A tap holds the hint open this long (ms). It also lists the forecast's roads whole (3.2.2: on every screen; the collapsed panel shows each road as a
// brief), which take a moment to read.
const EXPAND_MS=6000;

export function makeWaveHints(button, preview, hint) {
  let wave, current='', rotateAt=0, expandedUntil=0;
  let lastText, lastHeading, lastExpanded;

  function draw() {
    const expanded=expandedUntil>0;
    const heading=preview.hidden?'':preview.title;
    if(current===lastText && heading===lastHeading && expanded===lastExpanded) return;
    lastText=current;lastHeading=heading;lastExpanded=expanded;
    const chars=Array.from(current);
    label(hint,!expanded && chars.length>22 ? chars.slice(0,21).join('')+'…' : current);
    // 3.2.2: a forecast with no hint to read is still tapped (it lists its roads whole): the button is enabled whenever it shows.
    const tappable=!!current || !preview.hidden;
    visible(hint,!!current);
    visible(button,tappable);
    button.disabled=!tappable;
    button.setAttribute('aria-expanded',String(expanded));
    button.setAttribute('aria-label',[heading,current,tappable && (expanded?'접기':'펼쳐 보기')].filter(Boolean).join(' · '));
  }
  button.onclick=()=>{
    const now=performance.now();
    expandedUntil=expandedUntil ? 0 : now+EXPAND_MS;
    rotateAt=(expandedUntil || now)+3000;
    draw();
  };
  return {
    reset() {
      wave=undefined;current='';expandedUntil=rotateAt=0;
      draw();
    },
    update(nextWave, candidates) {
      const now=performance.now(), lines=[...new Set(candidates.filter(Boolean))];
      if(nextWave!==wave) {
        wave=nextWave;
        if(!expandedUntil) current='';
      }
      if(now>=expandedUntil) {
        expandedUntil=0;
        const index=lines.indexOf(current);
        if(index<0 || now>=rotateAt) {
          current=lines[index+1] || lines[0] || '';
          rotateAt=now+3000;
        }
      }
      draw();
    },
  };
}
