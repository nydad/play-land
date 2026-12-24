from util import *
for w,h in [(1366,800),(375,812),(320,640)]:
 with game(w,h,mobile=w<700,standalone=os.environ.get('SINGLE')) as (p,errs):
  p.set_default_timeout(7000)
  z=ev(p,"""
   let a=U.s=Y.start({seed:130,job:'commute',dob:'2026-02-01',name:'민준',kid:'maru'})
   U.prefs.pause=true;U.view='live';U.mode='wait'
   for(let j=0;j<600;j++){
    if(a.stage==='entry')Y.stepOn(a)
    if(a.stage!=='running')break
    let q=Y.toNext(a)
    if(!q)continue
    if(q.key==='exhibit')break
    if(!Y.auto(a,'rest'))throw Error('advance')
   }
   U.refresh()
   return [a.studio.key,a.studio.pieces.length,Y.artObjects(a).map(x=>x.id),a.prompt]
  """)
  print(w,z)
  assert z[3]['key']=='exhibit'
  ids=z[2]
  assert len(ids)>5
  assert ev(p,"return Array.from(document.querySelectorAll('.trayIcon i,.swatch i')).every(i=>i.offsetWidth>16&&i.offsetHeight>16)")
  snap(p,'exhibit-a'+str(w))
  for i in ids[1:4]:
   a(p,'insertPin:'+i)
  a(p,'pinEdit:turn')
  a(p,'paperKind:1')
  a(p,'tidyPins')
  a(p,'pinEdit:smaller')
  assert ev(p,'return Y.validPins(s,s.prompt.draft)')
  loc=p.locator('[data-pin]').first
  start=loc.bounding_box()
  x=start['x']+start['width']*.46
  y=start['y']+start['height']*.47
  p.mouse.move(x,y)
  p.mouse.down()
  p.mouse.move(x+45,y-17,steps=4)
  p.mouse.up()
  p.wait_for_timeout(90)
  shifted=loc.bounding_box()
  print('move',[(i,int(shifted[i]-start[i])) for i in ['x','y']])
  assert abs(shifted['x']-start['x']-45)<=2
  a(p,'pinUndo')
  assert abs(loc.bounding_box()['x']-start['x'])<2
  loc.focus()
  p.keyboard.press('ArrowRight')
  assert loc.bounding_box()['x']>start['x']
  a(p,'pinEdit:remove')
  assert ev(p,'return s.prompt.draft[1].length===3')
  a(p,'insertPin:'+ids[0])
  if len(ids)>4:a(p,'insertPin:'+ids[4])
  a(p,'tidyPins')
  assert ev(p,'return JSON.stringify(Y.replay(U.slot()).prompt.draft)===JSON.stringify(s.prompt.draft)')
  print('size',ev(p,"return [innerWidth,document.body.scrollWidth,document.body.scrollHeight,Array.from(document.querySelectorAll('.missing')).length]"))
  assert ev(p,'return document.body.scrollWidth<=innerWidth&&!document.querySelector(".missing")')
  snap(p,'exhibit-b'+str(w))
  a(p,'publishPins')
  snap(p,'exhibit-c'+str(w))
  assert ev(p,'return s.studio.art&&JSON.stringify(s.studio.art)===JSON.stringify(Y.replay(U.slot()).studio.art)')
  with p.expect_download() as got: a(p,'savePoster')
  file=out/('artwork'+str(w)+'.png')
  got.value.save_as(file)
  assert file.stat().st_size>50000
  a(p,'book:album')
  snap(p,'exhibit-d'+str(w))
  a(p,'close')
  assert ev(p,"""
  for(let j=0;j<500&&s.stage==='running';j++){
   if(!s.prompt)Y.toNext(s)
   if(s.prompt)Y.auto(s)
  }
  U.refresh();return s.stage==='end'&&document.querySelector('.endExhibit')!=null
  """)
  assert not errs
