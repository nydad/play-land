# 구글 플레이에 내려면 지켜야 할 것

2026년 12월 24일에 구글 공식 문서를 읽고 적었다. 괄호 안 표시(예: [G3·12/24](https://support.google.com/googleplay/android-developer/answer/13628312))를 누르면 그 내용이 적힌 문서가 열린다. ‘12/24’는 확인한 날이다.
사실에는 출처를 붙였다. 출처 없이 적은 말은 앞에 **짐작**이나 **추천**이라고 썼다. 찾지 못한 것은 9장에 모았다.

## 0. 먼저 알아 둘 것 아홉 가지

1. **지금 시작하면 빨라야 2027년 2월 초에 나온다.** 새 개인 계정은 시험하는 사람 12명이 14일 동안 빠지지 않아야 정식 출시를 신청할 수 있다 [G1·12/24](https://support.google.com/googleplay/android-developer/answer/14151465). 심사 시간까지 더하면 6주쯤이다(계산은 10장).
2. **2,200원을 받으려면 사업자등록번호와 통신판매업 신고번호가 있어야 한다.** 한국 개발자가 유료 앱이나 앱 안 결제가 있는 앱을 내면 구글이 이 번호를 적으라고 한다 [G2·12/24](https://support.google.com/googleplay/android-developer/answer/6223646).
3. **개인 계정으로 돈을 받으면 이름과 주소 전체, 전화번호가 스토어에 나온다** [G3·12/24](https://support.google.com/googleplay/android-developer/answer/13628312) [G2·12/24](https://support.google.com/googleplay/android-developer/answer/6223646). 집 주소를 쓸지 먼저 정해야 한다.
4. **지금 아이콘은 바꿔야 한다.** 웃는 여자아이 얼굴 하나만 있다. 구글은 아이용이 아닌 앱이 어린 캐릭터를 앞에 세우면 거절할 수 있다고 적어 두었다 [G4·12/24](https://support.google.com/googleplay/android-developer/answer/9867159).
5. **무료로 낸 앱은 유료 앱으로 못 바꾼다.** 반대로 유료를 무료로 바꾸는 것은 된다 [G5·12/24](https://support.google.com/googleplay/android-developer/answer/6334373).
6. **처음부터 유료 앱으로 내면 비공개 시험을 하는 12명도 앱을 사야 한다** [G6·12/24](https://support.google.com/googleplay/android-developer/answer/9845334).
7. **수수료는 15%다.** 한국은 2026년 12월 31일부터 서비스 수수료 10%와 결제 수수료 5%로 나뉜다. 한 해 100만 달러까지 이 요율이다 [G7·12/24](https://support.google.com/googleplay/android-developer/answer/112622) [G8·12/24](https://blog.google/intl/ko-kr/products/android-play-hardware/play-developer-update-2026-kr/). 그 전에도 신청하면 15%라서, 수수료 때문에 서두르거나 미룰 까닭은 없다.
8. **부가세는 만든 사람이 직접 낸다.** 한국에 사는 개발자가 한국 손님에게 판 것은 구글이 대신 내 주지 않는다 [G9·12/24](https://support.google.com/googleplay/android-developer/answer/138000).
9. **학년 사이 광고는 자리를 잘 골라야 한다.** 새 학년이 시작되는 순간에 뜨는 전면 광고는 금지다. 학년 결과 화면을 다 본 뒤에 나오는 것은 괜찮은 예로 적혀 있다 [G10·12/24](https://support.google.com/googleplay/android-developer/answer/9857753).

**추천 한 줄:** 무료 앱으로 올리고, 앱 안에서 2,200원을 한 번 내면 광고가 없어지고 모두 열리게 한다. 까닭은 8장에 있다.

## 1. 개발자 계정

| 항목 | 내용 | 출처 |
|---|---|---|
| 나이 | 만 18세 이상 | [G11·12/24](https://support.google.com/googleplay/android-developer/answer/6112435) |
| 등록비 | 25달러, 한 번만. 선불카드는 안 된다 | [G11·12/24](https://support.google.com/googleplay/android-developer/answer/6112435) |
| 개인 계정 | 신분증으로 본인 확인. 시험 12명·14일이 필요하다 | [G12·12/24](https://support.google.com/googleplay/android-developer/answer/10841920) [G1·12/24](https://support.google.com/googleplay/android-developer/answer/14151465) |
| 조직 계정 | D-U-N-S 번호(회사마다 붙는 아홉 자리 번호)가 있어야 한다. 번호 받는 것은 무료고 최대 30일 걸린다. 신분증과 조직 서류도 낸다 | [G3·12/24](https://support.google.com/googleplay/android-developer/answer/13628312) [G12·12/24](https://support.google.com/googleplay/android-developer/answer/10841920) |
| 실제 휴대폰 확인 | 새 개인 계정은 안드로이드 10 이상 휴대폰에 Play Console 앱을 깔고 확인을 한 번 눌러야 한다. 1분이 안 걸린다 | [G13·12/24](https://support.google.com/googleplay/android-developer/answer/14316361) |
| 연락처 확인 | 구글이 쓸 이메일과 전화, 손님에게 보일 이메일과 전화를 번호 문자로 확인한다 | [G12·12/24](https://support.google.com/googleplay/android-developer/answer/10841920) |

**스토어에 나오는 것 (개인 계정)**

- 늘 나온다: 법적 이름, 나라, 개발자 이메일 [G3·12/24](https://support.google.com/googleplay/android-developer/answer/13628312)
- 돈을 벌면 더 나온다: 주소 전체 [G3·12/24](https://support.google.com/googleplay/android-developer/answer/13628312)
- 한국 개발자는 더 나온다: 개발자 전화번호. 번호가 없으면 아예 출시가 막힌다 [G2·12/24](https://support.google.com/googleplay/android-developer/answer/6223646) [G12·12/24](https://support.google.com/googleplay/android-developer/answer/10841920)
- 유료 앱이나 앱 안 결제가 있으면 Play Console 에 적어야 한다: 사업자등록번호, 통신판매업 신고번호, 신고받은 기관 이름 [G2·12/24](https://support.google.com/googleplay/android-developer/answer/6223646)

**확인 서류.** 신분증은 기한이 남아 있어야 하고, 복사본이나 흑백 사진은 안 된다. 신분증의 이름과 주소가 결제 프로필과 똑같아야 한다. 서류가 안 맞아서 떨어지는 경우가 가장 많다고 구글이 적었다 [G55·12/24](https://support.google.com/googleplay/android-developer/answer/15633622).

조직 계정은 법적 이름, 주소, D-U-N-S 번호, 이메일, 전화번호가 모두 나온다 [G3·12/24](https://support.google.com/googleplay/android-developer/answer/13628312). 그래서 주소를 숨기려고 조직 계정을 만드는 것은 소용이 없다.

**개인과 조직 가운데 무엇으로.** 구글은 개인 계정으로도 돈을 벌 수 있다고 적었다. 상업 활동을 하는 사람에게는 조직 계정을 고르라고도 적었다 [G14·12/24](https://support.google.com/googleplay/android-developer/answer/13634885). 12명 시험은 개인 계정에만 걸리므로, 사업자등록을 한 뒤 D-U-N-S 번호를 받아 조직 계정을 열면 시험을 건너뛸 수도 있다. 다만 개인사업자가 한국에서 D-U-N-S 번호를 며칠 만에 받는지, 구글이 개인사업자를 조직으로 받아 주는지는 **확인 못 함**.

**추천:** 개인 계정으로 간다. 서류가 적고, 12명 시험은 어차피 이 게임에 필요한 일이다.

## 2. 새 개인 계정의 비공개 시험

2023년 11월 13일 뒤에 만든 개인 계정은 모두 해당한다 [G1·12/24](https://support.google.com/googleplay/android-developer/answer/14151465).

- 시험하는 사람이 **12명 이상**이고, 신청하는 날 기준으로 바로 앞 **14일 동안 이어서** 참여하고 있어야 한다. 중간에 나갔다가 다시 들어온 사람은 14일을 처음부터 센다 [G1·12/24](https://support.google.com/googleplay/android-developer/answer/14151465).
- 채우면 정식 출시를 신청한다. 시험하는 사람들이 얼마나 썼는지, 어떤 의견을 냈고 무엇을 고쳤는지, 누구를 위한 게임인지 글로 답한다 [G1·12/24](https://support.google.com/googleplay/android-developer/answer/14151465).
- 이 신청의 심사는 보통 7일 안에 끝나고 더 걸릴 수도 있다 [G1·12/24](https://support.google.com/googleplay/android-developer/answer/14151465).
- 사람 수가 모자라거나 거의 안 쓴 것으로 보이면 시험을 더 하라는 답이 온다 [G1·12/24](https://support.google.com/googleplay/android-developer/answer/14151465).
- 내부 시험(100명까지, 올리면 몇 분 안에 받을 수 있다)에 들어온 사람은 비공개 시험을 받을 수 없다. 먼저 내부 시험에서 나가야 한다 [G6·12/24](https://support.google.com/googleplay/android-developer/answer/9845334). 12명을 내부 시험 명단에 넣지 않는다.
- 유료 앱이면 비공개 시험을 하는 사람도 사야 한다. 내부 시험만 공짜다 [G6·12/24](https://support.google.com/googleplay/android-developer/answer/9845334). 2,200원짜리면 12명에 26,400원이다(계산).

**추천:** 18명쯤 부른다. 12명 딱 맞추면 한 명만 나가도 14일을 다시 기다린다. 실제 학부모를 절반 이상 넣는다. 신청서에서 ‘누구를 위한 게임인가’를 묻기 때문이다. 단톡방을 하나 만들어 의견을 모으고 날짜와 고친 것을 적어 둔다. 그대로 신청서 답이 된다.

## 3. 앱 파일이 지켜야 할 것

| 항목 | 2026년 12월 기준 | 다음 마감 | 출처 |
|---|---|---|---|
| 목표 API 수준(어느 안드로이드에 맞춰 만들었는지 적는 숫자) | 새 앱과 업데이트는 **36(안드로이드 16) 이상**. 2026년 8월 31일부터. 미뤄 주는 기간도 11월 1일에 끝났다 | 2027년 기준은 문서에 아직 없다. 2025년 35, 2026년 36으로 해마다 8월 31일에 하나씩 올랐으니 2027년 8월에 37이 될 것으로 **짐작** | [G15·12/24](https://support.google.com/googleplay/android-developer/answer/11926878) [G16·12/24](https://developer.android.com/google/play/requirements/target-sdk) |
| 16KB 쪽 크기(메모리를 나누는 단위) | C나 C++로 만든 부품이 든 앱은 16KB에 맞춰야 한다. 자바와 코틀린만 쓰면 이미 맞는다. 처음 낼 때부터 맞춘다 | **2027년 2월 1일**부터 안 맞는 업데이트는 못 올린다 | [G17·12/24](https://developer.android.com/guide/practices/page-sizes) |
| 메모리 | 게임이 화면에 떠 있을 때 메모리 4GB 휴대폰에서 2.25GB, 8GB 휴대폰에서 3.5GB 안쪽. 열 번 가운데 아홉 번은 이 안에 들어야 한다. 아직 ‘미리 보기’ 문서라 숫자가 바뀔 수 있다 | **2027년 2월 15일**부터. 넘으면 노출과 출시에 영향이 있을 수 있다 | [G18·12/24](https://support.google.com/googleplay/android-developer/answer/18852573) |
| 올리는 파일 | AAB(안드로이드 앱 묶음). 구글이 휴대폰마다 맞는 APK를 만들어 보낸다 | 없음 | [G19·12/24](https://support.google.com/googleplay/android-developer/answer/9859152) |
| 크기 | 기본 묶음 500MB까지. 5.0의 스토어용 파일(AAB)은 30MB 안팎이라 걱정 없다(직접 잰 값) | 없음 | [G20·12/24](https://support.google.com/googleplay/android-developer/answer/9859372) |
| 결제 라이브러리 | **8 이상**. 7은 2026년 8월 31일에 끝났고 미루는 기간도 11월 1일에 끝났다. 가장 새것은 2026년 12월 8일에 나온 9.2.1 | 8은 2027년 8월 31일까지, 9는 2028년 8월 31일까지 | [G21·12/24](https://developer.android.com/google/play/billing/deprecation-faq) [G22·12/24](https://developer.android.com/google/play/billing/release-notes) |

**서명.** 새 앱은 자동으로 Play 앱 서명에 들어간다. 손님에게 가는 앱에 찍는 열쇠는 구글이 보관한다. 우리는 올릴 때 쓰는 열쇠만 갖고, 잃어버려도 구글이 다시 만들어 준다 [G23·12/24](https://support.google.com/googleplay/android-developer/answer/9842756). 그래도 열쇠 파일과 비밀번호는 저장소에 넣지 않고 두 곳에 따로 둔다.

**앱 이름표(패키지 이름)는 한 번 정하면 못 바꾸고 다시 못 쓴다** [G19·12/24](https://support.google.com/googleplay/android-developer/answer/9859152). 2026년 9월 30일부터 모든 패키지 이름은 등록되어 있어야 하고, 새 앱은 구글이 자동으로 등록해 준다. Play Console 첫 화면에서 등록됐는지만 본다 [G24·12/24](https://support.google.com/googleplay/android-developer/answer/16984799).

### 만드는 쪽이 할 일

1. **게임 파일을 앱 안에 넣는다.** 웹 주소를 여는 앱으로 만들지 않는다. 안드로이드 문서는 WebViewAssetLoader 로 `https://appassets.androidplatform.net` 주소처럼 여는 방법을 권하고, `file://` 는 쓰지 말라고 한다 [G25·12/24](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content). 이 게임은 저장을 브라우저 저장소에 하므로 **이 주소를 첫 출시 뒤에 바꾸면 저장이 사라진다(짐작, 시험 필요)**. 처음에 정하고 고정한다.
2. **보내기와 저장 꺼내기를 앱용으로 다시 잇는다.** 게임은 `navigator.share` 로 그림과 저장 파일을 보낸다(`share.js`, `keepsafe.js`). 안드로이드 웹뷰는 이 기능을 지원하지 않는다 [G26·12/24](https://github.com/mdn/browser-compat-data/blob/main/api/Navigator.json). 앱 쪽 코드로 보내기 창을 열어야 한다. 파일 내려받기와 붙여넣기도 실제 휴대폰에서 시험한다.
3. **뒤로 가기를 새로 처리한다.** 목표 API 36이면 예전 방식(`onBackPressed`)이 불리지 않는다 [G27·12/24](https://developer.android.com/about/versions/16/behavior-changes-16). 창이 열려 있으면 창을 닫고, 첫 화면이면 앱을 닫게 만든다.
4. **화면이 상태 줄과 아래 막대 밑까지 깔린다.** 목표 API 36에서는 끌 수 없다 [G27·12/24](https://developer.android.com/about/versions/16/behavior-changes-16). 위아래 여백을 휴대폰에서 확인한다.
5. **게임이라고 표시한다**(`android:appCategory="game"`). 그러면 태블릿에서도 세로 고정을 지킬 수 있다 [G27·12/24](https://developer.android.com/about/versions/16/behavior-changes-16).
6. 안드로이드 버전은 7.0(API 24) 이상으로 잡는다. 결제 라이브러리는 6.0(API 23) 이상을 요구하고 [G22·12/24](https://developer.android.com/google/play/billing/release-notes), 체험판 기능 문서는 7.0 이상이라고 적었다 [G28·12/24](https://developer.android.com/games/distribute/game-trials).
7. 결제가 끝나면 3일 안에 ‘물건을 줬다’고 구글에 알려야 한다. 안 하면 저절로 환불된다 [G29·12/24](https://developer.android.com/google/play/billing/integrate). 앱을 지웠다 깔아도 산 것이 돌아오는지 시험한다.
8. AAB를 만든 뒤 `lib` 폴더에 `.so` 파일이 있는지 보고, 있으면 16KB 검사를 돌린다. 광고 부품을 넣을 때도 다시 한다.

## 4. 내용이 지켜야 할 것

### 웹 게임을 감싼 앱

- 구글이 금지하는 것은 주인 허락 없이 남의 웹사이트를 보여 주기만 하는 앱이다 [G30·12/24](https://support.google.com/googleplay/android-developer/answer/9899034). 우리는 우리 게임이라 여기에 걸리지 않는다.
- 글만 있거나 내용이 아주 적은 앱, 멈추거나 튕기는 앱은 안 된다 [G31·12/24](https://support.google.com/googleplay/android-developer/answer/9898783). 게임 내용은 충분하다. 걸린다면 웹뷰가 하얗게 뜨는 오류 쪽이다(짐작).
- 거의 같은 앱을 여러 개 올리는 것도 금지다 [G30·12/24](https://support.google.com/googleplay/android-developer/answer/9899034). **추천:** 광고판과 유료판을 따로 두 개 올리지 말고 앱 하나로 낸다.

### 대상 연령: 어린이 앱으로 걸리지 않으려면

- 출시 전에 대상 나이대를 고른다. 어린이가 하나라도 들어가면 가족 정책을 지켜야 하고, 광고도 구글이 인정한 어린이용 광고 부품만 쓸 수 있다 [G4·12/24](https://support.google.com/googleplay/android-developer/answer/9867159).
- 우리가 ‘어른’이라고 골라도, 앱의 그림과 말이 아이를 부르는 것처럼 보이면 구글이 어린이용으로 볼 수 있다 [G32·12/24](https://support.google.com/googleplay/android-developer/answer/9893335).
- 스토어 그림에 어린 캐릭터나 아이용 만화 느낌이 있으면 거절될 수 있다. 그때는 그 그림을 빼거나, 13세 미만용으로 바꾸고 가족 정책을 따라야 한다 [G4·12/24](https://support.google.com/googleplay/android-developer/answer/9867159).

우리 게임에서 할 일(추천):

1. 대상 나이는 **‘만 18세 이상’ 하나만** 고른다. 같은 화면에 있는 ‘미성년자 막기’ 칸은 비워 둔다. 켜면 18세 미만은 검색도 설치도 못 한다 [G4·12/24](https://support.google.com/googleplay/android-developer/answer/9867159). 이 게임에 그렇게까지 막을 내용은 없다.
2. **아이콘을 새로 그린다.** 부모가 주인공이 되게 한다. 예: 학원비 봉투를 든 손, 가방끈을 고쳐 주는 어른의 손, 성적표 앞에 앉은 부모. 지금 아이콘은 테두리와 둥근 모서리도 그려져 있는데, 구글은 네모 가득 채운 그림을 달라고 한다. 모서리는 구글이 깎는다 [G33·12/24](https://developer.android.com/distribute/google-play/resources/icon-design-specifications).
3. 가로 그림은 지금 `card.webp`(어른 손이 가방끈을 고쳐 주는 그림)가 좋은 출발점이다. 아이 뒷모습이 여럿이니 어른을 더 크게 둔다.
4. 화면 그림 첫 세 장은 돈, 부부, 원서처럼 부모가 고민하는 장면으로 고른다.
5. 짧은 설명 첫 낱말을 ‘학부모’로 시작한다. ‘아이와 함께’, ‘어린이’, ‘교육용’은 쓰지 않는다. 분류는 ‘게임, 시뮬레이션’으로 한다.

### 등급 설문(IARC)

IARC는 여러 나라 등급 기관이 함께 쓰는 설문이다. Play Console 에서 한 번 답하면 나라마다 등급이 나온다. 사실과 다르게 답하면 앱이 내려갈 수 있다. 내용이 바뀌어 답이 달라지면 다시 한다 [G34·12/24](https://support.google.com/googleplay/android-developer/answer/9859655).

- 한국 게임 등급은 전체, 12세, 15세, 19세 가운데 하나로 나온다 [G34·12/24](https://support.google.com/googleplay/android-developer/answer/9859655). 19세가 아니면 이 항목으로 더 할 일은 없다 [G2·12/24](https://support.google.com/googleplay/android-developer/answer/6223646).
- **도박 흉내를 내는 게임은 한국에서 19세로 보고, 등급분류증이 있어야 낼 수 있다.** 구글 글에는 게임물관리위원회에서 받으라고 적혀 있다. 2026년 11월 2일부터 모바일 게임 심의는 게임콘텐츠등급분류위원회가 맡고, 도박이 걱정되는 게임은 게임물관리위원회가 그대로 맡는다([바이라인네트워크·12/24](https://byline.network/2026/10/29-577/)) [G2·12/24](https://support.google.com/googleplay/android-developer/answer/6223646).
- 우리 게임에는 카지노나 돈 거는 놀이를 직접 하는 장면이 없다. 설날 윷놀이는 던지기만 하고 아무것도 걸지 않는다(도박과 관계있는 낱말로 게임 글을 찾아본 결과다. 한 줄씩 다 읽지는 않았다). 아이의 온라인 도박 빚, 주먹다짐, 욕 문자, 가방에서 나온 전자담배, 술자리, 코인으로 잃은 돈은 이야기로 나온다. 설문에서 숨기지 말고 있는 대로 답한다.
- **짐작:** 12세나 15세가 나올 것 같다. 앞으로 뽑기나 돈 거는 미니게임은 넣지 않는다.
- 돈을 내고 무작위로 얻는 물건을 팔면 확률을 보여 줘야 한다 [G35·12/24](https://support.google.com/googleplay/android-developer/answer/9858738) [G2·12/24](https://support.google.com/googleplay/android-developer/answer/6223646). 팔지 않으면 해당 없다.

## 5. 개인정보와 광고

### 개인정보 처리방침

아무것도 모으지 않는 앱도 꼭 있어야 한다. Play Console 에 주소를 넣고, 앱 안에도 링크나 글을 둔다. 누구나 열 수 있는 웹 주소여야 하고 PDF는 안 된다. 만든 사람 이름이나 앱 이름, 문의할 곳, 다루는 정보, 보관과 삭제 방법을 적는다 [G36·12/24](https://support.google.com/googleplay/android-developer/answer/10144311).

### 데이터 보안 양식

스토어에 ‘이 앱은 어떤 정보를 모으나’를 보여 주는 표다. 모으는 것이 없어도 내야 한다. 내부 시험만 할 때는 빼도 된다 [G37·12/24](https://support.google.com/googleplay/android-developer/answer/10787469).

| 경우 | 어떻게 답하나 |
|---|---|
| 게임 저장과 아이 이름 | 휴대폰 안에서만 쓰면 적지 않아도 된다 [G37·12/24](https://support.google.com/googleplay/android-developer/answer/10787469) |
| 그림 한 장 보내기 | 손님이 직접 눌러 보내는 것은 ‘공유’로 적지 않아도 된다 [G37·12/24](https://support.google.com/googleplay/android-developer/answer/10787469) |
| 구글 결제 | 카드 번호처럼 결제 회사가 다루는 정보는 조건을 지키면 적지 않아도 된다 [G37·12/24](https://support.google.com/googleplay/android-developer/answer/10787469) |
| 구글 광고(AdMob)를 넣으면 | **적어야 한다.** 광고 부품이 인터넷 주소(IP), 누른 기록, 오류 기록, 광고 ID를 저절로 모은다 [G38·12/24](https://developers.google.com/admob/android/privacy/play-data-disclosure) |

광고를 안 넣은 앱이면 ‘모으지 않음’으로 끝난다. 광고를 넣는 순간 처리방침, 이 표, 광고 신고, 광고 ID 네 가지가 함께 바뀐다.

### 광고 신고와 광고 ID

- 광고가 있으면 ‘광고 있음’이라고 신고한다. 스토어에 ‘광고 포함’이 붙는다. 틀리게 신고하면 앱이 정지될 수 있다 [G39·12/24](https://support.google.com/googleplay/android-developer/answer/9859455).
- 광고 ID는 광고에 쓰는 휴대폰 번호표 같은 것이다. 구글 광고 부품을 넣으면 쓰겠다는 허락(`AD_ID`)이 앱에 저절로 들어간다 [G40·12/24](https://support.google.com/googleplay/android-developer/answer/6048248). 첫 광고 전에 처리방침이 준비되어 있어야 한다.

### 광고를 놓을 수 있는 자리

구글이 정한 것 [G10·12/24](https://support.google.com/googleplay/android-developer/answer/9857753)

- 안 된다: 판이나 장면이 **시작될 때** 뜨는 광고, 버튼을 눌렀는데 하려던 일 대신 뜨는 광고, 앱이 켜지기 전 화면에 뜨는 광고, 15초가 지나도 못 닫는 전면 광고, 누를 때마다 잇따라 나오는 광고, 홈 버튼을 누를 때 나오는 광고.
- 된다: 점수 화면 뒤처럼 하던 일을 끊지 않는 자리. 손님이 스스로 골라서 보고 무언가를 받는 광고.
- 광고 내용도 앱 등급에 맞아야 한다.

우리 게임은 이렇게 넣었다: 2월에 ‘올해의 사진’을 고르고 냉장고 문을 닫은 뒤, ‘초5가 끝났어요’ 화면이 나오기 전에 한 번. 광고가 나온다는 알림을 먼저 보이고, 그 단추를 눌러야 뜬다. ‘새 학년 시작’을 누른 뒤에는 없다. 큰일을 겪는 동안과 별거 중, 고3과 재수에도 없다. 보고 무언가를 받는 광고는 넣지 않았다.

## 6. 돈

### 무료, 유료, 앱 안 결제

- 앱을 무료로 한 번 내면 유료 앱으로 못 바꾼다. 유료로 받고 싶으면 새 패키지 이름으로 앱을 다시 만들어야 한다. 유료를 무료로 바꾸는 것은 언제든 된다 [G5·12/24](https://support.google.com/googleplay/android-developer/answer/6334373).
- 앱값도, 앱 안에서 파는 것(광고 없애기도 포함)도 구글 결제를 써야 한다 [G35·12/24](https://support.google.com/googleplay/android-developer/answer/9858738). 한국은 구글 결제와 나란히 다른 결제를 붙이는 제도가 있고, 안 쓰면 할 일이 없다 [G41·12/24](https://support.google.com/googleplay/android-developer/answer/11222040). **추천:** 쓰지 않는다. 결제 대행 계약과 24시간 안 보고까지 맡게 된다.
- **유료 게임 체험판**이 새로 생겼다. 유료 게임을 정해진 시간만 공짜로 해 보게 하고, 끝나면 구글이 사라는 화면을 띄운다. 새 유료 게임은 처음부터 켜져 있다 [G42·12/24](https://support.google.com/googleplay/android-developer/answer/16923846). 시간은 10, 15, 30, 60, 90분 가운데 고른다 [G28·12/24](https://developer.android.com/games/distribute/game-trials). 도움말에는 60분으로만 적혀 있어 두 문서가 다르다.
- 체험판의 약점은 시간이 **앱을 꺼도 계속 간다**는 것이다 [G42·12/24](https://support.google.com/googleplay/android-developer/answer/16923846). 점심에 10분 하고 저녁에 켜면 이미 끝나 있다. 한 학년에 20~30분 걸리는 이 게임에는 안 맞는다. 원하는 장면까지 열어 주는 방식도 있는데 아직 신청해서 뽑혀야 쓸 수 있다 [G28·12/24](https://developer.android.com/games/distribute/game-trials).

### 가격

- 한국에서 매길 수 있는 가장 비싼 값은 600,000원이다 [G43·12/24](https://support.google.com/googleplay/android-developer/answer/16247119).
- 한국 최저 가격은 **확인 못 함**. 가격 범위 표가 화면을 움직여야 나오는 방식이라 읽지 못했다. Play Console 가격 칸에 넣어 보면 바로 나온다.
- 구글이 권하는 한국 가격은 **찾지 못했다**. 다른 나라 값은 원화로 정하면 구글이 환율과 그 나라에서 흔한 가격 모양에 맞춰 만들어 준다 [G5·12/24](https://support.google.com/googleplay/android-developer/answer/6334373).

### 수수료

| 때 | 한 해 100만 달러까지 | 그 위 | 출처 |
|---|---|---|---|
| 2026년 12월 30일까지 | 15%(계정 그룹을 만들고 신청해야 한다) | 30% | [G44·12/24](https://support.google.com/googleplay/android-developer/answer/10632485) [G7·12/24](https://support.google.com/googleplay/android-developer/answer/112622) |
| 2026년 12월 31일부터 (한국 손님) | 서비스 10% + 구글 결제 5% = **15%** | 12월 31일 뒤에 새로 설치한 손님 20% + 5%, 그 전에 설치한 손님 25% + 5% | [G7·12/24](https://support.google.com/googleplay/android-developer/answer/112622) [G8·12/24](https://blog.google/intl/ko-kr/products/android-play-hardware/play-developer-update-2026-kr/) [G45·12/24](https://support.google.com/googleplay/android-developer/answer/16954621) |

한국의 결제 수수료 5%는 구글 한국 블로그에 글로 적혀 있다 [G8·12/24](https://blog.google/intl/ko-kr/products/android-play-hardware/play-developer-update-2026-kr/). 새 제도에서도 첫 100만 달러 요율을 받으려면 신청이 필요한지는 **확인 못 함**. 돈이 안 드니 계정을 만든 날 계정 그룹 신청을 해 둔다. 신청 자리는 Play Console 의 ‘연결된 개발자 계정’ 화면이다 [G44·12/24](https://support.google.com/googleplay/android-developer/answer/10632485).

**2,200원에 팔면 얼마가 남나 (계산이고, 소득세는 빼지 않았다)**

| 항목 | 돈 |
|---|---:|
| 손님이 내는 돈 | 2,200원 |
| 구글 수수료 15% | −330원 |
| 만든 사람이 낼 부가세(2,200원 안에 든 200원) | −200원 |
| 남는 돈 | **1,670원** |

일반과세자이고 수수료를 부가세가 든 값에서 뗀다고 보고 셈했다. 구글이 어느 값에서 떼는지, 간이과세자면 얼마가 달라지는지는 **확인 못 함**. 세무서나 세무사에게 묻는다. 사업자등록번호를 구글에 안 적으면 수수료에 10%(33원)가 더 붙는다 [G9·12/24](https://support.google.com/googleplay/android-developer/answer/138000).

### 돈 받기와 세금 서류

- 돈을 받으려면 결제 프로필에 판매자 정보와 통장을 넣는다. 통장 확인은 최대 5일 걸린다 [G3·12/24](https://support.google.com/googleplay/android-developer/answer/13628312).
- 한 달 판 돈은 다음 달 15일쯤 나온다 [G46·12/24](https://support.google.com/googleplay/android-developer/answer/137997). 원화로 받을 때 가장 적은 액수는 도움말마다 1,000원 [G47·12/24](https://support.google.com/paymentscenter/answer/7163445), 1달러 [G46·12/24](https://support.google.com/googleplay/android-developer/answer/137997)로 다르다. 어느 쪽이든 작다.
- 손님은 산 뒤 두 시간 안에 스스로 취소할 수 있다 [G46·12/24](https://support.google.com/googleplay/android-developer/answer/137997).
- 결제 프로필의 ‘대한민국 세금 정보’에 사업자등록번호를 넣는다 [G9·12/24](https://support.google.com/googleplay/android-developer/answer/138000).
- 미국 세금 서류(W-8BEN, 미국 사람이 아니라는 확인서)를 결제 프로필 안에서 써서 낸다 [G48·12/24](https://support.google.com/googleplay/android-developer/answer/7163598). 한국에만 팔아도 꼭 내야 하는지는 **확인 못 함**. 화면이 달라고 하면 낸다.

## 7. 스토어에 올릴 것과 심사

| 올릴 것 | 규격 | 출처 |
|---|---|---|
| 앱 이름 | 30자까지. ‘학부모 1회차 · 대학 가는 길 8년’이 들어간다(띄어쓰기까지 20자) | [G19·12/24](https://support.google.com/googleplay/android-developer/answer/9859152) |
| 짧은 설명 | 80자까지 | [G19·12/24](https://support.google.com/googleplay/android-developer/answer/9859152) |
| 자세한 설명 | 4,000자까지 | [G19·12/24](https://support.google.com/googleplay/android-developer/answer/9859152) |
| 아이콘 | 512×512, 32비트 PNG, 1,024KB까지. 네모로 꽉 채우고 둥근 모서리와 그림자를 넣지 않는다 | [G49·12/24](https://support.google.com/googleplay/android-developer/answer/9866151) [G33·12/24](https://developer.android.com/distribute/google-play/resources/icon-design-specifications) |
| 가로 그림 | 1024×500, JPEG 또는 투명 없는 PNG. 꼭 있어야 한다 | [G49·12/24](https://support.google.com/googleplay/android-developer/answer/9866151) |
| 휴대폰 화면 그림 | 2~8장, 한 변 320~3,840, 한 장 8MB까지 | [G49·12/24](https://support.google.com/googleplay/android-developer/answer/9866151) |
| 추천 목록에 오르려면 | 게임은 세로 1080×1920 이상으로 세 장 이상. 실제 놀이 화면이어야 한다 | [G49·12/24](https://support.google.com/googleplay/android-developer/answer/9866151) |
| 태블릿 화면 그림 | 넣는다면 4장 이상, 한 변 1,080~7,680 | [G49·12/24](https://support.google.com/googleplay/android-developer/answer/9866151) |

- 제목, 아이콘, 설명에 이모지, ‘1위’, ‘최고’, ‘무료’, ‘할인’ 같은 순위와 가격 말을 쓰지 않는다. 누가 말했는지 모르는 후기도 안 된다 [G50·12/24](https://support.google.com/googleplay/android-developer/answer/9898842) [G49·12/24](https://support.google.com/googleplay/android-developer/answer/9866151).
- 앱 안에서 돈을 내야 열리는 것이 있으면 설명에 적는다 [G35·12/24](https://support.google.com/googleplay/android-developer/answer/9858738).
- 무료 게임은 PC용 구글 플레이 게임즈에도 저절로 나온다. 유료는 따로 내야 한다 [G19·12/24](https://support.google.com/googleplay/android-developer/answer/9859152).

**사전등록.** 나라마다 90일까지다. 새 개인 계정은 12명 시험을 마쳐야 쓸 수 있다 [G51·12/24](https://support.google.com/googleplay/android-developer/answer/9859047). **추천:** 쓰지 않는다. 알릴 곳이 이미 많을 때 쓸모가 있고, 여기서는 출시만 늦어진다.

**심사.** 계정에 따라 7일까지 걸리고 더 걸릴 때도 있다 [G52·12/24](https://support.google.com/googleplay/android-developer/answer/9859751). 새 개인 계정은 비공개 시험 첫 심사, 정식 출시 신청, 정식판 심사로 세 번 기다린다고 본다(짐작). 승인된 뒤 나가는 날을 직접 고르는 ‘관리형 게시’라는 기능이 있다. 앱을 처음 올릴 때는 못 쓰고, 비공개 시험에 먼저 올려 두면 정식 출시 때 쓸 수 있다 [G54·12/24](https://support.google.com/googleplay/android-developer/answer/9859654). 우리는 비공개 시험을 거치니 쓸 수 있다.

## 8. 추천: 하나로 정하면

**무료 앱 하나 + 앱 안에서 한 번 내는 2,200원.** 학년 끝 광고를 넣고, 2,200원을 내면 광고가 없어지고 덤이 열린다.

1. 유료 앱이면 비공개 시험 12명이 돈을 내야 한다. 무료 앱이면 그냥 받는다. 결제 시험은 시험용 계정으로 공짜로 한다 [G6·12/24](https://support.google.com/googleplay/android-developer/answer/9845334).
2. 유료 체험판은 앱을 꺼도 시간이 가서 이 게임과 안 맞는다. 앱 안 결제면 ‘초5 한 해는 모두 공짜’처럼 끊는 자리를 우리가 정한다.
3. 광고와 2,200원을 앱 하나에 담을 수 있다. 앱이 하나면 후기와 설치 수도 한곳에 쌓인다.
4. 잃는 것도 있다. 무료로 내면 다시 유료 앱으로 못 돌아간다. 앱 안 결제와 광고 부품을 붙이는 일이 늘어난다.

**처음에는 한국에만 낸다.** 글이 한국어뿐이고, 유럽에 내면 판매자 신고 표시 [G3·12/24](https://support.google.com/googleplay/android-developer/answer/13628312)가 더 붙는다.

**광고 없이 비공개 시험을 먼저 시작한다.** 14일은 어차피 지나가야 한다. 그동안 광고와 결제를 붙여 새 판을 같은 시험에 올린다. 시험 중에 판을 올리는 것은 구글도 권한다 [G1·12/24](https://support.google.com/googleplay/android-developer/answer/14151465).

## 9. 확인하지 못한 것

- 한국 최저 가격(원). Play Console 가격 칸에서 확인한다.
- 구글이 권하는 한국 가격. 공식 문서에서 찾지 못했다.
- 신분증 확인이 며칠 걸리는지. 공식 문서에 날수가 없다.
- 광고만 있고 파는 것이 없는 앱도 ‘돈을 버는 앱’으로 보고 주소를 모두 보여 주는지.
- 12월 31일 뒤에도 첫 100만 달러 요율을 신청해야 받는지.
- 수수료 15%를 부가세가 든 값에서 떼는지, 뺀 값에서 떼는지.
- 한국 주민등록증이나 운전면허증 가운데 무엇을 받는지. 나라를 골라야 나오는 화면이라 읽지 못했다.
- 개인사업자가 조직 계정을 열 수 있는지, 한국에서 D-U-N-S 번호가 며칠 걸리는지.
- 유료 게임 체험판이 한국에서 열려 있는지. 한국 블로그에는 ‘일부 유료 게임부터 순차 적용’이라고만 있다 [G53·12/24](https://blog.google/intl/ko-kr/products/android-play-hardware/google-play-paid-games-updates-kr/).
- 설문에 답했을 때 나올 한국 등급. 실제로 내 봐야 안다.
- 웹에 공짜로 열려 있는 판이 앱 심사나 판매에 걸리는지. 막는 규칙은 찾지 못했다.
- 비공개 시험만 해도 ‘무료로 낸 것’으로 쳐서 유료로 못 바꾸는지. 시험 전에 정하고 들어가면 문제가 없다.
- 2027년 8월의 목표 API 수준.
- 이 게임이 웹뷰에서 메모리를 얼마나 쓰는지. 4GB 휴대폰에서 재야 한다.
- 사업자등록과 통신판매업 신고의 날수와 돈. 구글 문서에 없는 내용이라 우리나라 규정을 다룬 문서에서 본다.

## 10. 내는 날까지 차례대로 할 일

‘만든 사람’은 본인만 할 수 있는 일이고, ‘게임’은 만드는 쪽이 하는 일이다. 날수에 ‘짐작’이라고 쓴 것은 공식 문서에 없다.

| 차례 | 할 일 | 누가 | 며칠 | 얼마 |
|---:|---|---|---|---|
| 1 | 무료 + 2,200원으로 갈지, 스토어에 보일 이름·주소·전화·이메일을 무엇으로 할지 정한다 | 만든 사람 | 1일 | 0원 |
| 2 | 사업자등록, 게임제작업 등록, 통신판매업 신고를 한다. 게임제작업 등록은 구글이 묻지 않아도 법이 정한 의무다(`law-tax.md` 3장) | 만든 사람 | `law-tax.md` 2장을 본다 | `law-tax.md` 3장을 본다 |
| 3 | 개발자 계정을 만들고 등록비를 낸다 | 만든 사람 | 1일 | 25달러 |
| 4 | 신분증, 이메일, 전화, 안드로이드 휴대폰 확인을 마친다 | 만든 사람 | 7일쯤(짐작) | 0원 |
| 5 | 결제 프로필에 통장, 사업자등록번호, 세금 서류를 넣고 수수료 계정 그룹을 신청한다 | 만든 사람 | 통장 확인 최대 5일 | 0원 |
| 6 | 앱을 만든다: 파일 넣기, 보내기, 뒤로 가기, 여백, 저장 확인, API 36, 16KB | 게임 | 1~4와 함께 | 0원 |
| 7 | 아이콘, 가로 그림, 화면 그림, 소개 글, 개인정보 처리방침 웹쪽을 만든다 | 게임(그림은 만든 사람이 고른다) | 1~4와 함께 | 0원 |
| 8 | Play Console 에 앱을 만든다. 패키지 이름을 정하고 ‘게임’, ‘무료’를 고른다 | 만든 사람 | 1일 | 0원 |
| 9 | 앱 내용 칸을 채운다: 처리방침, 광고, 대상 나이 18세 이상, 등급 설문, 데이터 보안 | 게임이 답을 써 두고 만든 사람이 낸다 | 1일 | 0원 |
| 10 | 내부 시험에 올려 본인 휴대폰 두세 대로 저장, 결제, 뒤로 가기를 본다 | 둘 다 | 2일 | 0원 |
| 11 | 시험할 사람 18명을 모은다. 학부모를 절반 이상 넣는다 | 만든 사람 | 3~10일(짐작). 3부터 함께 | 0원 |
| 12 | 비공개 시험을 올리고 심사를 기다린다 | 만든 사람 | 7일까지, 더 걸릴 수도 있다 | 0원 |
| 13 | 12명 이상이 14일 동안 이어서 한다. 의견을 적고 고친 판을 올린다 | 둘 다 | **14일** | 0원 |
| 14 | 정식 출시를 신청한다. 의견과 고친 것을 글로 답한다 | 만든 사람(답은 게임이 써 둔다) | 보통 7일 안 | 0원 |
| 15 | 정식판을 올리고 심사를 기다린다. ‘관리형 게시’를 켜 둔다 | 만든 사람 | 7일까지, 더 걸릴 수도 있다 | 0원 |
| 16 | 내는 날을 골라 누른다. 첫 주에는 후기와 튕김 기록을 날마다 본다 | 둘 다 | 1일 | 0원 |

**가장 빠른 날 셈:** 계정 확인 7일 + 첫 심사 7일 + 시험 14일 + 신청 7일 + 마지막 심사 7일 = 42일. 12월 24일부터 세면 2027년 2월 4일이다. 심사가 하루이틀에 끝나면 당겨지고, 거절이 한 번 나오면 1~2주 밀린다(짐작). 사업자등록과 통신판매업 신고가 늦어지면 광고만 있는 판으로 시험을 먼저 시작하고, 2,200원 상품은 번호가 나온 뒤에 켠다.

**그 뒤 달력:** 2027년 2월 1일 16KB, 2월 15일 메모리, 8월 31일 결제 라이브러리 8 종료. 처음부터 9로 만들면 2028년 8월까지 괜찮다.

구글에 내는 돈은 25달러 한 번이 전부다. 사업자와 신고에 드는 돈은 여기 들어 있지 않다.

## 11. 출처

모두 2026년 12월 24일에 열어 읽었다. 앞에 ○ 표시가 있는 것은 도구가 간추려 준 글로 읽었고, 나머지는 원문을 읽었다.

- G1. [새 개인 계정의 시험 요건](https://support.google.com/googleplay/android-developer/answer/14151465)
- G2. [나라별 요건(한국: 게임 등급, 사업자 번호, 전화번호)](https://support.google.com/googleplay/android-developer/answer/6223646)
- G3. [계정을 만들 때 내는 정보와 공개되는 정보, 통장 확인](https://support.google.com/googleplay/android-developer/answer/13628312)
- G4. [대상 연령과 앱 내용 설정](https://support.google.com/googleplay/android-developer/answer/9867159)
- G5. [앱 가격 정하기(무료와 유료 바꾸기)](https://support.google.com/googleplay/android-developer/answer/6334373)
- G6. [내부·비공개·공개 시험](https://support.google.com/googleplay/android-developer/answer/9845334)
- G7. [서비스 수수료](https://support.google.com/googleplay/android-developer/answer/112622)
- G8. [구글 한국 블로그: 한국 결제 수수료 5%](https://blog.google/intl/ko-kr/products/android-play-hardware/play-developer-update-2026-kr/)
- G9. [나라별 세금과 부가세](https://support.google.com/googleplay/android-developer/answer/138000)
- G10. [광고 정책](https://support.google.com/googleplay/android-developer/answer/9857753)
- G11. [Play Console 시작하기(나이, 25달러)](https://support.google.com/googleplay/android-developer/answer/6112435)
- G12. [개발자 신원 확인](https://support.google.com/googleplay/android-developer/answer/10841920)
- G13. [실제 휴대폰 확인](https://support.google.com/googleplay/android-developer/answer/14316361)
- G14. [개인 계정과 조직 계정](https://support.google.com/googleplay/android-developer/answer/13634885)
- G15. [목표 API 수준 요건](https://support.google.com/googleplay/android-developer/answer/11926878)
- G16. [목표 API 수준(개발자 문서)](https://developer.android.com/google/play/requirements/target-sdk)
- G17. [16KB 쪽 크기](https://developer.android.com/guide/practices/page-sizes)
- G18. [메모리 사용 기준(미리 보기)](https://support.google.com/googleplay/android-developer/answer/18852573)
- G19. [앱 만들기와 설정(글자 수, 패키지 이름)](https://support.google.com/googleplay/android-developer/answer/9859152)
- G20. [앱 크기 제한](https://support.google.com/googleplay/android-developer/answer/9859372)
- G21. [결제 라이브러리 버전 마감](https://developer.android.com/google/play/billing/deprecation-faq)
- G22. [결제 라이브러리 나온 날과 바뀐 것](https://developer.android.com/google/play/billing/release-notes)
- G23. [Play 앱 서명](https://support.google.com/googleplay/android-developer/answer/9842756)
- G24. [패키지 이름 등록](https://support.google.com/googleplay/android-developer/answer/16984799)
- G25. [웹뷰에 앱 안 파일 띄우기](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content)
- G26. [브라우저 기능 지원표(MDN, 구글 문서는 아니다)](https://github.com/mdn/browser-compat-data/blob/main/api/Navigator.json)
- G27. [안드로이드 16에 맞출 때 바뀌는 것](https://developer.android.com/about/versions/16/behavior-changes-16)
- G28. [유료 게임 체험판(개발자 문서)](https://developer.android.com/games/distribute/game-trials)
- G29. [결제 붙이기(3일 안에 알리기)](https://developer.android.com/google/play/billing/integrate)
- G30. [스팸 정책(웹뷰, 되풀이 앱)](https://support.google.com/googleplay/android-developer/answer/9899034)
- G31. [기능과 내용 정책](https://support.google.com/googleplay/android-developer/answer/9898783)
- G32. [가족 정책](https://support.google.com/googleplay/android-developer/answer/9893335)
- G33. [아이콘 규격](https://developer.android.com/distribute/google-play/resources/icon-design-specifications)
- G34. [콘텐츠 등급](https://support.google.com/googleplay/android-developer/answer/9859655)
- G35. [결제 정책](https://support.google.com/googleplay/android-developer/answer/9858738)
- G36. [사용자 데이터 정책(처리방침)](https://support.google.com/googleplay/android-developer/answer/10144311)
- G37. [데이터 보안 양식](https://support.google.com/googleplay/android-developer/answer/10787469)
- G38. [구글 광고 부품이 모으는 정보](https://developers.google.com/admob/android/privacy/play-data-disclosure)
- G39. [심사 준비(광고 신고)](https://support.google.com/googleplay/android-developer/answer/9859455)
- G40. [광고 ID](https://support.google.com/googleplay/android-developer/answer/6048248)
- G41. [한국의 다른 결제 제도](https://support.google.com/googleplay/android-developer/answer/11222040)
- G42. [유료 게임 체험판(도움말)](https://support.google.com/googleplay/android-developer/answer/16923846)
- G43. [가장 비싼 가격](https://support.google.com/googleplay/android-developer/answer/16247119)
- G44. [15% 수수료 신청](https://support.google.com/googleplay/android-developer/answer/10632485)
- G45. [낮아진 수수료와 나라별 날짜](https://support.google.com/googleplay/android-developer/answer/16954621)
- G46. [주문 처리와 지급](https://support.google.com/googleplay/android-developer/answer/137997)
- G47. [지급받는 가장 적은 액수](https://support.google.com/paymentscenter/answer/7163445)
- G48. [미국 세금 서류](https://support.google.com/googleplay/android-developer/answer/7163598)
- G49. [스토어 그림 규격](https://support.google.com/googleplay/android-developer/answer/9866151)
- G50. [이름·아이콘·설명 정책](https://support.google.com/googleplay/android-developer/answer/9898842)
- G51. [사전등록](https://support.google.com/googleplay/android-developer/answer/9859047)
- G52. [앱 게시와 심사 기간](https://support.google.com/googleplay/android-developer/answer/9859751)
- ○ G53. [구글 한국 블로그: 유료 게임 체험판](https://blog.google/intl/ko-kr/products/android-play-hardware/google-play-paid-games-updates-kr/)
- G54. [관리형 게시(나가는 날 고르기)](https://support.google.com/googleplay/android-developer/answer/9859654)
- G55. [나라별 확인 서류](https://support.google.com/googleplay/android-developer/answer/15633622)
