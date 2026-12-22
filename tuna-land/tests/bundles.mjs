// 검사용: 해금 목록에 묶여 오는 것(config.js in)을 더한다. host를 가졌고 선행이 다 있는 것만 온다.
// 게임의 grantBundled를 부르지 않고 표에서 따로 센다(게임이 센 것과 견주려고)
import { UNLOCKS } from '../src/config.js';

export function withBundles(owned) {
  const have = new Set(owned);
  for (let grew = true; grew; ) {
    grew = false;
    for (const u of UNLOCKS) {
      if (!u.in || have.has(u.id) || !have.has(u.in) || !u.requires.every((q) => have.has(q))) continue;
      have.add(u.id);
      grew = true;
    }
  }
  return [...have];
}
