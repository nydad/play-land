// 장면의 사람들(플레이어·일꾼·요리사·손님·구경꾼)을 생김새별 인스턴스 묶음으로 관리한다.
// 묶음이 차면 SurvivorBatch.add()가 던진다. 불러오는 중에 던지면 저장을 통째로 잃으니(main.js),
// 수가 미리 정해지지 않은 손님·짐꾼은 던지는 대신 null을 돌려준다. 수가 정해진 일꾼·요리사·서빙은 넘칠 일이 없어 그대로 던진다.
import { PAL } from './palette.js';
import { SurvivorBatch, Survivor, look, randomCivilianLook, SKINS } from './survivor.js';

// 미식가: 보라 코트에 금빛 모자. 바지와 피부만 손님처럼 고른다
export function gourmetLook(r = Math.random) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  return look({ coat: PAL.gourmetCoat, hat: PAL.gourmetHat, pants: pick(PAL.crowdPants), skin: pick(SKINS) });
}

// 관광객: 주황·하늘 파카에 흰 모자(관광 썰매를 타고 몰려온 손님)
export function touristLook(r = Math.random) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  return look({ coat: pick(['#f08a3c', '#3fb6d9', '#f2c94c', '#e8607a']), hat: pick(['#fff4e6', '#2f4b6e']), pants: pick(PAL.crowdPants), skin: pick(SKINS) });
}

// 3단계 귀족 손님(대뱃살 바): 보라·자주·짙은 남색 망토에 금빛·흰 모자
export function nobleLook(r = Math.random) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  return look({ coat: pick(['#6b3fa0', '#8b2f6b', '#2f3f8f', '#7a4ab8', '#a0305a']), hat: pick(['#f2c14e', '#ffe08a', '#fff4e6']), pants: pick(PAL.crowdPants), skin: pick(SKINS) });
}

// 왕(왕실 행차 썰매에 앉는다): 붉은 망토에 금빛 모자(머리 위에 작은 왕관을 따로 얹는다)
export function kingLook() {
  return look({ coat: '#c0303f', hat: '#f2c14e', pants: '#3a2a4a', skin: SKINS[0] });
}

// 나눔 일꾼의 코트·모자, 썰매 날(trim), 짐 묶음 띠(band)에 쓰는 색이다.
export const HAULER_LOOK = { coat: '#3e8e5e', hat: '#f5c542', trim: '#2f7a4f', band: '#f5c542' };

// 구경꾼 색 섞기의 난수(게임 난수와 따로 돈다: 같은 차례로 부르면 늘 같은 인파 색)
let crowdSeed = 0x6a09e667;
const crowdRand = () => {
  crowdSeed = (Math.imul(crowdSeed, 1664525) + 1013904223) >>> 0;
  return crowdSeed / 4294967296;
};

export class People {
  constructor(scene, { mobile = false } = {}) {
    this.batches = {
      player: new SurvivorBatch(scene, 'player', 1),
      // 모든 단계의 일꾼 몫에 여유를 둔다. 용량만큼 버퍼를 잡고 실제 인원만 그린다. 넘치면 add가 예외를 던진다.
      staff: new SurvivorBatch(scene, 'beanie', 18),
      // 모든 단계의 요리사와 장인 몫에 여유를 둔다. 모자·앞치마·뒤집개가 달린 변형도 같은 재질을 써 셰이더를 다시 컴파일하지 않는다.
      cook: new SurvivorBatch(scene, 'cook', 8),
      // 1~3단계에 줄을 서거나 떠나는 손님과 왕실 행차의 왕, 주문 썰매 짐꾼이 함께 쓸 자리를 잡는다.
      civ: new SurvivorBatch(scene, 'beanie', 100, { detail: 0.6 }),
      civFlap: new SurvivorBatch(scene, 'earflap', 50, { detail: 0.6 }),
      crowd: new SurvivorBatch(scene, 'beanie', 170, { detail: 0.5, headDetail: 0.6, shadow: !mobile }),
      crowdFlap: new SurvivorBatch(scene, 'earflap', 50, { detail: 0.5, headDetail: 0.6, shadow: !mobile }),
    };
    this.scene = scene;
    // 손님 묶음은 3단계 몫까지 버퍼를 잡고 왕국을 열기 전에는 왕국 전 용량(76·40)까지만 쓴다. openKingdom이 용량을 늘린다.
    // 두 묶음이 차면 손님을 건너뛰므로 같은 씨앗의 1~3단계 판이 그대로이게 이 용량으로 손님 수와 난수 차례를 지킨다.
    this.kingdomCap = { civ: this.batches.civ.capacity, civFlap: this.batches.civFlap.capacity };
    this.batches.civ.capacity = 76;
    this.batches.civFlap.capacity = 40;
  }

  // 3단계 왕국을 열었다(game.applyUnlock 'kingdom'): 손님 묶음을 3단계 몫까지 쓴다
  openKingdom() {
    for (const [k, n] of Object.entries(this.kingdomCap)) this.batches[k].capacity = n;
  }

  makePlayer() {
    return new Survivor(this.batches.player, look({ coat: PAL.playerCoat, hat: PAL.playerHat, pants: PAL.playerPants }));
  }

  makeHelper(hat = PAL.helperHat) {
    return new Survivor(this.batches.staff, look({ coat: PAL.helperCoat, hat, pants: PAL.playerPants }));
  }

  makeCook() {
    return new Survivor(this.batches.cook, look({ coat: PAL.cookCoat, hat: PAL.cookHat, pants: PAL.playerPants }));
  }

  // 초밥 장인: 요리사 모양(모자·앞치마)에 남색 코트, 흰 머리띠 모자
  makeChef() {
    return new Survivor(this.batches.cook, look({ coat: '#26466d', hat: '#f4f1ea', pants: PAL.playerPants }));
  }

  // 서빙 일꾼: 일꾼과 같은 생김새에 흰 코트, 연두 모자(플레이어의 빨간 모자와 헷갈리지 않게)
  makeServer() {
    return new Survivor(this.batches.staff, look({ coat: PAL.serverCoat, hat: PAL.serverHat, pants: PAL.playerPants }));
  }

  // 덮밥 일꾼(2단계): 일꾼과 같은 생김새에 덮밥 사발 색(남색 코트, 밥처럼 흰 모자). 흰 코트·연두 모자의 서빙 일꾼과 헷갈리지 않게
  makeBowl() {
    return new Survivor(this.batches.staff, look({ coat: '#2c4f8a', hat: '#faf6ee', pants: PAL.playerPants }));
  }

  // 썰매를 끄는 나눔 일꾼(hauler.js): 초록 코트·노란 모자로 다른 일꾼과 플레이어에게서 멀리서도 갈린다.
  // 썰매 날은 짙은 초록(HAULER_LOOK.trim), 짐 묶음 띠는 모자 노랑(band)
  makeHauler() {
    return new Survivor(this.batches.staff, look({ coat: HAULER_LOOK.coat, hat: HAULER_LOOK.hat, pants: PAL.playerPants }));
  }

  // 주문 썰매를 미는 이웃 캠프 짐꾼. 손님 묶음이 꽉 차 있으면 null(그러면 짐꾼 없이 썰매만 온다)
  makePorter() {
    const b = this.civBatch(false);
    if (!b) return null;
    const skin = SKINS[Math.floor(Math.random() * SKINS.length)];
    return new Survivor(b, look({ coat: PAL.porterCoat, hat: PAL.porterHat, pants: PAL.crowdPants[0], skin }));
  }

  // lk: 생김새(없으면 아무 손님). 두 손님 묶음이 다 차면 null: 부르는 쪽이 이번 손님을 건너뛰고 다음에 다시 부른다
  makeCustomer(r = Math.random, lk = null) {
    const b = this.civBatch(r() >= 0.7);
    if (!b) return null;
    return new Survivor(b, lk || randomCivilianLook(r));
  }

  // 같은 씨앗의 판이 그대로이게 구경꾼을 짓는 게임 난수(r) 호출 수를 지킨다.
  // 파카·모자 색은 별도 난수(crowdRand)로 섞는다. 절반쯤 파랑을 쓰고 나머지는 빨강·겨자·청록·보라를 섞어 인파를 구분한다.
  makeCrowd(r = Math.random) {
    const flap = this.batches.crowdFlap;
    const b = r() < 0.2 && flap.actors.length < flap.capacity ? flap : this.batches.crowd;
    if (b.actors.length >= b.capacity) return null;
    const lk = randomCivilianLook(r);
    if (crowdRand() < 0.55) lk.coat.set(PAL.crowdMix[Math.floor(crowdRand() * PAL.crowdMix.length)]);
    if (crowdRand() < 0.35) lk.hat.set(PAL.crowdMixHats[Math.floor(crowdRand() * PAL.crowdMixHats.length)]);
    return new Survivor(b, lk);
  }

  // 고른 손님 묶음(귀마개 모자 쪽이면 flap)이 차면 다른 쪽, 둘 다 차면 null
  civBatch(flap) {
    const { civ, civFlap } = this.batches;
    const first = flap ? civFlap : civ;
    if (first.actors.length < first.capacity) return first;
    const other = flap ? civ : civFlap;
    return other.actors.length < other.capacity ? other : null;
  }

  // fresh는 Game.render에서 장면 행렬을 갱신했음을 뜻한다(SurvivorBatch.update). for-in으로 순회해 프레임마다 Object.values 배열을 만들지 않는다.
  // party.js의 batch()와 festival.js의 festBatch()가 묶음을 더하므로 batches를 직접 돈다.
  update(fresh = false) {
    const B = this.batches;
    for (const k in B) B[k].update(fresh);
  }
}
