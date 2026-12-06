import { roadLegs, sampleRoute } from '../sim/world.js';

export function road(context,leg) {
  const {route,from,to}=leg;
  const point=sampleRoute(route,from,{});
  context.beginPath();
  context.moveTo(point.x,point.z);
  for(let i=1;i<route.lengths.length-1 && route.lengths[i]<to;i++) {
    if (route.lengths[i]>from) context.lineTo(route.points[i][0],route.points[i][1]);
  }
  sampleRoute(route,to,point);
  context.lineTo(point.x,point.z);
  context.stroke();
}

export function mapBackground(bg,map,routes,scale,tx,ty) {
  let cached, legs;
  function area(context,rect,color) {
    context.fillStyle=color;
    context.fillRect(rect[0],rect[1],rect[2]-rect[0],rect[3]-rect[1]);
  }
  // openRegions: 3.4.0 the endless forest's open regions (sim.openRegions; a clearing still closed stays forest), or null: the map's regions of the
  // stages reached (every one in endless). The background is drawn again when the open roads or regions change (a forestShift).
  return function draw(s,openRegions=null) {
    const key=s.mode+'|'+s.chapter+'|'+s.openPaths.join(',')+'|'+(openRegions?.length ?? '');
    if(key !== cached) {
      cached=key;
      bg.setTransform(1,0,0,1,0,0);
      bg.fillStyle='#586648'; bg.fillRect(0,0,256,256);
      bg.setTransform(scale,0,0,scale,tx,ty);
      for(const region of openRegions ?? map.regions) if(openRegions || region.chapter<=s.chapter || s.mode==='endless') area(bg,region.rect,'#c1c67c');
      bg.lineJoin='round'; bg.lineCap='round';
      bg.strokeStyle='#a8784b'; bg.lineWidth=2.3;
      legs=roadLegs(routes,s.openPaths);
      for(const leg of legs) road(bg,leg);
    }
    return legs;
  };
}
