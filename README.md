# play land

브라우저에서 바로 하는 게임 모음이다. 첫 화면(허브)에서 게임을 고른다. 폰에서는 'play land' 앱 하나로 깔리고, 한 번 열고 나면 인터넷 없이도 두 게임을 한다.

- 주소: <https://nydad.github.io/play-land/> (GitHub Pages, `gh-pages` 브랜치)
- 안드로이드 APK: <https://nydad.github.io/play-land/apk/play-land.apk> (허브의 설치 칸에 링크가 있다)

| 게임 | 폴더 | 한 줄 | 플레이 |
| --- | --- | --- | --- |
| 도토리 수비대 (Acorn Guard) | [acorn-guard/](acorn-guard/) | 가을 숲에서 도토리를 줍고 초소를 키우는 3D 타워 디펜스. 다섯 장(약 1시간)을 지나 대왕 곰에게서 곳간을 지킨다. 후반은 길마다 맞는 초소와 운이 함께 승패를 가른다 | <https://nydad.github.io/play-land/acorn-guard/> · [안드로이드 APK(게임 하나)](https://nydad.github.io/play-land/apk/acorn-guard.apk) · <https://acorn-defense.web.app/> (Firebase) |
| 참치랜드 (Tuna Land) | [tuna-land/](tuna-land/) | 참치를 잡아 손질하고 팔아서 작은 캠프를 참치랜드로 키우는 3D 아케이드 경영 게임 | <https://nydad.github.io/play-land/tuna-land/> · <https://tuna-land.web.app/> (Firebase) |

게임 하나를 띄우고 고치는 법은 각 폴더의 README에 있다. 게임마다 빌드·검사·배포(Firebase, APK)는 그 폴더 안에서 따로 한다. 참치랜드라면(도토리 수비대는 `cd acorn-guard`):

```bash
cd tuna-land
npm ci
npm run dev
```

## 사이트(play land) 만들기

GitHub Pages에 올리는 것은 [hub/](hub/)가 만드는 `site-dist/` 폴더 하나다. 허브와 두 게임이 한 주소(`nydad.github.io/play-land/`) 아래에서 서비스 워커 하나, 매니페스트 하나를 함께 쓴다.

```bash
(cd acorn-guard && npm ci) && (cd tuna-land && npm ci)   # 게임 패키지(한 번)
cd hub
npm run site                                # 두 게임을 사이트용으로 빌드하고 ../site-dist/를 만든다
npm ci && npx playwright install chromium   # 검사용 Playwright(한 번)
npm test                                    # site-dist/를 /play-land/ 아래로 띄워 브라우저로 검사(포트 5303)
```

`site-dist/`(git에 올리지 않는다):

| 경로 | 무엇 |
| --- | --- |
| `index.html`, `hub.css`, `hub.js` | 허브: 게임 카드(간판, 이름, 한 줄, 버전, 플레이 단추)와 앱 설치 칸 |
| `manifest.webmanifest`, `icon.svg`, `icon-*.png`, `apple-touch-icon.png` | 'play land' 앱(`display: standalone`, 범위 `./`) |
| `sw.js` | 사이트의 서비스 워커 하나(캐시 `play-land-v1`) |
| `acorn-guard/`, `tuna-land/` | 사이트용 게임 빌드(`PLAY_LAND_SITE=1`). 페이지가 허브의 매니페스트를 가리키고, 메뉴에 `← play land` 단추가 있다 |
| `acorn-guard/sw.js` | v2.0이 깔아 둔 게임 전용 서비스 워커를 물리는 사본(`hub/acorn-guard-sw.js`) |
| `apk/` | APK 파일(있을 때만) |
| `.nojekyll` | Jekyll 끄기 |

- 카드의 버전은 각 게임의 `package.json`에서 읽는다.
- APK는 git에 올리지 않는다. `hub/apk/`에 두거나(`play-land.apk`, 옛 링크용 `acorn-guard.apk`) `PLAY_LAND_APK_DIR=<폴더> npm run site`로 다른 폴더를 준다. `play-land.apk`가 있으면 허브에 크기를 적고, 없으면 빌드가 경고하고 링크만 남는다. 지금 사이트에 있는 도토리 수비대 APK는 `git show origin/gh-pages:apk/acorn-guard.apk > hub/apk/acorn-guard.apk`로 꺼내 둔다(사이트를 통째로 바꿔 올리므로 빠뜨리면 옛 링크가 끊긴다).
- 올리기: `site-dist/` 안의 파일을 그대로 `gh-pages` 브랜치 뿌리에 커밋한다. 서비스 워커와 옛 워커 물리기는 [acorn-guard/docs/DEPLOY.md](acorn-guard/docs/DEPLOY.md)의 'play land 사이트'에 있다.
- 아이콘은 `hub/icon.svg`에서 `npm run icons`로 다시 그린다. 허브 스크린숏은 `npm run shots -- <폴더>`.

## 오프라인과 저장

- 허브를 한 번 열면 서비스 워커가 허브와 두 게임(페이지, 간판, 아이콘, 도토리 수비대 글꼴)을 받아 둔다. 그 뒤로는 인터넷 없이 어느 게임이든 열린다. 페이지는 인터넷을 먼저 보고(4초 안에 답이 없으면 받아 둔 판), 나머지 파일은 받아 둔 것을 주고 뒤에서 새로 받는다.
- 참치랜드의 글꼴(Google Fonts)은 처음 받을 때 같이 받아 둔다. 받아 둔 것 없이 인터넷이 끊기면 기본 글꼴로 돈다.
- 저장은 게임마다 이 주소(`nydad.github.io`)의 브라우저 저장소에 남는다. Firebase 주소에서 하던 판과는 따로다. 허브로 돌아가도 판은 남는다(도토리 수비대는 마지막 저장 지점부터, 참치랜드는 떠난 그 자리부터).
