"""Run the real assembled release with /play-land/ paths and the shared worker."""
import sys,re,os,json,tempfile,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
out=root/'qa'
artifacts=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else (root.parent/'site-dist')
release=os.getenv('YUGA_SITE')
prefix='live-' if release else 'local-'
if not release:
 class Handler(SimpleHTTPRequestHandler):
  def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(artifacts),**kwargs)
  def log_message(self,*args):pass
  def do_GET(self):
   if not self.path.startswith('/play-land/'):return self.send_error(404)
   self.path=self.path[len('/play-land'):]
   return super().do_GET()
  def copyfile(self,*a):
   try:return super().copyfile(*a)
   except (ConnectionResetError,BrokenPipeError):pass
 class Host(ThreadingHTTPServer):
  request_queue_size=200
 server=Host(('127.0.0.1',0),Handler)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 release='http://127.0.0.1:%d/play-land/'%server.server_port
assert release.endswith('/play-land/')
sw=(artifacts/'sw.js').read_text()
needed={release+v[2:] for v in json.loads(re.search(r'const PRECACHE = (.*);',sw)[1]) if v.startswith('./yuga/')}
print('start',release,'yuga assets',len(needed),flush=True)
def click(k):
 target=p.locator('#popup') if p.locator('#popup').is_visible() else p
 target.locator('[data-act="'+k+'"]:visible:enabled').first.click()
def ev(code,a=None):return p.evaluate('(data)=>{const Y=Yuga,U=YugaUI,s=U.s;'+code+'}',a)
def snap(name):
 p.evaluate('document.fonts.ready')
 p.wait_for_timeout(240)
 p.screenshot(path=out/f'{prefix}{name}-{w}.jpg',type='jpeg',quality=90,animations='disabled',full_page=True)
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth && !document.querySelector(".missing")'),[name,w]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in ([(390,844),(1366,850)] if prefix=='live-' else [(1366,850),(390,844),(320,640)]):
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=w<640,is_mobile=w<640,locale='ko-KR',reduced_motion='reduce')
  p=ctx.new_page();errors=[]
  def err(msg):
   errors.append(str(msg)[:255]);print('err',errors[-1],flush=True)
  p.on('pageerror',err)
  p.on('console',lambda m:err(m.text) if m.type=='error' and 'Failed to load resource: net::ERR_INTERNET_DISCONNECTED' not in m.text else None)
  p.on('response',lambda r:err(str(r.status)+' '+r.url) if r.status>=400 else None)
  p.set_default_navigation_timeout(60000);p.set_default_timeout(25000)
  url=release+'yuga/'
  if w==1366:
   assert p.goto(release).ok
   snap('hub')
   assert p.locator('.game').count()==5
   p.evaluate('localStorage.setItem("yuga-check.other-game","intact")')
   if prefix=='local-':
    p.evaluate('async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener("controllerchange",r,{once:true}))}')
    saved=set(p.evaluate("async()=> (await (await caches.open('play-land-v1')).keys()).map(e=>e.url)"))
    print('full worker cached',len(saved),'missing',list(needed-saved)[:5],flush=True)
    assert needed<=saved
    ctx.set_offline(True)
   p.locator('.yuga .play').click()
   p.wait_for_url(url)
  else:
   assert p.goto(url).ok
  p.wait_for_selector('.welcome')
  p.evaluate('document.fonts.ready')
  snap('title')
  assert ev('return document.querySelector(".hubLink").href')==release
  assert ev('return YugaEdition==="stable"&&Object.keys(Y.all).length===1005&&Object.keys(YugaFiles).length===191')
  assert ev('return document.querySelector(".hubLink").getBoundingClientRect().width>=44')
  click('new');click('quick')
  assert ev('return Y.view(s).slot')=='first'
  snap('first')
  click('choice:0')
  click('menu')
  click('files')
  click('store:one')
  with p.expect_download() as saved:
   click('sendfile:one')
  path=saved.value.path()
  assert json.loads(path.read_text())['version']==3
  main=ev('return JSON.stringify(U.slot("one"))')
  p.reload()
  p.wait_for_selector('.welcome')
  click('resume')
  assert ev('return Y.replay(U.slot()).actions.length===1')
  p.reload();p.wait_for_selector('.welcome')
  click('menu');click('webChapters')
  p.wait_for_url(url+'scenes.html')
  p.wait_for_selector('#popup .reelGrid')
  snap('chapters')
  assert ev('return YugaEdition==="scenes"&&!U.slot()')
  click('reelPick:0')
  assert ev('return s.prompt.id')=='sickcall-1'
  snap('call')
  click('choice:4');click('menu')
  assert ev('return s.decisions.at(-1).team')
  click('openReel')
  click('reelTab:1');click('reelPick:11');click('reelStart:11')
  assert ev('return s.prompt.key')=='grab'
  snap('dol')
  click('menu');click('mainWeb')
  p.wait_for_url(url)
  p.wait_for_selector('.welcome')
  assert ev('return JSON.stringify(U.slot("one"))')==main
  assert ev('return Y.replay(U.slot()).actions.length===1')
  if w==1366:
   assert ev('return localStorage.getItem("yuga-check.other-game")')=='intact'
   p.locator('a.hubLink').click()
   p.wait_for_url(release)
   p.locator('.yuga .play').click();p.wait_for_url(url)
   p.wait_for_selector('.welcome')
  if prefix=='local-' or w==390:
   result=ev("""
   U.s=Y.replay(U.slot());U.view='live';U.mode='wait'
   const state=U.s
   for(let i=0;i<730&&state.stage!=='end';i++){
    if(state.stage==='entry'){Y.stepOn(state);continue}
    let q=Y.toNext(state)
    if(q&&!Y.auto(state,'read'))throw Error('failed '+q.kind)
   }
   U.persist();U.refresh()
   return [state.stage,state.m,state.decisions.length,state.studio.pieces.length,Y.replay(U.slot()).stage]
   """)
   assert result[0]==result[4]=='end' and result[1]==105
   snap('end')
   assert ev('return U.posterPng(s).then(blob=>blob.size)')>50000
   with p.expect_download() as postcard:click('keepsake')
   assert postcard.value.suggested_filename.endswith('.png')
   path=postcard.value.path()
   assert path.stat().st_size>50000 and path.read_bytes()[:8]==bytes.fromhex('89504e470d0a1a0a')
   print(w,'ending',result,'postcard bytes',path.stat().st_size)
  print(w,'start, backup, resume, alternate scenes, slot isolation, hub link OK',flush=True)
  assert not errors,errors
  ctx.close()
 b.close()
if prefix=='local-':
 server.shutdown()
 server.server_close()
print('Passed')
