# 학부모 1회차 앱 틀

적은 날 2026-12-24. 웹 문서도 모두 이날 읽었다. ‘확인함’ 은 여기서 직접 돌려 본 것이고, ‘확인 못 함’ 은 따로 적었다.

## 한눈에

- 이 컴퓨터에서 안드로이드 앱이 실제로 만들어졌다. 시험용 앱 파일(APK)은 25.85 MiB, 스토어에 올리는 묶음 파일(AAB)은 22.23 MiB 다. AAB 는 서명 키가 없어서 서명하지 않은 상태다.
- 휴대폰에는 아직 한 번도 깔아 보지 않았다. 이 컴퓨터에는 안드로이드 흉내 기기(에뮬레이터)를 돌릴 장치(/dev/kvm)가 없다. 출시할 수 있다고 말하려면 아래 ‘진짜 휴대폰에서 볼 것’ 을 먼저 해야 한다.
- 아이폰 쪽은 프로젝트까지만 만들었다. 맥이 없어서 한 번도 짓지(컴파일) 못했다.
- 만드는 중에 4.0 웹판의 버그를 하나 찾았다. ‘보낼 그림’ 창의 미리보기가 깨진 그림으로 나온다. `web.mjs` 한 줄에 `blob:` 을 넣으면 고쳐진다. 웹 배포 전에 고치는 것이 좋다.

## 만들어진 것

앱 틀은 이 저장소로 옮겼다. 안드로이드는 `android/`, 아이폰은 `ios/`, 앱을 짓는 도구는 `build/app.mjs`, 스토어에 낼 것은 `store/`, GitHub 에서 짓는 작업은 `.github/workflows/` 에 있다.

주의: 폴더 이름과 그 위 폴더 이름에 한글을 쓰지 않는다. 한글 폴더에서 글자 설정(LC_ALL)이 없으면 Gradle(안드로이드 앱을 짓는 도구)이 파일을 못 찾고 멈췄다.

### 이름, ID, 판 번호

게임의 `package.json` 한 곳에만 적는다. 안드로이드와 아이폰은 여기서 읽는다.

```json
"version": "4.0.0",
"app": { "id": "io.github.nydad.hakbumo", "name": "학부모 1회차", "build": 0 }
```

앱 ID 는 임시다. 구글은 한 번 쓴 앱 ID 를 바꾸거나 다시 쓸 수 없다고 적어 두었다 ([구글 플레이 도움말](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en)). 스토어에 처음 올리기 전에 정해야 한다.

## 고른 판과 까닭

| 무엇 | 판 | 근거 |
|---|---|---|
| Capacitor (웹 게임을 앱으로 싸는 도구) | 9.2.1 | npm 에 있는 가장 새 안정판. 2026-12-22 에 나왔다 |
| 목표 API (어느 안드로이드에 맞췄나) | 37 (안드로이드 17) | 구글이 새 앱에 바라는 것은 [36 이상](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en). Capacitor 9 는 [37 을 쓴다](https://capacitorjs.com/docs/updating/9-0) |
| 가장 낮은 안드로이드 | API 26 (안드로이드 8) | Capacitor 9 의 [가장 낮은 값](https://capacitorjs.com/docs/updating/9-0) |
| AGP (안드로이드 빌드 도구) | 9.4.1 | Capacitor 9 안내에 적힌 판. [9.5 도 나와 있지만](https://developer.android.com/build/releases/about-agp) 안내와 맞췄다 |
| Gradle | 9.8.2 | Capacitor 9 안내에 적힌 판. AGP 9.4 는 [9.6.0 이상](https://developer.android.com/build/releases/about-agp)이면 된다 |
| Node | 24 이상 | Capacitor 9 안내 |
| Java | 21 | 여기서 21 로 지었다 |
| 안드로이드 스튜디오 | 2026.1.4 이상 | Capacitor 9 안내. 명령으로만 지으면 없어도 된다 |
| Xcode (아이폰 앱을 짓는 도구) | 27 이상 | [Capacitor iOS 안내](https://capacitorjs.com/docs/ios). 가장 낮은 아이폰은 iOS 16 |

붙인 플러그인은 셋이다. app(뒤로 가기, 끝내기), filesystem(저장 사본), share(보내기). 사진첩에 넣는 것은 60줄 남짓한 자바 파일(`GalleryPlugin.java`)을 직접 썼다.

## 앱답게 만든 것

| 바라던 것 | 어떻게 했나 | 확인 |
|---|---|---|
| 세로 고정 | 휴대폰은 세로로만. 짧은 쪽이 600dp 이상인 태블릿과 펼친 폴더블은 돌아간다 | 설정만 확인. 휴대폰에서 봐야 한다 |
| 뒤로 가기 | 열린 창이 있으면 창을 닫고, 게임 안이면 저장하고 제목으로, 제목이면 ‘게임을 끝낼까요?’ | 가짜 휴대폰에서 확인함 |
| 상태 막대와 여백 | 위는 게임 바탕색(#262340)으로 비우고 게임은 그 아래에서 시작한다. 아래는 게임이 스스로 비운다. 웹뷰가 144 보다 낮으면 앱이 비운다 | 휴대폰에서 봐야 한다 |
| 시작 그림과 아이콘 | 게임의 `icons` 그림으로 다시 그렸다. 동그라미, 둥근 네모로 잘라도 ‘1회차’ 표지판이 남는다. 한 가지 색 아이콘도 있다 | 잘린 모양을 그려서 봤다 |
| 뒤로 보내면 멈춤 | 소리는 게임이 멈추고, 저장과 사본 쓰기는 다리 파일이 한다 | 저장은 확인함. 소리는 휴대폰에서 봐야 한다 |
| 큰 글자 설정 | 휴대폰의 글자 크기를 따르지 않게 했다. 웹뷰가 글자만 키우고 칸은 그대로 두어서 글이 넘치기 때문이다 | 휴대폰에서 봐야 한다. 큰 글자가 필요한 사람에게는 불편이 남는다 |
| 인터넷 권한 | 뺐다. 게임 파일이 모두 앱 안에 있다 | 크로미움 소스를 읽고 정했다. **첫 휴대폰 시험에서 게임이 뜨는지 꼭 본다.** 안 뜨면 `AndroidManifest.xml` 에 `<uses-permission android:name="android.permission.INTERNET" />` 한 줄을 넣는다 |
| 저장이 안 사라지게 | 웹뷰의 저장 칸은 [휴대폰 자리가 모자라면 지워질 수 있다](https://capacitorjs.com/docs/guides/storage). 바뀐 저장을 0.8초 안에 앱 폴더 파일로 한 벌 더 쓴다. 저장 칸이 비어 있으면 켤 때 파일에서 되살린다. 쓰다가 꺼져도 바로 앞의 것이 남는다 | 가짜 휴대폰에서 확인함 |
| 구글 자동 백업 | 저장 사본 폴더(`save/`)만 담는다. 새 휴대폰에 깔면 이어서 할 수 있다. [앱마다 25MB 까지, 보통 하루 한 번 와이파이에서](https://developer.android.com/identity/data/autobackup) 백업된다 | 휴대폰에서 봐야 한다 |
| 결말 그림 보내기 | 안드로이드 웹뷰에는 웹의 보내기 기능이 없어서 휴대폰의 보내기 창을 연다. ‘그림으로 저장’ 은 안드로이드 10 부터 사진첩에 바로 넣고, 9 까지와 아이폰은 보내기 창에서 고른다 | 가짜 휴대폰에서 확인함 |
| 서비스 워커, 홈 화면 권하기 | 앱에서는 꺼진다 | 가짜 휴대폰에서 확인함 |

백업에는 게임에서 적은 아이 이름이 들어간다. 우리에게 오는 것은 없고 사는 사람의 구글 드라이브로 간다. 개인정보처리방침에 이 내용을 적는 것이 좋다.

## 검사 결과 (2026-12-24, 확인함)

| 검사 | 시험용 APK | 스토어용 AAB |
|---|---|---|
| 크기 | 25.85 MiB | 22.23 MiB |
| 받는 크기 (bundletool 셈) | | 22.4 MB (22,446,644 ~ 22,461,719 바이트) |
| 앱 ID | `io.github.nydad.hakbumo.dev` | `io.github.nydad.hakbumo` |
| 판 | 4.0.0 (4000000) | 4.0.0 (4000000) |
| 목표 API / 가장 낮은 API | 37 / 26 | 37 / 26 |
| 권한 | 진동, 앱 안에서만 쓰는 권한 하나 | 같다 |
| 16KB 정렬 | `zipalign -c -P 16` 통과 | `PAGE_ALIGNMENT_16K` |
| 기계어 파일(.so) | 없음 | 없음 |
| `bundletool validate` | | 통과 |
| 서명 | 시험용 키 (도구가 저절로 만든 것) | 없음 |

- 권한 가운데 `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` 은 구글의 기본 묶음(androidx)이 넣는 것이다. 사는 사람에게 묻지 않는다.
- 구글 플레이는 받는 크기 [500MB 까지](https://support.google.com/googleplay/android-developer/answer/9859372?hl=en) 받는다. 넉넉하다.
- [16KB 쪽 크기 규칙](https://developer.android.com/guide/practices/page-sizes)은 기계어 파일이 있는 앱에 걸린다. 지금은 없어서 걸릴 것이 없다. 광고 SDK 를 넣으면 다시 검사한다.
- 서명 길도 시험했다. 시험용 키를 가리키는 `keystore.properties` 를 잠깐 두고 지었더니 서명된 AAB 가 나왔다. 그 파일은 지웠다. 출시용 키는 만들지 않았다.

다리 파일 시험(`npm test`)은 크로미움 412x868 에서 33가지가 모두 통과했다. 게임과 플러그인 사이의 길은 Capacitor 의 진짜 파일(`native-bridge.js`)을 썼고, 플러그인의 대답만 흉내 냈다. 진짜 휴대폰에서 도는지는 이 시험으로 알 수 없다.

## 만드는 법

준비: Node 24, Java 21, 안드로이드 SDK. 안드로이드 스튜디오를 깔면 Java 와 SDK 가 함께 온다.

```
cd app
npm ci
npm run apk     시험용 APK. android/app/build/outputs/apk/debug/
npm run aab     스토어용 AAB. android/app/build/outputs/bundle/release/
npm test        다리 파일 시험 (Playwright 가 있어야 한다)
npm run check   만든 파일의 크기, 권한, 정렬, 서명을 다시 본다
```

휴대폰에 까는 법: 휴대폰의 ‘개발자 옵션’ 에서 ‘USB 디버깅’ 을 켜고 선으로 이은 뒤 `adb -d install app-debug.apk` ([안내](https://developer.android.com/build/building-cmdline)). 시험용 앱은 이름이 ‘학부모 1회차 시험’ 이고 ID 도 달라서 스토어 앱과 나란히 깔린다.

여기서 받을 때 자바 부품 저장소가 ‘너무 자주 받는다’(429)며 거절한 적이 있다. 다시 돌리면 이어서 받는다.

## 서명 키 (만든 사람이 자기 컴퓨터에서)

서명 키는 ‘이 앱은 내가 올렸다’ 를 보이는 파일이다. 만든 사람만 가지고 있어야 해서 여기서는 만들지 않았다.

1. 키를 만든다. `app/android/` 에서:

   ```
   keytool -genkey -v -keystore upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```

   비밀번호를 정하고 물음에 답하면 `upload.jks` 가 생긴다. 구글은 [2048비트 이상 RSA](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en)를 바라고, [2033년 10월 22일보다 뒤까지](https://developer.android.com/studio/publish/app-signing) 쓸 수 있어야 한다. 10000일이면 27년쯤이다.

2. 같은 폴더에 `keystore.properties` 를 만든다.

   ```
   storeFile=upload.jks
   storePassword=정한 비밀번호
   keyAlias=upload
   keyPassword=정한 비밀번호
   ```

3. `npm run aab` 를 돌린다. 끝에 ‘서명: 있음’ 이 나오면 된다.
4. `upload.jks` 와 비밀번호를 다른 두 곳(비밀번호 관리 앱, USB 따위)에 더 둔다. 두 파일은 `.gitignore` 에 있어서 저장소에 올라가지 않는다. 누구에게도 보내지 않는다.

처음 올릴 때 플레이 앱 서명(구글이 진짜 서명 키를 맡아 주는 것)을 그대로 두면 된다. 그러면 위의 키는 ‘올리는 키’ 가 되고, 잃어버려도 [새 키로 바꿔 달라고 할 수 있다](https://developer.android.com/studio/publish/app-signing). 바꾸는 데 며칠 걸리는지는 확인 못 함.

## 진짜 휴대폰에서 볼 것

안드로이드 한 대면 된다. 되도록 안드로이드 15 이상 한 대와 오래된 것 한 대로 본다. 1번이 안 되면 나머지는 볼 수 없다.

1. 비행기 모드에서 앱을 켠다. 제목 화면이 뜨고 글꼴과 그림이 나오나 (인터넷 권한을 뺀 것이 맞는지)
2. 카메라 구멍과 상태 막대에 단추가 가리지 않나. 맨 아래 단추가 휴대폰의 아래 막대에 겹치지 않나
3. 뒤로 가기를 단추로도, 화면 옆을 밀어서도 해 본다. 창 닫기, 제목으로, ‘끝낼까요?’
4. 소리를 켜고 홈으로 나간다. 소리가 멈추나. 돌아오면 이어지나
5. 한 학기쯤 하고 최근 앱에서 밀어 끈 뒤 다시 켠다. ‘이어하기’ 가 있나
6. 결말 그림을 카카오톡으로 보내고, ‘그림으로 저장’ 뒤 사진첩에 있나
7. 저장을 파일로 꺼내고, 앱을 지웠다 깔아 그 파일을 다시 넣는다
8. 휴대폰 글자 크기를 가장 크게 하고 화면이 깨지지 않나. 이름 적는 칸에서 자판이 칸을 가리지 않나
9. 안드로이드 9 이하 휴대폰이 있으면 ‘그림으로 저장’ 이 보내기 창으로 이어지나
10. 백업 되살리기: `adb shell bmgr backupnow 앱ID` 뒤 지우고 다시 깔아 이어지나
11. 스토어용은 코드를 줄인(R8) 다른 파일이다. 내부 테스트로 올려 1, 3, 6번을 한 번 더 본다

## 아이폰

여기서 한 것 (리눅스에서 되는 데까지, 확인함): `cap add ios` 와 `cap sync ios` 로 프로젝트를 만들었다. 이름, 세로 고정(아이패드는 모든 방향), 아이콘, 사진첩 설명 글, 개인정보 파일(`PrivacyInfo.xcprivacy`, 파일 시각을 읽는 까닭 C617.1), 바탕색을 넣었다. 두 설정 파일이 바른 모양인지만 읽어 봤다.

맥에서 할 일:

1. Xcode 27 이상을 깐다. 애플은 지금 [Xcode 26 이상](https://developer.apple.com/news/upcoming-requirements/)으로 지은 앱을 받지만 Capacitor 9 가 27 을 바란다.
2. `cd app && npm ci && npm run sync && npx cap open ios`
3. Signing & Capabilities 에서 자기 팀을 고른다.
4. 시뮬레이터와 진짜 아이폰에서 위 목록을 본다. 위쪽 상태 막대 글자가 어두운 바탕에서 잘 보이는지, 게임의 보안 규칙(CSP)이 `capacitor://localhost` 에서 파일을 막지 않는지를 먼저 본다.
5. Product > Archive 로 올린다.

맥이 없으면 GitHub 의 맥 러너(빌려 쓰는 맥)로 지을 수 있다. 초안은 `.github/workflows/` 의 아이폰 작업 이다. `macos-26` 에는 Xcode 26 만 있어서 [`xcode-27`](https://github.com/actions/runner-images) 을 써야 한다. 이 러너에는 Xcode 27.0 부터 27.3 까지 있다. 비공개 저장소에서 맥은 [1분에 0.062달러](https://docs.github.com/en/billing/reference/actions-runner-pricing)로 리눅스(0.006달러)의 열 배쯤이다. 러너로 지어도 진짜 아이폰에서 보는 일은 남는다.

## 광고나 결제를 붙일 자리

`native.js` 에 함수를 더하고 게임은 그것만 부른다. 웹에서는 아무 일도 하지 않는다. 지금은 넣지 않았다. 넣기 시작하면 인터넷 권한과 광고 ID 권한이 생기고, 스토어의 개인정보 답과 16KB 검사, 받는 크기가 달라진다.

2026-12-24 에 npm 에서 본 것: `@capacitor-community/admob` 9.1.2 와 `@capgo/native-purchases` 9.0.1 이 Capacitor 9 에 맞는다고 적혀 있다. 붙여서 지어 보지는 않았다.

추천은 첫 판을 광고 없이 내는 것이다. 지금 틀은 권한이 진동 하나뿐이고 모으는 정보가 없어서 스토어에 답할 것이 가장 적다. 광고를 넣으면 이 장점이 없어지고 시험할 것이 늘어난다.

## 확인 못 함

- 진짜 안드로이드 휴대폰과 흉내 기기에서 도는지. 인터넷 권한 없이 뜨는지도 여기에 든다.
- 줄인 코드(R8)로 만든 스토어용 앱이 도는지. 플러그인 이름이 남아 있는 것만 파일에서 봤다.
- 아이폰 프로젝트가 컴파일되는지, 도는지.
- GitHub 자동 작업 두 개가 도는지. 글 모양(YAML)만 맞는지 봤다.
- 구글 자동 백업으로 새 휴대폰에서 되살아나는지.
- 스토어에 올렸을 때의 구글 검사 결과. 올리는 것은 만든 사람의 계정으로만 할 수 있다.
