"""Exercise the portable release index without a network after the initial HTML request."""

from pathlib import Path
import os
import sys

sys.dont_write_bytecode = True
from smoke import ROOT, ThreadingHTTPServer, SilentServer, Thread, partial, sync_playwright, shutil


def check(page, url, width):
    errors, network = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: network.append(r.url) if r.url.startswith("http") else None)
    page.goto(url)
    page.context.set_offline(True)
    page.evaluate("document.querySelector('header img').decode()")
    assert page.evaluate("document.querySelector('header img').naturalWidth") == 1120
    assert page.locator("#items details").count() == 42
    shots = os.environ.get("QA_PICTURES")

    def screenshot(label):
        if shots:
            page.screenshot(path=str(Path(shots) / f"review-{width}-{label}.png"))

    def sized():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        assert page.evaluate(
            """[...document.querySelectorAll('details[open],.story,summary,select,button')].every(el=>el.clientWidth===0 || el.scrollWidth<=el.clientWidth+1)"""
        )

    screenshot("home")
    for name, total in (("tasks", 42), ("refs", 79), ("scenes", 224)):
        page.locator(f"button[data-tab={name}]").click()
        assert page.locator("#items details").count() == total
        assert page.locator("#items summary strong").count() == total
        page.locator("#expand").click()
        assert page.locator("#items details[open]").count() == total
        if name == "scenes":
            assert page.locator("#items .story").count() == 448
        if name == "refs":
            assert page.locator("#items a").count() == 79
        assert page.evaluate(
            """[...document.querySelectorAll('.jump')].every(b=>db[b.dataset.to].some(row=>row[0]===b.dataset.id))"""
        )
        assert page.evaluate(
            """[...document.querySelectorAll('#items a')].every(a=>/^https?:/.test(a.href) && a.rel.includes('noopener'))"""
        )
        assert page.evaluate(
            r"""!(/undefined|NaN|aptitude|\[object Object\]/.test(document.body.innerText))"""
        )
        sized()
        page.locator("#expand").click()
        assert not page.locator("#items details[open]").count()
        n = 0
        for i in range(1, page.locator("#group option").count()):
            page.locator("#group").select_option(index=i)
            n += page.locator("#items details").count()
        assert n == total
        page.locator("#reset").click()
    page.locator("#q").fill("여드름")
    assert page.locator("#items details").count() == 3
    page.locator("#scenes-C01 summary").click()
    sized()
    screenshot("case")
    page.locator("#scenes-C01 [data-id=C05]").click()
    assert page.locator("#tasks-C05[open]").count() == 1
    page.locator("#tasks-C05 [data-to=refs]").first.click()
    assert page.locator("details.refs[open]").count() == 1
    page.locator("details.refs[open] [data-id=C05]").first.click()
    assert page.locator("#tasks-C05[open]").count() == 1
    page.locator("#tasks-C05 [data-to=scenes]").last.click()
    assert page.locator("#scenes-C03[open]").count() == 1
    for word, n in (("흡연", 4), ("첫사랑", 14), ("찾을수없는내용", 0)):
        page.locator("#q").fill(word)
        assert page.locator("#items details").count() == n
        sized()
    page.locator("button[data-tab=tasks]").click()
    page.locator("#q").fill("현강 광클")
    assert page.locator("#tasks-D06").count() == 1
    page.locator("#tasks-D06 summary").click()
    sized()
    page.locator("#reset").click()
    page.locator(".scope summary").click()
    sized()
    assert not errors, errors
    assert network == [url], network
    print(
        width,
        "px · 42개 요청과 79건 출처, 224개 사건과 448개 선택 · 검색·분류·상호 이동·오프라인 통과",
        flush=True,
    )


def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SilentServer, directory=ROOT / "docs"))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/QA.html"
    try:
        with sync_playwright() as api:
            browser = api.chromium.launch(executable_path=shutil.which("chromium"))
            try:
                for width in (320, 390, 1280):
                    page = browser.new_page(
                        viewport={"width": width, "height": 880}, locale="ko-KR", has_touch=width < 800
                    )
                    page.set_default_timeout(4500)
                    check(page, url, width)
                    page.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
