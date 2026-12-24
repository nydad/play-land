> 옛 기록이다. 지금 쓰는 요청서는 [docs/art-request.md](../../art-request.md) 하나다.

# 학부모 1회차 다섯 번째 이미지 요청서

그림체, 인물 설정, 규격, 공통 프롬프트는 [첫 요청서](art-brief.md)의 2, 3장과 같다. 그림은 `game/assets/` 에 넣고 `tools/art_check.py --register` 로 등록한다. 없어도 게임은 막히지 않는다.

## `second` · 졸업 사진을 찍어 준 둘째 (4×2, 1774×887, 투명)

첫 아이를 졸업시키고 나면 졸업 사진이 뒤집히고, 사진을 찍어 준 동생이 나온다. 2회차를 시작하는 순간이라 이 게임에서 두 번 이상 하는 사람은 모두 본다. 지금은 `kids` 의 초등 아이 위에 코드로 네모난 휴대폰과 손을 얹었다. 손목이 없고 팔이 이어지지 않아 가까이서 보면 어색하다.

이름을 `second` 로 등록하면 1번과 5번 칸이 바로 쓰인다(`screen/relay.js`). 나머지 칸은 첫날 장면에 이을 자리다.

| 칸 | 딸 | 칸 | 아들 |
| ---: | --- | ---: | --- |
| 1 | 두 손으로 휴대폰을 가로로 들고 정면을 찍는다. 휴대폰 위로 눈과 웃는 입이 다 보인다 | 5 | 같은 자세 |
| 2 | 휴대폰을 내리고 “이제 내 차례야?” 하는 얼굴 | 6 | 같은 자세 |
| 3 | 운동화 한 짝을 들고 웃는다 | 7 | 같은 자세 |
| 4 | 종이 한 장을 내민다 | 8 | 같은 자세 |

참조 그림: [kids](../../../game/assets/kids.webp), [home](../../../game/assets/home.webp).

```text
SHEET: 4 columns x 2 rows, 8 separate bust portraits, each centred in its own equal cell, transparent background, cut at mid-chest, torso touching the bottom edge, at least 8 px of empty space above the hair, nothing crossing into a neighbouring cell. Same chunky pixel size and palette as reference "kids".
The child is ten years old, the YOUNGER sibling of the children in reference "kids": the same family resemblance, but a different haircut and a mustard-yellow winter jacket so that nobody mistakes the child for the older one. Sheet row 1 is a girl, row 2 is a boy.
CELL 1 and 5: facing the viewer straight on, holding a plain dark-blue smartphone horizontally with both hands at chest height as if taking a photo of the viewer, its back and single lens toward us, both forearms and wrists visible and connected to the sleeves, eyes and an open smile fully visible above the phone. 2 and 6: the phone lowered in one hand, head tilted, an expectant cheeky grin. 3 and 7: holding up one red sneaker, laughing. 4 and 8: holding out a blank sheet of paper toward the viewer. No text, no logos.
```

## `things1`, `things2` · 집에 남는 물건 마흔여덟 가지 (장마다 8×3, 1536×576, 투명)

이야기에서 고른 일이 물건이 되어 아이 방과 거실 그림 위에 놓인다. 무대와 수첩의 ‘물건’ 갈피, 결과 화면의 이름표에 같은 그림을 쓴다. 지금은 `game/screen/shelf.js` 가 코드로 그린 임시 그림이다. 멀리서는 배경과 어울리지만 크게 보면 모양이 단순하고, 벽에 거는 종이들이 서로 비슷하다.

**두 장을 따로 넣어도 된다.** 이름을 등록하면 그 장의 물건 24개만 저절로 바뀐다. 칸의 차례는 `game/story/thinglist.js` 와 같아야 하므로 바꾸지 않는다.

- 한 칸은 192×192 정사각형이다. 물건의 긴 쪽이 160px 안팎이고, 바닥은 칸 아래에서 10px 위에 닿는다. 화면에서는 긴 쪽이 20~90px 로 보인다
- 물건끼리의 크기 차이는 게임이 맞춘다. 지우개도 자전거도 칸에 꽉 차게 그린다
- 종이, 상장, 통장에는 글자 대신 짧은 줄만 넣는다
- 벽에 거는 것(상장, 엽서, 이름표, 물안경, 열쇠고리, 어깨띠)은 정면에서 본 모양, 나머지는 살짝 위에서 본 모양이다

참조 그림: [rooms](../../../game/assets/rooms.webp), [house](../../../game/assets/house.webp), [icons](../../../game/assets/icons.webp).

### `things1`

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
SHEET: 8 columns x 3 rows, 24 separate small household objects, each alone in its own equal square cell, transparent background. Same chunky pixel art as references "rooms" and "house": one visible dot is about 5 px on this sheet, dark plum outline (#2f1c36) one dot wide, soft two- or three-step shading inside, warm light from the upper left, muted plum shadow on the lower right. Every object is centred horizontally, stands on the line 10 px above the bottom of its cell, and its longer side is about 160 px of the 192 px cell. No cast shadow, no floor, no wall, nothing crossing into a neighbouring cell. Simple silhouettes that stay readable at 36 px. No letters, no numbers, no logos, no brand shapes.
ROW 1: 1 a cream award certificate with a thin gold border and a tiny red umbrella emblem, no letters. 2 a dark-blue home game console with one pale game controller resting on it. 3 a toy telescope made of one cardboard tube with a band of red craft paper, lying at an angle. 4 an open burgundy velvet ring box with one tiny milk tooth on the cream cushion. 5 a single red rose standing in a clear glass beer mug with a handle. 6 a neat stack of six identical lilac music album cases. 7 an opened cream envelope with a folded handwritten letter half pulled out, red wax-like sticker. 8 an open blue diary with a pencil lying across the page.
ROW 2: 9 a dried, faded graduation bouquet wrapped in kraft paper with a red ribbon. 10 an open silver laptop, screen with plain colour blocks. 11 a small wooden box full of old cinema ticket stubs sticking out. 12 a flattened kraft paper cup sleeve with one small pink round sticker. 13 one bright yellow ballpoint pen lying at an angle. 14 a small cream card with one pressed cherry-blossom petal under clear tape. 15 a child picture diary, top half a crayon drawing of a blue bus, bottom half scribble lines. 16 a pair of light-blue running shoes with orange accents.
ROW 3: 17 blue swimming goggles hanging by the strap. 18 an acoustic guitar standing upright, honey-coloured body. 19 a red and white election shoulder sash hung diagonally, plain marks instead of letters. 20 an open green travel stamp booklet, seven round stamps and one empty circle. 21 half of a white eraser with a blue paper sleeve, cleanly cut edge. 22 a green bank passbook with a gold coin emblem, no letters. 23 an exam admission slip with a tiny plain portrait square and a red seal, no letters. 24 a pink thermos with a cream lid and a half-worn white rabbit picture.
```

### `things2`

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
SHEET: 8 columns x 3 rows, 24 separate small household objects, each alone in its own equal square cell, transparent background. Same chunky pixel art as references "rooms" and "house": one visible dot is about 5 px on this sheet, dark plum outline (#2f1c36) one dot wide, soft two- or three-step shading inside, warm light from the upper left, muted plum shadow on the lower right. Every object is centred horizontally, stands on the line 10 px above the bottom of its cell, and its longer side is about 160 px of the 192 px cell. No cast shadow, no floor, no wall, nothing crossing into a neighbouring cell. Simple silhouettes that stay readable at 36 px. No letters, no numbers, no logos, no brand shapes.
ROW 1: 1 a blue full-size city bicycle in side view, facing right. 2 a name badge on a blue lanyard, scribble instead of letters. 3 a postcard with a sailing boat on a blue sea. 4 a glass jam jar with sand and seashells. 5 a folded pink floral cotton quilt, old-fashioned. 6 a reading stamp card with a 4x4 grid of colourful round stamps. 7 a framed award with a red rosette ribbon in the lower corner. 8 an official letter in a navy frame with a gold crest shape and a red seal, no letters.
ROW 2: 9 a slightly crumpled pale-blue school brochure with a fold line and a simple building drawing. 10 a folded-paper red carnation with a green paper stem, visible fold lines. 11 a terracotta pot with a small cherry tomato plant tied to a stick, four red tomatoes. 12 a red child bicycle with a yellow front basket in side view, facing right. 13 a light-blue cat-shaped charm on a gold key ring. 14 a navy notebook with a blank cream label. 15 a robot built by a child from cardboard boxes, round paper eyes, bottle-cap wheels. 16 a small open cardboard specimen box with three brown cicada shells.
ROW 3: 17 an orange notebook with a doodle of an angry round face on the cover. 18 a wooden framed photo of a mother, a father and one child, tiny simple faces. 19 a small brown teddy bear with a red bow tie, sitting. 20 an orange ceramic mug with a small cream heart. 21 a big glass jar of green plum syrup with whole plums at the bottom and a blank label. 22 one closed dark-green umbrella standing upright, wooden hook handle. 23 a vertical strip of four tiny photo-booth pictures of two friends, black border. 24 a red twin-bell analogue alarm clock showing 8:40.
```

## `pets` · 같이 사는 동물 넷 (4×6, 768×1152, 투명)

집마다 많아야 한 마리가 같이 산다. 고양이와 강아지는 방과 거실 바닥을 걷다가 앉고 눕는다. 거북이는 거실의 어항, 햄스터는 아이 방 책장 위의 우리 안에서 움직인다. 지금은 코드로 그린 임시 그림이다. 자는 모습이 둥근 덩어리로 보이고, 나이 든 모습이 색만 조금 다르다.

칸은 192×192 정사각형이다. 모두 **오른쪽을 본다**(왼쪽은 게임이 뒤집는다). 발바닥이 칸 아래에서 10px 위에 닿고, 같은 줄의 네 칸은 몸 크기가 같아야 한다.

| 줄 | 동물 | 1칸 | 2칸 | 3칸 | 4칸 |
| ---: | --- | --- | --- | --- | --- |
| 1 | 회색 줄무늬 고양이 ‘진짜’ | 걷기, 앞발이 앞 | 걷기, 뒷발이 앞 | 앉아서 정면 가까이 보기 | 몸을 말고 자기 |
| 2 | 같은 고양이가 여덟 살쯤 | 같음 | 같음 | 같음 | 같음 |
| 3 | 보리차 색 강아지 ‘보리’, 파란 목줄 | 같음 | 같음 | 같음 | 엎드려 턱을 바닥에 대고 자기 |
| 4 | 같은 강아지가 열 살쯤, 주둥이가 하얗다 | 같음 | 같음 | 같음 | 같음 |
| 5 | 작은 물거북 ‘번개’ | 헤엄치기, 앞발이 앞 | 헤엄치기, 뒷발이 앞 | 목을 길게 빼기 | **빈 어항**. 물, 자갈, 올라가 쉬는 돌. 양옆 6px만 남기고 칸을 채운다 |
| 6 | 황갈색 햄스터 ‘반장’ | 걷기 | 걷기, 다른 발 | 두 손에 씨를 쥐고 앉기 | **빈 우리**. 쳇바퀴와 작은 집. 양옆 6px만 남기고 칸을 채운다 |

5, 6줄의 넷째 칸은 뒤에 깔고 그 위에 동물을 그린다. 그래서 어항 물과 우리 안쪽은 비어 있어야 하고, 우리 창살은 가늘게 그린다. 늙은 동물은 털빛이 바래고 눈매가 순해진 정도로만 그린다. 아프거나 불쌍해 보이면 안 된다.

```text
SHEET: 4 columns x 6 rows, 24 equal square cells of 192 px, transparent background. Same chunky pixel art as references "rooms" and "house": dark plum outline (#2f1c36), soft two- or three-step shading, warm light from the upper left. Side view facing the viewer's RIGHT. Paws rest on a line 10 px above the bottom of the cell. Within one row the animal keeps exactly the same body size, markings and proportions. No floor, no cast shadow, no collar text, nothing crossing into a neighbouring cell.
COLUMNS for rows 1 to 4: 1 walking, near front paw forward. 2 walking, near front paw back. 3 sitting upright, head turned slightly toward the viewer. 4 asleep, eyes closed.
ROW 1: a slim grey tabby cat with pale chest and paws, about two years old. ROW 2: the SAME cat about eight years old, a little heavier, slightly faded coat, calm half-lidded eyes, healthy.
ROW 3: a small short-haired mixed-breed dog the colour of roasted barley tea, floppy ears, cream muzzle and belly, plain blue collar. Asleep lying flat with the chin on the front paws. ROW 4: the SAME dog about ten years old with a white muzzle and white eyebrows, gentle eyes, healthy.
ROW 5: 1 and 2 a palm-sized green pond turtle swimming, two leg phases. 3 the same turtle with its neck stretched forward. 4 an EMPTY glass aquarium filling the cell width with 6 px free on each side: clear blue water, gravel, one basking rock on the right, two water plants on the left, no animal inside.
ROW 6: 1 and 2 a golden-brown hamster with a cream belly walking, two leg phases. 3 the same hamster sitting and holding a sunflower seed with both paws. 4 an EMPTY hamster cage filling the cell width with 6 px free on each side: blue tray, wood shavings, an exercise wheel on the right, a small blue house on the left, thin bars, no animal inside.
```

검사는 `python3 tools/art_check.py --only things1,things2,pets --preview 미리보기.png`, 통과하면 `python3 tools/art_check.py --register` 다. 등록한 뒤 `python3 tools/art_check.py --slim` 으로 가볍게 한다.
