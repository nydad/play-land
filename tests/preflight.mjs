// 제출 전 검사가 정말로 멈추는지 임시 폴더에서 확인한다. 실제 광고·결제 서비스 또는 서명 키는 쓰지 않는다.
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { home, seatOf } from '../build/web.mjs'

const dir = mkdtempSync(join(tmpdir(), 'hakbumo-preflight-'))
const shop = join('game', seatOf('shop.js'))
let count = 0
function check(label, args, ok, match) {
  const result = spawnSync(process.execPath, ['build/app.mjs', ...args], { cwd: dir, encoding: 'utf8' })
  assert.equal(result.status, ok ? 0 : 1, label + '\n' + result.stderr)
  assert.match(result.stdout + result.stderr, match, label)
  console.log('○ ' + label)
  count++
}

try {
  for (const path of ['package.json', 'build/web.mjs', 'build/app.mjs', 'game/index.html', shop]) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    copyFileSync(join(home, path), join(dir, path))
  }
  const src = readFileSync(join(dir, shop), 'utf8')
  function plan(way, seller, fake, item = 'example') {
    // 예시 값은 형식만 시험한다. 광고 SDK는 실행하지 않는다.
    const make = (n) => {
      const id = 'ca-app-pub-' + (fake.includes(n) ? '3940256099942544' : '0000000000000000')
      return { app: id + '~0000000000', unit: id + '/0000000000' }
    }
    const mock = {
      way,
      items: { ads: item, unlock: 'example2' },
      ads: { android: make('android'), ios: make('ios') },
      seller: { name: seller ? '시험용' : '', mail: seller ? 'nobody@example.invalid' : '' },
    }
    writeFileSync(
      join(dir, shop),
      src.replace(/const shopPlan = \{[\s\S]*?\n\}/, 'const shopPlan = ' + JSON.stringify(mock, null, 2)),
    )
  }
  check('산출물 폴더 없음', ['check'], false, /검사할 APK/)
  mkdirSync(join(dir, 'build/out/review'), { recursive: true })
  check('그림 폴더만 있는 상태', ['check'], false, /검사할 APK/)
  writeFileSync(join(dir, 'empty.apk'), '')
  check('비어 있는 APK', ['check', 'empty.apk'], false, /APK 또는 AAB 파일/)
  writeFileSync(join(dir, 'fake.aab'), 'this is not a bundle')
  check('번들 형식이 아닌 파일', ['check', 'fake.aab'], false, /BundleConfig/)
  plan('ads', false, ['android', 'ios'])
  check('판매자와 시험 번호', ['preflight'], false, /판매자[^]*android 광고[^]*ios 광고/)
  plan('ads', true, ['ios'])
  check('안드로이드 설정만 갖춤', ['preflight', 'android'], true, /소스 설정만/)
  check('아이폰이 시험 번호', ['preflight'], false, /ios 광고/)
  check('지원하지 않는 대상', ['preflight', 'web'], false, /android 또는 ios/)
  plan('ads', true, [], ' ')
  check('상품 ID 누락', ['preflight'], false, /상품 ID/)
  plan('unlock', true, ['ios', 'android'])
  check('광고를 쓰지 않는 방식', ['preflight'], true, /소스 설정만/)
  plan('other', true, [])
  check('지원하지 않는 판매 방식', ['preflight'], false, /판매 방식/)
  plan('ads', true, [])
  check('두 플랫폼 설정 형식', ['preflight'], true, /소스 설정만/)
  console.log('출시 전 검사 도구 ' + count + '개 통과')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
