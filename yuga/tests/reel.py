"""Check all presets against real saves, plus mouse, touch, and keyboard transitions."""
from util import *
file=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/scenes.html').resolve()
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
class GamePage(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory=file.parent,**kw)
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path!='/'+file.name:return self.send_error(404)
  return super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),GamePage)
Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)+'/'+file.name

@contextmanager
def play_local(width,height):
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
  ctx=br.new_context(viewport=dict(width=width,height=height),locale='ko-KR',has_touch=width<681,is_mobile=width<681)
  p=ctx.new_page()
  errors=[]
  def failed(e):
   errors.append(str(e)[:170])
   print('error',errors[-1])
  def route(r):
   if r.request.url==origin:return r.continue_()
   failed('unexpected request '+r.request.url[:60])
   return r.abort()
  p.on('pageerror',failed)
  p.route('**/*',route)
  p.goto(origin)
  p.evaluate('document.fonts.ready')
  p.set_default_timeout(7000)
  try:
   yield p,errors
   assert not errors,errors
  finally:br.close()

for w,hgt in [(1366,860),(390,844),(320,640),(768,700),(640,430),(1024,625)]:
 with play_local(w,hgt) as (p,err):
  assert ev(p,'return globalThis.YugaEdition')=='scenes'
  ev(p,'localStorage.setItem("yuga.2.stable.current","untouched"); U.prefs.sound=false')
  assert ev(p,'return U.pop.open && !!U.pop.querySelector(".reelGrid")')
  metrics=[]
  for k in range(7):
   if k:a(p,'reelTab:'+str(k))
   if w in [1366,390,320] or k in [0,2]:snap(p,'reel'+str(w)+'-'+str(k),65,False)
   counts=ev(p,"""const b=U.pop.querySelector('.modalBody')
   return [b.clientWidth,b.scrollWidth,b.scrollHeight-b.clientHeight,b.querySelectorAll('.reelCard').length,b.querySelectorAll('.missing').length,b.querySelector('[aria-pressed=true]').textContent]""")
   assert counts[0]==counts[1] and counts[3:5]==[6,0],counts
   metrics.append(counts[2])
  print('size',w,hgt,'vertical overflow',metrics,flush=True)
  if w not in [1366,390]:continue
  a(p,'reelTab:0')
  a(p,'reelPick:0')
  assert ev(p,'return s.prompt.id')=='sickcall-1'
  snap(p,'reel'+str(w)+'fever',70,False)
  a(p,'choice:4')
  assert ev(p,'return U.mode')=='result'
  a(p,'menu')
  a(p,'openReel')
  a(p,'reelTab:1')
  a(p,'reelPick:11')
  snap(p,'reel'+str(w)+'confirmation',65,False)
  p.keyboard.press('Escape')
  assert ev(p,'return !!U.pop.querySelector(".reelGrid") && U.mode==="result"')
  a(p,'reelPick:11')
  a(p,'reelStart:11')
  assert ev(p,'return s.prompt.key')=='grab'
  p.reload()
  p.evaluate('document.fonts.ready')
  assert ev(p,'return U.pop.open && !!U.pop.querySelector(".reelTab[data-act=\\"reelTab:1\\"][aria-pressed=true]")')
  a(p,'resume')
  assert ev(p,'return s.prompt.key')=='grab'
  checks=ev(p,"""
  U.prefs.sound=false
  const sceneKey=p=>Y.familyGame(p)?p.occasion:(p.id||p.key)
  const cards=JSON.parse(document.getElementById('chapters').textContent).cards
  return cards.map((c,i)=>{
   U.invoke("openReel"); U.invoke("reelTab:"+c.k)
   U.invoke("reelPick:"+i)
   if(U.pop.open)U.invoke('reelStart:'+i)
   const active=U.s, t=Y.replay(U.slot())
   if(U.pop.open||U.view!=='live'||U.prefs.auto!=='me'||sceneKey(active.prompt)!==c.id||sceneKey(t.prompt)!==c.id||
     active.d!==t.d||active.seed!==t.seed||document.querySelector('.missing')||active.name!==c.name)
      throw Error('saved scene '+c.id)
   return sceneKey(active.prompt)
  })
  """)
  assert len(set(checks))==42 and len(checks)==42
  assert ev(p,'return localStorage.getItem("yuga.2.stable.current")')=='untouched'
  assert not err,err
  print(w,'restored all',len(checks),'stories, left main copy intact, errors',len(err),flush=True)
server.shutdown()
server.server_close()
print('Passed')
