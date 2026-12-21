"""Read the closing letters for three more campaigns using on-screen actions."""

from pathlib import Path
import os
import sys

sys.dont_write_bytecode = True
from smoke import ROOT, PLAY, SilentServer, Thread, ThreadingHTTPServer, partial, sync_playwright, shutil


def run(page, url):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    observed = {}
    for goal in ("pharmacy", "video", "videoWithoutCollege"):
        page.goto(url)
        page.evaluate("Promise.all(Object.values(gallery).map(img=>img.decode()))")
        if goal == "pharmacy":
            for label in ["고2부터 시작하기", "내가 고2부터 해 보기"]:
                page.get_by_role("button", name=label).first.click()
            assert page.evaluate("s.seed==4 && s.turn===96")
            controls = {"seed": 4, "mode": "paired", "resume": True, "goal": goal}
        else:
            controls = {"mode": "full", "goal": goal, "seed": 123, "mom": 1, "girl": 0, "side": 0}
        try:
            result = page.evaluate(PLAY, controls)
            if goal == "pharmacy":
                page.get_by_role("button", name="몇 해 뒤의 소식").click()
                page.get_by_role("button", name="부모에게 안부").click()
            end = page.evaluate("""()=>{
              const r=s.end
              return {title:r.title, id:r.id, career:r.headline, letter:endings[r.tie][0],trust:r.metrics.self,
              stress:r.metrics.stress,diligence:r.metrics.steady,film:s.history.filter(v=>v.hobby===5).length,
              months:s.turn+1,a:s.admission,years:r.years,listen:r.counts.listen}
            }""")
            assert end["months"] == 120 and end["letter"] in page.locator("#paper").inner_text()
            assert page.evaluate("read(archiveKey)[0].headline === s.end.headline")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            print(goal, result["n"], "steps", {k: v for k, v in end.items() if k != "years"}, flush=True)
            observed[goal] = end
        except Exception:
            print(errors)
            print(page.locator("#paper").inner_text()[:320])
            raise
    assert not errors, errors
    drug = observed["pharmacy"]
    a, b = observed["video"], observed["videoWithoutCollege"]
    assert drug["id"] == 4 and drug["a"] == "정시"
    assert a["id"] == 21 and b["id"] == -1
    assert a["years"][:-1] == b["years"][:-1]
    assert a["career"] == b["career"] == "구독자 십만 번째 밤"
    assert a["letter"] == b["letter"] and a["trust"] >= 70
    print("약학과 정시, 자율전공과 비진학 이후 영상 제작·가족 편지 통과")


def main():
    server = None
    url = os.environ.get("GAME_URL")
    if not url:
        root = Path(os.environ.get("WEB_ROOT", ROOT))
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SilentServer, directory=root))
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
    try:
        with sync_playwright() as api:
            browser = api.chromium.launch(executable_path=shutil.which("chromium"))
            try:
                p = browser.new_page(
                    viewport={"width": 390, "height": 844},
                    reduced_motion="reduce",
                    locale="ko-KR",
                    service_workers="block",
                )
                p.set_default_timeout(30000)
                p.set_default_navigation_timeout(60000)
                run(p, url)
            finally:
                browser.close()
    finally:
        if server:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
