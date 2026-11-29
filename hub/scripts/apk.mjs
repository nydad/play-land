// Builds the play land Android app (APK) and leaves it at apk/play-land.apk, where the next site build
// (npm run site) publishes it as apk/play-land.apk.
// Usage (from hub/): npm run apk                    play land
//                    npm run apk -- --acorn-guard   and Acorn Guard's own APK (npm run apk in ../acorn-guard)
//                                                   to apk/acorn-guard.apk, for the old link
//   1. node build.mjs --app    app-dist/: the site without apk/ and the service workers
//   2. cap sync android        app-dist/ into android/app/src/main/assets/public
//   3. gradlew assembleRelease signed with the Acorn Guard APK's release key
//   4. apksigner verify        refuses a debug-signed or unsigned APK, prints the certificate's SHA-256
//                              (and compares it with apk/acorn-guard.apk), then copies the APK to apk/
// Needs npm ci here and in both games, JDK 21 and the Android SDK (platform 35, build tools 35):
// ANDROID_HOME, ANDROID_SDK_ROOT or sdk.dir in android/local.properties.
// KEYSTORE_PROPERTIES=<file> names the key's keystore.properties; by default ../acorn-guard/android/keystore.properties.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const hub = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const root = path.dirname(hub);
const windows = process.platform === 'win32';
const RELEASE = 'app/build/outputs/apk/release/app-release.apk';
const withAcornGuard = process.argv.includes('--acorn-guard');

function fail(message) {
  console.error('\napk: ' + message);
  process.exit(1);
}
function run(command, args, cwd, env = process.env) {
  console.log(`\n▶ ${path.relative(root, cwd) || '.'}: ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit', shell: windows });
  if (result.status !== 0) fail(`${command} ${args.join(' ')} failed`);
}
// key=value lines of a .properties file (only the keys read here: storeFile, sdk.dir), with '\:' and '\\' unescaped.
const propertiesOf = file => Object.fromEntries(readFileSync(file, 'utf8').split(/\r?\n/)
  .map(line => line.match(/^\s*([\w.-]+)\s*[=:]\s*(.*?)\s*$/)).filter(Boolean)
  .map(match => [match[1], match[2].replace(/\\(.)/g, '$1')]));

// The release key: the same keystore.properties as the Acorn Guard APK. Gradle gets the same file.
const keystore = process.env.KEYSTORE_PROPERTIES
  ? path.resolve(process.env.INIT_CWD || process.cwd(), process.env.KEYSTORE_PROPERTIES)
  : path.join(root, 'acorn-guard', 'android', 'keystore.properties');
if (!existsSync(keystore)) fail(`no release key settings at ${keystore}. Point KEYSTORE_PROPERTIES at the Acorn Guard keystore.properties (acorn-guard/docs/DEPLOY.md, 서명 키).`);
const storeFile = propertiesOf(keystore).storeFile;
if (!storeFile || !existsSync(path.resolve(path.dirname(keystore), storeFile)))
  fail(`${keystore}: its storeFile (${storeFile || 'missing'}) is not there; it is read relative to that file's folder.`);

// The SDK, for apksigner (Gradle finds it the same way).
const localProperties = path.join(hub, 'android', 'local.properties');
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT
  || (existsSync(localProperties) ? propertiesOf(localProperties)['sdk.dir'] : '');
const toolsDir = sdk ? path.join(sdk, 'build-tools') : '';
const newest = toolsDir && existsSync(toolsDir) ? readdirSync(toolsDir)
  .filter(version => existsSync(path.join(toolsDir, version, windows ? 'apksigner.bat' : 'apksigner')))
  .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))[0] : null;
if (!newest) fail('no Android SDK build tools: set ANDROID_HOME or sdk.dir in android/local.properties.');
const apksigner = path.join(toolsDir, newest, windows ? 'apksigner.bat' : 'apksigner');

// The signer of an APK: { digest, dn }. Stops on an unsigned or debug-signed one.
function signer(apk) {
  const result = spawnSync(apksigner, ['verify', '--print-certs', apk], { encoding: 'utf8', shell: windows });
  const digest = result.stdout.match(/^Signer #1 certificate SHA-256 digest: ([0-9a-f]{64})$/m)?.[1];
  const dn = result.stdout.match(/^Signer #1 certificate DN: (.*)$/m)?.[1] ?? '';
  if (result.status !== 0 || !digest) fail(`apksigner verify failed for ${apk}\n${result.stdout}${result.stderr}`);
  if (/CN=Android Debug/.test(dn)) fail(`${apk} is signed with the debug key (${dn}), not the release key: not copied.`);
  return { digest, dn };
}
const mb = file => (statSync(file).size / 1e6).toFixed(1) + 'MB'; // as the hub shows it

run(process.execPath, ['build.mjs', '--app'], hub);
run(process.execPath, [path.join(hub, 'node_modules', '@capacitor', 'cli', 'bin', 'capacitor'), 'sync', 'android'], hub);
run(windows ? 'gradlew.bat' : './gradlew', ['assembleRelease'], path.join(hub, 'android'), { ...process.env, KEYSTORE_PROPERTIES: keystore });

const out = path.join(hub, 'apk');
mkdirSync(out, { recursive: true });
const built = path.join(hub, 'android', RELEASE);
const play = signer(built);
copyFileSync(built, path.join(out, 'play-land.apk'));
console.log(`\n✓ apk/play-land.apk ${mb(built)}, signed by ${play.dn}\n  SHA-256 ${play.digest}`);

if (withAcornGuard) {
  const game = path.join(root, 'acorn-guard');
  run('npm', ['run', 'apk'], game);
  const apk = path.join(game, 'android', RELEASE);
  if (signer(apk).digest !== play.digest) fail(`${apk} has another signer than play-land.apk: not copied.`);
  copyFileSync(apk, path.join(out, 'acorn-guard.apk'));
  console.log(`✓ apk/acorn-guard.apk ${mb(apk)}, same signer`);
} else if (existsSync(path.join(out, 'acorn-guard.apk'))) {
  const same = signer(path.join(out, 'acorn-guard.apk')).digest === play.digest;
  console.log(same ? '✓ apk/acorn-guard.apk has the same signer' : '! apk/acorn-guard.apk has ANOTHER signer than play-land.apk');
  if (!same) process.exitCode = 1;
}
console.log('\nNext: npm run site (publishes apk/ with the site).');
