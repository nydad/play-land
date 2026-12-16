// play land 사이트(GitHub Pages)에서만 쓴다: ../hub/build.mjs가 PLAY_LAND_SITE=1로 빌드해 사이트의 swoosh-otter/에 올린다.
// 거기서는 허브의 서비스 워커(../sw.js) 하나가 허브와 게임들을 오프라인으로 열고, 시작 화면과 멈춤 메뉴에 허브로 돌아가는 단추가 있다.
// 따로 빌드한 한 장짜리 HTML에는 둘 다 없다.
export const PLAY_LAND = typeof __PLAY_LAND__ === 'boolean' && __PLAY_LAND__;
const HUB_URL = '../';

// save: 떠나기 전에 진행을 저장한다
export function initPlayLand({ save }) {
  if (!PLAY_LAND) return;
  const back = (cls) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `${cls} hub-back`;
    b.textContent = '← play land';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      save();
      location.assign(HUB_URL);
    });
    return b;
  };
  document.querySelector('#title .start-links').append(back('textlink'));
  document.querySelector('#pause .menu').append(back('btn ghost'));
  // https와 사이트 검사용 localhost에서만, 안드로이드 앱 안에서는 쓰지 않는다
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || local) && !globalThis.Capacitor?.isNativePlatform?.()) {
    const register = () => navigator.serviceWorker.register(`${HUB_URL}sw.js`).catch(() => {});
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register);
  }
}
