> 옛 기록이다. 지금 쓰는 요청서는 [docs/art-request.md](../../art-request.md) 하나다.

# 학부모 1회차 세 번째 이미지 요청서 (두 장, 있으면 좋은 그림)

> 게임 이름이 K-입시에서 **학부모 1회차**로 바뀌었다. 폴더와 웹 주소는 그대로 `k-ipsi`다.

앞의 두 요청서에 적은 47장은 모두 받아 게임에 넣었다. 다시 그려야 할 그림은 없다. 이 문서는 47장을 다 넣고도 모자란 자리 두 가지를 모은 것이다. 하나는 **다른 곳의 그림을 빌려 쓰는 장소**, 하나는 **웃는 얼굴 하나로 버티는 사람들**이다. 없어도 게임은 막히지 않는다. 다만 마트 이야기가 편의점에서, 극장 이야기가 학원가에서 벌어지고, 학폭 전화를 받는 엄마와 멍을 본 의사가 웃고 있다.

| 순서 | 파일 | 종류 | 칸과 크기 | 지금은 |
| ---: | --- | --- | --- | --- |
| 1 | `outside` | 장소 | 3칸×3칸, 1672×941, 꽉 찬 그림(RGB) | 마트가 편의점이고 극장이 학원가다. **1번 칸(동네 마트)이 아직 제일 급하다** |
| 2 | `worried` | 인물 | 4칸×2칸, 1774×887, 투명(RGBA) | 걱정스러운 전화를 웃으면서 받고, 따지러 온 엄마가 웃고 있다 |

- 시작할 브랜치: `claude/beautiful-fermat-9mgjxw` (최신 커밋을 받아서 시작한다)
- 납품물: `k-ipsi/assets/outside.webp`와 `k-ipsi/assets/worried.webp`. **한 장만 먼저 와도 그 한 장부터 쓴다**
- 그림체, 규격, 공통 프롬프트는 [첫 요청서](art-brief.md)의 2, 3, 7장과 같다. 그 세 장을 먼저 읽는다
- 이미 있는 그림은 덮어쓰지 않는다. 게임 코드도 고치지 않는다
- 검사: `python3 k-ipsi/tools/art_check.py --only outside --preview 미리보기.png`. 두 번째 장은 `--only worried`로 바꿔 돌린다
- 등록: 통과하면 `python3 k-ipsi/tools/art_check.py --register`, 끝나면 `python3 k-ipsi/tools/art_check.py --slim`. 등록은 `--only` 없이 돌린다

## 1. `outside` · 동네 바깥 아홉 곳 (3×3)

칸 사이에 선이나 여백을 두지 않는다. 색과 선은 바로 앞에 만든 [places](../../../game/assets/places.webp)에 맞춘다. 두 장이 같은 동네로 보여야 한다.

어느 칸을 어느 이야기에 쓸지는 게임에 이미 이어 두었다. **칸의 차례를 지켜 `--register`까지 하면 바로 화면에 나온다.**

| 칸 | 자리 | 지금 대신 쓰는 그림 | 쓰이는 곳 |
| ---: | --- | --- | --- |
| 1 | 동네 마트 | 편의점 | 흐르는 줄 24개와 이야기 5곳. 한 판에 네댓 번 나와서 **이 칸이 제일 중요하다** |
| 2 | 동네 서점 | 도서관, 학원가 | 문제집을 사러 가는 줄 6개 |
| 3 | 시장 | 학원가, 편의점 | 장 보는 줄 4개 |
| 4 | 야간 자율 학습 하는 교실 | 낮의 교실 | 야자 줄 2개 |
| 5 | 고속도로 휴게소 | 편의점, 학원 앞 | 이야기 2곳 |
| 6 | 극장 | 학원가 | 이야기 2곳 |
| 7 | 병원 대기실 | 진료실, 보건실 | 치과, 피부과, 물리 치료실 이야기 |
| 8 | 예식장 | 학교 강당 | 친척 결혼식 이야기 |
| 9 | 치킨집 | 분식집, 학원가 | 이야기 4곳 |

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art locations in an ordinary Korean city neighbourhood, same palette, outline and level of detail as reference "places", eye level, no gaps between cells, no letters or numbers anywhere (signs, price tags, book covers and screens are blank coloured shapes), empty of people, simple areas in the lower left and lower right corners where characters will be placed.
1 neighbourhood supermarket aisle: vegetables and fruit on the left, a snack shelf on the right, a shopping cart in the middle distance, checkout counters at the back, bright even light, no seasonal clues.
2 small neighbourhood bookshop: a wall of study workbooks with blank colourful spines, a low table of comic books, warm ceiling light.
3 covered traditional market alley in daytime: fish-cake and vegetable stalls, striped awnings, steam from a pot, hanging bulbs.
4 high-school classroom at night during evening self-study: rows of desks with open workbooks, fluorescent light, dark windows with a few city lights, wall clock without numerals.
5 motorway rest area in daytime: snack counter with walnut cookies and grilled potatoes, parasol table, parked cars and hills behind, no seasonal clues.
6 cinema lobby in the evening: popcorn counter, blank poster frames, dark red carpet, soft spotlights.
7 clinic waiting room in daytime: a row of padded chairs, reception desk, water dispenser, a potted plant, blank notice board.
8 wedding hall: flower-lined aisle seen from the back rows, white chairs, soft chandelier light.
9 neighbourhood fried-chicken pub in the evening: wooden table with a basket of fried chicken, pickled radish cubes and two soft-drink glasses, warm lamps, window onto a night street.
```

사람은 게임이 따로 얹는다. 9번 칸의 잔은 음료수로 그린다(아이와 함께 앉는 장면이 있다).

## 2. `worried` · 걱정하는 어른들 (4×2)

부모가 휴대폰을 귀에 댄 그림은 집에서 웃는 얼굴(`momdad3` 2행)과 회사에서 목소리를 낮춘 얼굴(`momdad5` 2행)뿐이다. 이웃 엄마, 의사, 반장 엄마는 웃는 얼굴 하나뿐이다. 그래서 심각한 장면에서도 웃는다. 큰일과 이야기 파일의 장면을 세어 많이 나오는 차례로 여덟 칸을 정했다.

어느 칸을 어느 장면에 쓸지는 게임에 이미 이어 두었다. **칸의 차례를 지켜 `--register`까지 하면 바로 화면에 나온다.** 그림이 없으면 지금 얼굴 그대로다.

| 칸 | 사람과 얼굴 | 지금 대신 쓰는 그림 | 쓰이는 곳 |
| ---: | --- | --- | --- |
| 1 | 엄마(젊음), 걱정하며 전화를 받음 | `momdad3` 2행, 웃으며 통화 | 학교, 다른 집 엄마, 할머니한테서 온 걱정스러운 전화. 모두 134곳이고 그 가운데 고2까지 132곳 |
| 2 | 엄마(중년), 같은 얼굴 | 같음 | 고3부터 8곳 |
| 3 | 아빠(젊음), 같은 얼굴 | 같음 | 중3까지 118곳 |
| 4 | 아빠(중년), 같은 얼굴 | 같음 | 고1부터 66곳 |
| 5 | 이웃 엄마, 걱정하고 속상한 얼굴 | `people1` 1행 4열, 다 안다는 웃음 | 애들 사이에 무슨 일이 있냐고 묻거나 울먹이는 장면 41곳 |
| 6 | 같은 이웃 엄마, 굳은 얼굴 | 같음 | 따지러 오거나, 인사도 없이 지나가는 장면 28곳 |
| 7 | 의사, 심각한 얼굴 | `people2` 1행 2열, 옅은 미소 | 멍, 과로, 검사 결과를 듣는 장면 15곳 |
| 8 | 반장 엄마, 말을 아끼는 굳은 얼굴 | `people2` 1행 4열, 활짝 웃음 | 원서와 재수 얘기로 서로 어색한 장면 9곳 |

한 전화가 여러 학년에 걸쳐 오기도 해서 1번에서 4번까지의 수를 더하면 134보다 많다. 1번에서 4번까지는 **같은 표정, 같은 자세**이고 사람만 다르다. 여덟 칸 모두 새 사람이 아니다. 머리, 안경, 귀걸이, 옷은 아래에 적은 그림과 똑같이 두고 표정만 바꾼다. 게임에서는 웃는 얼굴과 번갈아 나오므로 얼굴의 크기와 자리도 그 그림에 맞춘다.

참조 그림: [family](../../../game/assets/family.webp), [momdad3](../../../game/assets/momdad3.webp), [people1](../../../game/assets/people1.webp), [people2](../../../game/assets/people2.webp).

```text
SHEET: 4 columns x 2 rows, 8 separate bust portraits, each centred in its own equal cell, transparent background. Three-quarter view facing the viewer's right, cut at mid-chest, torso touching the bottom edge of the cell, at least 8 px of empty space above the hair, nothing crossing into a neighbouring cell. Keep every face, hairstyle, pair of glasses, earring and piece of clothing identical to the attached reference sheets; change only the expression. Nobody smiles, no teeth, no tears, no sweat drops, no anger marks.
ROW 1 taking worrying news on the phone at home. COLUMNS keep the exact people and home clothes of the top row of reference "family": 1 young mother, 2 middle-aged mother with thin red glasses, 3 young father, 4 middle-aged father with thin round glasses. All four hold a plain dark smartphone to the ear with the same hand and pose as row 2 of reference "momdad3", but the face is worried: inner eyebrows raised and drawn together, eyes slightly lowered, lips barely parted as if about to say "I had no idea". Concerned for a child, not angry, not crying.
ROW 2, no phones, hands not visible:
5 the neighbour mother of reference "people1" row 1 column 4 (loose dark updo, sunglasses pushed up on her hair, gold hoop earring, beige trench coat, patterned neck scarf), worried and a little hurt: inner eyebrows raised, lips pressed together, eyes glancing down.
6 the SAME neighbour mother with the same hair, scarf and coat, cold and stiff: eyebrows level and slightly lowered, mouth closed in a straight line, looking straight at the other person. Displeased but composed, never shouting.
7 the doctor of reference "people2" row 1 column 2 (loose low updo, pearl earring, white coat over navy scrubs, stethoscope), serious: brows slightly drawn, lips closed, attentive eyes, about to explain a test result. Calm, not frightening.
8 the woman of reference "people2" row 1 column 4 (shoulder-length bob with a fringe, small flower earring, white collar, green cable-knit cardigan), guarded and uneasy: a tight closed mouth, brows slightly drawn, eyes turned a little aside.
```

- 1번에서 4번까지는 `momdad3` 2행과 나란히 놓고 본다. 같은 사람이 웃다가 걱정하는 것으로 보여야 한다. 회사 전화(`momdad5` 2행)처럼 못마땅한 얼굴이 되지 않게 한다
- 5번과 6번은 휴대폰 화면 크기로 줄여도 서로 다른 표정으로 보여야 한다. 5번은 눈썹 안쪽이 올라가고, 6번은 눈썹이 반듯하다
- 휴대폰 화면과 뒷면에는 글자나 상표를 넣지 않는다
