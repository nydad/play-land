"use strict";
const $ = (id) => document.getElementById(id),
  app = $("app"),
  grades = [
    "초3",
    "초4",
    "초5",
    "초6",
    "중1",
    "중2",
    "중3",
    "고1",
    "고2",
    "고3",
    "재수",
  ];
const areas = ["솔빛동", "대한티동", "목솔동", "정원동", "범솔동"],
  rents = [90, 165, 135, 125, 110],
  deposits = [1000, 3000, 2200, 2000, 1700];
const lessons = ["학교·EBS", "동네 학원", "방문 과외", "현장 강의"],
  prices = [3, 32, 45, 52],
  skills = ["언어", "수리", "영어", "탐구", "표현"],
  roles = ["저녁 식사", "야간 부업", "직접 픽업", "먼저 쉬기"];
const routes = [65, 12, 20, 28, 24];
const schoolPairs = [
  ["솔샘고", "하늘담고"],
  ["휘온고", "중담고"],
  ["목솔고", "강솔고"],
  ["정원빛고", "분하고"],
  ["범솔고", "달구고"],
];
let family = { girl: 1, mom: 0, job: 1 },
  state = null,
  scene = "home",
  tick = 0,
  interval,
  handlers = [],
  practice = false;
const key = "road-univ-v1";
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    document.querySelector("footer").textContent =
      "저장 공간을 사용할 수 없어요. 창을 닫으면 진행 상황이 사라집니다.";
  }
}
function load() {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function btn(label, fn, css = "", disabled = false) {
  return (
    '<button class="' +
    css +
    '" data-id="' +
    (handlers.push(fn) - 1) +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    label +
    "</button>"
  );
}
app.onclick = (e) => {
  const target = e.target.closest("button");
  if (target && !target.disabled) handlers[target.dataset.id]?.();
};
function startView(mode = "home") {
  clearInterval(interval);
  handlers = [];
  scene = mode;
  draw(tick);
  $("date").textContent = practice
    ? "현강 접수 연습"
    : state
      ? grades[state.year] + "　" + month() + "월　·　" + state.현금 + "만 원"
      : "새 가족";
  window.scrollTo(0, 0);
}
function panel(tag, title, body, actions = "") {
  app.innerHTML =
    '<section class="box"><div class="tag">' +
    tag +
    "</div><h1>" +
    title +
    "</h1>" +
    body +
    '<div class="buttons">' +
    actions +
    "</div></section>";
}
function home() {
  practice = false;
  state = null;
  startView();
  const choice = (field, names) =>
    '<div class="row">' +
    names
      .map((n, i) =>
        btn(
          n,
          () => {
            family[field] = i;
            home();
          },
          family[field] === i ? "on" : "",
        ),
      )
      .join("") +
    "</div>";
  const old = load();
  panel(
    "NEW GAME　/　봄의 첫날",
    "우리 집의 열 번의 봄",
    '<p class="speech">“' +
      (family.mom ? "엄마" : "아빠") +
      ', 나 토요일에 뭐 있는지 기억하지?”</p><div class="grid"><div><h2>내가 키울 아이</h2>' +
      choice("girl", ["아들", "딸"]) +
      "</div><div><h2>내 역할</h2>" +
      choice("mom", ["아빠", "엄마"]) +
      "</div></div><p></p>가구 월수입 · 시작 현금 (만 원)" +
      choice("job", [
        "외벌이 390 · 950",
        "맞벌이 530 · 2,600",
        "자영업 640±120 · 3,200",
      ]) +
      "<p></p>",
    (old
      ? btn(
          "이어하기　" +
            grades[old.year] +
            " " +
            (((old.m + 2) % 12) + 1) +
            "월",
          () => {
            state = old;
            family = { ...old.family };
            resume();
          },
          "mint",
        )
      : "") +
      btn(
        "초등학교 3학년 시작",
        () => {
          if (!old || confirm("기존 저장을 새 가족으로 바꿀까요?")) newFamily();
        },
        "gold",
      ) +
      btn("미니게임 연습　·　현강 광클", () => {
        practice = true;
        rush();
      }),
  );
}
function newFamily() {
  const seed = Math.floor(Math.random() * 4294967296);
  state = {
    family: { ...family },
    seed,
    year: 0,
    m: 0,
    phase: "story",
    commute: 0,
    chores: 0,
    club: false,
    현금: [950, 2600, 3200][family.job],
    체력: 84,
    기분: 78,
    부부: 76,
    신뢰: 72,
    area: 0,
    subject: 1,
    lesson: 0,
    role: 0,
    pass: false,
    log: [],
    record: [],
    school: "",
    memory: "",
    offers: [],
    sat: [],
    marks: [],
    debt: 0,
  };
  state.iq = Math.round(100 + 30 * (rand(1) - rand(2)));
  skills.forEach((n, i) => (state[n] = 18 + Math.floor(rand(i + 5) * 14)));
  state.talent = Math.floor(rand(15) * 5);
  resume();
}
function rand(n) {
  let x = Math.imul(
    state.seed ^ ((state.year * 12 + state.m) * 431 + n),
    1597334677,
  );
  x = Math.imul(x ^ (x >>> 16), 2246822519);
  return ((x ^ (x >>> 13)) >>> 0) / 4294967296;
}
function month() {
  return ((state.m + 2) % 12) + 1;
}
function change(k, v) {
  state[k] += v;
  if (k !== "현금") state[k] = Math.max(0, Math.min(100, state[k]));
}
function effects(str) {
  for (const [, n, v] of str.matchAll(/([가-힣]+)([+-]\d+)/g)) change(n, +v);
}
function log(s) {
  state.log.unshift(grades[state.year] + " " + month() + "월　" + s);
  state.log = state.log.slice(0, 12);
}
function go(p) {
  state.phase = p;
  resume();
}
function resume() {
  save();
  ({
    story,
    plan,
    rush,
    apply,
    results,
    regular,
    ending,
    school,
    conflict,
    report,
    rubric,
    notice,
    semester,
    interview,
    retake,
  })[state.phase]();
}
function story() {
  const s = state,
    m = month();
  const e = stories.find((r) => r[0] === grades[s.year] && +r[1] === m);
  if (!e) return afterStory();
  startView();
  function pick(i) {
    if (s.year === 7 && m === 6) s.experiment = i === 4 ? "control" : "explain";
    effects(e[i + 1]);
    log(e[2] + " · " + e[i] + "　" + e[i + 1]);
    if (!s.year && m === 3)
      s.memory =
        i === 4
          ? "맨 앞줄에서 찍어 준 합창 사진"
          : "야근을 마치고 함께 본 합창 영상";
    afterStory();
  }
  panel(
    "가족 달력　 /　" + grades[s.year],
    e[2],
    '<p class="speech">' + e[3] + "</p>" + stats(),
    [4, 6]
      .map((i) =>
        btn(e[i] + "　<small>" + e[i + 1] + "</small>", () => pick(i)),
      )
      .join(""),
  );
}
function afterStory() {
  let s = state,
    m = month();
  if (s.year === 6 && m === 1) return go("school");
  if (s.year === 7 && m === 6) return go("rubric");
  if (
    s.year >= 7 &&
    s.year <= 9 &&
    [8, 1].includes(m) &&
    !(s.year === 9 && m === 1)
  )
    return go("semester");
  if (s.year >= 9 && m === 9) return go("apply");
  if (s.year >= 9 && m === 11 && s.picks.some((i) => i % 2))
    return go("interview");
  if (s.year >= 9 && m === 12) return go("results");
  if (s.year >= 9 && m === 1 && !s.offers.length) return go("regular");
  if (s.year >= 9 && m === 2) return go("ending");
  if ((s.year === 10 && m === 8) || (s.year === 8 && m === 12))
    return go("rush");
  if ((s.부부 < 45 || s.chores >= 4) && s.m % 3 === 0) return go("conflict");
  if ([4, 7, 10, 1].includes(m) && rand(321) < 0.2) return go("notice");
  go("plan");
}
function rubric() {
  startView();
  function score(n) {
    state.mark = 72 + n * 2;
    log("실험 " + n + "/10 · 학기 " + state.mark + "점");
    go("plan");
  }
  panel(
    "통합과학　 /　실험 20%",
    "그래프에 빠진 두 가지",
    "<p>같은 양의 물과 같은 컵을 썼다. 뚜껑을 연 순간도 설명했다. 그런데 그래프 양쪽에는 숫자만 있다. 1분 남았다.</p><p>조건 3 + 기록 3 + 해석 4점. 중간 88·기말 92가 각각 30%, 발표 9/10이 20%다.</p>",
    btn("두 축에 시간(분)과 온도(℃)를 쓴다", () => score(10)) +
      btn("그래프 선을 더 또렷하게 긋는다", () => score(8)),
  );
}
function semester() {
  const s = state,
    score = s.marks.at(-1);
  startView();
  const rank = Math.min(
    200,
    Math.max(1, Math.round((100 - score) * 3.3 + rand(180) * 16)),
  );
  const level = [20, 68, 132, 180, 200].findIndex((c) => rank <= c) + 1;
  panel(
    "학기 성적표　/　가상 수강생 200명",
    "원점수 " + score + "점, " + rank + "등",
    "<p>석차등급 " +
      level +
      "등급 · 동점자가 없는 모의 과목</p><p>1등급은 20등까지, 2등급은 68등까지입니다. 같은 원점수라도 함께 듣는 친구들의 성적에 따라 달라집니다.</p><p>" +
      (s.year === 7 && month() === 8
        ? "통합과학 실험이 학기 점수에 반영됐습니다."
        : "이 학기의 대표 과목 모의 점수가 기록됩니다.") +
      "</p>",
    btn(
      month() === 8 ? "8월 현강 접수 확인" : "방학 계획 짜기",
      () => go(month() === 8 ? "rush" : "plan"),
      "gold",
    ),
  );
}
function notice() {
  const s = state;
  startView();
  const options = [
    [
      "차량 점검일",
      "학원 셔틀을 운행하지 않는 날이다. 두 사람 모두 마감이 겹친다.",
      "반차를 쓴다",
      "현금-8 체력-3 신뢰+3",
      "동네 친구 부모와 교대",
      "부부+3 체력-7",
    ],
    [
      "겨울옷이 작아졌다",
      "지난해 산 옷이 손목 위로 올라간다.",
      "새 옷을 같이 고른다",
      "현금-14 기분+5",
      "사촌에게 물려받는다",
      "현금-2 체력-4",
    ],
    [
      "갑작스러운 야근",
      "이번만 남아 달라는 메시지. 오늘은 세 식구가 같이 먹기로 한 날이다.",
      "일을 맡는다",
      "현금+16 신뢰-4 부부-3",
      "약속을 지킨다",
      "신뢰+4 부부+3",
    ],
    [
      "수도 요금 고지서",
      "집을 비운 날도 수도 계량기가 돌았다. 수리 기사 방문 시간은 딱 한낮이다.",
      "출장 수리 예약",
      "현금-19 체력-2",
      "직접 관리실에 문의",
      "현금-6 체력-8",
    ],
  ][Math.floor(rand(322) * 4)];
  function choose(i) {
    effects(options[i + 1]);
    log(options[0] + " · " + options[i + 1]);
    go("plan");
  }
  panel(
    "이번 달의 변수",
    options[0],
    "<p>" + options[1] + "</p>",
    [2, 4]
      .map((i) => btn(options[i] + "　" + options[i + 1], () => choose(i)))
      .join(""),
  );
}
function school() {
  startView();
  const s = state,
    local = schoolPairs[s.area];
  const seoul = s.area < 3;
  const all = seoul ? schoolPairs.slice(0, 3).flat() : local;
  const select = (id, list, second) =>
    '<select id="' +
    id +
    '">' +
    list
      .map(
        (n, i) =>
          "<option " + (i === second ? "selected" : "") + ">" + n + "</option>",
      )
      .join("") +
    "</select>";
  const choices = (list, i) =>
    '<div class="row">' +
    select("first" + i, list, 0) +
    select("second" + i, list, 1) +
    "</div>";
  function submit() {
    const pair = (i) => [$("first" + i).value, $("second" + i).value];
    const p = seoul ? [pair(1), pair(2)] : [pair(2)];
    if (p.some(([a, b]) => a === b)) {
      $("warning").textContent =
        "같은 단계 안에서는 서로 다른 두 학교를 골라 주세요.";
      return;
    }
    const stage = p.findIndex((_, i) => rand(30 + i) < (i === 0 ? 0.36 : 0.58));
    s.school =
      stage < 0
        ? local[Math.floor(rand(32) * 2)]
        : p[stage][rand(33) > 0.7 ? 1 : 0];
    s.commute = local.includes(s.school)
      ? s.school === local[0]
        ? 12
        : 28
      : 48;
    s.club = schoolPairs.some((pair) => pair[1] === s.school);
    log("배정 · " + s.school + " / " + s.commute + "분");
    s.phase = "plan";
    save();
    startView();
    panel(
      "학교 배정 결과",
      s.school,
      "<p>" +
        (seoul
          ? stage < 0
            ? "3단계 통학권"
            : stage + 1 + "단계"
          : "지역 모의 배정") +
        " · 편도 " +
        s.commute +
        "분</p><p>" +
        (s.club
          ? "탐구 동아리 개설 · 탐구 학습 보너스"
          : "교내 독서 프로그램 · 언어 학습 보너스") +
        "</p>",
      btn("등굣길 확인", plan, "gold"),
    );
  }
  panel(
    "중3　 /　" + areas[s.area],
    "학교 지망 순서 정하기",
    "<p>" +
      (seoul
        ? "서울 후기 일반고를 본뜬 축약판입니다. 각 단계에서 서로 다른 두 곳을 씁니다. 다른 단계에서 같은 학교를 다시 써도 됩니다. 미배정 시 통학권 추첨입니다."
        : "두 학교의 희망 순위를 제출하는 가상 지역 규칙입니다.") +
      " 당첨률은 게임 설정입니다.</p><p>동네 " +
      local[0] +
      "는 도보 12분, " +
      local[1] +
      "는 탐구 동아리와 버스 28분. 다른 지역은 48분입니다.</p>" +
      (seoul ? "1단계 · 전역" + choices(all, 1) + "<br>2단계 · " : "") +
      "거주지" +
      choices(local, 2) +
      '<p id="warning"></p>',
    btn("한 번에 제출", submit, "gold"),
  );
}
function conflict() {
  startView();
  function settle(a) {
    state.chores = 0;
    effects(a);
    log("부부 회의 · " + a);
    go("plan");
  }
  panel(
    "늦은 저녁",
    "“나는 매번 회의 중에 나왔어.”",
    "<p>배우자가 휴대폰의 지난달 픽업 기록을 보여 준다. 다음 주부터 누가 갈까?</p>",
    btn("내가 당번을 더 맡는다　체력 −12", () => settle("체력-12 부부+20")) +
      btn("셔틀을 함께 알아본다　현금 −15만", () => settle("현금-15 부부+15")),
  );
}
function stats() {
  const s = state;
  return (
    '<div class="stats">' +
    [...skills, "기분", "신뢰", "체력", "부부"]
      .map(
        (k) =>
          "<div>" +
          k +
          " " +
          Math.round(s[k]) +
          '<span><i style="width:' +
          s[k] +
          '%"></i></span></div>',
      )
      .join("") +
    "<div>IQ " +
    s.iq +
    "</div></div><p></p>"
  );
}
function budget() {
  const s = state,
    j = family.job,
    fee = prices[s.lesson],
    ride = s.lesson === 3 ? 4 : s.lesson === 1 ? 2 : 0;
  const salary = [390, 530, 640 + Math.round(rand(38) * 240 - 120)][j];
  const living =
      [258, 368, 460][j] +
      (s.year >= 10
        ? 25 + (s.m < 10 ? s.repeatFee : 0)
        : s.year >= 7
          ? 25
          : s.year >= 4
            ? 12
            : 0),
    extra = s.role === 1 ? 35 : 0,
    cost = ride ? Math.ceil(routes[s.area] / 5) + (s.role === 2 ? 0 : 10) : 0;
  return {
    salary,
    living,
    extra,
    fee,
    cost,
    ride,
    net: salary + extra - living - rents[s.area] - fee - cost,
  };
}
function plan() {
  const s = state,
    b = budget();
  startView(s.lesson === 2 ? "tutor" : s.role === 2 ? "road" : "home");
  function select(k, title, list) {
    return (
      "<label>" +
      title +
      '<select id="' +
      k +
      '">' +
      list
        .map(
          (n, i) =>
            '<option value="' +
            i +
            '" ' +
            (s[k] === i ? "selected" : "") +
            ">" +
            n +
            "</option>",
        )
        .join("") +
      "</select></label>"
    );
  }
  const warn =
    s.체력 < 30
      ? "체력이 바닥이다. 말이 날카로워진다."
      : s.기분 < 35
        ? "“이번 달은 좀 쉴 수 없어요?”"
        : s.신뢰 < 45
          ? "아이가 오답 노트를 덮는다."
          : "“오늘은 " + skills[s.talent] + " 공부도 해 볼까?”";
  app.innerHTML =
    '<section class="box">' +
    stats() +
    '<div class="speech">' +
    warn +
    '</div></section><div class="grid"><section class="box"><div class="tag">' +
    areas[s.area] +
    "　/　" +
    (s.school ? s.school + " · " + s.commute + "분" : grades[s.year]) +
    "</div>" +
    select("subject", "집중", skills) +
    select(
      "lesson",
      "수업",
      lessons
        .slice(0, s.pass ? 4 : 3)
        .map((v, i) => v + " · " + prices[i] + "만"),
    ) +
    select("role", family.mom ? "엄마" : "아빠", roles) +
    '<div class="row">' +
    btn("한 달 진행", () => advance(false), "gold") +
    btn("다음 사건까지", () => advance(true), "mint") +
    '</div></section><section class="box"><h2>이번 달　<b>' +
    (b.net >= 0 ? "+" : "") +
    b.net +
    "만 원</b></h2>수입 " +
    b.salary +
    " + 부업 " +
    b.extra +
    " − 생활 " +
    b.living +
    "<br>주거 " +
    rents[s.area] +
    " · 수업 " +
    b.fee +
    " · 이동 " +
    b.cost +
    "<br><small>보증금 " +
    deposits[s.area] +
    "만 · 학원 편도 " +
    routes[s.area] +
    "분 · " +
    (b.ride
      ? s.role === 2
        ? "직접 픽업"
        : "셔틀·배우자 분담"
      : "정기 이동 없음") +
    '</small><p></p><div class="row">' +
    btn("이사 알아보기", move) +
    btn("저장 후 처음으로", home) +
    '</div></section></div><section class="box"><b>가족 일지</b><p>' +
    s.log.slice(0, 2).join("<br>") +
    "</p><details><summary>지난 기록과 규칙</summary>" +
    s.log.slice(2).join("<br>") +
    "<p>월말에 모든 기초가 자라고 선택 과목은 추가로 오른다. 수업비와 소득은 만 원 단위의 가상 금액이다. 현금이 음수면 적자로 기록한다. 자동 진행은 중요한 달과 적자, 피로 앞에서 멈춘다. 저장은 이 브라우저에만 남는다.</p></details></section>";
  for (const k of ["subject", "lesson", "role"])
    $(k).onchange = (e) => {
      s[k] = +e.target.value;
      save();
      plan();
    };
}
function move() {
  startView();
  const s = state;
  panel(
    "계약 갱신　/　가상 금액",
    "어느 동네로 갈까?",
    "<p>기존 보증금은 돌려받고 새 보증금과 이사비 180만 원을 낸다. 이미 배정된 고교는 유지한다. 현금 " +
      s.현금 +
      "만 원.</p>",
    areas
      .map((n, i) => {
        const balance = s.현금 + deposits[s.area] - deposits[i] - 180;
        return btn(
          n +
            "　월 " +
            rents[i] +
            " · 이동 " +
            routes[i] +
            "분 · " +
            (i === s.area ? "현재 집" : "이사 후 " + balance + "만"),
          () => {
            s.현금 = balance;
            s.area = i;
            if (s.school)
              s.commute = schoolPairs[i].includes(s.school)
                ? s.club
                  ? 28
                  : 12
                : 48;
            change("기분", -5);
            log(n + " 이사 · 친구와 작별");
            go("plan");
          },
          "",
          i === s.area || balance < 0,
        );
      })
      .join("") + btn("계약 유지", plan, "mint"),
  );
}
function advance(auto) {
  const s = state;
  do {
    const b = budget(),
      k = skills[s.subject],
      rest = s.role === 3,
      previous = s[k];
    if (s.현금 + b.net < 0 && s.lesson > 0) {
      alert("수업료가 부족해요. 학교·EBS 과정으로 바꾸거나 부업을 선택하세요.");
      return plan();
    }
    change("현금", b.net);
    change(
      "체력",
      [3, -10, -6, 14][s.role] -
        (s.role === 2 && b.ride ? Math.floor(routes[s.area] / 10) : 0),
    );
    s.chores =
      b.ride && s.role === 1 ? s.chores + 1 : Math.max(0, s.chores - 1);
    change(
      "기분",
      [3, 0, -1, -3][s.lesson] + (rest ? 4 : 0) + (s.role === 0 ? 2 : 0),
    );
    change(
      "부부",
      s.체력 < 25
        ? -7
        : b.ride && s.role === 1
          ? -5
          : s.role === 2 || s.role === 0
            ? 2
            : 0,
    );
    change("신뢰", s.role === 0 ? 2 : s.체력 < 30 ? -3 : 0);
    const guidance = s.year === 10 && s.m < 10 && s.repeatFee > 0;
    if (guidance) change("기분", -2);
    const growth =
      (guidance ? 0.3 : 0) +
      [0.65, 1.25, 1.65, 1.85][s.lesson] *
        (s.기분 < 35 ? 0.45 : s.신뢰 < 40 ? 0.8 : 1) *
        (1 + (s.iq - 100) / 500) *
        (s.talent === s.subject ? 1.2 : 1) *
        (s.year >= 7 && (s.club ? 3 : 0) === s.subject ? 1.15 : 1) *
        (s.commute > 40 ? 0.94 : 1);
    skills.forEach((x) => change(x, 0.21 + (x === k ? growth : 0)));
    log(
      lessons[s.lesson] +
        " · " +
        k +
        " +" +
        (s[k] - previous).toFixed(1) +
        " · " +
        b.net +
        "만" +
        (s.체력 < 25 ? " · 예민해져 말다툼" : ""),
    );
    if (s.year >= 7 && s.year < 10 && [7, 12].includes(month()))
      s.marks.push(
        s.year === 7 && month() === 7 ? s.mark : Math.round(average()),
      );
    const showTutor = s.lesson === 2 && !s.tutored;
    if (++s.m === 12) {
      s.m = 0;
      s.year++;
      s.pass = false;
      if (s.lesson === 3) s.lesson = 0;
    }
    if (showTutor) {
      s.tutored = true;
      return go("report");
    }
  } while (
    auto &&
    ![0, 3, 6, 9].includes(s.m) &&
    !(s.year >= 7 && s.m === 10) &&
    !([4, 7, 10, 1].includes(month()) && rand(321) < 0.2) &&
    !(s.year === 6 && s.m === 10) &&
    !(s.year >= 7 && s.m === 5) &&
    !(s.year >= 9 && s.m >= 5) &&
    s.체력 > 28 &&
    s.기분 > 35 &&
    s.부부 >= 45 &&
    budget().net >= 0
  );
  go("story");
}
function report() {
  startView("tutor");
  panel(
    "첫 과외　/　거실",
    "“맞았는데, 왜 3으로 나눴을까?”",
    "<p>아이가 연필을 굴린다. 문고리를 잡자 종이에 조그만 상자 세 개가 그려진다.</p>",
    btn("문 밖에서 기다린다　신뢰 +5", () => {
      change("신뢰", 5);
      go("story");
    }) +
      btn("끝나고 풀이를 다시 듣는다　표현 +3", () => {
        change("표현", 3);
        go("story");
      }),
  );
}
function rush() {
  startView("rush");
  panel(
    "SPECIAL　 /　접수 3초 전",
    "수학 오답반, 오늘 밤 열 시",
    '<p>목표는 <b>토요일 오전 오답반</b>. 오픈 후 알맞은 반을 고르고 신청과 확정을 차례로 누르세요. 4초 뒤 마감되면 대기표를 받습니다. 연타해도 한 번만 접수돼요.</p><p class="sub">게임 속 가상 접수입니다. 시간 제한 없이도 같은 보상을 받을 수 있습니다.</p>',
    btn("광클 시작", () => race(false), "gold") +
      btn("시간 제한 없이 시작", () => race(true)) +
      btn(practice ? "처음으로" : "이번엔 인강으로", () => finishRush(false)),
  );
}
function race(easy) {
  startView("rush");
  const open = performance.now() + (easy ? 0 : 3000);
  let step = 0,
    done = false;
  function stepView(msg = "") {
    handlers = [];
    const remaining = 4000 + open - performance.now();
    function next() {
      if (!easy && performance.now() > open + 4000) return closeRace(false);
      step++;
      if (step === 3) return closeRace(true);
      stepView();
    }
    const wrong = () => stepView("요일과 수업명을 다시 보세요.");
    const buttons =
      step === 0
        ? btn("금요일 저녁 · 오답반", wrong) +
          btn("토요일 오전 · 오답반", next) +
          btn("토요일 오전 · 개념반", wrong)
        : btn(step === 1 ? "수강 신청" : "접수 확정", next, "gold");
    panel(
      "토요일 오전 오답반　 /　" + (step + 1) + "단계",
      '<span id="clock">' +
        (easy ? "OPEN" : Math.max(0, remaining / 1000).toFixed(2)) +
        "</span>",
      "<p>" + msg + "</p>",
      buttons,
    );
  }
  function closeRace(ok) {
    if (done) return;
    done = true;
    startView("rush");
    const wait = 1 + Math.floor((practice ? Math.random() : rand(70)) * 8);
    panel(
      "접수 결과",
      ok ? "접수 성공!" : "마감 · 대기 " + wait + "번",
      "<p>" +
        (ok
          ? "토요일 수업은 월 52만 원. 직접 픽업할지 셔틀을 쓸지 정해 주세요."
          : wait <= 4
            ? "다음 날 취소 문자가 왔다. 오늘까지 등록할 수 있다."
            : "이번 달은 순번이 오지 않았다. 학교 질문 시간과 인강으로 바꿀 수 있다.") +
        "</p>",
      (ok || wait <= 4
        ? btn("현강 등록", () => finishRush(true), "gold")
        : "") +
        btn("학교·EBS로", () => finishRush(false)) +
        (practice ? btn("다시 연습", rush) : ""),
    );
  }
  if (easy) return stepView();
  panel(
    "수강 신청　/　토요일 오전 오답반",
    '<span id="clock">3.00</span>',
    "<p>오픈 대기 중…</p>",
  );
  let active = false;
  interval = setInterval(() => {
    const t = performance.now() - open;
    if (t >= 4000) return closeRace(false);
    if (!active && t >= 0) {
      active = true;
      stepView();
    }
    $("clock").textContent = ((active ? 4000 - t : -t) / 1000).toFixed(2);
  }, 30);
}
function finishRush(ok) {
  if (practice) return home();
  state.pass = ok;
  state.lesson = ok ? 3 : 0;
  log(ok ? "현강 등록 · 토요일 픽업 확인" : "EBS 질문 노트");
  go("plan");
}
const universities = [
  "한울림대 통계",
  "누리샘대 환경",
  "다온빛대 국문",
  "해솔빛대 교육",
  "한결숲대 전자",
  "푸른결대 영어",
  "봄여울대 예술",
];
function average() {
  return skills.reduce((sum, k) => sum + state[k], 0) / skills.length;
}
function apply() {
  const s = state;
  startView();
  if (!s.picks) s.picks = [];
  panel(
    "수시　 /　9월",
    "붙으면 정말 갈 곳인가요?",
    "<p>가상 일반대 7개 전형 중 최대 6회. 최초·충원 합격 시 등록하지 않아도 정시 지원이 막힙니다. 비워 두어도 됩니다. 선택 " +
      s.picks.length +
      '/6</p><p class="sub">학기 기록 평균 ' +
      Math.round(transcript()) +
      " · 난도는 예상 경쟁 기준입니다. 실제 대학 환산과 다릅니다.</p>",
    universities
      .map((u, i) => {
        const picked = s.picks.includes(i);
        return btn(
          (picked ? "✓ " : "") +
            u +
            "　" +
            (i % 2 ? "종합" : "교과") +
            " " +
            (84 - i * 4) +
            (i === 0 ? " · 최저 적용" : ""),
          () => {
            s.picks = picked
              ? s.picks.filter((x) => x !== i)
              : s.picks.concat(i);
            save();
            apply();
          },
          picked ? "on" : "",
          !picked && s.picks.length >= 6,
        );
      })
      .join("") +
      btn(
        s.picks.length + "회 제출하고 진행",
        () => {
          log("수시 " + s.picks.length + "회 제출");
          go("plan");
        },
        "mint",
      ),
  );
}
function transcript() {
  return (
    state.marks.reduce((a, b) => a + b, 0) / Math.max(1, state.marks.length)
  );
}
function interview() {
  startView();
  const s = state;
  const did = s.experiment === "control";
  const right = "변인을 맞춘 뒤 다시 측정했습니다.";
  const other = "뚜껑을 열었던 순간과 한계를 발표했습니다.";
  function answer(ok) {
    s.bonus = ok ? 3 : 0;
    log(
      ok ? "면접 · 실험 과정을 직접 설명했다" : "면접 · 기억과 답변이 달랐다",
    );
    go("plan");
  }
  panel(
    "대학별 고사　 /　종합전형",
    "“그때 이상값을 어떻게 다뤘나요?”",
    "<p>고1 통합과학 수업의 단열재 실험. 면접관이 아이가 직접 했던 일을 묻는다.</p><details><summary>오래된 노트를 펼친다</summary>" +
      (did
        ? "같은 컵, 같은 양. 다시 해 보자."
        : "오차를 발표 마지막 장에 넣었다.") +
      "</details>",
    btn(right, () => answer(did)) + btn(other, () => answer(!did)),
  );
}
function retake() {
  startView();
  panel(
    "졸업 이후　 /　열한 번째 3월",
    "다시 공부할 자리를 정할까?",
    "<p>지난해 성적표와 가계 잔액은 남습니다. 관리비는 교재와 수업료 외에 3~12월 추가됩니다. 독학은 적극적으로 쉬는 시간을 챙겨야 합니다.</p>",
    [0, 60, 135, 255].map((v, i) =>
      btn(
        ["집에서 독학", "관리형 독서실", "재수종합반", "기숙 학원"][i] +
          " · 월 추가 " +
          v +
          "만",
        () => {
          state.repeatFee = v;
          log("재도전 · 고정비 +" + v);
          go("story");
        },
        "",
        i > 0 && state.현금 < v * 3,
      ),
    ),
  );
}
function results() {
  const s = state;
  startView();
  s.sat = skills
    .slice(0, 4)
    .map((k, i) =>
      Math.min(
        100,
        Math.round(s[k] + rand(i + 91) * 12 - 6 + (s.기분 - 60) * 0.15),
      ),
    );
  s.exam = s.sat.reduce((a, b) => a + b) / 4;
  s.offers = s.picks
    .filter((i) => {
      const score =
        i % 2
          ? transcript() * 0.65 + s.표현 * 0.35 + (s.bonus || 0)
          : transcript();
      return (
        score >= 84 - i * 4 + rand(110 + i) * 6 - 3 &&
        (i !== 0 || s.sat[0] + s.sat[1] >= 156)
      );
    })
    .map((i) => universities[i]);
  panel(
    "12월　 /　가상 환산점",
    "수시 발표일",
    "<p>수능 국어·수학·영어·탐구 요약 점수　" +
      s.sat.join(" / ") +
      "</p><p>학생부 모의 평균 " +
      transcript().toFixed(1) +
      " · 한울림대 게임 최저는 국어+수학 156점 이상</p><p>" +
      (s.offers.length
        ? "합격　" + s.offers.join(", ") + "<br>정시 지원이 제한됩니다."
        : "수시 합격 없음. 1월에 정시 원서를 냅니다.") +
      "</p>",
    btn(
      "가족에게 알리기",
      () => {
        log("발표 · " + (s.offers.join(", ") || "정시 준비"));
        go("plan");
      },
      "gold",
    ),
  );
}
function regular() {
  const s = state;
  startView();
  const groups = ["가", "나", "다"];
  panel(
    "정시　 /　1월",
    "군별로 한 곳씩",
    "<p>가상 환산 평균 " +
      s.exam.toFixed(1) +
      "점. 각 군의 예상 기준에서 ±4점 사이로 경쟁합니다.</p>" +
      groups
        .map(
          (n, i) =>
            "<label>" +
            n +
            '군<select id="g' +
            i +
            '"><option value="-1">지원 안 함</option>' +
            [i, i + 3]
              .map(
                (j) =>
                  '<option value="' +
                  j +
                  '">' +
                  universities[j] +
                  " · " +
                  (88 - j * 5) +
                  "</option>",
              )
              .join("") +
            "</select></label>",
        )
        .join(""),
    btn(
      "원서 확정",
      () => {
        s.offers = groups
          .map((_, i) => +$("g" + i).value)
          .filter((j) => j >= 0 && s.exam >= 88 - j * 5 + rand(j + 130) * 8 - 4)
          .map((j) => universities[j]);
        log("정시 제출 · 2월 결과 확인");
        go("plan");
      },
      "gold",
    ),
  );
}
function ending() {
  const s = state;
  startView();
  const enroll = (u) => {
    s.end = u;
    save();
    ending();
  };
  function retry() {
    Object.assign(s, {
      year: 10,
      m: 0,
      offers: [],
      picks: [],
      pass: false,
      lesson: 0,
      role: 0,
    });
    s.bonus = 0;
    log("재수 시작 · 학생부와 가계 잔액 유지");
    go("retake");
  }
  panel(
    "2월　 /　" + (s.year === 9 ? "졸업" : "다시 맞은 봄"),
    s.end || "마지막 가족회의",
    "<p>" +
      (!s.end && !s.offers.length ? "이번에는 합격한 곳이 없다. " : "") +
      "통장 " +
      s.현금 +
      "만 원 · 가족 신뢰 " +
      s.신뢰 +
      " · 부부 관계 " +
      s.부부 +
      '</p><p class="speech">“' +
      (family.mom ? "엄마" : "아빠") +
      ", " +
      s.memory +
      " 기억나? " +
      (s.신뢰 >= 65
        ? "나 이제 뭐가 하고 싶은지 얘기해 줄게."
        : "우리 오늘은 그냥 같이 밥 먹자.") +
      "”</p>",
    s.end
      ? btn("가족 선택으로", home)
      : s.offers
          .map((u) => btn(u + " 등록", () => enroll(u + " 입학"), "gold"))
          .join("") +
          (s.year === 9 ? btn("한 해 더 도전하기", retry) : "") +
          btn("진로 탐색의 해로 남기기", () => enroll("내가 고르는 다음 봄")),
  );
}
home();
if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
  setInterval(() => {
    if (!document.hidden) draw(++tick);
  }, 140);
