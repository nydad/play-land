'use strict'
// 열어 둔 화면이 옛 판이면 알려 준다. 며칠씩 켜 둔 화면은 새로 고치기 전까지 옛 글과 옛 규칙으로 돈다.
// 판 번호는 web.mjs 가 적는다. 소스로 연 판과 한 파일 판에는 없어서 아무 일도 하지 않는다.
const versionTag = document.querySelector('meta[name="game-version"]')
const gameVersion = versionTag?.content || ''
let freshAt = 0
let freshSkip = ''
const laterVersion = (a, b) => {
  const x = a.split('.').map(Number),
    y = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0)
  return false
}
function sayFresh(found) {
  if (found === freshSkip || document.getElementById('fresh')) return
  const box = document.createElement('div')
  box.id = 'fresh'
  box.setAttribute('role', 'status')
  box.innerHTML = '<p><b>게임이 새로 바뀌었어요.</b> 새로 고치고 ‘이어하기’를 누르면 하던 데서 이어져요.</p><button>새로 고침</button><button>나중에</button>'
  const [go, later] = box.querySelectorAll('button')
  go.onclick = () => location.reload()
  later.onclick = () => {
    freshSkip = found
    box.remove()
  }
  document.body.append(box)
}
async function lookFresh() {
  if (!versionTag?.hasAttribute('data-live') || navigator.onLine === false || Date.now() - freshAt < 6e5) return
  freshAt = Date.now()
  try {
    // 앞의 4KB만 받는다. 범위를 적은 요청은 오프라인 저장(sw.js)도 건드리지 않아서 늘 웹에 있는 판을 본다.
    const page = await fetch('./?look=' + freshAt, { cache: 'no-store', headers: { Range: 'bytes=0-4095' } }),
      found = /name="game-version" content="([\d.]+)"/.exec(await page.text())?.[1]
    if (page.ok && found && laterVersion(found, gameVersion)) sayFresh(found)
  } catch {
    // 인터넷이 끊겼으면 다음에 다시 본다.
  }
}
if (versionTag?.hasAttribute('data-live')) {
  setTimeout(lookFresh, 8000)
  setInterval(lookFresh, 18e5)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && lookFresh())
}
