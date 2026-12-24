from util import *
for w,h in [(1366,800),(390,844),(360,760),(900,755),(1440,930)]:
 with game(w,h,mobile=w<710) as (p,err):
  ev(p,'U.s=Y.start(); U.live();')
  snap(p,'first'+str(w))
  ev(p,"let i=0;while(Y.view(s)?.slot!=='sickcall'&&++i<500){Y.auto(s);Y.toNext(s)};U.live()")
  snap(p,'fever'+str(w))
  ev(p,"Y.auto(s);Y.toNext(s);U.live()")
  snap(p,'after'+str(w))
  print(w,ev(p,"return {height:document.body.scrollHeight, width:document.body.scrollWidth}"))
  assert not err
