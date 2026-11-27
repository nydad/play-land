// 강화 패드는 사도 남고 단계(Lv)만 오른다(구이 강화 · 덮밥 강화 · 초밥 강화).
// 2단계가 열리면 요리 줄마다 그 설비 곁에 하나씩 뜨고(config.js MASTERY), 한 단계를 사면 그 자리에서
// 다음 단계와 값을 보여 준다. 끝은 없다: 박람회 뒤에도 남아서 계속 올린다.
// 해금표(UNLOCKS)·마디·해금 수·'지금 마디를 다 샀다'에는 들지 않는다: game.pads가 아니라 game.mastery.pads에 있다
// (돈을 받을 패드 고르기·매 프레임 돌리기는 둘을 합친 game.allPads로 한다).
// 내는 규칙은 보통 패드와 같다(Pad를 그대로 물려받는다): 거의 멈춰 서서 dwell초, 나눠 낸 돈은 남고, 한 단계를 산 뒤에는 한 발 나갔다
// 다시 밟아야 다음 단계에 돈이 들어간다(서 있는 채로 다음 단계까지 빨려 들어가지 않게).
// 값: 한 단계마다 그 요리 바탕값의 MASTERY.step씩 더(game.dishMult). 박람회 조건 expoNeeds.mastery는 세 패드 단계의 합이다(total).
// 설비 위 별 줄(crest)은 1~5단계에 금별 1~5개, 6~10단계에 붉은 별, 11~15단계에 푸른 별, 그 뒤로는 푸른 별 다섯이다.
// 요리 그림은 단계 문턱에서만 바뀐다(보이는 성장: Lv.1 그 요리의 특별 색 · Lv.3 금테 · Lv.5 금박, art/dishes.js upgradeDish·styleDish,
// 4~6단계 줄(모둠·고래·코스)은 그 단계 모듈의 setMasteryLv가 그린다). 문턱 사이 단계에는 새 텍스처를 만들지 않는다.
import * as THREE from 'three';
import { DECK_Y, CAMERA, MASTERY, LAST_STEP1, MONEY_MAX, saveNum, trackCost, stageOf, STAGES } from './config.js';
import { Pad } from './pads.js';
import { upgradeDish, styleDish } from './art/dishes.js';
import { quiet } from './fx.js';
import { money } from './money.js';

// 대뱃살 강화 줄은 3단계 대뱃살 바 해금(omakase)을 기다린다.
// 줄이 속한 단계는 when 해금 가운데 가장 늦은 단계다. 3단계부터의 줄(대뱃살·4~6단계 줄)은 1·2단계 판의 난수 차례를 밀지 않게 quiet 안에서 짓는다.
const trackStage = (t) => Math.max(1, ...t.when.map((id) => stageOf(id)));
const lateTrack = (t) => trackStage(t) >= 3;
// 4단계 문(참치 파티)부터 패드를 걷는 요리 줄(그 요리는 4단계부터 팔지 않는다: 단계·값 배율은 남는다)

// 사라지지 않는 패드의 바닥 칠: 살 수 없을 때 남보랏빛 바탕에 금빛 괄호(보통 패드는 회색 바탕에 흰 괄호)
const LOOK = { bg: 'rgba(62,46,112,0.6)', edge: '#ffd86a' };
// 별 줄: 별 사이 간격, 별 다섯 묶음마다 바뀌는 색
const STAR_GAP = 0.27;
const STAR_TIERS = [
  { color: '#ffd34d', emissive: '#8a5a00' },
  { color: '#ff6b6b', emissive: '#7a1020' },
  { color: '#7fe3ff', emissive: '#106a8a' },
];
const _p = new THREE.Vector3();

let STAR = null;
// 별 하나의 기하와 색마다 재질(별 줄 셋이 같이 쓴다)
function starAssets() {
  if (STAR) return STAR;
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.048 : 0.115;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 1 });
  geo.translate(0, 0, -0.0175);
  STAR = { geo, mats: STAR_TIERS.map((t) => new THREE.MeshStandardMaterial({ color: t.color, emissive: t.emissive, emissiveIntensity: 0.7, roughness: 0.35, metalness: 0.3 })) };
  return STAR;
}

// lv단계의 별 줄: { n: 별 수, tier: 색 번호 }
function crestOf(lv) {
  if (lv <= 0) return { n: 0, tier: 0 };
  const top = STAR_TIERS.length * 5;
  if (lv > top) return { n: 5, tier: STAR_TIERS.length - 1 };
  return { n: ((lv - 1) % 5) + 1, tier: Math.floor((lv - 1) / 5) };
}

class MasteryPad extends Pad {
  constructor(game, track) {
    super(game, { id: `mastery-${track.id}`, name: track.name, desc: '', cost: trackCost(track, 1, !!game.expoDone), pad: track.pad, icon: track.icon, dwell: track.dwell ?? MASTERY.dwell, look: LOOK });
    this.track = track;
    this.level = 0;
    this.setLevel(0);
  }

  // 단계를 바꾸면 값(다음 단계)과 이름표 설명, 위쪽 띠가 따라 바뀐다. 낸 돈은 부르는 쪽이 맞춘다
  setLevel(lv) {
    this.level = lv;
    // 줄마다 값 배율은 박람회 뒤부터(config trackCost)
    this.def.cost = trackCost(this.track, lv + 1, !!this.game.expoDone);
    this.levelText = `Lv.${lv} → ${lv + 1}`;
    this.def.desc = `${this.levelText} · ${this.track.desc}`;
  }

  // 이름표: 단계·설명 밑에 한 단계 더 올리면 1분에 얼마쯤 더 버는지(최근 판매로 잰다: Mastery.gainText). 1초에 한 번만 다시 잰다
  labelHtml() {
    const g = this.game;
    const now = g.stats.time;
    if (this.gainAt === undefined || now - this.gainAt >= 1 || now < this.gainAt) {
      this.gainAt = now;
      const gt = g.mastery ? g.mastery.gainText(this.track) : '';
      if (gt !== this.gainLine) {
        this.gainLine = gt;
        this.lblName = null;
      }
    }
    const d = this.def;
    if (d.name !== this.lblName || d.desc !== this.lblDesc) {
      this.lblName = d.name;
      this.lblDesc = d.desc;
      this.lbl = `<b>${d.name}</b><small>${d.desc}${this.gainLine ? `<br>${this.gainLine}` : ''}</small>`;
    }
    return this.lbl;
  }

  // 패드 위쪽 띠: 보통 패드의 '추천' 대신 지금 단계 → 다음 단계(박람회 뒤에도)
  tag() {
    return this.visible ? this.levelText : null;
  }

  // 다 내면 사라지지 않고 한 단계 오른다(Pad.complete는 해금하고 패드를 치운다)
  complete() {
    this.game.mastery.levelUp(this);
  }
}

export class Mastery {
  constructor(game) {
    this.game = game;
    // 3단계 줄의 패드는 quiet 안에서 짓는다(three uuid가 쓰는 Math.random 때문에 1·2단계 판의 난수 차례가 밀리지 않게).
    this.pads = MASTERY.tracks.map((t) => (lateTrack(t) ? quiet(() => new MasteryPad(game, t)) : new MasteryPad(game, t)));
    this.byId = Object.fromEntries(this.pads.map((p) => [p.track.id, p]));
    // 트랙 id → { root, stars, base }(처음 1단계가 될 때 짓는다). crestList: 지은 차례대로(매 프레임 돌 때 배열을 새로 만들지 않게)
    this.crests = {};
    this.crestList = [];
    // 요리 종류별 최근 판매(10초 칸 18개 = 3분): 강화 패드 이름표의 '한 단계 더 올리면 1분 +$N쯤'
    this.sales = new Map();
    game.on('sale', (kind, v) => this.logSale(kind, v));
  }

  // 판매 하나(game.emit('sale', kind, 값): 창구·바·왕실 행차·주문 썰매·팁). 게임 시각 10초 칸에 더한다
  logSale(kind, v) {
    if (!(v > 0)) return;
    const t = this.game.stats.time;
    let s = this.sales.get(kind);
    if (!s) {
      s = { sum: new Float64Array(18), at: new Int32Array(18).fill(-1), first: t };
      this.sales.set(kind, s);
    }
    const b = Math.floor(t / 10);
    const i = b % 18;
    if (s.at[i] !== b) {
      s.at[i] = b;
      s.sum[i] = 0;
    }
    s.sum[i] += v;
  }

  // 박람회를 열면 줄마다 값 배율이 붙는다(config trackCost): 다음 단계 값을 다시 매기고, 이미 낸 돈이 새 값 이상이면
  // 다 돌려준다(새 값으로 다시 밟아 산다). 불러올 때(restore)는 값 − 1까지 두고 나머지를 돌려준다: 둘이 다르다
  reprice() {
    const g = this.game;
    let refund = 0;
    for (const p of this.pads) {
      p.setLevel(p.level);
      // 넣다 만 돈이 내린 값 이상이면 다 돌려준다: '$1 남음'짜리 패드를 남기지 않고, 새 값으로 다시 밟아 산다(손해 없음)
      if (p.paid >= p.def.cost) {
        refund += p.paid;
        p.paid = 0;
      }
    }
    if (refund > 0) {
      g.addMoney(refund);
      g.ui.toast('강화 값이 내렸어요', `넣다 만 돈 ${money(refund)} 돌려받았어요`);
    }
    return refund;
  }

  // 그 요리로 최근(3분 안쪽) 1분에 번 돈. 처음 판 지 60초가 안 됐으면 null(잴 만큼 모이지 않았다)
  dishRate(kind) {
    const s = this.sales.get(kind);
    const t = this.game.stats.time;
    if (!s || t - s.first < 60) return null;
    const b = Math.floor(t / 10);
    let sum = 0;
    for (let i = 0; i < 18; i++) if (s.at[i] > b - 18 && s.at[i] <= b) sum += s.sum[i];
    const win = Math.min(180, t - s.first);
    return (sum / win) * 60;
  }

  // 한 단계 더 올리면 1분에 더 버는 돈(최근 판매 기준): 값 배율이 1 + 0.25·Lv라 번 돈의 0.25/(1+0.25·Lv)만큼 늘어난다.
  // 덮밥 강화는 솥도 빨라지고 덮밥 손님도 늘어난다. 그 몫은 요리 마당이 최근 3분 기록으로 적게 잡아 잰 '더 팔 덮밥 수'
  // (kitchen.donExtra: 더 지을 수 있는 수와 더 살 사람 가운데 작은 것)에 다음 단계의 한 그릇 값을 곱해 더한다. 미식가 팁은 붙이지 않는다
  // (덮밥 손님은 값만 낸다). 기록이 아직 모자라면 값 오름 몫만 더한다.
  gainPerMin(track) {
    const p = this.byId[track.id];
    const r = this.dishRate(track.kind);
    if (!p || r === null) return null;
    let gain = (r * MASTERY.step) / (1 + MASTERY.step * p.level);
    if (track.id === 'don') gain += this.donVolume(p.level);
    return gain;
  }

  // 덮밥 강화 한 단계로 늘어나는 판매액(위 셈에서 더 파는 몫, 1분에 $). 요리 마당이 없거나 기록이 모자라면 0.
  donVolume(lv) {
    const g = this.game;
    const K = g.kitchen;
    const x = K && K.donExtra ? K.donExtra() : null;
    if (!x || !(x.bowls > 0)) return 0;
    const step = MASTERY.step;
    const per = this.priceNow(this.byId.don.track) * ((1 + step * (lv + 1)) / (1 + step * lv));
    return x.bowls * per;
  }

  // 이름표 한 줄: '한 단계 더 올리면 1분 +$670쯤' · 아직 못 쟀으면 '버는 돈을 재는 중이에요'
  gainText(track) {
    const v = this.gainPerMin(track);
    if (v === null) return this.sales.has(track.kind) ? '버는 돈을 재는 중이에요' : '';
    const r = v >= 1000 ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10;
    return `한 단계 더 올리면 1분 +$${r.toLocaleString('en-US')}쯤`;
  }

  // 강화 줄 하나(track id: moduum·whale·course …)의 단계. 그 줄이 없으면 0(4~6단계 끝 조건 'moduumLv'·'whaleLv'·'courseLv')
  levelOf(id) {
    for (const p of this.pads) if (p.track.id === id) return p.level;
    return 0;
  }

  // 세 패드 단계의 합(박람회 조건 'mastery')
  total() {
    let n = 0;
    for (const p of this.pads) n += p.level;
    return n;
  }

  // 이 요리 종류(아이템 kind: gui · jeon · sushi) 값에 곱할 배율. 강화 패드가 없는 종류는 1
  mult(kind) {
    for (const p of this.pads) if (p.track.kind === kind) return 1 + MASTERY.step * p.level;
    return 1;
  }

  // 패드가 뜰 때인가: 1단계를 다 지었고(마디 공개: 1단계 패드와 함께 뜨지 않는다) when 해금을 다 갖췄다. 쉬는 요리 줄은 숨는다
  ready(track) {
    const g = this.game;
    return g.stepNow() > LAST_STEP1 && track.when.every((id) => g.unlocked.has(id)) && !this.retired(track);
  }

  // 쉬는 요리 줄인가(단계와 값 배율은 그대로 남는다)
  retired(track) {
    return !!track.retireAt && this.game.unlocked.has(track.retireAt);
  }

  announceRetirement(door) {
    const names = this.pads.filter((p) => p.track.retireAt === door).map((p) => p.track.name.replace(/ 강화$/, ''));
    if (!names.length) return;
    const pot = door === 'partygate' && this.game.unlocked.has('pot') ? '덮밥 솥과 ' : '';
    this.game.notifyOnce(`retire-${door}`, `${pot}${names.join('·')} 강화는 이제 쉬어요`, '올린 값은 그대로예요');
  }

  capped(pad) {
    return !!pad.track.costs && pad.level >= pad.track.costs.length;
  }

  // 뜰 때가 된 패드를 띄우고, 쉬는 줄의 패드는 걷는다(game.refreshPads가 부른다. 뜬 수는 '새 설비 N개' 알림에 세지 않는다)
  refresh(animate = true) {
    for (const p of this.pads) {
      if (!p.visible && this.ready(p.track) && !this.capped(p)) p.show(animate, animate ? 0.4 : 0);
      else if (p.visible && (this.retired(p.track) || this.capped(p))) {
        p.visible = false;
        p.mesh.visible = false;
        p.setCharge(0);
        this.refundRetired(p, animate);
      }
    }
  }

  // 쉬는 줄 패드에 나눠 낸 돈은 다시 낼 길이 없다: 단계는 두고 낸 돈만 돌려준다(한 번: paid가 0이 된다)
  refundRetired(p, animate) {
    const g = this.game;
    const v = Math.floor(p.paid || 0);
    p.paid = 0;
    if (v <= 0) return;
    g.money = Math.min(MONEY_MAX, g.money + v);
    if (g.ui) {
      g.ui.shown = g.money;
      if (animate) g.ui.toast('쉬는 강화의 넣다 만 돈', `${p.track.dish} ${money(v)} 돌려받았어요`);
    }
  }

  // 지금 바닥에 뜬 패드 가운데 다음 단계가 가장 싼 것(같으면 가까운 것). 없으면 null(자동 진행·박람회 조건 안내가 쓴다)
  cheapest() {
    const pl = this.game.player;
    const d = (p) => Math.hypot(p.x - pl.x, p.z - pl.z);
    let best = null;
    for (const p of this.pads) {
      if (!p.visible) continue;
      if (!best || p.remaining < best.remaining || (p.remaining === best.remaining && d(p) < d(best))) best = p;
    }
    return best;
  }

  // 별 줄만 움직인다(패드는 game.allPads로 game이 돌린다)
  update(dt, t) {
    for (const c of this.crestList) {
      c.root.position.y = c.base + Math.sin(t * 2.2 + c.phase) * 0.04;
      for (let i = 0; i < c.stars.length; i++) c.stars[i].rotation.y = Math.sin(t * 1.6 + i * 0.7) * 0.5;
    }
  }

  // 요리 한 개 값(황금이 아닌 것). 알림에 쓴다
  priceNow(track) {
    return this.game.dishPrice({ userData: { kind: track.kind, gold: false } });
  }

  // 한 단계 올린다(패드에 값을 다 냈을 때)
  levelUp(pad) {
    const g = this.game;
    if (this.capped(pad) || this.retired(pad.track)) return;
    const tr = pad.track;
    const before = this.priceNow(tr);
    pad.setLevel(Math.min(MASTERY.maxLevel, pad.level + 1));
    // 밟고 선 채로 다음 단계 값이 빨려 들어가지 않게: 한 발 나갔다 다시 밟아야 받는다(보통 패드의 발밑 패드 규칙과 같다)
    pad.rearm();
    // 강화 단계의 합은 박람회 조건이다: 이번 프레임에 골라 둔 추천 패드(game.recNow)는 다시 고른다
    g.recNow = undefined;
    g.stats.masteryLevels++;
    this.apply(tr.id, true);
    // 짧은 축하(보이는 성장): 패드는 작게 한 번 튀고, 꽃가루는 패드가 아니라 좋아진 설비(별 줄 자리) 둘레에 낮게 내린다.
    // 꽃가루 수(60)를 바꾸지 않는다. 꽃가루는 quiet 밖에서 뿌려 여기에 쓰는 난수가 1·2단계 판의 난수 차례에 들어 있다.
    pad.popping = true;
    g.tweens.animate(0.4, (k) => pad.mesh.scale.setScalar(1 + (g.reduceMotion ? 0 : Math.sin(k * Math.PI) * 0.1)), { onDone: () => (pad.popping = false) });
    const [cx, ch, cz] = tr.crest;
    _p.set(cx, DECK_Y + ch + 0.2, cz);
    g.particles.emit(_p, { count: 60, colors: ['#ffd34d', '#ffffff', '#ffe9a0', '#ff8fb1'], speed: 1.7, up: 2.2, size: 0.07, life: 1.0, gravity: -5, drag: 1.6, flat: true, floor: DECK_Y + 0.02 });
    g.audio.unlock(1);
    g.audio.sparkleNotes(0.12);
    g.cheer(0.6, 1.2);
    g.buzz([20, 30, 20]);
    if (!g.reduceMotion) g.shake = Math.max(g.shake || 0, 0.3);
    // 알림은 처음엔 패드의 쓰임, 단계 끝 조건을 채우는 동안은 강화 단계, 그 뒤엔 오른 값을 보여 준다.
    // 박람회·대관식은 강화 합을, 4~6단계 끝은 그 강화 줄 하나의 단계를 보여 준다('왕의 파티까지 모둠 강화 Lv.1/2').
    const lv = pad.level;
    const after = this.priceNow(tr);
    const need = this.expoNeed();
    const total = this.total();
    // 이 강화 줄 하나의 단계가 아직 안 연 단계 끝의 조건인가('moduumLv'·'whaleLv'·'courseLv')
    const lvKey = `${tr.id}Lv`;
    const lvNeed = g.needGoal(lvKey);
    // 처음 한 번의 안내는 실제로 뜰 때 적는다(ui.toast의 once: 줄에서 버려지면 다음 단계 때 다시). 이미 줄에서 기다리면 다시 달지 않는다
    const first = g.canNotifyOnce('mastery');
    let sub;
    if (first) sub = '강화 패드는 사라지지 않아요 · 계속 올릴 수 있어요';
    else if (need && total <= need) sub = `${g.finaleName(g.needGoalId('mastery'))}까지 강화 ${total}/${need}`;
    else if (lvNeed && lv <= lvNeed) sub = `${g.finaleName(g.needGoalId(lvKey))}까지 ${g.needCell(lvKey, lvNeed)}`;
    else sub = `${tr.dish} ${tr.unit} $${before.toLocaleString('en-US')} → $${after.toLocaleString('en-US')}`;
    g.ui.toast(`${tr.name} Lv.${lv}!`, sub, '', first ? 'mastery' : null);
    // 좋아진 설비 위에 한 개 값의 변화와 모양 문턱(showoff.js level)
    if (g.showoff) g.showoff.level(tr, lv, before, after);
    if (this.capped(pad)) this.refresh(false);
    g.save();
  }

  // 아직 열지 않은 단계 끝(박람회, 그 뒤로는 대관식)의 강화 합 조건(없거나 다 열었으면 0). 4~6단계 끝은
  // 강화 줄 하나의 단계('moduumLv' 등)를 본다(levelUp)
  expoNeed() {
    return this.game.needGoal('mastery');
  }

  // 그 단계에 맞게 보이게 한다: 요리 그림(Lv.1에 한 번), 설비 위 별 줄, 식당 메뉴판 값.
  // 덮밥 강화는 요리 마당의 솥·선반·창구·손님도 그 단계로 맞춘다(kitchen.setDonLevel). 산 때(levelUp), 불러온 판(restore, game.restore가
  // 해금을 다 세운 뒤, kitchen.restore보다 먼저 부른다: 넓어진 칸에 저장된 덮밥이 다 들어간다), 단계 건너뛰기(debugJump)가 다 여기를 지난다
  apply(id, animate = false) {
    const g = this.game;
    const p = this.byId[id];
    if (!p || p.level <= 0) return;
    upgradeDish(p.track.kind);
    // 단계 문턱의 요리 모양(보이는 성장): Lv.3 금테, Lv.5 금박. 그림만이라 styleDish가 quiet 안에서 짓는다.
    // 4~6단계 줄(모둠·고래·코스)은 그 단계 모듈이 그린다(src/stages.js setMasteryLv, 그림만이라 quiet 안에서).
    const look = { rim: p.level >= 3, leaf: p.level >= 5 };
    styleDish(p.track.kind, look);
    const M = trackStage(p.track) >= 4 ? g.modFor(p.track.when[0]) : null;
    if (M && M.setMasteryLv) quiet(() => g.guard('setMasteryLv', () => M.setMasteryLv(p.track.id, p.level, animate)));
    this.setCrest(p, animate);
    if ((p.track.kind === 'gui' || p.track.kind === 'jeon') && g.kitchen) g.kitchen.redrawMenu();
    if (id === 'don' && g.kitchen) g.kitchen.setDonLevel(p.level, animate);
  }

  // 설비 위에 뜨는 별 줄(카메라를 본다). 처음 1단계가 될 때 짓는다
  setCrest(p, animate) {
    const g = this.game;
    const id = p.track.id;
    let c = this.crests[id];
    if (!c) {
      const A = starAssets();
      const [x, h, z] = p.track.crest;
      const root = new THREE.Group();
      root.position.set(x, DECK_Y + h, z);
      root.rotation.y = CAMERA.yaw;
      const stars = [];
      for (let i = 0; i < 5; i++) {
        const m = new THREE.Mesh(A.geo, A.mats[0]);
        m.visible = false;
        root.add(m);
        stars.push(m);
      }
      g.scene.add(root);
      c = { root, stars, base: DECK_Y + h, phase: this.crestList.length * 1.7 };
      this.crests[id] = c;
      this.crestList.push(c);
    }
    const { n, tier } = crestOf(p.level);
    const mat = starAssets().mats[tier];
    c.stars.forEach((m, i) => {
      m.visible = i < n;
      m.material = mat;
      m.position.x = (i - (n - 1) / 2) * STAR_GAP;
    });
    if (animate && n > 0) {
      g.popIn(c.stars[n - 1], 0.45);
      c.root.getWorldPosition(_p);
      g.particles.emit(_p, { count: 18, colors: [STAR_TIERS[tier].color, '#ffffff'], speed: 1.6, up: 1.4, size: 0.06, life: 0.7 });
    }
  }

  // 저장 칸: 트랙마다 { lv: 단계, paid: 다음 단계에 나눠 낸 돈 }
  serialize() {
    const out = {};
    for (const p of this.pads) out[p.track.id] = { lv: p.level, paid: p.paid };
    return out;
  }

  // 저장의 mastery 칸을 읽는다(game.restore가 해금을 다 세운 뒤, 패드를 띄우기 전에 부른다). 칸이 없는 저장은 다 0단계.
  // 손댄 값: 단계는 0~maxLevel 정수로 자르고, 그 패드가 뜰 해금(when)이 없으면 0단계·낸 돈 없음으로 둔다.
  // 낸 돈은 0 ~ 다음 값 - 1로 자르고, 그보다 더 낸 몫(값을 내린 뒤의 저장)은 돌려줄 돈으로 셈해 돌려준다(보통 패드와 같다)
  restore(d) {
    const src = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    let refund = 0;
    for (const p of this.pads) {
      const e = src[p.track.id] && typeof src[p.track.id] === 'object' ? src[p.track.id] : {};
      const ok = p.track.when.every((id) => this.game.unlocked.has(id));
      const lv = Math.floor(saveNum(e.lv));
      p.setLevel(ok && Number.isFinite(lv) ? Math.max(0, Math.min(MASTERY.maxLevel, lv)) : 0);
      const v = ok ? saveNum(e.paid) : NaN;
      p.paid = v > 0 ? Math.min(p.def.cost - 1, Math.floor(v)) : 0;
      if (Number.isFinite(v) && v > p.paid && v <= MONEY_MAX) refund += Math.floor(v - p.paid);
      // 쉬는 줄과 상한에 닿은 줄의 낸 돈은 다 돌려준다
      if ((this.retired(p.track) || this.capped(p)) && p.paid > 0) {
        refund += p.paid;
        p.paid = 0;
      }
    }
    for (const p of this.pads) this.apply(p.track.id, false);
    return refund;
  }

  // 계획 화면의 '강화' 줄(treeui.js). 칸 모양은 treeState 한 칸과 같고 mastery·level·now가 더 있다
  treeState() {
    const g = this.game;
    // 3단계부터의 줄(대뱃살 강화, 4~6단계 줄)은 그 단계 문을 연 뒤에만 보인다(1·2단계 계획 화면은 세 줄).
    return this.pads.filter((p) => { const s = trackStage(p.track); return s < 3 || g.unlocked.has(STAGES[s - 1].door); }).map((p) => {
      const t = p.track;
      const visible = p.visible;
      return {
        id: p.def.id,
        mastery: true,
        level: p.level,
        name: t.name,
        desc: `${t.desc} · 사라지지 않고 계속 올릴 수 있어요`,
        icon: t.icon,
        cost: p.def.cost,
        remaining: p.remaining,
        owned: false,
        visible,
        affordable: visible && g.money >= p.remaining,
        missing: visible ? [] : t.when.filter((id) => !g.unlocked.has(id)),
        lock: null,
        hint: null,
        rec: false,
        final: false,
        stage2: true,
        // 지금 한 개 값(황금 아닌 것): 상세 칸 '지금 Lv.2 · 구이 한 판 $79', 최근 판매로 잰 한 단계 몫이 있으면 함께
        now: `${t.dish} ${t.unit} $${this.priceNow(t).toLocaleString('en-US')}${this.gainPerMin(t) !== null ? ` · ${this.gainText(t)}` : ''}`,
      };
    });
  }
}
