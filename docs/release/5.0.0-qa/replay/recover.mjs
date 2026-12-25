// 1차 검수 후보에서 node ../tools/recover.mjs 24 >../sim/recover.ndjson
// 같은 가족과 '골고루' 의사결정을 유지한다. 오직 일반 계절 결정 때 요청하는 일곱 칸 시간표만 변경.
// 학교 및 아이가 고정한 칸은 setSeason/allowed에서 실게임과 같이 처리. 한정 카드는 손대지 않는다.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
const {engine:e, ways}=await import(pathToFileURL(resolve('tests/engine.mjs')))
const times=Number(process.argv[2]??1), begin=Number(process.argv[3]??0)
for(let i=begin;i<begin+times;i++) for(let diff=0;diff<3;diff++)for(let drop of [0,48,84,108,120]){
  const opt={name:'지우',girl:i%2,mom:(i>>1)%2,diff},seed=510007+i*7919
  const s=e.startFamily(opt,seed),p=e.autoPolicy('balance'),fn=p.season
  const a={i,diff,seed,drop,season:[],monthly:[],events:[],red:0,worry:0,max:0,reg:0,howMany:0}
  let changed=false
  p.season=state=>{
    const d=fn(state)
    if(d.once||state.turn>=drop)return d
    changed=true
    return {...d,board:[...ways['다 시키기'](state).board]}
  }
  // --stages 는 고3부터 부모가 집에 혼자 나오는 실제 흐름만 기록한다. 자동 넘김 필터를 거치기 전이다.
  const stages=process.argv.includes('--stages')
  if (stages)a.stages=[]
  let last=-1
  for(let j=0;!s.end;j++){
    assert(j<7000)
    if(last!==s.turn&&s.turn<120){
      last=s.turn
      if(s.현금<0)a.red++
      if(s.스트레스>=70)a.worry++
      a.max=Math.max(a.max,Math.round(s.스트레스))
      if([24,48,84,108,116].includes(s.turn))a.monthly.push([s.turn,Math.round(s.현금),Math.round(s.스트레스),Math.round(s.신뢰),Math.round(s.열정),Math.round(s.부부)])
    }
    const q=e.current(s)
    if(!q){
      const b=e.weekTick(s)
      if(stages&&s.turn>=108){
        for(const l of b.lines||[])if(['meOnly','partnerOnly'].includes(l.who)&&(l.place||'living')==='living'){
          const {face,who,run,text,emote,light}=l
          a.stages.push({at:b.turn,turn:s.turn,week:s.week,area:s.area,schoolArea:s.schoolArea,sep:!!s.flags.separate,
                         line:{face,who,run,text,emote,light,place:'living'}})
        }
      }
      continue
    }
    const when=s.turn,kind=q.kind
    if(kind==='story')a.events.push(q.id)
    changed=false
    e.autoItem(s,q,p)
    if(kind==='season'&&when<120){
      const n=e.lessonCount(s.board)
      a.season.push([when,+changed,n])
      if(changed)a.reg++
      a.howMany+=n
    }
  }
  const r=s.end
  assert(drop===0?a.reg===0:a.reg>0)
  assert(a.monthly.some(x=>x[0]===116))
  console.log(JSON.stringify({...a,turn:s.turn,grade:Number(e.gradeNow(s).toFixed(2)),...r.metrics,lessons:Math.round(r.money.lessons),debt:Math.round(r.money.debt),cash:Math.round(s.현금),title:r.title,tie:r.tie,college:s.registered,route:s.registered!=null?'대학':s.junior?'전문대':'다른 길'}))
  if(process.argv.includes('--check')&&drop===48)process.exit(0)
}
