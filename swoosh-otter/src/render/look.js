// 세계마다의 빛: 하늘, 안개, 해(그림자 방향), 하늘빛(반사), 구름, 별·오로라. THEME 순서(농장·호수·지붕·오로라)
// sunDir은 (앞=-z) 기준이 아니라 세계 좌표: 길은 대체로 -z로 내려가니 [x, y, z]에서 z<0이면 앞쪽(역광).
export const LOOK = [
  { // 솔숲 농장: 쨍한 아침, 해는 오른쪽 뒤 높이(그림자가 앞·왼쪽으로)
    skyTop: '#1f7fff', skyMid: '#6fbaff', horizon: '#d9efff', below: '#d6e6f7',
    fog: '#cfe6ff', fogNear: 120, fogFar: 480,
    hemiSky: '#d8ecff', hemiGround: '#9fb3d6', hemi: 0.8,
    sun: '#fff4e0', sunI: 2.9, sunDir: [0.75, 0.5, -0.3], sunDisc: '#fffbe8',
    mountain: '#7fa6d8', mountainFar: '#a9c6ea', cap: '#ffffff', clouds: 0.95, cloud: '#ffffff', stars: 0, aurora: 0,
    exposure: 1.0, sparkle: 1,
  },
  { // 얼음 호수: 눈부신 한낮
    skyTop: '#1673e0', skyMid: '#5fb4ff', horizon: '#e4f6ff', below: '#bfe3fb',
    fog: '#d6efff', fogNear: 130, fogFar: 500,
    hemiSky: '#e2f4ff', hemiGround: '#8fb9da', hemi: 0.85,
    sun: '#ffffff', sunI: 2.8, sunDir: [-0.7, 0.6, -0.25], sunDisc: '#ffffff',
    mountain: '#6f9fd0', mountainFar: '#a6cdef', cap: '#ffffff', clouds: 0.8, cloud: '#ffffff', stars: 0, aurora: 0,
    exposure: 1.0, sparkle: 1.2,
  },
  { // 지붕 마을: 노을(해가 앞쪽 낮게, 역광)
    skyTop: '#4b4fb8', skyMid: '#ff8f6b', horizon: '#ffcf8f', below: '#e69a78',
    fog: '#f8b993', fogNear: 100, fogFar: 430,
    hemiSky: '#ffd9c0', hemiGround: '#9a7a9a', hemi: 0.8,
    sun: '#ffb070', sunI: 2.5, sunDir: [0.35, 0.32, -0.88], sunDisc: '#ffe2a8',
    mountain: '#7d5f9e', mountainFar: '#b27fa6', cap: '#ffd6c4', clouds: 0.85, cloud: '#ffc0a0', stars: 0.12, aurora: 0,
    exposure: 1.0, sparkle: 0.9,
  },
  { // 오로라 고개: 달밤
    skyTop: '#040824', skyMid: '#0d1f4d', horizon: '#284a82', below: '#14254a',
    fog: '#1a3262', fogNear: 80, fogFar: 380,
    hemiSky: '#8fa8e8', hemiGround: '#2e3a70', hemi: 0.9,
    sun: '#c4d6ff', sunI: 1.5, sunDir: [-0.4, 0.75, 0.45], sunDisc: '#f2f5ff',
    mountain: '#1f2d58', mountainFar: '#2c3f72', cap: '#9db4e8', clouds: 0.25, cloud: '#8090c0', stars: 1, aurora: 1,
    exposure: 1.05, sparkle: 1.6,
  },
];
