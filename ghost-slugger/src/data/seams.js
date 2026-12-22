// Five stitches on a single ball. A second colour changes the same
// flight. A third level changes what its successful return can do.
// name is the school's English name (data/charms.js SCHOOLS), the same on every surface; move, the
// verb that fills the ball fastest, is named as HOW TO PLAY's controls and TIMING pages name it.
export const SEAMS = {
  fire: {
    name: 'FIRE',
    move: 'CHARGE',
    tag: '폭발',
    color: '#ff8352',
    dark: '#b5253a',
    play: '불씨 붙은 적을 받아쳐 터뜨린다.',
    master: '받아친 공도 폭발한다.',
  },
  thunder: {
    name: 'BOLT',
    move: 'COUNTER',
    tag: '전격',
    color: '#ffe959',
    dark: '#cc711f',
    play: '앞줄을 맞히면 옆줄의 적에게도 번개가 튄다.',
    master: '받아친 공이 탄도 지운다.',
  },
  soul: {
    name: 'SOUL',
    move: 'AIR ATTACK',
    tag: '협공',
    color: '#80ebff',
    dark: '#2465cc',
    play: '받아치면 분신이 반대편에서 친다.',
    master: '명중 시 옆줄에도 분신이 생긴다.',
  },
  iron: {
    name: 'IRON',
    move: 'THROW',
    tag: '격파',
    color: '#ffbd60',
    dark: '#976446',
    play: '방패를 깨고 받아쳐 적을 날린다.',
    master: '충격파로 뒤의 적까지 넘긴다.',
  },
  wind: {
    name: 'WIND',
    move: 'DODGE → ATTACK',
    tag: '흡입',
    color: '#86fbab',
    dark: '#148576',
    play: '공이 지나갈 줄로 적을 끌어모은다.',
    master: '받아치면 적이 공중에 뜬다.',
  },
}
export const SEAM_IDS = Object.keys(SEAMS)
export const MAX_SEAM = 3
