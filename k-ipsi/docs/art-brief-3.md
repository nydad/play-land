# 학부모 1회차 세 번째 이미지 요청서 (한 장, 있으면 좋은 그림)

> 게임 이름이 K-입시에서 **학부모 1회차**로 바뀌었다. 폴더와 웹 주소는 그대로 `k-ipsi`다.

앞의 두 요청서에 적은 47장은 모두 받아 게임에 넣었다. 다시 그려야 할 그림은 없다. 이 문서는 47장을 다 넣고도 **다른 곳의 그림을 빌려 쓰는 자리**만 모은 것이다. 없어도 게임은 막히지 않는다. 다만 마트 이야기가 편의점에서, 극장 이야기가 학원가에서 벌어진다.

- 시작할 브랜치: `claude/beautiful-fermat-9mgjxw` (최신 커밋을 받아서 시작한다)
- 납품물: `k-ipsi/assets/outside.webp` 한 장. 3칸×3칸, 1672×941, 꽉 찬 그림(RGB), 칸 사이에 선이나 여백 없음
- 그림체, 규격, 공통 프롬프트는 [첫 요청서](art-brief.md)의 2, 3, 7장과 같다. 그 세 장을 먼저 읽는다
- 색과 선은 바로 앞에 만든 [places](../assets/places.webp)에 맞춘다. 두 장이 같은 동네로 보여야 한다
- 이미 있는 그림은 덮어쓰지 않는다. 게임 코드도 고치지 않는다
- 검사와 등록: `python3 k-ipsi/tools/art_check.py --only outside --preview 미리보기.png`, 통과하면 `--register`, 끝나면 `--slim`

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
