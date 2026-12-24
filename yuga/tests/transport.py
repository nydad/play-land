"""Play on one page, download and import on the other, and verify earlier records."""
from util import *
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from tempfile import TemporaryDirectory
import json

dist=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
name='yuga.html' if (dist/'yuga.html').is_file() else 'index.html'
class Pages(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory=dist,**kw)
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path not in ('/'+name,'/scenes.html'):return self.send_error(404)
  return super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),Pages)
Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)+'/'
with TemporaryDirectory() as temp,sync_playwright() as pw:
 br=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=br.new_context(viewport=dict(width=1152,height=800),locale='ko-KR',accept_downloads=True)
 p=ctx.new_page()
 p.set_default_timeout(9500)
 p.set_default_navigation_timeout(45000)
 errors=[]
 def failed(e):
  errors.append(str(e)[:160])
  print(errors[-1])
 p.on('pageerror',failed)
 def route(r):
  if r.request.url in (origin+name,origin+'scenes.html'):return r.continue_()
  failed('unexpected '+r.request.url[:50]);return r.abort()
 p.route('**/*',route)
 p.goto(origin+name)
 a(p,'new');a(p,'quick')
 ev(p,'U.invoke("files")')
 a(p,'store:one')
 sentinel=ev(p,'return localStorage.getItem("yuga.2.stable.one")')
 assert sentinel and ev(p,'return U.slot("one").game')=='yuga'
 p.goto(origin+'scenes.html')
 a(p,'reelPick:0')
 a(p,'choice:4')
 ev(p,'U.invoke("files")')
 assert ev(p,'return s.decisions.at(-1).team===true')
 with p.expect_download() as data:
  a(p,'sendfile:current')
 f=Path(temp)/'scene.json'
 data.value.save_as(f)
 z=json.loads(f.read_text())
 assert z['game']=='yuga' and z['version']==3
 p.goto(origin+name)
 assert ev(p,'return JSON.stringify(U.slot("one"))')==sentinel
 ev(p,'U.invoke("files")')
 p.locator('#filein').set_input_files(f)
 a(p,'loadNow')
 assert ev(p,'U.invoke("files");return s.decisions.at(-1).team===true')
 assert ev(p,'return JSON.stringify(U.slot("one"))')==sentinel
 assert ev(p,'return U.slot().actions')==z['actions']
 a(p,'store:two')
 assert ev(p,'return U.slot("two").actions')==z['actions']
 with p.expect_download() as second:
  a(p,'sendfile:two')
 g=Path(temp)/'again.json';second.value.save_as(g)
 p.goto(origin+'scenes.html')
 a(p,'reelTab:5');a(p,'reelPick:35');a(p,'reelStart:35')
 assert ev(p,'return s.prompt.key')=='exhibit'
 ev(p,'U.invoke("files")')
 p.locator('#filein').set_input_files(g)
 a(p,'loadNow')
 ids=ev(p,"""U.invoke('files')
 const copy=Y.replay(Y.save(s)),ids=[]
 for(let n=0;n<100&&copy.m<29;n++){
   let q=Y.toNext(copy);if(!q)continue
   if(['recover-team','drawer-team'].includes(q.id))ids.push(q.id)
   Y.auto(copy)
 }
 return ids
 """)
 assert ids==['recover-team','drawer-team'],ids
 assert ev(p,'return localStorage.getItem("yuga.2.stable.one")')==sentinel
 assert not errors
 print('Verified v3 download, two-way restore, separate manual slots, follow-ups',ids)
 br.close()
server.shutdown()
server.server_close()
