# 참치랜드: 검사

검사는 두 갈래다. 브라우저 없이 설정 파일만 읽는 검사와, 빌드한 `dist/index.html`을 헤드리스 크로미움(Playwright)으로 여는 검사다.
브라우저 검사는 그래픽 카드 없이 CPU(SwiftShader)로 그려서 느리다. 브라우저 검사는 한 번에 하나씩 돌린다. 둘 넘게 겹치면 모두 몇 배 느려지고, 실시간에 기대는 검사(키보드 이동, 알림 순서)가 흔들린다.

## 준비

### 리눅스·macOS

```bash
npm ci
npx playwright install --with-deps chromium     # 리눅스(macOS는 --with-deps 없이)
npm run build                                   # dist/index.html
export OFFLINE=1 FONT_CACHE=~/fontcache
```

글꼴 사본(`FONT_CACHE`)은 한 번만 받아 둔다.

```bash
mkdir -p ~/fontcache && cd ~/fontcache
curl -sSA "Mozilla/5.0 Chrome/126" -o jua.css "https://fonts.googleapis.com/css2?family=Jua&display=swap"
grep -o 'https://fonts.gstatic.com[^)]*' jua.css | sort -u | xargs -n1 curl -sSO
```

### Windows PowerShell

```powershell
npm ci
npx playwright install chromium
npm run build
$env:OFFLINE = "1"; $env:FONT_CACHE = "$HOME\fontcache"
```

글꼴 사본:

```powershell
New-Item -ItemType Directory -Force "$HOME\fontcache" | Out-Null; Set-Location "$HOME\fontcache"
curl.exe -sSA "Mozilla/5.0 Chrome/126" -o jua.css "https://fonts.googleapis.com/css2?family=Jua&display=swap"
Select-String -Path jua.css -Pattern 'https://fonts.gstatic.com[^)]*' -AllMatches |
  ForEach-Object { $_.Matches.Value } | Sort-Object -Unique | ForEach-Object { curl.exe -sSO $_ }
```

PowerShell에서는 `OFFLINE=1 node …` 꼴 대신 위처럼 `$env:`로 먼저 정한 뒤 `node …`를 돌린다. 한 구역만 고를 때도 `$env:ONLY = "K"; node tests/regress.mjs`처럼 쓴다.

### OFFLINE과 FONT_CACHE

- `OFFLINE=1`이면 검사가 바깥 망을 쓰지 않는다(`tests/offline.mjs`). Google Fonts 요청은 `FONT_CACHE` 폴더의 사본으로 답한다.
- 사본이 없으면 빈 스타일시트로 답하고 기본 글꼴로 돈다. 그러면 글자 폭을 보는 검사(W·U·Y·Z 구역 등)가 틀릴 수 있다.
- 게임은 글꼴 말고는 바깥에 요청하지 않는다. 다른 바깥 요청이 생기면 검사가 실패로 본다.

## 도구

| 명령 | 보는 것 | 브라우저 |
| --- | --- | --- |
| `npm test` | 브라우저 없는 검사 다섯(`tree` · `unlock-table` · `sail` · `giants` · `track`)을 한 번에 | 없음 |
| `node tests/tree.mjs` | 해금표 규칙: 선행, 차례 구성(한 차례 1~3개), 패드 겹침·바닥, 강화 패드, 4단계 계약, 옛 값 표, 패키지 버전. 끝 줄에 단계별 값 합 | 없음 |
| `node tests/unlock-table.mjs` | 해금표를 마크다운으로 뽑는다(값·차례·선행·조건) | 없음 |
| `node tests/sail.mjs` | 항해 엔진(`sailcore.js`·`seafish.js`)을 그림 없이 돌린다: 여러 손(잘하는 손·떨리는 손·가만히)의 마릿수와 시간, 줄·문·장애물, 개장의 밤의 황금 바다 | 없음 |
| `node tests/giants.mjs` | 바다 친구 셋과의 만남을 그림 없이 돌린다: 빈틈의 길이, 피할 수 있나, 하트 | 없음 |
| `node tests/track.mjs` | 그린 선을 하늘열차 선로로 바꾸는 규칙 | 없음 |
| `node tests/stagesmoke.mjs [dist/index.html]` | 네 단계 빠른 연기 검사: 마지막 단계를 봇이 끝까지(바다 친구 셋), 저장 → 다시 열기 | 있음 |
| `node tests/regress.mjs` (`npm run regress`) | 회귀 검사(아래 구역 표) | 있음 |
| `node tests/reload-exploits.mjs` | 다시 열기로 사건을 앞당기거나 돈을 늘리지 못하는지 | 있음 |
| `node tests/navmap.mjs [단계]` (`npm run navmap`) | 해금 차례마다 발판·더미·판매대·패드에 걸어서 닿는지(갇히는 곳 찾기). 배치를 바꿨으면 먼저 돌린다 | 있음 |
| `node tests/pages.mjs [dist]` | 하위 경로·헤더 없는 호스트와 `file://`에서 도는지(아래) | 있음 |
| `node tests/smoke.mjs <주소> [--headers]` | 서버로 띄운 게임: 아이콘·매니페스트·미리보기 그림, 콘솔 에러, 시작과 첫 진행. `--headers`면 응답 헤더(CSP 등)도 본다 | 있음 |

`regress.mjs`와 `reload-exploits.mjs`는 `DIST=다른/index.html`로 다른 빌드를 본다. 도구마다 자세한 옵션은 파일 머리 주석에 있다.

### 주소 뒤 옵션

`?bot` 자동 플레이(`?bot=lazy`, `?bot=idle`, `&route=armA,orders,…`로 순서 지정), `?nosave` 저장 안 함, `?nofx` 후처리 끔, `?dpr=1` 렌더 배율 제한, `?fixed` 자동 화질 조절 끔, `?nofun` 1~3단계의 작은 재미(썰매 타기·물범·꼬마 왕자·황금 대왕 참치) 끔.
`?bot`과 `?nosave` 판은 진짜 저장을 불러오지도 쓰지도 않는다.
검사는 `window.tunaDock` 손잡이로 게임을 다룬다(`tunaDock.jump(N)`: N단계 시작 상태로 건너뛰기). 이 손잡이를 꺼낸 판은 연습 판으로 적힌다.

## 회귀 검사

```bash
OFFLINE=1 ONLY=K node tests/regress.mjs
```

- `regress.mjs`는 A·B·P·C 구역을 돈 뒤 `tests/sections/<글자>-<이름>.mjs`를 이름순으로 불러 구역 하나씩 돈다. 구역 파일 쓰는 법은 [tests/sections/README.md](../tests/sections/README.md)에 있다.
- `ONLY=K`처럼 구역 첫 글자로 고른다. 쉼표로 여럿을 고른다(`ONLY=A,B`). 첫 글자가 같은 구역은 머리(마침표 앞)로 고른다: `ONLY=Z4`는 4단계 구역만, `ONLY=Z`는 Z로 시작하는 구역 다, `ONLY=L.`은 L만(L2 빼고).
- 긴 구역은 나눠 돌릴 수 있다: `ONLY=T T_PART=1`(~2), `ONLY=S S_PART=1`(~3).
- 구역마다 마지막 줄이 `n/m 통과`다. 실패가 있으면 `— 실패: …`로 이름을 붙인다.
- 전 구역을 한 번에 돌리면 오래 걸린다. 구역을 나눠 돌리는 것이 낫다.

| 구역 | 보는 것 |
| --- | --- |
| A | 입력·안내·패드: 시작 전 저장 안 함, 소리 단추, 키보드 이동, 패드에 멈춰 서야 사기, 안내 띠, 오래 놀아도 지오메트리가 쌓이지 않는지 |
| B | 저장·불러오기: 손질 중 참치·더미·일꾼·돈·해금이 그대로 돌아오고, 손댄 저장도 열린다 |
| P | 후처리·화질 단계: AO, 화질 내렸다 되돌리기, 블룸 빼기 |
| P2 · P3 · P4 · P5 | 1~3단계의 작은 재미: 빈 썰매 타기 · 낮잠 물범 · 꼬마 왕자 · 황금 대왕 참치 |
| C | 최고 기록·탭 숨김 |
| F | 4단계 바탕: 목표 띠와 할 일 줄, 놀아서 얻는 해금, 없앤 시설 값 돌려주기 |
| G | 봇 주방·미식가 |
| H | 더미 고르기: 대왕 참치 고기 나누기, 나눔 일꾼 |
| I | 자리 비움: 돈다발 상한(4단계 문부터 5분어치), 비운 동안 금고, 돌아오면 쏟기, 4단계 문 뒤 왕실 금고 |
| J | 시장 일판·부두 깔판 |
| K | 요리 마당·주문 썰매·저장 |
| L | 예전 저장과 규칙 번호 |
| L2 | 4.0.0 앞 저장: 옛 4·5단계 접기와 돈 돌려주기 |
| L3 | 4.1.0 저장(`tests/fixtures/saves-410/`): 옛 4~6단계 접기, 돈 돌려주기 한 번, 다시 저장해도 그대로 |
| M | 폰 카메라·조이스틱(진짜 터치 이벤트) |
| N | 완성 카드 화면 맞춤: 네 카드가 작은 폰(320×568)과 낮은 가로 화면에서 넘치지 않는지 |
| O | 묶인 해금: host를 사면 한 번만 같이 오는지, 알림 하나, host만·묶인 것만·나눠 낸 돈이 있는 옛 저장 |
| Q | 봇 규칙(해금 차례·더미·묶음 길) |
| R | 기록 링크: 링크 만들기, 받은 카드, 깨진 링크 무시, 이름 다듬기 |
| S | 보이는 성장: 산 순간 연출과 오래 남는 모양, 불러온 판에서도 그대로 |
| T | 해금 순서 무작위·예전 저장 |
| U | 캠프 계획·추천 띠·해금 순서 |
| V | 고친 결함이 되살아나지 않는지 |
| W | 폰 다듬기: 알림 크기와 자리, 안내 띠 문구 길이, 경고 말풍선 |
| X | 1단계와 2단계 부두 시장·항구 |
| Y | 3단계 참치 왕국 |
| Z4 | 4단계 참치랜드: 항해 한 번을 끝까지, 친구가 태워 오는 길과 놀이기구, 공원 길, 끝 패드, 저장(기다리는 친구·손댄 값), 깊은 바다 기록, 문 뒤 왕실 행차와 총애, 패드 자리, 폰 상태 딱지 |
| Z6 | 대왕 고래 |

## 하위 경로 검사(tests/pages.mjs)

다른 정적 호스팅(GitHub Pages처럼 `/저장소이름/` 아래에 올리고 응답 헤더를 못 정하는 곳)에서 게임이 도는지 본다.

```bash
npm run build
OFFLINE=1 node tests/pages.mjs
```

- **A. 하위 경로**: 보안 헤더 없이 작은 정적 서버가 `dist/`를 `/tuna-land/` 아래에 띄운다. 게임 화면이 뜨고, 판이 시작되고, 페이지 에러가 0이고, 자기 주소와 Google Fonts 말고는 요청이 없고, `#r=` 기록 링크가 같은 하위 경로로 돌아오는지 본다.
- **B. file://**: 같은 것을 `file://`로 연다.
- A와 B에서 받은 링크로 기록 카드를 연다. '나도 해 보기'를 누르면 주소의 `#r=`이 지워지고 시작 단추에 초점이 가는지 본다.
- 보안 정책(CSP)은 `index.html`의 `<meta>`에도 있어서 헤더가 없는 곳에서도 같게 걸린다. 이 검사가 그것을 확인한다.

## 사람만 볼 수 있는 것

- 실제 폰의 공유 창으로 기록 링크 보내기.
- 손으로 처음부터 끝까지 한 판 하기.
