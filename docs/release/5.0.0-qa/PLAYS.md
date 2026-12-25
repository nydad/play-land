# 9장 인계 · 새 놀이 아홉 장면과 졸업생 아이콘

기준 `hakbumo-app@577d6f3c`. [그림 브랜치에서 바뀐 세 파일](https://github.com/nydad/play-land/compare/577d6f3c...cc680a44)을 확인한다. [장면 시트](https://github.com/nydad/play-land/commit/d6e8e79a)와 [졸업생](https://github.com/nydad/play-land/commit/cc680a44)을 나눠 올렸다. 요청 두 장 모두 완료했다. 화면 연동과 배포용 파일 갱신은 통합 쪽에 남겼다.

## 플레이에서 먼저 확인할 것

![여행부터 발표회까지 아홉 칸](evidence/moments8.jpg)

같은 그림이어도 어느 타이밍에 놓느냐에 따라 벌써 결과를 알려 주거나 아이를 두 명으로 만들 수 있다. 칸 번호는 왼쪽 위부터 1로 센다. 사진처럼 온전히 보여 주는 경우와 인물을 겹쳐도 되는 경우를 구분한다.

| 칸 | 연결할 때 | 피할 조합 |
|---:|---|---|
| 1 | `ui-trip.js`에서 차가 출발한 뒤의 도로 또는 길을 잘못 든 때 | 어른 둘이 탄 차다. 혼자 떠나는 집은 기존 장면을 쓴다. 운전 중 주인공을 한 명 더 얹지 않는다. |
| 2 | `stop`과 `halt`의 휴게소 | 트렁크와 줄이 양쪽에 있어 인물 없이도 이야기가 통한다. 바다 도착 뒤에는 쓰지 않는다. |
| 3 | `ui-match.js` 수영 대회 시작과 관중석 | 레인은 여섯 줄이다. 선수의 순위를 미리 보이지 않는다. |
| 4 | 수영장 벽을 짚고 기록을 확인하는 순간 | 옆 레인으로 벗어나 실격했으면 정상 도착한 컷을 건너뛴다. 수영모 위에 교복 인물을 얹지 않는다. |
| 5 | 100미터의 결승선 순간 | 끊어진 테이프가 보인다. 출발 준비, 신발을 고르는 때, 중간 순위에는 기존 운동장이 자연스럽다. |
| 6 | 결과를 발표한 뒤 `place === 1`인 우승 | 2·3등과 실격은 별도다. `place < 4`만으로 금메달을 내면 스크린샷과 글이 모순된다. |
| 7 | `voteCount` 개표 장면 | 선거 전날 밤은 부엌, 투표함 위에는 별도 초상화를 얹지 않는다. |
| 8 | 시험장에 들어갈 때 또는 지난 일의 회상 | `o-contest`의 본문은 **이틀 뒤 저녁**이다. 새 미니게임을 되살리거나 밥상을 교문으로 바꾸지 않는다. |
| 9 | 발표를 마친 뒤 두 보호자가 함께 박수치는 때 | 발표 전 위기인 `o-band` 첫 화면, 혼자 온 보호자와 맞지 않는다. |

## 졸업생

![웹과 모바일 조합 미리보기](evidence/graduate.jpg)

기존의 합성 원본은 검사에서 아래와 좌우로 옷이 이어지지 않았다. 새 전경의 위 60줄은 모두 완전 투명하고, 아래 2줄과 양끝 아래 60픽셀의 불투명 비율은 각각 100%다. 모자 꼭대기는 y=203이고 입의 아래가 약 y=595다. 48픽셀에서 노란 별 핀, 눈, 입이 보이고 표지판과 노란 술은 입과 눈을 가리지 않는다.

- 장면은 1672×941 RGB, 475,492바이트. 시트 가장자리의 섞임을 줄이려고 경계에서 안쪽 2픽셀을 여유로 잡았다. 졸업생은 1024×1024 RGBA, 661,106바이트. 도구가 하늘·꽃·표지판을 얹는다.
- 그림 검사용 사본에서 [11번 한 줄](candidates/11-moments8-check.patch)을 더해 등록했다. 검사 74장 통과, 게임 등록 72장, 스토어 전용 2장. 기존 시트를 다시 압축하지 않았다. 그림 브랜치의 `artlist.js`는 등록기가 추가한 `moments8` 한 줄만 다르다.
- 별도 작업 복사본에서 아래 아이콘 도구 2개를 돌려 웹 6개, 안드로이드 3개, iOS 4개, 스토어 2개를 확인했다. 실제 기기 마스크와 스토어 심사는 별도다. `tools/icon_front.py`를 다시 돌리면 이전 합성 전경으로 바뀐다.

## 통합 후 재현

아래는 검사 표에 아직 `moments8`이 없을 때다. 이미 들어갔다면 11을 생략한다. 도구가 같은 그림을 다시 압축하는 경우가 있어 원본과 별도인 작업 복사본에서 검사하고 대상 파일만 받는다.

```sh
QA=docs/release/5.0.0-qa
git apply --check "$QA"/candidates/11-moments8-check.patch
git apply "$QA"/candidates/11-moments8-check.patch
python3 tools/art_check.py --only moments8 --preview /tmp/moments8.png
python3 tools/art_check.py --only icon-front --preview /tmp/icon-front.png
python3 tools/art_check.py
node tools/icons.mjs --look /tmp/hakbumo-web.png
node tools/app_icons.mjs /tmp/hakbumo-mobile.png
git diff --stat
```

[현재 검수와 통합 순서](NEXT.md)
