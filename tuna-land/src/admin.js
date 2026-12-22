import { LAYOUT, MARKET, STAGES } from './config.js';

// 비밀번호는 빌드에 그대로 들어 있다: 보안이 아니라 실수로 들어가지 않게 막는 문이다
const PASSWORD = '0512';
const SPAWNS = {
  1: LAYOUT.playerStart,
  2: [MARKET.sushi.spot.x, MARKET.sushi.spot.z + 1.5],
  3: [-26, -1.6],
  4: [-7.5, -4.6],
};

// 저장된 캠프가 이미 열려 있으면 고른 단계를 들고 한 번 새로고침해 빈 연습 판에서 시작한다
const { tunaAdminStage, ...pageState } = history.state || {};
export const adminStage = STAGES.find(({ n }) => n === tunaAdminStage);
if (adminStage) history.replaceState(pageState, '');

export function restartForAdmin({ n }) {
  history.replaceState({ ...history.state, tunaAdminStage: n }, '');
  location.reload();
}

export function buyAdminDoor(dock, stage) {
  const game = dock.game;
  if (stage.door) {
    const pad = game.padById.get(stage.door);
    game.spend(pad.remaining);
    pad.paid = pad.def.cost;
    game.addMoney(Math.floor(pad.def.cost / 10));
    pad.complete();
  }
  const [x, z] = SPAWNS[stage.n];
  // 다음 마디에 뜨는 패드의 자리까지 비워 둔다.
  for (let r = 0; r <= 10; r++) {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const sx = x + dx * 0.5;
      const sz = z + dz * 0.5;
      if (game.walkable(sx, sz, 0.38) && !game.allPads.some((p) => p.inside(sx, sz))) {
        dock.teleport(sx, sz);
        return;
      }
    }
  }
}

export function initAdmin({ canOpen, onSelect }) {
  const button = document.getElementById('btn-admin');
  const dialog = document.getElementById('admin-dialog');
  const login = document.getElementById('admin-login');
  const password = document.getElementById('admin-password');
  const error = document.getElementById('admin-error');
  const stages = document.getElementById('admin-stages');

  for (const stage of STAGES) {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.className = 'ghost';
    choice.textContent = `${stage.n}단계 · ${stage.name}`;
    choice.addEventListener('click', () => {
      dialog.close();
      onSelect(stage);
    });
    stages.append(choice);
  }

  button.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!canOpen()) return;
    login.reset();
    password.removeAttribute('aria-invalid');
    error.hidden = true;
    login.hidden = false;
    stages.hidden = true;
    dialog.showModal();
  });
  dialog.addEventListener('click', (e) => e.stopPropagation());
  dialog.addEventListener('close', () => {
    if (canOpen()) button.focus();
  });
  document.getElementById('btn-admin-close').addEventListener('click', () => dialog.close());
  // 폼 전송을 막는 액자(iframe) 안에서도 되도록 확인 단추의 누름에서 살핀다(엔터도 이 단추를 누른다)
  login.querySelector('[type=submit]').addEventListener('click', (e) => {
    e.preventDefault();
    if (password.value !== PASSWORD) {
      error.hidden = false;
      password.setAttribute('aria-invalid', 'true');
      password.focus();
      password.select();
      return;
    }
    login.reset();
    login.hidden = true;
    stages.hidden = false;
    stages.firstElementChild.focus();
  });
}
