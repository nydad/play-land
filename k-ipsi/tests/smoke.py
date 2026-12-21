"""Run with local Playwright & Chromium. GAME_FILE selects the single-file build to serve locally."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
from threading import Thread
from functools import partial

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PLAY = (ROOT / "tests" / "play.js").read_text(encoding="utf8")


class SilentServer(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercises(p):
    def click(text):
        p.get_by_role("button", name=text).first.click()

    def sized():
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), p.url
        assert p.evaluate("!(/NaN|undefined|아이큐|IQ|aptitude/.test(document.querySelector('main').innerText))")

    p.wait_for_function("Object.values(gallery).every(v=>v.naturalWidth>0)")
    p.evaluate("document.fonts.ready")
    assert p.evaluate("document.fonts.check('15px Gal')")
    for gender, kid in enumerate(["아들", "딸"]):
        for role, parent in enumerate(["아빠", "엄마"]):
            click(kid)
            click(parent)
            assert p.evaluate("[s.family.girl,s.family.mom]") == [gender, role]
            sized()

    click("아들")
    click("엄마")
    click("중급")
    click("우리 가족 시작")
    click("맨 앞")
    click("이번 달 계획")
    assert "지호" in p.inner_text("#caption")
    assert "아빠" in p.inner_text("#caption")
    p.select_option("#lesson", "2")
    click("한 달 살기")
    p.wait_for_selector("text=문 밖에서 기다린다")
    assert p.evaluate('tableau.who') == "tutor"
    click("문 밖")
    before = p.evaluate("[s.현금,s.turn,s.신뢰,s.due.length,s.seen.tutor]")
    p.reload()
    click("이어하기")
    assert p.evaluate("[s.현금,s.turn,s.신뢰,s.due.length,s.seen.tutor]") == before
    click("이번 달 계획")
    click("부모 행동")
    click("저녁 부업")
    click("편의점 야간")
    click("이번 달 계획")
    assert p.evaluate("s.현금") == before[0] + 35
    for action in ("말 끊지 않기", "배우자와 교대"):
        click("부모 행동")
        click(action)
        click("이번 달 계획")
    click("부모 행동")
    assert p.locator("#inside .option:enabled").count() == 0
    click("닫기")
    click("저장·홈")
    saved = p.evaluate("localStorage.getItem(slot)")

    click("한 장면 먼저")
    click("현강 광클")
    click("시간 제한 없이")
    click("토요일 오전 · 오답반")
    click("수강 신청")
    click("접수 확정")
    assert "접수 성공" in p.inner_text("#caption")
    click("현강 일정에 담기")
    assert p.evaluate("s.flags.classUntil>=s.turn && s.plan.lesson===3")
    click("체험 종료")

    p.evaluate("sample('rush',101)")
    click("광클 시작")
    assert p.locator("#lecture button:disabled").count() == 4
    p.wait_for_selector("#lecture button:enabled", timeout=5000)
    target = p.get_by_role("button", name="토요일 오전 · 오답반").first
    p.keyboard.press(target.inner_text().split(".")[0])
    p.wait_for_timeout(140)
    p.keyboard.press("Enter")
    p.wait_for_timeout(140)
    p.keyboard.press("Enter")
    assert "접수 성공" in p.inner_text("#caption")
    p.evaluate("sample('rush',101)")
    click("광클 시작")
    p.wait_for_function("view!=='race'", timeout=11000)
    assert "대기" in p.inner_text("#paper")

    for i, place in enumerate(("절에서", "성당에서", "교회에서", "집에서 편지")):
        p.evaluate("sample('pray',115)")
        click(place)
        assert p.evaluate("tableau.place") == [18, 19, 20, 21][i]
        click("시간제한 없이")
        for chunk in ("시험이 끝나고", "네가 먼저", "점수보다"):
            click(chunk)
        click("전하기")
        assert p.evaluate("[s.행운,s.actions.length]") == [22, 1]

    p.evaluate("sample('pray',115)")
    click("절에서")
    click("호흡 맞추기")
    for _ in range(3):
        p.wait_for_timeout(300)
        p.keyboard.press("Space")
    assert p.evaluate("s.행운>12 && s.actions.length===1")

    # 한 장면 미리보기의 후속 이야기. 선택 중간 저장은 본편에 영향을 주지 않는다.
    for name, turn, min_count in [
        ("smoke", 66, 3), ("acne", 52, 3), ("spat", 69, 2), ("crush", 61, 5),
        ("route", 79, 1), ("tutor", 13, 3), ("experiment", 87, 1), ("holiday", 64, 2),
        ("notice", 113, 1), ("winterStage", 118, 1), ("care", 1, 1), ("pushback", 92, 1), ("intro", 0, 1), ("lead", 87, 1), ("exam", 116, 1),
    ]:
        p.evaluate("([type,turn])=>sample(type,turn)", [name, turn])
        r = p.evaluate(PLAY, {"mode": "scene"})
        assert len(r["log"]) >= min_count, r
        sized()
    assert p.evaluate("localStorage.getItem(slot)") == saved

    p.evaluate("sample('apply',114)")
    assert p.evaluate("s.picks.length") == 0
    click("보건의약")
    p.locator("article.college button:enabled").first.click()
    click("전체")
    while p.evaluate("s.picks.length<6"):
        if p.locator("article.college button:enabled", has_text="담기").count():
            p.locator("article.college button:enabled", has_text="담기").first.click()
        else:
            click("다음")
    assert p.locator("article.college button:enabled", has_text="담기").count() == 0
    assert p.evaluate("s.picks.length") == 6

    p.evaluate("s.turn=81;s.area=0;s.queue=[{kind:'school'}];render()")
    p.select_option("#two0", "0")
    click("지망표 내기")
    assert "다른 두 학교" in p.inner_text("#dup")

    for mode, yr, side, diff, girl, mom in (
        ("full", 0, 1, 1, 0, 1), ("full", 1, 0, 2, 1, 0), ("senior", 0, 1, 0, 1, 0)
    ):
        info = p.evaluate(PLAY, dict(mode=mode, yr=yr, side=side, diff=diff, mom=mom, girl=girl))
        assert info["comp"] == 119 + 12 * yr and info["score"] == 192
        if mode == "full":
            assert info["id"] == 21 and info["admit"] == "정시", info
        print(f"{mode} · {info['comp'] + 1} turns · {info['n']} steps · {info['admit']} · {info['finish']}", flush=True)
        sized()
    assert p.evaluate("read(archiveKey,[]).length") == 2
    click("처음으로")
    click("졸업 앨범")
    p.locator("#inside .option").first.click()
    assert "열 해" in p.inner_text("#inside")
    click("닫기")
    for width in (320, 375, 420, 811, 1000, 1280):
        p.set_viewport_size({"width": width, "height": 790})
        p.evaluate("home()")
        sized()
        p.evaluate("sample('apply',114)")
        sized()
        p.evaluate("planner()")
        sized()
    print("가족 설정 · 과외 · 저장 · 광클 · 응원 · 사건 · 원서 · 반응형 통과")


def main():
    url = os.environ.get("GAME_URL")
    httpd = None
    single = os.environ.get('GAME_FILE')
    directory = Path(single).resolve().parent if single else ROOT
    if not url:
        httpd = ThreadingHTTPServer(("127.0.0.1", 0), partial(SilentServer, directory=directory))
        url = f"http://127.0.0.1:{httpd.server_port}/"
        if single:
            url += Path(single).name
        Thread(target=httpd.serve_forever, daemon=True).start()

    with sync_playwright() as w:
        browser = w.chromium.launch(executable_path=shutil.which("chromium"))
        p = browser.new_page(viewport={"width": 360, "height": 780}, reduced_motion="reduce")
        errors = []
        requests = []
        p.on('request', lambda r: requests.append(r.url) if r.url.startswith('http') else None)
        p.on("pageerror", lambda error: errors.append(str(error)))
        p.set_default_timeout(7500)
        p.goto(url)
        try:
            exercises(p)
            assert not errors, errors
            if single:
                assert all(req == url for req in requests), requests
        except Exception:
            print("Errors", errors)
            print(p.locator("#paper").inner_text()[:260])
            print(p.locator("#caption").inner_text()[:160])
            raise
        finally:
            browser.close()
            if httpd:
                httpd.shutdown()


if __name__ == "__main__":
    main()
