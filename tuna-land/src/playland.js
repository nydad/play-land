// play land 사이트(GitHub Pages)에서만 쓴다: ../hub/build.mjs가 PLAY_LAND_SITE=1로 빌드해 사이트의 tuna-land/에 올린다.
// 거기서는 허브의 서비스 워커(../sw.js) 하나가 허브와 두 게임을 오프라인으로 열고, 메뉴와 시작 화면에 허브로 돌아가는 단추가 있다.
// 따로 올리는 빌드(Firebase, GitHub Pages 사본)에는 둘 다 없다.
export const PLAY_LAND = typeof __PLAY_LAND__ === 'boolean' && __PLAY_LAND__;
const HUB_URL = '../';

// save: 떠나기 전에 진행을 저장한다(시작 전이면 아무것도 쓰지 않는다: Game.save)
export function initPlayLand({ save }) {
  if (!PLAY_LAND) return;
  const back = (cls) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `${cls} hub-back`;
    b.textContent = '← play land';
    b.addEventListener('click', (e) => {
      // 시작 화면을 누르면 게임이 시작된다: 이 단추의 클릭은 거기까지 번지지 않게 한다
      e.stopPropagation();
      save();
      location.assign(HUB_URL);
    });
    return b;
  };
  // 메뉴: '처음부터 다시' 위. 시작 화면: '새 캠프로 시작' 옆
  document.getElementById('btn-reset').before(back('ghost'));
  document.querySelector('#start .start-links').append(back('textlink'));
  // 가로 폰(css/menu.css의 같은 조건)에서는 메뉴 단추를 카드 왼쪽 위 구석에 둔다: 한 줄을 더 쓰면 844×390에서 메뉴가 스크롤된다
  const style = document.createElement('style');
  style.textContent = '@media (max-height: 480px) and (orientation: landscape) {'
    + ' #menu .card { position: relative; }'
    + ' #menu .card > .hub-back { position: absolute; top: 18px; left: 18px; padding: 6px 16px; font-size: 16px; } }';
  document.head.append(style);
  // https와 사이트 검사용 localhost에서만, 안드로이드 앱 안에서는 쓰지 않는다
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || local) && !globalThis.Capacitor?.isNativePlatform?.()) {
    const register = () => navigator.serviceWorker.register(`${HUB_URL}sw.js`).catch(() => {});
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register);
  }
}
