'use strict'
// 글을 읽고 어느 그림을 쓸지 고른다. 화면(DOM)을 건드리지 않아서 시험에서도 그대로 부른다.
// has(시트 이름)은 그 그림이 artlist.js 에 적혀 있는지 묻는 함수이고, 없는 그림은 고르지 않는다.
//   casting.placeOf(장면, 형편, has)   글에 나온 음식, 물건, 자리에 맞는 칸. 없으면 원래 장소 그대로
//   casting.viewOf(열쇠말, 장면, 형편, has)  우리 집을 다른 쪽에서 본 칸(house2). 없으면 빈 글
//   casting.palOf(s, 글)            그 글의 친구가 단짝이 아니면 그 아이의 칸(0~3), 아니면 -1
//   casting.firstLook(장면)          첫째의 얼굴 칸(0 웃음, 1 서운함, 2 지침, 3 통화)
//   casting.troubleOf(큰일 id)       troubles 의 칸(1~8), 없으면 0
//   casting.bodyOf(학년, 딸인지)       그 학년의 온몸 그림 { sheet, cell, tall }. tall 은 칸 높이에 견준 키
{
  const words = (text) => new Set(text.trim().split(/\s+/)),
    kitchens = words('kitchen kitchenNight'),
    // 장면마다 늘 같은 값. 같은 달의 같은 자리는 몇 번을 다시 그려도 같은 쪽에서 본다.
    dice = (text) => {
      let n = 7
      for (const c of text) n = (n * 31 + c.codePointAt(0)) >>> 0
      n ^= n >>> 15
      n = Math.imul(n, 2246822507) >>> 0
      return ((n ^ (n >>> 13)) >>> 0) / 4294967296
    }

  // ── 밥상 ── 앞에 있을수록 먼저 본다. 둘째 칸이 있으면 그때는 아니다.
  const meals = [
    [6, /(미역국|생일).*(케이크|미역국|초[를가])|케이크.*생일/, /케이크 대신|생일이라 .*굽|미역국만|케이크 굽는|케이크를 굽던/],
    // 집에서 튀긴 닭은 배달 상자에 담겨 있지 않다.
    [2, /치킨|통닭|닭다리|튀겨 줬/, /돈가스|닭을 (사다가|튀)|치킨(집|값|이 넘어)|치킨 (먹고 싶|시켜도|생각|앞|한 마리 값)|치킨을 시키려다|다음 치킨|사진이 왔다|안 드실|기숙사에서 먹은|다리 하나를 남겨/],
    [3, /피자/, /가지 피자|가지인|가지는|냉동 피자/],
    [4, /라면.{0,70}(같이 먹|둘이|셋이|셋이서|한 젓가락|나눠|말아서)|(둘이|셋이|같이).{0,40}라면/, /컵라면|점심|안 된다|끓이면 안|모자라|급하게|PC방|이틀째/],
    [1, /갈비|불고기|잡채/, /닭갈비|떡갈비|얼려|싸 줬|세 통|먹고 싶다|죽을 (먹|쑤)|순식간|회식/],
    [7, /볶음밥|계란밥|오므라이스/, /제육|어제 계란밥|아침|급식|내일은|한 달을|전화했다|만든다|계란은/],
    [8, /셋이 따로 먹|(저녁|밥)을 혼자|혼자 (늦게 )?(저녁|밥)을? ?(먹|차)|식은 (밥|국)을? ?(먹|데워|마저|두 )|덮어 (둔|놨|뒀)|(밥|국|곰국)을 데워|국은 다 식어/, /급식|점심|자습|댓글|같이 먹/],
    [9, /반찬 ?통|반찬을 (담|싸|꺼)|귤을 (까|먹)|귤만|(배|사과|감)[를을]? 깎|과일/, /반찬 ?통이 안|과일도|과일 맞/],
  ]
  function mealOf(text) {
    const hit = meals.find(([, yes, no]) => yes.test(text) && !no?.test(text))
    return hit ? hit[0] : 0
  }

  // ── 이야기의 물건과 장면 ── [칸, 그 장면이 벌어지는 곳, 글]
  const props = [
    [1, words('desk room roomDay living kitchenNight drawer moments2:8'), /반쪽.*지우개|지우개.*반쪽/, /콩알|손톱/],
    [2, words('desk room door living'), /리본.*과자|과자 상자.*리본|리본을 (풀|묶)/],
    [3, words('desk room roomDay living kitchenNight'), /편지지|편지를? .{0,14}(쓰고 버리|쓰기 시작|고쳐 쓴|썼다 지웠)|몇 번을 고쳐 쓴 편지|줄 편지를 썼/],
    [4, kitchens, /케이크.*(태웠|굽|기울|찌그러|밀가루)|밀가루.*케이크/],
    [5, words('living room roomDay desk'), /앨범.*(꺼내|넘겨|넘겼|넘기|펴|만들었|꽂|끼)|사진을 (끼|오려)/, /아이돌|CD|표지|사진 카드/],
    [6, words('kitchenNight living desk paper'), /해마다 쓴 공책|공책 (여덟|아홉) 권/],
    [9, words('door living'), /(며칠|주말) (와 있|자고 가)|현관에 .{0,12}(운동화|신발).{0,20}(낯선|처음 보는|큰)|(낯선|처음 보는) (운동화|신발|구두)/],
  ]
  const bench = words('playground river shadows street regions:5'),
    pairs = words('crush friend')

  // ── 집 안의 다른 자리 ── 흐르는 줄은 거실과 부엌에 몰려 있다. 글에 나온 자리가 따로 있으면 거기를 보여 준다.
  // [갈 자리, 지금 자리, 나오는 사람, 글에 있어야 할 말, 있으면 안 되는 말, 빛, 열에 몇 번]
  const grown = /^(couple|partnerOnly|meOnly)$/,
    nooks = [
      ['house:8', words('living kitchen kitchenNight desk'), null, /양치|이를 닦|칫솔|세수하|거울|샴푸|머리를 감|욕실에/, /문 앞|안 나[오와]|노래|독서실|책상|숙제|식탁|부엌|소파|거실|할머니|가방|상자|뛰어|콧수염|화장실까지|침대|잠망경|10월|무대|도로 들어갔|친해|통화|하고 간다|안고 갔|주문|한 소리|한 시간째/, null, 1],
      ['house:7', words('living kitchen door'), null, /베란다에|빨래를 (널|걷|돌)|빨래가 다|세탁기를|방울토마토가|상추/, /숨겨|거실|식탁|버스|밤|신발|전화를 받|개[다고는던]|뒤져/, /^(day|)$/, 1],
      ['elevator', words('living door'), null, /엘리베이터에서|엘리베이터를 (탔|타)/, /고장|계단|문을 닫/, null, 1],
      ['fridge', words('living kitchen kitchenNight'), null, /냉장고에 붙|달력에/, /밥|먹|보니까/, null, 1],
      ['moments4:3', words('living kitchen kitchenNight desk'), grown, /영수증|가계부|명세서|카드값|이자가|통장을|대출|생활비|등록금|관리비|월세|보험료/, /밥|국을|전화|냉장고|텔레비전|소파|먹|커피|마시|화장실|방문|거실|누웠|엊그제|크게 싸웠|식탁|말을 안/, null, 0.8],
      ['chat', words('living kitchen kitchenNight'), /^(meOnly|couple)$/, /단톡방|카톡|문자[를가에로]|프로필/, /전화|밥|내밀|텔레비전|소파|거실|식탁|국|먹|누웠|옆에서|별명|사진을 보내/, null, 0.8],
      ['paper', words('living kitchen kitchenNight desk'), null, /채점|시험지/, /성적표|서랍|답지|파일|버[렸리]|눈치|말을 못|학원비|찢|전화|내놓|숨기|엎어|밥|먹|도로|상자|뽑|볼펜|우편|봉투|사진|다 맞|안 보여|접[어었]/, null, 0.8],
      ['peek', words('living desk room'), /^(child)?$/, /인강|노트북/, /같이|옆에|나란히|설명|졸|자고|누워|엎드|잠들|화장실|나온|나[와왔]|보여|소리가 나면|피자|깎|식탁|텔레비전|거실|소파|전화|창문|달이|껐/, /night/, 0.6],
      // 자리가 안 적힌 아이와의 얘기는 데리러 갔다 오는 차 안에서도 한다.
      ['wayHome', words('living kitchen'), /^me$/, /물었|묻는다|물어봤|말했|한다|얘기/, /거실|식탁|부엌|소파|현관|밥|먹|방[에으문을은이 ]|폰|자다|누[워웠]|눕|책|공책|문제집|숙제|텔레비전|드라마|옷|바지|빨래|집에|들어[왔와오갔]|꺼내|내밀|보여|적[어었]|종이|사진|전화|문자|통화|컵|화분|고양이|강아지|아침|밤|저녁|일어|청소|냉장고|커피|용돈|가방|신발|양말|쓰레기|불을|베개|이불|시험지|성적표|영수증|달력|주말|옆에|서 있|안[아겼]|상자|봉투|통장|거울|머리|요리|국|반찬|라면|과자|약을|게임|컴퓨터|들고|펴|앉|냄새|서랍|창|벽|의자|수첩|냉동|화장실|영화|영상|뉴스|설거지|구[워웠]|찾[아느]|양파|그렸|시장|발라|옮|쉬|방학/, /^(dusk|)$/, 0.5],
      ['house:9', words('living kitchenNight'), grown, /./, /거실|식탁|부엌|소파|텔레비전|드라마|영화|영상|뉴스|홈쇼핑|현관|냉장고|밥|국[을이물]|라면|설거지|그릇|커피|술|맥주|마시|책상|베란다|방문|각방|방에|방 불|방까지|이혼|원룸|짐[을은]|나가|나갔|들어[와왔오갔]|청소|빨래|반찬|과일|깎|간식|야식|빵|먹|약속|나란히|퇴근|밖에|마주|피아노|달력|대야|발[이을]|걸었|꿰매|피자|저녁을|배달|인터폰|바구니|게임|옆에 있|불을 끄고 다|창|종이|공책|쓰고|틀어|입원|통장|앞 동|시끄럽|옆에 앉|발표 날/, /night/, 0.8],
      // 아이 방에도 책상이 있다.
      ['room', words('desk'), /^(child)?$/, /./, /거실|옆에|나란히|식탁|소파|발등|고양이|강아지|같이|과외|선생님이|부엌|마주|텔레비전|나와|나온/, /^(night|dusk|)$/, 0.4],
      ['room', words('living'), /^(child)?$/, /방에 가 보니|제 방에서|침대에|방에서 안 나/, /거실|소파|텔레비전|바닥/, null, 1],
    ]
  function nookOf({ place, light = '', who = '', tag }, text, o) {
    if (tag) return ''
    // 뒤에 잠깐 나온 말로 자리를 옮기지 않게 앞머리만 본다.
    const head = text.trim().slice(0, 46)
    const hit = nooks.find(([, from, cast, yes, no, sky]) => from.has(place) && (!cast || cast.test(who)) && yes.test(head) && !no.test(text) && (!sky || sky.test(light)))
    return hit && dice('nook/' + o.turn + text.length) < hit[6] ? hit[0] : ''
  }

  function placeOf(scene, o, has) {
    const { place, light = '', who, run } = scene,
      text = (scene.title || '') + ' ' + (scene.text || ''),
      main = !!scene.title && !run,
      day = light === 'day'
    if (typeof place !== 'string') return place
    // 중국집에 가서 먹은 날. 집에서 시켜 먹은 날은 아니다.
    if (has('noodles') && ['snack', 'dinner'].includes(place) && /중국집(에서|에 갔|에 가면|으로 갔)/.test(text)) return 'noodles:1'
    if (has('moments5')) {
      const hit = props.find(([, at, yes, no]) => at.has(place) && yes.test(text) && !no?.test(text))
      if (hit) return 'moments5:' + hit[0]
      // 그림 속 둘은 겨울 겉옷을 입고 있다.
      if (pairs.has(who) && !day && (o.month > 9 || o.month < 4) && bench.has(place) && /벤치|나란히 앉|놀이터에서 .{0,8}얘기/.test(text)) return 'moments5:7'
      // 처음 보는 장면에서는 얼굴이 먼저다. 고른 뒤나 흐르는 줄에서만 책상을 보여 준다.
      if (place === 'library' && !main && pairs.has(who) && /문제집|문제|시험|나란히|마주|공부/.test(text)) return 'moments5:8'
    }
    if (has('meals')) {
      const n = mealOf(text)
      if (place === 'dinner') {
        if (n) return 'meals:' + n
        if (/아침(밥|상)/.test(text) && !/night|dusk/.test(light)) return 'meals:5'
        // 무얼 먹었는지 안 적힌 저녁은 두 밥상을 번갈아 차린다.
        if (!/찌개|국[을이물]|탕|구이|구웠|구워|생선|고기|갈비|두부|가지[는를]|게장|샐러드|달걀찜|카레|만두|고등어|덮밥|제육/.test(text) && dice('dinner/' + o.turn + text.length) < 0.4) return 'meals:9'
      }
      // 부엌에서는 사람이 먼저다. 먹는 것이 그 장면의 전부인 글만 밥상으로 바꾼다.
      if (kitchens.has(place) && !main && n && !(day && (n === 4 || n === 8))) return 'meals:' + n
      if (place === 'kitchen' && !main && day && /아침(밥|상|을 (먹|차))|계란말이/.test(text)) return 'meals:5'
    }
    if (has('outside')) {
      if (place === 'classroom' && light === 'night' && /야자|야간 자율|자습/.test(text)) return 'outside:4'
      if (place === 'street' && day && /서점/.test(text)) return 'outside:2'
      if (place === 'street' && /시장 (끝|안|골목|입구)/.test(text)) return 'outside:3'
      if (place === 'store' && /마트/.test(text) && !/편의점/.test(scene.tag || '')) return 'outside:1'
    }
    return (run && nookOf(scene, text, o)) || place
  }

  // ── 우리 집을 다른 쪽에서 ── settled 는 거실에 놓아둔 물건이 있는 집이다. 그 집은 물건이 보이는 쪽을 더 자주 보여 준다.
  function viewOf(key, scene, o, has) {
    if (!has('house2')) return ''
    const light = scene.light || '',
      text = (scene.title || '') + ' ' + (scene.text || ''),
      late = light === 'night',
      day = light === 'day',
      half = dice(key + '/' + (o.seed || 0) + '/' + o.turn)
    if (key === 'living') {
      if ((day || light === 'rain') && /비가 (오|와|내|쏟)|장마|빨래 건조대|빨래가 안 마/.test(text)) return 'house2:6'
      if (light === 'rain') return 'house2:6'
      // 여름의 거실은 빛을 안 적으면 낮이다.
      const evening = light === 'dusk' || late || (!light && (o.month < 6 || o.month > 8))
      // 텔레비전을 보는 저녁에는 화면이 켜진 쪽을 보여 준다. '/tv' 는 art.js 가 화면을 켜라는 표시다.
      if (/식탁보|텔레비전을 팔/.test(text)) return ''
      if (evening && /텔레비전|드라마|연속극|배우가|뉴스에|영화/.test(text))
        return /텔레비전[^.]{0,8}(끄|끈|꺼|껐|못 켜|못 켠|안 켠)|그냥 껐|폰으로|고장|앞에 섰|극장/.test(text) ? 'house2:5' : 'house2:5/tv'
      return evening && half < (o.settled ? 0.2 : 0.5) ? 'house2:5' : ''
    }
    if (key === 'door') return half < 0.5 ? (day || (!light && /아침|등교/.test(text)) ? 'house2:1' : 'house2:2') : ''
    if (key === 'kitchen') return !late && light !== 'dusk' && half < 0.5 ? 'house2:4' : ''
    if (key === 'kitchenNight') return light !== 'dusk' && !day && half < 0.5 ? 'house2:3' : ''
    if (key === 'desk') {
      if (o.now === 0) return !late && half < 0.7 ? 'house2:7' : ''
      if (o.now === 1) return half < 0.5 && (day || late) ? (day ? 'house2:7' : 'house2:8') : ''
      return o.now === 2 && !day && half < 0.7 ? 'house2:8' : ''
    }
    // 방문이 조금 열린 저녁 복도. 문을 닫았다는 글에는 안 맞는다.
    if (key === 'shutDoor') return !day && /문틈|불빛|소리가|말소리|웃음소리|열리더니|새어/.test(text) && !/닫|잠갔|잠겼|쾅|밑으로|두드렸는데/.test(text) ? 'house2:9' : ''
    return ''
  }

  // ── 단짝 말고 다른 친구 ── 글에 먼저 나오는 이름이 그 자리에 선 아이다.
  function palOf(s, text) {
    if (!s?.family || !text || typeof tell !== 'function') return -1
    const at = (tag) => {
        const i = text.indexOf(tell(s, tag))
        return i < 0 ? Infinity : i
      },
      buddy = at('{친구}')
    let best = [-1, buddy]
    if (typeof paths !== 'undefined')
      paths.four(s).forEach((kind, i) => {
        const n = at(`{${paths.tags[kind]}}`)
        if (n < best[1]) best = [i, n]
      })
    // 큰일이 끝난 뒤에 그 일을 돌아보는 글에서도 같은 얼굴이다. 이름을 고르는 affairNow 와 같은 일을 본다.
    const affair = typeof affairNow === 'function' ? affairNow(s) : s.affair?.id
    if (best[0] < 0 && affair)
      for (const [k, tag] of ['{상대}', '{셋째}'].entries()) {
        const n = at(tag)
        if (n < best[1]) best = [(Math.floor(dice(s.seed + '/' + affair) * 4) + k) % 4, n]
      }
    return best[0]
  }

  // ── 첫째 ──
  function firstLook({ text = '', tone = '', face = '' }) {
    // 전화 카드에는 얼굴만 나온다. 속 얘기를 꺼내는 전화는 웃는 얼굴로 받지 않는다.
    if (tone === 'call') return /모자란다|나 때도|먼저 전화한 건|빼 줘|실망할까/.test(text) ? 1 : 3
    if (/잠만 잤|그만뒀|지쳤|지친|녹초|야근|못 잤|한숨도/.test(text)) return 2
    if (/얼굴이 굳|서운|비교|싸늘|대답을 못|따졌|목소리를 높|화를 냈|해 줬잖아/.test(text) || (tone === 'upset' && face !== 'giggle')) return 1
    return tone === 'tired' && !/giggle|cheer|home/.test(face) ? 2 : 0
  }

  // ── 큰일이 터진 날의 세로 장면 ── 여기 없는 큰일은 사람을 세운다.
  const troubles = Object.fromEntries(
    ['lend scam bet account', 'lost scold ai', 'left meme talk leak insult night susi', 'cut three newkid party breakup rival', 'voice', 'sick cast granny', 'skip parttime team', 'debt hakwon moms fee'].flatMap((row, i) =>
      row.split(' ').map((id) => [id, i + 1]),
    ),
  )
  const troubleOf = (id) => troubles[id] || 0

  // ── 학년마다의 온몸 그림 ── [시트, 칸, 키]. 발은 모두 칸 바닥에서 20px 위다.
  const bodies = {
    2: ['mini', 0, 0.7],
    3: ['grow', 0, 0.59],
    4: ['grow', 1, 0.62],
    5: ['mini', 0, 0.7],
    6: ['grow', 2, 0.69],
    7: ['mini', 0, 0.7],
    8: ['grow', 3, 0.74],
    9: ['examcrowd', 4, 0.7],
  }
  // 가방을 멘 mini 는 시트가 학교마다 다르고, 나머지는 한 시트에 딸과 아들이 함께 있다.
  function bodyOf(year, girl) {
    const y = Math.min(9, Math.max(2, year)),
      [sheet, cell, tall] = bodies[y],
      mini = sheet === 'mini'
    return { sheet: mini ? `mini-${girl ? 'girl' : 'boy'}${y < 4 ? 1 : y < 7 ? 2 : 3}` : sheet, cell: cell + (mini || girl ? 0 : sheet === 'grow' ? 4 : 1), tall, still: !mini }
  }

  globalThis.casting = { placeOf, viewOf, palOf, firstLook, troubleOf, troubles, bodyOf, mealOf, dice }
}
