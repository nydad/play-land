// 낮잠 물범(뼈대): 두둑한 돈더미 위에서 자다가, 돈을 챙기면 깨서 배로 미끄러지며 동전을 흘린다
export class Seal {
  constructor(game) {
    this.game = game;
    this.state = 'off';
  }

  // 봇과 안내가 갈 동전 하나({ x, z }) 또는 null
  target() {
    return null;
  }

  update(dt, t) {
    void dt;
    void t;
  }

  // 배·놀이기구를 타거나 판을 새로 놓을 때: 하던 것을 치운다
  reset() {
    this.state = 'off';
  }
}
