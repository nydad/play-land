from util import *
for w,h in [(1280,800),(360,750),(320,640)]:
 with game(w,h,mobile=w<720) as (p,e):
  ev(p," U.s=Y.start();"); ev(p,"U.view='live';U.prefs.pause=true; U.mode='wait'; Y.auto(s); Y.toNext(s); while(s.m<52) {Y.auto(s);Y.toNext(s)}; U.refresh()")
  for m in 'health growth daily services cases sources family child money diary album calendar'.split():
   x=ev(p,"U.book(data);return [U.$('#popup').scrollWidth,U.$('#popup').clientWidth,U.$('.modalBody').scrollWidth,U.$('.modalBody').clientWidth]",m)
   if m in ['child','health','family','album','money']:snap(p,m+str(w),120,False)
   assert x[0]<=x[1]+2 and x[2]<=x[3]+2,('Overflow',m,w,x)
   if m in ['health','growth','daily','services','cases','sources']:
    p.locator('#bookSearch').fill('NEVER')
    assert p.locator('#noMatch').is_visible()
    p.locator('#bookSearch').fill('')
  saved=ev(p,'return Y.save(s)')
  a(p,'book:daily:years')
  assert p.locator('details.yearRow').count()==10
  assert p.locator('details.yearRow[open]').count()==1
  assert '2026년 7월 1일' in p.locator('#popup').inner_text()
  ev(p,"for(const el of document.querySelectorAll('.yearRow'))el.open=true")
  assert ev(p,"return U.$('.modalBody').scrollWidth<=U.$('.modalBody').clientWidth+1")
  p.locator('#bookSearch').fill('첫돌')
  assert p.locator('.yearRow:visible').count()>=1
  snap(p,'years'+str(w),100,False)
  a(p,'book:health:whole')
  assert p.locator('.healthFile .bookRow').count()==39
  for key,num in [('v',15),('k',12),('care',12)]:
   a(p,'health:'+key)
   assert p.locator('.healthFile .bookRow').count()==num
  assert ev(p,'return Y.save(s)')==saved
  ev(p,"U.recordInfo('spit-1');U.recall('first-1');")
  a(p,'close')
  print(w,"done",e)
  assert not e
