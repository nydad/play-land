from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from contextlib import contextmanager
import sys, os, re
base=Path(__file__).resolve().parent.parent
root=base/'src/game'
out=base/'qa'
out.mkdir(parents=True,exist_ok=True)

@contextmanager
def game(width=1280,height=800,standalone=None,mobile=False,scale=1,quiet=False):
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling'])
  ctx=browser.new_context(viewport=dict(width=width,height=height),has_touch=mobile,is_mobile=mobile,device_scale_factor=scale,locale='ko-KR')
  page=ctx.new_page()
  page.set_default_timeout(4000)
  # A standalone HTML file transfers all embedded artwork through the Playwright route.
  if standalone:page.set_default_navigation_timeout(40000)
  errors=[]
  def onerr(e):
   errors.append(str(e))
   print('Error',str(e),str(getattr(e,'stack',''))[:320])
  page.on('pageerror',onerr)
  if not quiet: page.on('console',lambda m: print(m.type,m.text[:280]) if m.type in ['warning','error'] else None)
  def route(r):
   rel=r.request.url.split('/parenting/')[-1].split('?')[0]
   file=root/rel
   if rel=='index.html' and standalone:
    return r.fulfill(path=str(standalone),content_type='text/html;charset=utf-8')
   if file.is_file(): return r.fulfill(path=str(file))
   if file.name.endswith('js') and not standalone:return r.fulfill(body='',content_type='application/javascript')
   print('NEED',rel)
   r.abort()
  page.route('**/*',route)
  page.goto('http://127.0.0.1/parenting/index.html')
  page.evaluate('document.fonts.ready')
  try: yield page,errors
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
