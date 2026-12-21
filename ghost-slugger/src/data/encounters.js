// Each string is one stretch of road. Spaces separate entrances. The
// letters are CAST keys (data/route). Uppercase is a rear entrance.
// Keep this score separate from the 5.2 formation on disk, so a credit
// already in progress keeps its original squads until the next district.
// prettier-ignore
const formations = [
  [ // 시장 · 양반탈을 날린 뒤 제웅으로 궁수를 겨눈다.
    't짚t 짚ku 9짚jT 7쇠tTt', // 시장 입구
    '짚kt 9T8tY v독9t KuTt', // 포장마차
    '독팽y9짚Y tut독8B', // 옹기 계단
    '8v 독K독9t J독8Y', // 가마터 고개
    'st9 짚ku8백b 독yK', // 철공소
    'm짚9t Yk 9k팽bs ts7독', // 용광로 행렬
    '7Y팽vks T8독', // 유니폼 골목
    'd9tKb 8독달7Ut y짚k8u', // 심야 포차
    '90vT8 독T', // 배트 공방
    '팽k9U0 t짚Yuk0 tB', // 타격 연습장
    'm짚TsT0t 팽k90 uT', // 외야 그물
    'u쇠 K9Yb달 tTy Y백js9 Tk', // 등불 골목
    'b쇠팽T9 짚Yt', // 청사초롱 비탈
    'k9Tkt 쇠B s7T', // 장승 거리
    'd9kttT 0kK k7짚u달', // 장승 앞
  ],
  [ // 야구장 · 팽이와 쌍둥이를 관중석으로 보낸다.
    '3x9짚kV3 독ts3Tk', // 네온 오락실
    '33팽 x7tu독 tK3', // 메달 코너
    'nx팽3v t독Kb3 T3', // 핀볼 지옥
    '0tYxk x짚 vx쇠T', // 백금 잭팟
    'mx9t b짚팽tKv독 3t', // 잠실 뒷골목
    '쇠짚 8k달 Vx3h 쇠t k9', // 송파 탈마당
    '탈Y 3팽탈n3T', // 풍물패 길목
    'd쇠kx탈 Y0탈달짚', // 사자춤 마당
    'sT3짚nx쇠t t0U', // 회전 범퍼
    '3mTm9K 팽독jX3', // 강철 구슬
    'k팽Yu h8쇠93 yT백t', // 회전목마
    'i3 Tyd0쇠팽 3sTtu', // 카니발
    'g93달Yx 7n짚b y쇠t', // 구장 계단
    'nkT3 0팽N', // 매표소 앞
    'xyYk0 nt3sT0v', // 외야 관중석
    'dk0 U짚팽j3Nb x3t0', // 더그아웃
  ],
  [ // 막차 · 방패연 사이로 파고드는 승객들.
    'c4연ceT 4짚y Yct4', // 역 광장
    'eTc4 iX4짚연t4N', // 환승 계단
    'o짚44kcU esC 팽cj 4Y3', // 분실물 통로
    'cx4 Kk백짚', // 지하 개찰구
    'm4연ts4 독U cmv3t4', // 지하 상가
    'c4Krs C4팽K', // 환승 통로
    'iC4 d쇠T백k 4Fe', // 승강장 끝
    'hc k4a3u연 eY4 k독h4Tt', // 정비창
    'vk연tgj 4짚ttC', // 전철 지붕
    'n연4Cto g4짚', // 무인 운전
    'cE4cyiT tce4tN', // 연결 통로
    'ecr 4e4C짚c k4T', // 막차
    'io4TY k연n T4ugs 쇠t', // 협곡 철교
    '4jC ei k4U짚백N', // 기관차 지붕
    'me 연mk4 UcktC', // 선로
    'gc4팽oe4 Cus짚43', // 벼랑 끝
  ],
  [ // 강변 · 물가를 따라 떡메가 땅을 울린다.
    't5 W연5yr짚 wlU5', // 벚꽃 둑길
    'kl5W gsT독yQu wb연달 K', // 강변 노점
    'm5we연W 달p쇠5tt', // 잉어 나루
    'l연YqfkT 5l 쇠Q', // 잉어 잔교
    'rY5 짚연iQ5y', // 연못 다리
    'z쇠5Tn r달5 Lw짚 5l', // 물안개 잔교
    'm연w5 m5wU c독4K', // 한강 공원
    '5dlgmcKt 연nQy54q zt', // 폭포수
    'p탈5달 wwK5짚wT', // 달빛 사냥터
    'eq 쇠5f4달K nw c5Y', // 연잎 여울
    'fWi rqoQ ys5Y짚달', // 달맞이 나루
    'g쇠5Wl 5연', // 연등 선착장
    'iyQwp탈q 5연달5짚4', // 새벽 안개
    'mcw 달mw kQu5lw', // 연화정
    'z5 연No쇠k4', // 연꽃 다리
    'glc5l5 Cf쇠k 5달pg4t', // 월하정
  ],
  [ // 산업 도로 · 철구 아래 백정탈의 칼을 유도한다.
    'gc 팽6o 짚cerUy6', // 산동네
    'c6Kv gh백독 akaT', // 일몰 크레인
    'mc36mnC 1 g6팽T짚', // 공중 발판
    'l6rc g백K', // 경비 초소
    'o독연6fc백1 ap5tg3X짚', // 화물 승강기
    'iy 1팽ue3rY 독kCz', // 승강기 상부
    'e1Nrf j백y niT쇠6', // 송전탑
    'g6C짚 e백6G', // 상공 공사장
    'gky 6s 백ct6N쇠', // 철골 비계
    'mk6 팽nhT독', // 송풍구
    'id연 6lyeTi kY3', // 발전실
    'gk 6짚 a4백vr 6Ko', // 공사장 비계
    '1G6 백oc 쇠6ksTt', // 해체 작업대
    'cGk6백s T6', // 기중기 꼭대기
    'i6Y1fn yT a쇠3팽6', // 옥상 난간
    'dgk6n백T e6짚gk6', // 피뢰침
  ],
  [ // 인왕산 · 산길의 추격과 달집놀이.
    'm탈 wK6pl 짚2달6u', // 산 어귀
    'fiw6o쇠 K52 n6연C', // 대나무 숲
    'mww2lC5 fw팽짚', // 호랑이 오솔길
    '2e백w 6lW', // 돌탑 고개
    'f연W 달ln6C 5wY 1', // 돌무지 끝
    'dwTK2w독C zk백5gn 6T', // 산성 주막
    'cuKe n6쇠5달 2z6T', // 망루
    'mg66n2 짚1euT6팽', // 옛 성벽
    'lgT6 nk6 u달Y탈', // 월식
    'o쇠K1팽 wn5', // 불가마 해자
    'aW 6g 짚6백6uwK5', // 산신 오름길
    'o쇠k6 2연6W짚 zkt1a6c T', // 굿당 계단
    'f연i61c N62k탈W', // 월식 너덜길
    'pkC1백 쇠T', // 산신 제단
    'mw6 연mn 5t1p6T', // 귀면 성문
    'iyF6e쇠달 u6rC 1팽', // 정문
    'dg k62kw6 백gwT달', // 흑범의 뜰
  ],
]
// A crew arriving with its captain puts the threat in play immediately.
// He cannot be skipped even if all of his escorts are already down.
const leadFromFront = [[], [3], [8, 13], [3], [3, 12], [8, 13]]
// A rear entrance is a real escape from a pincer, not another invisible
// wall. In these stretches, run past the stragglers into the next fight.
const moving = [
  [5, 9, 10],
  [4, 6, 10, 14],
  [1, 5, 10, 11, 14],
  [2, 6, 9, 13],
  [2, 5, 9, 13, 14],
  [2, 7, 9, 12, 15],
]

// The yard at the top of the market is on the far side of the cart.
// A successful impact opens the diagonal across it (see sim/path.js).
export const highRoad = [168, 0, 108, -35, 122, -45, 232, 0]

const fields = [
  { 0: 'basket', 1: 'cart', 14: 'cart' },
  { 0: 'fence', 9: 'fence', 14: 'fence' },
  { 5: 'doors', 10: 'doors', 11: 'doors' },
  { 0: 'river', 7: 'river', 13: 'river' },
  { 1: 'chain', 2: 'chain', 7: 'chain' },
  { 0: 'stones', 7: 'stones', 14: 'stones' },
]

export function encounter(stage, index) {
  const groups = formations[stage][index].split(' ')
  const sizes = groups.map((g) => g.length)
  const field = fields[stage][index]
  const run = moving[stage].includes(index)
  const front = leadFromFront[stage].includes(index)
  const limit = index === 0 && !stage ? 6 : Math.min(8, Math.max(run ? 6 : 5, Math.max(...sizes) + 1))
  return { groups, run, front, limit, field }
}
