// 재현: 저장소 루트에서 KEEPS=./my-samples node family-review.mjs 24 > runs.ndjson
// 한 가족의 세 가지 형편에 서로 다른 방침을 균등히 순환한다. 각 24판마다 난이도 8번, 방침 4번이고
// 총 72판에서 자녀·부모 조합마다 18번이다. 방침별 난이도 균등 분배도 완료 후 검사한다.
// 화면을 누르는 사람을 모형화한 것이 아니다. 같은 초기 난수와 부모/아이 조합을 내장 자동 플레이 6종과 형편 3종으로 교차한다.
// 광고 수는 수동이라면 가족 상태상 가능한 학년 말 수의 상한이다. 실제로는 자동 플레이 중 광고가 없다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { runInThisContext } from 'node:vm'
const { engine: e } = await import(pathToFileURL(resolve('tests/engine.mjs')))
const shop = readFileSync('game/screen/shop.js', 'utf8')
const calm = runInThisContext('(' + shop.slice(shop.indexOf('function calm('), shop.indexOf('const web =')).trim() + ')')
const n = Number(process.argv[2] ?? 1)
const start = Number(process.argv[3] ?? 0)
const here=process.env.KEEPS
if(here)for(const name of ['early','yarn','love','thanks','play','end','detail','college'])mkdirSync(resolve(here,name),{recursive:true})
function keep(dir,key,s,q,cap=1){
  if(!here)return
  if(!/^[a-zA-Z0-9_-]+$/.test(key))throw Error('잘못된 표본 이름 '+key)
  for(let i=1;i<=cap;i++){
    const path=resolve(here,dir,key+'-'+i+'.json')
    if(existsSync(path))continue
    writeFileSync(path,JSON.stringify({s,index:s.queue.indexOf(q)}))
    return
  }
}
const add = (row, k) => {
  row[k] = (row[k] || 0) + 1
}
function run(i, diff, key) {
  const opt = { girl: i % 2, mom: (i >> 1) % 2, diff, name: '지우' }
  const seed = 510007 + i * 7919,
    s = e.startFamily(opt, seed)
  const res = {
    i,
    seed,
    ...opt,
    key,
    stops: {},
    kinds: {},
    skips: {},
    stories: [],
    ad: [],
    years: [],
    monthly: [],
    style: {},
    observation: [],
    yarn: [], mini: [], minutes: [], stalls: [], decisions: [], roles: [], core: [],
  }
  const policy = e.autoPolicy(key)
  for (let turn = 0; !s.end; turn++) {
    if (turn > 7000) throw Error('끝나지 않는다 ' + JSON.stringify([i, diff, key, s.turn, s.queue[0]]))
    let m = res.monthly.at(-1)
    if (!m || m.turn !== s.turn) {
      m = {
        turn: s.turn,
        k: 0,
        stops: 0,
        story: 0,
        week: 0,
        lines: 0,
        cash: Math.round(s.현금),
        trust: Math.round(s.신뢰),
        drive: Math.round(s.열정),
        stress: Math.round(s.스트레스),
        spouse: Math.round(s.부부),
      }
      res.monthly.push(m)
    }
    const q = e.current(s)
    if (!q) {
      const beat = e.weekTick(s)
      m.week++
      m.lines += beat.lines.length
      continue
    }
    const k = q.kind
    const skip = e.passOf(s, q)
    const play = k==='story' ? e.eventPlays.front(s,q) : null
    if(k==='story'&&['a-chart','a-bus','c-socks','c-tasks','c-interview','b-nightfood','b-pimple','b-smoke','d-lasttrip','e-proof','d-yearend'].includes(q.id)){
      keep('detail',q.id+'-'+opt.mom+opt.girl,s,q)
    }
    if(k==='rush'||k==='wait')keep('detail',k+'-t'+s.turn+'-'+opt.mom+opt.girl,s,q)
    if(k==='apply'||k==='regular')keep('college',k+'-t'+s.turn+'-d'+diff+'-'+key,s,q)
    if(k==='end')res.decisions.push([s.turn,s.registered,s.admission,[...s.offers]])
    if(!skip)res.core.push([s.turn,s.week,k,q.id||'',play||''])
    if(k==='story'&&q.id.startsWith('z2-')){
      const id=q.id
      res.yarn.push([s.turn,s.week,id,Number(!!skip),s.yarn?.how?.slice()||[],Math.round(s.현금),Math.round(s.신뢰)])
      keep('yarn',id+'-g'+opt.girl,s,q)
    }
    if(play){
      res.mini.push([s.turn,s.week,q.id,play,Number(!!skip),Math.round(s.신뢰)])
      if(play==='love')keep('love','love-'+q.id+'-t'+Number(s.신뢰>=60)+'-g'+opt.girl,s,q,4)
      else if(play==='thanks')keep('thanks','thanks-'+q.id+'-g'+opt.girl,s,q,3)
      else keep('play',play+'-'+q.id+'-g'+opt.girl,s,q,2)
    }
    if(i<4&&diff===1&&key==='balance'&&[24,36,48,72,84,96,108,116].includes(s.turn))keep('early','seed'+i+'-t'+s.turn,s,q)
    if(k==='end'||k==='retake')keep('end',k+'-'+key+'-d'+diff,s,q,2)
    if(k==='season'){
      res.minutes.push([s.turn,Math.round(s.체력),Math.round(s.피로),Math.round(s.부부),Math.round(s.스트레스),Math.round(s.현금)])
    }
    if(!skip)res.stalls.push(s.turn*4+s.week)
    add(res.kinds, k)
    m.k++
    if (skip) add(res.skips, k)
    else {
      add(res.stops, k)
      m.stops++
    }
    if (k === 'yearend') {
      if (calm(s)) res.ad.push(e.year(s))
      res.years.push([
        e.year(s),
        s.turn,
        Math.round(s.신뢰),
        Math.round(s.부부),
        Math.round(s.현금),
        Math.round(s.스트레스),
        Math.round(s.열정),
        Math.round(s.피로),
        Number(e.gradeNow(s).toFixed(2)),
        Buffer.byteLength(JSON.stringify(s)),
      ])
    }
    if (k === 'story') {
      res.stories.push([s.turn, q.id, Number(!!e.storyOf(q.id)?.crisis), Number(!!skip)])
      m.story++
    }
    if (s.turn < 27) res.observation.push([s.turn, s.week, k, q.id || '', Number(!!skip)])
    e.autoItem(s, q, policy)
    if (k === 'season'){
      add(res.style, s.dir)
      res.roles.push([s.turn,s.role,s.dir,Math.round(s.현금),Math.round(s.신뢰),Math.round(s.부부)])
    }
  }
  const end = s.end
  return Object.assign(res, {
    turn: s.turn,
    route: s.registered != null ? '대학' : s.junior ? '전문대' : '다른 길',
    college: s.registered,
    school: e.highKind(s),
    grade: Number(e.gradeNow(s).toFixed(2)),
    trust: Math.round(s.신뢰),
    spouse: Math.round(s.부부),
    drive: Math.round(s.열정),
    stress: Math.round(s.스트레스),
    fatigue: Math.round(s.피로),
    cash: Math.round(s.현금),
    debt: Math.round(end.money.debt),
    lessons: Math.round(end.money.lessons),
    offers: s.offers.length,
    title: end.title,
    head: end.headline,
    tie: end.tie,
    metrics: end.metrics,
    lover: !!end.love,
    apart: end.apart,
    bytes: Buffer.byteLength(JSON.stringify(s)),
  })
}
for(let round=0;round<3;round++)for(let j=0;j<n;j++){
 const i=start+(n===24?8*(j%3)+(Math.floor(j/3)+3*(j%3))%8:j)
 const diff=(round+Math.floor(i/8))%3
 const key=e.autoWays[(Math.floor(i/4)+i%4+diff*2)%6].key
 console.log(JSON.stringify(run(i,diff,key)))
 if(process.argv.includes('--one'))process.exit(0)
}
