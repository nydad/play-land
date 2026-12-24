from util import *

# Encoding a 1440×2500 PNG can outlast the normal click timeout on shared CI.
card_timeout=30000
for w,h,kid in [(1280,880,'bomi'),(375,812,'maru')]:
 with game(w,h,mobile=w<720,standalone=sys.argv[1] if len(sys.argv)>1 else None) as (p,e):
  a(p,'shelf')
  ev(p,"U.invoke('collect:book.hands')")
  a(p,'shelf')
  a(p,'close')
  for k in ['about','play','research','credits']:
   ev(p,"U.info(data)",k)
   ov=ev(p,"let b=U.$('.modalBody');return b.scrollWidth-b.clientWidth")
   assert not ov,(k,ov)
  a(p,'close')
  ev(p,"U.s=Y.start({kid:data,seed:723,job:'hybrid',name:data==='bomi'?'봄이':'이준'});U.view='live';U.prefs.pause=true; U.mode='wait'",kid)
  def finish():
   ev(p,"while(s.stage==='running') {Y.toNext(s);if(s.prompt&&!Y.auto(s,'read'))throw Error(JSON.stringify(s.prompt))};U.register(s);U.persist();U.refresh()")
   assert ev(p,"return document.documentElement.scrollWidth<=innerWidth")
   print(ev(p,"return [s.d,s.stage,s.photos.length,s.decisions.length,s.count.smiles,s.firstEnd.title,s.fullEnd?.title,U.history.collect,document.querySelectorAll('.missing').length]"))
   assert ev(p,"return Y.replay(Y.save(s)).stage===s.stage")
  finish()
  snap(p,'end'+str(w))
  with p.expect_download(timeout=card_timeout) as d:
   a(p,'keepsake')
  def check_card(download,key):
   assert download.suggested_filename.endswith('.png'),download.suggested_filename
   target=out/(key+str(w)+'.png')
   download.save_as(str(target))
   raw=target.read_bytes()
   assert raw[:8]==bytes.fromhex('89504e470d0a1a0a') and len(raw)>50000
   size=[int.from_bytes(raw[i:i+4],'big') for i in (16,20)]
   assert size==[1440,2500],size
   return raw
  check_card(d.value,'card')
  a(p,'continue')
  finish()
  snap(p,'endmore'+str(w))
  with p.expect_download(timeout=card_timeout) as d:a(p,'keepsake')
  full_card=check_card(d.value,'cardmore')
  a(p,'shelf')
  snap(p,'shelf'+str(w),190,False)
  a(p,'shelfRow:0')
  a(p,'early:0')
  a(p,'close')
  a(p,'home')
  a(p,'shelf')
  a(p,'shelfRow:0')
  with p.expect_download(timeout=card_timeout) as d:a(p,'postcard')
  assert check_card(d.value,'cardshelf')==full_card,'The album exported a different postcard'
  a(p,'close')
  a(p,'resume')
  assert ev(p,"return s.stage==='end'")
  a(p,'new')
  assert ev(p,"return U.config.o.turn===2")
  print(w,"done",e)
  assert not e
