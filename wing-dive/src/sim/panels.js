import { icon } from './icons.js';
import { SITES } from './world.js';
import { BIOMES, source } from './biomes.js';
import { SUITS, KIT_FILES } from '../flight/pilot-canvas.js';
import { siteLog } from './session.js';
import { SiteChart } from './chart.js';
import { marks, personal, count, accuracy } from './challenges.js';
import { $, comma, duration, km, badges } from './instruments.js';

const btn = (id, label, ico = '', style = 'secondary') =>
  '<button class="' + style + '" id="' + id + '">' + (ico ? icon(ico) : '') + label + '</button>';
const pair = (label, value, unit = '') =>
  '<div class="pair"><small>' + label + '</small><strong>' + value + '</strong> ' + unit + '</div>';
const segment = (name, entries, value) =>
  '<div class="switch">' +
  entries
    .map(
      ([label, v, ico]) =>
        '<button data-' +
        name +
        '="' +
        v +
        '" aria-pressed="' +
        (value === v) +
        '">' +
        (ico ? icon(ico) : '') +
        label +
        '</button>',
    )
    .join('') +
  '</div>';
const views = (opt) =>
  segment(
    'view',
    [
      ['1인칭', 'first', 'pilot'],
      ['쿼터뷰', 'quarter', 'perspective'],
    ],
    opt.first ? 'first' : 'quarter',
  );
const option = (key, name, help, enabled) =>
  '<button class="option" data-key="' +
  key +
  '" role="switch" aria-checked="' +
  enabled +
  '"><span>' +
  name +
  (help ? '<small>' + help + '</small>' : '') +
  '</span><i></i></button>';
const finish = () => '<footer>' + btn('ok', '완료', '', 'primary') + '</footer>';
export class Panel {
  constructor(opt) {
    this.opt = opt;
    this.el = $('panel');
    this.chart = null;
    this.kind = null;
    this.before = null;
  }
  close() {
    this.chart?.dispose();
    this.chart = null;
    this.el.hidden = true;
    this.el.innerHTML = '';
    this.kind = null;
    this.before?.focus?.({ preventScroll: true });
    this.before = null;
  }
  show(kind, title, eyebrow, body, footer = '', closable = true) {
    const same = this.kind === kind;
    const y = same ? this.el.querySelector('.inside')?.scrollTop : 0;
    const focusIndex = same ? [...this.el.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    const active = this.el.hidden ? document.activeElement : null;
    if (active) this.before = active;
    this.chart?.dispose();
    this.chart = null;
    this.kind = kind;
    this.el.dataset.kind = kind;
    this.el.innerHTML =
      '<div class="modal ' +
      kind +
      '"><header><div><span class="eyebrow">' +
      eyebrow +
      '</span><h2 id="panel-title">' +
      title +
      '</h2></div>' +
      (closable ? '<button id="close" class="tool" aria-label="닫기">' + icon('close') + '</button>' : '') +
      '</header><div class="inside">' +
      body +
      '</div>' +
      footer +
      '</div>';
    this.el.hidden = false;
    this.el.querySelector('.inside').scrollTop = y || 0;
    this.el.querySelectorAll('button')[Math.max(0, focusIndex)]?.focus({ preventScroll: true });
  }
  open(kind, app) {
    const o = this.opt;
    switch (kind) {
      case 'choose':
        this.show(
          kind,
          '이륙 지점',
          'JUMP SITES',
          '<div class="site-grid">' +
            SITES.map(
              (s, i) =>
                '<button data-site="' +
                i +
                '" aria-pressed="' +
                (o.site === i) +
                '"><img draggable="false" alt="" src="' +
                source(BIOMES[i].preview) +
                '"><span><small>' +
                s.origin +
                '</small><b>' +
                s.name +
                '</b><em>' +
                comma(s.altitude) +
                ' m</em></span>' +
                (o.challenges ? badges(i, personal(i).mask, false, personal(i).perfect) : '') +
                (o.site === i ? '<i>' + icon('check') + '</i>' : '') +
                '</button>',
            ).join('') +
            '</div>',
        );
        break;
      case 'kits':
        this.show(
          kind,
          '슈트 색상',
          'FLIGHT SUIT',
          '<div class="kit-grid">' +
            SUITS.map(
              (s, i) =>
                '<button data-kit="' +
                i +
                '" aria-pressed="' +
                (o.kit === i) +
                '"><img draggable="false" alt="" src="' +
                source(KIT_FILES[i]) +
                '"><b><i style="background:#' +
                s.color.toString(16).padStart(6, '0') +
                '"></i>' +
                s.name +
                '</b></button>',
            ).join('') +
            '</div>',
          finish(),
        );
        break;
      case 'settings':
        this.show(
          kind,
          '비행 설정',
          'SETTINGS',
          '<div id="options">' +
            (app.personalTrack
              ? option(
                  'track',
                  '내 기록 따라 날기',
                  '이 지점에서 세운 최고 근접 비행 기록을 선도 파일럿 대신 표시합니다.',
                  app.chasing,
                )
              : '') +
            option(
              'guide',
              '선도 파일럿',
              app.chasing
                ? '내 기록 따라 날기를 끄면 적용됩니다.'
                : '비행 도전을 켜면 아치와 근접 선회 타이밍도 안내합니다.',
              o.guide,
            ) +
            option('challenges', '비행 도전', '근접 거리와 아치 통과, 착륙 목표를 표시합니다.', o.challenges) +
            option(
              'assist',
              '자세 안정화',
              '선회를 안정시키고 스틱을 위아래로 밀 때 미세한 좌우 흔들림을 줄여 줍니다.',
              o.assist,
            ) +
            option('autoDeploy', '낙하산 자동 전개', '계곡 아래 평지에 접근하면 자동으로 펼칩니다.', o.autoDeploy) +
            option(
              'reverse',
              '상하 조작 반전',
              o.reverse
                ? '위로 밀어 상승하고 아래로 당겨 급강하합니다.'
                : '위로 밀어 급강하하고 아래로 당겨 상승합니다.',
              o.reverse,
            ) +
            '<div class="sensitivity"><span>조종 감도</span>' +
            segment(
              'gain',
              [
                ['낮게', 0.65],
                ['보통', 1],
                ['높게', 1.35],
              ],
              o.sensitivity,
            ) +
            '</div>' +
            option('motion', '카메라 움직임', '기울기와 풍압에 따른 시야 변화', o.motion) +
            option('hud', '비행 계기', '속도와 고도, 착륙장 방향', o.hud) +
            option('fps', '프레임 측정', 'FPS와 최근 프레임 시간의 95백분위수', o.fps) +
            option('sound', '비행 효과음', '풍압, 바람과 슈트 소리', o.sound) +
            option('music', '배경 음악', '비행 중에만 재생합니다.', o.music) +
            '</div>' +
            (app.mode === 'title'
              ? '<button id="bench">시점별 성능 테스트 <span>약 18초</span>' + icon('right') + '</button>'
              : ''),
          finish(),
        );
        break;
      case 'scores': {
        const { rows, world } = app.check;
        const canvas = app.stage.canvas;
        const device = app.stage.engine === 'webgl' ? 'WebGL 2' : '소프트웨어 렌더링';
        const line = (r) =>
          '<tr><td>' +
          (r.first ? '1인칭' : '쿼터뷰') +
          '</td><td>' +
          (r.count ? r.hz.toFixed(1) : '—') +
          '</td><td>' +
          (r.count ? r.p95.toFixed(1) + ' ms' : '—') +
          '</td><td>' +
          (r.count ? ((100 * r.long) / r.count).toFixed(1) + '%' : '—') +
          '</td></tr>';
        const table =
          '<table><thead><tr><th>시점</th><th>평균 FPS</th><th>P95</th><th>25 ms 초과</th></tr></thead><tbody>' +
          rows.map(line).join('') +
          '</tbody></table>';
        const detail =
          '<p>' + world.site.name + ' · ' + device + ' · ' + canvas.width + ' × ' + canvas.height + '</p>';
        const foot =
          '<p class="fine">같은 구간을 각 8초간 비행하며 브라우저에 새 프레임이 전달된 간격을 쟀습니다. P95는 측정한 간격의 95%가 이 시간 이내였다는 뜻입니다. 60 FPS의 한 프레임은 약 16.7 ms입니다.</p>';
        this.show(
          kind,
          '시점별 성능',
          'FRAME TIMING',
          detail + table + foot,
          '<footer>' + btn('bench', '다시 측정', 'retry') + btn('home', '시작 화면', '', 'primary') + '</footer>',
        );
        break;
      }
      case 'help': {
        const left = o.reverse ? '상승' : '급강하',
          right = o.reverse ? '급강하' : '상승';
        const rows = [
          [
            'skim',
            '구간 도전',
            '공중에서 출발해 약 10~15초 동안 비행합니다. 작은 원은 스틱을 밀 위치입니다. 놓기 신호가 뜨면 손을 떼세요. 오른쪽 아래 원형 화살표나 R 키로 곧바로 다시 도전할 수 있습니다.',
          ],
          [
            'launch',
            '이륙',
            '절벽에서 뛰어내리면 중력으로 가속합니다. 바람을 받은 슈트가 펴지면서 활공이 시작됩니다.',
          ],
          [
            'compass',
            '선회',
            '왼쪽 원형 스틱을 좌우로 움직여 몸을 기울이세요. 놓으면 날개가 수평으로 돌아오고 새 방향을 유지합니다. 원래 방향으로 돌아가려면 반대로 기울이세요.',
          ],
          [
            'descend',
            '속도와 높이',
            '위로 밀면 ' +
              left +
              ', 아래로 당기면 ' +
              right +
              '합니다. 급강하로 얻은 속도를 써서 고도를 되찾으세요. 너무 오래 ' +
              (o.reverse ? '밀어' : '당겨') +
              ' 실속하면 스틱을 놓으세요.',
          ],
          [
            'agl',
            '비행 계기',
            '↕는 바로 아래 지면까지의 높이입니다. 하강률과 활공비를 보며 능선을 넘을 여유를 두세요.',
          ],
          [
            'chute',
            '전개와 착륙',
            '평지가 가까워지면 낙하산 버튼으로 전개하세요. 자동 전개는 저지대의 평지에서만 작동합니다. 작은 원은 지금 손을 놓았을 때의 예상 착지점입니다. 원이 착륙장 중심에 가까워지도록 작게 선회하고, 착지 직전에 ' +
              (o.reverse ? '위로 밀어' : '아래로 당겨') +
              ' 감속하세요.',
          ],
          [
            'mountain',
            '근접 비행',
            '활공 중 지형과 10 m 이내로 스친 거리가 기록됩니다. 지상고와 달리 옆 절벽과의 간격도 계산합니다. 결과에서 가장 가까웠던 순간을 느리게 다시 볼 수 있습니다.',
          ],
          [
            'vault',
            '아치 통과',
            '스틱 위의 화살표 방향으로 끝까지 움직이고, 놓기에서 손을 떼세요. 흰 조준점은 현재 비행 방향입니다. 아치 아래로 통과하면 속도가 표시됩니다. 위로 넘어가면 잠시 보이는 아치 재도전을 누르거나 그대로 날아가세요.',
          ],
          [
            'formation',
            '선도 비행',
            '연두색 파일럿이 아치와 절벽을 따라 날아갑니다. 아치를 모두 지난 뒤 진입 각도가 맞으면 선회 안내가 나타납니다. 스틱의 작은 원까지 밀었다가 놓기에서 손을 떼세요. 키보드는 방향키를 짧게 누르세요.',
          ],
          [
            'watch',
            '내 기록 따라 날기',
            '근접 비행 후 착륙하면 지점별 최고 기록을 따라 날 수 있습니다. 녹색 파일럿은 낙하산을 펴기 전까지 내 비행을 조금 앞서 보여줍니다. 거리 차이는 같은 비행 시간에 쌓은 근접 거리를 비교합니다.',
          ],
          [
            'precision',
            '비행 도전',
            '아치 통과, 지점별 근접 거리, 중심에서 25 m 이내에 하강률 4.5 m/s 이하로 착륙하는 세 가지 도전이 있습니다. 무사히 착지하면 성공한 도전을 저장합니다. 한 번의 비행에서 셋을 모두 해내면 금색으로 표시됩니다.',
          ],
          [
            'rewind',
            '다시 시도',
            '충돌하거나 일시정지했을 때는 되감기를 누르세요. 리플레이에서는 원하는 장면에 맞춘 뒤 여기서 다시 날기를 누르면 그때의 속도와 자세로 조종을 재개합니다. 낙하산을 펼친 뒤에는 3배속으로 착륙까지 기다리는 시간을 줄일 수 있습니다.',
          ],
          [
            'camera',
            '시선과 카메라',
            '오른쪽 화면을 드래그해 둘러보세요. 카메라 버튼으로 두 시점을 오갈 수 있습니다.',
          ],
        ];
        const keys =
          '<div class="hotkeys"><b>키보드와 마우스</b><p>WASD 또는 방향키로 조종 · 왼쪽 드래그로 스틱 조작 · 오른쪽 드래그로 시선 이동</p><p>Space 이륙·전개 &nbsp; C 시점 변경 &nbsp; H 계기 표시 &nbsp; Z 되감기 &nbsp; T 낙하산 배속 &nbsp; R 다시 뛰기 &nbsp; Esc 일시정지</p></div>';
        this.show(
          kind,
          '조작법',
          'FLIGHT MANUAL',
          rows
            .map(
              ([img, label, text]) =>
                '<section class="lesson">' +
                icon(img) +
                '<div><h3>' +
                label +
                '</h3><p>' +
                text +
                '</p></div></section>',
            )
            .join('') +
            keys +
            '<p class="fine">가상의 지형과 단순화한 물리 모델을 사용한 게임입니다. 실제 비행 훈련이나 안전 판단에 사용할 수 없습니다.</p>',
          finish(),
        );
        break;
      }
      case 'journal': {
        const logs = SITES.map((s, i) => siteLog(i));
        const totals = logs.reduce((a, b) => [a[0] + b.jumps, a[1] + b.landings, Math.max(a[2], b.peak)], [0, 0, 0]);
        const achievements = SITES.map((s, i) => personal(i));
        const total = achievements.reduce((n, r) => n + count(r.mask), 0);
        const header =
          '<div class="stats">' +
          pair('총 비행', totals[0], '회') +
          pair('착륙', totals[1], '회') +
          pair('최고 속도', Math.round(totals[2] * 3.6), 'km/h') +
          '</div>';
        const table =
          '<table><thead><tr><th>지점</th><th>착륙</th><th>최장 활공</th><th>근접 비행</th><th>최소 오차</th></tr></thead><tbody>' +
          SITES.map((s, i) => {
            const r = logs[i];
            return (
              '<tr><td>' +
              s.name +
              badges(i, achievements[i].mask, false, achievements[i].perfect) +
              '</td><td>' +
              r.landings +
              '</td><td>' +
              (r.landings ? duration(r.duration) : '—') +
              '</td><td>' +
              (r.near >= 0.5 ? km(r.near) : '—') +
              '</td><td>' +
              (r.precision == null ? '—' : r.precision.toFixed(1) + ' m') +
              '</td></tr>'
            );
          }).join('') +
          '</tbody></table>';
        this.show(
          kind,
          '비행 기록',
          'LOGBOOK',
          header +
            '<div class="milestones"><span>비행 도전 <b>' +
            total +
            ' / 24</b></span><span>동시 달성 <b>' +
            achievements.filter((a) => a.perfect).length +
            ' / 8</b></span></div>' +
            table +
            '<p class="fine">왼쪽부터 아치 통과, 근접 거리, 정밀 착륙입니다. 한 번에 세 목표를 달성하면 금색으로 빛납니다.</p><p class="fine">착륙한 비행의 최고 기록을 이 기기에 저장합니다. 근접 비행은 지면, 암벽, 수면, 아치, 도심 건물에 10 m 이내로 접근해 활공한 수평 거리의 합입니다.</p>',
          finish(),
        );
        break;
      }
      case 'fault':
        this.show(
          kind,
          '비행을 준비하지 못했습니다',
          'WING DIVE',
          '<p>네트워크 연결과 브라우저의 그래픽 지원을 확인해 주세요. 다시 시도하면 선택한 지점부터 불러옵니다.</p>',
          '<footer>' + btn('home', '시작 화면', 'home') + btn('again', '다시 시도', 'retry', 'primary') + '</footer>',
          false,
        );
        break;
      case 'pause':
      case 'results':
        this.flights(kind, app);
        break;
    }
  }
  flights(kind, app) {
    const results = kind === 'results',
      f = app.flight;
    const site = f.world.site;
    const pilot = f.landing,
      crash = f.impact;
    let detail = '',
      title = '일시정지',
      kicker = site.name + ' · ' + site.origin;
    if (results) {
      if (pilot) {
        title = pilot.onTarget ? (accuracy(f) ? '정밀 착륙' : '착륙 성공') : '착륙장 밖에 착지';
        if (pilot.hard) title = '거친 착륙';
        kicker = 'TOUCHDOWN · ' + site.name;
        detail =
          '<div class="landing">' +
          pair('중심 오차', pilot.error.toFixed(1), 'm') +
          pair('착지 하강률', pilot.vertical.toFixed(1), 'm/s') +
          '</div>';
        if (pilot.error <= 25 && pilot.vertical > 4.5)
          detail +=
            '<p class="note">착지 직전 스틱을 ' +
            (this.opt.reverse ? '위로 밀어' : '아래로 당겨') +
            ' 하강률을 4.5 m/s 이하로 낮춰 보세요.</p>';
        else if (app.record?.improved) detail += '<p class="note">이 지점의 최소 착륙 오차를 기록했습니다.</p>';
      } else {
        const what =
          {
            ground: '지면',
            water: '수면',
            rock: '바위',
            bridge: '교량',
            arch: '암석 아치',
            tree: '나무',
            building: '건물',
          }[crash?.kind] || '지형';
        title = what + ' 충돌';
        kicker = 'FLIGHT REPORT · ' + site.name;
        const part =
          crash?.part === 'canopy'
            ? '낙하산이 ' + what + '에 걸렸습니다.'
            : f.opening > 0 && f.opening < 1
              ? '낙하산이 완전히 펴질 고도가 부족했습니다.'
              : crash?.stalled
                ? '실속으로 양력이 줄었습니다. 다음엔 조금 일찍 스틱을 놓아 보세요.'
                : crash?.kind === 'bridge' || crash?.kind === 'arch'
                  ? crash.ny < -0.25
                    ? '아치 천장에 닿았습니다. 조금 늦게 당겨 보세요.'
                    : crash.ny > 0.5
                      ? '윗면에 닿았습니다. 더 일찍 당겨 위로 넘어가 보세요.'
                      : '아치 입구에 부딪혔습니다. 일찍 급강하하거나 위로 넘어가세요.'
                  : f.y < f.world.lz.y + 45 && !f.opening
                    ? '평지에 접근할 때 여유를 두고 낙하산을 펼쳐 보세요.'
                    : '리플레이에서 충돌 직전의 비행 자세를 확인할 수 있습니다.';
        detail = '<p class="incident">' + part + '</p>';
      }
    }
    const stats =
      '<div class="stats">' +
      pair('최고 속도', Math.round(3.6 * f.maxSpeed), 'km/h') +
      pair('비행 거리', km(f.distance)) +
      pair('활공 시간', duration(f.airTime)) +
      '</div>';
    const map =
      '<div class="chart-box"><canvas id="map" width="516" height="516" aria-label="이륙 지점부터 현재 위치까지 비행 경로"></canvas></div>';
    const controls = results
      ? detail
      : views(this.opt) +
        '<div class="inline-controls"><button data-action="help">' +
        icon('guide') +
        '조작법</button><button data-action="settings">' +
        icon('settings') +
        '설정</button></div>';
    const canRewind = app.recovery.find(f) >= 0;
    const next = (f.world.theme + 1) % SITES.length;
    const after =
      pilot && results
        ? '<button id="next-site" class="alternate"><img alt="" src="' +
          source(BIOMES[next].preview) +
          '"><span>다음 비행</span><b>' +
          SITES[next].name +
          '</b>' +
          icon('arrow') +
          '</button>'
        : '';
    const actions = results
      ? btn('home', '시작 화면', 'home') +
        btn('replay', '리플레이', 'watch') +
        (canRewind ? btn('rewind', '되감기', 'rewind', 'primary') : btn('retry', '다시 뛰기', 'retry', 'primary'))
      : btn('home', '시작 화면', 'home') +
        (f.phase !== 'ready' ? btn('retry', '다시 뛰기', 'retry') : '') +
        btn('resume', '계속하기', 'play', 'primary');
    const alt = Number.isFinite(f.minClearance) && f.minClearance < 10000 ? f.minClearance.toFixed(1) + ' m' : '—';
    const pass = Number.isFinite(f.closestDistance);
    const maxNear = f.nearDistance >= 0.5 ? km(f.nearDistance) : '0 m';
    const brush =
      results && f.wallTime && Math.abs(f.wallTime - f.closestTime) > 2
        ? '<button id="brush">' +
          icon('watch') +
          '<span>측면 스치기</span><b>' +
          f.wallGap.toFixed(1) +
          ' m</b><em>' +
          duration(f.wallTime) +
          ' · 0.5×</em></button>'
        : '';
    const near =
      '<div class="levels"><div class="field-note"><span>활공 중 최저 지상고</span><b>' +
      alt +
      '</b></div>' +
      '<div class="field-note"><span>근접 비행 · 10 m 이내</span><b>' +
      maxNear +
      '</b></div>' +
      (results && pass
        ? '<button id="closest">' +
          icon('watch') +
          '<span>최근접 순간</span><b>' +
          f.closestDistance.toFixed(1) +
          ' m</b><em>' +
          duration(f.closestTime) +
          ' · 0.5×</em></button>'
        : '') +
      brush +
      '</div>';
    const medal = this.opt.challenges ? badges(f.world.theme, marks(f), true, !!pilot && marks(f) === 7) : '';
    const rewind = canRewind
      ? results
        ? btn('retry', app.section ? '아치부터 다시' : '처음부터 다시', 'retry', 'alternate')
        : btn('rewind', '몇 초 전으로', 'rewind', 'alternate')
      : '';
    const ghost = app.ghosts.get(f.world.theme);
    const pursue =
      results && pilot && ghost
        ? '<button class="alternate" id="pursue">' +
          icon('formation') +
          '내 기록 따라 날기 <b>' +
          km(ghost.near) +
          '</b>' +
          icon('arrow') +
          '</button>'
        : '';
    const difference = app.personalTrack && f.nearDistance - app.personalTrack.near;
    const matched =
      pilot && results && app.chasing && app.personalTrack
        ? '<p class="note">' +
          (Math.abs(difference) < 0.5
            ? '내 기록과 같은 거리'
            : '내 기록보다 ' + km(Math.abs(difference)) + (difference > 0 ? ' 더 길게' : ' 더 짧게')) +
          '</p>'
        : '';
    const score =
      pilot && this.opt.challenges && marks(f) === 7
        ? '<p class="note gold">한 번의 비행으로 모든 도전 달성</p>'
        : this.opt.challenges && app.awards?.added && results
          ? '<p class="note">새로 달성한 도전 ' + count(app.awards.added) + '개</p>'
          : '';
    const cross = f.passes
      ? '<button id="crossing">' +
        icon('vault') +
        '아치 통과 <b>' +
        Math.round(f.passSpeed * 3.6) +
        ' km/h</b><em>' +
        duration(f.passTime) +
        ' · 0.5×</em></button>'
      : '';
    this.show(
      kind,
      title,
      kicker,
      '<div class="report">' +
        map +
        '<div class="brief">' +
        stats +
        medal +
        score +
        matched +
        pursue +
        near +
        (results ? cross : '') +
        controls +
        rewind +
        after +
        '</div></div>',
      '<footer>' + actions + '</footer>',
      !results,
    );
    const chart = (this.chart = new SiteChart(f.world, $('map')));
    requestAnimationFrame(() => {
      if (chart === this.chart) chart.draw(app.trace.track, f);
    });
  }
}
