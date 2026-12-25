'use strict'
// 자동 플레이. 안 보이는 부모가 대신 앉아서 읽고, 고르고, 누른다. 무엇을 왜 고르는지는 mind.js 가 정하고,
// 여기서는 그 버튼으로 손을 옮겨 까닭을 보여 준 다음 누르기만 한다.
// 끄면 아무 일도 하지 않는다. 화면마다 다른 자리는 아래 ways 표에 모여 있다.
const autoKey = 'kipsi-auto',
  stopKey = 'kipsi-stop-season',
  // 따로 고르지 않았으면, 방향을 내가 정할 때는 세 달 결과에서 멈추고 끝까지 맡기면 멈추지 않는다.
  stopsAt = (mode) => mode !== 'big' && (read(stopKey, null) ?? mode !== 'all')
const auto = {
  on: false,
  mode: 'all', // all 끝까지 맡기기, big 큰일만 보기, once 한 계절만 맡기기, mine 방향은 내가
  way: 'balance',
  from: null, // 한 계절만 맡기기를 켠 달. 그 뒤의 세 달 결과에서 꺼진다
  clock: 0, // 자동이 보낸 시간. 시험할 때는 flow.warp 만큼 빨리 간다
  leap: 500, // 한 박자가 이보다 길면 기계가 버벅인 것으로 보고 잘라 낸다
  chosen: false, // 시작 화면에서 켰나. 지난 집을 키울 때 켜 둔 것은 새 집으로 넘어가지 않는다
  skipped: [], // 막혀서 셈으로 끝낸 화면. 시험할 때 본다
}
const autoOn = () => auto.on
// 조짐을 보고 물어보는 부모인지. 아이 말을 듣는 부모일수록 자주 묻는다.
const autoAsks = (s) => roll(s, 'auto/ask/' + s.omen?.id, 0) < ({ study: 0.35, balance: 0.7, like: 0.9, easy: 0.2, save: 0.5 }[auto.mode === 'mine' ? 'balance' : auto.way] ?? 0.6)
// 아주 빠르게는 자동일 때만 더 줄인다. 손으로 할 때의 빠르기는 그대로다.
const autoHurry = (by) => (auto.on && flow.speed === 3 ? by : 1)
const { autoBoot, autoSheet, autoRoom, autoChip, autoLabel, autoRush, autoFresh } = (() => {
  const wayOf = (key) => autoWays.find((w) => w.key === key) || autoWays[1]
  const wayPics = {
    study: 'study',
    balance: 'smile',
    like: 'heart',
    easy: 'rest',
    save: '현금',
    heart: 'dice',
  }
  // 여기서는 부모가 방향을 정한다. ‘방향은 내가’일 때 멈춰 선다.
  const mine = [
    'season',
    'school',
    'highday',
    'course',
    'move',
    'apply',
    'regular',
    'decisions',
    'wait',
    'additional',
    'end',
    'retake',
  ]
  // 고등학교 목표를 붙이거나 원서를 내는 이야기도 방향을 정하는 일이다.
  const steers = (item) => mine.includes(item.kind) || (item.kind === 'story' && (!!storyOf(item.id)?.pick.some((p) => /aim:|send:|hired/.test(String(p.high || ''))) || heavyDay(item)))
  // 내가 고를 큰일. 이어지는 큰일은 시작된 날과, 잘 끝날지 갈리는 마지막 이야기와, 끝나는 날에만 멈춘다. 가운데 이야기와 웬만한 고비까지
  // 다 멈추면 여덟 해에 멈추는 수가 마흔한 번에서 일흔한 번이 되어 자동으로 보는 맛이 없다. 이렇게 하면 쉰세 번쯤이다.
  // 집을 나가거나 쓰러지는 것처럼 가장 무거운 고비(level 3)도 내가 고른다.
  function heavyDay(item) {
    const e = storyOf(item.id),
      a = s.affair,
      now = a && affairs[a.id]
    if (!e || passesBy(s, item)) return false
    if (affairByOpen(item.id)) return true
    // 큰일이 어떻게 끝나는지는 언제나 내가 고른다. 마지막 이야기를 못 보고 바로 끝나는 일도 있다.
    if (now && affairEnds(now).includes(item.id)) return !openStory(s, item).only && e.pick.length > 1
    if (item.crisis) return (e.level || 1) > 2 && !openStory(s, item).warm
    if (!now?.beats?.some((b) => b.id === item.id)) return false
    return (a.count || 0) >= (a.shape ? affairBeatsOf(a.id, a.shape) : 99) || a.step >= now.beats.length
  }
  // ‘큰일만 보기’에서 멈춰 보여 주는 것. 나머지는 같은 부모가 고른 것으로 치고 넘어간다.
  const shown = ['marks', 'mock', 'school', 'highday', 'apply', 'exam', 'decisions', 'wait', 'additional', 'regular', 'end', 'retake']
  const isBig = (item) => shown.includes(item.kind) || (item.kind === 'story' && heavyDay(item))
  // 다음 큰일까지 날짜를 넘긴다. 넘겼으면 그 화면을 열고 true. week 는 흐르는 화면에서 불렀나.
  function autoRush(week = false) {
    if (!auto.on || auto.mode !== 'big' || !s || s.end || preview || hands) return false
    const first = current(s)
    if (first ? isBig(first) : !week) return false
    const from = s.turn,
      way = autoPolicy(auto.way)
    let papers = []
    for (let n = 0; n < 9000 && !s.end && !papers.length; n++) {
      const item = current(s)
      if (item) {
        if (isBig(item)) break
        try {
          autoItem(s, item, way)
        } catch (error) {
          console.error(error)
        }
        if (s.queue[0] === item) s.queue.shift()
        s.unread = null
        continue
      }
      const beat = weekTick(s)
      // 점수를 확인하는 화면이 따로 없는 성적표만 종이로 보여 준다.
      papers = beat.slips.filter((p) => p.kind === 'exam' && !s.queue.some((q) => q.kind === 'marks'))
      if (signNow(s) && autoAsks(s)) askSign(s)
    }
    s.papers = papers
    s.unsaid = null
    save()
    if (s.turn - from > 1) announce(`${stamp({ turn: from })}에서 ${stamp(s)}로 넘어왔어요`)
    if (papers.length) flowView()
    else render()
    return true
  }
  // 손으로 맞추는 놀이. 자동일 때는 첫 장을 보여 준 다음 셈으로 끝내고, 어떻게 됐는지 한 장으로 보여 준다.
  const games = [
    'exam',
    'rush',
    'interview',
    'audition',
    'talk',
    'route',
  ]
  const wayNow = () => (auto.mode === 'mine' ? null : auto.way)
  const vis = (n) => {
    if (!n?.isConnected || n.disabled) return false
    const b = n.getBoundingClientRect()
    return b.width > 0 && b.height > 0 && getComputedStyle(n).visibility !== 'hidden'
  }
  const all = (q, root = document) => [...root.querySelectorAll(q)].filter(vis)
  const words = (n) => (n?.innerText || '').replace(/\s+/g, ' ').trim()
  const bare = (html) =>
    String(html ?? '')
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim()

  let bar = null,
    hand = null,
    tag = null,
    plan = null, // 지금 누르려는 것 { el, why, read, aim, go }
    at = null, // 지금 보고 있는 일. 일이 바뀌면 새로 센다
    hands = null, // 부모가 손으로 하겠다고 한 일
    presses = 0,
    still = 0, // 진전 없이 지난 시간
    mark = '',
    tried = new Map(),
    seen = new Set(),
    ownPop = false,
    touched = 0,
    byHand = false,
    last = 0,
    face = ''

  // ── 무엇을 누를까 ────────────────────────────────────
  // 일마다 누르는 차례. 돌려주는 것은 { el, why } 이고, 아무것도 안 돌려주면 아래의 보통 차례를 따른다.
  const mind = (item) => {
    try {
      return (item.kind === 'season' ? autoSeason(s, wayNow()) : autoOther(s, item, wayNow())) || {}
    } catch (error) {
      console.error(error)
      return {}
    }
  }
  const nth = (q, n) => {
    const list = [...document.querySelectorAll(q)]
    return vis(list[n]) ? list[n] : all(q)[0]
  }
  const named = (q, name) => name && all(q).find((n) => words(n).includes(bare(name)))
  const more = () => all('#paper button').find((n) => /더 보기$/.test(words(n)))
  const go = () => all('#paper .gold.primary, #paper .yr-go, #under .yr-go, #paper .gold, #under .gold')[0]
  const placeName = (q, id) => colleges[id] && (named(q, colleges[id].title) || named(q, colleges[id].school))
  let kept = null // 계절에 한 번 정한 마음은 그 화면이 끝날 때까지 바꾸지 않는다
  // 시험 목표. 힘들어하는 아이에게는 할 만한 것을, 기운이 있으면 높은 것도 건다.
  const goalPick = () => {
    const list = all('.ed-goal')
    if (!list.length) return
    const hard = s.스트레스 < 50 && roll(s, 'auto/aim') < 0.45
    return { el: list[hard ? list.length - 1 : 0], why: hard ? '이번에는 될 것 같아서' : '넘을 만한 걸로 하려고' }
  }
  const playing = () => all('#paper .primary')[0] && { el: all('#paper .primary')[0], why: '' }
  const ways = {
    season(item) {
      if (kept?.item !== item) kept = { item, ...mind(item) }
      const step = $('paper').querySelector('.sn, .sm')?.dataset.step,
        button = (q) => all(`button[data-sn="${q}"]`)[0]
      const bet = all('button[data-sn="bet"]')
      if (bet.length)
        return {
          el: bet.find((b) => b.dataset.key === (kept.bet === false ? 'no' : 'yes')) || bet[0],
          why: tell(s, kept.bet === false ? '{아이}한테 부담 주기 싫어서' : '{아이}이/가 먼저 말해 줘서'),
        }
      // 초등학교와 중학교는 빨리 지나간다. 지난 계절 그대로 갈 때는 결과를 보고 바로 정한다.
      if (step === 'report') {
        const again = skimming() && !kept.once && kept.dir === s.dir && kept.role === s.role && button('same')
        return again ? { el: again, why: '하던 대로', brief: true } : { el: button('next'), why: '', quiet: true, brief: skimming() }
      }
      // 고민 화면을 연 채로 끝까지 맡기면 지난번처럼 간다(season.js 의 openFork).
      if (step === 'fork') return { el: button('same') || button('hand'), why: '하던 대로', brief: true }
      if (step === 'react') {
        const next = button('skip')
        // 대답은 저절로 넘어간다. 여기서는 읽을 만큼 지났을 때 한 번 재촉만 한다.
        return next
          ? { el: next, why: '' }
          : {
              el: $('paper').querySelector('.sn'),
              quiet: true,
              long: flow.speed > 2 ? 700 : flow.speed > 1 ? 1500 : 5600,
            }
      }
      const pick = (kind, key, why) => {
        const card = all(`button[data-sn="${kind}"]`).find((b) => b.dataset.key === key),
          on = card?.getAttribute('aria-pressed') === 'true'
        // 지난번 그대로 갈 때도 카드를 먼저 짚어 까닭을 말한다. 넘어가는 버튼에는 까닭을 붙이지 않는다.
        // 빨리 지나가는 초등학교와 중학교에서는 바꾸는 카드만 짚는다.
        if (card && (!on || (!kept.shown?.includes(kind) && !skimming())))
          return { el: card, why, skim: true, after: () => (kept.shown = [...(kept.shown || []), kind]) }
        return { el: button('main'), why: '', quick: true }
      }
      // 결과 없이 바로 카드가 나온 계절에도 마찬가지다.
      const set = (kind, key) => all(`button[data-sn="${kind}"][aria-pressed="true"]`).some((b) => b.dataset.key === key)
      if (step === 'child' && skimming() && !kept.shown && set('dir', kept.card || kept.dir) && set('role', kept.role) && button('main'))
        return { el: button('main'), why: '하던 대로', skim: true }
      if (step === 'child') {
        const dir = kept.card || kept.dir
        // 아이 카드가 지난번 그대로면 내 카드만 바꾼다.
        return skimming() && set('dir', dir) && all('button[data-sn="role"]').length ? pick('role', kept.role, roleWhy(kept.role)) : pick('dir', dir, kept.why)
      }
      // 휴대폰의 마지막 걸음. 빨리 지나가는 때가 아니면 무엇을 정했는지 읽을 만큼 둔다.
      if (step === 'sure') return { el: button('main'), why: '', quick: skimming(), brief: true }
      if (step === 'me')
        return pick(
          'role',
          kept.role,
          kept.role === s.role && s.history.length ? '하던 대로' : roleWhy(kept.role)
        )
    },
    story(item) {
      const v = openStory(s, item),
        list = [...$('under').querySelectorAll('.fl-pick')]
      if (!v || !list.length) return
      const r = autoPick(s, v, wayNow()) || {},
        n = v.picks.findIndex((p) => p.i === r.i)
      const el = vis(list[n]) ? list[n] : list.find(vis)
      return el && { el, why: r.why }
    },
    holiday(item) {
      if (item.taken) return $('paper').querySelector('.yr-flyers') ? { wait: true } : undefined
      const r = mind(item),
        n = r.n ?? holidayChoices(s).findIndex((h) => h.i === r.i)
      return { el: nth('.yr-flyer', n), why: r.why }
    },
    stageform(item) {
      if (!all('.yr-act').length || $('paper').querySelector('.yr-done')) return
      if ($('paper').querySelector('.yr-signed')) return { wait: true }
      const r = mind(item),
        n = r.n ?? stageDayOf(s)?.acts.findIndex((a) => a.key === r.key)
      return { el: nth('.yr-act', n), why: r.why }
    },
    // 놀이의 단추는 look() 이 [data-auto] 로 먼저 찾는다. 여기는 그 표시가 없는 걸음만 본다.
    summer: () => go() && { el: go(), why: '' },
    camp: () => playing(),
    yut: () => playing(),
    // 무대가 끝난 뒤의 넘김에는 까닭을 붙이지 않는다. 신청서에 적은 까닭이 엉뚱한 버튼에 붙는다.
    stageday: (item) => ($('paper').querySelector('.yr-act') ? ways.stageform(item) : go() && { el: go(), why: '' }),
    grad(item) {
      const r = mind(item)
      if (item.taken) return go() && { el: go(), why: '' }
      if (item.shot != null) return { el: nth('.yr-vow', r.line), why: '' }
      return all('.yr-film[aria-pressed="true"]').length ? { el: go(), why: '', quick: true } : { el: nth('.yr-film', r.n), why: r.why }
    },
    uniform(item) {
      const r = mind(item),
        worn = [...document.querySelectorAll('.yr-size')].findIndex((n) => n.getAttribute('aria-pressed') === 'true')
      return item.taken || worn === r.n ? go() && { el: go(), why: item.taken ? '' : r.why } : { el: nth('.yr-size', r.n), why: r.why, quick: true }
    },
    // 단추가 둘이다. 쉬러 가지 않고 다음 학년으로 넘어간다.
    yearend: () => go() && { el: go(), why: '' },
    photo(item) {
      const r = mind(item)
      return all('.snapCard').length ? { el: nth('.snapCard', r.n ?? 0), why: r.why } : go() && { el: go(), why: '' }
    },
    school(item) {
      const r = mind(item)
      if (item.pick != null) return
      const card = named('#paper .ad-card:not(.on)', r.name)
      return card && { el: card, why: r.why }
    },
    course(item) {
      const r = mind(item),
        name = menus[r.n]?.name
      const card = named('#paper .ad-card', name)
      if (!card && name && more()) return { el: more(), why: '', quick: true }
      return card && { el: card, why: r.why }
    },
    recommend(item) {
      const r = mind(item)
      return r.id == null
        ? { el: go() || all('#paper .pale')[0], why: r.why }
        : { el: placeName('#paper button', r.id), why: r.why }
    },
    // 식구들이 봉투를 놓기 전에 마음 정한 곳을 먼저 적어 둔다. 그러면 여섯 장이 놓인 식탁이 열린다.
    apply: (item) => desk(item),
    regular: (item) => desk(item),
    mock: () => goalPick(),
    eve(item) {
      if (all('.ed-goal').length) return goalPick()
      const r = mind(item)
      return all('.ed-pick').length
        ? { el: r.pick === 'sleep' ? all('.ed-pick').at(-1) : nth('.ed-pick', r.sub ?? 0), why: r.why }
        : undefined
    },
    marks(item) {
      const list = all('.ed-pick'),
        says = s.examDay?.says || {},
        // 뒤집기 전의 한마디와 약속을 못 지킨 날이 같은 칸에 놓인다. 화면에 있는 것만 놓고 고른다.
        keys = Object.keys(says).filter((k) => named('.ed-pick', says[k])),
        r = mind(keys.length ? { ...item, keys } : item)
      if (!list.length) return
      return { el: named('.ed-pick', says[r.pick]) || list[list.length - 1], why: r.why }
    },
    // 소문 셋 가운데 무엇을 맞힐지는 마음이 정해 둔다. 덮어놓고 다 맞는 말이라고 하지 않는다.
    notice(item) {
      const n = all('.mini-room .mini-stamp').length,
        two = all('.mini-pair button').filter((b) => /^(맞는 말이에요|아니에요)$/.test(words(b)))
      if (two.length < 2) return
      const real = bulletinChecks[item.checks?.[n]]?.[4],
        yes = mind(item).known?.includes(n) ? real : !real
      const why = yes
        ? ['어디서 본 것 같아서', '다들 그렇게 말해서', '맞는 말 같아서']
        : ['아무래도 이상해서', '처음 듣는 얘기라서', '그럴 리가 없어서']
      // 하나는 같이 생각해 보고, 나머지 둘은 빨리 넘긴다. 보기만 하는 사람에게는 길다.
      return { el: two[yes ? 0 : 1], why: pickOne(s, 'auto/rumor/' + n, why), quick: n > 0 }
    },
    clash(item) {
      const r = mind(item)
      return r.id == null ? undefined : { el: placeName('#paper button', r.id), why: r.why }
    },
    decisions: (item) => seat(item),
    wait: (item) => seat(item),
    additional: (item) => seat(item),
    end(item) {
      // 다 정한 밤에 안 간 대학의 봉투가 놓인다. 하나만 열어 보고 나머지는 덮는다.
      const roads = all('#paper button.ad-road')
      if (item.roads && (roads.length || item.opened?.length))
        return item.opened?.length
          ? { el: go(), why: '이제 그만 보려고' }
          : { el: roads[0], why: '하나만 열어 보려고' }
      const r = mind(item),
        near = all('.ad-card')
      // 전문대 학과를 고르는 장
      if (r.go === 'junior' && near.length && !all('.ad-path').length)
        return {
          el: named('.ad-card', juniorPlaces(s).find((v) => v.key === r.key)?.title) || near[0],
          why: r.why,
        }
      const road = all(
        {
          college: '.ad-path.go',
          junior: '.ad-path.near',
          retake: '.ad-path.again',
          other: '.ad-path.other',
        }[r.go] || '.ad-path'
      )[0]
      if (road) return { el: road, why: r.why }
      // 갈 곳이 정해진 집에서 다른 마음을 먹었으면 다른 길부터 편다.
      const open = r.go !== 'college' && all('#paper .text').find((n) => /다른 길도/.test(words(n)))
      return open && !tried.get(words(open))
        ? { el: open, why: r.why }
        : r.go === 'college' && go()
          ? { el: go(), why: r.why }
          : undefined
    },
    retake(item) {
      const r = mind(item)
      return { el: nth('#paper .stack button', r.mode ?? 0), why: r.why }
    },
  }
  // 계절마다 한 번씩 나오는 말이라 돌려 쓴다.
  const roleWords = {
    near: [
      '옆에 있고 싶어서',
      '저녁에 얼굴 좀 보려고',
      '아직 내가 필요할 때라서',
      '요즘 뭐 하고 지내는지 궁금해서',
      '이러다 훌쩍 클 것 같아서',
    ],
    us: [
      '우리도 쉬어야 해서',
      '{짝}과/와 얘기 좀 하려고',
      '둘이 밥 먹은 지 오래돼서',
      '나도 숨 좀 돌리려고',
      '부부끼리도 챙겨야 해서',
    ],
    alone: ['나도 쉬어야 해서', '나도 숨 좀 돌리려고', '내 몸도 챙겨야 해서'],
    info: [
      '모르는 게 많아서',
      '남들은 다 아는 것 같아서',
      '미리 알아 둬야 할 것 같아서',
      '입시가 해마다 바뀐다고 해서',
      '설명회라도 가 봐야 할 것 같아서',
    ],
    work: [
      '돈이 있어야 해서',
      '앞으로 돈 들 일이 많아서',
      '회사 일이 밀려서',
      '통장을 좀 채워 두려고',
      '회사에서도 자리를 지켜야 해서',
    ],
  }
  const roleWhy = (role) =>
    tell(s, pickOne(s, 'auto/role', roleWords[role === 'us' && on(s, 'separate') ? 'alone' : role] || ['']))
  // 봉투를 다시 열지 않는다. 다 모았으면 넘기고, 언제 낼지 물으면 오늘 낸다.
  function desk(item) {
    const next = go(),
      card = all('#paper .option')[0]
    return next
      ? { el: next, why: /모은다|이대로 간다|이대로 정한다/.test(words(next)) ? mind(item).why : '' }
      : { el: card, why: card && spoken(card) ? '' : '미루면 더 떨려서' }
  }
  // 붙은 곳이 여럿이면 마음 정한 곳의 카드를 고른다.
  function seat(item) {
    const r = mind(item)
    if (item.kind === 'additional' && r.id == null) {
      const no = all('#paper .pale').find((n) => /내지 않는다/.test(words(n)))
      if (no) return { el: no, why: r.why }
    }
    const el = r.id != null && placeName('#paper .stack button, #paper .option, #paper .ad-card', r.id)
    return el && !tried.get(words(el)) ? { el, why: r.why } : undefined
  }
  // 건넬 말을 고르는 자리는 따로 셈하지 않는다. 얼굴 보고 나오는 말이다.
  const spoken = (n) => /^“/.test(words(n))
  // 보통 차례: 넘어가는 금색 버튼, 없으면 아직 안 눌러 본 보기.
  function plain(root, item) {
    const list = all(
      root === $('inside')
        ? '#inside button:not(:disabled)'
        : '#under button:not(:disabled), #paper button:not(:disabled), #stamp button'
    ).filter(
      (n) =>
        !n.closest('.fp, .fp-strip, .fl-pass, .fridge, .fr-door, header') &&
        !n.matches('.icon, .jump, .text.small')
    )
    if (!list.length) return null
    const count = (n) => tried.get(words(n)) || 0,
      least = Math.min(...list.map(count)),
      fresh = list.filter((n) => count(n) === least)
    const gold = fresh.find((n) => n.matches('.gold.primary, .yr-go, .sn-main, .fl-next, .gold, .primary'))
    const r = item ? mind(item) : {}
    // 넘어가는 버튼에 고른 까닭을 붙이면 엉뚱하게 읽힌다. 그 버튼을 누르는 까닭일 때만 붙인다.
    if (gold) return { el: gold, why: !presses && /조회|단톡방을 연다/.test(words(gold)) ? r.why : '' }
    const cards = fresh.filter((n) => !n.matches('.text, .pale, .finBack'))
    const mindful = cards[r.i ?? r.n ?? -1],
      pick = mindful || cards[0] || fresh[0]
    return { el: pick, why: mindful ? r.why : '' }
  }

  // ── 지금 화면을 보고 무엇을 할지 정한다 ───────────────
  const greeted = () => $('pop').open && $('pop').classList.contains('vs-pop')
  function look() {
    const item = !s || s.end ? null : current(s)
    // 다른 집 이야기를 열어 보는 중이면 부모가 넘긴다.
    if (preview) return { wait: true, theirs: true }
    // 다시 온 사람이 읽는 쪽지와 지난 이야기는 부모가 넘긴다. 아무도 안 넘기면 한참 뒤에 넘긴다.
    if (greeted()) return { el: all('.vs-go')[0], quiet: true, long: 20000 }
    if ($('pop').open) return ownPop ? popPlan() : { wait: true }
    if (hands === view) return { wait: true, theirs: true }
    if (view === 'start' || view === 'prologue') return opening()
    if (s.end && !fundWaits(s)) return finale()
    // 저절로 넘어가는 결과는 읽게 두고 기다린다.
    if (view === 'flow') return { wait: true }
    const next = all('#under .fl-next')[0]
    if (next) return flow.jobs.length && !next.matches('.still') ? { wait: true } : { el: next, quiet: true }
    // 끼어들려고 연 화면은 부모의 것이다. 오래 두면 그냥 닫는다.
    if (nudging()) return { el: nudging(), long: 40000, quiet: true, theirs: true }
    if (inTown()) return hands === 'town' ? { wait: true, theirs: true } : town()
    if (!item) return plain()
    if (hands === item) return { wait: true, theirs: true }
    // 놀이는 화면마다 자동 플레이가 누를 단추를 하나씩 정해 둔다(ui-plays.js).
    const marked = all('[data-auto]').find((n) => !n.disabled)
    if (marked) return { el: marked, why: '' }
    // 세 달 결과는 자동일 때도 부모가 보고 넘긴다. 자동 플레이 창에서 끌 수 있다.
    if (stops() && item.kind === 'season' && $('paper').querySelector('.sn, .sm')?.dataset.step === 'report')
      return { wait: true, ask: true, say: '다 보면 눌러서 넘겨 주세요' }
    if (asks() && steers(item)) {
      if (item.kind === 'story' && heavyDay(item)) return { wait: true, ask: true, say: '큰일이에요. 직접 골라 주세요' }
      // 고르고 난 뒤의 넘김은 자동이 맡는다. 계절의 결산과 대답이 그렇다.
      const step = item.kind === 'season' && $('paper').querySelector('.sn, .sm')?.dataset.step
      if (!['report', 'react'].includes(step)) return { wait: true, ask: true }
      if (step === 'react' && all('button[data-sn="bet"]').length) return { wait: true, ask: true }
    }
    if (games.includes(item.kind)) {
      // 놀이를 손으로 시작했으면 끝까지 부모가 한다.
      if (view === 'race') return { wait: true, theirs: true }
      const r = mind(item),
        // 안 듣기로 한 강의를 신청하러 가지 않는다.
        skip = item.kind === 'rush' && !r.grade && all('#paper button').find((n) => /신청하지 않는다/.test(words(n)))
      return {
        // 실기 시험 날은 보기가 종이가 아니라 그림 아래에 놓인다. 맨 끝이 ‘이제 들어가’다.
        el:
          skip ||
          all('#paper .gold.primary')[0] ||
          go() ||
          all('#paper button')[0] ||
          all('#under .option').at(-1) ||
          all('#under button')[0],
        why: r.why || bareWhy(),
        run: true,
      }
    }
    const own = ways[item.kind]?.(item)
    if (own && (own.wait || own.el)) return own
    return plain(null, item)
  }
  // 집을 보러 간 화면은 일이 이미 줄에서 빠진 뒤에 열린다. 일이 없는 화면은 화면 이름으로 기억한다.
  const inTown = () => $('book').dataset.view === 'yr-town' || !!$('paper').querySelector('.yr-window')
  const hereNow = () => (inTown() ? 'town' : (at ?? view))
  const asks = () => auto.mode === 'mine' && (!lent || lent !== hereNow())
  const stops = () => stopsAt(auto.mode) && (!lent || lent !== hereNow())
  const nudging = () =>
    view === 'story' && $('under').querySelector('.fl-pick') && all('#under > .text.wide')[0]
  const bareWhy = () => tell(s, '{아이}한테 맡겨 보려고')
  function popPlan() {
    const step = $('inside').querySelector('.sn-sheet')
    if (step) {
      // 시험지를 보고 저녁을 바꾸는 창. 짚어 준 저녁을 눌러 그 과목으로 바꾼다.
      const apply = all('#inside .sn-acts .sn-main')[0],
        slot = all('#inside button[data-sn="slot"], #inside button[data-sn="kind"]').find(
          (n) => n.getAttribute('aria-pressed') !== 'true' && !tried.get(words(n))
        ),
        day = all('#inside .sn-day[data-tip], #inside .sn-day[data-hint], #inside .sn-day').find(
          (n) => !tried.get(words(n))
        )
      if (apply) return { el: apply, quick: true }
      if (slot || day) return { el: slot || day, quick: true }
    }
    const r = at?.kind === 'course' ? mind(at) : {}
    if (at?.kind === 'course') {
      const two = all('#inside .option')
      if (two.length)
        return { el: two[r.online ? 1 : 0] || two[0], why: r.online ? '오가면 지치니까' : '직접 가 보라고' }
    }
    return { el: all('#inside .row button:last-child')[0] || plain($('inside')).el, quick: true }
  }
  function town() {
    const r = mind({ kind: 'move' }),
      deal = $('paper').querySelector('.yr-deal[data-open], .yr-deal')
    if (asks()) return { wait: true, ask: true }
    if (r.index == null)
      return { el: all('#paper button').find((n) => /여기 살자/.test(words(n))) || plain().el, why: r.why }
    const sign = deal && all('.yr-deal .yr-go')[0],
      house = named('#paper .yr-house', townShort(r.index))
    if (sign && house?.getAttribute('aria-pressed') === 'true') return { el: sign, why: r.why }
    return house && !tried.get(words(house)) ? { el: house, why: r.why } : plain()
  }
  // 첫 화면과 초5 첫날. 이름을 짓는 자리에서는 부모가 손을 대면 기다린다.
  function opening() {
    const step = $('paper').querySelector('.st-make')
    // 방향을 내가 정하는 집에서도 첫날 이야기는 저절로 넘어간다. 장래 희망을 고르는 자리에서만 기다린다.
    if (auto.mode !== 'all' && (view !== 'prologue' || all('.st-picks button').length)) return { wait: true }
    // 이름을 짓거나 동네를 고르기 시작했으면 끝까지 부모가 정한다.
    if (step)
      return byHand
        ? { wait: true }
        : step.matches('.st-deal')
          ? // 고3 한 해. 뒤집힌 집 가운데 맨 앞을 고른다.
            all('.st-house.up').length ? { el: all('.st-house.up')[0], why: '이 집이 마음에 걸려서', long: 5000 } : { wait: true }
          : { el: all('.st-foot .st-go')[0] || all('.st-top .st-small').at(-1), why: '이대로 시작하려고', long: 5000 }
    if (view !== 'prologue') {
      byHand = false
      return { wait: true }
    }
    const pick = all('.st-picks button')
    if (pick.length)
      return { el: pick[Math.floor(roll(s, 'auto/hope') * pick.length)], why: '그때는 정말 그렇게 바라서' }
    const end = all('.st-last button')[0]
    if (end) return { el: end, why: '' }
    const tale = $('paper').querySelector('.st-tale.wait .st-more-tell')
    return tale ? { el: tale, quiet: true } : { wait: true }
  }
  // 졸업 장면은 읽을 만큼 두고 넘긴다. 마지막 장에서는 선다.
  function finale() {
    // 마지막 장은 넘길 것이 없으니 끝까지 내려 주고 선다.
    // 휴대폰에서는 마지막 장도 여러 화면으로 나뉘어 있어서, 읽을 것이 남았으면 마저 넘긴다.
    const next = all('#paper .finNav .gold')[0]
    if ($('paper').querySelector('.finDots li:last-child.on') && !(next && /^계속 읽기/.test(words(next))))
      return { el: $('paper').lastElementChild, quiet: true, page: true, over: true, stay: true }
    if (next) return { el: next, quiet: true, page: true }
    return plain()
  }

  // ── 읽는 시간 ───────────────────────────────────────
  // 앞 화면에서 이미 본 줄은 다시 읽지 않는다.
  function readTime(p) {
    if (p.long) return p.long
    const lines = [$('caption'), $('paper'), $('under'), ownPop ? $('inside') : null]
      .filter((n) => n && !(n === $('paper') && n.querySelector('.fp')))
      .flatMap((n) => n.innerText.split('\n'))
      .map((v) => v.trim())
      .filter((v) => v.length > 1)
    const news = lines.filter((v) => !seen.has(v))
    news.forEach((v) => seen.add(v))
    const picks = view === 'story' ? all('#under .fl-pick') : [],
      // 이야기는 글과 보기의 말만 센다. 수치 칸은 읽는 게 아니라 훑는다.
      size = picks.length
        ? words($('caption')).length +
          sum(picks.map((n) => sum([n.querySelector('b'), ...n.querySelectorAll('.fl-tag')].map((v) => words(v).length)) + 12))
        : sum(news.map((v) => v.length))
    // 계절 카드는 세 달마다 같은 얼굴이 온다. 처음 보는 글처럼 오래 읽지 않는다.
    const time = p.skim
      ? limit(500 + size * 11, 900, 4200)
      : p.quick
        ? limit(150 + size * 14, 250, 2600)
        : picks.length
          ? limit(450 + size * 27, 2700, 10500)
          : p.page
            ? limit(2000 + size * 55, 3500, 28000)
            : limit(250 + size * 25, 700, p.brief ? 5000 : 7000)
    // 8년을 본 끝에 나오는 졸업 장면은 아주 빠르게로 보던 사람도 읽을 수 있게 덜 줄인다.
    // 큰일만 보는 사람은 한 판을 20분 안에 끝내려는 사람이라 조금 빨리 읽는다.
    return time * (p.page ? Math.max(0.45, reading()) : reading() * (auto.mode === 'big' ? 0.75 : 1))
  }
  // 아무리 빨라도 무엇을 골랐는지는 눈에 들어와야 한다. 까닭이 길면 그만큼 더 짚고 있는다.
  const aimTime = (p) =>
    p.quiet ? 0 : p.quick ? Math.max(260, 480 * reading()) : Math.max(480, (300 + (p.why || '').length * 60) * reading())

  // ── 손과 띠 ─────────────────────────────────────────
  // 소매 색은 나(엄마 아빠)의 옷 색이다. 검지로 버튼을 짚는다.
  const drawn = [
    '.....kk.........',
    '....kffk........',
    '....kffk........',
    '....kffk........',
    '....kffkkk......',
    '....kffkffkkk...',
    '....kffkffkffkk.',
    '.kkkkffkffkffkfk',
    'kffkkffffffffffk',
    'kfffkffffffffffk',
    '.kffffffffffffdk',
    '..kfffffffffffdk',
    '..kffffffffffdk.',
    '...kfffffffffdk.',
    '....kfffffffdk..',
    '....kkkkkkkkkk..',
    '....kccccccssk..',
    '....kccccccssk..',
    '....kccccccssk..',
    '....kkkkkkkkkk..',
  ]
  function handArt() {
    const mom = s?.family?.mom ?? 1,
      ink = {
        k: '#2d2238',
        f: '#ffd9b3',
        d: '#e7ab84',
        c: mom ? '#c8694a' : '#4d8a72',
        s: mom ? '#a24d35' : '#376b57',
      }
    const dots = drawn.flatMap((row, y) =>
      [...row].map((c, x) =>
        ink[c] ? `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${ink[c]}"/>` : ''
      )
    )
    return `<svg viewBox="0 0 16 20" shape-rendering="crispEdges" aria-hidden="true">${dots.join('')}</svg>`
  }
  function make() {
    if (bar) return
    bar = document.createElement('footer')
    bar.id = 'auto'
    hand = document.createElement('div')
    hand.id = 'auto-hand'
    hand.setAttribute('aria-hidden', 'true')
    tag = document.createElement('div')
    tag.id = 'auto-tag'
    tag.setAttribute('role', 'status')
    tag.innerHTML = '<i></i><b></b>'
    document.body.append(bar, hand, tag)
  }
  const label = () => (auto.mode === 'big' ? '큰일만' : auto.mode === 'mine' ? '방향은 내가' : auto.mode === 'once' ? '한 계절만' : wayOf(auto.way).name)
  // 띠에는 누가 하고 있는지와 부모가 끼어들 버튼 하나만 둔다.
  function drawBar() {
    const p = plan || {},
      wide = view !== 'start' && view !== 'prologue'
    const state = p.over
      ? 'over'
      : p.ask
        ? 'ask'
        : p.theirs
          ? 'theirs'
          : flow.held && !ownPop
            ? 'held'
            : p.el && !p.quiet && !p.still
              ? 'pick'
              : 'go'
    const key = [state, label(), wide, auto.on, view === 'flow', p.say].join('|')
    if (key === face) return
    face = key
    const said = p.say || {
      over: '여기까지 왔어요',
      ask: '여기는 직접 골라 주세요',
      theirs: '내가 고르는 중이에요',
      held: '잠깐 멈췄어요',
      pick: '대신 고르는 중이에요',
      go: '저절로 가고 있어요',
    }[state]
    const act =
      state === 'pick'
        ? btn('내가 고를게', takeOver, 'au-take')
        : !preview && (state === 'ask' || state === 'theirs')
          ? btn(state === 'ask' ? '여기도 맡길게' : '다시 맡길게', giveBack, 'au-take')
          : ''
    bar.dataset.state = state
    bar.innerHTML =
      btn(
        `${icon(auto.mode === 'mine' ? 'compass' : wayPics[auto.way] || 'heart', 26)}<span><b>자동 · ${label()}</b><small>${said}</small></span>`,
        () => autoSheet(),
        'au-who',
        false,
        '자동 플레이를 바꾸거나 꺼요'
      ) + act
    bar
      .querySelector('.au-who')
      .setAttribute('aria-label', `자동 플레이, ${label()}. ${said}. 누르면 바꾸거나 꺼요`)
  }
  let lent = null // ‘방향은 내가’인데 이번 일만 맡긴 것
  function takeOver() {
    hands = hereNow()
    lent = null
    drop()
    plan = null
    face = ''
    drawBar()
  }
  function giveBack() {
    // 부모가 하던 놀이나 끼어들기 화면이면 거기서 접고 넘어간다.
    if (view === 'race') return finish(at)
    if (nudging()) return nudging().click()
    hands = null
    lent = hereNow()
    plan = null
    enterItem(at)
    drawBar()
  }
  function drop() {
    document.querySelectorAll('.au-on').forEach((n) => n.classList.remove('au-on', 'au-press'))
    hand?.classList.remove('on', 'press')
    tag?.classList.remove('on')
  }
  // 손끝과 까닭은 화면 좌표로 놓는다. 큰 모니터에서는 책이 통째로 커져 있어 재는 값이 브라우저마다 다르다.
  function place() {
    if (!plan?.el?.isConnected || plan.quiet) return
    const box = $('left').querySelector('.frame'),
      by =
        view === 'start' || view === 'prologue'
          ? 1
          : zoom / (box.getBoundingClientRect().width / box.offsetWidth || 1),
      raw = plan.el.getBoundingClientRect(),
      r = {
        left: raw.left * by,
        right: raw.right * by,
        top: raw.top * by,
        bottom: raw.bottom * by,
        width: raw.width * by,
      },
      num = plan.el.querySelector('.fl-n')?.getBoundingClientRect(),
      size = hand.offsetWidth
    // 이야기의 보기는 번호를 짚고, 나머지는 오른쪽 아래 모서리를 짚는다.
    // 번호 한가운데를 짚으면 손등이 ‘누구의’ 수치인지를 덮어서 왼쪽 끝을 짚는다.
    const x = num ? num.left * by + 3 : r.right - Math.min(34, r.width * 0.14),
      y = num ? (num.top + num.height * 0.62) * by : r.bottom - 15
    hand.style.transform = `translate(${Math.round(x - size * 0.34)}px, ${Math.round(y)}px)`
    const w = tag.offsetWidth,
      // 계절 카드는 위쪽이 그림이라 까닭을 그림 아래쪽에 얹는다. 바로 위에는 글이 있고, 그림 위쪽에는 아이 얼굴이 붙는다.
      pic = plan.el.matches('.sn-card, .sn-job, .sm-card') && plan.el.querySelector('.sn-pic')?.getBoundingClientRect(),
      up = pic ? Math.max(10, pic.height * by - tag.offsetHeight) : 6 - tag.offsetHeight,
      left = pic ? (r.left + r.right - w) / 2 : r.right - w - 12
    tag.style.transform = `translate(${Math.round(limit(left, 6, innerWidth - w - 6))}px, ${Math.round(Math.max(4, r.top + up))}px)`
  }
  // 고를 보기가 화면 밖이나 아래에 붙은 판 뒤에 있으면 그만큼만 민다.
  function seeIt(el) {
    const slide = calm() ? 'auto' : 'smooth',
      lane = el.closest('.sn-hand, .sm-lane'),
      b = el.getBoundingClientRect()
    if (lane && (b.left < 8 || b.right > innerWidth - 8))
      lane.scrollBy({ left: b.left - (innerWidth - b.width) / 2, behavior: slide })
    if (el.closest('#inside')) return el.scrollIntoView({ block: 'nearest', behavior: slide })
    const floors = [
      ...document.querySelectorAll('.ad-foot, #under, #paper, .sn-acts, .yr-deal[data-open]'),
    ].filter(
      (n) =>
        !n.contains(el) &&
        vis(n) &&
        ['sticky', 'fixed'].includes(getComputedStyle(n).position) &&
        getComputedStyle(n).bottom !== 'auto'
    )
    const low = Math.min(innerHeight - autoRoom(), ...floors.map((n) => n.getBoundingClientRect().top)) - 14,
      head = 40,
      // 고르지 않은 보기도 되도록 함께 보인다. 무엇을 두고 골랐는지 알아야 한다.
      last = [...el.parentElement.children].filter((n) => n.tagName === 'BUTTON' && !n.matches('.fl-hand, .text')).at(-1),
      down = Math.max(b.bottom - low, last ? Math.min(last.getBoundingClientRect().bottom - low, b.top - head - 30) : 0)
    if (down > 0) window.scrollBy({ top: Math.min(down, b.top - head), behavior: slide })
    else if (b.top < head) window.scrollBy({ top: b.top - head, behavior: slide })
  }
  // 졸업 장면은 휴대폰 한 화면에 다 안 들어온다. 읽는 빠르기에 맞춰 아래로 내려간다. 손으로 밀면 그만둔다.
  function glide(p) {
    if (plan !== p || !p.el.isConnected || now2() < touched) return
    const from = (p.from ??= scrollY),
      goal = p.el.getBoundingClientRect().bottom + scrollY - innerHeight + autoRoom() + 14,
      part = limit((p.spent / p.read - 0.2) / 0.68, 0, 1),
      to = from + Math.max(0, goal - from) * (calm() ? Math.ceil(part * 3) / 3 : part)
    if (!flow.held && to - scrollY > 0.6) window.scrollTo(0, calm() ? to : scrollY + Math.max(1, (to - scrollY) * 0.08))
    requestAnimationFrame(() => glide(p))
  }
  function follow() {
    if (!plan?.shown) return
    place()
    requestAnimationFrame(follow)
  }
  function aim() {
    plan.shown = true
    if (flow.step === 'read') storyTap(true)
    plan.el.classList.add('au-on')
    seeIt(plan.el)
    if (!hand.firstChild) hand.innerHTML = handArt()
    tag.lastChild.textContent = plan.why || ''
    tag.classList.toggle('on', !!plan.why)
    hand.classList.add('on')
    follow()
  }

  // 자리를 비웠다 와도 알 수 있게 자동이 고른 큰일을 적어 둔다. 고르기 전에 물어야 무엇이 달라지는지 안다.
  const noted = new WeakSet()
  function jot(item, why) {
    if (!item || !s || !why || noted.has(item)) return
    noted.add(item)
    const v = item.kind === 'story' ? openStory(s, item) : null,
      text = autoDeed(s, item, item.kind === 'season' && kept?.item === item ? kept : mind(item), v)
    const list = s.flags.autoDeeds || [],
      when = stamp(s)
    // 같은 달에 같은 곳을 두 번 정하는 화면이 있다. 한 번만 적는다.
    if (text && !list.some((d) => d.when === when && d.text === text))
      s.flags.autoDeeds = [...list, { when, text, why }].slice(-80)
  }

  // ── 한 박자 ─────────────────────────────────────────
  function press() {
    const p = plan,
      item = at
    plan = null
    presses++
    still = 0
    const name = words(p.el)
    tried.set(name, (tried.get(name) || 0) + 1)
    if (auto.trace) auto.trace.push([item?.kind || view, name.slice(0, 40), p.why || '', s?.turn])
    jot(item, p.why)
    drop()
    if (p.run) {
      sfx('tap')
      return perform(item)
    }
    const was = $('pop').open
    p.after?.()
    p.el.click()
    if (!was && $('pop').open) ownPop = true
    rest = p.quiet ? 120 : 180
  }
  let rest = 0
  // 놀이는 셈으로 끝내지만 말없이 지나가지 않는다. 그날 있었던 일이 한 줄씩 적히고 나서 결과가 나온다.
  // 잘했는지 못했는지는 결과가 말하므로 여기에는 어느 쪽이든 맞는 일만 적는다.
  const scenes = {
    exam: [
      '도시락을 들려 보냈다',
      '1교시 국어',
      '2교시 수학',
      '점심시간',
      '3교시 영어',
      '4교시 한국사와 탐구',
      '교문이 열렸다',
    ],
    interview: ['식탁 의자를 마주 놓았다', '첫 번째 질문', '두 번째 질문', '마지막으로 하고 싶은 말'],
    audition: ['번호표를 받았다', '대기실에서 몸을 풀었다', '이름이 불렸다', '시험장 문이 닫혔다'],
    rush: ['9시 59분', '10시 정각, 접수가 열렸다'],
    talk: ['침대 끝에 앉았다', '{아이}이/가 입을 열었다', '밤이 깊었다'],
    route: ['시동을 걸었다', '신호에 걸렸다', '골목으로 들어섰다', '차를 세웠다'],
  }
  let doing = null
  function perform(item) {
    const list = scenes[item?.kind]
    if (!list) return finish(item)
    miniRun = null
    doing = { item, list, n: 0, left: 0 }
    $('paper').innerHTML =
      `<div class="tag">${agendaNames[item.kind] || '우리 집'}</div><ol class="au-doing">${list
        .map((v) => `<li>${tell(s, v)}</li>`)
        .join('')}</ol>`
    $('under').innerHTML = ''
    const top = $('paper').getBoundingClientRect().top
    if (top > innerHeight * 0.55)
      window.scrollBy({ top: top - innerHeight * 0.4, behavior: calm() ? 'auto' : 'smooth' })
  }
  function goOn(dt) {
    if ((doing.left -= dt) > 0) return
    const rows = $('paper').querySelectorAll('.au-doing li')
    if (doing.n < rows.length) {
      rows[doing.n++].classList.add('in')
      sfx('type')
      doing.left = (doing.n === rows.length ? 1100 : 700) * reading()
      return
    }
    const { item } = doing
    doing = null
    finish(item)
  }
  // 막힌 화면과 놀이는 셈으로 끝낸다. 결과 한 장은 줄 맨 앞에 놓여 저절로 나온다.
  function finish(item) {
    hands = lent = null
    if (!item) return
    miniRun = null
    try {
      autoItem(s, item, autoPolicy(wayNow()))
    } catch (error) {
      console.error(error)
    }
    if (s.queue.includes(item)) s.queue = s.queue.filter((q) => q !== item)
    ownPop = false
    render()
  }
  function unstick() {
    auto.skipped.push([at?.kind || view, at?.id || '', s?.turn, mark])
    still = 0
    presses = 0
    plan = null
    drop()
    if ($('pop').open) {
      ownPop = false
      setClose()
    }
    if (view === 'start' || view === 'prologue') return
    if (s.unread) s.unread = null
    // 집을 보다가 막히면 이사만 셈으로 끝낸다. 줄에 남은 다음 일은 건드리지 않는다.
    if (inTown()) {
      autoItem(s, { kind: 'move' }, autoPolicy(wayNow()))
      return render()
    }
    if (s.end || !at || view === 'flow') return render()
    finish(at)
  }
  // 일이 시작될 때 한 번 손봐 둘 것
  function enterItem(item) {
    if (!item || (auto.mode === 'mine' && lent !== item)) return
    if (
      ['apply', 'regular'].includes(item.kind) &&
      !item.minded &&
      (item.kind === 'apply' || (s.sat && !s.offers.length))
    ) {
      const ids = mind(item).ids
      item.minded = true
      // 부모가 고르다 만 봉투는 비우지 않는다.
      if (!ids?.length || s[item.kind === 'apply' ? 'picks' : 'regular'].length) return
      if (item.kind === 'regular') s.regular = [...ids]
      else {
        s.picks = [...ids]
        item.slots = Array.from({ length: 6 }, (_, i) => ids[i] ?? -1)
      }
      render()
    }
  }
  function beat() {
    const now = performance.now(),
      dt = Math.min(auto.leap, now - last) / flow.warp
    last = now
    if (!auto.on) return
    try {
      step(dt)
    } catch (error) {
      console.error(error)
      if (++auto.falls > 3) {
        auto.falls = 0
        unstick()
      }
    }
  }
  function step(dt) {
    if (!$('pop').open) ownPop = false
    const outside = view === 'start' || view === 'prologue'
    if (auto.mode === 'once' && !outside && seasonOver()) return
    if (typeof hands === 'string' && hands !== hereNow()) hands = null
    if (typeof lent === 'string' && lent !== hereNow()) lent = null
    // 띠가 자리를 차지하거나 비켜 주면 벌써 맞춰 놓은 화면을 다시 잰다.
    const place = outside ? view : 'play'
    if (document.documentElement.dataset.au !== place) {
      document.documentElement.dataset.au = place
      if (!outside) dispatchEvent(new Event('resize'))
    }
    if ((flow.held && !ownPop && !greeted()) || document.hidden) {
      lamp(false)
      drawBar()
      return
    }
    // 저절로 가는 동안에만 화면을 켜 둔다. 부모가 고르기를 기다릴 때는 휴대폰이 하던 대로 꺼지게 둔다.
    lamp(!outside && !(plan?.wait && (plan.ask || plan.theirs || plan.over)))
    auto.clock += dt
    // 부모가 먼저 눌러 화면이 바뀌었으면 손을 거둔다.
    if (plan?.el && !vis(plan.el)) {
      drop()
      plan = null
      drawBar()
    }
    // 손을 댄 직후에는 잠깐 기다린다. 읽거나 밀어 보는 중일 수 있다.
    if (now2() < touched) return
    const item = outside || !s || s.end ? null : current(s)
    const spot = [view, item?.kind, item?.id, s?.turn, s?.week, s?.end?.page, s?.queue?.length].join('/')
    if (item !== at || (spot !== mark && (outside || view === 'flow' || s?.end))) {
      if (item !== at) {
        tried = new Map()
        presses = 0
        hands = null
        if (lent !== item) lent = null
        drop()
        plan = null
      }
      at = item
      still = 0
      mark = spot
      enterItem(item)
      if (s && !outside && s.queue.length && current(s) !== at) return
    }
    // 시험에서 빨리 감을 때 기계가 한 번 버벅인 것을 막힌 것으로 세지 않는다.
    still += Math.min(dt, 1500)
    if (doing && (doing.item !== at || !$('paper').querySelector('.au-doing'))) doing = null
    if (doing) return goOn(dt)
    if (rest > 0) return void (rest -= dt)
    if (!plan || plan.wait) {
      const next = look()
      if (!next?.el) {
        plan = { ...(next || {}), wait: true }
        drop()
        drawBar()
        // 부모를 기다리는 자리가 아니면 오래 서 있지 않는다.
        if (plan.ask || plan.theirs || plan.over || outside) still = 0
        else if (still > 60000) unstick()
        return
      }
      plan = { ...next, spent: 0 }
      plan.read = readTime(plan)
      plan.aim = aimTime(plan)
      drawBar()
      if (plan.page) glide(plan)
    }
    plan.spent += dt
    // 보기가 화면 아래에 가려 있으면 글을 웬만큼 읽은 뒤에 내려가서 보기도 읽게 한다.
    if (!plan.peeked && !plan.quiet && plan.read > 2500 * reading() && plan.spent > plan.read * 0.55) {
      plan.peeked = true
      // 휴대폰에서 두 걸음으로 나눈 이야기는 여기서 그림을 줄이고 보기를 올린다.
      if (flow.step === 'read') storyTap(true)
      seeIt(plan.el)
    }
    if (presses > 60 || still > 120000) return unstick()
    if (plan.stay) still = 0
    if (plan.spent < plan.read || plan.stay) return
    if (!plan.shown && !plan.quiet) {
      // 글이 아직 나오는 중이면 마저 나오게 한다.
      if (getComputedStyle(plan.el).visibility === 'hidden') return
      aim()
    }
    const done = plan.aim ? Math.min(1, (plan.spent - plan.read) / plan.aim) : 1
    tag.style.setProperty('--done', done.toFixed(3))
    if (done > 0.86 && !plan.quiet) {
      hand.classList.add('press')
      plan.el.classList.add('au-press')
    }
    if (done >= 1) press()
  }
  const now2 = () => performance.now()

  // 자동으로 보는 동안 손을 안 대도 휴대폰 화면이 꺼지지 않게 한다. 이 기능이 없거나 배터리가 모자라 안 된다고 하면 그냥 넘어간다.
  // 다른 앱에 다녀오면 풀려 있으므로 돌아온 뒤 첫 박자에 다시 건다.
  let light = null,
    asking = false,
    askedAt = -1e5
  async function lamp(on) {
    if (!on) {
      const old = light
      light = null
      return void old?.release?.().catch(() => {})
    }
    if (light || asking || !navigator.wakeLock || document.hidden || now2() - askedAt < 5000) return
    asking = true
    askedAt = now2()
    try {
      const got = await navigator.wakeLock.request('screen')
      got.addEventListener('release', () => {
        if (light === got) light = null
        askedAt = -1e5
      })
      if (auto.on) light = got
      else got.release().catch(() => {})
    } catch {}
    asking = false
  }
  // 한 계절만 맡긴 집은 다음 세 달 결과가 나오면 끈다. 결과는 부모가 직접 본다.
  function seasonOver() {
    if (!s) return false
    if (auto.from == null || auto.from > s.turn) {
      auto.from = s.turn
      put(autoKey, { on: true, mode: auto.mode, way: auto.way, from: auto.from })
    }
    if (!s.end && !(s.turn > auto.from && current(s)?.kind === 'season')) return false
    turn(false)
    announce('맡긴 계절이 끝나서 자동 플레이를 껐어요')
    return true
  }
  // 화면 위쪽에 잠깐 떴다 사라지는 한 줄
  function announce(text) {
    document.querySelector('#auto-said')?.remove()
    const n = document.createElement('p')
    n.id = 'auto-said'
    n.setAttribute('role', 'status')
    n.textContent = text
    document.body.append(n)
    setTimeout(() => n.remove(), 5200)
  }

  // ── 켜고 끄기 ───────────────────────────────────────
  function turn(on, mode = auto.mode, way = auto.way, from = null, chosen = false) {
    Object.assign(auto, { on, mode, way, from, chosen })
    put(autoKey, { on, mode, way, from })
    plan = null
    hands = lent = null
    face = ''
    still = presses = 0
    ownPop = false
    seen = new Set()
    make()
    drop()
    document.documentElement.classList.toggle('au', on)
    if (on) {
      hand.innerHTML = ''
      if (!auto.timer) auto.timer = setInterval(beat, 90)
      last = performance.now()
      if (view === 'flow' && !flow.playing) flowToggle()
      flow.playing = true
      flowSync()
      drawBar()
    } else {
      clearInterval(auto.timer)
      auto.timer = 0
      lamp(false)
      bar.innerHTML = ''
    }
    // 켜면 서 있던 글이 저절로 넘어가고, 끄면 지금 읽던 자리에 그대로 선다.
    flowTurn()
    fitStage()
    dispatchEvent(new Event('resize'))
  }
  // 졸업까지 걸리는 시간. 초5 3월부터 졸업하는 날까지 세 집을 자동으로 돌려 재어 보니 보통은 72~80분, 아주 빠르게는 15분이었다.
  const lasts = { normal: '1시간 15분', fast: '15분', big: '20분' }
  function autoSheet(mode = auto.mode, way = auto.way) {
    // 휴대폰에서는 고를 것부터 한 화면에 놓고, 긴 설명은 눌러서 편다.
    const small = innerWidth <= 810
    const card = (on, pic, name, line, fn, cls) =>
      btn(
        `${pic}<span><b>${name}</b>${line && `<small>${line}</small>`}</span>`,
        fn,
        cls + (on ? ' on' : '')
      ).replace('>', ` role="radio" aria-checked="${on}">`)
    const again = (m, w) => {
      const top = $('pop').scrollTop
      autoSheet(m, w)
      $('pop').scrollTop = top
      sfx('pick')
    }
    const modes = [
      ['mine', 'compass', '방향은 내가', '세 달마다 방향을 정할 때와 큰일이 생긴 날에만 멈춰요. 나머지는 저절로 가요.'],
      ['big', 'alert', '큰일만 보기', `큰일, 시험 성적, 원서와 발표, 결말만 보여 줘요. 나머지는 알아서 고르고 건너뛰어요. 화면을 누르면 거기서부터 직접 해요.`],
      ['once', 'calendar', '한 계절만 맡기기', '다음 세 달 결과가 나올 때까지만 대신 골라요. 결과가 나오면 저절로 꺼져요.'],
      ['all', 'play', '끝까지 맡기기', '졸업하는 날까지 전부 대신 골라요. 드라마처럼 보기만 하면 돼요.'],
    ].filter(([key]) => key !== 'once' || small || mode === 'once') // 넓은 화면의 창은 전과 같이 둘이다
    const time = `빠르기가 ‘보통’이면 졸업까지 약 ${lasts.normal}, ‘아주 빠르게’면 약 ${lasts.fast} 걸려요. 초등학교와 중학교는 큰일 위주로 빨리 지나가요. 작은 일까지 다 보려면 빠르기를 ‘천천히’로 바꾸세요. 보다가 언제든 직접 고르거나 끌 수 있어요.`
    const quick = {
        mine: '세 달에 한두 번쯤 멈춰요.',
        big: `빠르기가 ‘보통’이면 졸업까지 약 ${lasts.big} 걸려요.`,
        once: '빠르기가 ‘보통’이면 몇 분이면 끝나요.',
        all: `빠르기가 ‘보통’이면 약 ${lasts.normal} 걸려요.`,
      }[mode],
      fold = (name, body) => `<details class="au-more"><summary>${name}</summary>${body}</details>`,
      deeds = (view !== 'start' && s?.flags.autoDeeds) || []
    const start = btn(
      auto.on ? '이대로 바꾸기' : view === 'start' ? '자동으로 켜 두기' : '자동으로 보기',
      () => {
        setClose()
        // 저장을 복원할 때도 view는 start다. 직접 누른 경우에만 다음 집에 넘긴다.
        turn(true, mode, way, null, view === 'start')
        sfx('good')
        if (view === 'start') home(true)
      },
      'gold wide'
    )
    const stop = stopsAt(mode),
      halt = btn(
        `<span><b>세 달 결과에서 멈추기</b><small>${
          small
            ? stop
              ? '결과를 다 보고 누르면 이어서 가요.'
              : '결과도 저절로 넘어가요.'
            : stop
              ? '세 달이 끝날 때마다 멈춰요. 결과를 다 보고 ‘확인’을 누르면 이어서 가요.'
              : '세 달 결과도 잠깐 보여 주고 저절로 넘어가요.'
        }</small></span><i aria-hidden="true"></i>`,
        () => {
          put(stopKey, !stop)
          again(mode, way)
          $('inside').querySelector('.mn-switch')?.focus({ preventScroll: true })
        },
        'mn-switch' + (stop ? ' on' : '')
      ).replace('>', ` role="switch" aria-checked="${stop}">`)
    const off = auto.on
      ? btn(
          '자동 끄기',
          () => {
            setClose()
            turn(false)
            if (view === 'start') home(true)
          },
          'wide pale'
        )
      : ''
    modal(
      '자동 플레이',
      `<div class="au-sheet"><p>나 대신 고르고 눌러 줘요. 무엇을 왜 골랐는지도 그때그때 보여 줘요.</p>` +
        `<div class="au-modes" role="radiogroup" aria-label="얼마나 맡길까">${modes
          .map(([key, pic, name, line]) =>
            card(mode === key, icon(pic, 30), small ? name.replace(/ (맡기기|보기)$/, '') : name, line, () => again(key, way), 'au-mode')
          )
          .join('')}</div>` +
        (small ? `<p class="au-say">${modes.find(([key]) => key === mode)[3].replace(/ 드라마처럼.*$/, '')} <b>${quick}</b></p>` : '') +
        (mode !== 'mine'
          ? `<h3>어떤 부모에게 맡길까요?</h3><div class="au-ways" role="radiogroup" aria-label="어떤 부모에게 맡길까">${autoWays
              .map((w) =>
                card(way === w.key, icon(wayPics[w.key], 28), w.name, '', () => again(mode, w.key), 'au-way')
              )
              .join('')}</div><p class="au-line">${wayOf(way).line}</p>`
          : `<p class="au-line">큰일은 처음 생긴 날 물어보고, 끝나기 전에 한 번 더 묻기도 해요. 고등학교와 과목을 고르는 날, 이사하는 날, 원서 쓰는 날에도 멈춰서 기다려요.</p>`) +
        `${['once', 'big'].includes(mode) ? '' : halt}${small ? '' : `<p class="small">${time}</p>`}<div class="au-go">${start}${off}</div>` +
        (small ? fold('걸리는 시간과 빠르기', `<p class="small">${time}</p>`) : '') +
        (deeds.length
          ? ((body) => (small ? fold(`자동 플레이가 고른 큰일 ${deeds.length}가지`, body) : `<h3>자동 플레이가 고른 큰일</h3>${body}`))(
              `<ul class="au-deeds">${deeds
                .toReversed()
                .map((d) => `<li><b>${d.when}</b> ${d.text} <small>(${d.why})</small></li>`)
                .join('')}</ul>`
            )
          : '') +
        '</div>'
    )
    $('pop').scrollTop = 0
  }
  // 흐르는 화면의 그림 구석에 놓는 작은 버튼. 켜져 있으면 아래 띠가 대신하고, 띠를 놓을 자리가 없는 낮은 노트북에서만 남는다.
  const autoChip = () =>
    btn(
      icon('play', 16) + `<span>${auto.on ? '자동 · ' + label() : '자동 플레이'}</span>`,
      () => autoSheet(),
      'au-chip' + (auto.on ? ' au-live' : '')
    )
  const autoLabel = () => (auto.mode === 'mine' ? '방향과 큰일은 내가 정해요.' : auto.mode === 'big' ? '큰일만 보고 나머지는 건너뛰어요.' : auto.mode === 'once' ? '다음 세 달 결과까지만 맡겨요.' : `‘${label()}’ 부모가 골라요.`)
  // 화면 아래에서 띠가 차지하는 높이. 넓은 화면의 띠는 바닥에서 조금 떠 있어서 그 틈까지 센다.
  const autoRoom = () =>
    auto.on && bar?.offsetHeight && view !== 'start' && view !== 'prologue' ? innerHeight - bar.getBoundingClientRect().top : 0
  // 다 키운 집에서 켜 둔 자동은 새 집을 시작할 때 끈다. 시작 화면에서 새로 켰으면 그대로 둔다.
  function autoFresh(old) {
    if (auto.on && !auto.chosen && old?.end) turn(false)
    auto.chosen = false
  }
  function autoBoot() {
    const old = read(autoKey, null),
      kept = read('kipsi-speed', null)
    // 흐르는 화면을 한 번 거치기 전에도 골라 둔 빠르기를 따른다.
    if ([0, 1, 2, 3].includes(kept)) flow.speed = kept
    make()
    addEventListener(
      'pointerdown',
      (e) => {
        if (!auto.on || !e.isTrusted) return
        if (e.target.closest('.st-make')) byHand = true
        touched = performance.now() + (e.target.closest('#auto') ? 0 : 1300)
      },
      true
    )
    addEventListener(
      'keydown',
      (e) => {
        if (!auto.on || !e.isTrusted) return
        if (e.target.closest?.('.st-make')) byHand = true
        touched = performance.now() + 1300
      },
      true
    )
    addEventListener('wheel', () => auto.on && (touched = performance.now() + 900), { passive: true })
    // 큰일만 보다가 화면을 누르면 거기서 멈추고 그때부터 내가 한다. 밀어서 읽는 것은 누른 것으로 치지 않는다.
    addEventListener(
      'click',
      (e) => {
        if (!auto.on || auto.mode !== 'big' || !e.isTrusted || view === 'start' || view === 'prologue' || !s || s.end || e.target.closest('#auto, #pop, header')) return
        turn(false)
        announce('자동을 멈췄어요. 여기서부터 직접 하면 돼요.')
        // 넘기려고 누른 것이 그 자리의 보기까지 고르지 않게 한다.
        e.stopPropagation()
        e.preventDefault()
      },
      true
    )
    const mode = ['mine', 'once', 'big'].includes(old?.mode) ? old.mode : 'all'
    if (old?.on) turn(true, mode, wayOf(old.way).key, old.from ?? null)
    else if (old) Object.assign(auto, { mode, way: wayOf(old.way).key })
  }
  return { autoBoot, autoSheet, autoRoom, autoChip, autoLabel, autoRush, autoFresh }
})()
