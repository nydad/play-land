from util import *
for w,h in [(1280,800),(375,812)]:
 with game(w,h,mobile=w<700) as (p,errs):
  a(p,'new')
  a(p,'setup:1')
  a(p,'config:home:close')
  a(p,'setup:2')
  a(p,'start')
  assert ev(p,'return Y.view(s).slot')=='first'
  a(p,'choice:0')
  snap(p,'done'+str(w))
  a(p,'next')
  p.wait_for_timeout(360)
  print(w,ev(p,'return [s.d,s.actions,s.prompt]'))
  a(p,'plan')
  snap(p,'plan'+str(w))
  a(p,'weekday:4')
  a(p,'addAct:book')
  a(p,'setPlan')
  if w<700: a(p,'menu')
  a(p,'files')
  a(p,'store:one')
  a(p,'close')
  print(ev(p,'return Y.replay(U.slot()).actions'))
  for x in ['camera','match','grab','album','start','beat','school','bag']:
   done=ev(p,"let count=0;while(count++<520 && s.stage==='running' && s.prompt?.key!==data){Y.auto(s);Y.toNext(s)}; U.prefs.pause=false; U.mode='wait'; U.refresh(); return [s.d,s.prompt?.key]",x)
   assert done[1]==x,done
   snap(p,x+str(w),130)
   if x=='camera':
    a(p,'pose:1')
   if x=='grab':
    for k in ['heart','ball','pencil']: a(p,'pack:'+k)
   if x=='album':p.locator('.photoTile').first.click()
   if x=='match':
    for i in ev(p,'return Array.from(new Set(s.prompt.tiles)).flatMap(k=>s.prompt.tiles.flatMap((z,i)=>z===k?[i]:[]))'):a(p,'pairTile:'+str(i))
   if x=='beat':
    a(p,'listen')
    p.wait_for_timeout(3600)
    for k in ev(p,'return s.prompt.notes'):a(p,'soundkey:'+str(k))
   if x=='bag':
    for k in ['map','tag','slippers','bottle','note']:a(p,'pack:'+k)
   if x in ['start','school']:
    a(p,'fill')
    snap(p,x+'plan'+str(w),100)
    a(p,'setRoute')
   else:a(p,'finishGame')
   assert ev(p,'return Y.replay(U.slot()).d===s.d')
  assert not errs,errs
