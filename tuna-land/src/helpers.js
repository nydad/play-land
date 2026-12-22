// 일꾼: 정해진 더미에서 집어 정해진 판매대에 내려놓기를 끝없이 반복한다.
// 서빙 일꾼(그릴 출구 → 식당 창구)도 같은 일꾼이다: 품 크기·걸음·생김새만 넘겨받는다.
// source.keep(): 더미에 남겨 둘 개수(없으면 0). 서빙 일꾼이 솥에 넣을 구이를 남기는 데 쓴다.
// 빈 더미나 꽉 찬 받는 곳은 설비가 알린다. 기다리는 일꾼에게까지 말풍선을 붙이면 할 일처럼 보인다.
// 승진한 일꾼이 윗 등급 몫을 남길 때는 승진 효과가 보이도록 '요리 몫은 남겨요'를 잠깐 띄운다.
// source.max(): 이번에 들고 갈 최대 개수(없으면 품 크기). 받을 곳의 빈자리만큼만 집게 할 때 쓴다
// sink.divert(): 내려놓을 곳이 1초 넘게 막혔을 때 대신 갈 곳(없으면 null: 그 자리에서 기다린다)
// plan(h): 일을 고르는 일꾼(덮밥 일꾼). 빈손으로 더미에 가기 전마다 { source, sink }를 고르고, null이면 rest 자리에서 기다린다.
//   이런 일꾼은 더미가 비었으면 빈손으로 오래 서 있지 않고 다시 고른다
// sink.via / sink.back: 받는 곳으로 갈 때 거쳐 가는 자리와, 내려놓고 돌아설 때 거쳐 가는 자리(일꾼은 곧게 걸어서, 사이에 기둥·발판이 있는
//   길은 둘러 가게 한다. 3단계 먹이 일꾼: 정어리 상자 ↔ 가두리 1호 사이의 해체대·받침 기둥)
//
// ───── 일판 ─────
// 일꾼 하나가 여러 일을 들고, 빈손으로 돌아설 때마다 점수가 가장 높은 일을 고른다(makePlanner). 일(job)은
//   { id, tier, source, sink, want(h), stock(h), primary?, ok?(), held?(h), bonus?() }
//   source: { stack, stand, kind?, zone? } 집는 곳. sink: { stand, canAccept(), push(m), kind?, zone?, via?, back?, divert? } 내려놓는 곳.
//   want(h): 받는 곳이 지금 더 받을 수(다른 일꾼이 잡아 둔 몫은 일판이 뺀다), stock(h): 집는 곳에서 지금 집어도 되는 수(남길 몫은 일이 뺀다).
//   primary: 그 일꾼의 제 일, ok(): 지금 할 수 있는 일인가(설비가 없으면 false), held(h): 윗 등급 몫으로 남겨 둔 수(승진 일꾼 말풍선),
//   bonus(): 급할 때 더하는 점수(미식가가 빈 창구에서 기다리는 덮밥 등. 보통 0)
// 점수 = min(want, stock, 품)/품 + 0.25(제 일) + 0.1(지난번과 같은 일) − 걸음/40(지금 자리 → 집는 곳 → 받는 곳). 0.34 이상인 가장 높은 일
// (같으면 목록 앞, 난수 없음), 없으면 쉬는 자리에서 0.5초마다 다시 고른다(값은 ECON.core.board).
// 몫 잡기(claims)는 고른 수만큼 집는 곳과 받는 곳에 잡아 둔다. 일판 일꾼끼리는 그 몫을 빼고 보니 turnKeep이 필요 없다.
// 집으면 집는 몫이 줄고, 내려놓으면 받는 몫이 준다. 다 내려놓거나 일을 놓으면 풀린다(release).
// 시장·항구는 game.helperJobs('worker3', jobs, { rest })로 일꾼에게 일 목록을 붙인다.
import * as THREE from 'three';
import { DECK_Y, ECON } from './config.js';
import { Stack, layouts } from './stack.js';
import { STEAK_H } from './art/items.js';
import { Lean } from './player.js';
import { paint, merge, lathe, torus, at } from './art/geo.js';
import { registerIcon } from './textures.js';
import { quiet } from './fx.js';

// 같은 더미에서 번갈아 받기: 일꾼 me가 남겨 둘 장수. 맞은편 일꾼 rival이 더미 앞에서 받는 중이고(품에 자리가 있고) 그쪽 받는 곳이
// 막히지 않았으면(blocked가 아니면) 덜 든 쪽이 다음 장을 받는다(같으면 rival 차례: 1장 남긴다). 주방 보조 ↔ 일꾼 2호, 포장 일꾼 ↔ 일꾼 3호.
// 일판 일꾼은 잡아 둔 몫으로 나눈다. 맞은편이 일판 일꾼이면 이 셈은 0이다.
export function turnKeep(rival, me, blocked) {
  if (!rival || rival.planner || me.planner || rival.state !== 'load' || rival.carry.full || blocked) return 0;
  return rival.carry.count <= me.carry.count ? 1 : 0;
}

// 일 등급은 스테이크 한 장 값의 차례다. name은 'table'·'grill'·'sushi'·'packer'·'hauler'이고 ECON.core.tier를 읽는다.
// 4단계부터 모자란 곳 먼저 나르기는 등급이 아니라 그 단계의 일 점수(party.js crewJobs)가 맡는다
export function tierOf(game, name) {
  void game;
  return ECON.core.tier[name];
}

// 몫 잡기의 열쇠: 집는 곳은 그 더미(stack), 받는 곳은 sink.key(없으면 sink.stack, 그것도 없으면 sink 자체)
const srcKey = (job) => job.srcKey || job.source.stack || job.source;
const dstKey = (job) => job.dstKey || job.sink.key || job.sink.stack || job.sink;

// 게임마다 하나인 일판: 누가 어디에 몫을 잡았나(일꾼·나눔 일꾼), 붙은 일 목록(planner)들
class Board {
  constructor(game) {
    this.game = game;
    // 주인(일꾼·나눔 일꾼) → { src, srcN, dst, dstN, tier }
    this.claims = new Map();
    this.planners = new Set();
  }

  // 주인 owner가 src에서 srcN개를 집어 dst에 dstN개를 내려놓을 몫을 잡는다(앞서 잡은 몫은 바꾼다). tier: 그 일의 등급
  claim(owner, src, srcN, dst, dstN, tier = 0) {
    this.claims.set(owner, { src, srcN: Math.max(0, srcN), dst, dstN: Math.max(0, dstN), tier });
  }

  release(owner) {
    this.claims.delete(owner);
  }

  // 집었다(n개): 집는 몫이 준다
  took(owner, n = 1) {
    const c = this.claims.get(owner);
    if (c) c.srcN = Math.max(0, c.srcN - n);
  }

  // 집는 곳을 떠났다: 더 집을 몫은 풀고, 받는 곳 몫은 실제로 든 수로
  loaded(owner, n) {
    const c = this.claims.get(owner);
    if (!c) return;
    c.srcN = 0;
    c.dstN = Math.max(0, n);
  }

  // 내려놓았다(n개): 받는 몫이 준다
  gave(owner, n = 1) {
    const c = this.claims.get(owner);
    if (c) c.dstN = Math.max(0, c.dstN - n);
  }

  // 받는 곳을 바꿨다(막혀서 돌렸다)
  redirect(owner, dst, n, tier) {
    const c = this.claims.get(owner);
    if (c) Object.assign(c, { dst, dstN: Math.max(0, n), srcN: 0, tier: tier ?? c.tier });
    else this.claim(owner, null, 0, dst, n, tier || 0);
  }

  // key(더미)에서 except 말고 다른 주인이 집으려고 잡아 둔 수
  onSource(key, except = null) {
    let n = 0;
    for (const [o, c] of this.claims) if (o !== except && c.src === key) n += c.srcN;
    return n;
  }

  // key(받는 곳)에 except 말고 다른 주인이 내려놓으려고 잡아 둔 수
  onSink(key, except = null) {
    let n = 0;
    for (const [o, c] of this.claims) if (o !== except && c.dst === key) n += c.dstN;
    return n;
  }

  // 더미 key를 tier보다 윗 등급이 바라는 수: 그 더미에서 집는 윗 등급 일들(일판에 붙은 일)의 받는 곳 빈자리(이미 잡힌 몫 빼고) +
  // 윗 등급 주인(나눔 일꾼)이 그 더미에 잡아 둔 몫(실어 갈 몫·실어 올 몫). 승진 일꾼의 판매대 일이 reserve를 남길지 이것으로 정한다
  wantAbove(key, tier) {
    let n = 0;
    const seen = new Set();
    for (const p of this.planners) {
      for (const j of p.jobs) {
        if (!(j.tier > tier) || srcKey(j) !== key) continue;
        const dk = dstKey(j);
        if (seen.has(dk)) continue;
        seen.add(dk);
        if (j.ok && !j.ok()) continue;
        n += Math.max(0, j.want() - this.onSink(dk));
      }
    }
    for (const c of this.claims.values()) if (c.tier > tier && (c.src === key || c.dst === key)) n += c.src === key ? c.srcN : c.dstN;
    return n;
  }

  // 더미 key에서 집는 일 가운데 tier보다 윗 등급이고 받는 곳에 자리가 있는(이미 잡힌 몫 빼고) 일의 가장 높은 등급(없으면 0).
  // 나눔 일꾼이 '가장 비싼 쟁반이 굶는 더미'를 가장 모자라게 본다(game.heapNeed의 top)
  topAbove(key, tier) {
    let top = 0;
    for (const p of this.planners) {
      for (const j of p.jobs) {
        const t = j.tier;
        if (!(t > tier) || !(t > top) || srcKey(j) !== key) continue;
        if (j.ok && !j.ok()) continue;
        if (j.want() - this.onSink(dstKey(j)) > 0) top = t;
      }
    }
    return top;
  }
}

const BOARDS = new WeakMap();
// 게임 하나의 일판(처음 부를 때 짓는다). 나눔 일꾼(hauler.js)도 이것으로 몫을 잡는다
export function boardOf(game) {
  let b = BOARDS.get(game);
  if (!b) BOARDS.set(game, (b = new Board(game)));
  return b;
}

// 일 목록 하나로 일을 고르는 셈(planner). 일꾼(Helper)이 h.planner로 들고, 빈손으로 돌아설 때마다 plan(h)를 부른다.
// opts: { rest: [x, z] 할 일이 없을 때 서는 자리 }. 돌려주는 것: { jobs, rest, plan(h), release(h), add(job), units(h, job), loadMax(h), avail(h), divert(h) }
export function makePlanner(jobs, opts = {}) {
  const C = () => ECON.core.board;
  const planner = {
    jobs: [...(jobs || [])],
    rest: opts.rest || null,
    // 지난 plan에서 윗 등급 몫으로 남겨 둔 수(승진 일꾼 말풍선)
    held: 0,
    add(job) {
      this.jobs.push(job);
      return job;
    },
    // 일꾼 h가 일 j로 이번에 옮길 수: 받을 자리(남이 잡은 몫 빼고)·집을 수(남이 잡은 몫 빼고)·품 가운데 가장 작은 것
    units(h, j) {
      const bd = boardOf(h.game);
      const want = j.want(h) - bd.onSink(dstKey(j), h);
      const stock = j.stock(h) - bd.onSource(srcKey(j), h);
      return Math.max(0, Math.min(want, stock, h.carry.capacity));
    },
    // 고른 일의 몫을 잡고 돌려준다. 할 일이 없으면 몫을 풀고 null을 돌려준다.
    plan(h) {
      const bd = boardOf(h.game);
      bd.planners.add(this);
      bd.release(h);
      const c = C();
      const cap = Math.max(1, h.carry.capacity);
      const p = h.root.position;
      let best = null;
      let bestN = 0;
      let bestScore = -Infinity;
      let held = 0;
      for (const j of this.jobs) {
        if (j.ok && !j.ok()) continue;
        if (j.held) held = Math.max(held, j.held(h));
        const n = this.units(h, j);
        if (n < 1) continue;
        const s = j.source.stand;
        const d = j.sink.stand;
        const walk = Math.hypot(s[0] - p.x, s[1] - p.z) + Math.hypot(d[0] - s[0], d[1] - s[1]);
        const score = Math.min(n, cap) / cap + (j.primary ? c.primary : 0) + (h.lastJob === j.id ? c.same : 0) - walk / c.walk + (j.bonus ? j.bonus() : 0);
        if (score > bestScore) {
          best = j;
          bestN = n;
          bestScore = score;
        }
      }
      this.held = held;
      if (!best || bestScore < c.pick) return null;
      bd.claim(h, srcKey(best), bestN, dstKey(best), bestN, best.tier || 0);
      h.lastJob = best.id;
      return best;
    },
    release(h) {
      boardOf(h.game).release(h);
    },
    // 집는 동안: 이번에 들고 갈 최대 수(받는 곳 빈자리에서 남이 잡은 몫을 뺀 것, 품까지)
    loadMax(h) {
      const j = h.job;
      if (!j) return h.carry.capacity;
      const want = j.want(h) - boardOf(h.game).onSink(dstKey(j), h);
      return Math.max(0, Math.min(h.carry.capacity, want));
    },
    // 집는 동안: 더 집어도 되는 수(남이 잡은 몫·남길 몫 빼고)
    avail(h) {
      const j = h.job;
      if (!j) return 0;
      return j.stock(h) - boardOf(h.game).onSource(srcKey(j), h);
    },
    // 든 것을 내려놓을 곳이 막혔다: 같은 물건을 받는 다른 일 가운데 자리가 있는 것(가장 많이 받고 가까운 것). 없으면 null
    divert(h) {
      const kind = h.carry.kind;
      if (!kind) return null;
      const bd = boardOf(h.game);
      const p = h.root.position;
      const n = h.carry.count;
      let best = null;
      let bestScore = -Infinity;
      for (const j of this.jobs) {
        if (j.sink === h.sink || (j.ok && !j.ok())) continue;
        const k = j.kind || j.sink.kind || j.source.kind;
        if (k && k !== kind) continue;
        if (!j.sink.canAccept()) continue;
        const room = j.want(h) - bd.onSink(dstKey(j), h);
        if (room < 1) continue;
        const d = j.sink.stand;
        const score = Math.min(room, n) / Math.max(1, n) - Math.hypot(d[0] - p.x, d[1] - p.z) / C().walk;
        if (score > bestScore) {
          best = j;
          bestScore = score;
        }
      }
      if (best) bd.redirect(h, dstKey(best), n, best.tier || 0);
      return best;
    },
  };
  return planner;
}

// 더미의 빈자리: 일(job)의 want를 짓는 도우미
export const roomOf = (stack) => Math.max(0, stack.capacity - stack.count);

export class Helper {
  // carry: 한 번에 드는 수, speed: 걷는 속도, avatar: 미리 만든 생김새(없으면 목도리 색만 다른 일꾼)
  // planner: 일판(makePlanner). 있으면 plan 대신 일판으로 일을 고르고 몫을 잡는다(useJobs로 나중에 붙여도 된다)
  constructor(game, { start, source, sink, label, scarf, via = null, tableIdx = 0, carry = ECON.helperCarry, speed = ECON.helperSpeed, avatar = null, plan = null, rest = null, planner = null }) {
    this.game = game;
    this.avatar = avatar || game.people.makeHelper(scarf);
    this.root = this.avatar.root;
    this.root.position.set(start[0], DECK_Y, start[1]);
    game.scene.add(this.root);
    // 요리도 스테이크와 두께가 같아서(DISH_H = STEAK_H) 같은 탑 배치를 쓴다
    this.carry = new Stack(game, this.avatar.carry, layouts.tower(STEAK_H), carry);
    // 처음 받은 품(승진 품의 바탕: Promotion)
    this.carry0 = carry;
    this.walkSpeed = speed;
    this.lean = new Lean(this.avatar.carry);
    this.source = source;
    this.sink = sink;
    this.label = label;
    this.tableIdx = tableIdx;
    // 일꾼은 장애물을 모르고 곧게 걷는다: 첫 출근길에 탑을 뚫지 않게 거쳐 갈 자리
    this.via = via ? via.map(([x, z]) => [x, z]) : [];
    this.state = 'toSource';
    this.t = 0;
    this.idle = 0;
    this.speed = 0;
    // 일을 고르는 일꾼: 고른 일이 있나(빈손으로 돌아설 때마다 다시 고른다), 내려놓을 곳이 막힌 시간
    this.plan = plan;
    this.rest = rest;
    this.planned = false;
    this.blockT = 0;
    // 일판의 일 목록과 지금 하는 일, 지난번 일의 id, 다시 고르기까지 남은 초, '요리 몫은 남겨요' 말풍선 시계다.
    this.planner = null;
    this.job = null;
    this.lastJob = null;
    this.planT = 0;
    this.keepT = 0;
    this.keepGap = 0;
    // 승진 전 품과 입힌 앞치마·머리띠다. 다른 강화가 품을 바꾸면 그 값을 새 바탕으로 본다.
    this.promo = null;
    // 지금 거쳐 가는 길(sink.via·sink.back에서 한 번씩 채운다)
    this.route = [];
    if (planner) this.usePlanner(planner);
    // 이름표로 찾는 일꾼 목록(game.helperJobs가 쓴다)
    if (game.crew && label) game.crew.set(label, this);
    game.popIn(this.root);
  }

  // 일판을 붙인다(일 목록 jobs, opts: { rest }). 들고 있던 짐은 지금 받는 곳에 마저 내려놓고, 다음 빈손부터 일판으로 고른다
  useJobs(jobs, opts = {}) {
    return this.usePlanner(makePlanner(jobs, opts));
  }

  usePlanner(planner) {
    const bd = boardOf(this.game);
    if (this.planner) bd.planners.delete(this.planner);
    bd.planners.add(planner);
    this.planner = planner;
    if (planner.rest) this.rest = planner.rest;
    else if (!this.rest && this.source) this.rest = [this.source.stand[0], this.source.stand[1]];
    // 집으러 가던 빈손이면 지금 고른 일을 버리고 다시 고른다(들고 가던 짐은 그대로 내려놓는다)
    if (this.carry.empty && this.state !== 'unload' && this.state !== 'toSink') {
      bd.release(this);
      this.job = null;
      this.planned = false;
      this.planT = 0;
      if (this.state === 'load') this.state = 'toSource';
    }
    return planner;
  }

  // 받는 곳으로 떠난다(거쳐 갈 길이 있으면 그 길부터)
  goSink() {
    this.state = 'toSink';
    this.route = this.sink && this.sink.via ? this.sink.via.map(([x, z]) => [x, z]) : [];
    if (this.planner) boardOf(this.game).loaded(this, this.carry.count);
  }

  // 일판: 지금 일을 놓는다(몫을 풀고 빈손이면 다시 고른다)
  dropJob() {
    if (this.planner) this.planner.release(this);
    this.job = null;
    this.planned = false;
    this.planT = 0;
  }

  moveToward(x, z, dt) {
    const p = this.root.position;
    const dx = x - p.x;
    const dz = z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.08) {
      this.speed = 0;
      return true;
    }
    const sp = this.walkSpeed;
    const step = Math.min(d, sp * dt);
    p.x += (dx / d) * step;
    p.z += (dz / d) * step;
    const yaw = Math.atan2(dx, dz);
    this.root.rotation.y += Math.atan2(Math.sin(yaw - this.root.rotation.y), Math.cos(yaw - this.root.rotation.y)) * Math.min(1, dt * 12);
    this.speed = sp;
    return false;
  }

  update(dt, t) {
    this.t -= dt;
    const P = this.planner;
    // 일을 고르는 일꾼은 빈손으로 더미에 가기 전에 이번 일을 고른다(첫 출근길을 다 걸은 뒤). 일판은 할 일이 없으면 replan초마다 다시
    if (P) {
      if (this.state === 'toSource' && !this.planned && !this.via.length && this.carry.empty) {
        this.planT -= dt;
        if (this.planT <= 0) {
          this.planT = ECON.core.board.replan;
          const job = P.plan(this);
          if (job) {
            this.job = job;
            this.source = job.source;
            this.sink = job.sink;
            this.planned = true;
            this.planT = 0;
          }
          // 승진 일꾼이 윗 등급 몫을 남기느라 판매대 일을 덜 했다: 잠깐 '요리 몫은 남겨요'
          if (P.held > 0 && this.promo && this.keepGap <= 0) {
            this.keepT = ECON.core.promo.bubble;
            this.keepGap = ECON.core.promo.bubbleGap;
          }
        }
      }
    } else if (this.plan && this.state === 'toSource' && !this.planned && !this.via.length && this.carry.empty) {
      const job = this.plan(this);
      if (job) {
        this.source = job.source;
        this.sink = job.sink;
        this.planned = true;
      }
    }
    const src = this.source;
    const sink = this.sink;
    switch (this.state) {
      case 'toSource':
        if (this.via.length) {
          if (this.moveToward(this.via[0][0], this.via[0][1], dt)) this.via.shift();
        } else if (this.route.length) {
          // 내려놓고 돌아서는 길(sink.back): 쉬러 가든 집으러 가든 먼저 걷는다
          if (this.moveToward(this.route[0][0], this.route[0][1], dt)) this.route.shift();
        } else if ((this.plan || P) && !this.planned) {
          // 할 일이 없다: 쉬는 자리에서 기다린다
          if (this.rest) this.moveToward(this.rest[0], this.rest[1], dt);
          else this.speed = 0;
        } else if (this.moveToward(src.stand[0], src.stand[1], dt)) {
          this.state = 'load';
          if (this.plan || P) this.idle = 0;
        }
        break;
      case 'load': {
        // 일판 일꾼은 받는 곳 빈자리(남이 잡은 몫 빼고)까지만 들고, 남이 잡은 몫·남길 몫은 집지 않는다
        const max = P ? P.loadMax(this) : src.max ? Math.min(this.carry.capacity, src.max()) : this.carry.capacity;
        const avail = P ? P.avail(this) : src.stack.count - (src.keep ? src.keep() : 0);
        if (this.carry.full || (this.carry.count > 0 && this.carry.count >= max)) this.goSink();
        else if (max > 0 && avail > 0 && src.stack.count > 0) {
          this.idle = 0;
          if (this.t <= 0) {
            this.carry.add(src.stack.take(), { dur: 0.24, arc: 0.6 });
            if (P) boardOf(this.game).took(this);
            this.t = 0.12;
          }
        } else {
          this.idle += dt;
          if (this.carry.count > 0 && this.idle > 0.7) this.goSink();
          else if ((this.plan || P) && this.carry.count === 0 && this.idle > 0.5) {
            // 고른 일이 그새 없어졌다(플레이어가 먼저 집어 갔다 등): 빈손으로 서 있지 않고 다시 고른다
            this.state = 'toSource';
            this.planned = false;
            if (P) this.dropJob();
          }
        }
        break;
      }
      case 'toSink':
        if (this.route.length) {
          if (this.moveToward(this.route[0][0], this.route[0][1], dt)) this.route.shift();
        } else if (this.moveToward(sink.stand[0], sink.stand[1], dt)) this.state = 'unload';
        break;
      case 'unload':
        if (this.carry.empty) {
          this.state = 'toSource';
          this.planned = false;
          this.blockT = 0;
          this.route = sink.back ? sink.back.map(([x, z]) => [x, z]) : [];
          if (P) this.dropJob();
        } else if (sink.canAccept()) {
          this.blockT = 0;
          if (this.t <= 0) {
            sink.push(this.carry.take());
            if (P) boardOf(this.game).gave(this);
            this.t = 0.12;
          }
        } else {
          // 내려놓을 곳이 영영 안 풀릴 수 있으면(덮밥 솥 출구가 꽉 차 솥이 멈췄다) 1초 뒤 다른 곳으로 돌린다.
          // 일판 일꾼은 같은 물건을 받는 다른 일의 받는 곳으로(내 판매대가 막혔으면 다른 판매대)
          this.blockT += dt;
          let alt = sink.divert && this.blockT > 1 ? sink.divert() : null;
          // 받는 곳이 바뀌었으면 일판의 받는 몫도 그리로 옮긴다(남들이 막힌 곳을 아직 채워지는 곳으로 보지 않게)
          if (alt && P) boardOf(this.game).redirect(this, alt.key || alt.stack || alt, this.carry.count);
          if (!alt && P && this.blockT > ECON.core.board.divert) {
            const j = P.divert(this);
            if (j) {
              this.job = j;
              alt = j.sink;
            }
          }
          if (alt) {
            this.sink = alt;
            this.goSink();
            this.blockT = 0;
          }
        }
        break;
      default:
        break;
    }
    this.avatar.update(dt, this.speed, this.carry.count > 0);
    this.lean.update(dt, 0, this.speed > 0.3 ? -0.07 : 0, Math.abs(Math.sin(this.avatar.phase)) * 0.03 * (this.speed > 0.3 ? 1 : 0));
    if (this.promo) this.promo.update(this, dt);
    if (this.keepGap > 0) this.keepGap -= dt;
    if (this.keepT > 0) {
      this.keepT -= dt;
      // 여럿이 한꺼번에 남겨도 말은 앞사람 하나만 한다: 같은 말풍선이 겹쳐 화면을 덮지 않게
      if (this.game.helpers.find((h) => h.keepT > 0) === this) {
        const p = this.root.position;
        _kp.set(p.x, DECK_Y + 2.05, p.z);
        this.game.ui.bubble(`keep-${this.label}`, _kp, '요리 몫은 남겨요', 'happy');
      }
    }
  }

  // 승진: 품을 늘리고(Promotion) 캠프 조는 앞치마·머리띠, 시장 조는 별 모자 띠를 단다
  promote(crew, animate = false) {
    if (!this.promo) {
      // 옷은 그림만이라 quiet 안에서 짓는다(물체 uuid가 게임 난수를 먹으면 1·2단계 판의 난수 차례가 밀린다)
      this.promo = quiet(() => new Promotion(this, crew));
      if (animate) this.game.popIn(this.promo.root, 0.5);
    }
    this.promo.sync(this);
  }
}

const _kp = new THREE.Vector3();

// ───────────── 승진 표시 ─────────────
// 일꾼 몸(survivor.js 인스턴스)은 셰이더가 움직여서 매달 뼈대가 없다: 옷은 일꾼 root에 따로 달고, 셰이더의 몸통 흔들림(엉덩이 축 기울기·
// 걸음 위아래·좌우 뒤뚱)과 고개(목 축)를 같은 식으로 따라 한다. 모델 공간(발바닥 0, 키 1)의 자리는 survivor.js 값 그대로
const HIP = 0.3;
const NECK = 0.655;
const HAT = 0.808;
// 몸통 윤곽 [반지름, 높이](survivor.js buildSurvivor의 파카 윤곽)
const TORSO = [[0.0, 0.245], [0.15, 0.247], [0.188, 0.262], [0.192, 0.3], [0.178, 0.4], [0.164, 0.5], [0.152, 0.57], [0.126, 0.63], [0.07, 0.666], [0.0, 0.674]];
const torsoR = (y) => {
  for (let i = 1; i < TORSO.length; i++) {
    if (TORSO[i][1] < y) continue;
    const [r0, y0] = TORSO[i - 1];
    const [r1, y1] = TORSO[i];
    return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1);
  }
  return 0;
};
// 승진 옷 색: 캠프 조는 생지 앞치마 + 흰 머리띠(빨간 매듭: 주방 보조의 빨간 모자 위에서도 읽히게 띠는 희다), 시장 조(반장)는 남색 모자 띠에 금빛 별
const DRESS = { apron: '#f2e6cc', apronTie: '#b9875a', band: '#f4f1ea', knot: '#d8433a', star: '#f2c14e', starBand: '#26466d' };
let DRESS_MAT = null;
const dressMat = () => DRESS_MAT || (DRESS_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }));

// 몸통 앞쪽을 감싸는 판(ys 높이들, 앞에서 ±half 라디안, 몸에서 lift 띄움). 몸통처럼 z 0.86배
function sheet(ys, half, lift) {
  const g = lathe(ys.map((y) => [torsoR(y) + lift, y]), 12, -half, half * 2);
  g.scale(1, 1, 0.86);
  return g;
}

// crew 'camp': 몸통(앞치마)과 머리(머리띠) 조각, 'market': 머리(별 모자 띠)만
function dressGeo(crew) {
  const body = [];
  const head = [];
  if (crew === 'camp') {
    body.push(paint(sheet([0.27, 0.3, 0.34, 0.38, 0.42, 0.448], 0.92, 0.016), { color: DRESS.apron, shade: (p) => 0.84 + 0.16 * THREE.MathUtils.smoothstep(p.y, 0.27, 0.36) }));
    body.push(paint(sheet([0.43, 0.47, 0.51, 0.55, 0.584], 0.52, 0.015), { color: DRESS.apron, shade: (p) => 0.9 + 0.1 * THREE.MathUtils.smoothstep(p.y, 0.45, 0.56) }));
    const tie = lathe([[torsoR(0.422) + 0.016, 0.422], [torsoR(0.428) + 0.022, 0.428], [torsoR(0.448) + 0.022, 0.448], [torsoR(0.454) + 0.016, 0.454]], 28);
    tie.scale(1, 1, 0.86);
    body.push(paint(tie, { color: DRESS.apronTie }));
    // 머리띠: 비니 접은 단 위를 두르고, 뒤통수에 매듭과 짧은 끈 둘
    const band = torus(0.158, 0.017, 6, 28);
    band.scale(1, 1, 0.98);
    head.push(paint(at(band, 0, HAT + 0.006, -0.003), { color: DRESS.band }));
    const knot = new THREE.SphereGeometry(0.026, 8, 6);
    head.push(paint(at(knot, 0, HAT + 0.006, -0.16), { color: DRESS.knot }));
    for (const s of [-1, 1]) {
      const tail = new THREE.BoxGeometry(0.03, 0.085, 0.012);
      tail.rotateZ(s * 0.5);
      tail.rotateX(-0.35);
      head.push(paint(at(tail, s * 0.03, HAT - 0.04, -0.172), { color: DRESS.knot }));
    }
  } else {
    // 반장: 비니 접은 단 위로 남색 띠, 이마 앞에 금빛 별
    const band = torus(0.158, 0.018, 6, 28);
    head.push(paint(at(band, 0, HAT + 0.008, -0.003), { color: DRESS.starBand }));
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 0.026 : 0.058;
      if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    sh.closePath();
    const star = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
    star.rotateX(-0.18);
    head.push(paint(at(star, 0, HAT + 0.03, 0.15), { color: DRESS.star }));
  }
  const mk = (list) => {
    if (!list.length) return null;
    const m = new THREE.Mesh(merge(list), dressMat());
    m.castShadow = true;
    return m;
  };
  return { body: mk(body), head: mk(head) };
}
const DRESS_GEO = {};

// 승진: 품(처음 품 × carryMul. 산 차례와 상관없이 업그레이드 품과 견줘 큰 쪽)과 옷
class Promotion {
  constructor(h, crew) {
    this.crew = crew;
    this.cap = Math.round((h.carry0 || h.carry.capacity) * ECON.core.promo.carryMul);
    const geo = DRESS_GEO[crew] || (DRESS_GEO[crew] = dressGeo(crew));
    this.root = new THREE.Group();
    this.root.scale.setScalar(h.avatar.size || 1);
    // 엉덩이 축(기울기·뒤뚱) → 몸통 조각, 그 안의 목 축(고개) → 머리 조각
    this.hip = new THREE.Group();
    this.hip.rotation.order = 'XYZ';
    const inner = new THREE.Group();
    inner.position.y = -HIP;
    this.neck = new THREE.Group();
    this.neck.position.y = NECK;
    this.neck.rotation.order = 'XZY';
    const headIn = new THREE.Group();
    headIn.position.y = -NECK;
    if (geo.body) inner.add(geo.body.clone());
    if (geo.head) headIn.add(geo.head.clone());
    this.neck.add(headIn);
    inner.add(this.neck);
    this.hip.add(inner);
    this.root.add(this.hip);
    h.root.add(this.root);
    this.follow(h.avatar);
  }

  // 품: 승진 품보다 작으면 승진 품으로(더 큰 업그레이드 품은 그대로 둔다)
  sync(h) {
    if (h.carry.capacity < this.cap) h.carry.capacity = this.cap;
  }

  update(h) {
    this.sync(h);
    this.follow(h.avatar);
  }

  // survivor.js computePose의 몸통·머리 흔들림(응원 점프는 일꾼에게 없다)
  follow(a) {
    const walk = Math.min(1, Math.max(0, a.walk));
    const run = Math.min(1, Math.max(0, a.walk - 1));
    const lift = Math.min(1, Math.max(0, a.carryW - 1));
    const carry = Math.min(1, Math.max(0, a.carryW)) * (1 - lift);
    const sw = Math.sin(a.phase);
    const bob = Math.abs(sw) * (0.026 * walk + 0.018 * run) + Math.sin(a.t * 2.4) * 0.0035;
    this.hip.position.y = HIP + bob;
    this.hip.rotation.set((a.lean || 0) + 0.13 * run + 0.045 * walk - 0.04 * carry, 0, sw * 0.035 * walk);
    this.neck.rotation.set(Math.sin(a.t * 1.7) * 0.035 - carry * 0.05 + lift * 0.06, sw * 0.05 * walk, Math.sin(a.t * 1.1) * 0.03);
  }
}

// ───────────── 패드 그림 ─────────────
// 나눔 일꾼: 높은 더미에서 낮은 더미로 넘어가는 화살표. 승진: 일꾼(머리띠 / 별)과 위로 꺾쇠
function crewGlyph(g, kit, mark) {
  g.beginPath();
  g.arc(-8, -14, 17, 0, 7);
  g.fill();
  kit.roundRect(g, -34, 6, 52, 36, 15);
  g.fill();
  g.fillStyle = kit.dark;
  if (mark === 'band') g.fillRect(-26, -22, 36, 8);
  else g.fillRect(-26, -30, 36, 8);
  g.fillStyle = '#fff';
  if (mark === 'star') {
    g.fillStyle = '#f6c344';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 7 : 16;
      const x = -8 + Math.cos(a) * r;
      const y = -46 + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.fillStyle = '#fff';
  }
  // 위로 꺾쇠 둘(승진)
  g.lineWidth = 8;
  for (const y of [-6, 12]) {
    g.beginPath();
    g.moveTo(26, y + 10);
    g.lineTo(38, y - 2);
    g.lineTo(50, y + 10);
    g.stroke();
  }
}
registerIcon('hauler', (g, kit) => {
  for (let i = 0; i < 4; i++) {
    kit.roundRect(g, -46, 30 - i * 14, 34, 11, 4);
    g.fill();
  }
  for (let i = 0; i < 2; i++) {
    kit.roundRect(g, 12, 30 - i * 14, 34, 11, 4);
    g.fill();
  }
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(-26, -34);
  g.quadraticCurveTo(4, -52, 28, -14);
  g.stroke();
  g.beginPath();
  g.moveTo(14, -18);
  g.lineTo(30, -8);
  g.lineTo(34, -28);
  g.stroke();
});
registerIcon('promo1', (g, kit) => crewGlyph(g, kit, 'band'));
registerIcon('promo2', (g, kit) => crewGlyph(g, kit, 'star'));
