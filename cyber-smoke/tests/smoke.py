"""Playwright regression test. Run with Python, Playwright and Chrome installed."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.environ.get('GAME_URL', (Path(__file__).resolve().parents[1] / 'dist' / 'client' / 'index.html').as_uri())
errors = []

def play(page):
    page.on('pageerror',lambda e: errors.append(str(e)))
    def failed(r):
        # Chrome detaches the outgoing beacon from this document on navigation.
        # together.py verifies receipt by watching the other browser's roster.
        if r.resource_type=='ping' and r.url.endswith('/api/presence') and r.failure=='net::ERR_ABORTED':
            return
        errors.append((r.url,r.failure))
    page.on('requestfailed',failed)
    page.goto(URL)
    page.evaluate('document.fonts.ready')
    page.wait_for_function("Object.values(sprites).every(ready)")
    assert page.evaluate('state.grip===0')
    page.keyboard.press('g')
    page.wait_for_function('state.grip===1&&state.swap===0')
    page.locator('#grip').click()
    page.wait_for_function('state.grip===0&&state.swap===0')
    assert page.evaluate("sound.song===0")
    page.locator('#main').click()
    page.wait_for_function("state.phase==='lit'")
    assert page.evaluate('state.lit&&state.sparked')
    page.keyboard.down('Space')
    page.wait_for_function("state.draw>.75")
    page.keyboard.up('Space')
    page.wait_for_function("booth.haze>0&&state.breath.time>=state.breath.delay")
    assert page.evaluate('state.remaining<.95&&booth.haze>0&&state.ash>0')
    page.keyboard.press('f')
    page.wait_for_function('state.ash<1')
    page.keyboard.press('Space')
    assert page.evaluate('booth.smoke.particles.length>=136')
    page.wait_for_timeout(400)
    if os.environ.get('CAPTURE'):page.screenshot(path='ring.jpg',quality=90)
    page.mouse.click(*page.evaluate('booth.radio.slice(0,2)'))
    page.wait_for_function("sound.playing&&sound.step>1&&sound.ac.state==='running'")
    page.locator('#next').click()
    assert page.evaluate("sound.song===1")
    page.locator('#sound').click()
    assert page.evaluate("sound.muted")
    page.keyboard.press('m')
    page.locator('#tune').click()
    page.locator('.choice').nth(2).click()
    assert page.evaluate('sound.song===2&&sound.playing&&!sound.muted')
    page.keyboard.press('r')
    assert not page.evaluate('sound.playing')
    page.locator('#location').click()
    page.locator('.choice').last.click()
    page.wait_for_function("state.place==='snow'&&!state.fade")
    assert page.evaluate("sound.place==='snow'&&state.lit")
    if os.environ.get('CAPTURE'):page.screenshot(path='winter.jpg',quality=90)
    page.locator('#help').click()
    page.locator('#hide').click()
    assert page.evaluate('state.hidden')
    page.locator('#show').click()
    assert not page.evaluate('state.hidden')
    page.locator('#out').click()
    page.wait_for_function("state.phase==='done'")
    assert page.locator('#percent').inner_text()=='0%'
    page.keyboard.press('Space')
    page.wait_for_function("state.phase==='ready'")
    assert page.evaluate('state.remaining===1&&!state.lit')
    page.keyboard.press('Space')
    page.wait_for_function("state.phase==='lit'")
    page.keyboard.down('Space')
    page.wait_for_function("state.hold===null&&state.phase==='lit'&&state.remaining<.87")
    page.keyboard.up('Space')
    page.evaluate('state.remaining=.0001')
    page.wait_for_function("state.phase==='done'")
    page.reload()
    page.wait_for_function("state.place==='snow'&&sound.song===2")
    print('Mouse, keyboard, effects, burnout, sound, stations, locations, HUD and storage passed.')

def touch(page):
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    page.evaluate("document.fonts.ready")
    page.locator('#grip').tap()
    page.wait_for_function('state.grip===1&&state.swap===0')
    page.locator('#main').tap()
    page.wait_for_function("state.phase==='lit'")
    target=page.locator('#main').bounding_box()
    session=page.context.new_cdp_session(page)
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':target['x']+40,'y':target['y']+20}]})
    page.wait_for_function('state.draw>.56')
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.wait_for_function("booth.haze>0")
    assert page.evaluate('state.remaining<.95&&booth.haze>0')
    page.locator('#flick').tap()
    page.wait_for_function('state.ash<1')
    for w,h in [(320,568),(360,800),(390,844),(430,932),(768,1024),(640,360),(740,360),(844,390),(920,640),(1024,768),(1120,735),(1250,775),(1440,900),(1920,1080)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(90)
        result=page.evaluate("""() => {
          const a=['#location','#company','#help','#sound','#screen','#tune','#play','#next','#main','#flick','#out','.meter'];
          const rect=a.map(s=>document.querySelector(s).getBoundingClientRect());
          const issues=[];
          rect.forEach((r,i)=>{
            if(r.left<0||r.top<0||r.right>innerWidth+.1||r.bottom>innerHeight+.1)issues.push('Edge '+a[i]);
            for(let j=0;j<i;j++){
              const q=rect[j];
              if(r.left<q.right-.5&&q.left<r.right-.5&&r.top<q.bottom-.5&&q.top<r.bottom-.5)issues.push(a[i]+' shares space with '+a[j]);
            }
          });
          return issues;
        }""")
        if result:errors.append((w,h,result))
    print('Touch and 14 screen sizes tested.')

with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
    play(b.new_page(viewport={'width':1366,'height':768}))
    touch(b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True))
    b.close()
assert not errors,errors
print('OK')
