from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from shutil import copyfileobj
import sys, os, re
base=Path(__file__).resolve().parent.parent
root=base/'src/game'
out=base/'qa'
out.mkdir(parents=True,exist_ok=True)

@contextmanager
def serve_game(standalone):
 # Load the 31 MiB self-contained file over loopback as a browser would.
 # Playwright route.fulfill would serialize the whole file through CDP.
 path='/parenting/index.html'
 if not standalone:
  yield 'http://127.0.0.1'+path
  return
 doc=Path(standalone).resolve(strict=True)
 class Page(BaseHTTPRequestHandler):
  def log_message(self,*args):pass
  def do_GET(self):
   if self.path!=path:return self.send_error(404)
   self.send_response(200)
   self.send_header('Content-Type','text/html;charset=utf-8')
   self.send_header('Content-Length',str(doc.stat().st_size))
   self.end_headers()
   with doc.open('rb') as f:copyfileobj(f,self.wfile)
 with ThreadingHTTPServer(('127.0.0.1',0),Page) as server:
  worker=Thread(target=server.serve_forever,daemon=True)
  worker.start()
  try:yield 'http://127.0.0.1:'+str(server.server_port)+path
  finally:
   server.shutdown()
   worker.join()

@contextmanager
def game(width=1280,height=800,standalone=None,mobile=False,scale=1,quiet=False):
 with serve_game(standalone) as origin,sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling'])
  ctx=browser.new_context(viewport=dict(width=width,height=height),has_touch=mobile,is_mobile=mobile,device_scale_factor=scale,locale='ko-KR')
  page=ctx.new_page()
  page.set_default_timeout(4000)
  if standalone:page.set_default_navigation_timeout(40000)
  errors=[]
  def onerr(e):
   errors.append(str(e))
   print('Error',str(e),str(getattr(e,'stack',''))[:320])
  page.on('pageerror',onerr)
  if not quiet: page.on('console',lambda m: print(m.type,m.text[:280]) if m.type in ['warning','error'] else None)
  def route(r):
   if standalone:
    if r.request.url==origin:return r.continue_()
    onerr('Unexpected external request in standalone game: '+r.request.url[:128])
    return r.abort()
   rel=r.request.url.split('/parenting/')[-1].split('?')[0]
   file=root/rel
   if file.is_file(): return r.fulfill(path=str(file))
   if file.name.endswith('js'):return r.fulfill(body='',content_type='application/javascript')
   print('NEED',rel)
   r.abort()
  page.route('**/*',route)
  try:
   page.goto(origin)
   page.evaluate('document.fonts.ready')
   yield page,errors
  finally:
   browser.close()
def snap(page,f,wait=290,full=True):
 page.evaluate('document.fonts.ready')
 if wait:page.wait_for_timeout(wait)
 page.screenshot(path=str(out/f'{f}.png'),full_page=full,animations='disabled')
def a(page,k,opts={}):
 surface=page.locator('#popup') if page.locator('#popup').is_visible() else page
 return surface.locator(f'[data-act="{k}"]:visible:enabled').first.click(**opts)
def ev(page,code,arg=None):
 return page.evaluate('(data)=>{const U=YugaUI,Y=Yuga,s=U.s;'+code+'}',arg)
