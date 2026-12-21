"""Run with local Playwright & Chromium. GAME_FILE selects the single-file build to serve locally."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
import json
from pathlib import Path
import shutil
from threading import Thread
from functools import partial

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PLAY = "(" + (ROOT / "tests" / "play.js").read_text(encoding="utf8") + ")"


class SilentServer(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercises(p):
    def click(text):
        area = p.locator("#inside") if p.locator("#pop").is_visible() else p
        role_button = text in {"딸", "아들", "아빠", "엄마"}
        area.get_by_role("button", name=text, exact=role_button).first.click()

    def sized():
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), p.url
        assert p.evaluate(
            "!(/NaN|undefined|아이큐|IQ|aptitude/.test(document.querySelector('main').innerText))"
        )

    p.evaluate("Promise.all(Object.values(gallery).map(v=>v.decode()))")
    assert p.evaluate(
        "Object.values(gallery).length===11 && Object.values(gallery).every(v=>v.naturalWidth>0)"
    )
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
    assert p.evaluate("tableau.who") == "tutor"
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
    click("수첩")
    # 화면을 열어 두는 중에는 카운트다운이 소비되지 않는다.
    paused = p.evaluate("miniRun.clock.now()")
    p.wait_for_timeout(280)
    assert paused == p.evaluate("miniRun.clock.now()")
    click("닫기")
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
    p.locator("#paper .tag", has_text="대기").wait_for(timeout=11000)
    assert p.evaluate("view!=='race'")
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

    p.evaluate("sample('route',79)")
    before_drive = p.evaluate("s.현금")
    assert p.locator(".rideMap svg").count() == 1
    click("우회 도로")
    click("분식집 한 끼")
    click("늦은 반 문의")
    assert "18:00" in p.inner_text("#paper")
    assert p.evaluate("s.현금") == before_drive
    click("일정 확정")
    assert p.evaluate("s.현금") == before_drive - 4
    p.evaluate("sample('route',79);s.현금=0;routeView()")
    assert p.get_by_role("button", name="일정 확정").is_disabled()
    click("체험만 쉬고")
    assert p.evaluate("s.현금") == 0

    # 한 장면 미리보기의 후속 이야기. 선택 중간 저장은 본편에 영향을 주지 않는다.
    for name, turn, min_count in [
        ("smoke", 66, 3),
        ("acne", 52, 3),
        ("spat", 69, 2),
        ("crush", 61, 5),
        ("lateTrain", 91, 2),
        ("myStory", 74, 3),
        ("radioDay", 55, 2),
        ("route", 79, 1),
        ("tutor", 13, 3),
        ("experiment", 87, 1),
        ("holiday", 64, 2),
        ("notice", 113, 1),
        ("winterStage", 118, 1),
        ("care", 1, 1),
        ("pushback", 92, 1),
        ("intro", 0, 1),
        ("lead", 87, 1),
        ("exam", 116, 1),
    ]:
        p.evaluate("([type,turn])=>sample(type,turn)", [name, turn])
        r = p.evaluate(PLAY, {"mode": "scene"})
        assert len(r["log"]) >= min_count, r
        sized()
    assert p.evaluate("localStorage.getItem(slot)") == saved

    p.evaluate("home()")
    click("한 장면 먼저")
    click("결말 비교")
    for i, ending in enumerate(("home", "distance", "home")):
        p.locator("#inside button.option").nth(i).click()
        assert p.evaluate("s.end.tie") == ending
        assert p.evaluate("s.end.id") == (0 if i < 2 else -1)
        click("몇 해 뒤의 소식")
        click("부모에게 안부")
        p.get_by_text("학년별 신뢰").first.click()
        assert p.locator("#paper tbody tr").count() == 10
        sized()
        click("다른 결말과 비교")
    click("닫기")
    assert p.evaluate("localStorage.getItem(slot)") == saved
    assert p.evaluate("read(archiveKey,[]).length") == 0

    # 실제 공고 확인과 배우자 소식의 왕복. 비용이나 달이 두 번 적용되지 않는다.
    p.evaluate("sample('lead',87)")
    click("결정 전 공고")
    p.locator("#paper button.option").first.click()
    click("다음 이야기")
    assert p.evaluate("s.turn===87 && s.actions.length===1 && s.flags.checked===89")
    assert "대조" in p.inner_text("#paper")

    p.evaluate("sample('apply',114)")
    click("아이가 접어 온 원서")
    assert "희망 원서" in p.inner_text("#inside")
    click("한 장은 네가 정해")
    click("원서 회의로")
    assert p.evaluate("s.picks[0]===s.conversations[0].id && s.extra.부모시간===2")
    click("지원 약속 ·")
    click("이 원서 찾아보기")
    click("빼기")
    click("수시 건너뛰기")
    assert "지키지 못한 약속" in p.inner_text("#inside")
    click("취소")
    assert p.evaluate("s.broken===0 && s.extra.부모시간===2")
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
        ("full", 0, 1, 1, 0, 1),
        ("full", 1, 0, 2, 1, 0),
        ("senior", 0, 1, 0, 1, 0),
    ):
        info = p.evaluate(PLAY, dict(mode=mode, yr=yr, side=side, diff=diff, mom=mom, girl=girl))
        assert info["comp"] == 119 + 12 * yr and info["score"] == 192
        if mode == "full":
            assert info["id"] == 21 and info["admit"] == "정시", info
        print(
            f"{mode} · {info['comp'] + 1} turns · {info['n']} steps · {info['admit']} · {info['finish']}",
            flush=True,
        )
        sized()
    assert p.evaluate("read(archiveKey,[]).length") == 2
    click("처음으로")
    click("졸업 앨범")
    p.locator("#inside .option").first.click()
    assert "열 해" in p.inner_text("#inside")
    click("두 기록 나란히")
    assert "서로 다른 가족" in p.inner_text("#inside")
    assert "NaN" not in p.locator("#inside svg").evaluate("svg=>svg.outerHTML")
    assert "재수" in p.inner_text("#inside")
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


def spring_material(p):
    # 사용자 파일이나 입력을 읽지 않고, 위에서 새로 만든 고정 사례만 출판한다.
    return p.evaluate("""() => {
        const b = read(bookmarkKey)[0]
        if (b.turn !== 96 || b.seed !== 4 || b.actions.length) throw Error('첫 달의 책갈피 누락')
        const blank = makeFamily(b.family,b.seed)
        const delta = Object.fromEntries(Object.entries(b).filter(([k,v]) =>
          JSON.stringify(blank[k]) !== JSON.stringify(v)))
        const [other,first] = read(archiveKey).slice(0,2)
        const take = ({years,counts,tie,headline,title,place,origin}) =>
          ({years,counts,tie,headline,title,place,origin})
        return {family:b.family,seed:b.seed,delta,choices:[take(first),take(other)]}
    }""")


def spring_javascript(data):
    # 해마다 다시 돌려 볼 수 있게 구간별 한 행으로 적는다.
    def line(obj):
        return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))

    def rows(obj):
        if not isinstance(obj, list) or not obj or not isinstance(obj[0], dict):
            return line(obj)
        return "[\n" + "".join("    " + line(entry) + ",\n" for entry in obj) + "  ]"

    lines = [
        "'use strict'",
        "// 고2 3월의 책갈피와 두 졸업 기록. tests/smoke.py의 PAIRED=1, SPRING_EXPORT=spring.js로 갱신한다.",
        "// 초3부터 실제로 진행한 고정 사례의 차이만 저장한다. 성향과 기초 능력은 같은 시작값으로 다시 생성한다.",
        "const springStories = " + line(data["choices"]),
        "function springBookmark() {",
        "  const initial = makeFamily(" + line(data["family"]) + ", " + str(data["seed"]) + ")",
        "  return Object.assign(initial, {",
    ]
    for k, v in data["delta"].items():
        lines.append("    " + line(k) + ": " + rows(v).replace("\n", "\n  ") + ",")
    return "\n".join(lines + ["  })", "}", ""])


def spring_campaign(p):
    # 두 기록은 읽기 전용이고, 왼쪽의 한 칸은 본인이 갈림길부터 끝낸 기록이다.
    def click(text):
        area = p.locator("#inside") if p.locator("#pop").is_visible() else p
        role_button = text in {"딸", "아들", "아빠", "엄마"}
        area.get_by_role("button", name=text, exact=role_button).first.click()

    p.evaluate("home()")
    saved = p.evaluate("[read(slot),read(archiveKey),read(bookmarkKey)]")
    click("고2부터 시작하기")
    assert "고2 3월의 갈림길" in p.inner_text("#inside")
    click("닫기")
    click("한 장면 먼저")
    click("고2 3월의 갈림길")
    p.get_by_role("button", name="두 번의 플레이 비교", exact=True).click()
    assert p.evaluate("document.getElementById('which-a')===null")
    assert p.locator("#inside svg polyline").count() == 2
    p.get_by_text("학년별 수치 보기", exact=True).click()
    for label, a, b in (("스트레스", 35, 67), ("성실", 66, 67), ("부부", 68, 72), ("나와 신뢰", 93, 32)):
        p.get_by_role("button", name=label, exact=True).click()
        row = p.locator("#inside details[open] tbody tr").nth(9)
        assert row.is_visible() and row.inner_text().split() == ["고3", str(a), str(b)]
        assert p.evaluate("$('pop').scrollWidth <= $('pop').clientWidth + 1")
    p.get_by_text("두 통의 안부 편지").click()
    assert "우리 집 금요일" in p.inner_text("#inside") and "요즘은 십 분씩" in p.inner_text("#inside")
    click("고2 3월의 갈림길로")
    assert saved == p.evaluate("[read(slot),read(archiveKey),read(bookmarkKey)]")
    click("내가 고2부터 해 보기")
    click("이때부터 시작")
    assert p.evaluate("s.turn===96 && s.credits===64 && s.seed===4 && !s.actions.length && !preview")
    assert saved[0] == p.evaluate("read(previousKey)")
    info = p.evaluate(PLAY, {"mode": "paired", "seed": 4, "side": 0, "resume": True})
    assert info["id"] == 0 and info["rel"] == "home"
    assert p.evaluate("JSON.stringify(s.end.years)===JSON.stringify(springStories[0].years)")
    click("몇 해 뒤의 소식")
    click("부모에게 안부")
    click("두 갈래와 내 결말 비교")
    assert "내 기록 1" in p.inner_text("#inside")
    p.select_option("#which-b", "1")
    assert p.evaluate("$('which-b').value === '1'")
    assert p.locator("#inside svg polyline").count() == 2
    assert p.evaluate("read(archiveKey).length") == len(saved[1]) + 1
    click("닫기")
    print("고2 3월 갈림길 · 관람 시 원본 보존 · 재현과 내 결말 비교 통과", flush=True)


def paired_campaigns(p):
    # 같은 시작값, 고2 3월 이후 부모 행동 규칙만 변경. 판정값이나 시험 점수를 대입하지 않는다.
    p.set_viewport_size({"width": 360, "height": 780})
    a = p.evaluate(PLAY, {"mode": "paired", "seed": 4, "side": 0, "bookmark": True})
    p.reload()
    p.get_by_role("button", name="책갈피").click()
    p.get_by_role("button", name="여기서 계속").first.click()
    p.get_by_role("button", name="이때부터 시작").click()
    assert p.evaluate("s.turn===96 && s.seed===4 && s.actions.length===0")
    assert p.evaluate("read(previousKey).end.tie") == "home"
    b = p.evaluate(PLAY, {"mode": "paired", "seed": 4, "side": 1, "resume": True})
    fixed = spring_material(p)
    export = os.environ.get("SPRING_EXPORT")
    if export:
        Path(export).write_text(spring_javascript(fixed), encoding="utf8")
    else:
        assert p.evaluate("springStories") == fixed["choices"]
        assert p.evaluate("springBookmark()") == p.evaluate("read(bookmarkKey)[0]")
    assert a["id"] == b["id"] == 0, (a, b)
    assert a["work"] == b["work"] and a["route"] == b["route"] == "수시"
    assert a["marks"][:2] == b["marks"][:2]
    assert a["rel"] == "home" and b["rel"] == "repair"
    assert a["senior"]["stress"] < b["senior"]["stress"]
    assert a["senior"]["trust"] > b["senior"]["trust"]
    assert p.evaluate("read(archiveKey).slice(0,2).map(v=>v.tie)") == ["repair", "home"]
    p.get_by_role("button", name="저장·홈").click()
    p.get_by_role("button", name="졸업 앨범").click()
    p.get_by_role("button", name="두 기록 나란히 보기").click()
    assert "같은 아이, 같은 출발" in p.inner_text("#inside")
    assert p.evaluate("$('pop').scrollWidth <= $('pop').clientWidth + 1")
    assert p.locator("#inside svg polyline").count() == 2
    p.get_by_role("button", name="스트레스", exact=True).click()
    assert "학년별 스트레스" in p.inner_text("#inside")
    p.get_by_text("학년별 수치 보기", exact=True).click()
    assert p.locator("#inside tbody tr").nth(9).inner_text().split() == [
        "고3",
        str(b["senior"]["stress"]),
        str(a["senior"]["stress"]),
    ]
    assert p.evaluate("read(archiveKey)[0].counts.news") == b["storiesTold"]
    p.get_by_role("button", name="앨범으로").click()
    p.locator("#inside button.option").first.click()
    p.get_by_role("button", name="같은 가족으로 다시 시작").click()
    p.get_by_role("button", name="이때부터 시작").click()
    assert p.evaluate("s.seed===4&&s.turn===0&&!s.end&&s.record.length===0")
    assert p.evaluate("read(bookmarkKey)[0].turn") == 96
    print("동일 가족 의예과 진학 비교와 책갈피 복원 통과", a, b)


def temporary_storage(browser, url):
    # 로컬 저장이 막혀도 창을 닫기 전까지는 같은 달력과 결산을 이어서 볼 수 있다.
    p = browser.new_page(viewport={"width": 320, "height": 720}, reduced_motion="reduce")
    p.set_default_timeout(7500)
    p.set_default_navigation_timeout(30000)
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.add_init_script(
        """Storage.prototype.setItem = () => {throw new DOMException("full","QuotaExceededError")}"""
    )
    p.goto(url)
    p.get_by_role("button", name="우리 가족 시작").click()
    p.get_by_role("button", name="맨 앞").first.click()
    p.get_by_role("button", name="이번 달 계획").click()
    assert "저장이 제한" in p.inner_text("#foot")
    # 다음 달에 자동 회복이 발생하더라도 전월 영수증의 수치가 달라지지 않는다.
    p.evaluate("s.flags.careUntil=1; s.피로=45; s.plan.lesson=0; planner()")
    p.get_by_role("button", name="한 달 살기").click()
    assert "계획을 실행한 뒤" in p.inner_text("#paper")
    assert p.evaluate(
        "s.turn===1 && s.queue[0].snapshot.피로===s.record[0].tired && s.피로+4===s.queue[0].snapshot.피로"
    )
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    receipt = p.inner_text("#under")
    assert p.locator("#under .stats b").nth(1).inner_text() == str(
        p.evaluate("Math.round(s.record[0].tired)")
    )
    p.get_by_role("button", name="저장·홈").click()
    p.get_by_role("button", name="이어하기").first.click()
    assert p.inner_text("#under") == receipt
    assert p.evaluate("localStorage.getItem(slot) === null && volatileCopies.has(slot)")
    assert not errors, errors
    p.close()
    print("저장 공간 부족 시 같은 창에서 이어하기 · 월말 결산 수치 보존 통과", flush=True)


def offline_campaigns(browser, url):
    # 단일 파일을 한 번만 연 뒤 인터넷 연결과 로컬 서버 접근을 모두 끊고 두 번 졸업한다.
    page = browser.new_page(
        viewport={"width": 390, "height": 844},
        service_workers="block",
        locale="ko-KR",
        reduced_motion="reduce",
    )
    network, errors = [], []
    page.on("request", lambda r: network.append(r.url) if r.url.startswith("http") else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    try:
        page.goto(url)
        page.context.set_offline(True)
        assert page.evaluate("!navigator.onLine")
        page.evaluate("document.fonts.ready")
        page.evaluate("Promise.all(Object.values(gallery).map(v=>v.decode()))")
        page.get_by_role("button", name="우리 가족 시작").wait_for()
        for yr in (0, 1):
            info = page.evaluate(
                PLAY,
                {"mode": "full", "yr": yr, "side": 1 - yr, "diff": 1 + yr, "mom": 1 - yr, "girl": yr},
            )
            assert info["comp"] == 119 + 12 * yr and info["admit"] == "정시"
            assert page.evaluate("!navigator.onLine && read(archiveKey,[]).length") == yr + 1
        assert network == [url], network
        assert not errors, errors
    finally:
        page.close()
    print("단일 HTML 첫 요청 직후 오프라인 전환 · 현역과 재수 완주 · 졸업 앨범 두 건 확인")


def main():
    url = os.environ.get("GAME_URL")
    httpd = None
    single = os.environ.get("GAME_FILE")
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
        p.on("request", lambda r: requests.append(r.url) if r.url.startswith("http") else None)
        p.on("pageerror", lambda error: errors.append(str(error)))
        p.set_default_timeout(7500)
        p.set_default_navigation_timeout(30000)
        p.goto(url)
        try:
            temporary_storage(browser, url)
            exercises(p)
            if os.environ.get("PAIRED"):
                if not os.environ.get("SPRING_EXPORT"):
                    spring_campaign(p)
                paired_campaigns(p)
            assert not errors, errors
            if single:
                assert all(req == url for req in requests), requests
                offline_campaigns(browser, url)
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
