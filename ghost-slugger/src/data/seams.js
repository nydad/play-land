// Five stitches on a single ball. A second colour changes the same
// flight. A third level changes what its successful return can do.
export const SEAMS = {
  fire: {
    name: '불꽃',
    move: '모아치기',
    tag: '폭발',
    color: '#ff8352',
    dark: '#b5253a',
    play: '첫 적에 붙은 불씨를 되치기로 터뜨린다.',
    master: '되친 공도 폭발한다.',
  },
  thunder: {
    name: '벼락',
    move: '반격',
    tag: '전격',
    color: '#ffe959',
    dark: '#cc711f',
    play: '앞줄을 맞히면 옆줄의 적에게도 번개가 튄다.',
    master: '되친 공이 평범한 탄도 지운다.',
  },
  soul: {
    name: '분신',
    move: '공중 공격',
    tag: '협공',
    color: '#80ebff',
    dark: '#2465cc',
    play: '되치면 분신이 반대편에서 공을 친다.',
    master: '명중 시 옆줄에도 분신이 생긴다.',
  },
  iron: {
    name: '금강',
    move: '던지기',
    tag: '격파',
    color: '#ffbd60',
    dark: '#976446',
    play: '방패를 깨고 되치기로 적을 날린다.',
    master: '충격파로 뒤의 적까지 넘긴다.',
  },
  wind: {
    name: '회오리',
    move: '회피 후 공격',
    tag: '흡입',
    color: '#86fbab',
    dark: '#148576',
    play: '공이 지나갈 줄로 적을 끌어모은다.',
    master: '되치면 적이 공중에 뜬다.',
  },
}
export const SEAM_IDS = Object.keys(SEAMS)
export const MAX_SEAM = 3
