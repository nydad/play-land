from util import *
from json import loads
import sys
report=loads((out/(sys.argv[1]+'.json')).read_text())
with game(1366,800) as (p,err):
 for k in sys.argv[2:]:
  idx,d,m,seed=report['first'][k]
  real=ev(p,"""
   let [i,id,seed]=data;
   let a=U.s=Y.start({seed,dob:Y.iso(Date.UTC(2026,0,(i*199)%365+1)),home:['lean','two','close'][i%3],parent:i%2?'아빠':'엄마',kid:i%4<2?'bomi':'maru',job:['hybrid','shift','commute'][Math.trunc(i/3)%3]})
   for(let j=0;j<600;j++){
    if(a.stage==='entry')Y.stepOn(a)
    let q=Y.toNext(a);if(!q)continue
    if(q.id===id){U.live();return true}
    if(q.kind==='rota'){
      const r=Y.arr(a),opts=Y.routes(a,r)
      Y.settle(a,i%6===0?r.periods.map(_=>'unpaid'):i%5===1?Y.suggested(a,r):Y.one(a,'roster.'+q.key,opts).values)
    }
    else Y.auto(a,i%5===1?'read':'random')
   }
   return false
  """,[idx,k,seed])
  if not real:print('unavailable',k);continue
  snap(p,'seen-'+k)
 assert not err
