> 옛 기록이다. 지금 쓰는 요청서는 [docs/art-request.md](../../art-request.md) 하나다.

# K-입시 이미지 제작 요청서

> **2026-12-22 받음. 36장 모두 받아 검사를 통과했고, 게임에 들어가 있다.** 아래는 그때 보낸 요청서 그대로다.
> 받은 그림은 `python3 k-ipsi/tools/art_check.py --slim` 으로 한 번 다시 저장했다(17.2MB → 10.6MB). 품질 85, 투명도는 그대로, 종류마다 정한 크기(인물 300KB, 온몸 160KB, 아이콘 240KB, 장소 400KB, 표지 300KB)를 넘는 것만 줄인다.
> 그림을 새로 받거나 고치면 검사와 등록 다음에 `--slim` 을 돌린다. 줄인 그림에는 표시가 남아, 몇 번을 돌려도 한 장에 한 번만 줄인다.

이미지를 만드는 에이전트(Codex)에게 그대로 넘기는 문서다. 이 문서와 저장소만 있으면 작업할 수 있게 썼다.

- 시작할 브랜치: `claude/beautiful-fermat-9mgjxw`. 새 게임 코드와 검사 도구가 아직 이 브랜치에만 있다. 여기서 새 브랜치를 만들어 그림을 올린다
- 작업 폴더: `k-ipsi/assets/`
- 납품물: 아래 이름의 `.webp` 파일 36장. **전부 만들지 않아도 된다. 바로 아래 표의 12장이 먼저다**
- 검사: `python3 k-ipsi/tools/art_check.py --preview 미리보기.png` (Pillow 필요)
- 등록: `python3 k-ipsi/tools/art_check.py --register`
- **게임 코드는 고치지 않는다.** 검사를 통과한 그림을 등록하면 게임이 알아서 쓰고, 아직 없는 그림은 지금 그림으로 대신한다. 그래서 한 장씩 따로 들어와도 된다.

## 먼저 만들 12장

새로 만든 게임을 여덟 번 끝까지 돌려, 그림 파일마다 한 판에 몇 번 나오는지 셌다. 많이 나오는 것부터 만든다. 어느 줄에서 멈춰도 그때까지 만든 그림은 그대로 쓰인다.

| 순서 | 파일 | 장수 | 한 판에 나오는 횟수 | 설명 |
| ---: | --- | ---: | --- | --- |
| 1 | `daily` | 1 | 434번 | 집과 동네 9곳. 배경 열 번 가운데 네 번이 이 한 장에서 나온다 |
| 2 | `mini-girl1~3` `mini-boy1~3` | 6 | 432번 | 움직이는 아이. 딸이나 아들 한 명 몫의 세 장을 합친 횟수다 |
| 3 | `home` | 1 | 193번 | 집 옷을 입은 아이. 지금은 새벽에도 교복이다 |
| 4 | `moments` | 1 | 164번 | 얼굴 없는 큰 장면 9개. 수능 날 새벽과 합격 발표가 여기 있다 |
| 5 | `momdad2` `momdad1` | 2 | 102번 | 부모의 표정. 모두 멈춰서 고르는 장면이다 |
| 6 | `title` | 1 | 켤 때마다 | 시작 화면 |

그다음 순서는 이렇다.

- **이어서 10장:** `rooms`(95번) · `cards`(계절마다) · `regions`(동네를 고를 때) · `icons`(모든 화면) · `mini-parents`(82번) · `giggle`(80번) · `buddy`(73번) · `proud`(63번) · `people1`(46번) · `uneasy`(30번)
- **여유가 있으면 8장:** `homefocus`(45번) · `outing`(32번) · `moments2`(22번) · `startled`(20번) · `sleepy`(20번) · `campus`(15번) · `sulky`(14번) · `momdad3`(9번)
- **맨 나중 6장:** `moments3` · `momdad4` · `people2` · `buddy2` · `grown` · `works`

칸 구성과 프롬프트는 4~6장에 있다. 파일 이름으로 찾으면 된다.

## 1. 어떤 게임이고, 왜 그림이 더 필요한가

플레이어는 한국의 맞벌이 학부모다. 초등학교 5학년 봄부터 고3(또는 재수)까지 아이를 키운다. 프린세스 메이커의 한국 입시판이라고 생각하면 된다.

진행 방식이 이번에 바뀌었다. 예전에는 매달 과목과 학원을 표에서 골랐다. 이제는 계절마다 큰 방향만 정하면 날짜가 저절로 흐르고, 화면 속 아이가 학교와 학원, 집을 오가며 하루를 산다. “지호가 학원에서 꾸벅꾸벅 졸았습니다” 같은 일이 이어지다가, 큰일이 생기면 멈추고 사람이 찾아와 말을 건다. 그때 선택한다.

그래서 필요한 그림은 세 가지다.

1. **돌아다니는 아이** — 날짜가 흐르는 동안 화면에서 움직이는 작은 전신 그림. 지금은 가슴 위 그림만 있다.
2. **말 거는 사람의 표정과 옷** — 부모 얼굴은 웃음과 언짢음 둘뿐이고, 중·고등학생은 집에서도 새벽에도 교복이다. 할머니, 학원 상담실장, 같은 성별의 친구는 그림이 아예 없다.
3. **일이 벌어지는 장소와 장면** — 초5부터 중3까지의 사건 56개를 게임 화면으로 합성해 봤더니 글과 그림이 맞는 것이 5개뿐이었다. 점심 방송은 피아노가 놓인 공연장에서, 마을버스 이야기는 지하철에서, 수능 전날 밤은 벚꽃 핀 한낮 부엌에서 벌어진다.

## 2. 그림체

지금 있는 그림 11장과 **같은 사람이 그린 것처럼** 보여야 한다. 새 그림을 만들 때마다 아래 참조 그림을 함께 넣는다.

| 무엇을 만들 때 | 참조 그림 |
| --- | --- |
| 아이 | [kids](../../../game/assets/kids.webp), [quiet](../../../game/assets/quiet.webp), [focus](../../../game/assets/focus.webp), [phone](../../../game/assets/phone.webp) |
| 부모와 주변 사람 | [family](../../../game/assets/family.webp), [years](../../../game/assets/years.webp) |
| 장소와 장면 | [town](../../../game/assets/town.webp), [after](../../../game/assets/after.webp), [dream](../../../game/assets/dream.webp), [season](../../../game/assets/season.webp) |

공통 프롬프트. 아래 모든 프롬프트 앞에 붙인다.

```text
STYLE: detailed 16-bit era pixel art for a Korean family life-sim game, drawn by the same hand as the attached reference sheets. Clearly visible square pixels (one art pixel is about 3 px at sheet size), dark plum outline (#20121c to #3a2830), warm key light from the upper left, copper highlights in brown-black hair, skin base #fcc195, rich saturated colour, soft cel shading with very little dithering. Contemporary South Korea. No text, no letters, no numbers, no logos, no watermark, no speech bubbles with writing, no border lines between cells.
```

### 인물 설정

새 표정과 옷에서도 머리 모양, 안경, 소품은 바뀌지 않는다.

| 인물 | 변하지 않는 것 | 나이별 모습 |
| --- | --- | --- |
| 딸 | 노란 별 머리핀(화면에서 왼쪽 관자놀이), 짙은 갈색 머리와 앞머리, 안경 없음 | 초5–6 어깨 길이 머리 · 중 높은 포니테일 · 고와 스무 살 긴 생머리 |
| 아들 | 살짝 헝클어진 짧은 짙은 갈색 머리 | 초5–6 안경 없음 · 중부터 얇고 동그란 테 안경 · 고와 스무 살 앞머리를 가른 머리에 같은 안경 |
| 엄마 | 진주 귀걸이 | 젊음: 어깨까지 오는 굵은 웨이브, 적갈색 카디건, 크림색 터틀넥 · 중년: 짧은 웨이브에 흰머리 한 가닥, 붉은 얇은 테 안경, 주황 카디건, 크림색 블라우스 |
| 아빠 | 짙은 눈썹, 웨이브 진 짧은 머리 | 젊음: 청록 셔츠에 흰 티 · 중년: 흰머리 한 가닥, 동그란 얇은 테 안경, 남색 카디건, 체크 셔츠 |

학생은 평범한 교복과 생활복 차림으로 그린다. 몸매를 강조하거나 노출이 있는 옷은 쓰지 않는다. 실존 인물을 닮게 그리지 않는다.

## 3. 규격

| 종류 | 칸 | 크기 | 배경 | 꼭 지킬 것 |
| --- | --- | --- | --- | --- |
| 인물(가슴 위) | 가로 4 × 세로 2 | 1774×887 | 투명(RGBA) | 화면 오른쪽을 보는 반측면. 몸통이 칸 바닥에 닿는다. 머리 위로 8px 이상 비운다. 옆 칸을 침범하지 않는다 |
| 움직이는 아이(전신) | 4 × 2 | 1774×887 | 투명(RGBA) | 2.5등신. 오른쪽을 본다. 여덟 칸의 발 높이가 같다. 발은 칸 바닥에서 약 20px 위, 키는 칸 높이의 70% 안팎 |
| 장소·장면 | 3 × 3 | 1672×941 | 꽉 찬 그림(RGB) | 칸 사이에 선이나 여백 없음. 칸마다 16:9 |
| 아이콘 | 8 × 4 | 1536×768 | 투명(RGBA) | 칸 가운데에 하나씩. 24px로 줄여도 알아볼 수 있는 굵은 형태 |
| 단독 그림 | 1 | 1672×941 | 꽉 찬 그림(RGB) | |

- 파일은 `.webp`. 인물 500KB, 장소 800KB 안팎을 넘지 않게 한다.
- 투명 배경을 바로 못 만들면 `#FF00FF` 단색 배경으로 뽑아 지운다. 외곽선에 분홍색이 남지 않게 한다.
- 크기를 바꿀 때는 최근접 방식(nearest neighbour)을 쓴다. 흐릿하게 보간하면 도트가 뭉개진다.
- **글자를 넣지 않는다.** 간판, 칠판, 시험지, 휴대폰 화면은 빈 면이나 읽을 수 없는 무늬로 둔다. 글자는 게임이 얹는다.
- 장소 그림에서 화면 **왼쪽 아래와 오른쪽 아래**는 인물이 가린다. 중요한 물건은 가운데와 위쪽에 둔다.
- 사람이 나오는 장면은 뒷모습, 손, 그림자로만 구성한다. 후드, 모자, 목도리로 머리 모양을 가려 성별이 드러나지 않게 한다. 딸과 아들, 엄마와 아빠 조합 네 가지에 한 장으로 쓰기 위해서다.

## 4. 새 진행 방식에 바로 쓰는 그림 25장

만드는 순서는 맨 앞의 표를 따른다. 여기서는 종류끼리 묶어 적었다.

### 4-1. `icons` · 아이콘 32개

수치가 누구의 무엇인지, 선택하면 무엇이 오르고 내리는지 보여 준다. 화면 어디에나 나온다.

| 줄 | 왼쪽부터 |
| --- | --- |
| 1 상태 | 의욕(불꽃) · 피로(감긴 눈) · 스트레스(먹구름) · 성실함(체크한 공책) · 믿음(맞잡은 두 손) · 체력(배터리) · 예민함(김이 나는 주전자) · 부부 사이(머그잔 두 개) |
| 2 과목과 살림 | 국어(펼친 책) · 수학(삼각자와 각도기) · 영어(지구본과 말풍선) · 사회(접힌 지도) · 과학(플라스크) · 표현(붓과 마이크) · 돈(통장과 동전) · 시간(손목시계) |
| 3 도착 알림 | 초인종 · 울리는 전화기 · 말풍선이 뜬 휴대폰 · 접힌 가정통신문 · 두드리는 방문 · 동그라미 친 달력 · 월급봉투 · 학원 봉투 |
| 4 조작 | 재생 · 빨리 재생 · 일시정지 · 나침반(방향 정하기) · 펼친 손바닥(끼어들기) · 사진첩 · 책갈피 · 톱니바퀴 |

```text
SHEET: icon sheet, 8 columns x 4 rows, 32 separate pixel-art icons, each centred in its own equal square cell, transparent background, thick dark plum outline, bold simple silhouette readable at 24 px, warm palette of cream, orange, navy, mint and coral.
ROW 1: flame; closed sleepy eye with a small star; dark rain cloud; open notebook with a check mark shape; two hands clasped; battery half full; steaming kettle; two mugs touching.
ROW 2: open book; set square and protractor; globe with an empty speech bubble; folded map; round flask with green liquid; paintbrush crossed with a microphone; bankbook with coins; wristwatch.
ROW 3: doorbell button; ringing telephone; smartphone with an empty speech bubble; folded paper notice; closed door with knock lines; desk calendar with a red circle; brown pay envelope; blue envelope with a pencil shape.
ROW 4: play triangle; double fast-forward triangles; pause bars; compass; open raised palm; photo album; ribbon bookmark; gear.
```

### 4-2. `cards` · 방향을 정하는 카드 9장

계절이 바뀔 때 고르는 카드의 그림이다. 카드 이름은 게임이 얹는다. 얼굴이 나오지 않는다.

| 칸 | 카드 | 그림 |
| --- | --- | --- |
| 1 | 공부에 집중한다 | 밤, 스탠드 불빛 아래 문제집 탑과 연필 쥔 손 |
| 2 | 골고루 챙긴다 | 식탁 위에 나란히 놓인 문제집, 축구공, 도시락, 빈 주간표 |
| 3 | 좋아하는 걸 밀어 준다 | 햇빛 드는 방바닥에 펼쳐진 그림 도구와 카메라, 만들다 만 로봇, 그 위의 두 손 |
| 4 | 쉬엄쉬엄 간다 | 소파 끝으로 나온 양말 신은 발 두 쌍, 담요, 만화책, 선풍기 |
| 5 | 돈을 아낀다 | 가계부와 계산기, 돼지 저금통, 도서관에서 빌린 책 |
| 6 | 아이 옆에 있는다 | 책상에 나란히 앉은 어른과 아이의 뒷모습, 깎은 과일 접시 |
| 7 | 돈을 더 번다 | 새벽 식탁 위 노트북과 자판 위의 어른 손, 식은 커피 |
| 8 | 정보를 모은다 | 카페 탁자에 모인 여러 어른의 손과 휴대폰, 글자 없는 안내지 |
| 9 | 나와 배우자를 챙긴다 | 밤 편의점 앞 탁자, 캔 음료 두 개와 마주 앉은 두 사람의 손 |

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art scenes, no gaps. Close, intimate compositions of objects and hands. No faces, no visible hairstyles.
1 night desk, warm lamp, tower of workbooks, a hand gripping a pencil. 2 kitchen table with a workbook, a football, a lunch box and a blank weekly chart side by side. 3 sunny bedroom floor with paints, a small camera, a half-built toy robot and two young hands at work. 4 two pairs of socked feet sticking out over the end of a sofa, blanket, comic book, electric fan. 5 household ledger, calculator, piggy bank, stack of library books. 6 an adult and a child in hoodies seen from behind sitting side by side at a desk, plate of sliced fruit. 7 laptop on a kitchen table before dawn, adult hands on the keyboard, cold coffee, city lights outside. 8 cafe table seen from above with several adults' hands, phones, coffee cups and blank leaflets. 9 plastic table outside a convenience store at night, two cans, two adults' hands across from each other.
```

### 4-3. `mini-girl1` `mini-boy1` `mini-girl2` `mini-boy2` `mini-girl3` `mini-boy3` · 움직이는 아이

날짜가 흐르는 동안 화면에서 가장 오래 보이는 그림이다. 여섯 장 모두 칸 구성이 같다.

| | 1열 | 2열 | 3열 | 4열 |
| --- | --- | --- | --- | --- |
| 1행 | 걷기 A(왼발 앞) | 걷기 B(오른발 앞) | 책상 앞에 앉아 쓰기 | 같은 책상에서 고개를 떨구고 졸기 |
| 2행 | 책상에 엎드려 잠 | 두 팔을 들고 신남 | 바닥에 앉아 휴대폰 보기 | 쪼그려 앉아 풀 죽음 |

| 파일 | 누구 | 옷 |
| --- | --- | --- |
| `mini-girl1` / `mini-boy1` | 초5–6 딸 / 아들 | 연두 후드티 / 빨간 후드티, 책가방 |
| `mini-girl2` / `mini-boy2` | 중학생 딸 / 아들 | 흰 셔츠, 베이지 조끼, 남색 줄무늬 넥타이, 책가방 |
| `mini-girl3` / `mini-boy3` | 고등학생 딸 / 아들 | 남색 재킷 교복에 리본 / 넥타이, 큰 책가방 |

책상과 의자가 나오는 칸은 책상까지 함께 그린다. 책상은 여섯 장 모두 같은 연한 나무 책상이다. 가방은 걷는 두 칸에만 멘다.

```text
SHEET: 4 columns x 2 rows, 8 full-body chibi sprites (about 2.5 heads tall) of the SAME character, transparent background. Facing the viewer's right in side or three-quarter view. All feet or desk legs stand on one common baseline 20 px above the bottom of each cell; the figure is about 70% of the cell height; no part crosses into a neighbouring cell. Identical face, hair, outfit and proportions in every cell.
CHARACTER: (fill in from the table, e.g. "Korean elementary school girl, shoulder-length dark brown hair with bangs, yellow star hairpin, mint green hoodie, jeans, sneakers")
ROW 1: walking, left foot forward, backpack on; walking, right foot forward, backpack on; sitting at a light wooden desk writing with a pencil; at the same desk nodding off, head drooping, pencil slipping.
ROW 2: fast asleep face down on the same desk; jumping with both arms raised, delighted; sitting on the floor with knees up looking at a smartphone; crouching and hugging knees, downcast.
```

### 4-4. `mini-parents` · 움직이는 부모

1행 엄마, 2행 아빠. 열은 퇴근길 걷기 A, 걷기 B, 서서 통화하며 난처하게 웃기, 소파에 앉아 졸기. 옷은 회사원 차림(엄마는 베이지 재킷에 어깨 가방, 아빠는 회색 재킷에 서류 가방). 규격은 4-3과 같다.

```text
SHEET: 4 columns x 2 rows, full-body chibi sprites, same rules as the child sprite sheets, transparent background. ROW 1 the mother (wavy dark hair to the shoulders, pearl earrings, beige office jacket, shoulder bag), ROW 2 the father (short wavy dark hair, thick eyebrows, grey office jacket, briefcase). COLUMNS: walking home, left foot forward; walking home, right foot forward; standing and talking on a phone with an awkward polite smile; slumped asleep on a small beige sofa, still in office clothes.
```

### 4-5. `daily` · 집과 동네 9곳

매달 나오는 장소다.

| 칸 | 장소 | 그림 | 지금은 |
| --- | --- | --- | --- |
| 1 | 낮의 거실 | `town` 1번과 같은 집, 같은 가구. 창밖은 초여름부터 가을까지 어울리는 맑은 낮과 초록 나무. 선풍기 한 대. 의자의 책가방은 남색 | 거실 그림이 벚꽃과 눈뿐이라 1년 중 7개월을 부엌으로 바꿔 보여 준다 |
| 2 | 밤의 부엌 식탁 | `dream` 4번과 같은 부엌의 밤. 식탁 위 주황 등 하나. 창밖은 불 켜진 아파트. 계절을 알 수 있는 것은 없음. 물컵 두 개, 봉투 몇 장 | 부부의 대화가 모두 벚꽃 핀 한낮 부엌에서 벌어진다 |
| 3 | 현관 | 집 안에서 현관문을 본 모습. 센서등, 반쯤 열린 문, 어른 구두 두 켤레와 운동화 한 켤레, 젖은 우산 | 귀가와 방문 장면이 없다 |
| 4 | 낮의 아이 방 | 주말 오후. 남색과 크림색 줄무늬 침구, 농구공, 블록 상자, 노트북과 문제집. 딸과 아들 모두에게 어울리게 | 밤 한 장뿐이고 연보라 침구에 토끼 인형이다 |
| 5 | 동네 학원 교실 | 상가 건물 3층의 작은 교실. 붙어 있는 책상 열두 개, 흰 칠판, 형광등, 창밖은 저녁 상가 불빛 | 학원 수업이 비 오는 길거리에서 나온다 |
| 6 | 학원 상담 데스크 | 밝은 상담 창구와 의자 두 개, 벽면 가득한 빈 성적표 액자, 안내지 꽂이, 정수기 | 없음 |
| 7 | 비 오는 밤 학원 앞 | 밤 10시. 비상등을 켜고 줄지어 선 승용차와 노란 셔틀버스, 우산 쓴 학생들의 작은 뒷모습 | 학원가 거리 한 장으로 대신한다 |
| 8 | 칸막이 자습실 | 밤의 스터디카페. 칸막이 책상과 개인 조명, 담요가 걸린 의자, 멀리 등만 보이는 학생 두엇 | 사다리가 있는 서양식 서재가 나온다 |
| 9 | 마을버스 정류장 | 해가 막 진 푸른 저녁. 언덕길, 작은 초록 마을버스가 문을 열고 서 있음. 벤치, 가로등, 불 켜진 빵집. 계절을 알리는 것 없음 | 버스 사건에 지하철이 나온다 |

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art locations, no gaps, eye level, empty of people unless stated, simple areas in the lower left and lower right corners of every scene.
1 the SAME Korean apartment living room as reference "town" cell 1 (beige sofa left, dining table right, big balcony window) on a clear green early-summer day, electric fan, navy school bag on a chair. 2 the SAME kitchen as reference "dream" cell 4 at night, one orange pendant lamp over the table, dark window with a few lit apartments, two water glasses and some envelopes, no flowers, no seasonal clues. 3 apartment entrance hall seen from inside, motion-sensor light on, front door half open, shoe cabinet, two pairs of adult shoes, one pair of sneakers, wet umbrella. 4 child's bedroom on a weekend afternoon, navy and cream striped bedding, basketball, box of building blocks, laptop and workbooks on the desk, gender-neutral. 5 small cram-school classroom on an upper floor of a shopping building, twelve tightly packed desks, whiteboard, fluorescent light, evening shop lights outside. 6 bright cram-school reception and consultation desk, two chairs, wall of blank framed certificates, leaflet rack, water dispenser. 7 rainy night street outside a cram-school building, a long queue of parked cars with hazard lights and a yellow shuttle van, small backs of students with umbrellas. 8 study cafe at night with partitioned desks and individual lamps, blanket over one chair, a few students' backs far away. 9 hillside neighbourhood bus stop in blue dusk, small green community bus with its door open, bench, street lamp, lit bakery, no seasonal clues.
```

### 4-6. `moments` · 얼굴 없는 큰 장면 9개

게임에서 가장 중요한 순간이다. 인물 없이 화면 가득 나온다.

| 칸 | 장면 | 그림 | 쓰임 |
| --- | --- | --- | --- |
| 1 | 수능 날 새벽 | 남색에서 주황으로 바뀌는 하늘, 열린 교문으로 걸어 들어가는 긴 검은 패딩 차림의 뒷모습 하나, 도시락 가방. 앞쪽 구석에 배웅하는 장갑 낀 손, 하얀 입김 | 수능 아침, 재수생의 두 번째 수능 |
| 2 | 결과 화면 앞의 손 | 밤 거실 탁자의 노트북, 화면은 밝은 빈칸. 마우스 위에 멈춘 젊은 손과 그 위에 얹은 어른 손, 탁자 모서리를 쥔 다른 어른 손 | 합격, 예비, 불합격 발표 |
| 3 | 닫힌 방문 | 어두운 복도 끝 아이 방문, 문틈으로 새어 나오는 노란 불빛, 문 앞의 과일 접시와 접은 쪽지, 벽에 비친 어른 그림자 | 사춘기, 불합격한 밤, 다툰 뒤 |
| 4 | 졸업식 | 2월의 맑고 찬 낮, 교문으로 걸어가는 세 사람의 뒷모습. 가운데 학생은 코트와 목도리, 노란 꽃다발과 졸업장 통 | 졸업하는 날 |
| 5 | 단톡방 | 저녁 식탁에서 휴대폰을 든 손, 화면에는 빈 말풍선이 줄줄이 쌓여 있음 | 단톡방 소식, 늦은 밤 알림 |
| 6 | 식탁 위의 시험지 | 위에서 본 나무 식탁, 동그라미와 빗금이 섞인 시험지를 양쪽에서 짚은 큰 손과 작은 손 | 성적표, 원서, 시험 범위 |
| 7 | 두 그림자 | 밤 산책길 바닥에 길게 뻗은 두 사람의 그림자, 손끝 사이에 한 뼘 틈, 운동화 두 켤레의 앞코 | 첫 연애, 말없이 걷기, 화해 |
| 8 | 세 사람 몫의 저녁상 | 비스듬히 내려다본 밥상, 밥과 국 세 벌, 김치찌개. 한 자리는 뚜껑이 덮인 채 의자가 비어 있음 | 늦는 날, 화해, 결말 |
| 9 | 냉장고 달력 | 자석으로 붙인 빈 한 달 달력, 빨간 동그라미 하나, 끈에 매단 펜, 접힌 가정통신문 | 새 달과 새 계절의 첫 화면 |

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art story illustrations, no gaps. Never show a face; hide hair with hoods, hats or scarves so gender cannot be told; blank screens and blank paper.
1 dawn on a cold November exam day, sky from deep navy to pale orange, one student in a long black padded coat and hat seen from behind walking through an open school gate with a lunch bag, a gloved adult hand waving in the lower corner, white breath, parked car hazard lights. 2 laptop on a living-room table at night with a bright blank screen seen nearly straight on, a young hand frozen on the mouse, an adult hand resting on it, another adult hand gripping the table edge, tangerine peel, snow outside. 3 dark apartment corridor, closed bedroom door with warm light spilling from under it, a plate of sliced fruit and a folded note on the floor, an adult's faint shadow hesitating on the wall. 4 bright cold February day, three people from behind walking toward a school gate, the student in the middle with coat, scarf, yellow bouquet and diploma tube, half-melted snow. 5 adult hand holding a phone over a dinner table, screen full of stacked empty chat bubbles, blurred night kitchen. 6 top view of a wooden table with a marked test paper full of red circles and slashes, a large hand and a small hand pointing at it from opposite sides. 7 looking down at a night walking path, two long shadows side by side with a small gap between the hands, the toes of two pairs of sneakers at the bottom edge. 8 three place settings of rice and soup with a pot of kimchi stew seen from above at an angle, one seat empty with a lid on the soup bowl, two hands holding spoons. 9 blank monthly calendar held on a refrigerator door by magnets, one red circle, pens on a string, a folded school notice.
```

### 4-7. 아이의 집 옷과 표정 6장

`home` `uneasy` `sulky` `sleepy` `giggle` `homefocus`. 여섯 장 모두 칸 구성이 같다.

| | 1열 | 2열 | 3열 | 4열 |
| --- | --- | --- | --- | --- |
| 1행 딸 | 초5–6 | 중학생 | 고등학생 | 스무 살(재수생) |
| 2행 아들 | 초5–6 | 중학생 | 고등학생 | 스무 살(재수생) |

옷은 여섯 장에서 똑같이 맞춘다. 교복, 넥타이, 리본은 나오지 않는다.

- 딸: 초5–6 연두 후드티 · 중 크림색 맨투맨 · 고 연보라 후드티(`quiet`와 같은 옷) · 스무 살 회색 맨투맨에 연보라 후드 집업
- 아들: 초5–6 빨간 후드티 · 중 하늘색 맨투맨 · 고 짙은 초록 후드티(`quiet`와 같은 옷) · 스무 살 회색 맨투맨에 짙은 초록 후드 집업

| 파일 | 표정과 자세 | 쓰임 |
| --- | --- | --- |
| `home` | 편안하게 옅은 미소 | 집에서 하는 모든 대화 |
| `uneasy` | 할 말이 있어 눈치를 봄. 입술을 살짝 물고 눈만 이쪽을 올려다봄 | “저기, 할 말 있는데” 하고 찾아올 때. **가장 자주 쓴다** |
| `sulky` | 팔짱을 끼고 고개를 돌림. 볼이 부었음 | 약속을 어겼을 때, 비교당했을 때 |
| `sleepy` | 눈이 반쯤 감기고 눈 밑이 거뭇함. 하품을 참음 | 피로가 쌓였을 때 |
| `giggle` | 두 손으로 휴대폰을 들고 입꼬리가 올라감 | 단톡방, 영상, 첫 연애 |
| `homefocus` | 연필을 쥐고 문제집을 봄 | 집 공부, 재수생의 하루 |

```text
SHEET: 4 columns x 2 rows, 8 separate bust portraits, each centred in its own equal cell, transparent background. Three-quarter view facing the viewer's right, cut at mid-chest, torso touching the bottom edge of the cell, at least 8 px of empty space above the hair, nothing crossing into a neighbouring cell. Keep faces, hair and glasses identical to the attached reference sheets; change only clothing and expression.
ROW 1 the daughter (yellow star hairpin): age 11 with shoulder-length hair in a mint hoodie; age 14 with a high ponytail in a cream sweatshirt; age 17 with long straight hair in a lavender hoodie; age 20 with long straight hair in a grey sweatshirt and lavender zip hoodie.
ROW 2 the son: age 11 without glasses in a red hoodie; age 14 with thin round glasses in a sky-blue sweatshirt; age 17 with thin round glasses and parted fringe in a dark green hoodie; age 20 with the same glasses in a grey sweatshirt and dark green zip hoodie.
EXPRESSION for all 8:
  home      -> relaxed soft smile
  uneasy    -> hesitant, lightly biting the lip, eyes glancing up as if about to confess something
  sulky     -> arms crossed, head turned slightly away, puffed cheek, avoiding eye contact
  sleepy    -> half-closed eyes, faint dark circles, stifling a yawn
  giggle    -> holding a phone with both hands, amused grin at the screen
  homefocus -> holding a pencil over an open workbook, concentrating
```

### 4-8. 부모의 표정 3장

`momdad1` `momdad2` `momdad3`. 열은 지금의 `family` 윗줄과 같다. 엄마 젊음, 엄마 중년, 아빠 젊음, 아빠 중년. 옷과 머리도 `family`와 똑같이 둔다.

| 파일 | 1행 | 2행 |
| --- | --- | --- |
| `momdad1` | 귀담아듣기: 입을 다물고 눈썹 안쪽만 살짝 올림. 다정한 걱정. **화난 기색이 없어야 한다** | 지침: 눈이 반쯤 감기고 어깨가 처짐. 한 손으로 뒷목을 짚음 |
| `momdad2` | 난감함: 한쪽 입꼬리만 당겨 웃고 시선은 옆으로 | 울컥함: 눈가에 눈물이 맺힌 채 웃음 |
| `momdad3` | 잔소리: 눈썹이 올라가고 입을 벌려 말하는 중. 무섭기보다 답답해하는 얼굴 | 통화: 휴대폰을 귀에 대고 예의 바르게 웃음 |

지금은 아이가 슬픈 얼굴이면 부모가 자동으로 언짢은 얼굴이 된다. 중년 엄마는 화난 얼굴이라 이별을 위로하는 장면이 혼내는 장면으로 보인다.

```text
SHEET: 4 columns x 2 rows bust portraits, same framing rules as the child sheets, transparent background. COLUMNS keep the exact people and clothes of the top row of reference "family": young mother, middle-aged mother, young father, middle-aged father.
momdad1  ROW 1 listening closely, mouth closed, inner eyebrows slightly raised, gentle concern, no anger at all. ROW 2 exhausted, half-lidded eyes, sagging shoulders, one hand on the back of the neck.
momdad2  ROW 1 awkward one-sided smile, eyes looking sideways. ROW 2 smiling with tears welling in the eyes.
momdad3  ROW 1 nagging, eyebrows up, mouth open mid-sentence, exasperated rather than frightening. ROW 2 phone at the ear, polite public smile.
```

### 4-9. `people1` · 찾아오는 어른 8명

| | 1열 | 2열 | 3열 | 4열 |
| --- | --- | --- | --- | --- |
| 1행 | 할머니, 활짝 웃음. 70대, 짧은 은발 파마, 보라 꽃무늬 카디건 | 같은 할머니, 아픈 걸 숨기며 멋쩍게 웃음 | 학원 상담실장. 40대 여성, 단정한 단발, 회색 재킷, 서류철을 안고 영업용 미소 | 학부모 모임 대표. 40대 여성, 머리 위로 올린 선글라스, 베이지 트렌치코트, 다 안다는 웃음 |
| 2행 | 남자 담임. 30대, 셔츠와 조끼, 빈 목걸이 명찰, 피곤하지만 다정함 | 여자 담임(`family` 6번과 같은 사람), 입을 다문 걱정스러운 얼굴 | 직장 상사. 50대 남성, 느슨한 넥타이, 난처한 부탁을 하려는 얼굴 | 이웃집 아빠. 40대, 야구 모자와 회색 집업, 까칠한 수염, 사람 좋은 웃음 |

```text
SHEET: 4 columns x 2 rows bust portraits of eight ordinary Korean adults, same framing rules as the other portrait sheets, transparent background, same drawing style as reference "family".
ROW 1: grandmother in her 70s, short permed silver hair, purple floral cardigan, beaming; the SAME grandmother hiding pain behind a sheepish smile; cram-school counsellor, woman in her 40s, neat bob, grey jacket, hugging a folder, salesperson's smile; leader of the parents' group, woman in her 40s, sunglasses pushed up on her hair, beige trench coat, knowing smile.
ROW 2: male homeroom teacher in his 30s, shirt and knit vest, blank name tag, tired but kind; the female homeroom teacher from reference "family" (low bun, tortoiseshell glasses, navy jacket), lips closed, worried; male office boss in his 50s, loosened tie, about to ask an awkward favour; neighbour dad in his 40s, baseball cap, grey zip-up, light stubble, good-natured grin.
```

### 4-10. `buddy` · 아이의 단짝

지금은 친구가 항상 체육복을 입은 이성 한 명이라, 단짝과 좋아하는 아이가 구별되지 않는다.

열은 초5–6, 중, 고, 스무 살. 1행은 딸의 단짝(여자, 양갈래에서 단발로 바뀜, 주근깨), 2행은 아들의 단짝(남자, 아주 짧은 스포츠머리, 안경 없음, 볼에 반창고 하나). 중·고는 주인공과 같은 교복. 모두 장난스러운 웃음.

```text
SHEET: 4 columns x 2 rows bust portraits, same framing rules, transparent background. The best friend growing up: ages 11, 14, 17, 20. ROW 1 a girl with freckles, twin tails at 11, then a chin-length bob; casual blue windbreaker at 11, the beige school vest uniform at 14, the navy blazer uniform with red ribbon at 17, cream varsity jacket without letters at 20. ROW 2 a boy with a very short crew cut, no glasses, a small plaster on his cheek; yellow T-shirt at 11, beige vest uniform at 14, navy blazer with red tie at 17, cream varsity jacket without letters at 20. All with a mischievous friendly grin.
```

### 4-11. `campus` · 학교 9곳

| 칸 | 장소 | 그림 |
| --- | --- | --- |
| 1 | 봄 아침의 정문 | `season` 2번과 같은 돌기둥과 철문. 새순, 옅은 하늘, 걸어 들어가는 학생들의 작은 뒷모습 |
| 2 | 학부모 총회 | 낮 교실의 작은 의자에 앉은 부모들의 뒷모습, 앞쪽 빈 화면 |
| 3 | 사물함 복도 | 방과 후, 비스듬한 빛, 사물함 하나만 열려 있음. 조금 쓸쓸하게 |
| 4 | 방송실 겸 동아리실 | 낡은 음향 조절기, 탁상 마이크, 유리창 너머 드럼과 기타. 네온 조명 없음 |
| 5 | 급식실 | 긴 식탁, 앞쪽에 칸 나뉜 은색 식판(밥, 국, 반찬), 배식대의 김 |
| 6 | 보건실 | 흰 침대 두 개, 반쯤 친 연두색 커튼, 책가방이 걸린 의자 |
| 7 | 강당 겸 체육관 | 농구 선이 그려진 나무 바닥, 접이식 의자, 낮은 단상과 연설대. 풍선과 꽃 없음 |
| 8 | 대학 면접장 | 긴 책상과 빈 의자 두 개, 맞은편에 응시자용 의자 하나, 차가운 겨울 아침빛 |
| 9 | 수학여행 버스 안 | 통로에서 본 좌석, 과자 봉지와 겉옷, 창밖은 바다 |

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art school locations in Korea, no gaps, empty of people unless stated, simple lower corners.
1 the SAME stone school gate as reference "season" cell 2 on a March morning, fresh buds, pale sky, small backs of students walking in. 2 daytime classroom during a parents' meeting, parents seen from behind squeezed onto small student chairs, blank projector screen. 3 school corridor after class with grey-blue lockers, slanted light, one locker ajar, slightly lonely. 4 worn school broadcasting room, old mixing desk, two table microphones, headphones, window onto a tiny band room with drums and guitar, plain fluorescent light. 5 school cafeteria, long tables, a divided steel tray with rice, soup and side dishes in front, steam from the serving counter. 6 modest school nurse's room, two white beds, half-drawn light green curtain, school bag on a chair. 7 plain school hall and gym, wooden floor with basketball lines, rows of folding chairs, low stage with a lectern. 8 small university interview room in winter morning light, long desk with two empty chairs, one lone chair facing it. 9 inside a school trip coach seen from the aisle, snack bags and jackets on seats, sea outside the windows.
```

### 4-12. `regions` · 실제 동네 9곳

이사할 동네를 실제 지명으로 보여 준다. 그림만 봐도 어디인지 알 수 있어야 한다. 실제 상호와 단지 이름은 넣지 않는다.

게임에서 살 수 있는 동네는 모두 열한 곳이다. 남은 두 곳, 대전 둔산동과 광주 봉선동은 `moments3`의 8·9번 칸에 있다. 이 두 칸이 없으면 이사 화면에서 두 동네만 다른 그림으로 나온다. `regions`를 만들 때 `moments3`도 함께 만들면 좋다.

| 칸 | 동네 | 그림 |
| --- | --- | --- |
| 1 | 서울 은평구 | 바위 봉우리가 보이는 북한산 자락, 붉은 벽돌 빌라와 낮은 아파트, 작은 마을버스 |
| 2 | 강남 대치동 | 밤 10시 사거리, 불 켜진 학원 건물, 길가에 줄지은 승용차와 노란 셔틀, 뒤로 오래된 대단지 아파트 |
| 3 | 양천구 목동 | 키 큰 가로수가 우거진 아파트 단지 사이 보행로, 자전거 탄 학생의 뒷모습 |
| 4 | 노원구 중계동 | 노란 은행나무가 선 사거리, 학원 간판이 빼곡한 상가, 뒤로 불암산 |
| 5 | 분당 | 탄천 산책로와 징검다리, 버드나무, 뒤로 고층 주상복합 |
| 6 | 안양 평촌 | 반듯한 신도시 대로와 육교, 학원 상가, 저녁노을 |
| 7 | 대구 수성구 | 수성못의 오리배와 못 둘레 산책로, 뒤로 아파트와 산 |
| 8 | 부산 해운대 | 바다와 긴 현수교, 바닷가 초고층 건물, 갈매기 |
| 9 | 경남 남해 | 바다로 내려가는 계단식 논, 작은 포구와 돌담집, 외딴 버스 정류장 |

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art views of real Korean neighbourhoods, no gaps, recognisable by landscape only, no readable signs, no brand names.
1 northwest Seoul under the granite peaks of Bukhansan, red-brick low-rise homes and older apartments, small community bus. 2 Daechi-dong, Gangnam at 10 pm, crossroads packed with lit cram-school buildings, kerb lined with waiting cars and yellow shuttle vans, old large apartment blocks behind. 3 Mok-dong, broad pedestrian path between tall-tree-shaded apartment blocks, a student on a bicycle from behind. 4 Junggye-dong crossroads with golden ginkgo trees, shop buildings dense with blank academy signs, Buramsan mountain behind. 5 Bundang, Tancheon stream path with stepping stones and willows, high-rise towers behind. 6 Pyeongchon new town, wide straight avenue with a pedestrian overpass and academy buildings at sunset. 7 Suseong lake in Daegu with duck boats and a lakeside promenade, apartments and mountains behind. 8 Haeundae, Busan, sea, long suspension bridge and seaside skyscrapers, gulls. 9 Namhae island, terraced rice fields falling to the sea, small harbour, stone walls, a lonely rural bus stop.
```

### 4-13. `title` · 시작 화면

초5 봄 아침, 학교 앞 언덕길. 벚꽃 아래로 여러 부모와 아이가 등교한다. 모두 뒷모습이고, 맨 앞에 아이의 책가방 끈을 고쳐 매 주는 부모의 손이 크게 보인다. 멀리 도시와 산. 화면 위쪽 3분의 1은 하늘로 비운다. 제목이 들어갈 자리다.

```text
Single full-bleed 16:9 pixel-art key visual. Spring morning on a gentle uphill road to a Korean elementary school, cherry blossoms, several parents walking with children, all seen from behind, a mix of girls and boys, mothers and fathers. In the foreground an adult's hands adjust the strap of a child's big school bag; only the bag, shoulders and hands are visible. City skyline and mountains far away in golden light. The top third is open sky with a few petals, left empty for a title. Hopeful, a little nervous mood.
```

## 5. 몰입을 키우는 그림 8장

규격과 공통 프롬프트는 4장과 같다.

### `rooms` · 아이와 함께 자라는 방 (장소 3×3)

같은 방을 같은 각도에서 그린다. 창과 문, 책상 자리는 그대로 두고 물건만 바뀐다.

1 딸 초등(별 모빌, 인형, 낮은 책장) · 2 딸 중등(사진 줄, 화장품 몇 개, 이어폰) · 3 딸 고등(문제집 탑, 빈 메모지로 덮인 벽) · 4 아들 초등(블록, 공룡, 축구공) · 5 아들 중등(게임기, 포스터는 무늬만) · 6 아들 고등(문제집 탑, 스탠드) · 7 수능 전날 밤(정리된 책상, 개어 둔 외투, 신분증 자리) · 8 재수생의 방(새 책 위에 작년 책, 커튼이 반만 열림) · 9 아이가 떠난 방(빈 책상, 벗겨진 매트리스, 창으로 드는 햇빛)

### `outing` · 집 밖 9곳 (장소 3×3)

1 할머니 댁 명절(전 부치는 상, 이불, 오래된 텔레비전) · 2 늦가을 강변(`town` 7번과 같은 자리, 붉은 잎과 억새) · 3 이삿짐 상자가 쌓인 거실(액자를 뗀 자국, 벽의 키 눈금) · 4 병원 응급실(커튼 친 침대, 링거대, 밤) · 5 은행 대출 창구 · 6 PC방(줄지은 모니터, 컵라면) · 7 아파트 엘리베이터(거울, 빈 공고문) · 8 고속철 창가 자리(접이식 탁자 위 삶은 달걀과 음료, 창밖으로 지나가는 논과 산) · 9 과학관 옥상의 별 관측(망원경, 관측 돔, 겨울 별자리)

### `moments2` · 얼굴 없는 장면 9개 (장소 3×3)

1 차 뒷자리에서 후드를 덮고 잠든 아이, 손에 쥔 연필 · 2 학원 앞 운전석에서 고개를 숙이고 조는 부모의 뒷모습, 앞유리에 빗방울 · 3 우산 하나를 나눠 쓴 큰 뒷모습과 작은 뒷모습 · 4 어깨 너머로 보이는 노트북, 후드를 쓴 뒷머리 · 5 수능 전날 밤 조리대 위의 보온 도시락과 두 사람의 손 · 6 기숙사 앞 이삿짐 상자와 손을 흔드는 뒷모습 · 7 병실에서 할머니의 손을 잡은 젊은 손 · 8 작년 수험표가 들어 있는 서랍과 빈 새 달력 · 9 문틀에 그은 키 눈금, 자를 대는 어른의 손과 아이의 정수리

### 인물 (4×2)

- `proud` 뿌듯함, `startled` 놀람. 칸 구성은 `home`과 같다. 옷은 초5–6은 후드티, 중·고는 교복, 스무 살은 회색 맨투맨. `proud`는 종이 한 장을 가슴에 안고 활짝, `startled`는 눈이 동그랗고 식은땀 한 방울.
- `momdad4` 1행 고민(턱을 괴고 영수증을 봄), 2행 출근 차림(엄마는 베이지 재킷, 아빠는 회색 재킷과 넥타이, 바쁜 미소). 열은 `momdad1`과 같다.
- `people2` 할아버지(70대, 중절모) · 여자 의사(40대, 흰 가운) · 생활교육 담당 남자 교사(40대, 회색 점퍼, 진지함) · 보건 교사(30대 여성, 연두 카디건) / 대학 면접위원(50대 여성, 짙은 정장, 속을 알 수 없는 얼굴) · 재수학원 상담 교사(40대 남성, 셔츠) · 입시 컨설턴트(50대 남성, 광택 나는 정장, 자신만만함) · 분식집 사장님(60대 여성, 앞치마와 두건)
- `buddy2` 옆 동 전교 1등 여학생 중 · 고, 남학생 중 · 고(단정하고 피곤한 미소) / 재수학원 점심 짝 여 · 남(회색 맨투맨) · 미안해하는 단짝 여 · 남(`buddy`의 고등학생과 같은 사람)

## 6. 결말과 자잘한 장면 3장

- `grown` 어른이 된 아이의 옷 네 벌(4×2). 1행 딸, 2행 아들. 얼굴은 `years` 아랫줄의 20대 후반. 열은 흰 가운 · 셔츠와 사원증 · 작업 조끼와 걷어 올린 소매 · 앞치마
- `works` 어른이 된 뒤의 일터 9곳(장소 3×3). 1 밤의 병동 · 2 제약 연구실 · 3 공장 설비 사이 · 4 작은 공연장의 무대 뒤 · 5 시장 골목의 작은 가게 · 6 책 만드는 사무실 · 7 촬영 현장 · 8 하천 관측소 · 9 아이들이 뛰는 저녁 체육관
- `moments3` 얼굴 없는 장면 9개(장소 3×3). 1 소매가 짧아져 손목이 나온 교복 재킷과 줄자 · 2 출발선에서 신발 끈을 묶는 손 · 3 페트병을 잘라 만든 화분 두 개와 관찰 일지(싹은 아직 없음) · 4 휴대폰을 세워 놓고 찍는, 그림 그리는 아이 손 · 5 늦은 밤 스탠드 아래서 새 교복 소매를 꿰매는 어른의 손 · 6 바닷가를 걷는 세 사람의 뒷모습 · 7 세뱃돈 봉투와 떡국 · 8 대전 둔산동(갑천과 색색의 아치가 걸린 다리, 물가 산책로, 뒤로 반듯한 아파트 단지) · 9 광주 봉선동(아파트 사이 학원 거리의 저녁, 뒤로 완만하고 큰 무등산)

## 7. 납품 순서와 확인

1. 한 장을 만들 때마다 `k-ipsi/assets/이름.webp`로 저장한다.
2. `python3 k-ipsi/tools/art_check.py --only 이름 --preview 미리보기.png`를 실행한다. 크기, 투명도, 칸 침범, 바닥 맞춤을 검사하고 실제 게임 화면 크기로 합성한 그림을 만든다.
3. 미리보기를 눈으로 본다. 아래를 모두 통과해야 한다.
   - 기존 인물과 나란히 섰을 때 같은 사람이고 같은 그림체인가
   - 손가락, 안경, 별 머리핀이 온전한가. 별 머리핀은 화면 왼쪽 관자놀이에 있는가
   - 읽을 수 있거나 깨진 글자가 없는가
   - 표정이 이름과 맞는가. 특히 `momdad1` 1행이 화나 보이지 않는가
   - 움직이는 아이는 걷기 A와 B를 번갈아 보여 줬을 때 몸이 튀지 않는가
   - 장소 그림의 왼쪽 아래에 사람을 세워도 중요한 물건이 가려지지 않는가
4. 모두 끝나면 `python3 k-ipsi/tools/art_check.py --register`로 등록하고 `assets/`와 `artlist.js`만 커밋한다.

이미 있는 그림 11장은 덮어쓰지 않는다. 원본 PNG는 커밋하지 않아도 된다.
