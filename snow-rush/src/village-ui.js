import { icon } from './art.js';
import { KITS } from './progression.js';
import { PALETTES } from './trails.js';
import { media } from './gfx.js';
import { aimAt, pictures, scarves } from './village-party.js';

const $ = (id) => document.getElementById(id);
const color = (i) => (i === 3 ? '#ffe083' : '#' + scarves[i].toString(16).padStart(6, '0'));
export const btn = (id, kind, symbol, text) =>
  '<button id="' + id + '" class="slanted ' + kind + '"><span>' + icon(symbol) + text + '</span></button>';
export const head = (s, i, close = true) =>
  '<header><i>' +
  icon(i) +
  '</i><h2 id="panel-title">' +
  s +
  '</h2>' +
  (close ? '<button class="circle close" id="back" aria-label="닫기">' + icon('close') + '</button>' : '') +
  '</header>';
export const cranes = (k) =>
  '<div class="cranes" aria-label="종이학 ' +
  [1, 2, 4].filter((n) => k.cranes & n).length +
  '개">' +
  [1, 2, 4].map((n) => '<i class="' + (k.cranes & n ? 'gold' : '') + '">' + icon('crane') + '</i>').join('') +
  '</div>';
const labels = ['노란 목도리', '분홍 목도리', '민트 목도리', '집'];
const sc = (i, body) => '<span style="--chick:' + color(i) + '">' + body + '</span>';
const chick = (i) =>
  sc(
    i,
    `<svg viewBox="0 0 52 54" fill="none" aria-hidden="true">
 <path d="M8 33 Q5 8 21 5 Q19 3 18 1 Q24 1 27 5 Q30 2 36 2 L33 6 Q47 11 44 34 Q41 46 26 46 Q10 46 8 33Z" fill="#31466b" stroke="#f6f8ff" stroke-width="2.5"/>
 <path d="M11 29 C10 17 20 12 26 19 C33 12 43 18 41 30 Q40 40 26 40 Q12 39 11 29Z" fill="#fff7e4"/>
 <g fill="#10203a"><ellipse cx="19" cy="26" rx="2" ry="3"/><ellipse cx="33" cy="26" rx="2" ry="3"/></g>
 <path d="m21 30 5-2 5 2-5 4Z" fill="#f17722"/><path d="M13 32h4m18 0h4" stroke="#f1938b" stroke-width="2.6" stroke-linecap="round"/>
 <path d="M9 37q17 5 34 0v7q-18 6-34 0zM32 42l7-1 6 9-8 2Z" fill="var(--chick)" stroke="#fff4cf" stroke-width="1"/>
</svg>`,
  );
const row = (found) =>
  '<div class="baby-row">' +
  [0, 1, 2].map((i) => '<b class="' + (found[i] ? 'safe' : '') + '">' + chick(i) + '</b>').join('') +
  '</div>';
const saved = (keep) => [1, 2, 4].map((mask) => keep.complete || !!(keep.saved & mask));
export const mapTitle = [
  '달빛 아래',
  '노을 너머',
  '파도 위로',
  '별빛 광장',
  '시계탑 골목',
  '빛의 도시',
  '푸른 만',
  '구름 마루',
];
export const reward = (i) => (i < 3 ? KITS[i + 1].name : PALETTES[i - 2].name + ' 불빛');

export class VillageUI {
  constructor(g) {
    this.g = g;
  }
  menu() {
    const keep = this.g.album.keeps[this.g.album.theme];
    $('journey-button').textContent = '탐험';
    $('villages').classList.toggle('bookmarked', !!keep.saved);
    $('villages').setAttribute('aria-label', keep.saved ? '마을 탐험 이어하기' : '마을 탐험');
  }
  begin(j) {
    this.lastSave = 0;
    this.ring = -1;
    this.stuck = 0;
    this.hintDelay = 0;
    $('flock').innerHTML = labels
      .map(
        (name, i) =>
          '<button aria-label="' +
          name +
          ' 방향 보기" data-friend="' +
          i +
          '" style="--chick:' +
          color(i) +
          '">' +
          (i === 3 ? icon('home') : chick(i)) +
          '</button>',
      )
      .join('');
    this.chips = Array.from($('flock').children);
    this.chips.forEach((button, i) => {
      button.onclick = () => {
        if (this.g.state !== 'race' || j.done || j.aiming) return;
        this.orient(j, i);
        button.blur();
      };
    });
    this.resize();
    this.sync(j);
  }
  resize() {
    this.mark = '';
  }
  orient(j, i) {
    aimAt(j, i);
    this.g.audio.click();
    this.sync(j);
  }
  sync(j) {
    const all = j.found.every(Boolean);
    this.chips.forEach((b, i) => {
      const yes = i !== 3 && j.found[i];
      b.hidden = i === 3 && !all;
      b.disabled = yes || j.aiming || j.done;
      b.classList.toggle('safe', yes);
      b.classList.toggle('tracking', j.tracking === i);
      b.setAttribute('aria-label', labels[i] + (yes ? '와 함께 이동 중' : ' 방향 보기'));
    });
    $('flock').classList.toggle('returning', all);
    this.mark = j.tracking + '-' + j.aiming + '-' + j.order.length + '-' + j.done;
  }
  update(j, dt, events) {
    const p = j.me;
    if (this.mark !== j.tracking + '-' + j.aiming + '-' + j.order.length + '-' + j.done) this.sync(j);
    if (j.aiming) return;
    // No ranks, messages or speedometer. The lightning button itself
    // shows the remaining burst and the three portraits are the compass.
    this.hintDelay = Math.max(0, this.hintDelay - dt);
    if (this.g.touch) {
      // A gentle visual nudge when the stick has been pushing on the same
      // wall for a while. Never interrupt a jump or pause the simulation.
      this.stuck =
        this.g.control.stick && p.v < 1 && !p.air && Math.hypot(this.g.control.axis, this.g.control.depth) > 0.55
          ? this.stuck + dt
          : 0;
      if (this.stuck > 0.75 && this.hintDelay <= 0 && this.g.settings.motion) {
        this.hintDelay = 3;
        $('jump').animate?.(
          [
            { transform: 'translateY(0)' },
            { transform: 'translateY(-12%) scale(1.11)' },
            { transform: 'translateY(0)' },
          ],
          { duration: 450, iterations: 2 },
        );
      }
      $('jump').classList.toggle('ready', !!p.air && p.kickReady);
      $('jump').classList.toggle('spent', !!p.air && !p.kickReady);
    }
    const ring = Math.round(j.charge * 100);
    if (this.ring !== ring) {
      this.ring = ring;
      $('turbo').style.setProperty('--fuel', ring + '%');
      $('turbo').classList.toggle('dry', j.charge < 0.35);
    }
    for (const e of events) {
      if (e.type === 'crane') {
        this.g.hud.weather.flash.push({ age: 0, x: 0.5 });
        $('radar').animate?.([{ transform: 'scale(1.24)', background: '#c18e25' }, { transform: 'scale(1)' }], {
          duration: this.g.settings.motion ? 650 : 0,
          easing: 'ease-out',
        });
      }
      if (e.type === 'rescue') {
        this.g.hud.weather.flash.push({ age: 0, x: 0.5 });
        if (this.g.settings.motion)
          this.chips[j.tracking]?.animate?.(
            [{ boxShadow: '0 0 0 0 #fff8d5a1' }, { boxShadow: '0 0 0 9px #fff8d500' }],
            { duration: 790, iterations: 2, delay: 300 },
          );
        this.chips[e.index]?.animate?.([{ transform: 'scale(1.42) translateY(.2em)' }, { transform: 'scale(1)' }], {
          duration: this.g.settings.motion ? 570 : 0,
          easing: 'ease-out',
        });
      }
    }
    if (j.done) return;
    const d = j.tracking === 3 ? j.village.goal : j.village.friends[j.tracking];
    const dir = Math.atan2(d.x - p.x, p.z - d.z) - j.lens.yaw;
    const tip = this.chips[j.tracking],
      far = Math.abs(Math.atan2(Math.sin(dir), Math.cos(dir))) > 0.36;
    tip.style.setProperty('--heading', dir.toFixed(2) + 'rad');
    tip.classList.toggle('offstage', far);
  }
  remember(j, events) {
    if (j.aiming || j.done) return;
    const v = j.village,
      k = this.g.album.keeps[v.theme];
    const crane = events.find((e) => e.type === 'crane');
    if (crane) {
      k.cranes |= 1 << crane.index;
      this.g.save();
    }
    const rescued = events.find((e) => e.type === 'rescue');
    if (!rescued && (!j.order.length || j.me.houseId == null || j.time < this.lastSave + 1.5)) return;
    const roof = rescued ? v.friends[rescued.index].houseId : j.me.houseId;
    if (!rescued && roof === k.roof) return;
    k.roof = roof;
    k.saved = j.found.reduce((a, rescued, i) => (rescued ? a | (1 << i) : a), 0);
    this.lastSave = j.time;
    this.g.save();
  }
  choose() {
    const g = this.g;
    let html = head('마을 선택', 'map') + '<div class="town-cards">';
    for (let i = 0; i < pictures.length; i++) {
      const k = g.album.keeps[i];
      html +=
        '<button class="town-card" data-village="' +
        i +
        '" aria-label="' +
        mapTitle[i] +
        (k.saved ? ' 이어하기' : ' 시작') +
        '">' +
        '<img draggable="false" alt="" src="' +
        media(pictures[i]) +
        '"><b>' +
        mapTitle[i] +
        '</b>' +
        (k.complete ? '<i>' + icon('heart') + '</i>' : '') +
        row(saved(k)) +
        cranes(k) +
        '</button>';
    }
    g.panels.render('villages', html + '</div>');
    for (const b of document.querySelectorAll('[data-village]')) {
      const id = Number(b.dataset.village);
      b.onclick = () => g.adventureStart(id);
      if (id === g.album.theme) b.classList.add('selected');
    }
  }
  help() {
    const g = this.g,
      touch = g.touch;
    const item = (pic, title, text) =>
      '<div class="control-row"><div class="key">' +
      pic +
      '</div><div><b>' +
      title +
      '</b><small>' +
      text +
      '</small></div></div>';
    g.panels.render(
      'help',
      head('조작법', 'gamepad') +
        '<p>아기 펭귄 세 마리를 찾아 불이 켜진 집으로 돌아가세요.</p><div class="control-list">' +
        item(
          icon('play'),
          '출발',
          touch ? '대야를 아래로 당겼다가 놓으세요.' : '아래로 당겨 놓거나 스페이스바를 길게 눌렀다 떼세요.',
        ) +
        item(
          '<i class="stick-key"></i>',
          '이동',
          touch
            ? '원형 스틱을 원하는 방향으로 밀어요. 빠르게 달리면 처마에서 옆집으로 건너뛰어요.'
            : 'WASD 또는 방향키로 움직여요. 달리면 처마에서 옆집으로 건너뛰어요.',
        ) +
        item(
          icon('jump'),
          '점프',
          (touch ? '오른쪽 화살표 버튼' : '스페이스바') + '으로 뛰어요. 공중에서 한 번 더 눌러 높은 지붕에 올라가세요.',
        ) +
        item(
          icon('bolt'),
          '가속',
          touch ? '번개 버튼을 누르면 멀리 뛰어넘을 수 있어요.' : 'Shift로 가속해 멀리 뛰어넘으세요.',
        ) +
        item(
          icon('map'),
          '친구 찾기',
          touch
            ? '화면을 쓸어 둘러보세요. 펭귄 얼굴을 누르면 그쪽을 바라봐요.'
            : '드래그나 Q·E로 둘러보고 C로 가까운 친구 쪽을 봐요. Tab으로 지도를 열어요.',
        ) +
        item(
          icon('crane'),
          '숨은 종이학',
          '마을마다 금빛 종이학 세 마리를 모으면 새 장비가 열려요. 지도에서 종이학을 눌러 보세요.',
        ) +
        '</div>' +
        btn('ok', 'primary', 'check', '확인'),
    );
    $('ok').onclick = () => g.panels.dismiss();
  }
  pause() {
    const g = this.g;
    g.panels.render(
      'paused',
      head('잠깐 쉬기', 'pause', false) +
        row(g.race.found) +
        cranes(g.album.keeps[g.album.theme]) +
        '<div class="panel-buttons">' +
        btn('resume', 'primary', 'play', '계속하기') +
        btn('town-map', 'secondary', 'map', '마을 지도') +
        btn('restart', 'secondary', 'reload', '처음부터') +
        btn('home', 'secondary', 'home', '메인 화면') +
        '</div>' +
        '<div class="pause-links"><button id="pause-settings">' +
        icon('settings') +
        '설정</button>' +
        '<button id="pause-help">' +
        icon('gamepad') +
        '조작법</button></div>',
    );
    $('resume').onclick = () => g.resume();
    $('town-map').onclick = () => this.chart();
    $('restart').onclick = () => g.adventureStart(g.album.theme, true);
    $('home').onclick = () => g.home();
    $('pause-settings').onclick = () => g.panels.setup();
    $('pause-help').onclick = () => this.help();
  }
  chart() {
    const g = this.g,
      j = g.race;
    if (!j?.village || j.done) return;
    if (g.state === 'race') g.pause();
    const v = j.village,
      p = j.me;
    // Coordinates use the same proportions as the village. The symbols
    // at the edges of the map are buttons for centering the camera.
    const pos = (o) => 'left:' + ((o.x + 85) / 170) * 100 + '%;top:' + ((o.z + 94) / 188) * 100 + '%;';
    const drawing = v.houses
      .map((h) => {
        const x = h.x - h.w / 2,
          z = h.z - h.d / 2;
        const tones = h.goal
          ? ['#fedd88', '#d09052']
          : h.eave - h.base > 5
            ? ['#d3ddff', '#839ad0']
            : ['#98b0de', '#647ea7'];
        return (
          '<g transform="translate(' +
          x +
          ' ' +
          z +
          ')"><rect width="' +
          h.w +
          '" height="' +
          h.d +
          '" fill="' +
          tones[1] +
          '" rx="1.2"/>' +
          '<rect width="' +
          (h.axis === 'z' ? h.w / 2 : h.w) +
          '" height="' +
          (h.axis === 'x' ? h.d / 2 : h.d) +
          '" rx="1" fill="' +
          tones[0] +
          '"/></g>'
        );
      })
      .join('');
    let html =
      head('마을 지도', 'map') +
      '<div class="chart-area"><svg viewBox="-85 -94 170 188" class="town-plan">' +
      drawing +
      '</svg>';
    for (let i = 0; i < 4; i++) {
      if (j.found[i]) continue;
      const o = i === 3 ? v.goal : v.friends[i];
      html +=
        '<button data-aim="' +
        i +
        '" aria-label="' +
        labels[i] +
        ' 방향 보기" style="' +
        pos(o) +
        '--chick:' +
        color(i) +
        '" ' +
        (j.aiming ? 'disabled' : '') +
        '>' +
        (i === 3 ? icon('home') : chick(i)) +
        '</button>';
    }
    for (const [i, q] of j.treasures.entries()) {
      html +=
        '<button aria-label="종이학 ' +
        (i + 1) +
        (q.found ? ' 찾음' : ' 방향 보기') +
        '" data-crane="' +
        i +
        '" style="' +
        pos(q) +
        '" ' +
        (j.aiming || q.found ? 'disabled' : '') +
        ' class="' +
        (q.found ? 'collected' : '') +
        '">' +
        icon('crane') +
        '</button>';
    }
    html +=
      '<div class="you" style="' +
      pos(p) +
      'transform:translate(-50%,-50%) rotate(' +
      j.lens.yaw +
      'rad)">' +
      '<svg viewBox="0 0 24 24"><path d="M12 1 21 22 12 18 3 22Z" fill="#03d9fb" stroke="#fff" stroke-width="2"/></svg></div></div>';
    const k = g.album.keeps[v.theme];
    html +=
      '<div class="map-legend">' +
      cranes(k) +
      '<span>' +
      reward(v.theme) +
      (k.cranes === 7 ? ' 획득' : '') +
      '</span></div>' +
      btn('map-close', 'primary', 'play', '계속하기');
    g.panels.render('map', html);
    for (const b of document.querySelectorAll('button[data-aim]'))
      b.onclick = () => {
        const i = Number(b.dataset.aim);
        if (i === 3 && j.found.some((f) => !f)) {
          j.lens.face(v.goal);
        } else this.orient(j, i);
        g.resume();
      };
    for (const b of document.querySelectorAll('[data-crane]'))
      b.onclick = () => {
        j.lens.face(j.treasures[Number(b.dataset.crane)]);
        g.resume();
      };
    $('map-close').onclick = () => g.resume();
  }
  finish() {
    const a = this.g.album,
      k = a.keeps[a.theme];
    k.saved = 0;
    k.complete = true;
    k.roof = null;
    this.g.save();
    this.welcome();
  }
  welcome() {
    const g = this.g,
      a = g.album;
    const next = a.keeps.map((_, k) => (a.theme + k + 1) % a.keeps.length).find((i) => !a.keeps[i].complete);
    const complete = a.keeps.every((k) => k.complete);
    g.panels.render(
      'welcome',
      head(complete ? '모두 집에 왔어요' : '따뜻한 우리 집', 'heart', false) +
        '<div class="together">' +
        row([true, true, true]) +
        '</div>' +
        '<div class="map-legend">' +
        cranes(a.keeps[a.theme]) +
        (a.keeps[a.theme].cranes === 7 ? '<span>' + reward(a.theme) + ' 획득</span>' : '') +
        '</div><div class="panel-buttons">' +
        (next != null
          ? btn('next-village', 'primary', 'play', '다음 마을')
          : btn('next-village', 'primary', 'map', '마을 선택')) +
        btn('restart', 'secondary', 'reload', '한 번 더') +
        btn('home', 'secondary', 'home', '메인 화면') +
        '</div>',
    );
    $('next-village').onclick = () => {
      if (next != null) g.adventureStart(next);
      else {
        g.home();
        this.choose();
      }
    };
    $('restart').onclick = () => g.adventureStart(a.theme, true);
    $('home').onclick = () => g.home();
  }
}
