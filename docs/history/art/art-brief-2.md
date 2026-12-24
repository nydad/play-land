> 옛 기록이다. 지금 쓰는 요청서는 [docs/art-request.md](../../art-request.md) 하나다.

# K-입시 두 번째 이미지 제작 요청서

> **다 받았다.** 11장 91칸이 모두 도착해 게임에 들어갔다(2026-12-22). 남은 부탁은 [세 번째 요청서](art-brief-3.md)의 두 장뿐이다.

첫 요청서의 36장은 모두 받아 게임에 넣었다. 이 문서는 그 그림을 넣고 게임을 끝까지 돌려 보며 **아직 빌려 쓰는 자리**만 모은 것이다. 없어도 게임은 돌아간다. 다만 고깃집 이야기가 분식집에서 벌어지고, 여덟 해 동안 담임 얼굴이 같다.

- 시작할 브랜치: `claude/beautiful-fermat-9mgjxw`
- 작업 폴더: `k-ipsi/assets/`
- 납품물: 아래 이름의 `.webp` 11장. **전부 만들지 않아도 된다. 위에서부터 만든다**
- 그림체, 인물 설정, 규격, 공통 프롬프트, 확인 방법은 [첫 요청서](art-brief.md)의 2, 3, 7장과 같다. 그 세 장을 먼저 읽는다
- 이미 있는 그림은 덮어쓰지 않는다. 게임 코드도 고치지 않는다
- 검사와 등록: `python3 k-ipsi/tools/art_check.py --only 이름 --preview 미리보기.png`, 통과하면 `--register`, 끝나면 `--slim`

어느 그림을 어느 이야기에 쓸지는 게임에 미리 이어 두었다. **파일 이름과 칸의 차례를 지켜 `--register`까지 하면 11장 모두 바로 화면에 나온다.** 한 장만 먼저 와도 그 한 장부터 쓴다. 게임 코드는 고치지 않아도 된다.

| 순서 | 파일 | 종류 | 지금은 |
| ---: | --- | --- | --- |
| 1 | `teachers` | 인물 | 초5부터 고3까지 담임이 두 사람뿐이다 |
| 2 | `house` | 장소 | 집 이야기가 거실 두 장과 부엌 한 장에서 되풀이된다 |
| 3 | `places` | 장소 | 고깃집, 국밥집, 햄버거 가게가 모두 분식집이고, 낮의 상가가 밤 학원가로 나온다 |
| 4 | `mini-girl4` `mini-boy4` | 온몸 | 재수생만 온몸 그림이 없어 바깥에서도 가슴 위로만 나온다 |
| 5 | `moments4` | 장면 | 차 뒷자리에서 잠든 아이, 데리러 가서 기다리는 부모가 없다 |
| 6 | `mini-parents2` | 온몸 | 돌아다니는 부모가 늘 젊은 얼굴에 출근 차림이다 |
| 7 | `momdad5` | 인물 | 슬피 우는 얼굴과 회사에서 전화하는 얼굴이 없다 |
| 8 | `crush` | 인물 | 아이가 좋아하는 그 애가 활짝 웃는 얼굴 하나뿐이다 |
| 9 | `buddy3` | 인물 | 단짝에게 걱정하는 얼굴이 없다 |
| 10 | `people3` | 인물 | 세탁소 사장님은 분식집 사장님 얼굴이고, 집주인과 큰고모는 그림자다 |

## 1. `teachers` · 담임 여덟 명 (4×2)

해마다 담임이 바뀐다. 여덟 명이 한눈에 다른 사람으로 보여야 한다. 모두 평범한 한국 학교 선생님이고, 빈 목걸이 명찰을 걸었다. 표정은 상담하러 온 부모를 맞는 옅은 미소다.

| | 1열 | 2열 | 3열 | 4열 |
| --- | --- | --- | --- | --- |
| 1행 | 20대 여자, 짧은 단발, 노란 카디건 | 50대 남자, 희끗한 옆머리, 돋보기, 초록 조끼 | 40대 여자, 묶은 머리, 체육복 윗도리, 호루라기 | 30대 남자, 곱슬머리, 청색 셔츠, 걷은 소매 |
| 2행 | 50대 여자, 짧은 파마, 자주색 스웨터 | 30대 여자, 긴 생머리, 검은 뿔테, 회색 재킷 | 40대 남자, 짧은 머리, 턱수염 자국, 남색 집업 | 60대 남자, 은발, 갈색 재킷, 넥타이 |

```text
SHEET: 4 columns x 2 rows bust portraits of eight clearly different ordinary Korean school teachers, same framing rules and drawing style as the other portrait sheets, transparent background. Every teacher wears a blank name tag on a lanyard and a small welcoming smile.
ROW 1: woman in her 20s, short bob, yellow cardigan; man in his 50s, greying temples, reading glasses, green knit vest; woman in her 40s, hair tied back, track jacket, whistle; man in his 30s, curly hair, blue shirt with rolled sleeves.
ROW 2: woman in her 50s, short perm, plum sweater; woman in her 30s, long straight hair, black horn-rimmed glasses, grey jacket; man in his 40s, cropped hair, light stubble, navy zip-up; man in his 60s, silver hair, brown jacket and tie.
```

## 2. `house` · 우리 집 아홉 자리 (3×3)

지금 거실(`daily` 1번)과 부엌(`dream` 4번)과 **같은 집, 같은 가구**다. 철과 시간과 방만 달라진다. 책가방, 옷, 사진처럼 아이의 나이나 성별을 알려 주는 물건은 넣지 않는다.

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art locations inside the SAME Korean apartment as reference "daily" cell 1 (beige sofa left, dining table right, big balcony window) and "dream" cell 4 (kitchen). No people, no letters, no gaps, simple areas in the lower left and lower right corners.
1 living room on a clear spring day, cherry blossom outside. 2 living room on a clear autumn day, red and yellow trees outside, folded blanket on the sofa. 3 living room on a cold bright winter day, bare trees and a little snow on the railing, electric floor mat. 4 living room late at night, only a floor lamp on, dark window with a few lit apartments. 5 kitchen early in the morning, pale light, toast and a rice cooker with steam. 6 kitchen in the early evening while cooking, pot on the stove, chopping board, orange light. 7 laundry balcony on a sunny day, drying rack with plain towels, plant pots. 8 bathroom sink in the morning, three toothbrushes in a cup, mirror with a little steam. 9 parents' bedroom at night, double bed, one bedside lamp, phone face down on the nightstand.
```

## 3. `places` · 빌려 쓰던 바깥 아홉 곳 (3×3)

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art locations in an ordinary Korean city neighbourhood, eye level, no gaps, no letters (signs are blank coloured shapes), empty of people unless stated, simple areas in the lower left and lower right corners.
1 neighbourhood bus stop at noon, bench, glass shelter, small green community bus arriving, apartment blocks behind, no seasonal clues. 2 daytime shopping street with an optician, a dentist upstairs and a school-uniform shop, blank signboards. 3 family barbecue restaurant in the evening, round table with a charcoal grill, smoke hood, side dishes, light smoke. 4 plain Korean soup restaurant at lunchtime, wooden tables, steaming earthenware bowls, water jug. 5 fast-food burger restaurant in the afternoon, two trays, window seat facing the street. 6 inside a city bus at night, hanging straps, empty blue seats, city lights through the window. 7 underground apartment car park, one parked family car, fluorescent lights. 8 apartment recycling area in the evening, sorted bins, folded cardboard boxes, street lamp. 9 small neighbourhood gym, treadmills facing a window, dumbbell rack.
```

## 4. `mini-girl4` `mini-boy4` · 재수생 온몸 (4×2)

칸 구성은 첫 요청서 4-3의 표와 **똑같다**. 옷만 다르다. 스무 살이고, 교복이 아니다.

- 딸: 회색 맨투맨, 연보라 후드 집업, 청바지, 운동화, 검은 배낭
- 아들: 회색 맨투맨, 짙은 초록 후드 집업, 검은 바지, 운동화, 검은 배낭

얼굴과 머리는 `home`의 4열과 같다. 가방은 걷는 두 칸에만 멘다. 두 팔을 든 칸도 들뜬 얼굴보다 안도하는 얼굴이 좋다.

## 5. `moments4` · 얼굴 없는 장면 아홉 개 (3×3)

얼굴을 보여 주지 않는다. 모자, 후드, 목도리로 성별을 가린다. 규칙은 첫 요청서 4-6과 같다.

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art story illustrations, no gaps, no letters. Never show a face; hide hair with hoods, hats or scarves so gender cannot be told; blank screens and blank paper.
1 back seat of a family car on a night drive, a teenager in a hood asleep against the window, seat belt on, passing street lights, seen from behind the front seats. 2 view from the back seat at a parent waiting upright in the driver's seat outside a cram-school building at night, hands on the wheel, clear windscreen. 3 top view of a kitchen table with an opened envelope, a report card with blank rows, a calculator, two mugs. 4 hand holding a phone at a breakfast table in daylight, screen full of stacked empty chat bubbles, no window. 5 winter beach, three people in long padded coats from behind, the one in the middle as tall as the adults. 6 summer beach at midday, the same three from behind in light clothes and hats, shoes in hand. 7 dormitory entrance, two adults and a young person with a suitcase saying goodbye, all seen from behind. 8 a school desk seen from above, a folded note being passed between two hands. 9 rooftop water tank and sunset over apartment blocks, two people sitting side by side, seen from far behind.
```

## 6. `mini-parents2` · 집에 있는 부모 (4×2)

첫 요청서 4-4와 같은 규격이다. **중년**의 얼굴(`momdad1`의 2열과 4열)에 집 옷이다.

1행 엄마(흰머리가 조금 섞인 묶은 머리, 회색 가디건, 편한 바지, 슬리퍼), 2행 아빠(옅은 흰머리, 안경, 남색 티셔츠, 운동복 바지, 슬리퍼). 열은 걷기 A, 걷기 B, 앉아서 휴대폰 보기, 소파에 앉아 졸기.

## 7. `momdad5` · 부모의 얼굴 (4×2)

열은 `momdad1`과 같다(엄마 젊음, 엄마 중년, 아빠 젊음, 아빠 중년).

- 1행 슬피 욺: 입을 꾹 다물고 눈물이 흐름. 웃지 않는다. 옷은 `family`와 같다
- 2행 회사에서 전화: 출근 차림(엄마 베이지 재킷, 아빠 회색 재킷과 넥타이), 휴대폰을 귀에 대고 목소리를 낮춘 얼굴

## 8. `crush` · 아이가 좋아하는 그 애 (4×2)

`family` 7번, 8번과 **같은 사람**이다. 1행은 딸이 좋아하는 남학생, 2행은 아들이 좋아하는 여학생. 열은 수줍게 웃음, 어색해서 시선을 피함, 서운함, 중학생 시절의 옅은 미소. 고등학생은 남색 재킷 교복, 중학생은 베이지 조끼 교복.

## 9. `buddy3` · 걱정하는 단짝 (4×2)

`buddy`와 같은 사람, 같은 나이, 같은 옷이고 얼굴만 다르다. 눈썹 안쪽이 올라가고 입을 다문, 친구를 걱정하는 얼굴이다.

## 10. `people3` · 자주 만나는 동네 사람 (4×2)

| | 1열 | 2열 | 3열 | 4열 |
| --- | --- | --- | --- | --- |
| 1행 | 세탁소 사장님. 60대 남자, 줄자를 목에 걸고 체크 셔츠 | 큰고모. 60대 여자, 큰 귀걸이, 화려한 블라우스, 참견하는 웃음 | 집주인. 50대 남자, 폴로 셔츠, 미안한 척하는 얼굴 | 아파트 경비원. 60대 남자, 회색 제복과 모자, 사람 좋은 웃음 |
| 2행 | 학원 선생님. 30대 남자, 빈 명찰, 활짝 웃음 | 같은 선생님, 난처한 얼굴 | 스터디카페 사장님. 30대 여자, 앞치마, 헤드폰을 목에 걺 | 지구대 경찰관. 40대 남자, 남색 제복(글자와 문장 없음), 부드러운 얼굴 |
