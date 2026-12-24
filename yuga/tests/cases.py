import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [375,1280]:
  t=b.new_page(viewport={'width':w,'height':770},locale='ko-KR')
  t.on('pageerror',lambda e:print(e));t.set_content(open(sys.argv[1] if len(sys.argv)>1 else 'dist/cases.html',encoding='utf8').read())
  t.screenshot(path='qa/cases'+str(w)+'.png')
  print(t.locator('#counts').text_content(),t.evaluate('document.body.scrollWidth'))
  t.fill('#q','열이');print(t.locator('#counts').text_content())
  t.click('#switch');print(t.locator('#counts').text_content())
  t.click('#reset')
  assert t.locator('#topics article:visible').count()==64
  t.fill('#q','나만 혼났어')
  t.locator('#bite .scripts').click()
  assert t.locator('#sc-pal-mouth details').first.evaluate('(e)=>e.open')
  assert t.locator('dialog[open]').evaluate('(e)=>e.scrollWidth<=e.clientWidth')
  t.keyboard.press('Escape')
  t.fill('#q','내일도 쟤네가')
  t.locator('#shy .scripts').click()
  t.locator('#sc-pal-corner .answer summary').first.click()
  t.screenshot(path='qa/choose-case'+str(w)+'.png')
  t.locator('#sc-pal-corner .go').first.click()
  assert t.locator('[id="sc-pal-corner.1"] > details').evaluate('(e)=>e.open')
  assert not t.evaluate("Array.from(document.querySelectorAll('dialog')).some(e=>/[{}@]/.test(e.textContent))")
  t.keyboard.press('Escape')
  t.close()
 b.close()
