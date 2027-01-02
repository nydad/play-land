// All coordinates share the same 40-unit sticker die. Only trusted drawings enter SVG markup.
const ink = '#3a291f', wood = '#bb7951', cream = '#fff1cd', gold = '#ffd15c';
const path = (d, fill = 'none', line = ink, width = 2) =>
  `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${width}"/>`;
const oval = (x, y, rx, ry, fill, stroke = ink, w = 2) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const dot = (x,y,r,color) => oval(x,y,r,r,color,'none');
const eyes = (y = 24, gap = 6) => dot(20-gap,y,1.65,ink)+dot(20+gap,y,1.65,ink);
const shine = (d) => path(d,'none','#fff9de',2.4);
const crown = path('M9 11 8 4l7 3 5-6 5 6 7-3-2 8z',gold)+dot(20,7,1.5,'#eb6551');
const scarf = path('M10 30q10 5 19-1l2 4-7 2 1 4-8-2 1-3-9-1z','#65c2ec');
const fur = (color, ears, details='') => ears+oval(20,23,14.5,12,color)+details;
const roundEars = (c) => oval(9,13,6,7,c)+oval(31,13,6,7,c)+oval(9,13,3,4,'#f5b5ab','none')+oval(31,13,3,4,'#f5b5ab','none');
const pointed = c => path('M6 20 7 5l12 9m3 0L33 5l1 15',c);
const muzzle = oval(20,28,7.2,4.4,cream,'none')+oval(20,25.3,2.6,1.8,ink,'none');
const acorn = path('M8 18q1 13 12 18 11-6 12-19z','#d89045')+
  path('M6 18Q6 7 18 7l3-5 4 1-2 4q10 1 12 11-14 5-29 0z','#815235')+
  path('m11 13 3 2m4-4 3 2m4-1 3 2','none','#bc8752',1.6)+shine('M12 22q1 4 4 6');
const leaf = path('M6 31Q4 10 34 5q-1 25-24 26z','#9ec965')+path('m5 35 23-23m-13 13-2-7m7 2 6 0');
const base = path('M6 33q14-5 28 0l-2 4H8z','#c3a37d');
const sling = base+path('M16 32v-9L8 13l4-6 9 13 7-14 6 4-10 14v8z',wood)+path('m10 10 10 4 11-7','none','#62352e',2.3)+oval(19,14,3.6,2.3,'#e0ae66');
const cannon = base+path('M9 23 26 9l7 9-18 12z','#697280')+oval(29.4,13.4,5.3,6.1,'#adb4b0')+oval(30.4,13.1,2.5,3.3,ink)+oval(14,28,6.7,6.7,wood)+dot(14,28,2,gold);
// v2.1 leaf trap: a dome of maple leaves over a brass spring, and the little "퐁" it makes.
const spring = (x=12) => path('M'+x+' 33l3-5 3 5 3-5 3 5 3-5 3 5','none','#ce904b',2.8);
const pong = path('M12 10q8-7 16 0','none',ink,2.2)+path('m9 6 2.5 2.4M31 6l-2.5 2.4M20 1.5v3.2','none',ink,1.8);
const trap = base+spring()+path('M7 27q1-15 13-16 12 1 13 16z','#ee8a2a')+path('M7 27q0-10 10-12-2 8-10 12z','#d9452f')+
  path('M33 27q0-10-10-12 2 8 10 12z','#f2c230')+path('M20 12v13m-5-8 5 4 5-4','none','#a8471f',1.5)+pong;
const fountain = base+path('M5 24q15 5 30 0-2 11-15 11T5 24z','#71bad4')+path('M10 23q1-12 8-7 0-14 4-13 5 2 0 13 8-8 10 1','none','#3988aa',3.5)+oval(20,24,14,3,'#a7e4ec')+path('m11 22 2-4m11 4 3-3','none','#a7e4ec',3);
const hive = base+path('M8 32V9l6-5 17 2v4H15v22z',wood)+path('M19 13q6-8 11 0l5 9q2 7-10 8-12-1-11-8z','#f5b642')+path('m19 16 12-1m-15 6 16-1','none','#a56a38',1.5)+oval(25,26,3.1,3,ink);
const shroom = base+path('m14 33 3-15h7l3 15z','#eedcc0')+path('M4 20Q6 5 20 4q11-1 17 16-15 6-33 0z','#9473b7')+path('m20 7-5 8h5l-1 5 8-10h-6l2-3z',gold,'none');
const mirror = base+path('m15 32 4-15 5 1-2 15z',wood)+path('m11 18 5-13 14-2 3 13-11 9z',gold)+path('m15 17 4-9 9-2 1 9-8 6z','#9bddef')+shine('m19 15 6-5');
const bee = oval(14,12,6,7,'#d8f6f1')+oval(25,12,6,7,'#d8f6f1')+oval(20,23,14,9,gold)+path('M14 16q-3 8 0 14m6-16q-3 9 0 17','none',ink,3)+dot(29,22,1.6,ink);
const crow = path('M6 27q2-13 13-14l-5-6 10 3 4-4 1 8q8 4 6 15-8 8-21 5l-9 1 5-6z','#545c78')+dot(25,21,3.5,cream)+dot(26,21,1.7,ink)+path('m28 25 10-1-10 6z',gold);
const mole = fur('#82717d','',oval(20,28,9,5,'#cbb0a9','none')+eyes(22,7)+oval(20,25,4.5,3.7,'#ec9ca3'))+path('m2 31 5-4 6 9m13-1 7-7 5 5','#c59774');
const horn = path('M18 19 17 9l-4-6 7 4 6-5-3 10 1 7z','#536075');
const beetle = oval(20,23,14,12,'#536488')+path('m20 16-1 17','none','#292e44')+horn+eyes(26,7)+shine('m10 21 3-4');
const butterfly = path('M19 20C7-2 0 5 3 15c1 6 6 8 11 8-12 1-10 14-3 11l9-9 9 9c9 2 9-10-2-11 16-5 12-25 2-16z','#7acde7')+oval(11,26,4,5,gold)+oval(29,26,4,5,gold)+oval(20,22,2,9,'#62576c')+path('m20 15-5-5m5 5 5-5');
const face = (c,e,marks='') => fur(c,e,marks+eyes()+muzzle);
// The ant's six legs (the ant, and the ant king under his crown), and the hedgehog's spiky body (the hedgehog, and the hedgehog king in a darker coat).
const antLegs = path('m13 14-7-7m20 8 7-8m-20 17-9 4m21-4 10 4','none',ink,2.7);
const hedgehogBody = coat => path('m3 27 3-9-2-6 7 1 3-8 5 4 6-6 2 8 8-1-1 8 4 7-8 7-18 2z',coat)+oval(20,25,11,8,'#f2d4a5')+eyes(24,5)+dot(20,28,2,ink);
// omenIron's shield, filled and then outlined.
const shield = 'M20 3l14 6v10q0 11-14 18Q6 30 6 19V9z';
const symbols = {
  acorn,leaf,sling,cannon,trap,fountain,hive,shroom,mirror,
  move:oval(15,29,11,6,'#86cde5')+path('m15 28 7-14','none',wood,5)+oval(23,12,7,7,'#ed9765'),
  coin:acorn+path('m30 3 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z',gold),
  build:path('m8 31 16-19 5 4-16 20z',wood)+path('m16 11 6-8 13 10-6 8z','#9cbcc7'),
  branch:path('M17 35V22L6 13l-3 4V4h14l-5 5 8 7 8-7-5-5h14v13l-4-4-10 9v13z','#97bf69'),
  target:oval(18,19,14,14,cream)+oval(18,19,9,9,'#dd8065')+dot(18,19,4,cream)+path('m18 19 13-12m-2 2 1-6 3 1 3 3-7 2z',gold),
  elite:path('m4 11 9 7 7-12 7 12 9-7-4 21H8z',gold)+path('m9 28 22 0')+oval(20,23,3,4,'#ed7965'),
  hero: face('#d78146',pointed('#bf6c40'),path('m12 16 5 2m8-2-3 2','none','#ffda97',2.8))+scarf,
  barn: path('M7 18h26v17H7z','#c88350')+path('M3 18 9 9l11-6 12 6 6 9z','#d76542')+path('M14 35V23l6-5 6 5v12z','#745040')+path('M20 23v12','none','#c99362'),
  mouse: face('#aca0bc',roundEars('#b5a5bb')), weasel: face('#dbac7a',pointed('#bd925f')),
  raccoon: face('#a9a8a8',pointed('#858892'),path('M6 19q7-4 14 2 6-6 14-2l-3 7q-6 3-11-2-6 5-11 2z','#626275')),
  mole,crow,beetle,butterfly,
  // 3.7.0 솔숲: the swallow (a navy bird with a forked tail, a red throat and a white breast) and 독수리 대장 (a brown head with a golden nape, a
  // hooked yellow beak, under the crown).
  swallow: path('M3 31 13 22l-3-8 9 3q6-6 13-2l5 2-6 2q2 8-6 12l-9 1-3 6-2-5z','#2f3a66')+oval(21,25,5.5,4,cream,'none')+oval(27,17.5,3,2.4,'#d9533f','none')+
    dot(29,14,1.7,ink)+path('m33 15 5 1-5 2z',ink),
  eagle: path('M7 32q-2-14 9-20 9-4 16 3 4 6 1 13l-6 6z','#7a5232')+path('M14 14q6-5 14-2l-2 5q-6-2-11 1z','#e3b64e','none')+dot(25,20,3.2,cream)+dot(26,20,1.6,ink)+
    path('M30 21q7 0 7 6-1 4-4 3l-1-3-4-1z','#f2c230')+crown,
  // 3.8.0 봄숲: the otter (a brown face with small round ears, a wide cream muzzle and whiskers) and 수달 대장 (the same with a white whisker crest
  // and a pebble necklace, under the crown).
  otter: face('#8a5a3a',oval(9,14,4,4,'#8a5a3a')+oval(31,14,4,4,'#8a5a3a'),oval(20,28,9,5.5,'#f1dcb8','none')+path('M8 27l-6-1m6 3-6 2m24-4 6-1m-6 3 6 2','none',ink,1.2)),
  otterking: face('#7a4c30',oval(9,14,4,4,'#7a4c30')+oval(31,14,4,4,'#7a4c30'),oval(20,28,9,5.5,'#f1dcb8','none')+path('M8 27l-6-1m6 3-6 2m24-4 6-1m-6 3 6 2','none','#fffaf0',2))+
    dot(12,36,2.2,'#9fb7c2')+dot(20,37.5,2.4,'#c9d6da')+dot(28,36,2.2,'#9fb7c2')+crown,
  // 3.9.0 꽃밭: the salamander (a dark, flat head with orange spots and wide-set eyes) and 꽃사마귀 여왕 (a green triangle head with big eyes,
  // two antennae and pink petal cheeks, under the crown).
  salamander: path('M4 27q2-13 16-14 14 1 16 14-6 7-16 7T4 27z','#33292a')+dot(12,18,2.2,'#ff8a2a')+dot(28,18,2.2,'#ff8a2a')+dot(20,31,2,'#ff8a2a')+
    dot(10,24,2.6,'#fff1cd')+dot(30,24,2.6,'#fff1cd')+dot(10,24,1.4,ink)+dot(30,24,1.4,ink)+path('M14 29q6 3 12 0','none','#fff1cd',1.4),
  // 4.0.0 풍차 언덕: the turtle (a green dome shell with darker plates, its head and two feet out) and 큰뿔 사슴 (a tan face with wide branching
  // antlers and a cream muzzle, under the crown).
  turtle: oval(31,27,5,4.5,'#9fc77a')+path('M4 30q1-18 16-19 15 1 16 19z','#5f9a46')+path('M13 30l2-8h10l2 8m-12-8 5-6 5 6','none','#3d6a2e',1.6)+
    oval(10,33,4,2.4,'#9fc77a')+oval(30,33,4,2.4,'#9fc77a')+dot(33,26,1.3,ink),
  stag: path('M13 12 9 3m-1 5-5-2m6 1L4 1m23 11 4-9m1 5 5-2m-6 1 5-6','none','#8a5a32',2.4)+face('#c08a58',oval(8,14,5,3,'#c08a58')+oval(32,14,5,3,'#c08a58'))+crown,
  // 6.0.0 the new animals: the big spider on her thread, one of her young, the fox with its white-tipped tail, the tiger (his stripes, under the crown).
  spider: path('M20 2v9','none','#fffdf4',2.4)+path('M12 20 3 13m8 11-9 1m10 3-7 7m23-15 9-7m-8 11 9 1m-10 3 7 7','none','#4c3580',2.8)+oval(20,23,12,11,'#7c5ab8')+dot(20,15.5,2.4,'#ffd95e')+dot(13.5,18,1.7,'#ffd95e')+dot(26.5,18,1.7,'#ffd95e')+eyes(25,4.6),
  spiderling: path('M14 24 6 20m7 8-7 4m20-8 8-4m-7 8 7 4','none','#4c3580',2.4)+oval(20,25,8.5,8,'#9a7ad0')+dot(20,19.5,1.8,'#ffd95e')+eyes(26,3.4),
  mimicFox: path('M27 36q12-2 11-17-1-10-8-13-2 8-3 12z','#f0762b')+path('M30 6q-2 6-2.4 9l7.6-2q-2-5-5.2-7z','#fff3e0')+face('#f0762b',pointed('#d95f1c')),
  tiger: face('#f08a2c',roundEars('#f08a2c'),path('M15 14.5h10M16.5 18h7M20 13v6M7 22l4 1m-4 4 4-.6M33 22l-4 1m4 4-4-.6','none',ink,2.2))+crown,
  mantis: path('M15 13 9 4m16 9 6-9','none','#4f9a36',1.8)+path('M5 16q15-6 30 0-5 15-15 21Q10 31 5 16z','#7fcf5a')+oval(9,18,5,6,'#6cc24a')+oval(31,18,5,6,'#6cc24a')+
    dot(9,18,2,ink)+dot(31,18,2,ink)+oval(13,27,3,2,'#ff9fcf','none')+oval(27,27,3,2,'#ff9fcf','none')+crown,
  glider: path('M2 11l9 5h18l9-5-4 15 2 8-16-5-16 5 2-8z','#eab98a')+
    oval(14,11,3.5,5,wood)+oval(26,11,3.5,5,wood)+oval(20,20,10,9,'#b57856')+eyes(19,5)+muzzle,
  // 3.3.0 손님: the hare (two tall ears, pale belly, a white cotton tail beside it), the skunk (a dark face with the white stripe between the eyes) and
  // the bat (two wings spread over a small dark body, pointed ears).
  hare: path('M10 21 6 3q8-3 10 12m8 0Q26 0 34 3l-4 18','#c9a07a')+path('M9 18 8 7q4-1 5 8m14 0q1-9 5-8l-1 11','#f0b8ab','none')+oval(20,26,13.5,11,'#c9a07a')+oval(20,31,8,5,cream,'none')+eyes(24,6)+oval(20,28,2.6,1.9,'#d9776b','none')+path('m16 31 2 1.4 2-1.4 2 1.4 2-1.4','none',ink,1.6),
  skunk: path('M7 17 6 6l8 5m14 0 8-5-1 11','#46424d')+oval(20,24,14.5,12.5,'#46424d')+path('M20 11v21','none','#f7f4ec',5.5)+oval(20,29,6,4.2,'#d9d5df','none')+oval(20,26.5,2.5,1.8,ink,'none')+dot(13,22,2.1,'#f7f4ec')+dot(27,22,2.1,'#f7f4ec')+dot(13,22,1.3,ink)+dot(27,22,1.3,ink),
  bat: path('M2 12q8-1 12 6 2-4 6-4t6 4q4-7 12-6-2 8-3 13-4-3-7 2l-8 6-8-6q-3-5-7-2-1-5-3-13z','#5b4c78')+oval(20,22,6.5,8,'#4a3e63')+path('M14 15 13 7l5 5m4 0 5-5-1 8','#4a3e63')+dot(17.5,20,1.6,'#ffe27a')+dot(22.5,20,1.6,'#ffe27a')+path('m18 26 1 2 1-2 1 2 1-2','none',cream,1.4),
  ant: antLegs+oval(20,16,9,8,'#b45750')+oval(20,28,8,7,'#8c4046')+eyes(16,4),
  // v3.1.6 전투개미: a bigger red ant under a grey helmet with a centre ridge, mandibles out. 갑옷 변종: an acorn-cap helmet over a bark plate.
  soldierAnt: path('m11 22-6-3m22 3 6-3m-22 9-8 4m22-4 8 4','none',ink,2.7)+oval(20,31,9,6,'#7a2f36')+oval(20,21,10,8,'#c9503a')+
    path('M10 19q0-12 10-12t10 12z','#8d97a8')+path('M20 7v11m-6-8 1.6 8m8.4-8-1.6 8','none','#4c5666',1.5)+eyes(22,5)+path('m14 27-3 4m15-4 3 4','none',ink,2.6),
  plated: path('M8 31h24v4q-12 4-24 0z','#a7b0b8')+path('M8 31q-2-9 3-14 9-5 18 0 5 5 3 14z','#815235')+
    path('m12 22 3 2m4-5 3 2m4-2 3 2','none','#bc8752',1.6)+path('M19 7q1-4 4-4l1 3','none',ink,2.2)+shine('M13 16q3-4 7-5'),
  snail: path('M5 30q5 0 7-10l6 1q5 6 15 5 6 7-7 7H6z','#a9ce85')+oval(26,20,10,10,'#c189b8')+path('M29 23q-7 5-8-2-1-5 5-5 5 0 3 4l-3 1')+path('m9 23-2-9m8 8 1-10')+dot(7,14,2.4,ink)+dot(16,12,2.4,ink),
  caterpillar: oval(8,27,6,6,'#75ac57')+oval(15,25,7,7,'#9bc35e')+oval(24,23,8,8,'#8dba55')+oval(29,17,8,8,'#adcd72')+dot(26,17,1.3,ink)+dot(32,17,1.3,ink)+path('m26 10-2-5m8 6 3-4'),
  hedgehog: hedgehogBody('#9c7661'),
  ladybug: oval(20,16,9,8,'#514953')+oval(20,25,14,11,'#e26453')+path('M20 15v20')+dot(12,21,3,ink)+dot(28,22,2.6,ink)+dot(15,29,2,ink)+dot(26,30,2,ink)+path('m16 10-4-5m12 5 4-5'),
  toad: oval(20,26,16,9,'#f1bb48')+oval(11,18,6,7,'#ffda65')+oval(29,18,6,7,'#ffda65')+eyes(18,9)+path('M10 27q10 6 20-1')+dot(18,22,1.3,'#c58a3f'),
  // 3.8.0 봄숲 아기 다람쥐 (the edge pin while it waits): a baby squirrel's face and pointed ears, its big pale tail curled up behind it.
  squirrel: path('M22 37C37 38 41 23 36 13 32 5 23 5 24 12q8 4 4 15z','#f6e7c8')+path('M7 19 7 7l8 6m4 0 7-6v12','#b9693c')+
    oval(16,24,11,10,'#d98d55')+dot(12,22,1.65,ink)+dot(20,22,1.65,ink)+oval(16,28,5,3,cream,'none')+oval(16,26.4,2,1.4,ink,'none'),
  boar: face('#ab7b60',pointed('#986b54'))+oval(20,29,7,4,'#e4a79b')+dot(17,29,1.4,ink)+dot(23,29,1.4,ink)+path('m6 26 5 6 3-3m13 0 3 3 4-7',cream)+crown,
  moleking:mole+crown,crowking:crow+crown,kingbeetle:beetle+crown,
  // v3.1.7 the late leaders: the ant king is the ant under the crown, the hedgehog king the hedgehog; the fox is a silver face with an ice tuft, the owl two big amber eyes.
  antking: antLegs+oval(20,28,8,7,'#8c2f36')+oval(20,17,9.5,8,'#c4453b')+eyes(17,4.4)+path('m15 24-3 5m13-5 3 5','none','#f0d9a0',2.6)+crown,
  frostfox: face('#e3e9f0',pointed('#8f9db0'),path('M7 25q4-2 7 2m19-2q-4-2-7 2','none','#8f9db0',2)+path('m15 10 2-5 3 4 3-4 2 5','none','#7fdcff',2.2))+crown,
  owl: path('M7 14 5 6l8 4m14 0 8-4-2 8','#69707d')+oval(20,24,14.5,13,'#8a909b')+oval(20,29,7,6,'#d6d8dd','none')+oval(13,21,5.8,6,'#eceef0')+oval(27,21,5.8,6,'#eceef0')+
    dot(13,21,3.4,'#f2b632')+dot(27,21,3.4,'#f2b632')+dot(13,21,1.6,ink)+dot(27,21,1.6,ink)+path('m18 25 2 5 2-5z','#f0b845')+crown,
  hedgeking: hedgehogBody('#8a6a54')+path('m9 16 1-4m5 1 1-4m12 0 2-4m5 4 3-3','none','#ff6fb5',2.2)+crown,
  bear: face('#ae815c',roundEars('#926748'))+crown,
  crate:path('m6 20 14-6 15 5-2 15-13 3-13-4z','#e7aa59')+path('m5 18 15-5 16 5-1 5-15 4-15-5z',gold)+path('M12 16q0-18 8-13 8-5 8 13m-8 10v10'),
  sound:path('M5 16h7l9-8v24l-9-8H5z','#f3bc60')+path('M26 14q6 6 0 12m5-17q10 11 0 22','none',ink,2.8),
  mute:path('M5 16h7l9-8v24l-9-8H5z','#d5baa1')+path('m26 15 9 11m0-11-9 11','none',ink,3),
  pause:path('M9 8h7v25H9zm15 0h7v25h-7z',wood),
  // The HUD's 초소 설명 button: an open book with an acorn on its right page and a red bookmark.
  guide:path('M3 9q8-4 17 1v25q-9-5-17-1z',cream)+path('M37 9q-8-4-17 1v25q9-5 17-1z','#f3dca4')+
    path('M7 16q5-1 9 1m-9 6q5-1 9 1m-9 6q5-1 9 1','none','#a8794a',1.9)+
    `<g transform="translate(22 13) scale(.38)">${acorn}</g>`+path('M26 9v9l3-2.5 3 2.5V10','#eb6551'),
  air:path('m3 22 13-4 10-13 5 1-6 13 10 6-2 4-11-3-6 8-4-1 3-10-10 3z','#86cde5'),
  // The hidden-threat chip (v2.1): a dirt mound with a mole's pink nose and two claws peeking out.
  mound:path('M3 34q3-15 17-16 14 1 17 16z','#a26f45')+path('M9 30q3-2 6 0m10 0q3-2 6 0','none','#7a5236',1.6)+
    oval(20,17,5.2,3.8,'#ec9ca3')+dot(18.2,16.6,.95,ink)+dot(21.8,16.6,.95,ink)+
    path('m8 23 1.5 4 1.5-3 1 3 1.5-4z','#f1d7c4',ink,1.6)+path('m32 23-1.5 4-1.5-3-1 3-1.5-4z','#f1d7c4',ink,1.6),
  armor:path('m20 4 14 6-2 15-12 11L8 25 6 10z','#9cbcc7')+path('m12 25 13-14-2 9h6l-13 12 3-10z',gold),
  ult:path('M12 32Q3 24 13 11q8-10 15-5 9 6 1 19-7 14-17 7z','#aa7047')+path('m14 14 3 5 7-2m-15 5 5 4 7-3m-6-13 5 3 6-3','none','#f5c483',2.5)+path('m24 5 4-4 4 2-3 5z','#71a362'),
  warn:path('m20 3 17 31H3z',gold)+path('M20 13v10m0 5v1','none',ink,3),
  star:path('m20 2 5 11 12 2-9 9 2 13-10-6-11 6 2-13-9-9 13-2z',gold),
  sparkle:path('m18 5 4 11 11 4-11 4-4 12-4-12-11-4 11-4z',gold)+
    path('m32 2 2 5 5 2-5 2-2 5-2-5-5-2 5-2z',cream,ink,1.5),
  // Points up (north); the chapter briefing turns it to the side a road comes from.
  arrow:path('M20 4 35 21h-9v14H14V21H5z',cream),
  // v2.1 high ground (언덕 터): a grassy mound with a flag on top.
  hill:path('M2 35q7-17 18-17t18 17z','#9ec965')+path('M20 18V4','none',ink,2.2)+path('m21 4 10 3.5-10 3.5z','#eb6551')+
    path('m9 31 4-5m11 5 4-4','none','#6f8f3e',1.8),
};
// Branch miniatures retain the base silhouette with a distinct piece of equipment.
const detail = (baseIcon, motif) => `<g transform="translate(-1 3) scale(.88)">${baseIcon}</g><g transform="translate(18 0) scale(.56)">${motif}</g>`;
const bolt = path('m19 2-13 21h12l-2 15 19-25H22l5-11z',gold);
Object.assign(symbols,{
  fever:path('M21 2q1 11 6 14l3-7q11 15 4 23-5 6-14 6-16 0-16-14 0-8 9-15-2 9 2 11 6-5 6-18z','#ef7e34')+
    path('M21 18q1 6 6 9-1 7-7 7-8-1-7-8 4 3 8-8z',gold),
  rush:bolt+path('M4 9h8M2 16h5m20 14h7','none','#87cce1',2.6),
  gold:acorn.replace('#d89045','#ffda58').replace('#815235','#c38a30')+shine('m29 4 2-3m3 9 4-1'),
  rain:detail(fountain,acorn),
  sniper:detail(sling,mirror),rapid:detail(sling,sling),mortar:detail(cannon,cannon),
  burst:detail(cannon,path('m20 2 4 10 9-5-2 12 8 4-10 4 1 10-10-6-8 6 1-11-10-3 9-6-2-9 9 4z','#d28d65')),
  freeze:detail(fountain,path('m20 2 12 16-12 19L7 18z','#b9efff')+shine('m18 15 3-5')),
  jet:detail(fountain,cannon),queen:detail(bee,crown),hornet:detail(bee,bolt),
  storm:detail(shroom,bolt),coil:detail(shroom,path('M10 36V11q0-8 15-6 11 3-1 8L12 18q-5 6 11 4 14 0 5 8l-12 5','none','#5bb6cc',5)),
  lens:detail(mirror,oval(17,16,11,11,'#a8e5f1')+path('m24 25 9 10','none',wood,5)),
  prism:detail(mirror,path('m20 2 16 32H4z','#b2e0f6')+path('m19 17 13 9m-12-6 13 10','none','#ed9889')),
  // The flip trap: a beetle turned on its back over the spring, legs in the air, one red leaf.
  flip:base+spring()+path('m11 17-4-6m8 3-2-7m7 6v-8m4 8 2-7m4 6 4-6','none',ink,2.2)+oval(20,21,13,7.5,'#5b3a6e')+
    path('M9 21q11 5 22 0','none','#8a6a9c',1.6)+path('M26 9q5-7 11-3-4 6-11 3z','#d9452f'),
  // The carpet trap: a row of three leaf traps, the middle one popping (v2.1 review: the three low mounds it had
  // filled a quarter of the die and read as a smudge at the 27 px of a phone's branch card).
  carpet:base+[[1,'#d9452f',13],[24,'#f2c230',13],[12.5,'#ee8a2a',16]].map(([x,c,h])=>path('M'+x+' 31q1-'+h+' 7.5-'+h+' 6.5 0 7.5 '+h+'z',c)+
    path('M'+(x+7.5)+' '+(34-h)+'v'+(h-5),'none','#a8471f',1.3)).join('')+path('M14 12q6-5 12 0','none',ink,2)+path('m11 9 2 2M29 9l-2 2M20 5v2.6','none',ink,1.7),
  honey:path('m25 15 9-12','none',wood,3.2)+path('M7 19q-3 16 13 17 16-1 13-17z','#e7a13a')+
    path('M8 28q12 4 24 0','none','#fff1cd',2.4)+oval(20,18,13.5,4.2,'#c9792b')+
    path('M10 18q1 7 3.5 6.5 2-.5 2.3-3.4.5 5.5 3.4 5.6 2.6 0 2.8-4 .6 3.6 2.8 3.4 2.2-.4 2.7-5.4','#ffd15c','#a5621f',1.6)+shine('M11 27q1 3 3 5'),
});
// Hero controller cards draw the honey pot with a hint of the boost they give.
Object.assign(symbols,{
  honeyWide:detail(symbols.honey,oval(20,20,15,15,'none','#e7a13a',4)+oval(20,20,7,7,'#ffd15c')),
  honeyFast:detail(symbols.honey,bolt),
  evolve:detail(symbols.hero,symbols.star),
  // v2.1 hero skills: the rally horn and the rolling log.
  rally:`<g transform="rotate(-24 20 20)">`+path('M2 16h6v8H2z',wood)+path('M8 17h11q8-1 11-10v26q-3-9-11-10H8z',gold)+
    oval(30,20,3.8,13,'#fff1cd')+path('m12 23-1 9 4-2 3 3V23z','#eb6551')+`</g>`+path('m33 3 2-2m2 8 2-1','none',ink,2.4),
  // 3.2.3 불 통나무: a log lying on its side with flames over it (the skill button, the card that fills it, the slot-machine prize).
  fireLog:path('M3 27h29q5 0 5 5t-5 5H3q-3 0-3-5t3-5z','#a8683e')+oval(4,32,4,5,'#f3d7a3')+oval(4,32,1.6,2.4,'none','#b98654',1.5)+
    path('M13 30h12m-9 4h13','none','#6f4326',1.8)+
    path('M9 26q-4-8 1-14 2 4 4 5-1-7 4-14 2 6 5 9 3-2 2-6 6 8 2 20z','#ef6a2a',ink,1.6)+path('M15 26q-3-5 1-9 1 3 3 3 1-3 0-6 5 5 2 12z','#ffd15c'),
  log:path('M12 11h17q7 1 7 10t-7 10H12z','#a8683e')+path('m19 16 8 0m-4 6h9m-12 5h7','none','#6f4326',1.8)+
    path('m25 11 1-6 5 2-2 5','#a8683e')+path('M30 6q5-5 8 0-4 4-8 0z','#9ec965',ink,1.6)+
    oval(12,21,6,10,'#f3d7a3')+oval(12,21,2.6,4.8,'none','#b98654',1.6)+path('M3 36h9m4 0h4','none','#87cce1',2.4),
});
// 3.1.8 의외성: the stage's 겨울 징조 (omen*), the elite affixes (affix*: a coloured badge with a plain shape, so the forecast reads without the colour)
// and the 현상수배 ring. Same 40-unit die; lines are drawn twice (ink, then colour) so they hold on a snowy ground.
const ribbon = (d, color, width = 3) => path(d, 'none', ink, width + 2.4) + path(d, 'none', color, width);
const badge = (color, shape) => oval(20, 20, 17, 17, color) + shape;
Object.assign(symbols, {
  omenGale: ribbon('M4 13h18a5 5 0 1 0-5-5', '#bfeaff') + ribbon('M4 22h27a5 5 0 1 1-5 5', '#bfeaff') + ribbon('M4 31h13', '#bfeaff'),
  omenFrost: path('M8 6h24v14q0 11-12 16Q8 31 8 20z', '#cfe6f5') + ribbon('M20 11v18M12 15l16 10M28 15 12 25', '#ffffff', 2),
  omenFamine: path('M4 20h32q-1 14-16 14T4 20z', '#c3a37d') + oval(20, 20, 16, 4, '#e4cfa7') + dot(14, 17, 1.6, '#815235') + dot(23, 16.4, 1.3, '#815235') +
    path('m27 9 7-5m-3 11 6 1', 'none', ink, 2.2),
  omenIce: path('M5 26 12 11l17-4 7 14-8 12-17 1z', '#a8e2f5') + path('m12 11 7 10 10-14m-10 14 2 12', 'none', '#e9fbff', 1.8) + shine('M9 24 12 16'),
  omenNight: path('M26 5a15 15 0 1 0 9 23 12 12 0 0 1-9-23z', '#ffe08a') + path('m31 8 1.6 3.4 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z', '#fff1cd', ink, 1.4),
  omenHarvest: ribbon('M20 36V10', '#c99a38') + [[12, 14], [28, 14], [11, 22], [29, 22], [12, 30], [28, 30]].map(([x, y]) => oval(x, y, 4.2, 6, gold)).join('') + oval(20, 8, 4, 6, gold),
  // 3.2.0 눈보라 (the four role-tilting rules and the twist's own mark): a bird in the fog, a plated snowflake, a crowd of small round bodies, a
  // road that thaws back to green, and the gust that turns the weather.
  omenSky: ribbon('M3 28h10M8 33h12M26 29h11', '#bfeaff', 2.6) + path('M7 18q9-12 18-3 6-5 9 1-6 1-8 5-8 4-19-3z', '#e9f4ff') + dot(28, 14, 1.5, ink) + path('M33 15l4 1.5-4 1z', '#f0a736'),
  omenIron: path(shield, '#8797a8') + path('M8 14h24M8 22h24', 'none', '#cfd9e2', 2.6) + path('M20 5v30', 'none', '#cfd9e2', 2.6) +
    [[13, 10], [27, 10], [13, 18], [27, 18], [14, 26], [26, 26]].map(([x, y]) => dot(x, y, 1.5, ink)).join('') + path(shield, 'none', ink, 1.8),
  omenSwarm: [[12, 24], [20, 28], [28, 24], [16, 15], [25, 15], [20, 7]].map(([x, y]) => oval(x, y, 5.2, 4.6, '#9aa9b8') + dot(x + 1.5, y - 1, 1, ink)).join('') + path('M29 30l5 4m-24-5-5 4', 'none', '#ffe08a', 2.4),
  omenMelt: path('M3 30q9-6 17 0t17 0v6H3z', '#b4d98a') + path('M6 24q7-8 14 0t14 0', 'none', '#e9fbff', 3) + path('M20 5q-7 9-7 14a7 7 0 0 0 14 0q0-5-7-14z', '#8fd7f2') + shine('M17 17q-1 3 1 5'),
  omenTwist: ribbon('M5 12h20a5 5 0 1 0-5-5', '#bfeaff') + ribbon('M5 21h27a5 5 0 1 1-5 5', '#bfeaff') + ribbon('M5 30h14', '#bfeaff') + path('m31 8 1.6 3.2 3.5.4-2.6 2.4.7 3.5-3.2-1.8-3.2 1.8.7-3.5-2.6-2.4 3.5-.4z', '#ffffff', ink, 1.3),
  omenLast: oval(20, 21, 15, 15, '#e9f4ff') + ribbon('M20 8v26M9 14l22 14M31 14 9 28', '#72b7e0', 2.4) + ribbon('M6 6h10M24 34h10', ink, 2),
  affixHeal: badge('#5fdc6e', path('M20 10v20M10 20h20', 'none', '#ffffff', 5.4)),
  affixDash: badge('#ffd83a', path('M10 11l9 9-9 9M21 11l9 9-9 9', 'none', ink, 4.4)),
  affixSplit: badge('#ff8a2a', path('M20 20 11 11M20 20l9-9M20 20 11 29M20 20l9 9', 'none', '#fff4de', 3.2) + dot(20, 20, 3.4, '#fff4de')),
  affixBarrier: badge('#a9bccd', path('M12 10h16v9q0 7-8 11-8-4-8-11z', '#e8eef4') + path('M20 11v18', 'none', '#7d93a7', 2)),
  affixBurrow: badge('#a5703a', path('M8 29q2-12 12-12t12 12z', '#d9b07a') + dot(15, 25, 1.7, ink) + dot(25, 25, 1.7, ink) + path('M13 14l3 3m11-3-3 3', 'none', '#fff1cd', 2.2)),
  wanted: oval(20, 20, 16.5, 16.5, 'none', '#ffc21f', 4) + oval(20, 20, 11, 11, '#fff1cd', ink, 1.6) + path('m20 12 2.3 5 5.4.6-4 3.7 1.1 5.3-4.8-2.7-4.8 2.7 1.1-5.3-4-3.7 5.4-.6z', '#ffc21f', ink, 1.4),
  // 매복: the burrow it comes out of, red.
  // 3.4.0 끝없는 숲: a pine beside a round tree (the forecast's 숲 변화 chip and the forest's notices).
  forest: path('M2 36h36', 'none', '#7a5236', 2.6) + path('M27 36v-6', 'none', wood, 3.4) + oval(27, 20, 10, 11, '#8fc15a') + shine('M22 16q1-4 4-5') +
    path('M13 36v-5', 'none', wood, 3.4) + path('M13 3 4 17h5l-6 9h7l-5 6h17l-5-6h7l-6-9h5z', '#4f9a55'),
  ambush: oval(20, 24, 15, 9, '#6a3b2a') + oval(20, 22, 11, 6, ink, 'none') + path('M20 4v12m-5-5 5 5 5-5', 'none', '#e8453c', 3.6) + dot(15, 23, 1.5, '#ffd15c') + dot(25, 23, 1.5, '#ffd15c'),
});
// 3.4.0 새 초소 ("초소 2종류 발굴해봐"): the dandelion is a white seed globe on a green stem (spokes, a gold heart, one seed already
// drifting off), the scarecrow a cross with a straw hat (sack head, blue shirt, straw out of the sleeves). Both hold at the 27 px of a
// phone's tray card: the globe and the hat are the two shapes no other family has.
const spokes = (cx, cy, r, n, turn = 0) => Array.from({length: n}, (_, i) => {
  const a = turn + i * Math.PI * 2 / n;
  return `M${cx} ${cy}l${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
}).join('');
const globe = (cx, cy, r, fill = '#fbf8ee', spoke = '#bdb49c', heart = '#d8b04a') =>
  oval(cx, cy, r, r, fill) + path(spokes(cx, cy, r * .78, 10, .3), 'none', spoke, 1.3) + dot(cx, cy, r * .2, heart);
const dandelion = base + path('M20 33q-2-8 0-15', 'none', '#5d8f3c', 3) + path('M19 31q-8 0-11-6 7-1 11 4z', '#8fc15a') +
  path('M21 30q7-1 10-6-6-1-10 3z', '#7bb04c') + globe(19, 13, 11) + path('m33 4 3.4-2.2', 'none', '#bdb49c', 1.3) + dot(36.6, 1.8, 1.6, '#fbf8ee');
const straw = '#e8bf5a';
const scarecrow = base + path('M20 34V14', 'none', wood, 3.4) + path('M4 19h32', 'none', wood, 3) +
  path('M13 17h14l-2 13H15z', '#5f8fc4') + path('M15 22h10', 'none', '#456f9c', 1.6) +
  path('M5 17 2 15m3 6-3 2m33-6 3-2m-3 6 3 2', 'none', straw, 2.2) + path('m17 30-1 4m4-4v4m4-4 1 4', 'none', straw, 2.2) +
  oval(20, 13, 5.6, 5, '#c9a26b') + dot(17.8, 12.6, 1.1, ink) + dot(22.2, 12.6, 1.1, ink) + path('M17.5 15.5q2.5 1.6 5 0', 'none', ink, 1.2) +
  oval(20, 8.4, 10.5, 2.4, '#d9a95b') + path('M14.5 8q0-6.5 5.5-6.5T25.5 8z', '#d9a95b') + path('M15 6h10', 'none', '#c94f3c', 1.8);
Object.assign(symbols, {
  dandelion, scarecrow,
  // 솜털 폭죽: three small globes bursting gold; 홀씨 그물: one amber globe caught in a net; 큰 허수아비: the patched coat;
  // 풍경 허수아비: the wind chime's three pale blue tubes under a bar.
  fluff: detail(dandelion, globe(20, 11, 8, '#fff4d2', '#e4b64a', '#ffd35c') + globe(10, 27, 7, '#fff4d2', '#e4b64a', '#ffd35c') +
    globe(30, 28, 7, '#fff4d2', '#e4b64a', '#ffd35c') + path('m3 8 3 2m31-3-3 2M20 36v3', 'none', gold, 2.4)),
  seednet: detail(dandelion, globe(20, 20, 15, '#f6e3b5', '#e9a23b', '#e9a23b') +
    path('M7 12q13 8 26 0M5 22q15 6 30 0M9 31q11 5 22 0M13 7q-4 13 0 26m14-26q4 13 0 26', 'none', '#b8741f', 1.6)),
  decoy: detail(scarecrow, path('M7 5h26l-3 31H10z', '#7d8f55') + path('M20 5v31', 'none', '#5d6b3e', 1.6) +
    path('M11 14h7v7h-7z', '#c9a26b', ink, 1.4) + path('M23 24h7v6h-7z', '#d9a95b', ink, 1.4) + path('m12 17 5 1m7 9 5 0', 'none', ink, 1)),
  chime: detail(scarecrow, path('M4 5h32', 'none', wood, 3.4) + path('M10 5v20m10-20v28m10-20v16', 'none', ink, 6.4) +
    path('M10 5v20m10-20v28m10-20v16', 'none', '#bfe8ff', 4) + path('M6 36q3-3 6 0m12-1q3-3 6 0', 'none', '#8fcbe8', 2)),
});
// 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the 쇠똥구리 (a blue-black beetle behind its white snowball, amber antenna tip),
// the 지렁이 (a thick pink S with its darker band), the 고라니 (round ears, a black nose and its two white fangs), the 오소리 (a low black wedge with one
// white blaze from crown to nose and white cheek stripes over grey shoulders), the 청개구리 (lime, two eyes on top, a pale throat), and the 삽 of
// the badger's dig spot (world pins, the minimap).
const wormS = 'M8 33q-4-8 5-11t9-9q3-5 8-5';
Object.assign(symbols, {
  dungBeetle: oval(27, 23, 11, 11, '#f4f7fb') + dot(24, 18, 1.8, '#dfe8f3') + dot(31, 27, 2.2, '#dfe8f3') + dot(29, 16, 0.9, '#6b4f3a') +
    path('m15 22 6-3m-5 8 5 0', 'none', ink, 2.2) + oval(10, 26, 7.5, 9, '#2b3350') + path('M10 18v16', 'none', '#1b1f2e', 1.4) +
    path('M6 22q2-3 4-3', 'none', '#5a6fa8', 1.8) + oval(12, 15, 4.5, 3.6, '#1b1f2e') + path('M11 12 8 6', 'none', ink, 1.6) + dot(8, 6, 1.9, '#d9a441') +
    dot(13.5, 14.5, 1, '#fff'),
  worm: path(wormS, 'none', ink, 10) + path(wormS, 'none', '#e8909f', 6.5) + path('m14 18 4 6', 'none', '#c4607a', 3.6) +
    path('m7 29 4-1', 'none', '#f6c2cb', 1.6) + oval(30, 9, 5, 4.6, '#e8909f') + dot(28.2, 8.6, 1.2, ink) + dot(31.8, 8.6, 1.2, ink) +
    path('M28.6 11q1.4 1 2.8 0', 'none', ink, 1),
  waterDeer: path('M14 14Q3 14 2 4q9-2 14 7z', '#9c8670') + path('M26 14q11 0 12-10-9-2-14 7z', '#9c8670') +
    path('M12 12Q6 11 5 6.5q5-.5 8 4z', '#e8dcc8', 'none') + path('M28 12q6-1 7-5.5-5-.5-8 4z', '#e8dcc8', 'none') +
    oval(20, 21, 10, 12.5, '#9c8670') + oval(20, 30, 6.5, 4.6, '#e8dcc8', 'none') + eyes(19, 5) + oval(20, 28.4, 2.8, 2, ink, 'none') +
    path('M17 32l.8 4.5 1.4-4M23 32l-.8 4.5-1.4-4', '#fffaf0', ink, 1.1),
  badger: oval(20, 32, 17, 6.5, '#8f8b84') + oval(8, 13, 4.2, 4.2, '#2b2826', '#f5f2ea', 2) + oval(32, 13, 4.2, 4.2, '#2b2826', '#f5f2ea', 2) +
    path('M5 16q15-12 30 0l-11 18h-8z', '#2b2826') + path('M20 8v25', 'none', '#f5f2ea', 5) + path('M8.5 18 16 30m15.5-12L24 30', 'none', '#f5f2ea', 2.6) +
    dot(14, 20, 1.5, '#f5f2ea') + dot(26, 20, 1.5, '#f5f2ea') + dot(14, 20, 0.9, ink) + dot(26, 20, 0.9, ink) + oval(20, 33, 2.8, 2, ink, 'none'),
  treeFrog: oval(12, 14, 5.5, 5.5, '#86d84a') + oval(28, 14, 5.5, 5.5, '#86d84a') + oval(20, 24, 15, 11, '#86d84a') +
    dot(12, 14, 3.4, '#fff') + dot(28, 14, 3.4, '#fff') + dot(12.6, 14.6, 1.8, ink) + dot(28.6, 14.6, 1.8, ink) +
    path('M11 25q9 5 18 0', 'none', '#3f7a22', 1.8) + oval(20, 31, 6, 3.6, '#e8f8c8', 'none'),
  dig: path('M3 36q8-8 16-2 9-6 18 2z', '#7a5236') + path('M29 4 17 22', 'none', wood, 3.6) + path('m25.5 2.5 7 4.5', 'none', ink, 3.2) +
    path('M13 19l8 5-3.5 9q-4 2-7.5-.5T8 24z', '#a9b3bb'),
});
// 3.8.0 봄숲 물장화 (the hero's 2부 gear: the stage-4 result's art('boots'), screens.js): a pair of blue rubber boots, the back one a shade darker
// and set up and right, white cuffs, dark soles, a shine down the front shaft and a drop of brook water.
const boot = (body, sole) => path('M8 9h11v14q9 0 12.5 5 1.5 3-.5 6H8z', body) + path('M7 5.5h13v5H7z', '#eef7ff') + path('M9 33.6h21.5', 'none', sole, 2.6);
symbols.boots = `<g transform="translate(6 -2.5)">${boot('#2f6cb8', '#1d3f73')}</g>` + boot('#3f86d8', '#24508f') +
  path('M11.5 14v7', 'none', '#b6dbff', 2.4) + path('M24 27q3 .5 5 2.5', 'none', '#b6dbff', 2) + path('M34.5 4.5q3 4 0 6.2-3-2.2 0-6.2z', '#8fd4f2', ink, 1.4);
// 3.9.0 꽃밭 꽃 바구니 (the stage-12 result's art('basket')): a woven basket with a looped handle, three flowers (pink, white, yellow) and a leaf.
symbols.basket = path('M9 16q11-15 22 0', 'none', wood, 2.6) + oval(13, 15, 4, 4, '#ff9fcf') + oval(20, 12, 4, 4, '#fff7f0') + oval(27, 15, 4, 4, '#ffd15c') +
  dot(13, 15, 1.4, '#ffd15c') + dot(20, 12, 1.4, '#ffd15c') + dot(27, 15, 1.4, '#e97a2f') + path('M30 18q6-4 7 1-4 3-7-1z', '#8fcf5a', ink, 1.4) +
  path('M6 18h28l-3 16H9z', '#d9a15b') + path('M7 23h26M8 28h24M14 18l-1 16m7-16v16m6-16 1 16', 'none', '#9c6a35', 1.5);
// 4.0.0 바람개비 (the stage-15 result's art('pinwheel')): four bright blades round a gold pin on a wooden stick.
symbols.pinwheel = path('M20 20v17', 'none', wood, 2.6) + path('M20 20 20 4q8 3 0 16z', '#ef6b5b') + path('M20 20 36 20q-3 8-16 0z', '#5fb6e6') +
  path('M20 20 20 36q-8-3 0-16z', '#ffd15c') + path('M20 20 4 20q3-8 16 0z', '#8fcf5a') + dot(20, 20, 2.2, '#c98a2e');
// 6.0.0 the rule cards' pictures ('card-<id>', data/v6/cards.js): what the card does, in two or three big shapes of the same sticker set: who starts it and
// what comes of it. at(x, y, k, drawing): a drawing of the set moved and scaled; stars and arcs in gold say 'hit', pale blue lines say 'moves'.
const at = (x, y, k, body) => `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`;
const hit = (x, y, k = 1) => at(x, y, k, path('m10 0 2.6 6.4L19 4l-2.6 6.4L23 13l-6.6 2.6L19 22l-6.4-2.4L10 26l-2.6-6.4L1 22l2.6-6.4L-3 13l6.6-2.6L1 4l6.4 2.4z', '#ffd15c', ink, 1.8));
const swish = (d, w = 2.6) => path(d, 'none', ink, w + 2) + path(d, 'none', '#bfeaff', w);
const hop = (d, w = 2.8) => path(d, 'none', ink, w + 2) + path(d, 'none', '#ffd15c', w);
const cone = (x, y, k) => at(x, y, k, path('M10 1q9 7 7 17-2 7-7 8-5-1-7-8Q1 8 10 1z', '#a8683e') + path('m5 9 5 4 5-4M3.6 15l6.4 5 6.4-5', 'none', '#f5c483', 2));
const burr = (x, y, k) => at(x, y, k, path('m16 0 3 6 6-4v7l7-1-3 6 6 3-6 3 4 6-7-1 1 7-6-4-3 6-4-6-5 4v-7l-7 1 4-6-6-3 6-3-4-6 7 1-1-7 6 4z', '#a5703a') + oval(16, 17, 7, 6.4, '#7a4526') + path('M12 15q2-3 5-3', 'none', '#e7a86a', 2));
const house = (x, y, k) => at(x, y, k, path('M5 15h22v17H5z', '#e7a86a') + path('M1 16 16 3l15 13-3 3H4z', '#e2553f') + path('M12 32v-9h8v9z', '#7a4526'));
const mirrorOf = (x, flip) => at(x, 9, 0.5, flip ? `<g transform="translate(40 0) scale(-1 1)">${mirror}</g>` : mirror);
const drops = path('M10 27q-4 6 0 7 4-1 0-7z', '#9be34f', ink, 1.6) + path('M29 30q-3 5 0 6 3-1 0-6z', '#9be34f', ink, 1.4);
Object.assign(symbols, {
  'card-splitCone': cone(12, 0, 0.82) + cone(1, 20, 0.64) + cone(14, 23, 0.58) + cone(27, 20, 0.64) + hop('m12 21-3 2m11-1v1m8-3 3 2', 2),
  'card-rollNut': path('M1 35h38', 'none', '#b98654', 4) + burr(9, 4, 0.86) + swish('M2 14h6M1 21h6M3 28h6'),
  'card-trapDomino': at(-2, 12, 0.62, trap) + at(17, 12, 0.62, trap) + hop('M9 12q11-13 20-2m-1-6 1 6-6 0'),
  'card-puddle': oval(20, 28, 17, 8.5, '#61b9e8') + oval(20, 27, 9.5, 4, 'none', '#d4f4ff', 2) + path('M20 2q-7 9-7 13a7 7 0 0 0 14 0q0-4-7-13z', '#8fd7f2') + shine('M17 14q-1 3 1 5'),
  'card-birdFall': at(6, -1, 0.66, crow) + swish('M12 2V9M29 1v8') + path('M2 36q5-6 10-2 4-6 9-1 5-5 9 0 5-3 8 3z', '#e8d2a8') + hit(13, 22, 0.5),
  'card-strawDance': at(7, 0, 0.66, scarecrow) + hop('M7 30q13 9 26 0m-5-1 5 1-1 5', 2.4) + swish('M4 8q-3 5 0 9M36 8q3 5 0 9', 2),
  'card-babyBee': at(12, 1, 0.68, bee) + path('M3 35q10 1 9-8', 'none', ink, 1.8) + at(0, 23, 0.34, hive) + hit(30, 27, 0.36),
  'card-highFive': path('M4 36V20l2-9 3 1v7l1-13 4 0 1 12 2-11 4 1-1 13 3-8 3 2-4 14-4 6z', '#ed9765') + hit(24, 1, 0.56) + hop('M30 21l5 3m-7 2 3 5', 2),
  'card-slipAcorn': at(18, 20, 0.5, acorn) + at(0, 2, 0.62, `<g transform="rotate(-38 20 20)">${face('#c8b39c', roundEars('#c8b39c'))}</g>`) + swish('M3 35h13M1 30h8'),
  'card-angryBarn': house(4, 5, 1) + path('m9 19 6 3m10-3-6 3', 'none', ink, 2.4) + path('M5 6q-5-2-2-6m30 6q5-2 2-6', 'none', '#eb6551', 2.8),
  'card-popcorn': [[1, 15, 0.42], [12, 1, 0.48], [25, 12, 0.42]].map(([x, y, k]) => at(x, y, k, acorn)).join('') + hit(11, 19, 0.72) + hop('m9 21-3 3m25-3 3 3', 2),
  'card-honeyFire': at(0, 12, 0.72, symbols.honey) + at(13, -1, 0.68, path('M12 30Q0 20 12 7q-1 5 3 7 0-9 8-14 0 8 7 12 5 13-7 18z', '#ef6a2a') + path('M15 29q-5-6 3-12 1 4 4 4 4 4 0 8z', '#ffd15c')),
  'card-venomZap': at(6, 0, 0.72, bolt) + drops + oval(20, 31, 9, 5, '#9be34f') + dot(17, 30, 1.6, '#e6ffc4') + dot(23, 32, 1.2, '#e6ffc4'),
  'card-iceShards': at(9, 8, 0.56, path('m20 2 12 16-12 19L7 18z', '#b9efff') + shine('m18 15 3-5')) + [[3, 6, -50], [33, 6, 50], [3, 30, -130], [33, 30, 130]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${path('M0-6 3.4 3h-6.8z', '#dff8ff', ink, 1.6)}</g>`).join(''),
  'card-bowling': oval(13, 24, 11.5, 11.5, '#a8683e') + shine('M7 20q2-4 5-4') + dot(15, 20, 1.5, ink) + dot(19, 23, 1.5, ink) + at(25, 2, 0.5, symbols.ant) + at(27, 20, 0.42, symbols.ant) + hit(22, 13, 0.42),
  'card-bigFall': at(7, 0, 0.64, beetle) + path('M2 31q8-5 18-5t18 5', 'none', ink, 5) + path('M2 31q8-5 18-5t18 5', 'none', '#e8c27a', 2.6) + path('M5 37q7-4 15-4t15 4', 'none', ink, 4.6) + path('M5 37q7-4 15-4t15 4', 'none', '#e8c27a', 2.2),
  'card-threeHits': hit(8, 5, 1.1) + at(-1, -1, 0.42, sling) + at(23, -1, 0.42, cannon) + at(11, 24, 0.42, shroom),
  'card-loner': path('M4 37q16-9 32 0z', '#9ec965') + at(8, 9, 0.6, sling) + at(23, 0, 0.42, symbols.star) + hop('M3 21h4m26 0h4', 2),
  'card-neighbor': at(-1, 16, 0.55, sling) + at(19, 16, 0.55, cannon) + hop('M10 14q10-11 20 0m0-5v5h-5', 2.4) + at(14, -2, 0.3, symbols.star),
  'card-mirrorLink': hop('M10 19h20', 4) + mirrorOf(-4, false) + mirrorOf(24, true) + hit(14, 10, 0.5) + at(13, 27, 0.34, symbols.ant),
  'card-barnKick': house(-1, 7, 0.84) + path('M21 28l10 3 1 5-5 1-9-4z', '#7a4526') + at(25, 1, 0.38, face('#c8b39c', roundEars('#c8b39c'))) + swish('M25 21l4-4m2 6 5-2', 2) + hit(29, 21, 0.34),
  'card-logBack': at(3, 11, 0.8, symbols.fireLog) + hop('M34 15Q30 2 15 5m4-4-4 4 5 3'),
  'card-acornRain': [[2, 2, 0.42], [21, 0, 0.5], [9, 16, 0.54], [26, 20, 0.36]].map(([x, y, k]) => at(x, y, k, acorn)).join('') + swish('M14 2v8M35 2v6M5 24v7', 2),
});
export const towerColors = {sling:'#a47345',cannon:'#78667c',trap:'#dd5f32',fountain:'#61b9d8',hive:'#efa234',shroom:'#9c72b6',mirror:'#e5dd8a',
  // 3.4.0: the dandelion's seed white and the scarecrow's straw.
  dandelion:'#f4efe0',scarecrow:'#d9a95b'};
const markup = Object.create(null);
for (const [name, body] of Object.entries(symbols)) {
  markup[name] = `<svg class="ag-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
}
// 6.0.0 whether a picture of this name is in the set (a rule card's: 'card-<id>').
export const hasIcon=name=>Object.hasOwn(markup,name);
export function icon(name) { return markup[name] ?? markup.acorn; }
