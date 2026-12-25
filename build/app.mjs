// 게임을 휴대폰 앱으로 싼다. 앱 ID, 이름, 판 번호는 package.json 에, 파는 방식과 광고 번호는 game/screen/shop.js 의 shopPlan 에 있다.
//   node build/app.mjs www [폴더]   앱에 들어갈 게임 파일만 만든다. 보통은 build/out/www
//   node build/app.mjs sync         www 를 만들고 안드로이드와 아이폰 틀에 넣는다
//   node build/app.mjs apk          시험용 APK. 휴대폰에 바로 깔아 본다
//   node build/app.mjs aab          구글 플레이에 올릴 AAB. android/keystore.properties 가 있으면 서명하고, 없으면 서명 안 한 것을 만든다
//   node build/app.mjs check [파일] 만든 파일의 목표 API, 권한, 16KB 정렬, 서명을 살핀다
//   node build/app.mjs preflight [android|ios] 스토어에 올리기 전 소스 설정만 검사한다
// 만든 것은 build/out 에 모인다. 필요한 것: Node 24, JDK 21, 안드로이드 SDK(platforms;android-37.0, build-tools;37.0.0).
// SDK 자리는 ANDROID_HOME 이나 android/local.properties 로 알린다. 한글이 든 폴더 안에서는 Gradle 이 파일을 못 찾을 수 있다.
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { build as buildWeb, codeOf, direct, home, swap } from './web.mjs'

const windows = process.platform === 'win32',
  json = (file) => JSON.parse(readFileSync(file, 'utf8')),
  outDir = join(home, 'build/out')
const stop = (text) => {
  throw Error(text)
}

// ── 이름표 ──────────────────────────────────────────────
const { version, app, dependencies } = json(join(home, 'package.json'))
if (!app?.id || !app?.name) stop('package.json 에 "app": { "id", "name", "build" } 가 없다.')
if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(app.id)) stop(`앱 ID ${app.id} 는 안드로이드가 받지 않는 꼴이다.`)
const [major, minor, patch] = version.split('.').map(Number),
  build = app.build ?? 0
if ([major, minor, patch, build].some((n) => !Number.isInteger(n) || n < 0 || n > 99)) stop(`판 번호 ${version} (build ${build}) 의 각 자리는 0부터 99까지다.`)
// 스토어는 올릴 때마다 더 큰 번호를 원한다. 5.0.0 의 0번째 빌드는 5000000 이다. 같은 판을 다시 올릴 때는 app.build 를 하나 올린다.
export const about = { id: app.id, name: app.name, version, code: major * 1e6 + minor * 1e4 + patch * 100 + build }

// 파는 방식은 게임 파일에 적힌 것을 그대로 읽는다. 앱 번호는 안드로이드와 아이폰 설정에도 들어가야 한다.
export function planOf(source = codeOf('shop.js')) {
  const text = /const shopPlan = (\{[\s\S]*?\n\})/.exec(source)?.[1]
  if (!text) stop('shop.js 에서 const shopPlan = { … } 를 찾지 못했다.')
  return JSON.parse(JSON.stringify(runInNewContext('(' + text + ')')))
}
const plan = planOf(),
  sellsAds = plan.way === 'ads',
  testing = 'ca-app-pub-3940256099942544'
for (const [name, { app: id, unit }] of Object.entries(plan.ads))
  if (!/^ca-app-pub-\d{16}~\d{10}$/.test(id) || !/^ca-app-pub-\d{16}\/\d{10}$/.test(unit)) stop(`shopPlan.ads.${name} 의 번호 꼴이 다르다. 앱 번호에는 ~ 가, 광고 자리 번호에는 / 가 들어간다.`)

const plugins = Object.keys(dependencies).filter((name) => !/^@capacitor\/(android|ios|core)$/.test(name) && (sellsAds || !/admob/.test(name)))
const config = {
  appId: about.id,
  appName: about.name,
  webDir: 'build/out/www',
  backgroundColor: '#262340',
  loggingBehavior: 'debug',
  zoomEnabled: false,
  server: { errorPath: 'old.html' },
  // 광고 없이 파는 방식이면 광고 도구가 앱에 아예 들어가지 않는다.
  includePlugins: plugins,
  android: { minWebViewVersion: 105 },
  ios: { contentInset: 'never', allowsLinkPreview: false },
  // 여백은 안드로이드는 MainActivity, 아이폰은 App.swift 가 맡는다. 여기서는 막대의 글자만 밝게 한다.
  plugins: { SystemBars: { insetsHandling: 'disable', style: 'DARK' } },
}

function run(command, args, cwd = home) {
  console.log(`\n▶ ${relative(home, cwd) || '.'}: ${command.split(/[\\/]/).at(-1)} ${args.join(' ')}`)
  if (spawnSync(command, args, { cwd, stdio: 'inherit', shell: windows }).status !== 0) stop('여기서 멈췄다.')
}

// ── 앱에 들어갈 파일 ────────────────────────────────────
// 비어 있는 칸은 스토어에 이미 나오는 정보로 안내한다. 만든 사람이 shopPlan.seller 를 채우면 그 값이 들어간다.
export function fillPolicy(text) {
  const { name, mail } = plan.seller
  return text
    .replaceAll('{{만든이}}', name || '스토어의 앱 소개에 적힌 개발자')
    .replaceAll('{{메일}}', mail ? `<a href="mailto:${mail}">${mail}</a>` : '스토어의 앱 소개에 적힌 이메일')
}
// 오픈소스 고지. 앱에 들어가는 것들의 허락서를 그대로 모은다.
function notices() {
  const line = '\n\n' + '─'.repeat(24) + '\n\n',
    parts = [
      '이 앱에는 아래의 오픈소스가 들어 있어요. 저마다의 이용 조건을 그대로 옮겨 적어요.\n\n' +
        [...Object.keys(dependencies), '@capacitor/synapse', '@webview-native-ui/engine'].join('\n') +
        '\nAndroidX, Kotlin, Google Play Billing 연결 도구\nGalmuri11 글꼴',
    ]
  for (const name of [...Object.keys(dependencies), '@capacitor/synapse', '@webview-native-ui/engine']) {
    const at = join(home, 'node_modules', name)
    if (!existsSync(at)) continue
    const file = readdirSync(at).find((f) => /^licen[cs]e/i.test(f)),
      { license, version: v } = json(join(at, 'package.json'))
    parts.push(`${name} ${v} (${license})\n\n` + (file ? readFileSync(join(at, file), 'utf8').trim() : ''))
  }
  parts.push('AndroidX, Kotlin (Apache License 2.0)\n\n' + readFileSync(join(home, 'build/app/apache-2.0.txt'), 'utf8').trim())
  parts.push('Galmuri11\n\n' + readFileSync(join(home, 'game/assets/LICENSE.txt'), 'utf8').trim())
  return parts.join(line) + '\n'
}
export function www(out = join(outDir, 'www')) {
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  buildWeb({ out })
  if (!readFileSync(join(out, readdirSync(out).find((f) => /^game-.*\.js$/.test(f))), 'utf8').includes('const nativeApp')) stop('게임에 native.js 가 없다. index.html 에서 older.js 다음에 부른다.')
  // 보내기 링크에 쓰는 그림이라 앱에서는 쓸 일이 없다.
  rmSync(join(out, 'card.webp'), { force: true })
  copyFileSync(join(home, 'build/app/old.html'), join(out, 'old.html'))
  writeFileSync(join(out, 'privacy.html'), fillPolicy(readFileSync(join(home, 'store/privacy.html'), 'utf8')))
  writeFileSync(join(out, 'notices.txt'), notices())
  const page = join(out, 'index.html')
  // 앱이 어느 빌드인지 게임 안에서 알 수 있게 적는다.
  writeFileSync(page, swap(readFileSync(page, 'utf8'), /<meta name="game-version" content="[^"]*" \/>/, `<meta name="game-version" content="${version}" />\n    <meta name="app-build" content="${about.code}" />`))
  return out
}

// ── 안드로이드와 아이폰 틀에 넣기 ───────────────────────
function sync() {
  if (+process.versions.node.split('.')[0] < 24) stop(`Node 24 이상으로 돌린다. 지금은 ${process.version} 이다.`)
  www()
  writeFileSync(join(home, 'capacitor.config.json'), JSON.stringify(config, null, 2) + '\n')
  writeFileSync(join(home, 'android/app.json'), JSON.stringify({ ...about, admob: plan.ads.android.app }, null, 2) + '\n')
  label()
  run(process.execPath, [join(home, 'node_modules/@capacitor/cli/bin/capacitor'), 'sync'])
  console.log(`\n✓ ${about.name} ${about.version} (${about.code}) · ${about.id} · ${sellsAds ? '무료 + 광고 + 광고 없애기' : '초등 2년 무료 + 끝까지 열기'}`)
}
// 아이폰 틀에 이름표를 적는다. Xcode 가 읽는 파일이라 값을 바로 바꿔 쓴다.
function label() {
  const put = (file, pairs) => {
    let text = readFileSync(file, 'utf8')
    for (const [find, to] of pairs) {
      if (!find.test(text)) stop(`${file} 에서 ${find} 자리를 찾지 못했다.`)
      text = text.replace(find, to)
    }
    writeFileSync(file, text)
  }
  put(join(home, 'ios/App/App.xcodeproj/project.pbxproj'), [
    [/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${about.id};`],
    [/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${about.version};`],
    [/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${about.code};`],
  ])
  put(join(home, 'ios/App/App/Info.plist'), [
    [/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*/, (_, head) => head + about.name],
    [/(<key>GADApplicationIdentifier<\/key>\s*<string>)[^<]*/, (_, head) => head + plan.ads.ios.app],
  ])
}

// ── 빌드와 검사 ─────────────────────────────────────────
const gradle = (task) => run(windows ? 'gradlew.bat' : './gradlew', [...(process.env.GRADLE_ARGS || '').split(' ').filter(Boolean), task], join(home, 'android'))
const signed = () => existsSync(join(home, 'android/keystore.properties'))
const made = {
  apk: ['assembleDebug', 'android/app/build/outputs/apk/debug/app-debug.apk', () => 'app-debug.apk'],
  aab: ['bundleRelease', 'android/app/build/outputs/bundle/release/app-release.aab', () => (signed() ? 'app-release.aab' : 'app-release-unsigned.aab')],
}
function tools() {
  const local = join(home, 'android/local.properties'),
    sdk =
      process.env.ANDROID_HOME ||
      process.env.ANDROID_SDK_ROOT ||
      (existsSync(local) ? /^sdk\.dir=(.*)$/m.exec(readFileSync(local, 'utf8'))?.[1].replace(/\\(.)/g, '$1') : ''),
    all = sdk && join(sdk, 'build-tools')
  if (!all || !existsSync(all)) stop('안드로이드 SDK 를 찾지 못했다. ANDROID_HOME 을 정한다.')
  return join(all, readdirSync(all).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))[0])
}
const ask = (command, args) => {
  const { stdout, stderr, status } = spawnSync(command, args, { encoding: 'utf8', shell: windows, maxBuffer: 1e8 })
  return { ok: status === 0, text: (stdout || '') + (status ? stderr || '' : '') }
}
function check(file, strict = false) {
  if (!existsSync(file)) stop(file + ' 이 없다.')
  if (!/\.(apk|aab)$/.test(file) || !statSync(file).isFile() || !statSync(file).size) stop('검사할 APK 또는 AAB 파일이 필요하다.')
  console.log(`\n${relative(home, file)} · ${(statSync(file).size / 1048576).toFixed(2)} MiB`)
  if (file.endsWith('.aab')) {
    if (strict) {
      const entries = ask('jar', ['tf', file])
      if (!entries.ok || !/^BundleConfig\.pb\r?$/m.test(entries.text) || !/^base\/manifest\/AndroidManifest\.xml\r?$/m.test(entries.text))
        stop('AAB의 BundleConfig.pb와 기본 모듈 매니페스트를 확인하지 못했다. JDK와 번들 파일을 확인한다.')
    }
    const result = ask('jarsigner', ['-J-Duser.language=en', '-verify', file]),
      ok = result.ok && /jar verified\./.test(result.text) && !/unsigned entries/i.test(result.text)
    console.log('서명: ' + (ok ? '있음' : '확인할 수 없음. JDK와 android/keystore.properties 를 확인하고 다시 빌드한다'))
    if (strict && !ok) stop('AAB 서명 확인 실패')
    return console.log('자세한 검사: bundletool validate --bundle=' + relative(home, file))
  }
  const at = tools(),
    info = ask(join(at, 'aapt2'), ['dump', 'badging', file]),
    badge = info.text,
    pick = (find) => [...badge.matchAll(find)].map((m) => m[1])
  if (strict && (!info.ok || !/^package: /m.test(badge))) stop('APK 정보를 읽지 못했다.')
  console.log('ID와 판: ' + pick(/^(package: .*?) platformBuild/gm))
  console.log('이름: ' + pick(/^application-label:'(.*)'/gm))
  console.log(`가장 낮은 API ${pick(/^(?:sdkVersion|minSdkVersion):'(\d+)'/gm)} · 목표 API ${pick(/^targetSdkVersion:'(\d+)'/gm)}`)
  console.log('권한:\n  ' + (pick(/^uses-permission: name='([^']+)'/gm).join('\n  ') || '없음'))
  console.log('네이티브 코드: ' + (pick(/^native-code: (.*)$/gm).join(' ') || '없음 (16KB 쪽 크기와 상관없다)'))
  const line = ask(join(at, windows ? 'zipalign.exe' : 'zipalign'), ['-c', '-P', '16', '4', file])
  console.log('16KB 정렬: ' + (line.ok ? '통과' : '실패\n' + line.text.slice(0, 500)))
  const sign = ask(join(at, windows ? 'apksigner.bat' : 'apksigner'), ['verify', '--print-certs', file])
  console.log('서명: ' + (sign.ok ? /DN: (.*)/.exec(sign.text)?.[1] : '없음'))
  if (strict && (!line.ok || !sign.ok)) stop('APK 정렬 또는 서명 확인 실패')
}
// 테스트 중에는 시험 번호와 빈 판매자 정보를 허용한다. 제출 전 별도 명령에서만 막는다.
function preflight(platform) {
  const targets = platform ? [platform] : ['android', 'ios']
  const errors = []
  if (!['ads', 'unlock'].includes(plan.way) || !plan.items[plan.way]?.trim()) errors.push('상품 ID 또는 판매 방식을 확인한다.')
  if (!plan.seller.name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(plan.seller.mail || ''))
    errors.push('개인정보 처리방침에 쓸 판매자 이름과 이메일을 채운다.')
  for (const target of targets) {
    if (!['android', 'ios'].includes(target)) stop('android 또는 ios 를 적는다.')
    if (!sellsAds) continue
    const ad = plan.ads[target]
    if (!ad?.app || !ad.unit || ad.app.startsWith(testing) || ad.unit.startsWith(testing))
      errors.push(`${target} 광고 앱 ID와 전면 광고 단위 ID를 실서비스 번호로 확인한다.`)
  }
  console.log(`${about.name} ${about.version} (${about.code}) · ${targets.join(', ')} · ${plan.way} · ${plan.items[plan.way]}`)
  if (errors.length) stop(errors.join('\n✕ ') + '\nstore/정할것.md 를 참고한다.')
  console.log('소스 설정만 확인했다. 서명, 스토어 상품·가격, 공개 처리방침, 실기기 결제와 동의는 별도로 검사한다.')
}
// 스토어에 올리기 전에 채워야 하는 것. 빠뜨린 채로 올리지 않게 만들 때마다 알려 준다.
function left() {
  const list = []
  if (!signed()) list.push('서명 키가 없다. 스토어에는 서명한 파일만 올라간다.')
  if (sellsAds) for (const [name, { app: id, unit }] of Object.entries(plan.ads)) if (`${id} ${unit}`.includes(testing)) list.push(`${name === 'ios' ? '아이폰' : '안드로이드'} 광고 번호가 시험용이다. 이대로 올리면 광고로 버는 돈이 없다.`)
  if (!plan.seller.name || !plan.seller.mail) list.push('파는 사람 이름과 이메일(shopPlan.seller)이 비어 있다.')
  if (list.length) console.log('\n! 스토어에 올리기 전에 할 일이 남았다. 하는 법은 store/정할것.md 에 있다.\n  ' + list.join('\n  '))
}

if (direct(import.meta.url))
  try {
    const [work = 'sync', file] = process.argv.slice(2)
    if (work === 'www') console.log(www(file ? resolve(file) : undefined))
    else if (work === 'sync') sync()
    else if (work === 'preflight') preflight(file)
    else if (work === 'check') {
      const files = file ? [resolve(file)] : (existsSync(outDir) ? readdirSync(outDir) : []).filter((f) => /\.(apk|aab)$/.test(f)).map((f) => join(outDir, f))
      if (!files.length) stop('build/out 에 검사할 APK 또는 AAB가 없다. 먼저 npm run app:apk 또는 npm run app:aab 를 실행한다.')
      for (const f of files) check(f, true)
    } else if (made[work]) {
      const [task, from, name] = made[work],
        to = join(outDir, name())
      sync()
      gradle(task)
      copyFileSync(join(home, from), to)
      check(to)
      if (work === 'aab') left()
    } else stop('www, sync, apk, aab, check, preflight 가운데 하나를 고른다.')
  } catch (e) {
    console.error('✕ ' + e.message)
    process.exitCode = 1
  }
