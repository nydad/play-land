from util import *
from pathlib import Path
import struct
doc=Path(sys.argv[1]).read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,hg in [(1344,899),(390,844),(320,640),(810,880)]:
  p=b.new_page(viewport={'width':w,'height':hg},locale='ko-KR',has_touch=w<=500,is_mobile=w<=500)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(15000)
  p.set_content(doc,wait_until='load')
  p.evaluate('document.fonts.ready')
  p.evaluate("document.documentElement.style.scrollBehavior='auto'")
  p.wait_for_timeout(380)
  assert not errors,errors
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  snap(p,'studio'+str(w),10,False)
  p.click('#next')
  assert '첫 책가방' in p.locator('#presetName').text_content()
  p.click('#clear',timeout=100) if p.locator('#clear').is_visible() else None
  p.fill('#q','어린이집')
  assert p.locator('.tile').count()>0
  p.click('#nav [data-kind=actor]')
  p.select_option('#who','maru');p.select_option('#age','취학')
  assert p.locator('.tile').count()
  p.locator('.tile').first.click()
  p.wait_for_selector('#grade:not(:empty)')
  assert p.evaluate("document.getElementById('box').scrollWidth<=document.getElementById('box').clientWidth+1")
  p.click('#stepNext');p.click('#put')
  assert p.locator('#loaded').inner_text()=='3 / 5장'
  p.locator('#scale').fill('45')
  p.click('#mirror')
  p.click('#strip [data-part="0"]');p.click('#front')
  p.fill('#caption','오늘 학교에 가는 날')
  p.evaluate('window.scrollTo({top:0,behavior:"instant"})')
  p.wait_for_timeout(380)
  with p.expect_download() as dl:p.click('#export')
  path=dl.value.path()
  assert struct.unpack('>II',path.read_bytes()[16:24])==(1440,900)
  p.click('nav [data-kind=motion]')
  assert p.locator('.tile').count()==10
  p.locator('.tile').first.click()
  with p.expect_download() as dl:p.click('#sheet')
  assert struct.unpack('>II',dl.value.path().read_bytes()[16:24])==(384,48)
  p.keyboard.press('Escape')
  if w==1344:
   for i in range(6):
    p.click('#next');p.wait_for_timeout(200)
    with p.expect_download() as dl:p.click('#export')
    dl.value.save_as(out/('studio-out'+str(i)+'.png'))
   p.click('nav [data-kind=all]')
   assert p.locator('#matches').inner_text()=='655개'
   p.evaluate("while(!document.getElementById('more').hidden)document.getElementById('more').click()")
   assert p.locator('.tile').count()==655
   assert p.evaluate("""async ()=> {
     const urls=[...new Set([...document.querySelectorAll('.tile .art')].map(d=>d.style.backgroundImage.split('"')[1]))]
     return Promise.all(urls.map(url=>{const img=new Image;img.src=url;return img.decode()})).then(()=>urls.length)
    }""")==191
  assert not errors,errors
  print(w,'ok')
  p.close()
 b.close()
