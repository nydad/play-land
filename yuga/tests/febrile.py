from util import *
for w,hg in [(1366,850),(390,844),(320,640)]:
 with game(w,hg,mobile=w<500) as (p,e):
  route=ev(p,"""
   for(let i=1;i<64;i++){
    const x=Y.start({seed:i,job:'commute',home:'close',dob:'2026-07-01'})
    while(x.m<=25){
     let q=Y.toNext(x)
     if(!q)continue
     if(q.kind==='plan'){Y.prepare(x,Y.preset(x,'share','flex',10));continue}
     if(q.kind==='story'){
      const v=Y.view(x)
      if(v.slot==='sickcall'){
       if(!v.options[4].why&&v.id==='sickcall-1'){
        U.s=x;U.view='live';U.prefs.pause=true;U.mode='wait';U.refresh();U.persist()
        return [i,v.id,x.help.flex,v.options[4].usedWay.team]
       }
       break
      }
      const o=v.options.find(o=>!o.why&&Y.wayOf(o.code)==='work')
      if(o&&x.m>17){Y.choose(x,o.i);continue}
     }
     if(!Y.auto(x))throw Error('선택 실패')
    }
   }
   return null
  """)
  print(w,route)
  assert route
  snap(p,'rapid'+str(w))
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  a(p,'choice:4')
  assert ev(p,"return s.help.flex===data-1 && Y.replay(Y.save(s)).decisions.at(-1).team===true",route[2])
  snap(p,'rapidResult'+str(w))
  nexts=ev(p,"""
   const rows=[]
   while(s.m<29){
    const q=Y.toNext(s);if(!q)continue
    if(['recover-team','drawer-team'].includes(q.id))rows.push(q.id)
    Y.auto(s)
   }
   const x=Y.replay(Y.save(s))
   if(x.chosen.nextRing.id!=='drawer-team')throw Error('follow')
   return rows
  """)
  assert nexts==['recover-team','drawer-team'],nexts
  assert not e,e
