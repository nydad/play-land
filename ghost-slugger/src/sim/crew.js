// Specialists occupy different lanes from the brawlers. All attacks reserve
// the normal crowd tokens. Interrupting a wind-up cancels its projection.
import { clamp, bodyW } from '../core/util.js'
import { inMelee,meleeBounds } from './marks.js'

export function crewBrain(w,e,dt,down,seek,startTell){
  const p=w.player, role=e.def.ai
  const dx=Math.abs(e.x-p.x), dy=Math.abs(e.y-p.y), side=e.x<p.x?-1:1
  const haste=e.howled>w.time
  const ready=e.cd<=0&&!down
  const tryAttack=(kind,tell,token='melee')=>{
    if(!ready||!w.takeToken(e,token))return
    startTell(w,e,kind,tell)
    if(e.st!=='tell')return
    e.vx=e.vy=0
    e.hitDone=false
    if (kind==='pike'||kind==='blades'||kind==='arrow'||kind==='bite'){
      const len=kind==='arrow'?280:kind==='blades'?76:kind==='pike'?96:56
      const lane=meleeBounds(e,len,kind==='blades'?11:kind==='bite'?12:8,0)
      e.aim={kind:'lane',...lane,life:e.tell+0.02,t:0,source:e,attack:kind}
      w.hazards.push(e.aim)
    }
    if(kind==='drum'||kind==='prayer') {
      e.aim={kind:'mark',x:e.x,y:e.y,r:kind==='drum'?64:122,t:0,life:e.tell,source:e,attack:kind}
      w.hazards.push(e.aim)
    }
    if (kind==='arrow')w.sfx('windup',{dur:e.tell})
    if (kind==='prayer')w.sfx('haste')
    if (kind==='drum')w.sfx('stomp')
    if (kind==='blades')w.sfx('cut',{n:0})
  }
  const line=(dist,pace,reach=8)=>{
    const tx=clamp(p.x+side*dist,w.left+9,w.right-9)
    const ty=ready?p.y:clamp(p.y+(e.seed>0.5?1:-1)*18,w.floor[0],w.floor[1])
    seek(w,e,tx,ty,pace)
    return ready&&dy<=reach
  }
  if(role==='pike') {
    // Give ground behind the front line. Inside the point the shaft can
    // only shove, outside it the long forward step catches a stationary bat.
    if(line(67,dx<35?0.6:1.1)&&dx<=97) tryAttack('pike',dx<29?0.42:0.6)
  } else if(role==='cavalry'){
    if(line(138,1.2,11)&&dx<=260) tryAttack('lunge',e.def.lunge.tell)
  } else if(role==='duelist'){
    // Approach diagonally and cut back across the same patch, with a real
    // gap after the return stroke. The second target is locked on the turn.
    if(line(38,1.18,10)&&dx<81) tryAttack('blades',e.def.atk.tell)
  } else if(role==='spider'){
    if(line(24,1.15,11)){
      if(dx<54)tryAttack('bite',e.def.atk.tell)
      else if(dx>75&&dx<205)tryAttack('shot',e.def.shot.tell,'ranged')
    }
  } else if(role==='drummer'){
    if(line(46,0.98,18)&&(dx<64||(!haste&&e.t>1.5)))tryAttack('drum',e.def.atk.tell)
  } else {
    const isShaman=role==='shaman', rocket=role==='rocketeer'
    if(isShaman && !(e.prayer>w.time) && w.enemies.some(o=>o!==e&&!o.dead&&!o.ally&&!o.def.boss)){
      seek(w,e,p.x+side*112,(w.floor[0]+w.floor[1])/2,0.85)
      if(ready)tryAttack('prayer',1.12,'ranged')
      return
    }
    if(line(rocket?116:154,dx<70?1.24:0.82,rocket?62:9)&&dx<244)
      tryAttack(role==='archer'?'arrow':'shot',e.def.shot.tell,'ranged')
  }
}

const damage=(e,n)=>Math.round(n*e.dmgMul)
export function crewStart(w,e) {
  e.frame=e.def.sprite[3]
  const kind=e.kind
  e.t=0
  e.hitDone=false
  switch(kind){
    case 'arrow': {
      const q=e.def.shot
      w.shots.push({owner:'e',kind:'arrow',x:e.x+e.dir*24,y:e.y,z:38,vx:e.dir*q.speed*(w.run.gate>=9?1.2:1),
        vy:0,vz:0,r:4,dmg:damage(e,q.dmg),life:2,reflect:true,from:e,color:'#ffcf3f'})
      w.sfx('shoot')
      e.act=0.15
      break
    }
    case 'drum':
    case 'prayer': {
      const buff=kind==='prayer'
      const color=buff?'#7dffbf':'#ffb052'
      w.sfx(buff?'shield':'stomp')
      for(const o of w.enemies) {
        if(o===e||o.dead||o.ally||o.def.boss||o.bounty||o.st==='enter')continue
        if(Math.hypot(e.x-o.x,(e.y-o.y)*1.6)>130) continue
        if(buff) o.blessed=w.time+5.5
        else o.howled=w.time+3.2
        w.addFx({type:'ring',x:o.x,y:o.y,z:26,color,life:0.32,r:24})
      }
      if(buff)e.prayer=w.time+6.5
      else {
        const p=w.player
        if(Math.hypot(p.x-e.x,(p.y-e.y)/0.42)<64&&p.z<22)w.hurt(damage(e,11),e,{kb:170,down:true})
        w.shake=Math.max(w.shake,4)
      }
      w.addFx({type:'ring',x:e.x,y:e.y,z:2,flat:true,r:buff?122:64,color,life:0.4})
      e.act=0.3
      break
    }
    case 'pike':
    case 'bite':
    case 'blades': {
      const sword=kind==='blades'
      e.act=sword?0.22:0.15
      e.vx=e.dir*(sword?254:kind==='bite'?146:160)
      w.sfx(sword?'cut':kind==='bite'?'foxcut':'bigswing', {n:e.sub})
      break
    }
    default:return false
  }
  return true
}
export function crewAct(w,e){
  if(e.kind==='shot'||e.kind==='lunge') return false
  const a=e.def.atk, sword=e.kind==='blades'
  if(e.kind==='pike'||sword||e.kind==='bite'){
    const p=w.player
    if(!e.hitDone && p.z<(e.kind==='bite'?16:32)&&inMelee(meleeBounds(e,a.range,a.depth,0),p)){
      const n=sword&&e.sub?11:e.kind==='pike'&&Math.abs(p.x-e.x)<26?6:a.dmg
      if(w.hurt(damage(e,n),e,{dir:e.dir,kb:a.kb,down:sword&&e.sub>0}))e.hitDone=true
    }
  }
  if(e.t>=e.act) {
    e.vx=e.vy=0
    e.t=0
    if(sword && !e.sub) {
      e.sub=1
      e.dir=Math.sign(w.player.x-e.x)||-e.dir
      e.st='tell'
      e.tell=0.34
      e.aim={kind:'lane',...meleeBounds(e,76,11,0),life:e.tell,t:0,source:e,attack:e.kind}
      w.hazards.push(e.aim)
    } else {
      e.st='rec'
      e.rec=a?.rec??0.65
    }
  }
  return true
}

// Two-pass separation after all AIs have moved. Adjust idle feet first,
// never drag a telegraph, a launched body, a victim or a boss off its mark.
export function spreadCrowd(w){
  const actors=w.enemies.filter(e=>!e.dead&&!e.ally&&e.st!=='enter'&&e.st!=='down'&&e.st!=='air'&&e.st!=='grabbed'&&!e.hidden&&e.z<6)
  const mobile=e=>!e.bounty&&!e.def.boss&&(e.st==='move'||e.st==='rec')
  for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++){
    const a=actors[i],b=actors[j],dx=a.x-b.x,dy=a.y-b.y
    const gap=Math.max(30,bodyW(a)+bodyW(b)+9)
    if(Math.abs(dx)>=gap||Math.abs(dy)>=17)continue
    const ma=mobile(a),mb=mobile(b)
    if(!ma&&!mb)continue
    const s=Math.sign(dx)||1,t=Math.sign(dy)||1
    const shift=Math.min(0.93,(gap-Math.abs(dx))*0.14),drift=Math.min(0.53,(17-Math.abs(dy))*0.095)
    if(ma){
      a.x=clamp(a.x+s*shift,w.left,w.right)
      a.y=clamp(a.y+t*drift,w.floor[0],w.floor[1])
    }
    if(mb){
      b.x=clamp(b.x-s*shift,w.left,w.right)
      b.y=clamp(b.y-t*drift,w.floor[0],w.floor[1])
    }
  }
}
