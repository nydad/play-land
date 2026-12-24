/* 두 소절씩 주고받는 오르골과 작은 생활음. 모든 음은 기기에서 합성한다. */
'use strict';
globalThis.YugaSounds=(()=>{
 let ctx,master,inst,track,timer,beatAt=0,bar=0,scene='home',muted=false,enabled=false
 function ready(){
  if(!ctx){
   const Api=window.AudioContext||window.webkitAudioContext
   if(!Api)return false
   try{
    ctx=new Api()
    master=ctx.createGain();master.gain.value=muted?0:.62;master.connect(ctx.destination)
    inst=ctx.createGain();inst.gain.value=.78;inst.connect(master)
    track=ctx.createGain();track.gain.value=enabled?.28:0;track.connect(master)
   }catch{ctx=null;return false}
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  return true
 }
 const freq=k=>440*2**((k-69)/12)
 function pluck(k,when,decay=.28,amount=.09,voice='sine',dst=inst,high=0){
  if(!ctx||!Number.isFinite(k)||muted)return
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+.007+Math.max(0,when),f=freq(k)
  o.type=voice;o.frequency.setValueAtTime(f,t)
  if(high)o.frequency.exponentialRampToValueAtTime(freq(k+high),t+.042)
  g.gain.setValueAtTime(.0001,t)
  g.gain.linearRampToValueAtTime(amount,t+.012)
  g.gain.exponentialRampToValueAtTime(.00008,t+decay)
  o.connect(g);g.connect(dst);o.start(t);o.stop(t+decay+.02)
 }
 function wood(offset=.0,freq=1300,dur=.025){
  const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*dur),ctx.sampleRate),a=b.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=(.5-Math.random())*(1-i/a.length)**2*.29
  let o=ctx.createBufferSource(),lp=ctx.createBiquadFilter()
  o.buffer=b;lp.type='bandpass';lp.frequency.value=freq;lp.Q.value=1.4
  o.connect(lp);lp.connect(inst);o.start(ctx.currentTime+offset)
 }
 function sound(name,i){
  if(muted||!ready())return
  let chime=(seq,len=.09,vol=.1)=>seq.forEach((k,i)=>k&&pluck(k,len*i,.6,vol))
  switch(name){
   case 'start':chime([64,67,72,74,76,79],.074,.105);pluck(48,0,.83,.11,'triangle');break
   case 'plan':pluck(69,0,.12,.1,'sine',inst,3);wood();break
   case 'select':pluck(67,.01,.18,.1,'sine',inst,2);wood();break
   case 'gain':chime([72,76,79,84],.072,.075);break
   case 'ok':chime([67,72,76],.061,.08);break
   case 'story':pluck(60,0,.24,.075);pluck(67,.06,.32,.065);break
   case 'page':wood(0,1400,.085);wood(.037,720,.125);break
   case 'shutter':wood(0,620,.055);wood(.07,2800,.11);pluck(82,.09,.075,.045);break
   case 'call':chime([76,81,0,76,81],.11,.045);break
   case 'chat':chime([81,76],.074,.067);break
   case 'milestone':chime([60,64,67,72,76,79,0,84],.095,.094);pluck(48,0,1.26,.092,'triangle');break
   case 'letter':wood(0,1320,.136);pluck(74,.09,.58,.087);break
   case 'beat':{
    const n=[55,67,79][i]
    pluck(n,0,.5,.28,'triangle')
    pluck(n+12,.009,.21,.08)
    wood(.015,600+700*i,.052)
    break
   }
   case 'end':chime([74,72,67,64,62,64,67,72],.18,.103);pluck(48,0,1.8,.13,'triangle');break
   default:pluck(72,0,.085,.061,'triangle',inst,-3)
  }
 }
 // 6/8. The first and second phrase share a contour. At night the texture thins.
 const score=[
  [48,55,64, 76,0,74,72,0,67],[47,55,62, 74,0,71,0,67,0],
  [45,52,60, 69,72,0,76,0,79],[43,55,64, 76,0,0,67,0,0],
  [41,53,60, 72,0,76,74,0,72],[40,55,59, 71,0,67,0,64,0],
  [38,53,57, 65,0,69,72,0,69],[43,53,59, 67,0,0,0,0,0],
  [48,55,64, 64,67,72,74,0,76],[47,55,62, 74,0,0,71,0,67],
  [45,52,60, 69,0,72,76,79,0],[43,52,60, 84,0,79,76,0,0],
  [41,53,60, 77,0,76,72,0,69],[43,53,62, 67,71,74,72,0,71],
  [48,55,64, 72,0,0,67,0,64],[48,55,62, 60,0,0,0,0,0],
  [41,48,57, 69,0,0,72,0,76],[43,50,59, 71,0,74,0,0,79],
  [40,48,55, 76,0,72,71,0,67],[45,52,60, 69,0,0,0,0,0],
  [38,48,57, 62,0,65,69,0,72],[43,53,59, 71,0,67,74,0,71],
  [48,55,60, 72,0,0,0,0,0],[48,55,64, 0,0,0,0,0,0]
 ]
 function arrange(){
  if(!enabled||muted||!ctx||document.hidden)return
  let night=scene==='night',stride=night?.421:scene==='play'?.272:.346
  let shift=scene==='play'?2:night?-5:0
  let [bass,a,b,...top]=score[bar%score.length]
  let start=Math.max(ctx.currentTime+.08,beatAt)
  pluck(bass+shift,start-ctx.currentTime,1.8,.148,'triangle',track)
  if(!night)pluck(bass+12+shift,start-ctx.currentTime+stride*3,.9,.083,'sine',track)
  for(let j of [1,2,4,5]){
   if(night&&j>2)continue
   let pitch=(j===2||j===4?b:a)+shift
   pluck(pitch,start+stride*j-ctx.currentTime,.91,j<4?.083:.061,'sine',track)
  }
  top.forEach((n,j)=>{
   if(!n)return
   let t=start+j*stride-ctx.currentTime+.018
   pluck(n+shift,t,1.05,.13,'sine',track)
   if(!night)pluck(n+shift+12,t,.42,.019,'sine',track)
  })
  beatAt=start+6*stride;bar++
  timer=setTimeout(arrange,Math.max(120,(beatAt-ctx.currentTime-.32)*1000))
 }
 function settings(soundOn,musicOn,where=scene){
  const playing=!muted&&enabled
  muted=!soundOn;enabled=musicOn;scene=where
  if(!ctx&&(!playing&&(!enabled||muted)||!ready()))return
  if(!muted&&ctx.state==='suspended'&&!document.hidden)ctx.resume().catch(()=>{})
  const now=ctx.currentTime
  master.gain.setTargetAtTime(muted||document.hidden?.0001:.62,now,.028)
  track.gain.setTargetAtTime(enabled?.28:.0001,now,.14)
  if(!enabled||muted||document.hidden){clearTimeout(timer);timer=0;return}
  if(!timer){beatAt=Math.max(ctx.currentTime,beatAt);arrange()}
 }
 document.addEventListener('visibilitychange',()=>{if(ctx)settings(!muted,enabled,scene)})
 return {ready,sound,settings}
})()
