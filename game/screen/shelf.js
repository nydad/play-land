'use strict'
// 집에 놓인 물건과 동물을 그린다. 무대(art.js 의 draw)와 수첩의 물건 갈피(panel.js)가 쓴다.
//   homeShelf.stage(펜, 무엇)     무대의 방과 거실 그림 위에 물건과 동물을 놓는다
//   homeShelf.page(s)             수첩의 ‘물건’ 갈피
//   homeShelf.stamp(얻은 것)       새로 생긴 물건을 알리는 이름표
//   homeShelf.chip(얻은 것)        결과 화면에 끼우는 한 줄
// 그림은 assets 의 things1, things2(8칸 3줄, 칸 순서는 thingList 의 순서), pets(4칸 6줄)다.
const homeShelf = (() => {
  // ── 그림 ──
  // 물건의 긴 쪽 길이. 그림은 모두 칸에 꽉 차게 그려져 있어서 지우개와 자전거의 크기 차이를 여기서 준다. 1 은 배경 칸(557)의 1.5칸이다.
  const longs = {
    umbrellaprize: 30, console: 34, scope: 30, tooth: 20, rose: 32, album: 26, letter: 26, swapdiary: 27,
    flowers: 33, laptop: 36, ticketbox: 30, cupholder: 21, pen: 25, petal: 24, picdiary: 27, shoes: 40,
    goggles: 30, guitar: 63, sash: 32, stampbook: 26, eraser: 19, bankbook: 28, ticket: 30, thermos: 28,
    bigbike: 63, nametag: 31, postcard: 30, shells: 27, quilt: 46, readcard: 28, stageprize: 30, passletter: 30,
    faillet: 28, carnation: 29, tomato: 41, bike: 56, keyring: 30, novel: 27, robot: 31, shellbox: 31,
    comic: 27, familyphoto: 30, doll: 29, mug: 21, syrup: 33, lostumbrella: 46, fourcut: 34, clock: 24,
  }
  const petRows = ['cat', 'cat:old', 'dog', 'dog:old', 'turtle', 'hamster'],
    petCols = ['walk0', 'walk1', 'sit', 'sleep'],
    caged = (kind) => kind === 'turtle' || kind === 'hamster'
  // 칸의 한 변은 192 이고 긴 쪽은 그 가운데 160, 바닥은 칸 아래에서 10 위다.
  const CELL = 192,
    FLOOR = 182 / CELL
  // { 시트, 가로 칸 수, 세로 칸 수, 칸 번호, 칸 한 변의 길이 }
  const thingArt = (id) => {
    const n = thingList.findIndex((t) => t.id === id)
    return n < 0 ? null : { sheet: n < 24 ? 'things1' : 'things2', cols: 8, rows: 3, cell: n % 24, size: ((longs[id] || 28) * CELL) / 160 }
  }
  const petArt = (pet, pose) => ({
    sheet: 'pets', cols: 4, rows: 6, size: caged(pet.kind) ? 22 : 46,
    cell: petRows.indexOf(pet.kind + (pet.look === 'old' && !caged(pet.kind) ? ':old' : '')) * 4 + petCols.indexOf(pose),
  })
  // 거북이와 햄스터의 넷째 칸은 자는 모습이 아니라 빈 어항과 빈 우리다.
  const cageArt = (kind) => ({ ...petArt({ kind }, 'sleep'), size: 52 })
  // 쓸 칸만 한 번 오려 둔다. 밤에는 방의 빛깔을 물건에도 입힌다.
  const cuts = {}
  function cut({ sheet, cols, cell }, tint = '') {
    const key = sheet + cell + tint,
      pic = gallery[sheet]
    if (cuts[key]) return cuts[key]
    if (!pic?.naturalWidth) return artLoad([sheet])
    const c = document.createElement('canvas'),
      p = c.getContext('2d'),
      lay = () => p.drawImage(pic, (cell % cols) * CELL, Math.floor(cell / cols) * CELL, CELL, CELL, 0, 0, CELL, CELL)
    c.width = c.height = CELL
    lay()
    if (tint) {
      p.globalCompositeOperation = 'multiply'
      p.fillStyle = tint
      p.fillRect(0, 0, CELL, CELL)
      p.globalCompositeOperation = 'destination-in'
      lay()
    }
    return (cuts[key] = c)
  }

  // ── 놓일 자리. 배경 한 칸(557x313) 안의 [가운데 x, 바닥 y] ──
  const spots = {
    room: { hook: [330, 206], sill: [254, 152], shelf: [106, 256], bed: [172, 236], desk: [521, 197], floor: [330, 304], lean: [291, 268] },
    living: { case: [107, 43, 0.8], coffee: [168, 263], dining: [441, 199], glass: [292, 250], pot: [218, 250] },
  }
  // 방 그림마다 벽의 빈 데가 다르다. [x, 아래 y]
  const walls = { 1: [133, 146], 2: [110, 60], 4: [122, 90], 5: [135, 78], 6: [95, 92], 7: [95, 92], 8: [95, 92] }
  const cageAt = { turtle: [352, 252], hamster: [104, 256] }
  // 그림 칸에서 쓸 수 있는 자리. 배경에 이미 다른 물건이 있는 데는 뺀다.
  function openIn(scene) {
    const room = scene.room
    let open = homeThings.slotsIn[room]
    if (scene.spots) open = Object.keys(scene.spots).filter((x) => x !== 'glass' || scene.pet?.kind !== 'turtle')
    if (scene.off) open = open.filter((x) => x !== scene.off)
    if (room === 'room' && !walls[scene.cell]) open = open.filter((x) => x !== 'wall')
    if (scene.winter) open = open.filter((x) => x !== 'coffee')
    // 여름에는 유리문 앞에 선풍기가 있어서 어항을 자전거 자리에 둔다.
    if (scene.fan && scene.pet?.kind === 'turtle') open = open.filter((x) => x !== 'glass')
    if (scene.pet?.kind === 'hamster' && room === 'room') open = open.filter((x) => x !== 'shelf')
    return open
  }
  const whereIs = (scene, slot) => scene.spots?.[slot] || (slot === 'wall' ? walls[scene.cell] : scene.fan && slot === 'glass' ? [264, 250] : spots[scene.room][slot])
  const shades = { room: '#d9c3ea', lamp: '#c4a9c9', dusk: '#f0d2cf', rain: '#cdd0ea' }
  // 저녁과 비 오는 날의 거실은 방향이 다른 그림이다. 놓을 자리가 있는 것만 놓는다. perch 는 바닥이 안 보이는 그림에서 동물이 올라앉는 소파 등받이다.
  const others = {
    'town:0': { off: 'pot', tint: shades.dusk },
    'season:4': { spots: { coffee: [268, 243], glass: [432, 238] }, tank: [432, 240], tint: shades.lamp },
    'house2:4': { spots: {}, perch: [[432, 253], [95, 255]], tint: shades.lamp },
    'house2:5': { spots: {}, tank: [400, 297], tint: shades.rain },
  }

  // 한 장면에 놓을 것 [{ id, art, x, y, w, h }]. 자리는 배경 칸의 크기로 돌려준다.
  function lay(s, scene) {
    const pet = homeThings.petOf(s),
      full = { ...scene, pet },
      out = homeThings.set(s, scene.room, openIn(full)).map(({ id, slot }) => ({ id, slot, art: thingArt(id), at: whereIs(full, slot) }))
    if (pet && caged(pet.kind) && (pet.kind === 'turtle' ? 'living' : 'room') === scene.room) out.push({ pet: pet.kind, art: cageArt(pet.kind), at: scene.spots ? scene.tank : scene.fan ? [270, 252] : cageAt[pet.kind] })
    return out
      .filter((o) => o.art && o.at)
      .map((o) => {
        // 책장 꼭대기는 천장이 가까워 조금 작게 놓는다.
        const w = o.art.size * 1.5 * (o.at[2] || 1)
        return { ...o, w, x: o.at[0] - w / 2, y: o.at[1] - w * FLOOR }
      })
  }

  // ── 무대 ──
  // spot 은 art.js 가 고른 그림 칸이다. 아이 방과 거실이 아니면 null.
  function sceneOf(spot, night) {
    // art.js 의 칸 번호는 0부터다.
    const cell = spot.cell + 1
    if (spot.sheet === 'rooms' && cell < 9) return { room: 'room', cell, tint: shades.room }
    if (spot.sheet === 'house' && cell < 5) return { room: 'living', cell, winter: cell === 3, tint: cell === 4 || night ? shades.lamp : '' }
    if (spot.sheet === 'daily' && cell === 1) return { room: 'living', cell, fan: true, tint: night ? shades.lamp : '' }
    const other = others[spot.sheet + ':' + spot.cell]
    return other ? { room: 'living', cell, ...other } : null
  }
  // put 은 배경과 같은 확대와 밀기를 건 다음에 부른다. 1 은 배경 칸(557)의 한 칸이다.
  // near 가 참이면 사람 앞에 앉은 동물만 그린다.
  function stage(pen, { s, spot, night, now, still, unit, near, sight, busy, close, text = '', turn = s.turn }) {
    // 지난날의 장면에는 놓지 않는다. 그때는 없던 물건이다.
    if (!homeThings.rows || turn !== s.turn) return
    const scene = sceneOf(spot, night)
    if (!scene) return
    // x 는 칸의 왼쪽, floor 는 발이나 바닥이 닿는 높이다.
    const draw = (art, x, floor, w, flip, h = w) => {
      const pic = cut(art, scene.tint)
      if (!pic) return
      pen.save()
      pen.translate(Math.round((x + (flip ? w : 0)) * unit), Math.round((floor - h * FLOOR) * unit))
      if (flip) pen.scale(-1, 1)
      pen.drawImage(pic, 0, 0, Math.round(w * unit), Math.round(h * unit))
      pen.restore()
    }
    const pet = homeThings.petOf(s),
      things = lay(s, scene),
      cage = things.find((o) => o.pet)
    for (const o of near ? [] : things)
      if (o !== cage) {
        if (o.slot !== 'wall' && o.slot !== 'hook') shadow(pen, o.at[0], o.at[1], wideOf(o), unit)
        draw(o.art, o.x, o.at[1], o.w)
      }
    if (!pet || close !== near || (caged(pet.kind) && !cage)) return
    // 앞에 앉을 때는 오른쪽 두 사람의 사이다. 왼쪽 아래에는 자동 플레이 단추가 있다.
    const gap = [...busy].sort((a, b) => a[0] - b[0]),
      seat = close && (gap.at(-2)[1] + gap.at(-1)[0]) / 2,
      // 그림이 낮게 잘린 화면에서는 보이는 바닥까지 올라온다.
      ground = Math.min(303, sight.floor - 2),
      t = still ? 5200 : now,
      // 앞에 앉으면 크게 보인다. 화면이 낮거나 셋이 서 있으면 얼굴을 가리지 않게 줄인다.
      big = close ? 1.25 * Math.min(1, (sight.floor - sight.top) / 300) * (busy.length > 2 ? 0.8 : 1) : 1,
      away = /(어항에서 없어졌|밖으로 나갔)다/.test(text)
    if (!cage) return drawPet(pen, draw, { pet, scene, t, still, unit, seat, big, ground, sight, busy, perched: !close && scene.perch })
    if (close) cage.at = [seat, ground]
    else besides(cage, busy, sight)
    cage.at = [cage.at[0], Math.min(cage.at[1], ground)]
    cage.w *= big
    cage.x = cage.at[0] - cage.w / 2
    cage.y = cage.at[1] - cage.w * FLOOR
    shadow(pen, cage.at[0], cage.at[1], cage.w * 0.94, unit)
    draw(cage.art, cage.x, cage.at[1], cage.w)
    if (away) return
    const [pose, x, y, flip] = caging(pet, t),
      w = petArt(pet, pose).size * 1.4 * (cage.w / 78)
    draw(petArt(pet, pose), cage.x + cage.w * x - w / 2, cage.y + cage.w * y, w, flip)
  }
  // 어항과 우리가 사람 뒤에 숨으면 그 사람의 옆 바닥으로 비켜 놓는다. 가까운 쪽을 고른다.
  function besides(cage, busy, sight) {
    const half = cage.w * 0.47,
      free = (x) => x - half >= sight.from && x + half <= sight.to && busy.every(([a, b]) => x + half <= a || x - half >= b),
      [mid, floor] = cage.at
    if (free(mid)) return
    const x = busy.flatMap(([a, b]) => [b + half + 2, a - half - 2]).filter(free).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]
    if (x != null) cage.at = [x, floor]
  }
  // 세로로 선 것은 바닥에 닿는 데가 좁다.
  const slim = { guitar: 0.45, lostumbrella: 0.2, rose: 0.5, carnation: 0.3, tomato: 0.5, fourcut: 0.35, thermos: 0.55, keyring: 0.5 }
  const wideOf = (o) => o.w * 0.8 * (slim[o.id] || 0.95)
  function shadow(pen, mid, floor, wide, unit) {
    pen.fillStyle = '#2f1c3638'
    pen.beginPath()
    pen.ellipse((mid + 2) * unit, (floor - 1) * unit, (wide / 2) * unit, 3.4 * unit, 0, 0, 7)
    pen.fill()
  }
  // 어항과 우리 안의 동물. [자세, 가운데 x, 발 높이, 뒤집기] 이고 자리는 우리 한 칸(0~1)이다.
  // 거북이는 헤엄치다가 오른쪽 돌에 올라가 목을 빼고, 햄스터는 씨를 먹다가 쳇바퀴를 돈다.
  // 늙은 햄스터는 쳇바퀴를 돌지 않는다.
  function caging({ kind, look }, t) {
    const turtle = kind === 'turtle',
      k = (t / (turtle ? 30000 : 17000)) % 1,
      pose = 'walk' + (Math.floor(t / (turtle ? 700 : 150)) % 2),
      go = (a, b, from, to) => from + ((to - from) * (k - a)) / (b - a)
    if (turtle) {
      const y = 0.72 + 0.04 * Math.sin(t / 900)
      if (k < 0.4) return ['sit', 0.71, 0.66, false]
      if (k < 0.65) return [pose, go(0.4, 0.65, 0.66, 0.24), y, true]
      if (k < 0.95) return [pose, go(0.65, 0.95, 0.24, 0.62), y, false]
      return [pose, go(0.95, 1, 0.62, 0.71), go(0.95, 1, 0.72, 0.66), false]
    }
    if (k < 0.35 || look === 'old') return ['sit', 0.44, 0.83, false]
    if (k < 0.42) return [pose, go(0.35, 0.42, 0.44, 0.68), 0.83, false]
    if (k < 0.9) return [pose, 0.7, 0.72, false]
    return [pose, go(0.9, 1, 0.68, 0.44), 0.83, true]
  }
  // 고양이와 강아지는 바닥을 걷다가 앉고 눕는다. 한 사람이면 그 오른쪽 바닥에 있고,
  // 상반신 둘이 화면을 채우면 그 앞에 앉는다.
  function drawPet(pen, draw, { pet, scene, t, still, unit, seat, big, ground, sight, busy, perched }) {
    const edge = Math.max(0, ...busy.map((b) => b[1])),
      from = seat || limit(edge + 34, scene.room === 'room' ? 300 : 250, sight.to - 40),
      to = seat || limit(from + 60, 400, sight.to - 30),
      perch = perched && (perched.find(([x]) => busy.every(([a, b]) => x < a || x > b)) || perched[0]),
      old = pet.look === 'old',
      round = old ? 21000 : 15000,
      k = (t % round) / round,
      walk = old ? 0.12 : 0.22
    // 걸어가서 앉고, 돌아와서 잔다. 사람 앞에서는 걷지 않는다.
    let x = to,
      pose = 'sit',
      flip = true
    if (perch) [x, pose, flip] = [perch[0], k < 0.6 ? 'sit' : 'sleep', perch[0] > 300]
    else if (from === to) [pose, flip] = k < 0.6 ? ['sit', k > 0.3] : ['sleep', false]
    else if (k < walk) [x, pose, flip] = [from + (to - from) * (k / walk), 'walk' + (Math.floor(t / (old ? 260 : 170)) % 2), false]
    else if (k < 0.45) flip = k > 0.32
    else if (k < 0.45 + walk) [x, pose] = [to - (to - from) * ((k - 0.45) / walk), 'walk' + (Math.floor(t / (old ? 260 : 170)) % 2)]
    else [x, pose, flip] = [from, 'sleep', false]
    const art = petArt(pet, pose),
      w = art.size * (pet.look === 'young' && pet.kind === 'cat' ? 1.3 : 1.6) * big,
      // 자는 동안 등이 오르내린다.
      puff = pose === 'sleep' && !still ? Math.round(Math.sin(t / 700) + 1) * 0.5 : 0
    if (perch) ground = perch[1]
    shadow(pen, x - 2, ground + 1, w * (pose === 'sit' ? 0.6 : 0.8), unit)
    draw(art, x - w / 2, ground, w, flip, w + puff)
  }

  // ── 화면 조각 ──
  // 작은 그림 한 장
  const cellCss = ({ sheet, cols, rows, cell }) => sheetCss(sheet, cols, rows, cell)
  // 납작한 물건은 칸의 아래쪽에 그려져 있어서 가운데로 올린다. 숫자는 그 물건의 높이다(칸은 192).
  const flat = {
    goggles: 98, eraser: 98, bankbook: 102, ticket: 102, cupholder: 109, swapdiary: 111, bigbike: 115, stampbook: 116,
    console: 118, quilt: 119, faillet: 119, bike: 121, scope: 123, laptop: 127, postcard: 127, umbrellaprize: 130, familyphoto: 130, shoes: 131,
  }
  function thumb(id, size, pet = '') {
    const art = pet ? petArt({ kind: pet }, 'sit') : thingArt(id),
      up = flat[id] ? `;transform:translateY(${Math.round(((flat[id] - 172) / 2 / CELL) * 100)}%)` : ''
    return art ? `<i class="th-pic" style="--w:${size}px;${cellCss(art)}${up}"></i>` : ''
  }
  const stamp = (got) =>
    `<div class="th-stamp"><i>${thumb(got.id, 44, got.pet)}</i><span><small>${got.pet ? '새 식구가 생겼어요' : '집에 놓았어요'}</small><b>${got.name}</b></span></div>`
  const chip = (got) =>
    `<p class="fl-extra th-chip"><i>${thumb(got.id, 40, got.pet)}</i><span><b>${got.name}</b><small>${got.pet ? '오늘부터 같이 살아요.' : '집에 놓았어요. 수첩의 물건 갈피에 있어요.'}</small></span></p>`

  // ── 수첩의 물건 갈피 ──
  let looking = { room: 'room', id: '' }
  const photoOf = (s, room) => {
    const y = Math.floor(s.turn / 12),
      m = ((s.turn + 2) % 12) + 1
    if (room === 'room') return { room, sheet: 'rooms', cell: y >= 10 ? 8 : (s.family.girl ? 1 : 4) + (y < 4 ? 0 : y < 7 ? 1 : 2) }
    return m === 12 || m < 3 ? { room, sheet: 'house', cell: 3, winter: true } : { room, sheet: 'house', cell: m > 8 ? 2 : 1 }
  }
  const when = (turn) => `${grades[Math.floor(turn / 12)]} ${((turn + 2) % 12) + 1}월`
  function picture(s, room) {
    const scene = photoOf(s, room),
      laid = lay(s, scene),
      pet = homeThings.petOf(s),
      free = pet && !caged(pet.kind)
    const at = (o) => `left:${((o.x / 557) * 100).toFixed(2)}%;top:${((o.y / 313) * 100).toFixed(2)}%;width:${((o.w / 557) * 100).toFixed(2)}%`
    // 그림은 제 크기로 두고 누르는 단추만 44px 밑으로 안 줄어들게 한다. 방 가장자리에서도 단추가 잘리지 않는다.
    const hit = (o) => {
      const mid = (n, all) => `clamp(22px, ${((n / all) * 100).toFixed(2)}%, calc(100% - 22px))`,
        size = (n, all) => `max(44px, ${((n / all) * 100).toFixed(2)}%)`
      return `left:${mid(o.x + o.w / 2, 557)};top:${mid(o.y + o.w / 2, 313)};width:${size(o.w * 0.8, 557)};height:${size(o.w * 0.8, 313)}`
    }
    const spot = (o, id, name) =>
      `<button type="button" class="th-spot" data-th="see:${id}" aria-pressed="${looking.id === id}" aria-label="${name}" style="${hit(o)}"></button>` +
      picOf(o)
    const picOf = (o) => `<i class="th-thing" style="${at(o)};${cellCss(o.art)}${o.flip ? ';transform:scaleX(-1)' : ''}"></i>`
    const pics = laid.map((o) => (o.pet ? spot(o, 'pet', pet.name) : spot(o, o.id, homeThings.byId(o.id).name)))
    const cage = laid.find((o) => o.pet)
    if (cage) {
      const [pose, x, y] = caging(pet, 0),
        art = petArt(pet, pose),
        w = art.size * 1.4
      pics.push(picOf({ x: cage.x + cage.w * x - w / 2, y: cage.y + cage.w * y - w * FLOOR, w, art }))
    }
    if (free && room === 'living') {
      const art = petArt(pet, pet.look === 'old' ? 'sleep' : 'sit'),
        w = art.size * 1.6
      pics.push(spot({ x: 330 - w / 2, y: 303 - w * FLOOR, w, art }, 'pet', pet.name))
    }
    return `<div class="th-room" style="${sheetCss(scene.sheet, 3, 3, scene.cell - 1)}">${pics.join('')}</div>`
  }
  function told(s, shown) {
    const pet = homeThings.petOf(s)
    if (looking.id === 'pet' && pet)
      return `<div class="th-told"><b>${pet.word} ${pet.name}</b><small>${when(pet.turn)}부터 같이 살아요. ${pet.age < 12 ? '' : `지금 ${Math.floor(pet.age / 12)}살이고 `}한 달에 ${homeThings.petCost(s)}만 원이 들어요.</small><p>${pet.say}</p></div>`
    const row = homeThings.rows(s).find((r) => r.id === looking.id)
    if (!row) return `<div class="th-told none"><p>${shown ? '그림 속 물건을 누르면 언제 누가 왜 가져왔는지 나와요.' : '이 방에는 아직 놓인 물건이 없어요.'}</p></div>`
    const inside = ['room', 'living'].some((room) => lay(s, photoOf(s, room)).some((o) => o.id === row.id))
    return (
      `<div class="th-told"><b>${row.name}</b><small>${when(row.turn)}에 생겼어요</small><p>${row.say}</p>` +
      (inside ? '' : `<button type="button" class="th-out" data-th="out:${row.id}">꺼내 놓기</button>`) +
      '</div>'
    )
  }
  function page(s) {
    const rows = homeThings.rows(s),
      pet = homeThings.petOf(s)
    if (!rows.length && !pet) return '<p class="fp-soft">아직 집에 남은 물건이 없어요. 이야기에서 고른 일이 물건이 되면 여기에 놓여요.</p>'
    const names = { room: tell(s, '{아이} 방'), living: '거실' }
    const out = new Set(['room', 'living'].flatMap((room) => lay(s, photoOf(s, room)).map((o) => o.id)))
    const kept = rows.filter((r) => !out.has(r.id))
    return (
      `<div class="th-page"><div class="th-tabs" role="group" aria-label="방">${Object.entries(names)
        .map(([k, name]) => `<button type="button" data-th="room:${k}" aria-pressed="${looking.room === k}">${name}</button>`)
        .join('')}</div>` +
      picture(s, looking.room) +
      told(s, lay(s, photoOf(s, looking.room)).length > 0) +
      (kept.length
        ? `<h3>서랍에 넣어 둔 것</h3><ul class="th-kept">${kept
            .map((r) => `<li><button type="button" data-th="see:${r.id}" aria-pressed="${looking.id === r.id}"><i>${thumb(r.id, 38)}</i><span>${r.name}</span></button></li>`)
            .join('')}</ul>`
        : '') +
      '</div>'
    )
  }
  // 갈피는 스스로 듣는다. 화면이 바뀌어도 살아 있는 판 안에 있다.
  if (typeof document !== 'undefined')
    document.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-th]')
      if (!b || typeof s === 'undefined' || !s) return
      const [what, id] = b.dataset.th.split(':')
      if (what === 'room') looking = { room: id, id: '' }
      if (what === 'see') looking = { ...looking, id: looking.id === id ? '' : id }
      if (what === 'out' && homeThings.pin(s, id)) {
        looking = { room: homeThings.roomOf(homeThings.rows(s).find((r) => r.id === id)), id }
        if (typeof save === 'function') save()
      }
      if (typeof sfx === 'function') sfx('tap')
      const home = b.closest('.th-page')
      if (home) home.outerHTML = page(s)
      if (what === 'out') document.querySelector('.th-page')?.scrollIntoView({ block: 'nearest' })
    })
  return { stage, page, stamp, chip, thumb }
})()
