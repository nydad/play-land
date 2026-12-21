"""Serve two successive hub builds on one loopback port, using an isolated Chromium profile."""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
from smoke import PLAY, ThreadingHTTPServer, SilentServer, Thread, sync_playwright, shutil


def upgrade(before, after):
    assets = [next((v / "k-ipsi").glob("game-*.js")).name for v in (before, after)]
    assert assets[0] != assets[1]
    current = before

    def respond(*args, **kwargs):
        SilentServer(*args, directory=current, **kwargs)

    server = ThreadingHTTPServer(("127.0.0.1", 0), respond)
    server.request_queue_size = 128
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/k-ipsi/"
    errors = []
    try:
        with sync_playwright() as api:
            browser = api.chromium.launch(executable_path=shutil.which("chromium"))
            ctx = browser.new_context(
                viewport={"width": 390, "height": 844}, locale="ko-KR", reduced_motion="reduce"
            )
            ctx.on("weberror", lambda err: errors.append(str(err.error)))
            try:
                p = ctx.new_page()
                p.goto(url)
                injected = "document.querySelector('script[src]').src"
                assert p.evaluate(injected).endswith(assets[0])
                p.evaluate("navigator.serviceWorker.ready.then(r=>r.scope)")
                assert p.reload().from_service_worker
                played = p.evaluate(PLAY, {"mode": "paired", "seed": 4, "side": 0, "bookmark": True})
                assert played["id"] == 0 and played["rel"] == "home"
                snapshot = "[slot,archiveKey,bookmarkKey].map(name=>localStorage.getItem(name))"
                data = p.evaluate(snapshot)
                assert all(data) and p.evaluate("read(bookmarkKey)[0].turn") == 96
                print("이전 빌드에서 초3부터 졸업, 고2 책갈피와 졸업 앨범 저장", flush=True)

                current = after
                assert p.evaluate("""async ()=>{
                    const r=await navigator.serviceWorker.ready
                    await r.update()
                    if(r.waiting)return true
                    const w=r.installing
                    if(!w)return false
                    return new Promise((resolve,reject)=>{
                      const clock=setTimeout(()=>reject(Error('설치 시간 초과')),60000)
                      w.addEventListener('statechange',()=>{
                        if(w.state==='installed'||w.state==='redundant'){
                          clearTimeout(clock)
                          resolve(w.state==='installed')
                        }
                      })
                    })
                }""")
                assert p.evaluate(injected).endswith(assets[0])
                p.close()
                p = ctx.new_page()
                ctx.set_offline(True)
                res = p.goto(url)
                assert res.ok and res.from_service_worker
                assert p.evaluate(injected).endswith(assets[1])
                assert p.evaluate(snapshot) == data
                p.get_by_role("button", name="책갈피").click()
                p.get_by_role("button", name="여기서 계속").first.click()
                p.get_by_role("button", name="이때부터 시작").click()
                assert p.evaluate("s.turn===96 && s.seed===4 && s.actions.length===0")
                assert p.evaluate("read(previousKey).end.tie") == "home"
                branch = p.evaluate(PLAY, {"mode": "paired", "seed": 4, "side": 1, "resume": True})
                assert branch["id"] == 0 and branch["rel"] == "repair"
                assert p.evaluate("read(archiveKey).slice(0,2).map(v=>v.tie)") == ["repair", "home"]
                assert not errors, errors
                print(
                    "교체 후 오프라인 재실행 · 자동 저장, 앨범, 책갈피 원본 일치 · 고2부터 다른 안부 편지까지 통과"
                )
            finally:
                ctx.close()
                browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    upgrade(*[Path(arg).resolve() for arg in sys.argv[1:]])
