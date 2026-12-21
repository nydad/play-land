// Five stitches on a single ball. A second colour changes the same
// flight. A third level changes what its successful return can do.
// name is the school's English name (data/charms.js SCHOOLS), the same on every surface.
export const SEAMS = {
  fire: {
    name: 'FIRE',
    move: '모아치기',
    tag: '폭발',
    color: '#ff8352',
    dark: '#b5253a',
    play: '불씨 붙은 적을 RETURN으로 터뜨린다.',
    master: 'RETURN한 공도 폭발한다.',
  },
  thunder: {
    name: 'BOLT',
    move: '반격',
    tag: '전격',
    color: '#ffe959',
    dark: '#cc711f',
    play: '앞줄을 맞히면 옆줄의 적에게도 번개가 튄다.',
    master: 'RETURN한 공이 탄도 지운다.',
  },
  soul: {
    name: 'SOUL',
    move: '공중 공격',
    tag: '협공',
    color: '#80ebff',
    dark: '#2465cc',
    play: 'RETURN하면 분신이 반대편에서 친다.',
    master: '명중 시 옆줄에도 분신이 생긴다.',
  },
  iron: {
    name: 'IRON',
    move: '던지기',
    tag: '격파',
    color: '#ffbd60',
    dark: '#976446',
    play: '방패를 깨고 RETURN으로 적을 날린다.',
    master: '충격파로 뒤의 적까지 넘긴다.',
  },
  wind: {
    name: 'WIND',
    move: '회피 후 공격',
    tag: '흡입',
    color: '#86fbab',
    dark: '#148576',
    play: '공이 지나갈 줄로 적을 끌어모은다.',
    master: 'RETURN하면 적이 공중에 뜬다.',
  },
}
export const SEAM_IDS = Object.keys(SEAMS)
export const MAX_SEAM = 3
