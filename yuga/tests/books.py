from util import *
for w,h in [(1280,800),(360,750)]:
 with game(w,h,mobile=w<720) as (p,e):
  ev(p," U.s=Y.start();"); ev(p,"U.view='live';U.prefs.pause=true; U.mode='wait'; Y.auto(s); Y.toNext(s); while(s.m<52) {Y.auto(s);Y.toNext(s)}; U.refresh()")
  for m in 'health growth daily services cases sources family child money diary album calendar'.split():
   x=ev(p,"U.book(data);return [U.$('#popup').scrollWidth,U.$('#popup').clientWidth,U.$('.modalBody').scrollWidth,U.$('.modalBody').clientWidth]",m)
   if m in ['child','health','family','album','money']:snap(p,m+str(w),120,False)
   if x[0]>x[1]+2 or x[2]>x[3]+2:print('Overflow',m,w,x)
   if m in ['health','growth','daily','services','cases','sources']:
    p.locator('#bookSearch').fill('NEVER')
    assert p.locator('#noMatch').is_visible()
    p.locator('#bookSearch').fill('')
  ev(p,"U.book('health','v');U.recordInfo('spit-1');U.recall('first-1');")
  a(p,'close')
  print(w,"done",e)
  assert not e
