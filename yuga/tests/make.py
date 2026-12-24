from util import *
with game() as (p,er):
 for w,h in [(1366,768),(390,844),(360,730),(844,390),(768,1024),(1024,768)]:
  p.set_viewport_size(dict(width=w,height=h))
  ev(p,"U.fresh()")
  snap(p,'birth'+str(w),120)
  a(p,'config:kid:maru')
  a(p,'config:parent:아빠')
  p.fill('#childname','새봄')
  a(p,'setup:1')
  snap(p,'life'+str(w),120)
  a(p,'setup:2')
  snap(p,'just'+str(w),120)
  assert not er
 ev(p,'U.fresh()')
 a(p,'quick')
 assert ev(p,"return s.prompt.kind")== 'story'
 assert not er
