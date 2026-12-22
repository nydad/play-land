// 4단계 「참치랜드」 단계 모듈(코드 이름 land). 등록표와 계약은 src/stages.js, 값은 src/config/stage4.js.
//
// 지금은 뼈대다: 문·공원 터·해금 차례·저장·안내가 돌고, 바다 놀이(출항·바다 친구)와 놀이기구 그림은 아직 없다.
// 바다 놀이가 들어오면 친구를 사귄 순간 befriend(n)을 부르고, botPlay를 지운다.
//
//   출항(seagate) → 공원 터를 고르고 바닥을 깐다(world.clearPark). 울타리는 아직 닫혀 있다
//   첫 친구       → 울타리 토막이 열려 공원에 걸어 들어간다(openPark)
//   친구 셋       → 놀이기구 셋이 다 서고 공원 광장에 끝 패드(개장의 밤)가 뜬다
import { DECK_Y, PARK, STAGES, UNLOCKS } from './config.js';
import { StageModule, registerStage, stageIds, DOOR_TEACH } from './stages.js';
import { registerIcon } from './textures.js';
import { PARK_ICONS } from './art/park.js';
import { fireworks } from './fireworks.js';

for (const [name, draw] of Object.entries(PARK_ICONS)) registerIcon(name, draw);

const LAND = UNLOCKS.filter((u) => stageIds(4).has(u.id));
const DOOR = LAND[0];
const STAGE = STAGES.find((s) => s.key === 'land');
// 친구 하나에 놀이기구 하나(마디 차례)
const RIDES = LAND.filter((u) => u.by === 'play').map((u) => u.id);
const GATE = PARK.gate;
// 배를 타는 자리: 출항 패드 자리
const DOCK = DOOR.pad;
// 공원이 열린 뒤 울타리 줄을 막는 칸의 두께: 열린 토막 말고는 울타리를 못 넘는다(걸음 반지름 0.38까지 더해 한 걸음에 건너뛸 수 없는 폭이 된다)
const FENCE = 0.2;
// 화면 과녁이 공원 끝에서 이만큼 안쪽에 멈춘다(요리 마당 끝과 CAMERA.bounds.zYard의 사이와 같다)
const VIEW_IN = 2.6;
// 임시 봇(botPlay): 놀이 시간 이만큼(초)마다 친구 하나
const BOT_EVERY = 20;

export class Land extends StageModule {
  static ids = stageIds(4);

  build(animate) {
    const g = this.game;
    this.open = false;
    this.botT = 0;
    if (!Number.isFinite(g.stats.friends)) g.stats.friends = 0;
    g.world.clearPark(animate);
    g.decor.removePark(animate);
    // 요리 마당 바닥 끝자락과 겹치는 자리에서 깜빡이지 않게 조금 낮게 깐다
    g.camp.addArea('park', PARK, animate, DECK_Y - 0.004, 'park');
  }

  get friends() {
    return this.game.stats.friends;
  }

  onUnlock(id, animate) {
    const g = this.game;
    const k = RIDES.indexOf(id);
    if (k >= 0) {
      // 해금이 먼저 온 판(불러오기·debugJump)도 친구 수가 맞게
      g.stats.friends = Math.max(this.friends, k + 1);
      this.openPark(animate);
    }
    if (id === 'grandnight' && animate) fireworks(g, [LAND.at(-1).pad, [PARK.x0 + 3, 28], [PARK.x1 - 3, 28]], 12);
  }

  // 바다 친구를 n마리째까지 사귀었다: 세고, 그만큼의 놀이기구를 차례대로 세운다
  befriend(n) {
    const g = this.game;
    n = Math.max(this.friends, Math.min(RIDES.length, Math.floor(n) || 0));
    g.stats.friends = n;
    for (const id of RIDES.slice(0, n)) g.unlock(id);
  }

  // 울타리 토막을 걷고 공원을 걸을 바닥에 넣는다(한 번)
  openPark(animate) {
    if (this.open) return;
    this.open = true;
    const g = this.game;
    g.camp.openGap(GATE.x0, GATE.x1, PARK.z0 - 0.1, PARK.z0 + 0.1, animate);
    g.walkRects.push([PARK.x0, PARK.x1, PARK.z0, PARK.z1]);
    g.obstacles.push({ x0: PARK.x0 - 1, x1: GATE.x0, z0: PARK.z0, z1: PARK.z0 + FENCE }, { x0: GATE.x1, x1: PARK.x1 + 1, z0: PARK.z0, z1: PARK.z0 + FENCE });
  }

  // ───────────── 안내 ─────────────
  teach() {
    return !this.friends && this.doorAge() < DOOR_TEACH.first ? { key: 'lt0', text: STAGE.first, at: DOCK, here: false, must: true } : null;
  }

  playGoal(id) {
    const def = LAND.find((u) => u.id === id);
    return { text: `${def.name} · 바다 친구 ${this.friends}/${RIDES.length}`, at: DOCK, ratio: this.friends / RIDES.length };
  }

  todo() {
    return this.friends < RIDES.length ? [{ kind: 'boat', text: STAGE.first, at: DOCK }] : null;
  }

  finaleNeeds(n) {
    if (n.friends === undefined || this.friends >= n.friends) return null;
    return { at: DOCK, text: `바다 친구 ${this.friends}/${n.friends} · ${STAGE.first}` };
  }

  // ───────────── 화면 ─────────────
  cameraBounds(cb) {
    if (this.open) cb.z1 = Math.max(cb.z1, PARK.z1 - VIEW_IN);
  }

  navSpots() {
    if (!this.open) return [];
    return LAND.filter((u) => u.pad[1] > PARK.z0).map((u) => ({ name: u.name, x: u.pad[0], z: u.pad[1], r: 0.5, ch: 'R' }));
  }

  // ───────────── 진행 ─────────────
  update(dt, t) {
    super.update(dt, t);
    if (this.game.autopilot.enabled) this.botPlay(dt);
  }

  // 임시: 바다 놀이가 없는 동안 봇 판(tests: stagesmoke·끝까지 가는 판)이 게임을 끝낼 수 있게, 봇이 켜져 있으면 때마다 친구를 하나 준다.
  // 봇의 decide()는 안내 힌트도 부르므로(사람 판) botIntents가 아니라 여기서 한다. 바다 놀이가 들어오면 지운다.
  // 살 순서(route)를 받은 봇은 그 순서의 다음 것이 놀이기구일 때만 친구를 받는다(빈 순서면 아무것도 열지 않는다)
  botPlay(dt) {
    if (this.friends >= RIDES.length) return;
    const { route } = this.game.autopilot;
    if (route && route.find((id) => !this.game.unlocked.has(id)) !== RIDES[this.friends]) return;
    this.botT += dt;
    if (this.botT < BOT_EVERY) return;
    this.botT = 0;
    this.befriend(this.friends + 1);
  }

  // ───────────── 저장 ─────────────
  serialize() {
    return { friends: this.friends };
  }

  // 해금을 다 세운 뒤에 온다. 친구 수는 세운 놀이기구 수를 따른다: 둘이 어긋난 저장에서 다음 친구를 못 사귀는 일이 없게
  restore(d) {
    void d;
    this.game.stats.friends = RIDES.filter((id) => this.game.unlocked.has(id)).length;
  }
}

registerStage('land', Land);
