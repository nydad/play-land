"""Touch checks for family setup, six vacations and deterministic variants of the queue.

Only preconditions (month and random seed) are set when a particular waiting-list result is needed.
The normal game handles the player's choices, billing, result and time limit.
"""

import os
import sys

sys.dont_write_bytecode = True
from smoke import ROOT, SilentServer, ThreadingHTTPServer, partial, Thread, sync_playwright, shutil


def run(p, url):
    errors = []
    p.on("pageerror", lambda exc: errors.append(str(exc)))
    p.goto(url, wait_until="domcontentloaded", timeout=60000)

    def ready():
        p.evaluate("Promise.all(Object.values(gallery).map(x=>x.decode()))")
        p.evaluate("document.fonts.ready")

    ready()

    def tap(label, exact=False):
        p.get_by_role("button", name=label, exact=exact).first.tap()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), label
        assert not errors, errors

    assert p.evaluate("quietMotion && !hasSound")
    tap("소리 끔")
    p.reload()
    ready()
    assert p.evaluate("hasSound && read('k-sound')")
    tap("소리 켬")
    assert p.evaluate("!hasSound && read('k-sound')===false")
    # The setup screen and the 22 previews share one set of selections.
    for child in range(2):
        tap(("아들", "딸")[child], True)
        for parent in range(2):
            tap(("아빠", "엄마")[parent], True)
            for tier, level in enumerate(["초급", "중급", "상급"]):
                tap(level, True)
                assert p.locator('button[data-setup][aria-pressed="true"]').count() == 3
                assert p.evaluate("[s.family.girl,s.family.mom,s.family.diff]") == [child, parent, tier]
                assert p.evaluate("parents(s)") == (["엄마", "아빠"] if parent else ["아빠", "엄마"])
                assert str([720, 530, 370][tier]) in p.inner_text("#paper")
                assert p.evaluate(
                    "!(/아이큐|IQ|aptitude|\\b[IE][SN][FT][JP]\\b/.test(document.body.innerText))"
                )
    tap("초급", True)
    tap("한 장면 먼저")
    labs = p.evaluate("samplesList.map(r=>r[0])")
    assert len(labs) == len(set(labs)) == 22
    for label in labs:
        assert p.locator("#inside").get_by_role("button", name=label, exact=True).count() == 1, label
    tap("현강 광클", True)
    tap("시간 제한 없이")
    tap("토요일 오후 · 오답반")
    assert p.evaluate("view==='race' && !s.flags.classUntil")
    tap("토요일 오전 · 오답반")
    tap("수강 신청")
    tap("접수 확정")
    tap("기존 일정 유지")
    assert p.evaluate("!availableClasses(s).includes(3) && s.queue[0].kind==='receipt'")
    print("가족 12조합, 장면 22개, 소리 저장과 모션 줄이기, 다른 반과 기존 일정 통과")
    outcomes = set()
    for seed in range(50):
        p.evaluate("seed=>{sample('rush',101);s.seed=seed}", seed)
        tap("시간 제한 없이")
        tap("대기 신청으로")
        text = p.inner_text("#paper")
        assert "대기 " in text
        if "한 자리 잡았다" in text:
            outcomes.add("seat")
            before = p.evaluate("s.현금")
            tap("현강 일정에 담기")
            assert p.evaluate("s.현금") == before
            assert p.evaluate("s.plan.lesson===3 && budget(s).paid===54")
            assert p.evaluate(
                "[101,102,103,104].map(turn=>availableClasses({...s,turn}).includes(3))"
            ) == [True, True, True, False]
        else:
            assert "대기 마감" in text
            outcomes.add("closed")
            score = p.evaluate("s.수학")
            tap("교내 질문 시간")
            assert p.evaluate("s.수학") == score + 1
            assert p.evaluate("!availableClasses(s).includes(3)")
        if len(outcomes) == 2:
            break
    assert outcomes == {"seat", "closed"}
    p.evaluate("sample('rush',125);s.repeatMode=3")
    tap("시간 제한 없이")
    tap("토요일 오전 · 오답반")
    tap("수강 신청")
    tap("접수 확정")
    tap("기숙 특강 참여")
    assert p.evaluate("s.extra.시간===4 && !availableClasses(s).includes(3)")
    print("대기 마감, 취소 자리, 유효기간 3개월, 기숙 특강 통과")
    for turn in (64, 69):
        for i in range(6):
            p.evaluate("t=>sample('holiday',t)", turn)
            name, cost = p.evaluate("i=>[vacationTypes[i].title,vacationTypes[i].cost]", i)
            before = p.evaluate("s.현금")
            ideal = "♥" in p.get_by_role("button", name=name).first.inner_text()
            tap(name)
            assert p.evaluate("[s.turn,s.holiday.kind,s.현금,s.holidayHistory.length]") == [
                turn + 1,
                i,
                before - cost,
                1,
            ]
            assert p.evaluate('s.queue[0].kind==="receipt" && s.holiday.turn===s.turn')
            assert p.evaluate('s.queue[0].fx.includes("열정+5 신뢰+3")') == ideal
        p.evaluate("t=>{sample('holiday',t);s.현금=0;holidayView()}", turn)
        for j, v in enumerate(p.evaluate("vacationTypes.map(v=>[v.title,v.cost])")):
            assert p.get_by_role("button", name=v[0]).first.is_enabled() == (v[1] == 0)
    print("여름·겨울 여섯 일정, 예약 비용·희망 효과, 잔액 부족 통과")
    p.evaluate("sample('pray',115);preview=false;render()")
    tap("지금은 넘어가기")
    tap("부모 행동")
    tap("응원하러 가기")
    tap("절에서")
    tap("시간제한 없이")
    for chunk in ("시험이 끝나고", "네가 먼저", "점수보다"):
        tap(chunk)
    tap("전하기")
    assert p.evaluate("[s.행운,s.actions.length,s.flags.prayerOffered]") == [22, 1, True]
    p.reload()
    ready()
    tap("이어하기")
    tap("이번 달 계획")
    tap("부모 행동")
    assert p.locator("#inside").get_by_role("button", name="응원하러 가기").count() == 0
    assert p.evaluate("[s.행운,s.actions.length]") == [22, 1]
    assert not errors, errors
    print("기도 미루기, 부모 행동으로 재개, 새로고침 후 중복 방지 통과")


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SilentServer, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    url = os.environ.get("GAME_URL", f"http://127.0.0.1:{server.server_port}/")
    with sync_playwright() as api:
        browser = api.chromium.launch(
            executable_path=os.environ.get("AG_CHROMIUM", shutil.which("chromium"))
        )
        try:
            p = browser.new_page(
                viewport={"width": 360, "height": 780}, reduced_motion="reduce", has_touch=True
            )
            p.set_default_timeout(30000)
            run(p, url)
        finally:
            browser.close()
            server.shutdown()
