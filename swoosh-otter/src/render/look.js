// 세계마다의 빛깔: 하늘, 안개, 빛, 바닥색. THEME 순서(언덕·호수·지붕·오로라)
export const LOOK = [
  { // 솔숲 언덕: 맑은 아침
    skyTop: '#3d9bff', skyMid: '#9fd4ff', horizon: '#eaf6ff', below: '#cfe3f7',
    fog: '#dcefff', fogNear: 80, fogFar: 360,
    hemiSky: '#e4f3ff', hemiGround: '#b7c7e2', hemi: 1.55,
    sun: '#fff1d6', sunI: 1.75, sunDir: [-0.5, 0.75, -0.45], sunDisc: '#fff6d8',
    snow: '#f6f9ff', wall: '#cddff5', outer: '#eef5ff', rock: '#8e9bb5', floor: '#e3eefb',
    mountain: '#86a9d6', cap: '#ffffff', stars: 0, aurora: 0,
  },
  { // 얼음 호수: 눈부신 한낮
    skyTop: '#2f8fe8', skyMid: '#8fd0ff', horizon: '#f2fbff', below: '#bfe6ff',
    fog: '#e2f5ff', fogNear: 90, fogFar: 380,
    hemiSky: '#effaff', hemiGround: '#9fc8e2', hemi: 1.55,
    sun: '#ffffff', sunI: 1.7, sunDir: [0.3, 0.9, -0.3], sunDisc: '#ffffff',
    snow: '#f4fbff', wall: '#c6e2f7', outer: '#eef8ff', rock: '#7fa0b8', floor: '#1f7fc2', ice: '#b9e7fb',
    mountain: '#7fb2d9', cap: '#ffffff', stars: 0, aurora: 0, water: true,
  },
  { // 지붕 마을: 노을
    skyTop: '#5a63c9', skyMid: '#ff9b7a', horizon: '#ffd79a', below: '#e8a07c',
    fog: '#ffc7a0', fogNear: 70, fogFar: 330,
    hemiSky: '#ffe6d0', hemiGround: '#b08aa0', hemi: 1.35,
    sun: '#ffbe80', sunI: 1.75, sunDir: [0.6, 0.35, -0.7], sunDisc: '#ffe0a0',
    snow: '#fff4ec', wall: '#f2cdb8', outer: '#f4e3d8', rock: '#a77c6c', floor: '#6f5a62', tile: '#c65a43', tile2: '#a8463a', facade: '#efd2b0',
    mountain: '#8a6aa8', cap: '#ffe2d0', stars: 0.15, aurora: 0,
  },
  { // 오로라 고개: 밤
    skyTop: '#060a26', skyMid: '#10224f', horizon: '#2a4a7e', below: '#14254a',
    fog: '#1b3260', fogNear: 60, fogFar: 300,
    hemiSky: '#a9c0f2', hemiGround: '#3a4680', hemi: 1.35,
    sun: '#c8d8ff', sunI: 1.0, sunDir: [-0.4, 0.8, 0.3], sunDisc: '#f4f6ff',
    snow: '#e8efff', wall: '#a9bce6', outer: '#c9d6f4', rock: '#4a5577', floor: '#22325c', crystal: '#bcd8ff',
    mountain: '#25345e', cap: '#9fb6e8', stars: 1, aurora: 1,
  },
];
