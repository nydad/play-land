from util import *
file=Path(sys.argv[1]).resolve()
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
payload=file.read_bytes()
class Standalone(BaseHTTPRequestHandler):
 def do_GET(self):
  if self.path!='/parenting/offline.html': return self.send_error(404)
  self.send_response(200)
  self.send_header('Content-Type','text/html;charset=utf-8')
  self.send_header('Content-Length',str(len(payload)))
  self.end_headers()
  self.wfile.write(payload)
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Standalone)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(1366,800),(390,844)]:
  ctx=br.new_context(viewport=dict(width=w,height=h),locale='ko-KR',has_touch=w<600,is_mobile=w<600)
  p=ctx.new_page()
  errors=[]
  def problem(e):
   print(e)
   errors.append(str(e))
  p.on('pageerror',problem)
  origin='http://127.0.0.1:'+str(server.server_port)+'/parenting/offline.html'
  def route(r):
   if r.request.url==origin: return r.continue_()
   problem(r.request.url[:120])
   r.abort()
  p.route('**/*',route)
  p.on('requestfailed',lambda r:problem(r.url[:60]))
  p.goto(origin)
  p.evaluate("document.fonts.ready")
  p.set_default_timeout(7500)
  p.set_default_navigation_timeout(40000)
  snap(p,'offline-title'+str(w),80)
  a(p,'new');a(p,'quick')
  assert ev(p,'return Y.view(s).slot')=='first'
  a(p,'choice:0')
  assert ev(p,'return U.slot().actions.length')==1
  print(w,'시작',ev(p,'return [Object.keys(Y.all).length,Object.keys(YugaFiles).length,document.fonts.check("16px Dot"),document.fonts.check("14px Gal"),s.name]'))
  p.reload()
  assert ev(p,'return Y.replay(U.slot()).actions.length')==1
  n=ev(p,"""
  U.s=Y.replay(U.slot());U.view='live';U.mode='wait'
  const state=U.s
  for(let j=0;j<720 && state.stage!=='end';j++){
   if(state.stage==='entry'){Y.stepOn(state);continue}
   let q=Y.toNext(state)
   if(!q)continue
   if(!Y.auto(state,'read'))throw Error(q.kind)
  }
  U.persist();U.refresh()
  const rep=Y.replay(U.slot())
  return [state.stage,state.m,state.decisions.length,state.studio.pieces.length,rep.stage]
  """)
  print(w,'끝까지',n)
  assert n[0]==n[4]=='end' and n[1]==105
  assert ev(p,'return document.body.scrollWidth<=innerWidth && !document.querySelector(".missing")')
  png=ev(p,'return U.posterPng(s).then(blob=>blob.size)')
  assert png>50000
  assert not errors,errors[:10]
  ctx.close()
 br.close()
server.shutdown()
