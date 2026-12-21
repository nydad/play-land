"""Playwright tests for the planning sheet, deadlines, and saved application receipts."""

import os
from pathlib import Path
import sys

sys.dont_write_bytecode = True
from smoke import ROOT, SilentServer, ThreadingHTTPServer, partial, Thread, sync_playwright, shutil


def workflow(p, width):
    def tap(text):
        root = p.locator("#inside") if p.locator("#pop").is_visible() else p
        root.get_by_role("button", name=text).first.tap()
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), text

    def solve(wrong, resume=False):
        for i, label in enumerate(["17시 마감 원서", "최신 정보", "접수 내역과 공식", "18시 마감 원서"]):
            assert p.evaluate("s.queue[0].step") == i
            if wrong:
                for bad in [
                    ["목록 맨 위", "공통원서 한 번"],
                    ["다른 대학 원서", "예전 번호로"],
                    ["연장된다는", "상태 확인 없이"],
                    ["모의번호 하나로", "공통원서를 처음부터"],
                ][i]:
                    tap(bad)
                    if resume and i == 2 and bad.startswith("연장"):
                        p.reload()
                        tap("이어하기")
                        assert p.evaluate(
                            "s.queue[0].mistakes===5 && s.queue[0].explain.correct===false"
                        )
                        assert "보장은 없다" in p.locator("#paper").inner_text()
                    tap("다시 보기")
            tap(label)
            tap("연습 마치기" if i == 3 else "다음 확인")
        assert p.evaluate(
            's.queue[0].kind==="receipt" && !s.submissions && s.flags.practiceTurn===s.turn'
        )

    p.wait_for_function("Object.values(gallery).every(x=>x.naturalWidth>0)")
    p.evaluate("document.fonts.ready")
    tap("우리 가족 시작")
    tap("맨 앞")
    tap("이번 달 계획")
    assert "초3 4월" in p.locator(".ahead").inner_text()
    p.locator(".ahead summary").tap()
    assert "돌봄" in p.locator(".ahead").inner_text()
    p.select_option("#hobby", "5")
    assert p.locator(".ahead[open]").count() == 1
    tap("부모 행동")
    tap("저녁 부업")
    tap("집에서 교정")
    tap("이번 달 계획")
    tap("가계부")
    assert "이미 받은 부업비" in p.locator("#inside").inner_text()
    assert "+15만" in p.locator("#inside").inner_text()
    projected = p.evaluate("monthlyCash(s)")
    assert p.evaluate("$('pop').scrollWidth <= $('pop').clientWidth + 1")
    tap("닫기")
    p.locator("#short-mode").check()
    tap("한 달 살기")
    assert p.evaluate("s.turn===1 && s.notes.some(n=>n.includes('지난달')) && s.history.length===1")
    assert p.evaluate('s.queue[0].kind!=="receipt"')
    p.reload()
    tap("이어하기")
    assert p.evaluate("read('k-quick')===true && s.history.length===1 && s.turn===1")
    assert p.evaluate("s.history[0].cash") == projected["end"]
    assert p.evaluate("s.history[0].change") == projected["change"]
    saved = p.evaluate("read(slot)")
    p.evaluate("s=springBookmark(); s.queue=[]; planner()")
    tap("가계부")
    p.locator("#inside .cashHistory summary").tap()
    assert p.locator("#inside .cashHistory tbody tr").count() == 12
    assert p.evaluate("$('pop').scrollWidth <= $('pop').clientWidth + 1")
    tap("닫기")
    p.evaluate("s=read(slot)")
    p.evaluate("sample('deadline',114)")
    solve(True)
    tap("계속 보기")
    assert saved == p.evaluate("read(slot)")
    for regular in (False, True):
        p.evaluate(
            """regular=>{
            sample('apply',114)
            if (regular) {
                s.turn=118
                s.sat=csat(s)
                s.queue=[{kind:'regular'}]
                clearMonth(s)
            }
            preview=false
            view='game'
            render()
        }""",
            regular,
        )
        # 각각 다른 대학, 정시에는 다른 군을 고른다.
        for n in [0, 1]:
            p.locator(f'article[data-college="{n}"] button').tap()
        state = p.evaluate("[s.현금,s.turn,JSON.stringify(s.picks),JSON.stringify(s.regular)]")
        tap("원서 마감 연습")
        tap("원서 회의로 돌아가기")
        assert p.evaluate("[s.현금,s.turn,JSON.stringify(s.picks),JSON.stringify(s.regular)]") == state
        tap("원서 마감 연습")
        solve(not regular, not regular)
        tap("다음 이야기")
        assert not p.locator("#paper button", has_text="원서 마감 연습").count()
        assert p.evaluate("[s.현금,s.turn,JSON.stringify(s.picks),JSON.stringify(s.regular)]") == state
        assert p.locator("#paper").inner_text().count("마감 연습 완료") == 1
        tap("장 검토")
        tap("취소")
        assert not p.evaluate("!!s.submissions")
        tap("장 검토")
        tap("접수 확정")
        charge = 8 if regular else 10
        assert p.evaluate("s.현금") == state[0] - charge
        assert p.evaluate("s.submissions[0].amount") == charge
        assert p.evaluate('s.queue[0].title.includes("접수 완료")')
        receipt = p.evaluate("s.submissions[0]")
        assert len(receipt["applications"]) == 2
        p.reload()
        tap("이어하기")
        assert p.evaluate("s.현금") == state[0] - charge
        assert p.evaluate("s.submissions") == [receipt]
        tap("수첩")
        p.locator("#inside summary", has_text="원서 접수 내역").tap()
        for a in receipt["applications"]:
            assert a["code"] in p.locator("#inside").inner_text()
        assert p.evaluate("$('pop').scrollWidth <= $('pop').clientWidth+1")
        tap("닫기")
    print(
        width, "px 터치 · 결산 간소화, 원서 연습 오답 8개·재개, 수시·정시 과금과 수첩 통과", flush=True
    )


def main():
    httpd = None
    url = os.environ.get("GAME_URL")
    single = os.environ.get("GAME_FILE")
    if not url:
        directory = Path(single).resolve().parent if single else ROOT
        httpd = ThreadingHTTPServer(("127.0.0.1", 0), partial(SilentServer, directory=directory))
        url = f"http://127.0.0.1:{httpd.server_port}/" + (Path(single).name if single else "")
        Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as w:
        b = w.chromium.launch(executable_path=shutil.which("chromium"))
        try:
            for width in (320, 390, 1280):
                p = b.new_page(
                    viewport=dict(width=width, height=760), has_touch=True, reduced_motion="reduce"
                )
                errors = []
                p.on("pageerror", lambda exc: errors.append(str(exc)))
                p.set_default_timeout(4500)
                p.set_default_navigation_timeout(35000)
                p.goto(url)
                try:
                    workflow(p, width)
                except Exception:
                    print(errors, p.locator("#paper").inner_text()[:220])
                    raise
                assert not errors, errors
                p.close()
        finally:
            b.close()
            if httpd:
                httpd.shutdown()


if __name__ == "__main__":
    main()
