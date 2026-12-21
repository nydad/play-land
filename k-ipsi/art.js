// 320×94 원화. 정수 좌표의 스프라이트와 가구를 층별로 그린다.
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
const ink = "#332440",
  light = "#ffe6ae",
  wood = "#9c5260",
  red = "#e36c57",
  aqua = "#60acaf";
function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}
function frame(x, y, w, h, c) {
  rect(x - 1, y - 1, w + 2, h + 2, ink);
  rect(x, y, w, h, c);
}
function person(x, y, woman, adult, color, t, age = 0) {
  const hair = adult ? "#49304b" : "#6a3b45",
    skin = "#ffc391",
    h = adult ? 15 : 7 + Math.min(7, age),
    a = y - h - 18;
  rect(x - 10, y, 22, 2, "#653956");
  for (const n of [-5, 2]) {
    rect(x + n, y - 6, 5, 6, ink);
    rect(x + n, y - 2, 4, 2, light);
  }
  frame(x - 6, y - h - 4, 13, h, color);
  rect(x - 4, y - h - 4, 9, 2, light);
  rect(x, y - h - 2, 1, h - 3, ink);
  for (let i = 0; i < 2; i++) {
    rect(x - 8 + i * 15, y - h - 3, 3, h - 2, color);
    rect(x - 8 + i * 15, y - 6, 3, 2, skin);
  }
  if (woman) {
    rect(x - 10, a + 4, 21, 14, ink);
    rect(x - 9, a + 4, 19, 13, hair);
  }
  frame(x - 8, a, 17, 13, hair);
  rect(x - 6, a - 2, 12, 3, ink);
  rect(x - 5, a - 1, 10, 3, hair);
  rect(x - 7, a + 6, 15, 7, skin);
  rect(x - 5, a + 12, 11, 3, skin);
  for (const n of [-7, -4, 1, 6]) rect(x + n, a + 4, 3, n === -7 ? 5 : 3, hair);
  rect(x - 6, a + 1, 7, 1, "#a06059");
  rect(x + 2, a + 2, 3, 1, "#a06059");
  if (woman) {
    rect(x + 6, a + 4, 4, 2, "#ffad64");
    rect(x + 7, a + 3, 2, 4, light);
  }
  for (const n of [-4, 3]) {
    rect(x + n, a + 8, 2, t % 37 === 0 ? 1 : 3, ink);
    rect(x + n - 1, a + 11, 3, 1, "#ed8879");
  }
  rect(x, a + 12, 2, 1, ink);
}
function draw(t) {
  let road = scene === "road",
    night = scene === "rush",
    a = state?.year || 0;
  rect(0, 0, 320, 94, "#bc6b69");
  const winter = state && [12, 1, 2].includes(month()),
    summer = state && [6, 7, 8].includes(month());
  const sky = night
    ? ["#262048", "#403566", "#59508e", "#a36993"]
    : winter
      ? ["#747ca7", "#999dc2", "#c9cdee", "#ffdcc0"]
      : summer
        ? ["#4688b5", "#6daacc", "#9ad5df", "#ffe6aa"]
        : ["#9161a0", "#d47b92", "#f99b75", "#ffcf85"];
  sky.forEach((c, i) => rect(0, i * 13, 320, 14, c));
  for (let j = -7; j <= 7; j++) {
    let w = Math.floor(Math.sqrt(54 - j * j));
    rect(191 - w, 24 + j, w * 2, 1, "#fff1b2");
  }
  for (let i = 0; i < 10; i++) {
    let x = ((i * 73 + Math.floor(t / 8)) % 350) - 25,
      y = 4 + ((i * 7) % 24);
    rect(x, y, 18, 1, "#ffe4ad");
    rect(x + 5, y - 1, 8, 1, "#ffe4ad");
  }
  for (let i = 0; i < 26; i++) {
    let x = 14 * i - (road ? t % 14 : 0),
      y = 29 + ((i * 23) % 18);
    rect(x, y, 13, 37, "#684768");
    rect(x + 3, y - 2, 6, 2, ink);
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 3; k++)
        rect(
          x + 2 + k * 4,
          y + 3 + j * 5,
          2,
          2,
          (i * j + k) % 3 ? light : "#a47085",
        );
  }
  if (winter)
    for (let i = 0; i < 56; i++)
      rect(
        (i * 43 + Math.floor(t / 2)) % 320,
        (i * 71 + t) % 55,
        1,
        1,
        "#fff7f2",
      );
  if (road) {
    rect(0, 61, 320, 34, "#4d4061");
    for (let j = 0; j < 10; j++)
      rect(j * 40 - ((t * 4) % 40), 82, 21, 2, light);
    frame(125, 60, 64, 15, red);
    frame(136, 49, 39, 11, red);
    rect(140, 50, 14, 9, "#adc3ce");
    rect(157, 50, 15, 9, "#adc3ce");
    for (const n of [133, 171]) {
      rect(n, 70, 11, 10, ink);
      rect(n + 3, 72, 5, 5, "#bbb8d1");
    }
    rect(185, 63, 6, 4, light);
    return;
  }
  for (const x of [0, 245]) rect(x, 0, 80, 69, "#d68d74");
  for (const x of [78, 121, 203, 243]) frame(x, 0, 3, 56, wood);
  frame(75, 54, 176, 4, "#e89a6b");
  rect(0, 59, 320, 9, "#ebae7c");
  for (const x of [69, 234]) {
    rect(x, 0, 17, 55, "#87435c");
    rect(x + 3, 0, 4, 54, "#c55467");
    rect(x + 11, 0, 3, 54, "#e5756e");
    rect(x, 32, 17, 3, "#ffc565");
  }
  for (let j = 0; j < 4; j++) {
    rect(0, 68 + j * 7, 320, 7, "#81435a");
    rect(0, 68 + j * 7, 320, 6, "#b56361");
    for (let i = 0; i < 8; i++) rect(i * 51 + j * 13, 68 + j * 7, 1, 6, wood);
  }
  frame(9, 14, 48, 57, wood);
  for (let j = 0; j < 3; j++) {
    rect(12, 16 + j * 18, 42, 15, ink);
    for (let k = 0; k < 9; k++) {
      let h = 6 + ((j + k * 7) % 8);
      rect(
        13 + k * 4,
        31 + j * 18 - h,
        3,
        h,
        [light, aqua, red, "#9970a0"][(k + j) % 4],
      );
      rect(13 + k * 4, 29 + j * 18, 3, 1, "#fff2bd");
    }
  }
  frame(266, 10, 29, 25, light);
  rect(266, 10, 29, 6, red);
  for (let i = 0; i < 20; i++)
    rect(
      270 + (i % 5) * 5,
      19 + Math.floor(i / 5) * 4,
      2,
      2,
      i === 8 ? red : wood,
    );
  frame(258, 49, 53, 22, wood);
  frame(261, 52, 47, 7, "#eb9870");
  rect(282, 54, 5, 2, ink);
  frame(272, 43, 10, 5, red);
  for (let k = 0; k < 6; k++)
    rect(268 + k * 3, 37 - (k % 3) * 2, 5, 6, ["#31726c", "#83b87e"][k % 2]);
  rect(82, 77, 153, 12, "#843b56");
  rect(86, 78, 144, 9, "#e18a70");
  rect(89, 80, 138, 5, "#984764");
  person(108, 78, !!family.mom, true, aqua, t);
  person(
    157,
    71,
    !!family.girl,
    false,
    a >= 7 ? "#657cb4" : "#ffb344",
    t + 12,
    a,
  );
  person(
    209,
    78,
    scene === "tutor" ? true : !family.mom,
    true,
    scene === "tutor" ? "#8889bf" : red,
    t + 23,
  );
  for (let x of [130, 188]) frame(x, 73, 4, 11, wood);
  frame(121, 68, 80, 6, "#ea9263");
  rect(121, 68, 80, 2, "#ffca86");
  rect(146, 65, 23, 4, light);
  rect(157, 65, 1, 4, wood);
  rect(133, 62, 5, 6, aqua);
  for (let i = 0; i < Math.min(5, a + 1); i++)
    frame(179, 65 - i * 3, 15, 2, [red, aqua, light][i % 3]);
  if (scene === "tutor") {
    rect(166, 62 + (t % 3), 11, 2, ink);
    rect(177, 62 + (t % 3), 2, 2, red);
  }
  if (scene === "rush") {
    frame(143, 57, 26, 12, ink);
    rect(145, 59, 22, 8, aqua);
    rect(148, 62, 1 + (t % 17), 2, light);
  }
}
