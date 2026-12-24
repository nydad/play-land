> 옛 기록이다. 지금 쓰는 요청서는 [docs/art-request.md](../../art-request.md) 하나다.

# 학부모 1회차 네 번째 이미지 요청서 (휴대폰판에 필요한 그림 일곱 장)

4.0에서 휴대폰 세로 화면을 먼저 만들었다. 그러면서 그림이 두 배쯤 크게 보이게 됐고, 있는 그림으로 때운 자리가 전보다 눈에 띈다. 그 자리를 모은 문서다. 이미지를 만드는 에이전트(Codex)에게 그대로 넘긴다.

없어도 게임은 막히지 않는다. **위에 있는 것부터 한 장씩 따로 들어와도 된다.**

| 순서 | 파일 | 종류 | 칸과 크기 | 지금은 |
| ---: | --- | --- | --- | --- |
| 1 | `winter` | 인물 | 4칸×2칸, 1774×887, 투명(RGBA) | 수능 날 저녁, 글은 까만 패딩인데 아이는 교복이다. 고개 숙인 아이는 연필을 쥔 그림을 어깨까지 잘라 쓴다 |
| 2 | `onstage` | 인물 | 4칸×2칸, 1774×887, 투명(RGBA) | 가을 무대에 선 아이가 연필을 쥐고 있다. 초5 옆집 아이는 중학교 교복을 입었다 |
| 3 | `cover` | 세로 표지 | 1칸, 1080×1920, 꽉 찬 그림(RGB) | 가로로 그린 표지(`title`)를 휴대폰에서 잘라 쓴다 |
| 4 | `uniformshop` | 장소 | 1칸, 1672×941, 꽉 찬 그림(RGB) | 교복을 맞추는 날의 배경이 상가 그림이라 치과가 보인다 |
| 5 | `grow-girl` | 온몸 | 4칸×2칸, 1774×887, 투명(RGBA) | 해마다 키가 크는데 그림은 초등, 중학, 고등 세 벌뿐이다 |
| 6 | `grow-boy` | 온몸 | 같음 | 같음 |
| 7 | `troubles` | 세로 장면 | 4칸×2칸, 1800×1600, 꽉 찬 그림(RGB) | 큰일이 시작될 때 화면을 꽉 채우는 그림이 가로 그림을 자른 것이다 |

[세 번째 요청서](art-brief-3.md)의 두 장(`outside`, `worried`)도 아직 비어 있다. 휴대폰판에서는 걱정스러운 전화를 웃는 얼굴로 받는 그림이 가장 어색하므로, **`worried`를 이 문서의 1번보다 먼저** 만들어 주면 좋다.

- 시작할 브랜치: `main` (4.0이 들어간 최신 커밋)
- 납품물: `k-ipsi/assets/` 아래 위 이름의 `.webp`
- 그림체, 인물 설정, 규격, 공통 프롬프트는 [첫 요청서](art-brief.md)의 2, 3장과 같다. 먼저 읽는다
- 이미 있는 그림은 덮어쓰지 않는다. 게임 코드도 고치지 않는다. 그림이 들어오면 화면에 잇는 일은 게임을 만드는 쪽에서 한다
- 검사: `python3 k-ipsi/tools/art_check.py --only winter --preview 미리보기.png` (이름만 바꿔 한 장씩)
- 등록: 통과하면 `python3 k-ipsi/tools/art_check.py --register`, 끝나면 `python3 k-ipsi/tools/art_check.py --slim`
- 실존 인물을 닮게 그리지 않는다. 학생은 노출이 없는 평범한 차림으로 그린다. 글자, 상표, 학교 이름은 넣지 않는다

## 1. `winter` · 까만 패딩과 고개 숙인 아이 (4×2)

위 줄은 수능 날 저녁 교문에서 만나는 고3이다. 아래 줄은 부모가 끼어들지 않고 끝까지 들어 주는 장면에 쓴다. 지금은 앞머리만 크게 잘려 나와서 무슨 그림인지 모르겠다는 말을 들었다. **고개를 숙여도 눈썹과 코끝까지는 보여야 한다.**

| 칸 | 사람 | 쓰이는 곳 |
| ---: | --- | --- |
| 1 | 고3 딸, 무릎까지 오는 까만 롱패딩, 끝나서 홀가분한 얼굴 | 수능 날 저녁, 나란히 걷기 |
| 2 | 고3 딸, 같은 패딩, 지치고 멍한 얼굴 | 시험을 못 본 날 |
| 3 | 고3 아들, 1번과 같은 옷과 얼굴 | 같음 |
| 4 | 고3 아들, 2번과 같은 옷과 얼굴 | 같음 |
| 5 | 초등 딸, 집에서 입는 옷, 고개를 숙이고 입을 다문 얼굴 | 끝까지 듣기, 큰일을 털어놓는 밤 |
| 6 | 중고등 딸, 같은 자세 | 같음 |
| 7 | 초등 아들, 같은 자세 | 같음 |
| 8 | 중고등 아들, 같은 자세 | 같음 |

참조 그림: [kids](../../../game/assets/kids.webp), [home](../../../game/assets/home.webp), [quiet](../../../game/assets/quiet.webp), [cheer](../../../game/assets/cheer.webp).

```text
SHEET: 4 columns x 2 rows, 8 separate bust portraits, each centred in its own equal cell, transparent background, three-quarter view facing the viewer's right, cut at mid-chest, torso touching the bottom edge, at least 8 px of empty space above the hair, nothing crossing into a neighbouring cell. Keep faces, hairstyles, the yellow star hairpin of the daughter and the thin round glasses of the teenage son identical to the attached reference sheets. No pencils, books or phones. Hands not visible.
ROW 1, high-school seniors in a plain matte black hooded long padded winter coat, zipped to the collar, hood down, cold evening light on one cheek:
1 daughter with long straight hair, relieved small smile, tired but bright eyes. 2 the SAME daughter, worn out, eyes half lowered, lips closed. 3 son with parted fringe and thin round glasses, relieved small smile. 4 the SAME son, worn out, eyes half lowered, lips closed.
ROW 2, home clothes identical to reference "home", head bowed about 25 degrees so that eyebrows, eyelids and the tip of the nose are still clearly visible below the fringe, shoulders rounded, lips pressed together, holding back something hard to say, no tears:
5 elementary-school daughter. 6 teenage daughter with a high ponytail. 7 elementary-school son without glasses. 8 teenage son with thin round glasses.
```

## 2. `onstage` · 무대에 선 아이와 옆집 아이 (4×2)

가을마다 아이가 무대에 선다. 초5는 학예회, 중1은 발표회, 중3은 합창 대회, 고1과 고2는 축제다.

| 칸 | 사람 |
| ---: | --- |
| 1, 2, 3 | 딸: 초등(평상복), 중등(교복), 고등(교복). 마이크를 두 손으로 잡고 입을 연 얼굴 |
| 4 | 초등 옆집 여자아이. 중등 모습인 [buddy](../../../game/assets/buddy.webp)의 같은 아이가 어렸을 때, 평상복, 자신 있는 웃음 |
| 5, 6, 7 | 아들: 초등, 중등, 고등. 1~3번과 같은 자세 |
| 8 | 초등 옆집 남자아이. 4번과 같은 조건 |

```text
SHEET: 4 columns x 2 rows, 8 separate bust portraits, same cell rules as sheet "winter" (transparent background, three-quarter view facing right, torso touching the bottom edge, 8 px free above the hair). Keep every face and hairstyle identical to the attached reference sheets "kids" and "buddy".
CELLS 1, 2, 3: the daughter at elementary age in a clean casual sweatshirt, at middle-school age in a plain school uniform, at high-school age in a plain school uniform. She holds a simple black microphone with both hands just below the chin, mouth open mid-song, a little nervous, warm spotlight from above. No pencil.
CELL 4: the neighbour girl of reference "buddy" as an eleven-year-old in casual clothes, arms relaxed, a confident friendly grin.
CELLS 5, 6, 7: the son at the same three ages in the same pose with the same microphone.
CELL 8: the neighbour boy of reference "buddy" as an eleven-year-old in casual clothes, a confident friendly grin.
```

## 3. `cover` · 세로 표지 (1080×1920)

휴대폰 첫 화면과, 나중에 앱 장터에 낼 때의 소개 그림에 쓴다. 장면은 지금 표지 [title](../../../game/assets/title.webp)과 같다. 벚꽃 핀 오르막길에서 부모가 뒤에서 아이의 책가방 끈을 바로잡아 준다. 얼굴은 안 보인다.

```text
A single vertical 9:16 pixel-art scene, same hand, palette and moment as reference "title": spring morning, a steep neighbourhood road lined with cherry trees going up to a hill with a university building far away in the haze, city apartments and a tower on the skyline. In the lower half, seen from behind at chest height, a parent's two hands straighten the strap of a child's dark navy backpack with a small gold star keychain. The child wears a mint hoodie with the hood up so that hair and gender are not visible. A few other children with parents walk uphill in the distance.
COMPOSITION: the top 30 percent is calm sky with soft clouds and a few petals, kept simple because the logo goes there. The bottom 18 percent is plain dark road and shadow, kept simple because buttons go there. The hands and the backpack sit between 45 and 78 percent of the height, centred. No text anywhere.
```

## 4. `uniformshop` · 교복 가게 (1672×941)

초6 2월, 중학교 교복을 맞추는 날. 게임이 아이와 부모를 좌우 아래에 얹는다.

```text
A single full-bleed 16:9 pixel-art interior, same style as reference "places": a small Korean school-uniform shop on a winter afternoon. Rails of plain navy blazers, grey trousers and skirts on hangers along both walls, folded white shirts on shelves, a tall standing mirror a little right of centre, a wooden step stool in front of it, a yellow tape measure and pin cushion on a sewing table at the back, a window with pale winter light. No people, no text, no school crests. Keep the lower left and lower right corners simple.
```

## 5, 6. `grow-girl`, `grow-boy` · 해마다 크는 아이 (4×2, 온몸)

한 학년이 끝나는 2월에 작년과 올해를 나란히 세운다. 앨범과 졸업 그림에도 여덟 해를 한 줄로 늘어놓는다.

| 칸 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 학년 | 초5 | 초6 | 중1 | 중2 | 중3 | 고1 | 고2 | 고3 |
| 칸 높이에 견준 키 | 56% | 59% | 62% | 66% | 69% | 72% | 74% | 75% |
| 옷 | 후드 | 졸업식 외투 | 큰 교복 | 몸에 맞는 교복 | 소매 짧은 교복 | 고교 교복 | 고교 교복에 가디건 | 까만 패딩 |

```text
SHEET: 4 columns x 2 rows, 8 separate full-body figures of the SAME child on eight consecutive birthdays, transparent background, standing still, three-quarter view facing right, arms relaxed, about 3 heads tall, same chunky pixel size as reference "mini-girl1" / "mini-boy1". All feet stand on the same line, about 20 px above the bottom of the cell. Heights as given in the table, so the child visibly grows from cell to cell. Hair, hairpin or glasses follow the reference sheets for each age.
1 grade 5: hoodie and backpack, big open smile. 2 grade 6: graduation-day coat, holding a small bouquet. 3 first year of middle school: a new uniform clearly one size too big, sleeves over the knuckles. 4 second year: the uniform fits, bored look, hands in pockets. 5 third year: the uniform has become short at the wrists, slight smile. 6 first year of high school: new uniform, nervous straight back. 7 second year: uniform with a cardigan, earphones around the neck, tired. 8 third year: black long padded coat, calm adult-like look.
```

## 7. `troubles` · 큰일이 시작되는 날 (4×2, 세로 장면)

몇 달을 끄는 큰일이 시작되면 휴대폰에서는 그림이 화면을 꽉 채우고 그 일의 이름이 크게 찍힌다. 자주 오는 여덟 가지다. **폭력이나 다친 몸을 보여 주지 않는다. 물건과 뒷모습으로만 그린다.** 글자는 가운데보다 조금 아래에 놓이므로 아래 40%는 어둡고 단순하게 둔다.

| 칸 | 큰일 | 장면 |
| ---: | --- | --- |
| 1 | 단톡방 따돌림 | 불 꺼진 방, 이불 밖으로 나온 손과 말풍선이 쏟아지는 휴대폰 |
| 2 | 절교 | 하굣길 갈림길에서 서로 다른 쪽으로 걸어가는 두 책가방 |
| 3 | 새벽까지 하는 폰 | 문틈으로 새어 나오는 파란 불빛과 새벽 시계 |
| 4 | 학교 안 가는 아침 | 현관에 그대로 놓인 운동화와 책가방, 아침 햇빛 |
| 5 | 말 안 한 빚 | 식탁 위에 뜯긴 독촉장 봉투와 꺼 놓은 휴대폰, 밤 |
| 6 | 내 재검사 | 병원 복도 긴 의자에 혼자 앉은 어른의 뒷모습 |
| 7 | 우리 애가 의심받는다 | 텅 빈 교실, 쏟아진 필통과 열린 사물함 하나 |
| 8 | 못 받은 돈 | 편의점 앞 플라스틱 탁자, 빈 지갑과 식은 컵라면 두 개 |

```text
SHEET: 4 columns x 2 rows of full-bleed vertical 9:16 pixel-art scenes, no gaps between cells, same style and pixel size as reference "moments4". Quiet, uneasy mood; one clear object in the upper 60 percent, dark and simple lower 40 percent. No faces, no blood, no injuries, no fighting, no readable text (message bubbles, papers and labels are blank shapes).
1 a dark bedroom, a hand sticking out of a blanket, a phone on the pillow with a flood of blank message bubbles lighting the ceiling. 2 a fork in an alley after school at sunset, two children with backpacks seen from behind walking away in different directions. 3 a bedroom door slightly open at dawn with blue phone light spilling into the hallway, a wall clock without numerals. 4 an apartment entrance in morning light, small sneakers and a school backpack left untouched. 5 a kitchen table at night, torn-open envelopes, a phone lying face down, one lamp. 6 a long hospital corridor, an adult seen from behind alone on a bench, holding a coat. 7 an empty classroom, a spilled pencil case on one desk, one locker standing open. 8 a plastic table in front of a convenience store at night, an empty wallet and two cold cup noodles.
```
