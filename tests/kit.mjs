// 시험들이 함께 쓰는 작은 도구. 게임 파일은 하나도 읽지 않는다.
export function stop(text) {
  console.error('✕ ' + text)
  process.exit(1)
}
// 화면에 나간 글에서 사람 눈에 바로 띄는 흠을 찾는다.
const pairs = '이에요/예요 이랑/랑 으로/로 이네/네 이야/야 이라/라 이다/다 이/가 은/는 을/를 과/와 아/야'.split(' ')
const looseParticle = /(?:이\(가\)|은\(는\)|을\(를\)|과\(와\)|\(으\)로|\(이\)랑)/
export function flaws(text) {
  const found = []
  if (typeof text !== 'string') return [`글이 아니라 ${text === null ? 'null' : typeof text}`]
  const tag = /\{[^}]*\}?/.exec(text)?.[0]
  if (tag) found.push(`이름표가 그대로 '${tag}'`)
  const pair = pairs.find((p) => text.includes(p)) || looseParticle.exec(text)?.[0]
  if (pair) found.push(`조사 짝이 그대로 '${pair}'`)
  const junk = /undefined|NaN|\[object|=>|\bnull\b|\bfunction\b|\bInfinity\b/.exec(text)?.[0]
  if (junk) found.push(`글에 '${junk}'`)
  if (!text.trim()) found.push('빈 글')
  return found
}

// 같은 문제가 수백 판에서 나와도 한 줄로 모으고, 처음 나온 자리를 보여 준다.
export function ledger() {
  const rows = new Map()
  return {
    add(what, where) {
      const row = rows.get(what)
      if (row) row.n++
      else rows.set(what, { n: 1, where })
    },
    get size() {
      return rows.size
    },
    print(limit = 40, mark = '✕') {
      const list = [...rows].sort((a, b) => b[1].n - a[1].n)
      for (const [what, { n, where }] of list.slice(0, limit)) console.log(`${mark} ${what} · ${n}번 · 처음 ${where}`)
      if (list.length > limit) console.log(`  … 그 밖에 ${list.length - limit}가지`)
    },
  }
}
// 규칙 시험의 틀. 하나가 틀려도 나머지를 끝까지 본다.
// --part 2/3 이면 시험을 셋으로 나눠 그 둘째 몫만 본다. --only 큰일 이면 이름에 ‘큰일’이 든 것만 본다.
const optionOf = (name) => process.argv.find((a, i) => process.argv[i - 1] === name) || ''
export function suite(name) {
  let passed = 0,
    count = 0
  const failed = [],
    [part, parts] = (optionOf('--part') || '1/1').split('/').map(Number),
    only = optionOf('--only')
  return {
    test(title, work) {
      if (only ? !title.includes(only) : count++ % parts !== part - 1) return
      try {
        work()
        passed++
        console.log('○ ' + title)
      } catch (error) {
        failed.push(title)
        console.log('✕ ' + title + '\n    ' + String(error.stack || error).split('\n').slice(0, 6).join('\n    '))
      }
    },
    finish() {
      console.log(`\n${name}: ${passed}개 통과` + (failed.length ? `, ${failed.length}개 실패` : ''))
      if (failed.length) process.exitCode = 1
    },
  }
}
export const countArg = (def) => {
  const n = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)))
  return n > 0 ? n : def
}
