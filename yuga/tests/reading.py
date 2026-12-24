"""Check the shared-care controls on real screens and replayable family inputs."""
from util import game, a, ev

def seek(page,key):
    result=ev(page,"""
    const x=Y.start({seed:1,dob:'2026-07-01',name:'도윤',parent:'엄마',job:'commute',home:'close'})
    for(let i=0;i<850;i++){
      if(x.stage==='entry')Y.stepOn(x)
      if(x.stage!=='running')break
      const p=Y.toNext(x)
      if(!p)continue
      if(data==='wish'&&p.kind==='plan'&&Y.followWish(x,Y.draft(x).board)||
         data==='light'&&Y.routine(x)||data==='weekly'&&x.weeknotes.length>12&&x.nextWeek<x.agenda[0].d||
         data==='rota'&&p.kind==='rota'||Y.view(x)?.slot===data){
        if(!U.load({...Y.save(x),autoPlan:true,daily:true}))return false
        U.prefs.pause=false;U.refresh();return true
      }
      if(!Y.auto(x))break
    }
    return false
    """,key)
    assert result,key

def screen(page,sel):
    assert page.locator(sel+':visible').count()==1,sel
    assert ev(page,"return document.documentElement.scrollWidth<=innerWidth && !U.$('.missing')"),sel
    assert ev(page,r"return !/undefined|NaN|[0-9]만원|석\s*달|[{}@]/u.test(U.app.innerText)"),sel

for w,h in [(1280,800),(390,844),(320,640)]:
    with game(w,h,mobile=w<720) as (p,errors):
        ev(p,'U.prefs.sound=false;U.prefs.reduce=true')
        a(p,'new')
        p.locator('#childname').fill('도윤')
        a(p,'quick')
        assert ev(p,"return U.prefs.auto==='some'&&U.prefs.autoplan&&!U.autoChoice")
        a(p,'choice:1')
        screen(p,'.replyCard')
        assert ev(p,'return U.waitForReader()&&!U.timer')
        a(p,'next')
        screen(p,'.planOffer')
        assert ev(p,"return ['return','cradle'].includes(U.posture(s,s.m,{plan:true}))")
        for pose in ('sleep','awake','sit','wail','tummy','stand','step','smile','milk','rock'):
            assert ev(p,"return ['cradle','rock','return','milk'].includes(U.posture(s,0,{pose:data}))"),pose
        a(p,'pause')
        assert ev(p,'return U.prefs.pause&&!U.timer&&!!U.autoChoice')
        a(p,'take')
        screen(p,'.planPage')
        assert ev(p,"""return [...document.querySelectorAll('.saving button,.prevChip b,.prevChip span')].every(b=>{
            const r=document.createRange();r.selectNodeContents(b)
            return r.getClientRects().length===1&&b.scrollWidth<=b.clientWidth+1
        })"""),w
        a(p,'weekday:2')
        a(p,'addAct:book')
        a(p,'forecast')
        a(p,'close')
        assert ev(p,"return U.planDraft.b.slots[2]==='book'&&U.mine===s.prompt&&!U.timer")
        a(p,'setPlan')
        assert ev(p,"return s.board.slots[2]==='book'&&Y.replay(U.slot()).board.slots[2]==='book'")
        # Taking over must survive opening the diary and reloading the game.
        seek(p,'light')
        screen(p,'.suggestion')
        a(p,'take')
        screen(p,'.decide')
        assert ev(p,'return U.slot().manual&&U.load(U.slot())')
        screen(p,'.decide')
        assert ev(p,'return U.mine===s.prompt&&!U.autoChoice&&!U.timer')
        a(p,'book:diary');a(p,'close')
        before=ev(p,'return s.decisions.length')
        a(p,'numbers')
        assert ev(p,'return !!U.prefs.numbers&&!U.autoChoice')
        p.keyboard.press(str(ev(p,'return Y.view(s).options.find(o=>!o.why).i+1')))
        assert ev(p,"return s.decisions.length===data+1&&s.latest.by==='me'",before)
        seek(p,'light')
        a(p,'accept')
        assert ev(p,"return s.latest.by==='read'&&U.mode==='result'")
        # A draft is only a preview, and superseding a plan spends no cash.
        seek(p,'wish')
        screen(p,'.planOffer')
        expected=ev(p,"return [s.d,s.actions.length,s.points.cash,Y.followWish(s,U.autoChoice.value)]")
        a(p,'tryWish')
        screen(p,'.wishSheet')
        a(p,'close')
        assert ev(p,'return [s.d,s.actions.length,s.points.cash]')==expected[:3]
        a(p,'tryWish');a(p,'promiseWish')
        screen(p,'.replyCard')
        assert ev(p,'return s.board')==expected[3]
        assert ev(p,'return s.points.cash===data&&!!s.latest.agreement&&U.waitForReader()&&!U.timer',expected[2])
        assert ev(p,'return U.load(U.slot())&&U.waitForReader()')
        assert ev(p,'return s.board')==expected[3]
        a(p,'book:family');a(p,'close')
        assert ev(p,'U.book("child");return U.$(".bedtimes .nightStrip").childElementCount===4')
        a(p,'close')
        # Holding manual text also pauses delegated decisions.
        ev(p,'U.prefs.hold=true')
        seek(p,'light')
        assert ev(p,'return !!U.autoChoice&&!U.timer&&!U.$(".autoLine")')
        a(p,'accept')
        assert ev(p,'return U.waitForReader()&&!U.timer')
        seek(p,'rota')
        a(p,'fill');a(p,'setRoute')
        assert ev(p,"return U.mode==='result'&&s.latest.kind==='rota'&&s.latest.by==='me'&&!U.timer")
        ev(p,'U.prefs.hold=false;U.prefs.numbers=false')
        for kind in ['vaccine','sickcall','hundred','word']:
            seek(p,kind)
            screen(p,'.decide')
            assert ev(p,"return !U.autoChoice&&!U.timer")
            if kind=='hundred': assert '100일째' in p.locator('.calendarDay').inner_text()
        if w==390:
            # No unintentional action behind the book or while reading a proposal.
            seek(p,'light')
            before=ev(p,'return s.actions.length')
            ev(p,'U.prefs.speed=4;U.refresh()')
            p.locator('.saying').dispatch_event('pointerdown',{'isPrimary':True,'pointerId':10})
            assert ev(p,'return U.holding&&!U.timer')
            p.wait_for_timeout(2100)
            assert ev(p,'return s.actions.length')==before
            p.locator('.saying').dispatch_event('pointerup',{'isPrimary':True,'pointerId':10})
            assert ev(p,'return !U.holding&&!!U.timer')
            a(p,'book:diary')
            assert ev(p,'return !U.timer')
            p.wait_for_timeout(2200)
            assert ev(p,'return s.actions.length')==before
            a(p,'close')
            p.wait_for_function("n=>YugaUI.s.actions.length>n",arg=before,timeout=4500)
            assert ev(p,"return s.decisions.at(-1).by==='read'")
        # Start directly from a fresh family with assistance turned off.
        a(p,'menu');a(p,'home')
        a(p,'new');a(p,'newGame')
        a(p,'setup:1');a(p,'setup:2');a(p,'autob:0');a(p,'start')
        assert ev(p,"return !U.prefs.autoplan&&U.prefs.auto==='me'")
        a(p,'choice:0');a(p,'next')
        screen(p,'.planPage')
        # A change to future help must not confirm or overwrite the current draft.
        a(p,'weekday:2');a(p,'addAct:book')
        a(p,'autoplan')
        assert ev(p,'return U.slot().manual&&U.slot().autoPlan&&U.mine===s.prompt')
        a(p,'forecast');a(p,'close')
        assert ev(p,"return U.planDraft.b.slots[2]==='book'&&!U.autoChoice&&!U.timer")
        a(p,'menu');a(p,'settings');a(p,'option:autoplan')
        assert ev(p,'return U.slot().autoPlan===false')
        a(p,'close')
        assert ev(p,'return !!U.planDraft&&!U.autoChoice&&!U.timer')
        a(p,'setPlan')
        assert ev(p,"return s.board.slots[2]==='book'&&!U.slot().autoPlan")
        assert not errors,errors
        print(w,'controls, plan preview, save, promises, interruption, direct play OK')
