"""Exercise a short and a full breath against the live Web Audio graph."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

url = os.environ.get('GAME_URL', (Path(__file__).resolve().parents[1] / 'dist' / 'client' / 'index.html').as_uri())
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
    p = browser.new_page(viewport=dict(width=1366,height=768))
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(8500)
    p.goto(url+'?place=pacific')
    p.wait_for_function("state.place==='pacific' && Object.values(sprites).every(ready)")
    p.keyboard.press('Space')
    p.wait_for_function("state.phase==='lit' && sound.ac.state==='running'")
    p.evaluate("""() => {
      const monitor=sound.ac.createAnalyser();
      monitor.fftSize=4096;
      sound.master.connect(monitor);
      window.sample=()=>{
        const samples=new Float32Array(monitor.fftSize);
        monitor.getFloatTimeDomainData(samples);
        return Math.sqrt(samples.reduce((sum,v)=>sum+v*v,0)/samples.length);
      };
    }""")
    p.wait_for_timeout(415)
    room=p.evaluate('sample()')
    values=[]
    for duration in [.63,2.45]:
        p.keyboard.down('Space')
        p.wait_for_function('d=>state.draw>d',arg=duration)
        assert p.evaluate("state.raise===1 && sound.breath.source.buffer===sound.clips[sound.breath.name] && sound.breath.name.startsWith('draw')")
        inhale=p.evaluate("sample()")
        heat=p.evaluate('state.glow')
        p.keyboard.up('Space')
        assert p.evaluate("state.breath && state.breath.time<state.breath.delay && !booth.haze")
        p.wait_for_function("booth.haze>0 && state.breath.time-state.breath.delay>.23")
        assert p.evaluate("sound.breath.source.buffer===sound.clips[sound.breath.name] && sound.breath.name.startsWith('out') && ui.button.dataset.state==='exhale'")
        exhale=p.evaluate("sample()")
        values.append(p.evaluate("({duration:state.breath.duration,delay:state.breath.delay})"))
        values[-1].update(heat=heat,inhale=inhale,exhale=exhale)
        p.wait_for_function("!state.breath && !booth.haze && state.raise===0")
    print("Ambient RMS",room,"breaths",values)
    short,long=values
    assert long['delay']>short['delay'] and long['duration']>short['duration']+.8
    assert long['heat']>short['heat'] and long['inhale']>room and long['exhale']>room
    p.keyboard.down('Space')
    p.wait_for_function("state.draw>.57")
    p.keyboard.up('Space')
    p.wait_for_function("booth.haze>0")
    p.keyboard.press('Space')
    assert p.evaluate("!booth.haze && !state.breath && !sound.breath")
    p.keyboard.press('m')
    p.wait_for_timeout(300)
    assert p.evaluate("sample()<.0001")
    browser.close()
assert not errors,errors
print("Breath timing, audio, ember intensity, interruption and mute passed.")
