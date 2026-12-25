# 학부모 1회차 그림 요청서 (출시판 마지막 23장)

> **다음에 그릴 그림은 8장에 있다.** 온몸 그림 여덟 장을 나이에 맞는 등신으로 다시 그리는 일이다. 새로 넘길 말도 8장에 있다.
>
> 23장은 2026년 12월 24일에 모두 받아 게임과 스토어 그림에 넣었다. 6장까지는 그때 넘긴 글을 그대로 두었다. 그림을 다시 그릴 때 규격과 칸의 차례를 여기서 본다. 어느 그림이 어디에 나오는지는 7장에 있다.

그림을 그리는 에이전트에게 이 파일 하나만 넘긴다. 필요한 것은 모두 이 문서와 저장소에 있다. 예전 요청서는 읽지 않아도 된다.

## 0. 그대로 복사해서 넘길 말

```text
nydad/play-land 저장소의 hakbumo-app 브랜치에서 docs/art-request.md 를 처음부터 끝까지 읽고, 거기 적힌 그림 23장을 그려 줘.
- hakbumo-app 의 최신 커밋에서 codex/hakbumo-art 브랜치를 새로 만들어 거기에 커밋하고 푸시한다. hakbumo-app 과 main 에는 직접 올리지 않는다.
- 그리기 전에 문서 2장에 적힌 본보기 그림(game/assets/*.webp)을 직접 열어 보고, 같은 사람이 그린 그림처럼 맞춘다. 본보기 그림은 그릴 때마다 함께 넣는다.
- 1장 표의 차례대로 한 장씩 만든다. 한 장이 끝날 때마다 검사하고, 미리보기를 눈으로 보고, 통과하면 커밋한다. 중간에 멈춰도 그때까지 올린 그림은 쓸 수 있다.
- 파일 이름, 크기, 칸의 차례를 바꾸지 않는다. 이미 있는 그림은 덮어쓰지 않는다. 게임 코드와 글도 고치지 않는다.
- 글자, 숫자, 상표, 학교 이름, 실존 인물은 그리지 않는다. 학생은 노출이 없는 평범한 차림으로 그린다.
- 다 끝나면 문서 6장의 표로 스스로 확인하고, 그린 그림과 못 그린 그림을 나눠 알려 준다.
```

## 1. 그릴 그림

**학부모 1회차**는 한국의 맞벌이 부모가 되어 아이를 초등학교 5학년부터 고3(또는 재수)까지 키우는 도트 게임이다. 돈을 받고 파는 앱으로 낸다. 화면은 휴대폰 세로가 먼저라 그림이 크게 보인다. 플레이어는 엄마나 아빠를 고르고, 아이도 딸이나 아들을 고른다. 첫아이를 다 키우면 2회차에서 동생을 키우고, 3회차에서는 다 자란 아이가 부모가 된다.

지금 그림이 58장 있다. 아래는 그 그림으로 게임을 수십 번 끝까지 돌려 보고 정말 모자란 것만 고른 것이다. **1번부터 14번까지는 꼭 필요하고, 15번부터는 있으면 훨씬 좋아지는 것이다.** 한 장씩 따로 들어와도 된다.

칸은 가로 × 세로다. 칸 번호는 늘 왼쪽 위에서 오른쪽으로 세고, 줄이 끝나면 아랫줄로 간다.

| 차례 | 파일 | 무엇 | 칸 | 크기(px) | 배경 | 필요 | 쓰이는 곳 |
| ---: | --- | --- | --- | --- | --- | --- | --- |
| 1 | `worried` | 걱정하는 어른들 | 4×2 | 1774×887 | 투명 | 꼭 | 걱정스러운 전화, 따지러 온 이웃, 진료실. 한 판에 12번 |
| 2 | `icon-front` | 앱 아이콘의 아이 | 1 | 1024×1024 | 투명 | 꼭 | 두 스토어, 휴대폰 화면, 앱을 켤 때 |
| 3 | `feature` | 스토어 가로 소개 그림 | 1 | 2048×1000 | 꽉 참 | 꼭 | 구글 플레이 소개 맨 위 |
| 4 | `meals` | 밥상 아홉 가지 | 3×3 | 1672×941 | 꽉 참 | 꼭 | 저녁 먹는 장면. 한 판에 30번 |
| 5 | `house2` | 우리 집을 다른 쪽에서 본 그림 | 3×3 | 1672×941 | 꽉 참 | 꼭 | 집 안 장면. 매달 여러 번 |
| 6 | `pals-girl` | 딸의 친구 넷 | 4×2 | 1774×887 | 투명 | 꼭 | 친구 이야기. 한 판에 7번쯤 |
| 7 | `pals-boy` | 아들의 친구 넷 | 4×2 | 1774×887 | 투명 | 꼭 | 위와 같다. 아들을 키우는 집 |
| 8 | `troubles` | 큰일이 터진 날의 세로 장면 | 4×2 | 1800×1600 | 꽉 참 | 꼭 | 휴대폰 화면을 꽉 채운다. 한 판에 13번쯤 |
| 9 | `winter` | 까만 패딩을 입은 고3 | 4×2 | 1774×887 | 투명 | 꼭 | 수능 날 저녁. 모든 판 |
| 10 | `examcrowd` | 수능 날 교문의 사람들 | 4×2 | 1774×887 | 투명 | 꼭 | 수능 날 아침과 저녁. 모든 판 |
| 11 | `bowed` | 고개 숙인 아이 | 4×2 | 1774×887 | 투명 | 꼭 | 아이 말을 끝까지 듣는 화면. 한 판에 두 번쯤 |
| 12 | `uniform` | 교복을 입어 보는 아이 | 4×2 | 1774×887 | 투명 | 꼭 | 초6 2월 교복 맞추는 날. 모든 판 |
| 13 | `elder` | 어른이 된 첫째 | 4×2 | 1774×887 | 투명 | 꼭 | 2회차 이야기와 결말 |
| 14 | `second` | 사진 찍는 동생, 나이 든 부모 | 4×2 | 1774×887 | 투명 | 꼭 | 2회차로 넘어가는 장면, 3회차 |
| 15 | `outside` | 동네 바깥 아홉 곳 | 3×3 | 1672×941 | 꽉 참 | 좋음 | 마트, 서점, 시장, 도서관. 한 판에 5번쯤 |
| 16 | `cards2` | 중고등학교 때의 방향 카드 | 3×3 | 1672×941 | 꽉 참 | 좋음 | 세 달마다 고르는 카드. 한 판에 18번 |
| 17 | `crush2` | 사복 입은 첫사랑 | 4×2 | 1774×887 | 투명 | 좋음 | 첫사랑 이야기 |
| 18 | `moments5` | 이야기의 물건과 장면 | 3×3 | 1672×941 | 꽉 참 | 좋음 | 첫사랑, 편지, 앨범, 첫째가 온 날 |
| 19 | `grow` | 해마다 크는 아이 | 4×2 | 1774×887 | 투명 | 좋음 | 학년이 끝나는 화면. 한 판에 7번 |
| 20 | `things1` | 집에 남는 물건 1 | 8×3 | 1536×576 | 투명 | 좋음 | 아이 방, 거실, 수첩 |
| 21 | `things2` | 집에 남는 물건 2 | 8×3 | 1536×576 | 투명 | 좋음 | 위와 같다 |
| 22 | `pets` | 같이 사는 동물 | 4×6 | 768×1152 | 투명 | 좋음 | 동물을 키우는 집 |
| 23 | `noodles` | 중국집 안 | 1 | 1672×941 | 꽉 참 | 좋음 | 셋이 짜장면을 먹으러 간 날. 한 판에 한두 번 |

파일은 모두 `.webp` 다. 게임 그림은 `game/assets/이름.webp`, 스토어 그림 두 장(`icon-front`, `feature`)은 `store/art/이름.webp` 에 넣는다.

## 2. 그림체와 인물

### 본보기로 열어 볼 그림

모두 `game/assets/` 에 있다. 새 그림을 만들 때마다 해당하는 줄의 그림을 열어 보고 참조로 함께 넣는다.

| 무엇을 그릴 때 | 본보기 |
| --- | --- |
| 딸과 아들 | [kids](../game/assets/kids.webp), [home](../game/assets/home.webp), [quiet](../game/assets/quiet.webp) |
| 부모 | [family](../game/assets/family.webp) 윗줄, [momdad1](../game/assets/momdad1.webp), [momdad3](../game/assets/momdad3.webp) |
| 이웃, 의사, 할머니 | [people1](../game/assets/people1.webp), [people2](../game/assets/people2.webp) |
| 친구와 좋아하는 아이 | [buddy](../game/assets/buddy.webp), [crush](../game/assets/crush.webp) |
| 어른이 된 아이 | [grown](../game/assets/grown.webp), [years](../game/assets/years.webp) 아랫줄 |
| 온몸 그림 | [mini-girl1](../game/assets/mini-girl1.webp), [mini-girl2](../game/assets/mini-girl2.webp), [mini-girl3](../game/assets/mini-girl3.webp), [mini-boy1](../game/assets/mini-boy1.webp), [mini-boy2](../game/assets/mini-boy2.webp), [mini-boy3](../game/assets/mini-boy3.webp), [mini-parents2](../game/assets/mini-parents2.webp) |
| 우리 집 | [daily](../game/assets/daily.webp) 1~4번, [house](../game/assets/house.webp), [dream](../game/assets/dream.webp) 4번, [after](../game/assets/after.webp) 2번, 텔레비전과 스탠드는 [season](../game/assets/season.webp) 5번 |
| 교복 | 중학교는 [kids](../game/assets/kids.webp) 3번 칸(흰 셔츠, 베이지 니트 조끼, 남색 줄무늬 넥타이)과 [moments3](../game/assets/moments3.webp) 1번, 5번(남색 재킷 소매). 고등학교는 `kids` 4번 칸 |
| 동네와 장소 | [places](../game/assets/places.webp), [town](../game/assets/town.webp), [season](../game/assets/season.webp) |
| 얼굴 없는 장면 | [moments](../game/assets/moments.webp), [moments4](../game/assets/moments4.webp), [cards](../game/assets/cards.webp) |
| 작은 물건 | [rooms](../game/assets/rooms.webp), [icons](../game/assets/icons.webp) |

### 바뀌지 않는 인물 설정

새 표정과 옷에서도 머리, 안경, 소품은 그대로다. 또래 가운데 별 머리핀과 동그란 안경은 플레이어의 아이만 쓴다. 친구나 좋아하는 아이에게는 그리지 않는다. 그림별 프롬프트가 따로 적은 것(`elder` 3번의 묶은 머리, `second` 의 하얗게 센 머리)만 예외다.

| 인물 | 늘 같은 것 | 나이에 따라 |
| --- | --- | --- |
| 딸 | 노란 별 머리핀(화면에서 왼쪽 관자놀이), 앞머리, 짙은 갈색 머리, 안경 없음 | 초5, 초6은 어깨 길이 머리. 중학생은 높은 포니테일. 고등학생부터 긴 생머리. 스물다섯쯤에는 물결진 긴 머리에 작은 진주 귀걸이(`grown`) |
| 아들 | 살짝 헝클어진 짧은 짙은 갈색 머리 | 초5, 초6은 안경 없음. 중학생부터 얇고 동그란 테 안경. 고등학생부터 가운데로 가른 앞머리에 같은 안경 |
| 엄마 | 진주 귀걸이 | 젊을 때는 어깨까지 오는 굵은 웨이브, 적갈색 카디건, 크림색 터틀넥. 중년에는 짧은 웨이브에 흰머리 한 가닥, 얇은 붉은 테 안경, 주황 카디건, 크림색 블라우스 |
| 아빠 | 짙은 눈썹, 웨이브 진 짧은 머리 | 젊을 때는 청록 셔츠에 흰 티, 안경 없음. 중년에는 흰머리 한 가닥, 얇고 동그란 테 안경, 남색 카디건, 체크 셔츠 |
| 단짝 | 딸의 단짝은 밝은 밤색 단발(초등 때는 양 갈래). 아들의 단짝은 아주 짧은 머리와 볼의 반창고 | 새로 그리는 친구는 단짝과 한눈에 달라야 한다 |

### 공통 프롬프트

모든 프롬프트는 **[공통] + [종류] + 그림별 프롬프트** 차례로 이어 붙인다. [인물]은 `worried` `icon-front` `feature` `winter` `examcrowd` `bowed` `uniform` `elder` `second` `grow` 에만 [종류] 앞에 붙인다. 친구나 좋아하는 아이의 그림(`pals-girl` `pals-boy` `crush2`)에 붙이면 별 머리핀이 따라 나오니 붙이지 않는다.

`icon-front` `feature` `troubles` `pets` `noodles` 는 그림별 프롬프트에 판의 모양까지 적혀 있어 [종류]가 없다. `things1` `things2` 는 20, 21번 절의 앞부분이 [종류]를 대신한다. 앞뒤 말이 어긋나면 그림별 프롬프트를 따른다.

[공통]

```text
STYLE: detailed 16-bit era pixel art for a Korean family life-sim game, drawn by the same hand as the attached reference sheets. Clearly visible square pixels (one art pixel is about 2 px at sheet size, exactly as fine as in the attached references), dark plum outline (#20121c to #3a2830), warm key light from the upper left, copper highlights in brown-black hair, skin base #fcc195, rich saturated colour, soft cel shading with very little dithering. Contemporary South Korea. Everyone is an original character, not a likeness of any real person. Students wear ordinary, modest, fully covering everyday clothes.
AVOID: text, letters, numbers, logos, brand shapes, school crests, watermark, readable signs or screens, border lines or gaps between cells, blurry or smooth vector rendering, 3D rendering, photo texture, extra fingers, broken glasses, revealing clothes.
```

[인물]

```text
CHARACTERS (never change hair, glasses, hairpin or earrings):
DAUGHTER: yellow star hairpin at the temple on the viewer's left, bangs, dark brown hair, no glasses. Age 11 to 12 shoulder-length hair; age 13 to 15 high ponytail; age 16 to 20 long straight hair; about 25 long, softly waved hair and small pearl earrings.
SON: slightly messy short dark brown hair. Age 11 to 12 no glasses; age 13 to 15 thin round glasses; age 16 and older the same thin round glasses with a parted fringe.
YOUNG MOTHER: thick wavy hair to the shoulders, pearl earrings, reddish-brown cardigan, cream turtleneck. MIDDLE-AGED MOTHER: short wavy hair with one white streak, thin red-framed glasses, pearl earrings, orange cardigan, cream blouse.
YOUNG FATHER: short wavy hair, thick eyebrows, teal shirt over a white T-shirt, no glasses. MIDDLE-AGED FATHER: the same hair with one white streak, thin round glasses, navy cardigan, checked shirt.
```

[종류: 인물, 가슴 위] `worried` `pals-girl` `pals-boy` `winter` `bowed` `uniform` `elder` `crush2` `second`

```text
SHEET: 4 columns x 2 rows, 8 separate bust portraits, each centred in its own equal cell, transparent background. Three-quarter view facing the viewer's right, cut at mid-chest, torso touching the bottom edge of the cell, at least 8 px of empty space above the hair, nothing crossing into a neighbouring cell. Head size and head position match reference "home": the top of the hair about 20 px below the top of the cell. Where the sheet prompt below states another view or shows hands, follow the sheet prompt.
```

[종류: 온몸] `examcrowd` `grow`

```text
SHEET: 4 columns x 2 rows, 8 separate full-body chibi figures about 2.5 heads tall, transparent background, same chunky pixel size as reference "mini-girl1". All feet stand on one common baseline 20 px above the bottom of each cell. At least 8 px free on the left and right of every cell, nothing crossing into a neighbouring cell, no cast shadow, no floor.
```

[종류: 장소와 장면] `meals` `house2` `outside` `cards2` `moments5`

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art scenes, no gaps and no border lines between cells, every cell a complete picture of its own. Never show a face. Where people appear, show only hands or backs, and hide the hair of the main figures with hoods, hats or scarves so gender cannot be told. All screens, papers, labels and signs are blank shapes.
```

## 3. 규격

| 종류 | 한 칸 | 꼭 지킬 것 |
| --- | --- | --- |
| 인물 4×2 | 443.5×443.5 | RGBA. 빈 곳은 완전히 투명. 몸통이 칸 바닥에 닿는다. 머리 위 8px 이상 비움. 옆 칸을 침범하지 않음 |
| 온몸 4×2 | 443.5×443.5 | RGBA. 발이 칸 바닥에서 20px 위에 있고 여덟 칸의 발 높이가 같다. 좌우 8px 이상 비움 |
| 장소와 장면 3×3 | 557.3×313.7 | RGB. 투명한 곳 없음. 칸 사이에 선이나 여백 없음 |
| 세로 장면 4×2 | 450×800 | RGB. 위와 같다 |
| 한 장짜리 장면 `noodles` | 1672×941 | RGB. 칸을 나누지 않고 판 전체가 그림 한 장이다 |
| 물건과 동물 | 192×192 | RGBA. 바닥이 칸 아래에서 10px 위. 좌우 6px 이상 비움 |

- 파일 하나는 1,000KB 를 넘지 않는다. 처음에는 WebP 품질 95 안팎으로 저장하고(무손실은 거의 다 1,000KB 를 넘는다), 줄이는 일은 5장의 명령에 맡긴다. 스토어 그림 두 장은 명령이 줄이지 않으니 직접 1,000KB 아래로 맞춘다.
- 칸의 크기가 딱 떨어지지 않는 판이 있다. 칸의 시작은 `반올림(칸 번호 × 판 너비 ÷ 칸 수)` 이다. 1774 판의 세로 경계는 0, 444, 887, 1330, 가로 경계는 0, 444 이고, 1672×941 판의 세로 경계는 0, 557, 1115, 가로 경계는 0, 314, 627 이다.
- 투명 배경을 바로 못 만들면 `#FF00FF` 단색 배경으로 뽑아 지운다. 외곽선에 분홍색이 남지 않게 한다.
- 크기를 바꿀 때는 점을 그대로 늘리거나 줄이는 방식(nearest neighbour)만 쓴다. 흐리게 늘리면 도트가 뭉개진다.
- 한 번에 여덟 칸이나 아홉 칸이 잘 안 나오면 한 줄이나 한 칸씩 뽑아 정해진 크기의 판에 붙여도 된다. 그때는 칸끼리 점의 크기, 선의 굵기, 얼굴 크기를 맞춘다.
- `house2` 와 `outside`, `noodles` 는 게임이 사람을 왼쪽 아래와 오른쪽 아래에 세운다. 그 두 자리에는 중요한 물건을 두지 않는다.

## 4. 그림마다 할 일

### 1. `worried` · 걱정하는 어른들

학교나 다른 집에서 온 걱정스러운 전화를 부모가 웃으면서 받는다. 따지러 온 이웃 엄마와 멍을 본 의사도 웃고 있다. 지금 가장 어색한 자리다. 본보기는 `momdad3` 아랫줄, `people1` 윗줄 4번, `people2` 윗줄 2번과 4번이다. 머리, 옷, 자세는 그대로 두고 표정만 바꾼다.

| 칸 | 사람 | 얼굴 |
| ---: | --- | --- |
| 1 | 젊은 엄마 | 휴대폰을 귀에 대고 걱정하며 듣는다 |
| 2 | 중년 엄마 | 1번과 같은 얼굴과 자세 |
| 3 | 젊은 아빠 | 1번과 같은 얼굴과 자세 |
| 4 | 중년 아빠 | 1번과 같은 얼굴과 자세 |
| 5 | 이웃 엄마(`people1` 윗줄 4번) | 걱정하고 속상하다. 눈썹 안쪽이 올라간다 |
| 6 | 같은 이웃 엄마 | 굳었다. 눈썹이 반듯하고 입을 일자로 다문다 |
| 7 | 의사(`people2` 윗줄 2번) | 심각하게 검사 결과를 말하려 한다 |
| 8 | 반장 엄마(`people2` 윗줄 4번) | 할 말을 아끼는 굳은 얼굴 |

```text
Keep every face, hairstyle, pair of glasses, earring and piece of clothing identical to references "momdad3", "people1" and "people2"; change only the expression. Nobody smiles, no teeth, no tears, no sweat drops, no anger marks.
ROW 1, taking worrying news on the phone at home: 1 young mother, 2 middle-aged mother, 3 young father, 4 middle-aged father. All four hold a plain dark smartphone to the ear with the same hand and pose as row 2 of reference "momdad3", but the face is worried: inner eyebrows raised and drawn together, eyes slightly lowered, lips barely parted. Concerned for a child, not angry, not crying.
ROW 2, no phones, hands not visible:
5 the neighbour mother of "people1" row 1 column 4 (loose dark updo, sunglasses pushed up on her hair, gold hoop earring, beige trench coat, patterned neck scarf), worried and a little hurt: inner eyebrows raised, lips pressed together, eyes glancing down.
6 the SAME neighbour mother, cold and stiff: eyebrows level and slightly lowered, mouth closed in a straight line. Displeased but composed.
7 the doctor of "people2" row 1 column 2 (loose low updo, pearl earring, white coat over navy scrubs, stethoscope), serious: brows slightly drawn, lips closed, attentive eyes. Calm, not frightening.
8 the woman of "people2" row 1 column 4 (shoulder-length bob with a fringe, small flower earring, white collar, green cable-knit cardigan), guarded and uneasy: tight closed mouth, brows slightly drawn, eyes turned a little aside.
```

피할 것: 화를 내거나 우는 얼굴. 5번과 6번이 줄였을 때 같은 표정으로 보이는 것. 휴대폰의 상표 모양.

### 2. `icon-front` · 앱 아이콘의 사람 (`store/art/icon-front.webp`)

**2026-12-25에 바뀌었다.** 부모 둘이 아니라 **아이 하나**가 주인공이다. 지금은 게임 그림(`cheer` 윗줄 4번)에 학사모를 얹어 쓴다(`tools/icon_front.py`). 더 좋은 그림을 받으면 같은 이름으로 바꾼다. 하늘과 벚꽃 바탕, ‘1회차’ 표지판은 게임 도구가 따로 그려 얹는다. 여기서는 **아이와 학사모만 투명 배경에** 그린다.

- 고등학교 졸업하는 날의 여자아이. `cheer` 윗줄 4번과 같은 얼굴, 같은 긴 머리, 같은 노란 별 핀, 같은 남색 교복이다
- 보라색 학사모를 조금 비스듬히 썼다. 노란 술이 이마 옆으로 내려온다. 술이 눈을 가리지 않는다
- 눈에 눈물이 조금 맺힌 채 활짝 웃는다. 눈은 화면 오른쪽 위를 본다
- 얼굴과 학사모는 캔버스 한가운데 지름 620px 동그라미 안에 넣고, 입은 그 동그라미의 위쪽 3분의 2 안에 둔다. 아래쪽 3분의 1은 목과 교복이고 표지판이 덮는다
- 캔버스 위쪽 60px 는 완전히 비운다. 머리카락과 어깨는 캔버스 아래 끝까지 이어 그린다

```text
A single 1024x1024 app-icon foreground, transparent background. Bust of ONE Korean high-school girl on her graduation day, exactly the face, long dark hair, yellow star hair pin and navy school blazer of reference "cheer" row 1 column 4. She wears a deep purple graduation cap tilted slightly, its yellow tassel hanging beside her forehead and never covering an eye. She laughs with happy tears in the corners of her eyes and looks up to the viewer's right. Light from the upper left.
COMPOSITION: face and cap fit inside a centred circle 620 px in diameter; eyes and mouth stay in its upper two thirds; the lower third shows only neck and blazer and will be covered by a sign. Hair and shoulders run off the bottom edge with real folds, never ending in a flat block of colour. The top 60 px of the canvas are completely empty. Thick outer outline, same pixel-art finish as the reference. No hands, no parents, no other person, no sign, no text, no background, no frame, no drop shadow.
```

확인: 48px 로 줄여도 학사모를 쓴 아이가 웃는 얼굴로 보이는가.

### 3. `feature` · 스토어 가로 소개 그림 (`store/art/feature.webp`)

지금은 첫 화면 그림을 잘라 쓰는데 등교하는 아이들이 많아 초등학생용 앱처럼 보인다. 이 게임을 하는 사람은 부모다. 반으로 줄여 1024×500 으로 낸다.

```text
A single full-bleed 2048x1000 pixel-art key visual, no transparency. Night in the SAME apartment kitchen as reference "daily" cell 2. The MIDDLE-AGED MOTHER and MIDDLE-AGED FATHER of reference "family" row 1 columns 2 and 4 sit side by side at the wooden table under one warm orange pendant lamp. She holds up a blank sheet of paper and reads it; he rests a hand on a calculator with a blank display and looks toward her. Both look absorbed and concerned, on the same side, not crying, not angry. On the table: a torn-open envelope, a plain green bankbook, a tower of workbooks, two cups of cold coffee. A dark navy school backpack with a small gold star charm on the zip hangs on an empty chair at the near side of the table, just left of the mother and low in the picture. No child is present. Far behind, seen in the gap between the two parents at the end of a dark hallway, a closed bedroom door with yellow light spilling out from under it.
COMPOSITION: the two parents are large, between 50 and 90 percent of the width. The left 45 percent is a calm dark window and wall above a bare stretch of table, kept simple because the game logo goes there. Keep everything important at least 10 percent away from all four edges.
```

피할 것: 왼쪽 빈 자리에 눈길을 끄는 물건. 달력이나 책등의 글자. 벚꽃.

### 4. `meals` · 밥상 아홉 가지

저녁 밥상 그림이 김치찌개 한 칸(`moments` 8번)뿐이다. 이야기에서는 치킨도 먹고 생일상도 차리는데 그림은 한 판에 30번 똑같다. **`moments` 8번과 같은 나무 식탁, 같은 그릇, 같은 비스듬한 각도**로 그린다. 이 그림에는 게임이 사람을 세우지 않으니 화면을 음식으로 채운다.

| 칸 | 밥상 |
| ---: | --- |
| 1 | 갈비찜이 가운데 놓인 네 사람 몫의 저녁상. 큰아이가 집에 온 날 |
| 2 | 뚜껑을 연 치킨 상자, 무, 음료수 컵 세 개 |
| 3 | 여덟 조각으로 나눈 피자 상자에 두 조각이 남았고 접시가 세 개 |
| 4 | 밤, 식탁 가운데 라면 냄비 하나, 젓가락 두 벌, 작은 그릇 두 개 |
| 5 | 아침 밥상. 계란말이, 국, 김, 밥 세 그릇. 창으로 아침빛이 든다 |
| 6 | 생일상. 미역국과 초를 꽂은 작은 케이크 |
| 7 | 둘이 먹는 저녁. 볶음밥에 계란프라이를 얹은 접시 두 개, 숟가락을 든 손 하나 |
| 8 | 혼자 늦게 먹는 저녁. 뚜껑을 덮어 둔 밥과 국 한 사람 몫, 빈 의자 |
| 9 | 반찬 통을 여러 개 늘어놓은 식탁과 과일 접시 |

```text
All nine scenes show the SAME wooden family dining table with the same bowls, placemats and slightly high angle as reference "moments" cell 8. No people; at most one hand where stated. Generous, appetising home food filling the frame, warm lamp light unless stated. No seasonal clues.
1 a big pot of braised short ribs in the centre, rice and soup for four, side dishes. 2 an open plain cardboard box of fried chicken, a bowl of pickled radish cubes, three cups of soft drink. 3 an open plain pizza box with only two of eight slices left, three used plates. 4 late at night, one pot of instant noodles in the middle, two pairs of chopsticks, two small bowls, dark kitchen around. 5 breakfast in pale morning light from a window: rolled omelette, soup, roasted seaweed, three bowls of rice. 6 a birthday table: a bowl of seaweed soup and a small cream cake with a few lit candles, no writing on the cake. 7 supper for two: two plates of fried rice topped with a fried egg, one hand holding a spoon. 8 a single covered bowl of rice and a covered soup bowl waiting on the table, one empty chair, dim light. 9 several open side-dish containers in a row and a plate of sliced fruit.
```

피할 것: 술병, 상자의 상표, 케이크의 글자나 나이를 알 수 있는 숫자 초.

### 5. `house2` · 우리 집을 다른 쪽에서 본 그림

한 판에 나오는 장면 열 가운데 넷이 집 안 그림 여섯 칸에서 나온다. 그래서 같은 집, 같은 가구를 다른 쪽에서 본 그림이 필요하다. 벽지, 바닥, 부엌 찬장, 식탁, 소파의 색을 `daily`, `house`, `dream` 4번과 똑같이 맞춘다. 텔레비전과 스탠드는 `season` 5번과 같다(거기 창밖의 눈은 따라 그리지 않는다).

| 칸 | 자리 |
| ---: | --- |
| 1 | 현관, 낮. 신발장 쪽에서 봤다. 문은 닫혔고 우산꽂이와 신발 네 켤레 |
| 2 | 현관, 밤. 거실에서 현관을 봤다. 센서등만 켜졌고 바닥 가운데는 비었다 |
| 3 | 밤 부엌, 싱크대 쪽을 가까이서 봤다. 가스레인지 위의 냄비, 설거지 건조대 |
| 4 | 낮 부엌, 식탁 쪽에서 봤다. 창밖은 초여름 초록. 꽃은 없다 |
| 5 | 저녁 거실. 소파 뒤에서 텔레비전 쪽을 봤다. 텔레비전 화면은 빈 면 |
| 6 | 비 오는 낮의 거실. 빨래 건조대가 안에 들어와 있다 |
| 7 | 거실 공부 책상, 초등. 색연필, 리코더, 알림장, 물컵 |
| 8 | 거실 공부 책상, 고등. 밤 등불, 문제집 탑, 이어폰, 형광펜, 화면이 빈 스톱워치 |
| 9 | 방문 세 개가 보이는 저녁 복도. 문 하나만 조금 열렸다 |

```text
Every cell is inside the SAME Korean apartment as references "daily" cells 1 to 3, "house" and "dream" cell 4: same wallpaper, wooden floor, sage-green kitchen cabinets, beige sofa and wooden dining table, only seen from a different side. The television, its low stand and the floor lamp are those of reference "season" cell 5. Empty of people. Keep the lower left and lower right corners simple, because characters will stand there. No flowers in bloom, no family photos, nothing that tells the child's gender.
1 entrance hall by day seen from the shoe cabinet, front door closed, umbrella stand, four pairs of shoes. 2 entrance hall at night seen from the living room, only the motion-sensor light on, empty floor in the middle. 3 kitchen at night, close view of the sink side: a pot on the stove, a dish rack with clean dishes, dark window. 4 kitchen by day seen from the dining table, green early-summer trees outside the window. 5 living room in the evening seen from behind the sofa toward a television with a blank dark screen, floor lamp on. 6 living room on a rainy day, indoor drying rack with plain towels and shirts, raindrops on the balcony window. 7 a low study table in the living room for an elementary-school child: colour pencils, a recorder, a small notebook, a cup of water, daylight. 8 the same study table for a high-school student at night: desk lamp, tower of workbooks, earphones, highlighters, a stopwatch with a blank face. 9 the apartment hallway at dusk with three bedroom doors, one slightly open with light inside.
```

피할 것: 다른 집처럼 보이는 가구. 벚꽃, 눈, 단풍처럼 철을 못 박는 것.

### 6, 7. `pals-girl`, `pals-boy` · 단짝 말고 다른 친구 넷

지금은 어떤 친구가 나와도 단짝 얼굴(`buddy`)이다. 수영을 그만둔 친구도, 이사 가는 친구도, 다투고 찾아온 아이도 같은 얼굴이다. 네 명은 단짝과도, 서로와도 한눈에 달라야 한다. 나이는 열다섯쯤으로 그려 중1부터 고3까지 쓴다. 모두 사복이다. 5~8번은 1~4번과 **같은 사람, 같은 옷**이고 얼굴만 다르다.

| 칸 | 딸의 친구 (`pals-girl`) | 아들의 친구 (`pals-boy`) | 얼굴 |
| ---: | --- | --- | --- |
| 1 | 짧은 커트 머리, 다부진 어깨, 운동복 윗도리 | 옆머리를 짧게 친 머리, 다부진 어깨, 운동복 윗도리 | 활짝 웃음 |
| 2 | 네모난 안경, 하나로 땋은 머리, 회색 후드 | 네모난 안경, 눈썹까지 내려온 앞머리, 회색 후드 | 조용한 웃음 |
| 3 | 낮게 묶은 머리, 어른스러운 얼굴, 체크 셔츠 | 옆 가르마를 탄 단정한 머리, 어른스러운 얼굴, 체크 셔츠 | 다정한 웃음 |
| 4 | 짧은 곱슬머리, 소매를 걷은 데님 셔츠 | 부스스한 곱슬머리, 소매를 걷은 데님 셔츠 | 씩 웃음 |
| 5 | 1번 아이 | 1번 아이 | 입을 다물고 걱정함 |
| 6 | 2번 아이 | 2번 아이 | 눈을 내리깔고 지침 |
| 7 | 3번 아이 | 3번 아이 | 미안해서 머뭇거림 |
| 8 | 4번 아이 | 4번 아이 | 시무룩하고 답답함 |

`pals-girl`

```text
Four clearly different fifteen-year-old Korean girls, original supporting characters, drawn in the manner of reference "buddy" but not looking like her. No star hairpin, no freckles, no school uniform.
ROW 1: 1 short boyish pixie cut, athletic shoulders, plain orange-and-white track jacket, wide grin. 2 rectangular glasses, one long side braid, grey hoodie, quiet closed-mouth smile. 3 low ponytail, mature gentle face, green checked shirt over a white T-shirt, kind smile. 4 short curly hair, denim shirt with rolled sleeves, lopsided cheeky grin.
ROW 2, the SAME four girls in the same order, same hair and clothes: 5 worried, lips closed, inner eyebrows raised. 6 worn out, eyes lowered. 7 sorry and hesitant, glancing aside, lips slightly parted. 8 sulky and frustrated, mouth turned down.
```

`pals-boy`

```text
Four clearly different fifteen-year-old Korean boys, original supporting characters, drawn in the manner of reference "buddy" but not looking like him. No round glasses, no plaster on the cheek, no school uniform.
ROW 1: 1 undercut with short cropped sides, athletic shoulders, plain orange-and-white track jacket, wide grin. 2 rectangular glasses, straight fringe down to the eyebrows, grey hoodie, quiet closed-mouth smile. 3 neat side-parted hair, mature gentle face, green checked shirt over a white T-shirt, kind smile. 4 bushy curly hair, denim shirt with rolled sleeves, lopsided cheeky grin.
ROW 2, the SAME four boys in the same order, same hair and clothes: 5 worried, lips closed, inner eyebrows raised. 6 worn out, eyes lowered. 7 sorry and hesitant, glancing aside, lips slightly parted. 8 sulky and frustrated, mouth turned down.
```

피할 것: 별 머리핀, 동그란 안경, 볼의 반창고, 주근깨. 주인공이나 단짝과 헷갈린다.

### 8. `troubles` · 큰일이 터진 날의 세로 장면

여러 달 이어지는 큰일이 시작되거나 끝나면 휴대폰에서 그림이 화면을 꽉 채우고 그 일의 이름이 크게 찍힌다. 지금은 가로 그림의 가운데를 잘라 여섯 배쯤 늘려 쓰니 뒤가 뭉개지고, 어떤 일이든 같은 방 창문이 나온다. 한 칸을 비슷한 일 여럿이 같이 쓴다.

**구도(여덟 칸 모두)**: 위에서 15~45% 자리에는 이름표가 덮이니 어두운 벽이나 하늘로 단순하게 둔다. 보여 줄 것은 위에서 48~82% 사이 가운데에 크게 둔다. 맨 아래 12%는 단추가 덮으니 비워 둔다.

| 칸 | 장면 | 이 칸을 쓰는 큰일 |
| ---: | --- | --- |
| 1 | 밤 편의점 앞 플라스틱 탁자, 빈 지갑, 식은 컵라면 두 개 | 못 받은 돈, 돈만 보냈다, 친구한테 진 빚, 빌려준 게임 계정 |
| 2 | 텅 빈 교실, 쏟아진 필통, 열린 사물함 하나 | 우리 애가 의심받는다, 나만 혼내는 선생님, AI로 썼다는 의심 |
| 3 | 불 꺼진 방, 이불을 둥글게 뒤집어쓴 뒷모습과 이불 틈으로 새는 파란 휴대폰 불빛 | 단톡방 따돌림, 단톡방에 도는 사진, 뒷말, 소문난 짝사랑, 욕 문자 한 통, 새벽까지 보는 폰, 원서 얘기를 피한다 |
| 4 | 하굣길 갈림길에서 서로 다른 쪽으로 걸어가는 책가방 둘의 뒷모습 | 절교, 셋 중에 남은 한 명, 새로운 반에 친구가 없다, 나만 빼고 놀러 갔다, 헤어졌다는 소문, 하나 남은 추천 자리 |
| 5 | 낮의 사무실 책상, 혼자 켜져서 울리는 휴대폰, 밀쳐 둔 커피잔 | 우는 목소리로 온 전화 |
| 6 | 병원 복도 긴 의자에 혼자 앉은 어른의 뒷모습, 옆자리에 걸쳐 둔 외투 | 내 재검사, 깁스한 팔, 자꾸 깜빡하시는 할머니 |
| 7 | 아침 햇빛이 드는 현관, 그대로 놓인 운동화와 책가방, 안쪽의 닫힌 방문 | 학교에 못 가는 아침, 몰래 한 알바, 팀에서 빠졌다 |
| 8 | 밤 식탁, 뜯은 봉투들, 엎어 놓은 휴대폰, 식탁에 올린 작은 등불 하나 | 말 안 한 빚, 문 닫은 학원, 갈라진 학부모 모임, 배우자 회사 희망퇴직 |

```text
SHEET: 4 columns x 2 rows of full-bleed vertical 9:16 pixel-art scenes (each 450x800 px), no gaps and no border lines between cells, same style and pixel size as reference "moments4". Quiet, uneasy mood.
COMPOSITION for every cell: from 15 to 45 percent of the height only dark plain wall, window or sky, because a title plate covers it; one clear, large subject centred between 48 and 82 percent of the height; the bottom 12 percent plain and dark. No faces, no blood, no injuries, no bandages, no fighting, no crying figures. Message bubbles, papers and labels are blank shapes. Hide hair with hoods, hats or scarves.
1 a plastic table in front of a convenience store at night, an empty open wallet, a few coins and two cold cup noodles. 2 an empty classroom after school, a spilled pencil case on one desk, one low locker standing open right behind that desk, below the middle of the picture. 3 a dark bedroom with navy striped bedding, a child sitting on the bed completely wrapped in a blanket, seen from behind, blue phone light leaking out of the gap. 4 a fork in an alley at sunset, two students with backpacks and hoods seen from behind walking away in different directions. 5 an office desk by day, a smartphone lit up and buzzing on its own, a coffee cup pushed aside, an empty chair. 6 a long hospital corridor, an adult in a hat seen from behind sitting alone on a bench that faces a dark window, a coat laid over the bench back beside them. 7 an apartment entrance in morning light, sneakers and a school backpack left untouched on the floor, a closed bedroom door further inside. 8 a kitchen table at night, several torn-open envelopes, a smartphone lying face down, one small lamp standing on the table.
```

피할 것: 다친 몸, 싸움, 우는 얼굴, 위험한 물건. 보여 줄 물건이 위쪽 절반에 있는 것.

### 9. `winter` · 까만 패딩을 입은 고3

수능 날 저녁, 글은 교문에서 까만 패딩이 쏟아져 나온다고 하는데 바로 다음 화면의 아이는 교복 차림이다. 얼굴과 머리는 `home` 의 고등학생(윗줄 3번, 아랫줄 3번)과 같다.

| 칸 | 사람 | 얼굴 |
| ---: | --- | --- |
| 1 | 고3 딸 | 다 끝나서 홀가분한 작은 웃음 |
| 2 | 같은 딸 | 지쳐서 눈이 반쯤 감기고 입을 다묾 |
| 3 | 같은 딸 | 소리 내어 웃음 |
| 4 | 같은 딸 | 서운해서 고개를 살짝 돌린 뾰로통한 얼굴 |
| 5~8 | 고3 아들 | 1~4번과 같은 차례, 같은 얼굴 |

```text
ROW 1: the DAUGHTER at age 18, long straight hair. ROW 2: the SON at age 18, parted fringe and thin round glasses. Faces and hair identical to reference "home" column 3. All eight wear the same plain matte black long padded winter coat, zipped up to the collar, hood down, cold evening light on one cheek. No uniform ribbon or tie visible, no bag, no phone, hands not visible.
COLUMNS, same expression in both rows: 1 relieved small smile, tired but bright eyes. 2 worn out, eyes half closed, lips closed. 3 laughing out loud, eyes narrowed. 4 hurt and sulky, head turned slightly away, lips pushed out a little, avoiding eye contact.
```

피할 것: 눈물, 패딩의 상표, 시험지.

### 10. `examcrowd` · 수능 날 교문의 사람들

수능 날 아침 배웅과 저녁 마중 화면의 사람들이 지금은 코드로 쌓은 네모다. 이 게임에서 가장 중요한 날이다. 뒤에 까는 교문은 있는 그림(`season` 2번)을 쓴다. **1~4번은 뒷모습, 5~8번은 앞모습**이다. 다른 온몸 그림처럼 오른쪽을 보지 않는다.

| 칸 | 사람 |
| ---: | --- |
| 1 | 까만 롱패딩의 딸, 긴 생머리와 별 머리핀. 뒷모습으로 걸어간다. 뒤에서 보니 머리핀은 화면 오른쪽에 온다 |
| 2 | 까만 롱패딩의 아들, 헝클어진 짧은 머리. 뒷모습으로 걸어간다 |
| 3 | 까만 롱패딩에 털모자를 쓴 다른 수험생. 뒷모습 |
| 4 | 갈색 긴 코트, 모자, 목도리의 부모. 엄마인지 아빠인지 모르게. 뒷모습 |
| 5 | 1번 딸이 앞을 보고 걸어 나온다. 머리핀은 화면 왼쪽. 지쳤지만 부모를 찾는 얼굴 |
| 6 | 2번 아들이 앞을 보고 걸어 나온다. 가운데로 가른 앞머리와 동그란 안경, 5번과 같은 표정 |
| 7 | 까만 롱패딩에 털모자와 마스크를 쓴 다른 수험생. 앞모습 |
| 8 | 까만 롱패딩에 후드를 쓰고 고개를 숙인 다른 수험생. 앞모습 |

키는 모두 칸 높이의 70%다. 화면에서 오른쪽에 있는 손은 주먹을 쥐고 아래로 내린다. 그 손의 자리를 여덟 칸에서 똑같이(주먹의 가운데가 칸 왼쪽에서 68%, 위에서 70%. `mini-girl1` 1번 칸의 앞손과 거의 같은 높이다) 맞춘다. 게임이 그 손에 도시락 가방을 얹는다.

```text
Each figure is 70 percent of the cell height. In every cell the hand on the viewer's right is a closed fist hanging down at the same spot, its centre 68 percent across and 70 percent down the cell, empty, because the game adds a lunch bag there. No bags, nothing in the hands.
ROW 1, seen straight from behind, walking away: 1 the DAUGHTER at age 18 in a plain black long padded coat, long straight hair, star hairpin just visible on the viewer's RIGHT side because she is seen from behind. 2 the SON at age 18 in the same coat, messy short hair. 3 another student in the same coat and a knitted beanie. 4 a parent in a long brown coat, hat and scarf, hair hidden, gender not readable.
ROW 2, seen straight from the front, walking toward the viewer: 5 the same DAUGHTER, hairpin on the viewer's left, tired but searching the crowd for her parent. 6 the same SON with a parted fringe and thin round glasses, same expression. 7 another student in the coat with a beanie and a plain face mask. 8 another student in the coat with the hood up and the head bowed.
```

### 11. `bowed` · 고개 숙인 아이

부모가 끼어들지 않고 아이 말을 끝까지 듣는 화면이다. 아이가 고개를 숙이고 있으면 아직 말하는 중이라는 뜻이다. 지금은 문제집을 푸는 그림을 크게 잘라 써서 눈썹이 화난 것처럼 보이고 머리카락이 화면의 절반이다. 칸, 옷, 머리는 `home` 과 똑같고 자세와 얼굴만 바꾼다.

| 칸 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 아이 | 초등 딸 | 중학생 딸 | 고등학생 딸 | 스무 살 딸 | 초등 아들 | 중학생 아들 | 고등학생 아들 | 스무 살 아들 |

```text
Exactly the same eight children, hair and home clothes, cell by cell, as reference "home" (row 1 daughter, row 2 son; ages 11, 14, 17 and 20 from left to right). Only the pose and expression change. Head bowed about 25 degrees with rounded shoulders, looking down. Eyebrows, eyelids and the tip of the nose stay clearly visible below the fringe. Inner eyebrows slightly raised, lips pressed together, holding back something hard to say. Sad and hesitant, not angry. No tears, no hands, no pencil, no book, no phone.
```

피할 것: 눈썹이 안쪽으로 내려온 화난 얼굴. 앞머리가 눈을 다 덮는 것.

### 12. `uniform` · 교복을 입어 보는 아이

초등학교를 졸업하기 전 2월에 중학교 교복을 맞춘다. 치수 셋 가운데 하나를 고르는데, 지금은 어떤 치수를 골라도 몸에 맞는 옷이고 소매는 코드로 그린 팔이다. 무료로 해 보는 구간의 끝에 나오는 화면이다. 아직 초6이지만 다음 달이면 중학생이라 머리와 안경은 중학생 모습(`kids` 3번 칸)으로 그린다. 재킷은 `moments3` 1번, 5번 소매와 같은 옷이다. 1~3번과 5~7번은 머리 자리와 자세가 같고, 뻗은 두 손까지 칸 안에 들어와야 한다.

| 칸 | 사람 | 모습 |
| ---: | --- | --- |
| 1 | 딸 | 딱 맞는 남색 재킷(깃과 소매에 가는 크림색 선, 소매에 금색 단추 셋). 두 팔을 앞으로 뻗어 소매를 본다. 손목이 보인다. 활짝 웃음 |
| 2 | 같은 딸 | 한 치수 큰 재킷. 소매가 손등을 반쯤 덮는다. 이만하면 됐다는 얼굴 |
| 3 | 같은 딸 | 두 치수 큰 재킷. 소매가 손끝까지 덮고 어깨가 처졌다. 어이없다는 얼굴 |
| 4 | 교복 가게 사장님 | 60대 여자. 목에 줄자, 앞치마, 이마에 올린 안경. 손님을 반기는 웃음 |
| 5~7 | 아들 | 1~3번과 같은 옷과 자세 |
| 8 | 같은 사장님 | 고개를 갸웃하고 두 손으로 줄자를 편다 |

```text
CELLS 1 to 3: the DAUGHTER at age 13 with the high ponytail and star hairpin, trying on a new navy middle-school blazer with thin cream piping on the lapels and cuffs and three small gold cuff buttons (the sleeve of reference "moments3" cells 1 and 5), over the white shirt, beige knit vest and navy striped tie of reference "kids" column 3. Same head size, head position and pose in all three: both arms stretched forward at chest height, looking down at the sleeves, both hands and sleeve ends completely inside the cell. Only fit and expression change. 1 perfect fit, wrists visible, delighted open smile. 2 one size too big, sleeves cover half of the back of the hands, content shrug-like small smile. 3 two sizes too big, sleeves cover the fingertips, shoulders droop, comic disbelief.
CELL 4: a friendly Korean uniform-shop owner, woman in her 60s, short permed grey hair, yellow tape measure around the neck, dark apron, glasses pushed up on the forehead, welcoming shopkeeper's smile.
CELLS 5 to 7: the SON at age 13, short messy brown hair and thin round glasses, same blazer, poses, sizes and expressions as cells 1 to 3.
CELL 8: the SAME shop owner tilting her head and stretching the tape measure between both hands, unsure about the size.
No school crest, no numbers on the tape measure, only short ticks. The shop owner is in three-quarter view like everyone else.
```

### 13. `elder` · 어른이 된 첫째

2회차에서는 동생을 키운다. 앞에서 다 키운 첫째가 밥을 먹으러 오고, 동생 과외를 하다가 싸우고, 지쳐서 자러 온다. 그런데 어른이 된 아이의 그림은 일터 옷을 입고 웃는 얼굴(`grown`)뿐이다. 얼굴은 `grown` 과 같은 사람이고 나이는 스물다섯쯤이다. 옆에 고등학생 동생이 서므로 `home` 3번 칸과 헷갈리지 않아야 한다.

| 칸 | 사람 | 얼굴과 모습 |
| ---: | --- | --- |
| 1 | 딸, 크림색 니트 | 집에 와서 편하게 웃음 |
| 2 | 같은 딸 | 서운해서 눈을 피함 |
| 3 | 같은 딸 | 지쳐서 눈이 처짐. 머리를 대충 묶음 |
| 4 | 같은 딸 | 휴대폰을 귀에 대고 웃으며 통화 |
| 5~8 | 아들, 짙은 회색 니트 | 1~4번과 같은 차례. 7번은 머리가 눌림 |

```text
The grown-up first child visiting home, about twenty-five years old: the SAME people as reference "grown", clearly adult, long face proportions, not teenagers.
ROW 1: the DAUGHTER with the star hairpin and the long, softly waved adult hair and small pearl earrings of reference "grown", in a cream knit sweater. ROW 2: the SON with thin round glasses and the adult hair of reference "grown", in a dark grey knit sweater.
COLUMNS: 1 at ease at home, warm smile. 2 hurt, eyes turned away, lips closed. 3 exhausted, drooping eyelids and shoulders; the daughter's hair in a loose careless bun, the son's hair flattened on one side (this loose bun is the only allowed change of hairstyle, the star hairpin stays). 4 smiling while talking, holding a plain dark smartphone to the ear.
```

### 14. `second` · 사진 찍는 동생과 나이 든 부모

두 자리에 쓰는 사람을 한 장에 묶었다.

- **동생(1, 2, 5, 6번)**: 첫아이의 졸업 사진을 뒤집으면 그 사진을 찍어 준 동생이 나온다. 2회차를 시작하는 사람은 모두 본다. 지금은 있는 아이 그림에 코드로 네모난 휴대폰과 떨어진 손을 얹었다
- **나이 든 부모(3, 4, 7, 8번)**: 3회차에서는 앞에서 내가 맡았던 엄마와 아빠가 할머니와 할아버지가 된다. 지금은 엉뚱한 할머니와 중절모 할아버지가 나온다. `family` 윗줄 2번 엄마와 4번 아빠가 일흔쯤 된 모습이다

| 칸 | 사람 | 모습 |
| ---: | --- | --- |
| 1 | 여동생, 열 살 | 두 손으로 휴대폰을 가로로 들고 정면을 찍는다. 눈과 웃는 입이 휴대폰 위로 다 보인다 |
| 2 | 같은 여동생 | 휴대폰을 내리고, 이제 내 차례냐고 묻는 듯 기대하는 얼굴 |
| 3 | 일흔쯤 된 엄마 | 웃음 |
| 4 | 같은 엄마 | 미안하고 걱정하는 얼굴 |
| 5 | 남동생, 열 살 | 1번과 같은 자세 |
| 6 | 같은 남동생 | 2번과 같은 자세 |
| 7 | 일흔쯤 된 아빠 | 웃음 |
| 8 | 같은 아빠 | 미안하고 걱정하는 얼굴 |

```text
The [CHARACTERS] block describes the DAUGHTER and SON, who do not appear on this sheet; use it only for the faces and clothes of the two parents.
CELLS 1, 2 (girl) and 5, 6 (boy): a ten-year-old, the YOUNGER sibling of the children in reference "kids". Clear family resemblance, but a different haircut (the girl a short bob with a side clip that is NOT a star, the boy a round bowl-like cut, no glasses) and a mustard-yellow winter jacket, so nobody mistakes the child for the older one.
1 and 5: facing the viewer straight on, not in three-quarter view, holding a plain dark-blue smartphone horizontally with both hands at chest height as if taking a photo of the viewer, its back and single lens toward us, both forearms and wrists visible and connected to the sleeves, eyes and an open smile fully visible above the phone. 2 and 6: three-quarter view, the phone lowered in one hand, head tilted, an expectant cheeky grin.
CELLS 3, 4: the MIDDLE-AGED MOTHER of reference "family" row 1 column 2 at about seventy: the same face with soft wrinkles, short wavy hair now all white, the same thin red-framed glasses and pearl earrings, orange cardigan. 3 warm smile. 4 sorry and worried, inner eyebrows raised, lips closed.
CELLS 7, 8: the MIDDLE-AGED FATHER of reference "family" row 1 column 4 at about seventy: the same face with soft wrinkles, thick eyebrows now grey, short white wavy hair, the same thin round glasses, navy cardigan, checked shirt, no hat. 7 warm smile. 8 sorry and worried, inner eyebrows raised, lips closed.
```

피할 것: `people1` 의 보라 꽃무늬 할머니나 `people2` 의 중절모 할아버지처럼 그리는 것. 손목 없이 떠 있는 손.

### 15. `outside` · 동네 바깥 아홉 곳

마트 이야기가 밤 편의점에서, 극장 이야기가 비 오는 학원가에서 벌어진다. 1번 마트가 가장 자주 나온다. 색과 선은 `places` 에 맞춰 같은 동네로 보이게 한다. 사람은 게임이 얹는다.

| 칸 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 곳 | 동네 마트 | 동네 서점 | 시장 | 야간 자율 학습 하는 교실 | 고속도로 휴게소 | 극장 | 구립 도서관 열람실 | 예식장 | 치킨집 |

```text
Locations in one ordinary Korean city neighbourhood, same palette, outline and level of detail as reference "places", eye level, completely empty of people, simple areas in the lower left and lower right corners where characters will be placed. No seasonal clues.
1 neighbourhood supermarket: vegetables and fruit on the left, a snack shelf on the right, a shopping cart in the middle distance, checkout counters at the back, bright even light. 2 small neighbourhood bookshop: a wall of study workbooks with blank colourful spines, a low table of comic books, warm ceiling light. 3 covered traditional market alley by day: fish-cake and vegetable stalls, striped awnings, steam from a pot, hanging bulbs. 4 high-school classroom at night during self-study: rows of desks with open workbooks, fluorescent light, dark windows with a few city lights, wall clock without numerals. 5 motorway rest area by day: snack counter with walnut cookies and grilled potatoes, parasol table, parked cars and hills behind. 6 cinema lobby in the evening: popcorn counter, blank poster frames, dark red carpet, soft spotlights. 7 reading room of a plain modern district library by day: long white shared desks, simple chairs, low bookshelves with blank spines, fluorescent light, big window; no ladder, no antique furniture. 8 wedding hall: flower-lined aisle seen from the back rows, white chairs, soft chandelier light. 9 neighbourhood fried-chicken restaurant in the evening: wooden table with a basket of fried chicken, pickled radish cubes and two glasses of soft drink, warm lamps, window onto a night street.
```

피할 것: 9번의 술잔. 아이와 함께 앉는 자리다.

### 16. `cards2` · 중고등학교 때의 방향 카드

세 달마다 부모가 큰 방향을 정하는 카드다. 지금 그림(`cards`)은 초등학생에게 맞는다. 고3에게도 장난감 로봇과 물감이 나온다. 중2부터 이 그림으로 바꾼다. **칸의 뜻과 차례는 `cards` 와 같다.** 휴대폰에서는 칸 가운데를 네모로 잘라 쓰니 중요한 것을 가운데 60% 안에 둔다.

| 칸 | 카드 | 그림 |
| ---: | --- | --- |
| 1 | 공부에 집중한다 | 밤 책상, 화면이 빈 태블릿, 두꺼운 문제집 탑, 볼펜을 쥔 큰 손 |
| 2 | 골고루 챙긴다 | 식탁 위의 문제집, 운동화 한 켤레, 도시락, 빈 주간표 |
| 3 | 좋아하는 걸 밀어 준다 | 방바닥의 통기타, 카메라, 스케치북, 헤드폰과 고등학생의 두 손 |
| 4 | 쉬엄쉬엄 간다 | 낮의 소파, 얼굴에 책을 덮고 누운 사람의 긴 다리와 양말, 과자 봉지 |
| 5 | 돈을 아낀다 | 계산기, 영수증 집게, 물려받은 문제집 묶음, 동전이 든 유리병 |
| 6 | 아이 옆에 있는다 | 밤 부엌 식탁에 나란히 앉은 뒷모습 둘. 키가 비슷하다. 깎은 배 접시 |
| 7 | 돈을 더 번다 | 밤 사무실 책상, 노트북 자판 위의 어른 손, 접어 둔 외투 |
| 8 | 정보를 모은다 | 큰 강당 뒤에서 본 설명회. 빼곡한 어른들의 뒷모습과 빈 화면 |
| 9 | 나와 배우자를 챙긴다 | 밤 강변길을 나란히 걷는 어른 둘의 뒷모습, 손에 종이컵 |

```text
Close, intimate compositions in the manner of reference "cards", but for a family with a teenager. Everything important sits in the central 60 percent of each cell. No blossom, snow or autumn leaves. No toys.
1 night desk, a tablet standing with a blank screen, a tower of thick workbooks, a large teenage hand holding a pen. 2 a dining table with a workbook, a pair of running shoes in a box, a lunch box and a blank weekly planner side by side. 3 bedroom floor with an acoustic guitar, a camera, a sketchbook and headphones, two teenage hands reaching for them. 4 a sofa in daylight, a long-legged teenager lying down in a hoodie with the hood up and an open book covering the whole face, socks, a plain snack bag on the floor. 5 a calculator, a clip of blank receipts, a tied bundle of second-hand workbooks, a glass jar of coins. 6 two people seen from behind side by side at a kitchen table at night, the hooded teenager almost as tall as the adult, a plate of sliced pear. 7 an office desk at night, adult hands on a laptop keyboard, a folded coat beside it, city lights outside. 8 a large hall seen from the back row, packed rows of adults from behind (ordinary mixed hair is fine for this crowd) facing a big blank screen, a blank leaflet and a pen on a lap in front. 9 a riverside path at night, two adults in caps and coats seen from behind walking side by side, each holding a paper cup.
```

### 17. `crush2` · 사복 입은 첫사랑

아이가 좋아하는 그 애의 그림은 교복(`crush`)뿐이다. 토요일 도서관에서도, 우리 집 거실에서도 교복을 입고 있다. 노란 머리로 처음 만나는 이야기에는 맞는 그림이 없어 아예 못 세운다. 얼굴과 머리 모양은 `crush` 와 같은 사람이다. 나이는 열일곱쯤이다.

| 칸 | 딸이 좋아하는 남학생 | 칸 | 아들이 좋아하는 여학생 |
| ---: | --- | ---: | --- |
| 1 | 사복. 수줍게 웃음 | 5 | 사복. 수줍게 웃음 |
| 2 | 사복. 문제집을 보며 집중 | 6 | 사복. 문제집을 보며 집중 |
| 3 | 사복. 놀라서 눈이 커지고 볼이 붉음 | 7 | 사복. 놀라서 눈이 커지고 볼이 붉음 |
| 4 | 노랗게 물들인 머리, 검은 후드. 무뚝뚝하게 봄 | 8 | 노랗게 물들인 머리, 검은 후드. 무뚝뚝하게 봄 |

```text
Two Korean teenagers about seventeen, the SAME people as reference "crush", in modest casual clothes instead of uniforms.
ROW 1: the boy of "crush" row 1 with messy dark hair, light blue shirt over a white T-shirt. ROW 2: the girl of "crush" row 2 with a high ponytail and pale pink scrunchie, soft beige knit cardigan over a white T-shirt.
COLUMNS: 1 shy small smile. 2 concentrating on an open workbook held at chest height, blank pages. 3 surprised, eyes wide, faint blush. 4 the same person with hair dyed plain straw-yellow with slightly dark roots, black hoodie with the hood down, blunt unsmiling look; a decent teenager who only looks tough. No cigarettes, no piercings, no tattoos.
```

### 18. `moments5` · 이야기의 물건과 장면

편지, 앨범, 반쪽 지우개처럼 물건이 중심인 이야기가 많은데 화면에는 책상이나 방만 나온다. 이 그림에는 게임이 사람을 세우지 않는다.

| 칸 | 장면 |
| ---: | --- |
| 1 | 칼로 반듯하게 자른 지우개 반쪽과 열린 필통 |
| 2 | 리본을 묶은 과자 상자, 이름 자리가 빈 카드, 책가방 옆 |
| 3 | 접은 편지지와 봉투, 구겨 버린 종이 몇 장, 책상 등불 |
| 4 | 밤 부엌 조리대. 밀가루, 계란 껍데기, 탄 케이크 틀 |
| 5 | 무릎 위에 펼친 가족 앨범. 사진 속 얼굴은 안 보이고 한 칸이 비었다 |
| 6 | 끈으로 묶었던 낡은 공책 여덟 권. 일곱 권은 쌓여 있고 한 권은 펼쳤다. 글씨는 읽을 수 없는 줄 |
| 7 | 저녁 벤치에 한 뼘 떨어져 앉은 두 학생의 뒷모습. 사이에 음료수 두 캔 |
| 8 | 도서관 책상에 마주 놓인 문제집 두 권, 젊은 손 두 개, 종이컵 두 개 |
| 9 | 현관에 내려놓은 큰 여행 가방과 낯선 큰 운동화 한 켤레 |

```text
Close story illustrations in the manner of reference "moments4", each about one object. No seasonal clues.
1 half of a white eraser with a cleanly cut edge beside an open pencil case on a school desk. 2 a small box of cookies tied with a ribbon and a card left blank, next to a school backpack. 3 a folded letter and an envelope under a desk lamp at night, a few crumpled sheets around. 4 a kitchen counter late at night with flour, egg shells and a cake tin with a burnt cake. 5 an open family photo album on someone's lap, tiny photos showing only backs and scenery, one empty photo slot. 6 eight worn notebooks in all: seven stacked with a loosened string beside them and the eighth lying open in front, lines of unreadable scribble. 7 an evening park bench seen from behind, two students in hoods sitting a hand's width apart, two plain drink cans between them. 8 a library desk seen from above, two workbooks facing each other, one young hand on each side holding a pencil, two paper cups. 9 an apartment entrance with a large suitcase just set down and one unfamiliar pair of large sneakers.
```

### 19. `grow` · 해마다 크는 아이

학년이 끝나면 3월의 키와 지금 키를 나란히 보여 준다. 학교가 안 바뀌는 해에는 왼쪽과 오른쪽이 똑같은 그림이다. 있는 온몸 그림(`mini-girl1~3`, `mini-boy1~3`)과 번갈아 쓸 네 학년만 새로 그린다. 가을 무대에 선 모습으로도 쓰므로 **가방이 없고 두 손이 비어 있어야 한다.**

| 칸 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| 학년 | 초6 | 중1 | 중3 | 고2 |
| 키(칸 높이에 견주어) | 59% | 62% | 69% | 74% |
| 옷 | 단정한 셔츠와 니트 조끼, 긴 바지 | 한 치수 큰 새 교복(셔츠에 니트 조끼), 셔츠 소매가 손등을 덮음 | 같은 교복, 소매가 짧아짐 | 고등학교 교복에 재킷 대신 회색 가디건 |
| 얼굴 | 크게 웃음 | 조금 긴장함 | 옅은 웃음 | 조금 지쳤지만 차분함 |

윗줄(1~4번)이 딸, 아랫줄(5~8번)이 아들이고 차례가 같다.

```text
Standing still, three-quarter view facing the viewer's right, arms relaxed at the sides, both hands empty, no bag, no earphones, nothing held. ROW 1 is the DAUGHTER, ROW 2 the SON, the same child getting older from left to right; hair, hairpin and glasses follow references "mini-girl1", "mini-girl2", "mini-girl3" and "mini-boy1", "mini-boy2", "mini-boy3" for each age. The figures are NOT the same height: 59, 62, 69 and 74 percent of the cell height from column 1 to 4.
1 age 12, shoulder-length hair for the daughter and no glasses for the son: white shirt, navy knit vest, long trousers, big open smile. 2 age 13: the middle-school uniform of "mini-girl2" / "mini-boy2", brand new and clearly one size too big, sleeves over the knuckles, a little nervous. 3 age 15: the same uniform, now short at the wrists, slight smile. 4 age 17: the high-school uniform of "mini-girl3" / "mini-boy3" with a plain grey cardigan instead of the blazer, calm, slightly tired.
```

### 20, 21. `things1`, `things2` · 집에 남는 물건 마흔여덟 가지

이야기에서 고른 일이 물건이 되어 아이 방과 거실에 놓인다. 지금은 코드로 그린 임시 그림이라 크게 보면 모양이 단순하다. 한 장만 먼저 와도 그 장의 물건 24개가 바뀐다. 칸의 차례는 `game/story/thinglist.js` 와 같으니 절대 바꾸지 않는다.

- 물건의 긴 쪽을 160px 안팎으로 그린다. 지우개도 자전거도 칸에 꽉 차게 그린다. 크기 차이는 게임이 맞춘다
- 화면에서는 20~90px 로 보인다. 줄여도 알아보게 덩어리를 단순하게 한다
- 벽에 거는 것(상장, 엽서, 이름표, 물안경, 열쇠고리, 어깨띠)은 정면에서, 나머지는 살짝 위에서 본 모양이다
- 종이, 상장, 통장에는 글자 대신 짧은 줄만 넣는다

두 장에 같이 붙이는 앞부분이다. [공통] 뒤에 [종류] 대신 이것을 붙인다. 점의 크기와 외곽선 색은 [공통]보다 이것이 먼저다. 긴 쪽이 가로인 물건도 바닥 줄에 붙인다. 칸 한가운데에 띄우면 검사에서 걸린다.

```text
SHEET: 8 columns x 3 rows, 24 separate small household objects, each alone in its own equal square cell of 192 px, transparent background. Same chunky pixel art as references "rooms" and "house": but coarser, because it is shown small: one visible dot is about 5 px on this sheet (this overrides the dot size above), dark plum outline (#2f1c36) one dot wide, soft two- or three-step shading inside, warm light from the upper left, muted plum shading on the lower right side of the object itself. Every object is centred horizontally, its lowest point stands on the line 10 px above the bottom of its cell, and its longer side is about 160 px. No cast shadow, no floor, no wall, nothing crossing into a neighbouring cell. Simple silhouettes that stay readable at 36 px. No letters, no numbers, no logos, no brand shapes.
```

#### `things1`

| 칸 | 물건 | 모습 |
| ---: | --- | --- |
| 1 | 우산상 | 작은 우산 그림이 있는 상장, 금색 테 |
| 2 | 게임기 | 거치형 게임기와 조종기 하나 |
| 3 | 휴지심 망원경 | 빨간 색종이를 감은 휴지심 망원경 |
| 4 | 젖니 상자 | 뚜껑 열린 자주색 반지 상자 안의 젖니 |
| 5 | 맥주잔에 꽂은 장미 | 맥주잔에 꽂은 장미 한 송이 |
| 6 | 똑같은 앨범 | 똑같은 연보라 앨범 여섯 장 |
| 7 | 3년 걸려 온 편지 | 봉투에서 반쯤 나온 편지 |
| 8 | 둘이 쓰는 일기장 | 펼친 공책과 연필 |
| 9 | 말린 졸업 꽃다발 | 종이에 싼 마른 꽃다발 |
| 10 | 노트북 | 열린 은색 노트북 |
| 11 | 영화표 상자 | 영화표가 삐져나온 나무 상자 |
| 12 | 종이 컵 홀더 | 종이 컵 홀더, 하트 하나 |
| 13 | 노란 볼펜 | 노란 볼펜 |
| 14 | 벚꽃 한 장 | 카드에 테이프로 붙인 벚꽃 한 장 |
| 15 | 여덟 살 그림일기 | 버스 그림이 있는 그림일기 |
| 16 | 새벽 러닝화 | 하늘색 러닝화 한 켤레 |
| 17 | 물안경 | 파란 물안경 |
| 18 | 중고 기타 | 통기타, 세로로 선 모양 |
| 19 | 회장 후보 어깨띠 | 빨강과 흰색 어깨띠 |
| 20 | 자전거 길 수첩 | 도장 칸 하나가 빈 수첩 |
| 21 | 반쪽 지우개 | 반으로 자른 지우개 |
| 22 | 세뱃돈 통장 | 초록 통장 |
| 23 | 수능 수험표 | 사진 붙은 수험표 |
| 24 | 토끼 보온통 | 토끼 그림이 있는 분홍 보온통 |

```text
ROW 1: 1 a cream award certificate with a thin gold border and a tiny red umbrella emblem, no letters. 2 a dark-blue home game console with one pale game controller resting on it. 3 a toy telescope made of one cardboard tube with a band of red craft paper, lying at an angle. 4 an open burgundy velvet ring box with one tiny milk tooth on the cream cushion. 5 a single red rose standing in a clear glass beer mug with a handle. 6 a neat stack of six identical lilac music album cases. 7 an opened cream envelope with a folded handwritten letter half pulled out, red wax-like sticker. 8 an open blue diary with a pencil lying across the page.
ROW 2: 9 a dried, faded graduation bouquet wrapped in kraft paper with a red ribbon. 10 an open silver laptop, screen with plain colour blocks. 11 a small wooden box full of old cinema ticket stubs sticking out. 12 a flattened kraft paper cup sleeve with one small pink round sticker. 13 one bright yellow ballpoint pen lying at an angle. 14 a small cream card with one pressed cherry-blossom petal under clear tape. 15 a child picture diary, top half a crayon drawing of a blue bus, bottom half scribble lines. 16 a pair of light-blue running shoes with orange accents.
ROW 3: 17 blue swimming goggles hanging by the strap. 18 an acoustic guitar standing upright, honey-coloured body. 19 a red and white election shoulder sash hung diagonally, plain marks instead of letters. 20 an open green travel stamp booklet, seven round stamps and one empty circle. 21 half of a white eraser with a blue paper sleeve, cleanly cut edge. 22 a green bank passbook with a gold coin emblem, no letters. 23 an exam admission slip with a tiny plain portrait square and a red seal, no letters. 24 a pink thermos with a cream lid and a half-worn white rabbit picture.
```

#### `things2`

| 칸 | 물건 | 모습 |
| ---: | --- | --- |
| 1 | 큰 자전거 | 파란 어른 자전거, 옆모습 |
| 2 | 영어 캠프 이름표 | 파란 줄 달린 이름표 |
| 3 | 바다 건너온 엽서 | 바다와 요트가 있는 엽서 |
| 4 | 조개껍데기 병 | 조개껍데기와 모래가 든 유리병 |
| 5 | 할머니 댁 이불 | 꽃무늬 이불을 갠 모양 |
| 6 | 여름 독서 도장판 | 도장이 다 찍힌 독서 카드 |
| 7 | 무대에서 받은 상장 | 나무 액자 상장, 빨간 리본 |
| 8 | 고등학교 합격 통지서 | 남색 테의 합격 통지서 |
| 9 | 떨어진 학교의 안내문 | 접었다 편 학교 안내문 |
| 10 | 색종이 카네이션 | 색종이 카네이션 |
| 11 | 방울토마토 화분 | 방울토마토 화분 |
| 12 | 생일에 받은 자전거 | 바구니 달린 빨간 아이 자전거 |
| 13 | 열쇠고리 | 하늘색 고양이 열쇠고리 |
| 14 | 소설 공책 | 남색 공책 |
| 15 | 앞으로만 가는 로봇 | 상자로 만든 로봇 |
| 16 | 매미 허물 상자 | 매미 허물 세 개가 보이는 상자 |
| 17 | 만화 공책 | 주황 만화 공책 |
| 18 | 사진관 가족사진 | 나무 액자 속 세 식구 |
| 19 | 뽑기 인형 | 빨간 나비넥타이 곰 인형 |
| 20 | 떨이로 산 머그컵 | 주황 머그컵 |
| 21 | 할머니 매실청 | 매실청 유리병 |
| 22 | 주인 모르는 우산 | 접은 초록 우산 |
| 23 | 네 컷 사진 | 네 칸짜리 세로 사진 |
| 24 | 수능 시간표 시계 | 빨간 탁상시계 |

```text
ROW 1: 1 a blue full-size city bicycle in side view, facing right. 2 a name badge on a blue lanyard, scribble instead of letters. 3 a postcard with a sailing boat on a blue sea. 4 a glass jam jar with sand and seashells. 5 a folded pink floral cotton quilt, old-fashioned. 6 a reading stamp card with a 4x4 grid of colourful round stamps. 7 a framed award with a red rosette ribbon in the lower corner. 8 an official letter in a navy frame with a gold crest shape and a red seal, no letters.
ROW 2: 9 a slightly crumpled pale-blue school brochure with a fold line and a simple building drawing. 10 a folded-paper red carnation with a green paper stem, visible fold lines. 11 a terracotta pot with a small cherry tomato plant tied to a stick, four red tomatoes. 12 a red child bicycle with a yellow front basket in side view, facing right. 13 a light-blue cat-shaped charm on a gold key ring. 14 a navy notebook with a blank cream label. 15 a robot built by a child from cardboard boxes, round paper eyes, bottle-cap wheels. 16 a small open cardboard specimen box with three brown cicada shells.
ROW 3: 17 an orange notebook with a doodle of an angry round face on the cover. 18 a wooden framed photo of a mother, a father and one child in a hat, tiny simple faces, not tellable whether the child is a boy or a girl. 19 a small brown teddy bear with a red bow tie, sitting. 20 an orange ceramic mug with a small cream heart. 21 a big glass jar of green plum syrup with whole plums at the bottom and a blank label. 22 one closed dark-green umbrella standing upright, wooden hook handle. 23 a vertical strip of four tiny photo-booth pictures of two friends, black border. 24 a red twin-bell analogue alarm clock, dial with short ticks and no numerals, short hand between 8 and 9 and long hand at 8.
```

### 22. `pets` · 같이 사는 동물 넷

집마다 많아야 한 마리가 같이 산다. 방과 거실 바닥을 걷고 앉고 잔다. 지금은 코드로 그린 임시 그림이라 고양이가 회색 덩어리로 보인다. 모두 **오른쪽을 본다**. 같은 줄의 네 칸은 몸 크기가 같다.

| 줄 | 동물 | 1칸 | 2칸 | 3칸 | 4칸 |
| ---: | --- | --- | --- | --- | --- |
| 1 | 회색 줄무늬 고양이 ‘진짜’ | 걷기, 앞발이 앞 | 걷기, 뒷발이 앞 | 앉아서 정면 가까이 보기 | 몸을 말고 자기 |
| 2 | 같은 고양이가 여덟 살쯤 | 같음 | 같음 | 같음 | 같음 |
| 3 | 보리차 색 강아지 ‘보리’, 파란 목줄 | 같음 | 같음 | 같음 | 엎드려 턱을 바닥에 대고 자기 |
| 4 | 같은 강아지가 열 살쯤, 주둥이가 하얗다 | 같음 | 같음 | 같음 | 같음 |
| 5 | 작은 물거북 ‘번개’ | 헤엄치기, 앞발이 앞 | 헤엄치기, 뒷발이 앞 | 목을 길게 빼기 | **빈 어항**. 물, 자갈, 올라가 쉬는 돌. 양옆 6px만 남기고 칸을 채운다 |
| 6 | 황갈색 햄스터 ‘반장’ | 걷기 | 걷기, 다른 발 | 두 손에 씨를 쥐고 앉기 | **빈 우리**. 쳇바퀴와 작은 집. 양옆 6px만 남기고 칸을 채운다 |

걷는 고양이와 강아지는 가로 170px 안팎, 앉거나 자는 모습도 그 몸집 그대로 그린다. 거북이와 햄스터는 가로 140px 안팎이다. 헤엄치는 거북이도 가장 낮은 점이 칸 아래에서 10px 위에 온다. 물에 띄우는 일은 게임이 한다. 어항과 우리는 가로 180px, 세로 130px 안팎이고 바닥 줄에 붙인다.

5, 6줄의 넷째 칸은 뒤에 깔고 그 위에 동물을 얹는다. 그래서 어항 물과 우리 안쪽은 비워 두고, 우리 창살은 가늘게 그린다. 늙은 동물은 털빛이 바래고 눈매가 순해진 정도로만 그린다. 아프거나 불쌍해 보이면 안 된다.

```text
SHEET: 4 columns x 6 rows, 24 equal square cells of 192 px, transparent background. Same chunky pixel art as references "rooms" and "house" but coarser, because it is shown small: one visible dot is about 4 px on this sheet (this overrides the dot size above), dark plum outline (#2f1c36), soft two- or three-step shading, warm light from the upper left. Side view facing the viewer's RIGHT. The lowest point of every drawing, including the swimming turtle, the aquarium and the cage, is 10 px above the bottom of the cell. Walking cat and dog about 170 px long, turtle and hamster about 140 px long. Within one row the animal keeps exactly the same body size, markings and proportions. No floor, no cast shadow, no collar text, nothing crossing into a neighbouring cell.
COLUMNS for rows 1 to 4: 1 walking, near front paw forward. 2 walking, near front paw back. 3 sitting upright, head turned slightly toward the viewer. 4 asleep, eyes closed.
ROW 1: a slim grey tabby cat with pale chest and paws, about two years old. ROW 2: the SAME cat about eight years old, a little heavier, slightly faded coat, calm half-lidded eyes, healthy.
ROW 3: a small short-haired mixed-breed dog the colour of roasted barley tea, floppy ears, cream muzzle and belly, plain blue collar. Asleep lying flat with the chin on the front paws. ROW 4: the SAME dog about ten years old with a white muzzle and white eyebrows, gentle eyes, healthy.
ROW 5: 1 and 2 a palm-sized green pond turtle swimming, two leg phases. 3 the same turtle with its neck stretched forward. 4 an EMPTY glass aquarium filling the cell width with 6 px free on each side, about 130 px tall: clear blue water, gravel, one basking rock on the right, two water plants on the left, no animal inside.
ROW 6: 1 and 2 a golden-brown hamster with a cream belly walking, two leg phases. 3 the same hamster sitting and holding a sunflower seed with both paws. 4 an EMPTY hamster cage filling the cell width with 6 px free on each side, about 130 px tall: blue tray, wood shavings, an exercise wheel on the right, a small blue house on the left, thin bars, no animal inside.
```

### 23. `noodles` · 중국집 안

셋이 중국집에 가서 짜장면을 먹는 이야기가 지금은 분식집이나 우리 집 밥상에서 벌어진다. 칸을 나누지 않고 한 장으로 그린다. 색과 선은 `places` 3번, 4번(고깃집, 국밥집)에 맞춘다. 사람은 게임이 얹는다. 휴대폰에서는 양옆이 잘리니 둥근 식탁을 가운데 60% 안에 둔다.

```text
ONE single full-bleed 16:9 pixel-art scene, not a sheet, no cells and no border lines. The inside of a small, ordinary neighbourhood Korean-Chinese restaurant in the early evening, same palette, outline and level of detail as reference "places", eye level, completely empty of people. In the centre a round table with three plain bowls of black-bean noodles, a shared plate of sweet-and-sour pork, a small dish of yellow pickled radish and raw onion, wooden chopsticks in paper sleeves and a steel water jug. Behind it a red-lacquered lattice partition, two round red paper lanterns, a half-open kitchen window with steam and a wok, a delivery box on the counter. Warm lamp light, a window onto a dusky street on one side. Simple, uncluttered areas in the lower left and lower right corners where characters will be placed. The menu board is a blank shape.
```

피할 것: 용 조각이나 금빛 기둥이 있는 큰 요릿집. 술병. 읽을 수 있는 메뉴판과 한자.

## 5. 검사하고 올리기

준비: `python3 -m pip install pillow`. 모든 명령은 저장소 맨 위 폴더에서 돌린다.

1. 그림을 `game/assets/이름.webp`(스토어 두 장은 `store/art/이름.webp`)로 저장한다. `store/art` 폴더가 없으면 `mkdir -p store/art` 로 만든다.
2. 한 장씩 검사하고 미리보기를 만든다. 미리보기는 커밋하지 않는다.

   ```sh
   python3 tools/art_check.py --only worried --preview /tmp/preview.png
   ```

3. `/tmp/preview.png` 를 열어 눈으로 본다. `고칠 것` 이 나오면 고쳐서 다시 돌린다. 미리보기는 장소와 장면 그림의 왼쪽 아래에 늘 아이를 하나 세워 보여 준다. `meals`, `cards2`, `moments5` 는 게임이 사람을 세우지 않으니 가려진 것은 신경 쓰지 않는다. 걸린 것이 `용량` 하나뿐이면 다음 명령이 줄여 준다(스토어 두 장은 직접 줄인다).
4. 통과하면 가볍게 줄이고 게임에 등록한다. **두 가지를 한 번에, `--only` 없이** 돌린다.

   ```sh
   python3 tools/art_check.py --slim --register
   ```

   등록하면 `game/screen/artlist.js` 에 이름이 더해진다. 이 파일은 손으로 고치지 않는다. 검사에 걸린 그림은 등록되지 않는다. 아직 안 그린 그림의 이름이 `아직 없는 그림` 으로 나오는 것은 괜찮다. 이미 있던 그림은 다시 저장되지 않는다. 스토어 그림 두 장은 검사만 하고 등록하지 않는다.
5. 새 그림과 `artlist.js` 만(스토어 두 장은 그림만) 커밋해서 `codex/hakbumo-art` 에 푸시한다. 원본 PNG, 시안, 미리보기는 넣지 않는다.

- 한 장씩 따로 올려도 된다. 없는 그림은 게임이 지금 있는 그림으로 대신한다.
- 게임 코드는 고치지 않는다. 화면에 잇는 일은 게임을 만드는 쪽에서 한다.
- 이미 있는 그림 58장은 한 점도 바꾸지 않는다.

## 6. 다 그린 뒤 스스로 확인하기

| 확인할 것 | 해당하는 그림 |
| --- | --- |
| 파일 이름과 크기가 1장 표와 같고 `art_check.py` 가 모두 `통과` 라고 한다 | 전부 |
| 본보기 그림과 나란히 놓았을 때 같은 사람이 그린 그림으로 보인다. 점의 크기와 선의 굵기가 같다 | 전부 |
| 칸의 차례가 표와 같다 | 전부 |
| 읽을 수 있는 글자, 깨진 글자, 숫자, 상표, 학교 이름이 없다 | 전부 |
| 실존 인물을 닮지 않았다. 학생은 노출이 없는 평범한 차림이다 | 사람이 나오는 그림 |
| 손가락은 다섯 개이고 안경과 귀걸이가 온전하다 | 사람이 나오는 그림 |
| 별 머리핀이 딸에게 있고 화면 왼쪽 관자놀이에 있다(뒷모습인 `examcrowd` 1번만 오른쪽). 동그란 안경이 중학생부터의 아들에게 있다 | `winter` `examcrowd` `bowed` `uniform` `elder` `grow` |
| 별 머리핀, 동그란 안경, 주근깨, 반창고가 없다 | `pals-girl` `pals-boy` `crush2`, `second` 의 동생 |
| 휴대폰 화면 크기(한 칸 180px)로 줄여도 표정이 서로 다르다 | `worried` `pals-girl` `pals-boy` `winter` `elder` |
| 아무도 웃지 않는다 | `worried` `bowed` |
| 화난 것처럼 보이지 않는다 | `bowed`, `worried` 1~5번과 7번 |
| 48px 로 줄여도 사람 둘과 학사모가 보인다. 동그랗게 오려도 얼굴이 안 잘린다 | `icon-front` |
| 왼쪽 45%가 비어 있고 아이가 나오지 않는다 | `feature` |
| 같은 집, 같은 식탁, 같은 가구로 보인다 | `meals` `house2` `feature` |
| 왼쪽 아래와 오른쪽 아래에 사람이 서도 중요한 물건이 안 가린다 | `house2` `outside` `noodles` |
| 이름표 자리(위에서 15~45%)와 단추 자리(맨 아래 12%)가 단순하다 | `troubles` |
| 얼굴이 하나도 안 보인다. 다친 몸이나 싸움이 없다 | `troubles` `moments5` `cards2` |
| 투명한 그림의 외곽선에 분홍색이나 흰색 테두리가 남지 않았다 | 배경이 투명한 그림 |

## 7. 그림이 나오는 자리 (그림 그리는 쪽은 읽지 않아도 된다)

23장이 모두 아래 자리에서 나온다. 그림을 다시 그리면 같은 이름으로 `game/assets/`(앱 아이콘과 스토어 그림은 `store/art/`)에 넣고 `python3 tools/art_check.py --register` 를 돌린다.

글을 읽고 칸을 고르는 표는 `game/screen/casting.js` 한 파일에 모았다. 칸을 바꾸려면 거기만 고친다.

| 그림 | 나오는 곳 |
| --- | --- |
| `worried` | 걱정스러운 전화, 따지러 온 이웃, 진료실 |
| `things1`, `things2`, `pets` | `shelf.js`. 아이 방과 거실, 수첩의 ‘물건’, 새로 생긴 날의 이름표. 물건마다 놓는 자리와 크기를 그 파일의 표에 적는다 |
| `noodles` | 분식집이나 밥상 자리의 글에 중국집에 갔다는 말이 있을 때(`casting.js`) |
| `outside` | 7번은 도서관 자리가 쓰고 치과 이야기는 전처럼 `town` 5번을 쓴다. 1번 마트, 2번 서점, 3번 시장, 4번 야간 자율 학습은 글에 그 말이 있을 때 쓴다 |
| `icon-front` | 웹, 안드로이드, 아이폰의 아이콘과 앱을 켤 때의 첫 그림. 안드로이드는 사람과 바탕이 두 겹이다. **그림을 바꾸면 `node tools/icons.mjs` 와 `node tools/app_icons.mjs` 를 돌려야 바뀐다** |
| `feature` | `store/feature.jpg`. 그림을 바꾸면 `node tools/store_shots.mjs --only 0` 을 돌린다 |
| `meals` | 저녁 밥상과 부엌의 결과 장면. 글에 나온 음식으로 고르고, 음식이 안 나온 저녁은 열에 넷이 9번이다 |
| `house2` | 현관, 부엌, 거실, 책상, 방문 앞. 달마다 지금 칸과 번갈아 쓴다. 7번은 초등학생, 8번은 고등학생 때만. 물건이 놓인 거실은 드물게만 바꾼다 |
| `pals-girl`, `pals-boy` | 이름이 나온 친구 넷과 큰일의 상대 아이. 중학생부터. 걱정하는 얼굴이면 5~8번 |
| `troubles` | `flow.js` 의 `curtain`. 큰일이 터진 날만 쓴다. 끝난 날은 웃거나 우는 가족 얼굴이 더 맞아서 그대로 두었다 |
| `winter` | 수능 뒤부터 2월까지의 바깥 장면 |
| `examcrowd` | `mini.js` 의 교문 두 막. 가방은 게임이 손에 얹는다. 뒤에 `season` 2번 그림을 깐다. 고3 학년 끝 화면에도 선다 |
| `bowed` | `mini.js` 의 `talkView` |
| `uniform` | `yearly.js` 의 교복 화면. 코드로 그린 팔을 빼고 사장님을 옆에 세운다. 배경의 치과 간판은 지금도 안 보이게 잘랐다 |
| `elder` | 2회차에서 첫째가 나오는 장면. 배역 이름은 `firstMe`(나와 첫째), `firstKid`(첫째와 동생), `firstAll`(셋)이다. |
| `second` | 1, 2, 5, 6번은 `relay.js` 의 졸업 사진. 3, 4, 7, 8번은 앞에서 내가 맡았던 부모가 할머니와 할아버지로 나오는 3회차 |
| `cards2` | 중2부터 방향 카드 |
| `crush2` | 학교 밖에서 만난 좋아하는 아이. 4번은 머리를 물들인 이야기 |
| `moments5` | 글에 그 물건이나 자리가 나올 때 |
| `grow` | 학년 끝의 키 재는 화면. 가을 무대에서는 뛰는 그림과 옷이 같은 중1과 중3만 쓴다 |

그림을 다시 그렸을 때 볼 것:

- 얼굴의 눈 자리가 바뀌면 눈 깜빡임이 어긋난다. `art.js` 의 눈 자리표(`faces`)를 다시 재서 적는다.
- `examcrowd` 의 주먹 자리가 68%, 70% 에서 벗어나면 `mini.css` 의 `.mini-held` 를 옮긴다.
- 입대하는 이야기(`n-army`)는 머리를 짧게 깎았다는 글이라 첫째를 세우지 않았다.

이번에 일부러 뺀 것:

- 휴대폰용 세로 표지, 무대에서 마이크를 쥔 아이, 교복 가게 배경: 지금 그림을 자르거나 옮겨 쓰면 된다.
- 아이콘 바탕: 지금처럼 코드로 그린 하늘과 벚꽃이면 된다.
- 가방 싸기 놀이의 물건: 한 판에 한두 번이고 알아볼 수 있다. 작게 그렸다가 점을 그대로 늘리면 도트로 맞출 수 있다.
- 미용실, 문방구, 원룸, 수영장 같은 바깥 자리: 한 판에 한두 번이라 있는 그림을 쓴다.
- 학년마다 한 칸씩 다 그린 온몸 그림: 있는 온몸 그림과 섞어 `grow` 한 장으로 줄였다.

## 8. 나이에 맞게 키가 큰 온몸 그림 여덟 장 (2026-12-25에 모두 받아서 넣었다)

지금 온몸 그림은 초등학생도 고3도 부모도 머리가 큰 2.5등신이다. 그래서 고3이 되어도 아이가 작아 보인다. 지금은 게임이 턱 아래를 늘여 키를 맞추는데, 바짓단과 신발이 조금 길쭉하고 팔이 짧다. 같은 사람을 같은 자세로, 등신만 나이에 맞게 새로 그린다.

### 그대로 복사해서 넘길 말

```text
nydad/play-land 저장소의 hakbumo-app 브랜치에서 docs/art-request.md 의 2장, 3장, 5장, 8장을 읽고, 8장에 적힌 온몸 그림 여덟 장을 다시 그려 줘.
- hakbumo-app 의 최신 커밋에서 codex/hakbumo-tall 브랜치를 새로 만들어 거기에 커밋하고 푸시한다. hakbumo-app 과 main 에는 직접 올리지 않는다.
- 지금 있는 같은 이름의 그림을 먼저 열어 본다. 얼굴, 머리, 옷, 가방, 자세, 칸의 차례는 그 그림과 똑같이 하고 몸의 비율만 바꾼다.
- 지금 그림을 세로로 늘이지 않는다. 몸통, 팔, 다리, 옷 주름, 신발을 새 비율로 처음부터 그린다.
- 이번에는 같은 이름의 파일을 덮어쓴다. 이 여덟 장 말고 다른 그림, 게임 코드, 글은 고치지 않는다.
- 한 장이 끝날 때마다 8장의 ‘확인하는 법’대로 재고, 눈으로 보고, 맞으면 커밋한다. 중간에 멈춰도 그때까지 올린 그림은 쓸 수 있다.
- 글자, 숫자, 상표, 학교 이름, 실존 인물은 그리지 않는다. 학생은 노출이 없는 평범한 차림으로 그린다.
- 다 끝나면 그린 그림과 못 그린 그림을 나눠 알려 준다.
```

### 그릴 그림

모두 `game/assets/이름.webp`, 1774×887, 4×2칸, 투명 바탕이다. 급한 차례로 적었다.

| 차례 | 파일 | 누구 | 등신 | 머리 길이 | 옷과 머리 (지금 그림과 같다) |
| ---: | --- | --- | ---: | ---: | --- |
| 1 | `mini-girl3` | 고등학생 딸 | 4.8 | 73px | 긴 생머리, 별 머리핀. 남색 재킷(금색 테두리), 빨간 리본, 남색 치마, 검은 스타킹, 검은 구두, 남색 가방 |
| 2 | `mini-boy3` | 고등학생 아들 | 4.8 | 73px | 가운데로 가른 앞머리, 동그란 안경. 남색 재킷(금색 테두리), 빨간 넥타이, 남색 바지, 검은 구두, 남색 가방 |
| 3 | `mini-parents` | 젊은 부모 | 4.8 | 73px | 엄마는 굵은 웨이브 머리, 진주 귀걸이, 베이지 재킷, 흰 블라우스, 남색 바지, 갈색 구두, 갈색 어깨 가방. 아빠는 짧은 웨이브 머리, 회색 양복, 파란 넥타이, 검은 구두, 갈색 서류 가방 |
| 4 | `mini-girl2` | 중학생 딸 | 4.0 | 88px | 높은 포니테일, 별 머리핀. 흰 셔츠, 베이지 니트 조끼, 남색 넥타이, 남색 치마, 검은 스타킹, 흰 운동화, 남색 가방 |
| 5 | `mini-boy2` | 중학생 아들 | 4.0 | 88px | 헝클어진 짧은 머리, 동그란 안경. 흰 셔츠, 베이지 니트 조끼, 남색 넥타이, 남색 바지, 검은 구두, 남색 가방 |
| 6 | `mini-parents2` | 나이 든 부모 | 4.8 | 73px | 엄마는 낮게 묶은 머리에 흰머리 한 가닥, 얇은 붉은 테 안경, 회색 카디건, 밤색 바지, 실내화. 아빠는 짧은 머리에 흰머리, 동그란 안경, 남색 반팔 티, 옆에 흰 줄이 있는 회색 추리닝, 실내화 |
| 7 | `mini-girl4` | 재수생 딸 | 4.8 | 73px | 긴 생머리, 별 머리핀. 보라색 후드 집업, 회색 티, 청바지, 흰 운동화, 까만 가방 |
| 8 | `mini-boy4` | 재수생 아들 | 4.8 | 73px | 고등학생 아들과 같은 머리와 안경. 짙은 초록 후드 집업, 회색 티, 까만 바지, 흰 운동화, 까만 가방 |

등신은 **정수리(머리카락 맨 위)부터 턱까지를 1로 놓고, 똑바로 선 키가 그 몇 배인지**다. 초등학생(`mini-girl1`, `mini-boy1`)과 `grow`, `examcrowd` 는 이번에 그리지 않는다.

### 키와 자리

아래 네 가지는 게임이 그림에서 직접 재는 것이다. 어긋나면 사람이 커졌다 작아졌다 하거나 다리가 끊긴다.

1. **선 키는 여덟 장 모두 350px 이다.** 정수리는 칸 위에서 73px, 발바닥은 칸 위에서 423px(칸 바닥에서 20px 위)이다. 엄마와 아빠, 딸과 아들도 같은 350px 로 그린다. 실제 키 차이는 게임이 만든다.
2. **한 사람의 크기는 어느 칸에서나 같다.** 앉은 칸을 칸에 꽉 차게 키우지 않는다. 앉거나 엎드린 칸도 머리 길이가 1번 칸과 같다.
3. **1번과 2번 칸은 두 발이 떨어져 있다.** 발목 높이에서 두 발 사이가 투명하게 40px 넘게 비고, 두 다리는 엉덩이 아래에서 한 번만 만난다. 가방이나 손이 두 다리 사이로 내려오지 않는다. 발은 둘 다 바닥에 닿아 있다. 게임이 두 다리를 따로 움직여 걷게 만든다.
4. 좌우는 8px 이상, 위는 8px 이상 비운다. 만세 하는 칸은 손끝까지 칸 안에 들어온다.

엉덩이는 선 키의 가운데쯤(발바닥에서 165~180px 위)에 오고, 팔을 내리면 손목이 엉덩이 높이에 온다. 고등학생과 어른은 어깨너비가 머리 너비의 1.5배쯤, 중학생은 1.3배쯤이다. 손과 신발은 지금 그림보다 작게, 새 몸에 맞춘다.

### 칸의 차례

모두 화면 오른쪽을 보는 비스듬한 옆모습이다. 지금 그림과 같은 차례다.

아이 여섯 장:

| 칸 | 자세 |
| ---: | --- |
| 1 | 걷는다. 두 팔을 앞뒤로 내렸고 웃는다. 등에 가방 |
| 2 | 걷는다. 앞팔을 굽혀 주먹이 가슴 앞에 온다. 등에 가방 |
| 3 | 의자에 앉아 책상의 책을 보며 연필로 쓴다. 살짝 웃는다 |
| 4 | 같은 책상에서 연필을 쥔 채 존다. 눈을 감고 고개가 숙었다 |
| 5 | 같은 책상에 엎드려 잔다 |
| 6 | 두 팔을 번쩍 들고 한쪽 무릎을 굽혀 뛰어오른다. 눈을 감고 크게 웃는다. 가방 없음 |
| 7 | 바닥에 앉아 무릎을 세우고 휴대폰을 보며 웃는다 |
| 8 | 바닥에 앉아 무릎을 끌어안고 시무룩하다 |

부모 두 장은 윗줄(1~4번)이 엄마, 아랫줄(5~8번)이 아빠다. 두 줄의 자세가 같다.

| 칸 | `mini-parents` (젊을 때) | `mini-parents2` (나이 들었을 때) |
| ---: | --- | --- |
| 1, 5 | 걷는다. 두 팔을 앞뒤로 내렸다. 아빠의 서류 가방은 뒤쪽 손 | 걷는다. 두 팔을 앞뒤로 내렸다. 빈손 |
| 2, 6 | 걷는다. 엄마는 앞팔을 굽혔고, 아빠는 앞쪽 손에 서류 가방 | 걷는다. 앞팔을 굽혔다. 빈손 |
| 3, 7 | 서서 전화를 받는다. 다른 손은 손바닥을 위로 폈다. 곤란한 웃음 | 등받이가 낮은 의자에 앉아 휴대폰을 본다 |
| 4, 8 | 베이지 소파에 앉아 팔걸이에 기대 존다 | 같은 소파에서 존다 |

6번 칸은 뛰는 자세지만 아래쪽 발끝을 다른 칸과 같은 423px 에 둔다. 띄우는 일은 게임이 한다. 책상, 의자, 소파의 다리 끝도 423px 이다.

### 프롬프트

**[공통] + 아래 [종류: 큰 온몸] + 그림별 프롬프트** 차례로 이어 붙인다. 2장의 [인물]은 붙이지 않는다. 부모의 옷과 머리가 온몸 그림과 다르다. 지금 있는 같은 이름의 그림을 참조로 늘 함께 넣는다.

[종류: 큰 온몸]

```text
SHEET: 4 columns x 2 rows, 8 separate full-body figures on a transparent background, 1774 x 887 px. Redraw the attached reference sheet of the same name: same person, same face, hair, glasses, clothes, bag, furniture, pose order and facing direction (three-quarter view toward the viewer's right). Only the body proportions change. Do NOT stretch the reference; redraw torso, arms, legs, folds and shoes from scratch at the new proportions, with the same pixel size and outline weight.
PROPORTIONS: a standing figure is exactly 350 px tall, from the top of the hair (73 px below the top of the cell) to the soles (423 px below the top of the cell, 20 px above the bottom). Head height means top of hair to chin. The hips sit about halfway up the body. Arms are long enough that the wrists reach hip level. Hands and feet are small and natural, not chibi. Slim, ordinary, modest young people and parents.
SCALE: the same person has the same head size in all of their cells. Seated and slumped figures are simply lower, never enlarged to fill the cell.
WALKING CELLS: both feet touch the baseline, clearly apart, with at least 40 px of empty transparent space between the shoes and ankles. The legs meet only once, below the hips. No bag, hand or skirt hangs into the gap between the legs.
Baseline for shoes, chair legs, desk legs and sofa legs is the same in all 8 cells. At least 8 px free on every side of every cell. No cast shadow, no floor.
```

아이의 자세 (`mini-girl2` `mini-girl3` `mini-girl4` `mini-boy2` `mini-boy3` `mini-boy4` 에 붙인다)

```text
POSES: 1 walking, arms swinging low, cheerful, backpack on. 2 walking, front arm bent with a fist at chest height, cheerful, backpack on. 3 sitting on a wooden chair at a school desk, writing in an open book with a yellow pencil. 4 the same desk, dozing upright with eyes closed, pencil still in hand. 5 the same desk, asleep with the head on folded arms. 6 jumping for joy, both arms straight up, one knee bent back, eyes closed in a big laugh, no backpack; the lowest toe is on the baseline and the fingertips stay inside the cell. 7 sitting on the floor, knees up, smiling at a phone held in both hands. 8 sitting on the floor hugging the knees, sulky, looking down.
```

그림마다 한 줄을 더 붙인다.

```text
mini-girl2: the DAUGHTER at age 14, 4.0 heads tall, head height 88 px. High ponytail, yellow star hairpin. White shirt, beige knit vest, navy tie, navy knee-length skirt, black tights, white sneakers, navy backpack.
mini-boy2: the SON at age 14, 4.0 heads tall, head height 88 px. Messy short hair, thin round glasses. White shirt, beige knit vest, navy tie, navy trousers, black shoes, navy backpack.
mini-girl3: the DAUGHTER at age 17, 4.8 heads tall, head height 73 px. Long straight hair, yellow star hairpin. Navy blazer with gold piping, red ribbon, navy knee-length skirt, black tights, black shoes, navy backpack.
mini-boy3: the SON at age 17, 4.8 heads tall, head height 73 px. Parted fringe, thin round glasses. Navy blazer with gold piping, red tie, navy trousers, black shoes, navy backpack. Broader shoulders than at age 14.
mini-girl4: the DAUGHTER at age 19, 4.8 heads tall, head height 73 px. Long straight hair, yellow star hairpin. Lilac zip-up hoodie, grey T-shirt, blue jeans, white sneakers, black backpack.
mini-boy4: the SON at age 19, 4.8 heads tall, head height 73 px. Parted fringe, thin round glasses. Dark green zip-up hoodie, grey T-shirt, black trousers, white sneakers, black backpack.
```

부모 두 장은 아이의 자세 대신 아래를 붙인다.

```text
mini-parents: ROW 1 the MOTHER, late thirties, thick wavy hair to the shoulders, pearl earrings, beige jacket, white blouse, navy trousers, brown shoes, brown shoulder bag held close to the body. ROW 2 the FATHER, early forties, short wavy hair, grey suit, blue tie, black shoes, brown briefcase carried outside the legs. Both 4.8 heads tall, head height 73 px. COLUMNS: 1 walking, arms swinging low, father's briefcase in the rear hand. 2 walking, mother's front arm bent with a fist at chest height, father's briefcase in the front hand. 3 standing on a phone call, the other palm turned up, an awkward smile. 4 asleep on a small beige sofa, leaning on the armrest.
```

```text
mini-parents2: ROW 1 the MOTHER, about fifty, hair in a low bun with one white streak, thin red-framed glasses, grey cardigan, cream top, dark plum trousers, indoor slippers. ROW 2 the FATHER, about fifty, short wavy hair with a white streak, thin round glasses, navy T-shirt, grey track trousers with white side stripes, indoor slippers. Both 4.8 heads tall, head height 73 px. No bags. COLUMNS: 1 walking, arms swinging low. 2 walking, front arm bent with a fist at chest height. 3 sitting on a low-backed chair looking at a phone. 4 asleep on a small beige sofa, leaning on the armrest.
```

### 하지 말 것

- 지금 그림을 늘이거나, 다리만 길게 이어 붙이지 않는다.
- 얼굴을 어른스럽게 바꾸거나 눈을 작게 하지 않는다. 머리 모양과 얼굴은 지금 그림의 인물 그대로다. 몸만 자란다.
- 모델처럼 마르고 긴 몸으로 그리지 않는다. 5등신을 넘기지 않는다.
- 치마를 짧게 하지 않는다. 무릎 언저리까지 오고 스타킹을 신는다. 몸매를 드러내지 않는다.
- 그림자, 바닥, 발밑의 먼지, 움직임을 나타내는 선, 칸을 나누는 선을 넣지 않는다.
- 별 머리핀(화면 왼쪽 관자놀이)과 동그란 안경을 빠뜨리지 않는다.

### 확인하는 법

1. 검사와 미리보기를 돌린다. `고칠 것` 이 나오면 고친다.

   ```sh
   python3 tools/art_check.py --only mini-girl3 --preview /tmp/preview.png
   ```

2. 게임이 재는 자리를 같은 방법으로 재 본다. 맨 앞의 이름만 바꿔 돌린다.

```sh
NAME=mini-girl3 python3 - <<'PY'
import os
from PIL import Image
name = os.environ['NAME']
sheet = Image.open(f'game/assets/{name}.webp').convert('RGBA')
for cell in ([0, 1, 4, 5] if 'parents' in name else [0, 1]):
    x, y = round(cell % 4 * 443.5), round(cell // 4 * 443.5)
    alpha = sheet.crop((x, y, x + 443, y + 443)).getchannel('A').point(lambda v: 255 if v > 110 else 0)
    box = alpha.getbbox()
    ankle = [alpha.getpixel((i, 409)) > 0 for i in range(443)]
    first, last = ankle.index(True), 442 - ankle[::-1].index(True)
    gap = max(map(len, ''.join('x' if v else ' ' for v in ankle[first:last + 1]).split('x')))
    good = abs(box[1] - 73) <= 6 and abs(box[3] - 423) <= 4 and gap >= 40
    print(f'{cell + 1}번 칸: 정수리 {box[1]}(73), 발바닥 {box[3]}(423), 두 발 사이 {gap}px(40 이상)', '맞음' if good else '고칠 것')
PY
```

3. 눈으로 본다. 지금 그림(`git show HEAD:game/assets/이름.webp > /tmp/old.webp`)과 새 그림을 나란히 놓는다.
   - 같은 사람, 같은 옷, 같은 차례인가.
   - 1번 칸의 머리 길이를 재서 350을 나누면 중학생은 3.9~4.1, 고등학생과 재수생과 부모는 4.6~5.0 인가.
   - 여덟 칸의 머리 크기가 같은가. 앉은 사람이 선 사람보다 커 보이지 않는가.
   - `mini-girl2` 와 `mini-girl3`, `mini-boy2` 와 `mini-boy3` 를 나란히 놓으면 자란 것이 한눈에 보이는가.
   - 한 칸을 150px 로 줄여도 표정이 보이는가.
4. 맞으면 `python3 tools/art_check.py --slim --register` 를 돌리고 그 그림만 커밋한다. 이미 등록된 이름이라 `artlist.js` 는 바뀌지 않는다.

### 그림을 받은 뒤 할 일 (게임을 만드는 쪽)

`game/screen/art.js` 의 `builds` 표에서 받은 시트의 앞 수를 `1` 로 바꾼다. 그러면 그 시트는 늘이지 않고 그대로 쓴다. 예: `'mini-boy3': [2.2, 175]` 를 `'mini-boy3': [1, 175]` 로. 한 장씩 바꿔도 된다. 정수리와 두 다리의 자리는 게임이 새 그림에서 다시 재고, 지금 그림에 맞춘 입과 치맛단과 팔 손질은 저절로 꺼진다. 바꾼 뒤에는 혼자 걷기, 부모와 함께 걷기, 책상, 만세, 학년 끝의 키 재는 화면을 휴대폰 크기로 한 번씩 본다.

## 9. 다음 그림: 새 놀이 장면 한 장과 앱 아이콘

미니게임을 새로 만들면서 맞는 그림이 없는 자리가 생겼다. 지금은 비슷한 그림이나 글로만 나온다.

### 그대로 복사해서 넘길 말

```text
nydad/play-land 저장소의 hakbumo-app 브랜치에서 docs/art-request.md 의 2장, 3장, 5장, 9장을 읽고, 9장의 그림 두 장을 그려 줘.
- hakbumo-app 의 최신 커밋에서 codex/hakbumo-plays 브랜치를 새로 만들어 거기에 커밋하고 푸시한다. hakbumo-app 과 main 에는 직접 올리지 않는다.
- 게임 코드와 글은 고치지 않는다. 한 장이 끝날 때마다 5장의 검사를 하고 커밋한다.
- 글자, 숫자, 상표, 학교 이름, 실존 인물은 그리지 않는다. 수영하는 아이는 물 밖으로 머리와 팔만 보이게 하고, 물 밖에 선 아이는 긴 수건이나 겉옷을 두른다.
- 다 끝나면 그린 그림과 못 그린 그림을 나눠 알려 준다.
```

### 1. `moments8` · 새 놀이의 장면 아홉 칸 (`game/assets/moments8.webp`)

1672×941, 3×3칸. 그림체와 칸 나누기는 `moments6` 과 같다. 칸 사이에 줄이나 테두리를 긋지 않는다.

| 칸 | 장면 | 나오는 자리 |
| ---: | --- | --- |
| 1 | 낮의 고속도로를 달리는 차 안. 뒷자리에서 앞을 본 그림. 앞 유리 너머로 막힌 차들과 파란 하늘, 앞자리 사이에 과자 봉지 | 바다까지 가는 길 |
| 2 | 여름 한낮 휴게소 주차장. 트렁크를 연 우리 차, 간식 가게 줄, 멀리 산 | 바다까지 가는 길 |
| 3 | 실내 수영장 관중석에서 내려다본 레인 여섯 줄. 앞쪽 난간에 놓인 수건과 물통 | 수영 대회 시작 |
| 4 | 물속에서 벽을 막 짚은 아이의 손과 수영모를 쓴 뒷머리. 물보라 | 수영 대회 끝 |
| 5 | 학교 운동장 100미터 결승선. 하얀 테이프가 막 끊겨 날린다. 사람은 멀리 작게 | 시 대회 100미터 |
| 6 | 운동장에 놓인 나무 시상대와 목에 거는 금메달 하나 | 이긴 날 |
| 7 | 초등학교 교실. 교탁에 놓인 투표함, 접은 종이들, 줄 선 아이들의 뒷모습 | 전교 회장 선거 |
| 8 | 토요일 아침 시험장 앞. 필통을 든 아이의 뒷모습과 교문에서 손을 흔드는 부모 | 수학 경시대회 |
| 9 | 어두운 강당 객석에서 일어나 박수 치는 부모 두 사람의 뒷모습. 앞쪽 무대만 환하다. 손은 어깨 너머로 작게만 보인다 | 발표회가 끝난 뒤 |

### 2. `icon-front` · 앱 아이콘의 아이 (`store/art/icon-front.webp`)

4장의 2번에 새로 적었다. 부모 둘을 빼고 졸업하는 아이 하나로 바꿨다. 지금 아이콘은 있는 그림으로 짠 것이라 그대로 써도 되지만, 학사모까지 한 번에 그린 그림이 더 좋다.
