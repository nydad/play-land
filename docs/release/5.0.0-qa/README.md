# 학부모 1회차 5.0.0 검수 자료

**[최종 검수 PDF](report.pdf)** · [출시 판단](LIVE.md) · [비교작과 표본](PEERS.md) · [실제 버튼 입력](evidence/clicks.csv) · [72쌍 비교](evidence/pace-summary.csv)

2026년 12월 25일 기준이다. [검수 의견과 수정 커밋](../5.0.0-review.md)에서 시작한다. 통합에는 `codex/hakbumo-500-safety` 한 브랜치만 필요하다. 아래 표는 개인 이름이나 실제 수험생 기록을 쓰지 않았다. 출시는 보류하고 수정 후보로 비공개 테스트를 진행하는 것을 권한다.

[최신 진행 멈춤과 수정 커밋](NEXT.md) · [비교작 조사와 평가 기준](PEERS.md) · [초기 게임성 20항목](FUN.md)

[실제 재미 점수 기록과 집계](PLAYTEST.md) · [기록 도구](playtest.html)

## 검수 결과를 읽는 순서

1. [위험과 개선 과제 24건](actions.csv)을 우선도에 따라 확인한다. P0는 유료 공개 전 실제 증거가 필요한 항목이다. P1은 플레이를 막거나 선택을 오해하게 하는 문제, P2는 대사와 편집 검토다. 후보에서 고친 것과 외부 확인이 필요한 것을 구분했다.
2. [원본과 수정본 그림 101개](images.csv)와 [수정본 기준 757칸](cells.csv)으로 바뀐 그림을 확인한다. 원본은 98개 731칸이다. 시트 코드와 본문의 칸 번호는 0부터 시작하고 CSV의 사람이 읽는 칸 번호는 1부터 시작한다. 예를 들어 `moments2:1`은 표의 2번 칸이다. 알파와 가장자리 수치는 참고용이다.
3. [형편·진행별 추세](groups.csv), [432판의 결말과 자원](cohort.csv), [월별 속도](months.csv), [등장한 사건](events.csv)을 함께 본다. `자동 통과 제외 경험`은 그 사건이 자동으로 넘어가지 않은 판수다. 사건의 모든 선택지를 눌렀다는 뜻은 없다.
4. [고3 시작 가족 48행](start48.csv), [수시 원서 묶음](envelopes.csv), [원서별 실제 표시·결과](calibration.csv)를 확인한다. 24개 난수 × 3형편에서 각 4묶음으로 288차례 진행했다. 1,616장은 일반대 수시 원서로, 같은 집의 같은 학과가 포함된다. 충원 예정은 최종 등록과 다르다.
5. [가족을 이은 24계보](relay.csv)에는 각 세대에만 나오는 이야기 수와 이어받은 비용이 있다. [정적 경고 228건](story-warnings.csv)은 편집과 재현의 출발점이다. 해당 행의 표본 칸이 비어 있으면 별도 대조를 하지 않은 항목이다. 0은 조사한 표본에서 관측하지 못한 경우다.
6. 다음 단계에 [실기기 점검표 48행](device-gates.csv)과 [성인 12명 관찰표](playtest.csv)를 사용한다. 미실시 상태인 서식이다. 참여 동의와 후속 연락 동의는 분리해 받는다. 실제 자녀·학교·상담 내용, 스토어 계정, 구매 토큰, 원본 저장을 표에 적거나 Git에 올리지 않는다.

## 읽을 때 주의할 숫자

- 주 분석 기준은 원본 `0a2c23ef`다. 첫 난수는 510007이고 7919씩 늘렸다. 난수와 부모·자녀 조합은 묶여 있다. 432판은 24개의 독립된 출발 난수를 재사용한 결과다. 성별의 효과나 이용자 비율을 추정할 수 없다.
- 형편 값 0·1·2는 넉넉한 집·맞벌이 집·빠듯한 집이다. 돈의 단위는 만 원이다. 등급은 작을수록 좋다. `비자동통과96`은 처음 96개월에 자동 통과 대상이 아니었던 대기 항목 수다. 한 화면에도 여러 번의 입력이 필요할 수 있다.
- 같은 가구를 놓고 자동 진행 방식을 달리하면 진행 중 소비하는 난수와 이후 사건이 달라진다. 자동 입시 지원까지 포함하는 내장 진행 방식과 `tests/flow.mjs`의 간단한 규칙은 다르다. 두 집계의 분모를 섞지 않는다.
- 게임 속 지원 등급은 원서를 쓸 때의 표시다. 수능 최저 충족, 면접 진출과 시험 포기, 최초·충원과 등록을 각각 해석한다. 무리·소신·적정·안정 등급의 빈도를 실제 대학 합격률로 읽지 않는다.
- 초등 첫 3분에 10명 이상이 도움 없이 진행하고 첫 15분에 9명 이상이 아이의 희망과 선택 비용을 설명하는지 살핀다. 졸업까지 한 참여자의 다음 날 회상은 12명 가운데 8명을 내부 기준으로 제안했다. 12명의 답만으로 가격이나 매출을 정하지 않는다.

## 엔진 실험 재현

`0a2c23ef`와 `1e4baef9`를 그대로 읽어야 원래 검수와 비교할 수 있다. 별도 작업 폴더를 사용한다. 현재 브랜치에서 다른 사람의 코드를 되돌릴 필요는 없다. 아래는 검수 자료를 포함하는 저장소의 루트에서 실행한다. Node 24와 Python 3의 표준 라이브러리를 쓴다. 실행에 시간이 걸린다.

```bash
QA="$PWD/docs/release/5.0.0-qa/replay"
RUN="$(mktemp -d)"
git worktree add --detach "$RUN/base" 0a2c23ef
git worktree add --detach "$RUN/review" 1e4baef9
mkdir -p "$RUN/sim" "$RUN/verification"
(
  set -e
  cd "$RUN/base"
  node "$QA/qa_runs.mjs" 24 > ../sim/runs.ndjson
  node "$QA/application.mjs" 1 > ../sim/app-test.ndjson
  node "$QA/application.mjs" 23 1 > ../sim/app-rest.ndjson
  node "$QA/calibration.mjs" 24 > ../sim/calibration.ndjson
  cd ../review
  node "$QA/relay.mjs" 24 > ../sim/relay.ndjson
  cd ..
  python3 "$QA/analysis.py" sim/runs.ndjson verification
  python3 "$QA/apps.py" verification final
  python3 "$QA/detail.py" verification
)
```

집계 폴더는 `$RUN/verification`이다. 위 절차는 `cohort`, `groups`, `months`, `events`, `envelopes`, `calibration`, `relay` 일곱 표를 만든다. 본문의 다른 검사와 출시 차단 근거는 [커밋별 실행 지침](../5.0.0-review.md)을 따른다. CSV는 한글 프로그램에서 바로 열 수 있도록 UTF-8 BOM을 포함했다.
