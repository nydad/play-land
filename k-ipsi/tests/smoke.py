"""Run after python -m http.server 8123 in k-ipsi. Requires Playwright and Chromium."""
import os
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360,"height":760})
    errors = []
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.set_default_timeout(9500)
    p.goto(os.getenv("GAME_URL","http://127.0.0.1:8123/"))

    def click(name):
        p.get_by_role("button",name=name).first.click()

    for child in ["아들","딸"]:
        for parent in ["아빠","엄마"]:
            click(child)
            click(parent)
            assert p.evaluate("[family.girl,family.mom]")==[int(child=="딸"),int(parent=="엄마")]
            assert parent in p.inner_text(".speech")
    click("미니게임 연습")
    click("광클 시작")
    p.get_by_text("마감 · 대기",exact=False).wait_for()
    click("다시 연습")
    for button in ["광클 시작","시간 제한 없이"]:
        click(button)
        click("토요일 오전 · 오답반")
        click("수강 신청")
        click("접수 확정")
        assert "접수 성공" in p.inner_text("body")
        if button=="광클 시작":
            click("다시 연습")
    click("현강 등록")
    click("초등학교 3학년")
    click("맨 앞")
    p.select_option("#lesson","2")
    click("한 달 진행")
    click("문 밖")
    p.reload()
    click("이어하기")
    assert p.evaluate("state.m===1 && state.tutored")
    result=p.evaluate("""()=>{
      const seen=new Set()
      for(let j=0;j<350;j++){
        const ph=state.phase
        seen.add(ph)
        if(document.documentElement.scrollWidth>360)throw Error('overflow '+ph)
        const click=(i=0)=>Array.from(app.querySelectorAll('button')).at(i).click()
        if(ph==='plan'){
          state.lesson=0;state.subject=j%5;advance(true)
        }else if(ph==='school'){
          $('second1').selectedIndex=0;click()
          if(!$('warning').textContent)throw Error('same school')
          $('second1').selectedIndex=1;click();click()
        }else if(ph==='rush')click(2)
        else if(ph==='apply'){
          if(state.year===9){
            for(let i=0;i<6;i++)click(i)
            if(!app.querySelectorAll('button')[6].disabled)throw Error('7th pick')
          }
          click(-1)
        }else if(ph==='regular'){
          if(state.offers.length||state.year===9)throw Error('수시 합격 후 정시')
          $('g0').selectedIndex=1;click()
        }else if(ph==='ending'){
          if(state.year===9){
            if(!state.offers.length)throw Error('no offer')
            click(-2)
          }else return [state.year,state.m,state.marks.length,[...seen]]
        }else click()
      }
      throw Error('stuck '+state.phase)
    }""")
    assert result[:3]==[10,11,6],result
    assert {"regular","interview","rubric","retake","semester","school","rush"}.issubset(result[3])
    assert not errors, errors
    print("OK",result)
