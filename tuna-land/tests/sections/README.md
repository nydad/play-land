# 회귀 검사 구역 파일

`tests/regress.mjs`는 A·B·P·C 구역을 돈 뒤 이 폴더의 `*.mjs`를 이름순으로 불러 구역 하나씩으로 돌린다.
파일 하나가 구역 하나다. 구역마다 보는 것은 [docs/TESTING.md](../../docs/TESTING.md)의 구역 표에 있다.

```bash
npm run build
OFFLINE=1 ONLY=Z7 node tests/regress.mjs
```

구역 파일의 꼴:

```js
// tests/sections/K-kitchen.mjs
export const title = 'K. 요리 마당'; // 첫 글자가 구역 글자다: ONLY=K node tests/regress.mjs

export default async function ({ open, check, base, browser }) {
  // open(query, initScript?) → { ctx, page, errors }: 320×568 화면, 동작 줄이기 켬, window.tunaDock이 뜰 때까지 기다린다
  const { ctx, page, errors } = await open('?nosave&nofx&fixed');
  const n = await page.evaluate(() => window.tunaDock.game.unlocked.size);
  check('처음에는 해금이 없다', n === 0, n); // check(이름, 통과 여부, 실패했을 때 보여 줄 값)
  check('K: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close(); // 연 것은 구역이 닫는다
}
```

- 다른 화면 크기나 터치 흉내가 필요하면 `browser.newContext({...})`로 직접 연다(`base`가 빌드 결과 주소다). 연 컨텍스트는 꼭 닫는다.
- 구역은 앞 구역이 남긴 상태에 기대지 않는다. 저장을 쓰는 검사는 `?nosave`나 자기 컨텍스트 안에서 끝낸다.
- 한 번에 한 구역: `ONLY=K node tests/regress.mjs`. 첫 글자가 같은 구역이 여럿이면 머리(마침표 앞)로 고른다: `ONLY=Z4`는 `Z4. …`만, `ONLY=Z`는 Z로 시작하는 구역 다.
