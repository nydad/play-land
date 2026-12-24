from util import *
for w,h in [(1366,820),(375,812),(320,640)]:
 with game(w,h,standalone=os.environ.get('SINGLE'),mobile=w<710) as (p,e):
  ev(p,"U.s=Y.start({kid:'bomi',seed:723,job:'hybrid',name:'유나'});U.view='live';U.prefs.pause=true;U.mode='wait';U.refresh()")
  first=ev(p,"return Y.view(s).id")
  a(p,'choice:2')
  a(p,'drawer:'+first+':direct')
  a(p,'markMemento:'+first)
  a(p,'recall:'+first)
  assert ev(p,"return U.back.startsWith('drawer:')")
  a(p,'close')
  assert ev(p,"return Y.replay(U.slot()).pocket[0]") == first
  ev(p,"""while(s.stage==='running' && s.m<69){Y.toNext(s);if(s.prompt)Y.auto(s,'read')};U.mode='wait';Y.toNext(s);U.persist();U.refresh()""")
  a(p,'book:album')
  assert ev(p,'return !document.querySelector(".miniDrawer .missing")')
  a(p,'drawer')
  chosen=ev(p,"return ['askBaby','oldBox','wishBox'].map(k=>s.chosen[k].id)")
  for id in chosen:
   a(p,'selectMemento:'+id)
   a(p,'markMemento:'+id)
  snap(p,'treasure'+str(w))
  overflow=ev(p,"let t=U.$('.modalBody');return [t.scrollWidth-t.clientWidth,U.$$('.missing').length,U.$$('.cabinet .dotStar').length]")
  assert overflow==[0,0,3],overflow
  assert ev(p,"return Y.replay(U.slot()).pocket") == chosen
  a(p,'selectMemento:'+chosen[0])
  a(p,'recall:'+chosen[0])
  a(p,'drawer:'+chosen[0]+':album')
  a(p,'close')
  report=ev(p,"""while(s.stage==='running'){Y.toNext(s);if(s.prompt)Y.auto(s)}
   U.register(s);U.persist();U.refresh()
   if(s.firstEnd.letter.indexOf(s.firstEnd.packed[0].line)<0)throw new Error('letter')
   return [Y.collection(s).length,s.firstEnd.packed.map(d=>d.id),Y.replay(U.slot()).firstEnd.letter===s.firstEnd.letter]""")
  assert report[1]==list(reversed(chosen)) and report[2],report
  print(w,report)
  a(p,'recall:'+chosen[0])
  a(p,'close')
  assert not e
