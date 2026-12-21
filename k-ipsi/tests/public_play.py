"""Fresh Chromium profile. Uses only the published hub, the card and in-game buttons."""

import os, re, shutil, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = "https://nydad.github.io/play-land/"
pictures = Path(sys.argv[1]) if len(sys.argv) > 1 else None
if pictures:
    pictures.mkdir(exist_ok=True, parents=True)
with sync_playwright() as api:
    browser = api.chromium.launch(
        executable_path=os.environ.get("AG_CHROMIUM", shutil.which("chromium"))
    )
    ctx = browser.new_context(
        viewport={"width": 390, "height": 844}, has_touch=True, locale="ko-KR", reduced_motion="reduce"
    )
    try:
        p = ctx.new_page()
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.set_default_timeout(45000)

        def ready():
            p.evaluate("document.fonts.ready")
            p.evaluate("Promise.all(Array.from(document.images,img=>img.decode()))")
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1")

        def screenshot(key):
            if pictures:
                p.screenshot(path=pictures / (key + ".png"), full_page=True)

        def tap(label):
            p.get_by_role("button", name=label).first.tap()

        def offline(res):
            assert res and res.ok and res.from_service_worker, (res and res.url, res and res.status)

        assert p.goto(URL).ok
        ready()
        assert p.locator("li.game").count() == 4
        banner = p.locator("li.k-ipsi")
        assert banner.locator("img").evaluate("(i)=>i.naturalWidth") == 1120
        assert banner.locator("a.play").get_attribute("href") == "./k-ipsi/"
        screenshot("hub-online")
        banner.locator(".play").tap()
        p.wait_for_url(URL + "k-ipsi/")
        ready()
        p.evaluate("Promise.all(Object.values(gallery).map(img=>img.decode()))")
        worker = p.evaluate("""async () => {
            const reg=await Promise.race([navigator.serviceWorker.ready,
              new Promise((_,bad)=>setTimeout(()=>bad(new Error('설치 제한 시간')),150000))])
            const names=await caches.keys()
            const whole=await Promise.all(names.map(async k=>[...(await (await caches.open(k)).keys())].map(v=>v.url)))
            return [reg.scope,names,whole.flat().filter(u=>u.startsWith(location.href))]
        }""")
        print("공용 캐시", worker[0], worker[1], len(worker[2]), flush=True)
        assert worker[0] == URL and len(set(worker[2])) == 18, worker
        assert p.evaluate("document.fonts.check('16px Gal')")
        screenshot("home-online")
        ctx.set_offline(True)
        offline(p.reload())
        ready()
        p.evaluate("Promise.all(Object.values(gallery).map(img=>img.decode()))")
        tap("아들")
        tap("엄마")
        tap("우리 가족 시작")
        tap("맨 앞")
        answer = p.locator("#caption").inner_text()
        screenshot("offline-save")
        offline(p.reload())
        tap(re.compile("^이어하기"))
        assert p.locator("#caption").inner_text() == answer
        p.locator("a.hubLink").tap()
        p.wait_for_url(URL)
        ready()
        assert p.locator("li.game").count() == 4
        p.locator("li.k-ipsi a.play").tap()
        p.wait_for_url(URL + "k-ipsi/")
        tap(re.compile("^이어하기"))
        tap("이번 달 계획")
        assert "지호" in p.inner_text("#caption")
        screenshot("offline-continue")
        assert not errors, errors
        print("공개 목록 → K-입시 → 오프라인 재실행·저장 → 목록 → 이어하기 통과")
    finally:
        ctx.close()
        browser.close()
