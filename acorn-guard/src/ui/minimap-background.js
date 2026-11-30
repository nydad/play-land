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
  return function draw(s) {
    const key=s.mode+'|'+s.chapter+'|'+s.openPaths.join(',');
    if(key !== cached) {
      cached=key;
      bg.setTransform(1,0,0,1,0,0);
      bg.fillStyle='#586648'; bg.fillRect(0,0,256,256);
      bg.setTransform(scale,0,0,scale,tx,ty);
      for(const region of map.regions) if(region.chapter<=s.chapter || s.mode==='endless') area(bg,region.rect,'#c1c67c');
      for(const water of map.water) if(water.chapter<=s.chapter) area(bg,water.rect,'#70bdcb');
      bg.lineJoin='round'; bg.lineCap='round';
      bg.strokeStyle='#a8784b'; bg.lineWidth=2.3;
      legs=roadLegs(routes,s.openPaths);
      for(const leg of legs) road(bg,leg);
      for(const bridge of map.bridges) if(bridge.chapter<=s.chapter) area(bg,bridge.rect,'#ad8057');
    }
    return legs;
  };
}
