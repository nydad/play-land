from util import *
with game() as (p,err):
 for w,h in [(1366,768),(390,844),(844,390),(768,1024),(1024,768),(360,680)]:
  p.set_viewport_size(dict(width=w,height=h))
  snap(p,'newfront'+str(w))
 assert not err
