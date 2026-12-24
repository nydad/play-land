"""Full play and the album, including touch targets on a short phone."""
from util import *

def geometry(p):
 info=ev(p,"""const modal=U.pop.open,el=modal?U.$('.modalBody'):document.documentElement
 const foot=U.$('.mobileFooter')?.getBoundingClientRect()
 const overlap=!modal&&foot&&foot.width&&[...document.querySelectorAll('.playColumn button')]
   .some(b=>{const t=b.getBoundingClientRect();return t.height>0&&t.bottom>foot.top&&t.top<foot.bottom})
 return [el.scrollWidth-el.clientWidth,!!overlap,el.querySelectorAll('.missing').length,/undefined|\\{나\\}|\\{짝\\}|NaN/.test(el.innerText)]""")
 assert info==[0,False,0,False],info

for w,hgt in [(390,844),(1280,800),(320,640)]:
 with game(w,hgt,mobile=w<720,standalone=sys.argv[1] if len(sys.argv)>1 else None) as (p,errors):
  p.set_default_timeout(8000)
  ev(p,"Object.assign(U.prefs,{sound:false,hold:true,reduce:true})")
  a(p,'new')
  p.locator('#childname').fill('가온')
  a(p,'quick')
  a(p,'choice:0')
  a(p,'next')
  geometry(p)
  assert ev(p,"return s.prompt.kind==='plan'&&!!U.autoChoice")
  before=ev(p,"return JSON.stringify(Y.save(s))")
  a(p,'familyPlan');geometry(p)
  a(p,'previewTogether:aim:pillow');geometry(p)
  a(p,'familyPlan');a(p,'leaveInvite')
  assert ev(p,"return JSON.stringify(Y.save(s))")==before
  a(p,'familyPlan')
  a(p,'previewTogether:aim:pillow');a(p,'doTogether:aim:pillow')
  assert ev(p,"return s.board.aim==='pillow'&&s.latest.kind==='plan'")
  ev(p,"""window.go=occasion=>{
    const find=q=>q?.occasion===occasion
    U.dismiss(false);U.stop();U.prefs.hold=true;U.prefs.pause=true
    let s=U.s
    if(s.stage==='entry'&&occasion!=='entry')Y.stepOn(s)
    for(let k=0;k<500&&!find(s.prompt)&&s.stage==='running';k++){
     const m=Y.toNext(s)
     if(m&&!find(m)&&!Y.auto(s,'read'))throw Error('could not advance')
    }
    if(!(find(s.prompt)||s.stage===occasion))throw Error(occasion+' missing')
    if(s.stage!=='running')U.register(s)
    U.mode='wait';U.persist();U.openPage()
  };go('dawn')""")
  geometry(p)
  assert '미리 고른 놀이' in p.locator('.familyPlay').inner_text()
  a(p,'familyHint');geometry(p);a(p,'close')
  p.keyboard.press('1')
  assert ev(p,"return s.latest.moment.memento==='pillow'")
  a(p,'familyMark:pillow')
  assert ev(p,"return Y.replay(U.slot()).focus==='pillow'")
  a(p,'book:album');a(p,'familyView:pillow')
  a(p,'familyMark:pillow')
  assert ev(p,"return !s.focus")
  a(p,'familyMark:pillow');a(p,'close')
  for occasion,answer in [('borrow','tape'),('overtime','playback'),('saturday','break'),('returnBook','radio')]:
   ev(p,'go(data)',occasion)
   geometry(p)
   if occasion=='overtime':
    a(p,'breadNotes');geometry(p);a(p,'close')
   if occasion=='returnBook':
    assert p.locator('.familyChoice').count()==4
    snap(p,'family-'+str(w),80)
    a(p,'familyHint');geometry(p);a(p,'close')
    ev(p,"U.prefs.large=true;U.prefs.numbers=true;U.refresh()")
    geometry(p)
   a(p,'familyChoose:'+answer)
   geometry(p)
   ev(p,"U.prefs.large=false;U.prefs.numbers=false")
  a(p,'book:album');a(p,'familyView:radio');geometry(p);a(p,'close')
  a(p,'menu');a(p,'book:calendar');geometry(p);a(p,'familyView:radio');a(p,'close')
  ev(p,"go('entry')")
  assert ev(p,"return s.firstEnd.evenings.memory.id==='pillow'")
  ev(p,"go('wayhome')")
  a(p,'book:album');a(p,'familyView:radio');a(p,'familyMark:radio');a(p,'close')
  ev(p,"go('end')")
  assert ev(p,"return s.fullEnd.evenings.memory.id==='radio'&&Y.replay(U.slot()).fullEnd.evenings.shelf.length===10")
  a(p,'shelf');a(p,'playIndex')
  assert p.locator('details.playChapter').count()==10
  assert p.locator('.findPlay').count()==40
  for el in p.locator('details.playChapter summary').all():el.click()
  geometry(p)
  a(p,'playAgain:bakery:radio');geometry(p)
  assert '가온' in p.locator('#popup').inner_text()
  snap(p,'album-'+str(w),80,False)
  a(p,'playIndex:bakery')
  assert p.locator('.playChapter[open]').count()==1
  assert not errors,errors
  print(w,'preview, calendar, 4 bakery options, two letters, replay, illustrated album OK')
