# v5 화면과 view를 잇는 자리

네 갈래를 합칠 때 `src/view/index.js`(와 `src/view/enemies.js`)가 불러야 하는 것. 화면 쪽은 아래가 없어도 돈다. 1부·봄숲·끝없는 숲은 `s.stage5`가 없으므로 손대지 않는다.

## 1. 한 줄짜리 (main.js)

진화 초소의 문장을 화면에 건다. `src/ui/form-icons.js`가 들어온 뒤 `src/main.js` 위쪽에:

```js
import { setFormArt } from './ui/v5/glyphs.js';
import { formIcon } from './ui/form-icons.js';
setFormArt(id => formIcon(id, { bare: true }));
```

`setFormArt`를 부르지 않으면 갈래가 저마다 제 종류의 그림(`ui/v5/glyphs.js`)을 쓴다.

## 2. 초소 모형: makeEvolved

지금 view는 `makeTower(type, level, branchId)`를 부른다. `s.stage5 != null`이면 대신

```js
makeEvolved(t.type, t.form ?? null, t.level, rigidParts)   // src/art/evolved.js, { root, parts, update }는 makeTower와 같다
```

- 모형을 갈아 끼우는 열쇠에 `t.form`을 넣는다 (`t.branchId`는 두 갈래의 소리·효과용 옛 id라 2단과 3단이 같다).
- 별(`t.stars`), 갈래 깃발, 레벨 숫자 표시는 v5에서 그리지 않는다. 단계(I·II·III)와 '진화'는 `ui/v5/world.js`가 단다.
- 미리 데우기(`warmup`): 지은 초소마다 `sim.towerInfo(id).evolve[].id`의 모형을 쉬는 틈에 만들어 둔다. 안 그러면 확인을 누른 순간 끊긴다.

## 3. 진화의 순간: playEvolve

`evolve` 이벤트 `{ towerId, plotId, family, form, level }`에서

```js
const moment = playEvolve(ctx, { x: t.x, y, z: t.z, family: e.family, level: e.level });
// moment.swap이 참이 되는 프레임에 옛 모형을 새 모형으로. moment.age를 rig.update의 evolveT로.
tickEvolves(ctx, dt);   // 매 프레임, 실제 시간. clearEvolves(ctx)는 'reset'에서.
```

이름 카드(문장, 이름, 공명)는 화면이 같은 이벤트로 2.6초(완성형) / 1.5초(2단) 띄운다. view는 글자를 띄우지 않는다. `resonance { towerId, on }`도 글은 화면이, 초소 사이 줄의 빛은 view가 맡는다.

## 4. 땅의 이음: makeLinks

- `s.links`: `[plotIdA, plotIdB]`의 배열, 한 판 동안 안 바뀐다. 터 자리는 `s.plots`의 x, z.
- 늘 흐린 줄 하나. 양쪽에 서로 다른 종류의 초소가 서면 밝게, 한쪽이라도 `t.reso`이면 하늘색(화면의 공명 색 `#7fc4e8`)으로.
- `setPlan`(5번)이 켜져 있으면 그 터에 닿은 줄만 밝히고 나머지는 물린다.

## 5. 고르는 동안의 예고: view.setPlan

```js
view.setPlan({ plotId, family, form, range } | null)
```

판이 열려 있거나 카드를 고를 때마다 부른다. `family === null`이면 아직 안 고른 것(터만 밝힌다), `form`은 고른 갈래나 `null`. `range`(m)의 고리와 4번의 줄을 그린다. 이 함수가 없으면 main.js가 옛 `setBuildPreview(plotId, range, family)`를 부른다.

## 6. 이미 쓰고 있는 것 (이름을 바꾸지 말 것)

- `view.worldToScreen(x, y, z)`: 단계 표시, 도둑 핀, 이웃 표시.
- `view.setSideShift(px)`: 가로 화면에서 판이 왼쪽을 덮는 동안 판의 절반만큼.
- 판이 열리면 `ui.timeScale(dt)`가 0.25, 위험 고르기에서는 0이다. main.js가 sim과 view의 dt에 곱한다. `playEvolve`만 실제 시간으로 돌린다.

## 7. 도둑과 대장

- 자루를 문 놈은 `e.home === true`, `e.sack`(곳간 몫, 1-16)이다. `view/enemies.js`는 시험판의 `e.pouch`(도토리)로만 자루를 그리므로 `(e.pouch > 0 || e.sack > 0)`으로 넓힌다. 크기는 `e.sack`의 제곱근쯤.
- 화면은 도둑마다 붉은 자루 핀을 하나 단다(가까운 다섯까지). 같은 자리에 view가 글자를 더 얹지 않는다.
- `s.hero.boost`: 대장이 받치는 초소의 id나 `null`. 그 초소에 고리 하나. 화면은 아래 띠에 `×1.3`을 쓴다.
- v5에서는 곳간 수치 간판, 터 위의 값, '짓기' 고리의 글자를 view가 띄우지 않는다.

## 8. 연출 기획(V5-DIRECTION) 뒤로 바뀐 것

- **글은 하나.** `ui.v5Banner({ grade, title, line, tone, ms })`. tone은 `good` `bad` `link` 또는 비움. main.js가 view를 만들 때 `createView`의 `onBanner`와 `view.setBanner?.(fn)`으로 건넨다. 같은 사건의 글은 화면이 이미 낸다(`moments.js`): view가 같은 제목을 또 내면 3초 안에는 무시된다. 글이 조금 달라도 key의 앞머리(`evolve reso boss tell phase open down set bell chase lost asleep rollBoss still win loss`)가 같으면 1.6초 안에는 먼저 온 쪽만 뜨고 진동도 한 번이다. `ui.v5Banner(null)`은 아무 일도 안 한다.
- **시간.** `view.timeScale()`과 판의 0.25는 곱하지 않고 작은 쪽을 쓴다(main.js).
- **이름 카드.** 진화 이벤트 뒤 460ms에 뜬다(playEvolve의 `swap`과 같은 때). 판은 160ms에 내려간다. 2단 이름은 초소 위(y 3.4m)에 붙는다.
- **끝.** 이김 1.6초에 `지켰다`, 2.9초에 카드(5판 2.6초·5초). 짐 0.9초에 `곳간이 비었다`, 2.3초에 카드. 카드는 아래에 앉으므로 view가 보여 줄 것은 화면 위 40%에 둔다. 그동안 HUD와 초소 표시는 숨는다.
- **곳간 30 아래.** 화면 쪽 붉은 번쩍임(`.v-flash`)은 없앴다. 가장자리의 숨은 view의 postfx가 맡는다. 화면은 곳간 칸만 붉게 한다.
- **첫 화면.** 1판 소개는 아래 38%를 쓴다. `s.set.kind === 'fence'`이면 0.8초에 `울타리가 낡았다`가 뜬다.
- **진동**은 `src/ui/haptics.js` 하나다. view는 떨지 않는다.
- **그림.** `src/ui/v5/art/`의 이름에 판 번호가 든 webp/png(`stage-1.webp`)가 있으면 스테이지 카드가 그것을 깐다. 없으면 길 그림을 그린다.

## 9. 비법과 떼 (5.1.0)

- **비법 세 장이 떠 있는 동안** `ui.screen === 'draft'`이고 `timeScale`은 0이다. main.js의 `still`이 그동안 밭 그림을 붙든다. `draftOffer`가 와도 카드는 열린 판·보스 글·위험 카드를 기다려 최대 4초 뒤에 뜬다.
- **화면이 내는 글**: `sweep`(그 자리 위), `rushComing`(길 어귀의 붉은 알약과 위 글), `streak`(오른쪽 숫자), `heroLevel`, `debut`, `bossCrack`. view는 같은 글을 더 얹지 않고 빛과 몸짓만 맡는다.
- `secret { id }`가 오면 여섯 칸 가운데 그 칸이 번쩍인다.
