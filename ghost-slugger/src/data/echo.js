// A voice from the street on the next visit. No effect on the deal,
// enemy RNG or daily mode. The original cards still carry the story.
const warnings = [
  '문짝에 누가 써 놨다. 돌진 직전에 옆줄로!',
  '관중석에서 외친다. 두억이가 화나면 공이 또 와!',
  '막차 안내입니다. 명부는 차사 발밑에 놓아 주세요.',
  '뱃사공이 귀띔한다. 금빛 꽃은 쳐서 돌려보내.',
  '고물상이 소리친다. 빛나는 쇳덩이부터 쳐!',
  '돌탑에 발톱 자국이 남았다. 범이 닿기 직전에 굴러.',
]
export function streetEcho(run, last, fallback) {
  if (!last || !run.stitches || run.demo || run.daily) return fallback
  const stage = run.stage
  if (last.boss && last.stage === stage) return warnings[stage]
  if (!stage && last.blank) return '도깨비가 손짓한다. 마름모로 와서 금빛에 쳐!'
  if (last.miss === stage) return '놓친 CROWN이 또 보인다. 이번엔 엽전을 쳐서 돌려줘.'
  if (!stage) {
    if (last.crowns === 6) return '가게마다 CROWN이 하나씩, 여섯 개가 걸렸다.'
    if (last.feast) return '단지 하나로 셋을 맞혔다며? 시장에 소문 다 났어.'
    if (last.won) return '장승이 눈을 비빈다. 분명 아까 해가 떴는데.'
    if (last.stage > 0) return '지난밤 발자국이 시장 밖까지 이어진다.'
  }
  if (stage === 5 && last.won) return '흑범이 웃는다. 오늘도 내게서 아침을 뺏으러 왔나.'
  return fallback
}
