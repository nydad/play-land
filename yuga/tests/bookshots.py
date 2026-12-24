from util import *
for w,hh in [(390,844),(1366,800)]:
 with game(w,hh,mobile=w<700) as (p,e):
  for seed in [266,5,75]:
   ev(p,"""U.s=Y.start({seed:data,job:'commute',home:'two',name:'봄이',kid:'bomi',parent:'엄마'});U.live()""",seed)
   for k in (['spit','hundred','roll','twohundred','dol','carestart','word','follow','talk','sickcall','school'] if seed==266 else ['word']):
    hit=ev(p,"""
    for(let i=0;i<580&&s.stage==='running';i++){
     let q=Y.toNext(s)
     if(!q)continue
     if(q.key===data||Y.view(s)?.slot===data){
      U.view='live';U.mode='wait';U.prefs.pause=true;U.refresh()
      return [q.key,q.id,s.d,Y.date(s),Y.view(s)?.title]
     }
     Y.auto(s,'read')
    }
    return []
    """,k)
    print(w,seed,k,hit)
    assert hit,k
    snap(p,'print-'+str(seed)+'-'+k+'-'+str(w),110)
    if k=='spit':assert hit[1]=='spit-2'
    ev(p,"Y.auto(s,'read')")
  assert not e
