// 부모가 직접 쓰는 행동 3칸. 효과는 한 번만 반영하고 월말에 시간과 피로를 합산한다.
const actions = [
  ['success', '잘된 집 소식', 2, '다른 집 소식에 어떤 말을 붙일지 정한다.'],
  ['caution', '아쉬운 사례', 2, '남의 실수를 꺼내기 전에 어떻게 말할지 고른다.'],
  ['meet', '학부모 모임', 5, '교통과 식사 2만 원. 설명회와 빈자리 소식이 들어온다.'],
  ['overtime', '저녁 부업', 6, '시간에 맞춰 재택·야간·주말 중 선택 · +15~53만'],
  ['listen', '말 끊지 않기', 4, '일단 듣는다. 아이가 대화를 먼저 끝낼 수 있다.'],
  ['swap', '배우자와 교대', 5, '이번 주 집안일을 더 맡아 배우자에게 시간을 준다.'],
  ['rest', '일찍 잠들기', 2, '저녁 약속 하나를 비워 기력을 되찾는다.'],
  ['verify', '공고 확인', 3, '단톡방 정보와 요강을 대조한다.'],
  ['study', '함께 문제 보기', 5, '풀이는 아이가 하고 나는 질문을 하나만 한다.'],
  ['advice', '학교 상담', 6, '관심 과목과 수업 중 어떤 모습인지 듣는다.'],
  ['luck', '응원하러 가기', 4, '수능 직전 한 번, 가족이 마음을 가다듬는다.'],
].map(([key, label, hours, desc]) => ({ key, label, hours, desc }))
function actionReason(s, a) {
  if (!a) return '해당 행동이 없어요.'
  if (s.actions.length >= 3) return '이번 달 세 칸을 다 썼어요.'
  if (s.actions.some((t) => t.key === a.key)) return '이번 달에 이미 했어요.'
  if (a.key === 'luck' && !(year(s) >= 9 && month(s) === 10)) return '고3·재수 10월에 열립니다.'
  if (a.key === 'overtime' && s.체력 < 23) return '체력이 23 이상이어야 해요.'
  const b = budget(s)
  if (
    sum(s.actions.map((c) => c.hours)) +
      a.hours +
      s.extra.부모시간 +
      (s.holiday?.turn === s.turn ? vacationTypes[s.holiday.kind].parent : 0) >
    b.personalHours
  )
    return '이미 정해진 일정으로 시간이 부족해요.'
  if (a.key === 'meet' && !availableTips(s, s.turn + 1).length)
    return '다음 달에 맞는 새 소식이 없어요. 모임 비용과 행동은 쓰지 않아요.'
  if (a.key === 'meet' && s.현금 < 2) return '식사비가 부족해요.'
  return ''
}
function parentAction(s, a) {
  if (a?.key === 'overtime' && a.job == null) a = gigOptions(s)[0]
  if (actionReason(s, a)) return false
  const t = s.temper,
    first = !s.actions.some((c) => ['success', 'caution'].includes(c.key))
  const recently = s.flags['last_' + a.key] >= s.turn - 1,
    tooMuch = !first || recently || s.스트레스 > 65
  s.actions.push(a)
  s.flags['last_' + a.key] = s.turn
  let message = '',
    fx = '',
    location = 0
  switch (a.key) {
    case 'success':
    case 'caution': {
      const news = tellNeighbor(s, a, tooMuch)
      s.flags.comparisons = (s.flags.comparisons || 0) + 1
      s.flags.lastComparison = s.turn
      message = news.message
      fx = news.fx
      break
    }
    case 'meet':
      location = 30
      fx = '현금-2 예민+4'
      s.flags.info = s.turn + 1
      message =
        [
          '“저번에 그 설명회, 신청 순서가 따로 있대요.”',
          '“같은 학교여도 반에 따라 날짜가 다르더라고요.”',
          '“그 사진 원본도 좀 보내주실래요? 연도가 안 보여서요.”',
          '“대기 명단은 또 따로 받아요? 그건 몰랐어요.”',
        ][s.turn % 4] + ' 다음 달에 배우자가 소식 하나를 가져오기로 했다.'
      break
    case 'overtime': {
      const gig = gigs[a.job ?? 0]
      location = gig.place
      fx = '현금+' + gig.pay + ' 예민+' + gig.irritation
      s.costs.추가소득 += gig.pay
      if (a.job === 1 && s.신뢰 < 55) fx += ' 신뢰-1'
      if (a.job === 2 && s.partner.money) fx += ' 부부-2'
      message =
        gig.line +
        ' ' +
        (s.partner.money
          ? '“둘 다 일을 잡았네. 저녁은 미리 정하자.”'
          : '“일 끝나면 말해. 나도 내일 아침 일찍 일어나야 해.”')
      break
    }
    case 'listen':
      location = 6
      fx = '신뢰+5 스트레스-5 예민-2'
      if (recently && s.스트레스 < 48 && !t.social) {
        fx = '신뢰+1 피로-2'
        message = '“오늘은 더 할 얘기 없어. 그냥 옆에 앉아 있어도 돼?”'
        break
      }
      message = t.reason
        ? '“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”'
        : '“해결해 달란 건 아니었어. 편들어 줘서 고마워.”'
      break
    case 'swap':
      fx = '배우자+8 부부+6 예민-3'
      s.partner.hours += 5
      message = '“오늘은 내가 운동 다녀올게. 다음번엔 당신이 다녀와.”'
      break
    case 'rest':
      location = 1
      fx = '체력+14 예민-9'
      message = '휴대폰을 식탁에 두고 먼저 누웠다. 내일 할 일은 종이에 적었다.'
      break
    case 'verify':
      fx = '예민-3 자율+2'
      s.flags.checked = s.turn + 2
      message =
        year(s) < 7
          ? '작년 블로그에 적힌 접수일과 올해 가정통신문이 다르다. 가족 달력을 고쳤다.'
          : '모집단위마다 최저 반영 방식이 다르다. 추천과 지원 자격은 따로 표시했다.'
      break
    case 'study':
      location = 10
      if (t.detail) {
        message = '“풀이를 한 줄씩 보니까 내가 어디서 틀렸는지 보이네.”'
        fx = '집중+4 자율+2 피로+2'
      } else {
        message = '“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.'
        fx = '표현+1 열정+3'
      }
      s.review++
      break
    case 'advice':
      location = 5
      fx = '자율+2 신뢰+1'
      message = t.social
        ? '“친구가 막힐 때 잘 풀어 줘요. 대신 자기 답안 마지막 줄을 놓치네요.”'
        : '“손들기는 어려워해도 수업 끝에 남아서 정확히 짚어 물어요.”'
      s.flags.advice = (s.flags.advice || 0) + 1
      break
    case 'luck':
      return { title: '수능 전날을 위한 응원', location: 18, task: 'prayer' }
  }
  applyEffects(s, fx)
  note(s, a.label, message, location)
  return { title: a.label, message, fx, location }
}
function deadline(t) {
  return Math.floor(t / 12) * 12 + 11
}
function availableClasses(s) {
  if (s.repeatMode === 3 && monthInSchool(s) < 10) return [0, 4, 5]
  return [0, 1, 2, ...(s.flags.classUntil >= s.turn ? [3] : []), 4, 5]
}
function labelReason(reason) {
  return (
    {
      partner: '배우자의 시간을 넘겼어요. 픽업을 바꿔 주세요.',
      child: '아이 시간이 부족해요. 가벼운 수업이나 휴식을 골라 주세요.',
      parent: '내 시간이 부족해요. 이동이나 가족 약속을 조정해 주세요.',
      money: '예산이 부족해요. 수업을 줄이거나 부업으로 보태 주세요.',
    }[reason] || ''
  )
}
function safePlan(s) {
  const p = s.plan
  if (!availableClasses(s).includes(p.lesson)) p.lesson = 0
  if (budget(s).blocked) {
    p.drive = 2
    if (budget(s).blocked) {
      p.pace = 0
      p.hobby = 0
      p.intent = 0
    }
    if (budget(s).blocked) p.lesson = 0
    if (budget(s).blocked) p.lesson = 5
  }
  return !budget(s).blocked
}
function learningStyle(s, p) {
  const t = s.temper
  const tell = (...lines) => lines[(s.turn + stage(s) + p.subject) % lines.length]
  let group = [1, 3, 4].includes(p.lesson),
    rest = p.lesson === 5,
    fit = 1,
    drain = 0,
    story = ''
  if (rest)
    return {
      fit: 0,
      drain: -3,
      story: tell(
        '가방을 안 열고 쉬었다. 모처럼 저녁이 길었다.',
        '알람을 끄고 다시 눈을 감았다. 일어났을 땐 해가 한 뼘 더 올라와 있었다.',
        '늦은 저녁 대신 일찍 밥을 먹었다. 씻고 나서도 시간이 남는 게 신기하단다.',
      ),
    }
  if (group && t.social) {
    fit += 0.12
    drain -= 1
    story = tell(
      '친구에게 설명하며 신이 났다. 마지막 확인은 잊었다.',
      '틀린 걸 서로 설명하다가 둘이 동시에 답을 찾았다. 나머지 한 쪽은 못 봤다.',
      '의자를 돌려 놓고 친구와 머리를 맞댔다. 수업 끝날 때까지 질문이 이어졌다.',
      '친구가 툭 던진 한마디에 막혔던 게 풀렸다. 공책에 그 말까지 적어 왔다.',
    )
  }
  if (group && !t.social) {
    fit += t.detail ? 0.01 : -0.05
    drain += 3
    story = tell(
      '필기는 꼼꼼했다. 모르는 건 끝나고 따로 물었다.',
      '다른 아이들이 동시에 말하면 한 발 물러났다. 집에서 다시 쓴 정리는 깔끔했다.',
      '먼저 손을 들지는 않았다. 쉬는 동안 옆자리 친구에게 빼곡한 공책을 보여 줬다.',
      '답은 종이에 써 뒀는데, 말을 꺼내기 전에 다음 문제로 넘어갔단다.',
    )
  }
  if (!group && !t.social) {
    fit += 0.1
    story = tell(
      '옆자리 소리가 없으니 한 문제를 끝까지 붙들었다.',
      '답을 바로 알려 주지 않았더니 조용히 페이지를 몇 번이나 넘나들었다.',
      '잠깐 눈을 감더니 다시 연필을 들었다. 정리하다 생긴 질문은 따로 표시해 뒀다.',
      '대답하기까지 한참 걸렸다. 막상 시작하니 왜 그렇게 생각했는지 끝까지 설명했다.',
    )
  }
  if (!group && t.social) {
    fit -= 0.07
    story = tell(
      '누가 옆에서 같이 풀어 주면 좋겠다고 했다.',
      '혼자 책을 보는 것보다 읽고 난 뒤 얘기하는 시간이 더 길었다.',
      '“여기까지는 알겠거든? 내가 설명해도 돼?” 식탁에 앉자마자 책부터 폈다.',
      '창문 너머 웃음소리에 연필을 놨다. 친구한테 전화로 설명한 뒤에야 생각이 정리됐단다.',
    )
  }
  if (t.order && s.lastPlan?.subject === p.subject) {
    fit += 0.09
    story = tell(
      '지난달과 같은 시간. 정해 둔 장수보다 두 장 더 풀었다.',
      '다음 진도에 작은 표시를 했다. 책을 펴면 바로 시작할 수 있어서 좋다고 했다.',
      '“오늘은 여기까지만 해도 돼.” 달력에 비워 둔 칸이 하나씩 채워졌다.',
      '지난달 남은 한 줄을 먼저 지웠다. 빈칸 없이 이어지는 계획표가 마음에 든단다.',
      '조금 지루해질 만도 한데 오히려 속도가 붙었다. 순서를 아니까 마음이 놓인단다.',
    )
  }
  if (!t.order && s.lastPlan?.subject !== p.subject) {
    fit += 0.09
    story = tell(
      '새 과목에 흥미가 붙었다. 시간 가는 줄 몰랐다.',
      '새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.',
      '이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.',
      '“이건 좀 더 해 봐도 돼?” 처음 보는 문제에서 좀처럼 손을 못 뗐다.',
    )
  }
  if (!t.order && p.pace === 2) {
    fit -= 0.06
    drain += 2
    story = tell(
      '하고 싶은 건 많은데 뒤로 갈수록 시선이 시계로 갔다.',
      '마지막 한 장을 남기고 책상 정리에 손이 갔다. 한꺼번에 너무 많이 펼쳤단다.',
      '정해진 분량을 끝내자마자 자리에서 일어났다. 아까 궁금해하던 건 잊어버렸단다.',
    )
  }
  if (t.sensitive && p.pace === 2) drain += 3
  if (t.detail && p.subject === 1) fit += 0.03
  if (s.피로 >= 64 || s.스트레스 >= 70)
    story = tell(
      '세 번 읽고도 같은 줄이다. “나 오늘은 여기까지만 할래.”',
      '눈을 비비는 동안 연필이 바닥에 굴러떨어졌다. 고개를 숙인 채 가만히 있었다.',
      '가방을 멘 채로 소파에 주저앉았다. 내일 들고 갈 책은 나중에 챙기겠다고 했다.',
    )
  return { fit, drain, story }
}
function planPreview(s, p = s.plan) {
  let b = budget(s, p),
    t = s.temper,
    style = learningStyle(s, p),
    honor = p.hobby === s.wish,
    defer = p.intent === 2 && !honor
  let missed = s.pledge?.turn === s.turn && !honor
  const fatigue = b.fatigue + style.drain
  const pressure =
    20 +
    year(s) * 2 +
    (year(s) >= 9 && [8, 9, 10, 11].includes(month(s)) ? 19 : 0) +
    (t.sensitive ? 6 : 0)
  const tension = Math.round(
    (pressure - s.스트레스) * 0.16 +
      (s.부부 >= 78 ? -1 : s.부부 < 40 ? 2 : 0) +
      (s.피로 + fatigue >= 64 ? 4 : s.피로 + fatigue < 20 ? -1 : 0) +
      (s.예민 > 63 ? 3 : 0) +
      (p.pace === 2 && p.lesson !== 5 ? 3 : 0) +
      (honor ? -3 : defer ? 0 : 1) +
      (missed ? 6 : 0),
  )
  const spirit = Math.round(
    (59 - s.열정) * 0.065 +
      (honor ? 3 : defer ? 0 : -1) +
      (p.subject === s.affinity && p.lesson !== 5 ? 1 : 0) +
      (style.fit > 1.08 ? 1 : 0) -
      (s.스트레스 > 60 ? 3 : 0) -
      (missed ? 7 : 0),
  )
  return { ...b, style, honor, defer, missed, fatigue, tension, spirit }
}
function estimateTired(s, b, p = s.plan) {
  const after = limit(s.피로 + b.fatigue)
  return limit(after - (p.hobby === 3 ? 3 : 0)) - s.피로
}
// 월초 통장부터 실제 결산까지. 부업·사건·이사비는 이미 반영된 현금이고
// 두 급여와 월 고정비만 월말에 정산한다. 지난달의 수입을 다시 더하지 않는다.
function monthlyCash(s, b = budget(s)) {
  const gig = s.actions.find((a) => a.key === 'overtime')
  const paid = gig ? gigs[gig.job ?? 0].pay : 0
  const start = s.openingCash ?? s.현금 - paid
  const other = s.현금 - start - paid
  const housing = b.housing + b.repay + b.interest
  const tuition = b.paid + b.repeat
  const rides = b.rides + b.hobby[1]
  const change = s.현금 - start + b.net
  return { start, paid, other, housing, tuition, rides, change, end: s.현금 + b.net }
}
function settlePlan(s) {
  const p = s.plan,
    b = planPreview(s),
    y = year(s),
    k = skills[p.subject],
    t = s.temper
  if (b.blocked) return null
  const before = s[k],
    care = s.partner.label === '아이와 대화'
  const flow = monthlyCash(s, b)
  adjust(s, '현금', b.net)
  s.debt -= b.repay
  s.costs.학비 += b.paid + b.repeat
  s.costs.이동 += b.rides
  s.costs.여가 += b.hobby[1]
  adjust(s, '체력', b.energy)
  adjust(s, '배우자', b.partnerEnergy)
  s.spouse.streak = b.shared > 10 ? s.spouse.streak + 1 : 0
  adjust(
    s,
    '예민',
    Math.round(
      (18 - s.예민) * 0.14 + (s.체력 < 32 ? 6 : -2) + (s.배우자 < 32 ? 4 : 0) + (s.현금 < 80 ? 3 : 0),
    ),
  )
  adjust(s, '피로', b.fatigue)
  adjust(s, '스트레스', b.tension - (care ? 2 : 0))
  adjust(s, '열정', b.spirit)
  adjust(
    s,
    '신뢰',
    (53 - s.신뢰) * 0.047 +
      (b.honor ? 1.5 : b.missed ? -6 : care ? 0.1 : year(s) >= 4 ? -0.7 : -0.2) -
      (s.체력 < 30 && s.예민 > 60 ? 1 : 0),
  )
  adjust(
    s,
    '부부',
    (58 - s.부부) * 0.048 +
      (s.예민 > 56 || s.배우자 < 25 ? -3 : b.shared > 12 ? -2 : b.honor && b.shared <= 10 ? 0.55 : 0),
  )
  if (b.transport.split && s.체력 >= 40 && s.배우자 >= 40) adjust(s, '부부', 1.7)
  if (b.missed) s.broken++
  const routine =
    (s.lastPlan?.subject === p.subject ||
      s.history.at(-3)?.subject === p.subject ||
      s.history.at(-5)?.subject === p.subject) &&
    p.lesson !== 5 &&
    p.pace === 1
  const diligent = (routine || p.hobby === 6 || p.hobby === 5) && s.피로 < 66
  adjust(
    s,
    '성실',
    ((t.order ? 52 : 48) - s.성실) * 0.032 +
      (diligent ? 0.65 : 0) +
      (p.pace === 2 && s.피로 > 58 ? -1 : 0) +
      (s.열정 < 24 ? -1 : 0),
  )
  adjust(
    s,
    '다른신뢰',
    (57 - s.다른신뢰) * 0.028 +
      (care || s.partner.label === '저녁·돌봄' ? 1 : s.배우자 < 25 ? -2 : s.partner.money ? -0.65 : 0),
  )
  if (s.부부 >= 78 && s.스트레스 < 40) adjust(s, '집중', 0.4)
  adjust(s, '집중', (54 - s.집중) * 0.04 - (s.스트레스 > 58 ? 0.8 : 0))
  adjust(s, '자율', (52 - s.자율) * 0.04)
  if (s.부부 < 42 && s.예민 > 45) adjust(s, '신뢰', -1)
  if (b.honor) s.pledges++
  checkMagnet(s, b)
  if (b.defer && !b.missed) s.pledge = { kind: s.wish, turn: s.turn + 1 }
  else s.pledge = null
  const practice = [0, 5, 4, 5, 0, 5, 1, 3][p.hobby]
  if (p.hobby) {
    adjust(s, skills[practice], 0.31)
    if (p.hobby === 1) adjust(s, '친구', 4)
    if (p.hobby === 3) adjust(s, '피로', -3)
    if (p.hobby === 7) adjust(s, '부부', 3)
    if (p.hobby === 6) s.review++
  }
  const focus = limit(
    0.46 +
      s.성실 * 0.002 +
      s.열정 * 0.004 +
      s.집중 * 0.002 +
      Math.min(s.자율, 75) * 0.002 -
      Math.max(0, s.피로 - 35) * 0.006 -
      Math.max(0, s.스트레스 - 42) * 0.005,
    0.28,
    1.18,
  )
  // 아이가 내린 작은 결정은 학습량 일부만 바꾼다.
  const initiative =
    roll(s, 'initiative') < 0.04 + Math.max(0, 38 - s.신뢰) * 0.004 + (s.스트레스 > 78 ? 0.13 : 0)
  if (initiative && p.lesson !== 5) {
    if (s.피로 > 55) {
      adjust(s, '피로', -6)
      b.style.story = '계획보다 한 시간 일찍 책을 덮었다. “내일 다시 할게.”'
    } else {
      adjust(s, skills[s.affinity], 0.38)
      b.style.story = '진도표를 접고 좋아하는 ' + skills[s.affinity] + ' 문제부터 풀었다.'
    }
  }
  const growth =
    0.82 *
    (initiative ? 0.72 : 1) *
    b.lesson.gain *
    b.pace *
    b.style.fit *
    focus *
    (s[k] < 65 ? s.aptitude : 1) *
    (p.subject === s.affinity ? 1.14 : 1) *
    (s.flags.missed === s.turn && s.flags.missedLesson === p.lesson ? 0.72 : 1)
  const independent = y === 10 && monthInSchool(s) < 10 ? [0, 0.035, 0.057, 0.07][s.repeatMode] : 0
  skills.forEach((sub, i) => {
    const base = y === 10 ? 0.075 : 0.128
    adjust(
      s,
      sub,
      (base + independent + (i === p.subject ? growth : 0)) *
        (s[sub] > 90 ? 0.38 : s[sub] > 75 ? 0.74 : 1),
    )
  })
  if (p.lesson === 0 && p.pace === 1) adjust(s, '자율', 0.55)
  if (p.lesson === 4) adjust(s, '친구', 2)
  if (b.margin < 5) adjust(s, '집중', -2)
  if (p.hobby === 0 && b.margin > 20) adjust(s, '집중', 0.5)
  if (y >= 7 && p.hobby === 6) s.examPractice += 0.25
  if (y >= 7 && p.hobby === 2) s.portfolio += 0.12
  if (p.lesson !== 5)
    s.interests[p.subject === 1 ? 1 : p.subject === 4 ? 2 : p.subject === 5 ? 3 : 0] += 0.28
  s.history.push({
    turn: s.turn,
    lesson: p.lesson,
    hobby: p.hobby,
    subject: p.subject,
    net: b.net,
    cash: flow.end,
    change: flow.change,
    tuition: flow.tuition,
    hours: b.childHours,
    travel: b.school + b.travel,
    driver: b.travel ? p.drive : -1,
    withMe: b.transport.ridesWithMe,
    actions: s.actions.map((a) => a.key),
    agreed: s.flags.acceptedOffer === s.turn,
  })
  const title = b.lesson.name + ' · ' + k + ' +' + round(s[k] - before)
  let message = b.style.story
  if (b.missed) message = '“미루자고 한 게 두 번째잖아.” ' + message
  else if (b.honor && s.lastPlan?.intent === 2) message = '“진짜 기억했네.” ' + message
  if (b.transport.ridesWithMe && s.신뢰 > 66 && roll(s, 'backseat') < 0.45) {
    message = '돌아오는 차에서 말문이 열렸다. ' + message
    adjust(s, '신뢰', 2)
  }
  // 취미 뒤의 회복, 귀가 중 대화까지 마친 월말 상태를 남긴다.
  s.record.push({
    turn: s.turn,
    trust: s.신뢰,
    other: s.다른신뢰,
    stress: s.스트레스,
    diligence: s.성실,
    drive: s.열정,
    bond: s.부부,
    tired: s.피로,
  })
  note(s, title, message, b.lesson.place, b.missed || [11, 47, 83, 107].includes(s.turn))
  s.lastPlan = { ...p }
  s.plan.intent = 0
  return {
    title,
    message,
    location: b.lesson.place,
    net: b.net,
    travel: b.travel + b.school,
    delta: round(s[k] - before),
    honor: b.honor,
  }
}
function relocation(s, index, loan = false) {
  const from = towns[s.area],
    to = towns[index],
    cost = nearby(s.area, index) ? 180 : 260
  const balance = s.현금 + s.보증금 - to[1] - cost
  const room = Math.min(2400 - s.debt, Math.floor(to[1] * 0.65) - s.debt)
  const draw = loan ? Math.max(0, Math.min(room, 200 - balance)) : 0
  return {
    index,
    cost,
    draw,
    after: balance + draw,
    interest: Math.ceil((s.debt + draw) * 0.004),
    debt: s.debt + draw,
    eligible: from !== to && balance + draw >= 0 && s.flags.moved !== s.turn,
  }
}
function relocate(s, index, loan) {
  const q = relocation(s, index, loan)
  if (!q.eligible) return false
  s.flags.moved = s.turn
  s.debt = q.debt
  s.현금 = q.after
  s.area = index
  s.보증금 = towns[index][1]
  afterRelocation(s, index)
  adjust(s, '친구', -9)
  adjust(s, '피로', 6)
  adjust(s, '배우자', -8)
  note(
    s,
    towns[index][0] + '의 첫날',
    '이사비 ' + q.cost + '만 원. 전학과 배정은 주소만으로 결정되지 않는다.',
    16,
    true,
  )
  if (!s.seen.moved && !s.due.some((item) => item.id === 'moved')) queueKey(s, 'moved', 1)
  else s.flags.unpack = s.turn + 1
  return true
}
