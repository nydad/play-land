// 3.6.0 불 통나무, aimed: where the burning log would be set down shows before the press. While the gauge is full the sim keeps its pick fresh (s.hero.logPreview:
// {pathId, at, id, boss, count, x, z}, ten times a second, null when no road is near or no wave runs), and a soft orange ring pulses on the ground there,
// about the log's own width (LOG_AIM.r, 1.3 m); when the pick is a leader the ring is a quarter wider and brighter, with a pale outer ring. A spot on the
// ground, not a path: the owner asked in 3.0.2 for the green log arrows on the road to go, and they stay gone.
// Drawn through the effects' ring layer (fx.mark, fx.glow: no layer and no draw call of its own) and only as far as the frame affords: the crowded rung
// draws the ring alone, the phone's economy rung the ring and its warm core, the full rung adds the leader's outer ring and a glow. Nothing allocates.
// A preview without a place (the shape before 3.6.0, {pathId, at, dist}) draws nothing.
// 3.6.0 손맛 한 방: the orange ring was lost on the tan road and the autumn grass (a screens probe found it unseen), so it is cream now (ring), with a
// warm gold core and a gold outer ring for a leader (hot), over a dark bark outline (edge, `edgeAlpha`, `edgeR` × the ring's radius) drawn on every
// rung, the crowded one too; the ring's strength breathes from `alpha` to `alpha` + `pulse`. Still marks: no layer and no draw call of its own.
export const LOG_AIM=Object.freeze({r:1.3,leader:1.25,ring:0xfff2d0,core:0xffd27a,hot:0xffe08a,edge:0x3b2412,edgeAlpha:0.55,edgeR:1.08,
  alpha:0.7,pulse:0.22,rate:4.2,lift:0.074});

// fx: the effects; hero: s.hero; ground(x, z): the ground's height there; time: the view's clock; motion: feel.motion (½ with reduced motion: the
// pulse is half as deep); flash: feel.flash (the glow's strength, 0 with the flashes off). Returns whether it drew.
export function drawLogAim(fx,hero,ground,time=0,motion=1,flash=1) {
  const aim=hero?.ultReady ? hero.logPreview : null;
  if(!aim || !Number.isFinite(aim.x) || !Number.isFinite(aim.z)) return false;
  const leader=!!aim.boss,r=LOG_AIM.r*(leader ? LOG_AIM.leader : 1),y=ground(aim.x,aim.z)+LOG_AIM.lift;
  const pulse=0.5+0.5*Math.sin(time*LOG_AIM.rate)*motion,size=r*(1+0.05*pulse);
  // The dark outline lies under the ring (a little lower) and shows past both its edges.
  fx.mark(aim.x,y-0.002,aim.z,size*LOG_AIM.edgeR,LOG_AIM.edge,LOG_AIM.edgeAlpha,0.74);
  fx.mark(aim.x,y,aim.z,size,LOG_AIM.ring,LOG_AIM.alpha+LOG_AIM.pulse*pulse,0.86);
  if(fx.crowded) return true;
  fx.mark(aim.x,y+0.002,aim.z,r*0.9,LOG_AIM.core,(leader ? 0.2 : 0.12)*(0.6+0.4*pulse),0.001);
  if(fx.economy) return true;
  if(leader) fx.mark(aim.x,y+0.004,aim.z,r*1.2*(1+0.04*pulse),LOG_AIM.hot,0.3+0.25*pulse,0.95);
  fx.glow(aim.x,y+0.35,aim.z,(leader ? 0.95 : 0.7)*(0.85+0.15*pulse),LOG_AIM.ring,0.28*flash);
  return true;
}
// 3.7.0 솔숲: when the sim aims at a crowd on resin (the preview's `resin`, combat.logTarget's c.logAimTag) '송진!' pops over the ring once, as the
// aim moves onto it. numbers: the number layer; hero: s.hero in a wave or its countdown, else null (the tag waits for the next move onto resin).
// Returns whether the aim is on resin.
export const RESIN_TAG=Object.freeze({id:'logResin',over:1.1});
let tagged=false;
export function logAimTag(numbers,hero,ground) {
  const aim=hero?.ultReady ? hero.logPreview : null, resin=aim?.resin===true && Number.isFinite(aim.x) && Number.isFinite(aim.z);
  if(resin && !tagged) numbers.add(RESIN_TAG.id,0,aim.x,ground(aim.x,aim.z)+LOG_AIM.lift+RESIN_TAG.over,aim.z,'resinAim');
  tagged=resin;
  return resin;
}
