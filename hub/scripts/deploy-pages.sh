#!/usr/bin/env bash
# Publishes play land (the hub and its games) to GitHub Pages, which serves the gh-pages branch.
# Usage (from anywhere in the repo):
#   hub/scripts/deploy-pages.sh [--dry-run] <version> "<summary>"
#     <version>   도토리 수비대's version, e.g. 3.6.0. acorn-guard/package.json must say it, and both APKs must carry it
#                 as versionName: run `npm run apk -- --acorn-guard` in hub/ first.
#     <summary>   ends the commit subject: "Deploy play land with 도토리 수비대 <version>: <summary>"
#     --dry-run   does every local step (the APK checks, the site build, the hub tests, the gh-pages worktree, the copy,
#                 git status and diff --stat), then stops before the commit and the push.
#   PLAY_LAND_APK_DIR=<folder> takes the APKs from there instead of hub/apk/, as hub/build.mjs does.
#
#   hub/scripts/deploy-pages.sh [--dry-run] --web-only <version> "<summary>"
#     고스트 슬러거 (ghost-slugger) and the hub only, without APKs (they are signed on the maintainer's machine).
#     <version>   고스트 슬러거's version, e.g. 4.1.0; ghost-slugger/package.json must say it.
#     <summary>   ends the commit subject: "Deploy play land with 고스트 슬러거 <version>: <summary>"
#     It skips the APK checks and extracts origin/gh-pages (fetched first; a dry run uses it as it is) into a temp
#     folder. The site is built from it: PLAY_LAND_APK_DIR=<live>/apk (the live APKs, so the install link and its
#     size stay) and PLAY_LAND_KEEP=<live> (도토리 수비대 and 참치랜드 stay exactly as live: folder,
#     version and hub card; see hub/build.mjs). The copy leaves apk/ alone and refuses when anything under apk/ or a
#     kept game's folder would change. It then polls ghost-slugger/ and sw.js for this build.
#
#   hub/scripts/deploy-pages.sh [--dry-run] --k-ipsi <version> "<summary>"
#     Only 학부모 1회차 (k-ipsi/) and the hub. Keeps all other games and APKs from origin/gh-pages.
#   hub/scripts/deploy-pages.sh [--dry-run] --yuga <version> "<summary>"
#     Only 육아 1회차 (yuga/) and the hub. Keeps all other games and APKs from origin/gh-pages.
#   hub/scripts/deploy-pages.sh [--dry-run] --snow-rush <version> "<summary>"
#     Only 스노우 러시 (snow-rush/) and the hub. Keeps all other games and APKs from origin/gh-pages.
#
# The normal mode refuses, before building anything, when hub/apk/acorn-guard.apk or hub/apk/play-land.apk is missing,
# is older than 2 hours, or has another versionName than <version>. versionName comes from `aapt dump badging` (the
# newest build-tools under ANDROID_HOME, ANDROID_SDK_ROOT or /opt/android-sdk), else from the manifest through apkanalyzer.
#
# Steps:
#   1. cd hub && npm run site && npm test       site-dist/ at the repo root, with the fresh apk/ and .nojekyll
#   2. git fetch origin gh-pages (not in a dry run, which uses origin/gh-pages as it is), then
#      git worktree add --detach <tmp>/ghp origin/gh-pages   (--web-only: fetched and extracted before step 1, and the
#      worktree is that same commit)
#   3. rsync -a --delete --exclude .git site-dist/ <tmp>/ghp/   (without rsync: empty the worktree but .git, then cp -a)
#      .nojekyll is kept: site-dist has it, and the copy puts it back if it did not. --web-only also excludes apk/.
#   4. commit the subject above and push HEAD:refs/heads/gh-pages, nothing else.
#   5. poll https://nydad.github.io/play-land/ for up to 10 min, until sw.js carries the version and the build hash of
#      this site-dist/, and the game page is this build's (acorn-guard/ loads this build's script; with --web-only,
#      ghost-slugger/ is byte for byte this build's page).
# It never checks out, commits to or pushes main: main is fast-forwarded by hand afterwards, which runs the release.
# The temporary worktree is removed on every exit, then `git worktree prune`.
set -euo pipefail

DRY=0
WEB=0
NARROW=
select_web() {
  if [ "$WEB" = 1 ]; then echo 'Choose one of --web-only, --k-ipsi, --yuga or --snow-rush.' >&2; exit 2; fi
  WEB=1
  NARROW="$1"
}
ARGS=()
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY=1 ;;
    --web-only) select_web '' ;;
    --k-ipsi) select_web k-ipsi ;;
    --yuga) select_web yuga ;;
    --snow-rush) select_web snow-rush ;;
    -h|--help) sed -n '2,/^set -euo/p' "$0" | sed '$d; s/^# \{0,1\}//'; exit 0 ;;
    --*) echo "deploy-pages: unknown flag $arg" >&2; exit 2 ;;
    *) ARGS+=("$arg") ;;
  esac
done
if [ "${#ARGS[@]}" -ne 2 ]; then
  echo 'usage: hub/scripts/deploy-pages.sh [--dry-run] [--web-only|--k-ipsi|--yuga|--snow-rush] <version> "<summary>"' >&2
  exit 2
fi
VERSION=${ARGS[0]}
SUMMARY=${ARGS[1]}
fail() { echo "deploy-pages: $*" >&2; exit 1; }
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "version '$VERSION' is not like 3.6.0"
[ -n "${SUMMARY// /}" ] || fail 'the summary is empty'

ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
SITE="$ROOT/site-dist"
PAGES=https://nydad.github.io/play-land
if [ "$NARROW" = snow-rush ]; then
  GAME=snow-rush
  SUBJECT="Deploy play land with 스노우 러시 $VERSION: $SUMMARY"
elif [ "$NARROW" = yuga ]; then
  GAME=yuga
  SUBJECT="Deploy play land with 육아 1회차 $VERSION: $SUMMARY"
elif [ "$NARROW" = k-ipsi ]; then
  GAME=k-ipsi
  SUBJECT="Deploy play land with 학부모 1회차 $VERSION: $SUMMARY"
elif [ $WEB = 1 ]; then
  GAME=ghost-slugger
  SUBJECT="Deploy play land with 고스트 슬러거 $VERSION: $SUMMARY"
else
  GAME=acorn-guard
  SUBJECT="Deploy play land with 도토리 수비대 $VERSION: $SUMMARY"
fi
MODE=$([ $WEB = 1 ] && echo ' web only,' || true)
[ $DRY = 1 ] && echo "deploy-pages: DRY RUN,$MODE $VERSION \"$SUMMARY\"" || echo "deploy-pages:$MODE $VERSION \"$SUMMARY\""

GAME_VERSION=$(node -p "require('$ROOT/$GAME/package.json').version")
[ "$GAME_VERSION" = "$VERSION" ] || fail "$GAME/package.json says $GAME_VERSION, not $VERSION"
if [ -n "$(git -C "$ROOT" status --porcelain --untracked-files=no)" ]; then
  [ $DRY = 1 ] || fail 'the working tree has uncommitted changes, and the site is built from it: commit or stash them first'
  echo '  note: uncommitted changes in the working tree (a real run refuses here)'
fi

# A temporary folder (the live copy, the gh-pages worktree), removed on every exit.
TMP=$(mktemp -d "${TMPDIR:-/tmp}/deploy-pages.XXXXXX")
GHP="$TMP/ghp"
LIVE="$TMP/live"
cleanup() {
  if [ -d "$GHP" ]; then git -C "$ROOT" worktree remove --force "$GHP" >/dev/null 2>&1 || true; fi
  rm -rf "$TMP"
  git -C "$ROOT" worktree prune
}
trap cleanup EXIT

KEPT=()
if [ $WEB = 1 ]; then
  # 0. The live site: APKs and the other games come from it as they are.
  if [ $DRY = 1 ]; then echo '  dry run: no fetch, origin/gh-pages as it is'
  else git -C "$ROOT" fetch --no-tags origin refs/heads/gh-pages:refs/remotes/origin/gh-pages; fi
  REV=$(git -C "$ROOT" rev-parse origin/gh-pages)
  mkdir -p "$LIVE"
  git -C "$ROOT" archive --format=tar "$REV" | tar -x -C "$LIVE"
  echo "  live: $(git -C "$ROOT" log -1 --format='%h %s' "$REV")"
  echo "  live: $(head -n 1 "$LIVE/sw.js")"
  for apk in acorn-guard.apk play-land.apk; do
    [ -f "$LIVE/apk/$apk" ] || fail "origin/gh-pages has no apk/$apk"
  done
  for dir in "$LIVE"/*/; do
    name=$(basename "$dir")
    [ "$name" = "$GAME" ] || [ "$name" = apk ] || KEPT+=("$name")
  done
  echo "  kept as live: ${KEPT[*]}"
  export PLAY_LAND_APK_DIR="$LIVE/apk"
  export PLAY_LAND_KEEP="$LIVE"
  export PLAY_LAND_GAME="$GAME"
  APK_DIR="$LIVE/apk"
else
  REV=origin/gh-pages
  APK_DIR=${PLAY_LAND_APK_DIR:-$ROOT/hub/apk}
  APK_DIR=$(cd "$APK_DIR" 2>/dev/null && pwd) || fail "no APK folder ${PLAY_LAND_APK_DIR:-$ROOT/hub/apk}: run npm run apk -- --acorn-guard in hub/"

  # 0. The APKs: present, at most 2 hours old, versionName = <version>.
  SDK=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/opt/android-sdk}}
  AAPT=''
  if [ -d "$SDK/build-tools" ]; then
    for dir in $(ls "$SDK/build-tools" | sort -V -r); do
      if [ -x "$SDK/build-tools/$dir/aapt" ]; then AAPT="$SDK/build-tools/$dir/aapt"; break; fi
      if [ -x "$SDK/build-tools/$dir/aapt2" ]; then AAPT="$SDK/build-tools/$dir/aapt2"; break; fi
    done
  fi
  APKANALYZER=$(command -v apkanalyzer || true)
  [ -n "$APKANALYZER" ] || { [ -x "$SDK/cmdline-tools/latest/bin/apkanalyzer" ] && APKANALYZER="$SDK/cmdline-tools/latest/bin/apkanalyzer"; } || true
  version_of() {
    local name=''
    if [ -n "$AAPT" ]; then
      name=$("$AAPT" dump badging "$1" 2>/dev/null | sed -n "s/^package:.* versionName='\([^']*\)'.*/\1/p" | head -n 1) || true
    fi
    if [ -z "$name" ] && [ -n "$APKANALYZER" ]; then
      name=$("$APKANALYZER" manifest version-name "$1" 2>/dev/null | tail -n 1) || true
    fi
    echo "$name"
  }
  [ -n "$AAPT$APKANALYZER" ] || fail "neither aapt nor apkanalyzer under $SDK: cannot read the APKs' versionName"
  PROBLEMS=()
  for apk in acorn-guard.apk play-land.apk; do
    file="$APK_DIR/$apk"
    if [ ! -f "$file" ]; then PROBLEMS+=("$file is missing"); continue; fi
    when=$(date -r "$file" '+%Y-%m-%d %H:%M')
    [ -n "$(find "$file" -mmin -120)" ] || PROBLEMS+=("$file is older than 2 hours ($when)")
    name=$(version_of "$file")
    if [ -z "$name" ]; then PROBLEMS+=("$file: no versionName could be read")
    elif [ "$name" != "$VERSION" ]; then PROBLEMS+=("$file has versionName $name, not $VERSION")
    else echo "  ok  $apk versionName $name, $when"; fi
  done
  if [ "${#PROBLEMS[@]}" -gt 0 ]; then
    for problem in "${PROBLEMS[@]}"; do echo "  REFUSED  $problem" >&2; done
    fail "the APKs are not this release's: run npm run apk -- --acorn-guard in hub/ (versionName $VERSION) first"
  fi
  export PLAY_LAND_APK_DIR="$APK_DIR"
fi

# 1. The site and its tests.
(cd "$ROOT/hub" && npm run site && npm test)
[ -f "$SITE/.nojekyll" ] || fail 'site-dist/.nojekyll is missing'
for apk in acorn-guard.apk play-land.apk; do
  cmp -s "$APK_DIR/$apk" "$SITE/apk/$apk" || fail "site-dist/apk/$apk is not the checked $APK_DIR/$apk"
done
HEADER=$(head -n 1 "$SITE/sw.js")
BUILD=$(sed -n 's/.* build \([0-9a-f][0-9a-f]*\) .*/\1/p' <<<"$HEADER")
case "$HEADER" in *"$GAME $VERSION "*) ;; *) fail "site-dist/sw.js says '$HEADER', not $GAME $VERSION" ;; esac
[ -n "$BUILD" ] || fail "no build hash in site-dist/sw.js: '$HEADER'"
if [ $WEB = 1 ]; then
  PAGE_SUM=$(sha256sum "$SITE/$GAME/index.html" | cut -d ' ' -f 1)
else
  SCRIPT=$(grep -o 'assets/[^"]*\.js' "$SITE/acorn-guard/index.html" | head -n 1)
  [ -n "$SCRIPT" ] || fail 'site-dist/acorn-guard/index.html loads no assets/*.js'
fi
echo "  site: $HEADER"

# 2. A temporary gh-pages worktree (--web-only: the commit extracted above).
if [ $WEB = 0 ]; then
  if [ $DRY = 1 ]; then echo '  dry run: no fetch, origin/gh-pages as it is'
  else git -C "$ROOT" fetch --no-tags origin refs/heads/gh-pages:refs/remotes/origin/gh-pages; fi
fi
git -C "$ROOT" worktree add --detach "$GHP" "$REV"
echo "  gh-pages: $(git -C "$GHP" log -1 --format='%h %s')"

# 3. The copy. --delete drops files the new site no longer has; .git stays (and apk/ with --web-only).
EXCLUDE=(--exclude .git)
[ $WEB = 1 ] && EXCLUDE+=(--exclude /apk/)
if [ -n "$NARROW" ]; then
  # Narrow sync for one game. Only its generated directory and hub files go into the worktree.
  [ -f "$SITE/$GAME/index.html" ] && [ -d "$GHP/.git" -o -f "$GHP/.git" ] || fail 'missing build or Pages worktree'
  if [ -d "$GHP/$GAME" ]; then mv "$GHP/$GAME" "$TMP/previous-$GAME"; fi
  cp -a "$SITE/$GAME" "$GHP/"
  for name in index.html hub.css hub.js manifest.webmanifest sw.js; do cp "$SITE/$name" "$GHP/$name"; done
elif command -v rsync >/dev/null; then
  rsync -a --delete "${EXCLUDE[@]}" "$SITE/" "$GHP/"
else
  echo '  (no rsync: emptying the worktree but .git, then cp -a)'
  if [ $WEB = 1 ]; then
    find "$GHP" -mindepth 1 -maxdepth 1 ! -name .git ! -name apk -exec rm -rf {} +
    (cd "$SITE" && find . -mindepth 1 -maxdepth 1 ! -name apk -exec cp -a {} "$GHP/" \;)
  else
    find "$GHP" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
    cp -a "$SITE/." "$GHP/"
  fi
fi
[ -f "$GHP/.nojekyll" ] || : > "$GHP/.nojekyll"
# A full deployment must also retain every game present in the current public hub.
node "$ROOT/hub/scripts/verify-games.mjs" "$GHP" "$REV"
git -C "$GHP" add -A
if [ $WEB = 1 ]; then
  TOUCHED=$(git -C "$GHP" diff --cached --name-status -- apk "${KEPT[@]}")
  [ -z "$TOUCHED" ] || { echo "$TOUCHED" | head -n 20 | sed 's/^/    /' >&2; fail "the copy would change apk/ or a kept game (${KEPT[*]})"; }
  echo "  ok  apk/ and ${KEPT[*]} unchanged"
fi
CHANGES=$(git -C "$GHP" status --short | wc -l)
echo "  git status ($CHANGES changes):"
git -C "$GHP" status --short | sed -n '1,60s/^/    /p'
[ "$CHANGES" -le 60 ] || echo "    … $((CHANGES - 60)) more"
echo '  git diff --cached --stat:'
git -C "$GHP" diff --cached --stat=100 | tail -n 61 | sed 's/^/    /'
if [ $DRY = 1 ]; then
  echo "deploy-pages: dry run stops here, before: git commit -m \"$SUBJECT\" and git push origin HEAD:refs/heads/gh-pages"
  exit 0
fi
[ "$CHANGES" -gt 0 ] || fail 'gh-pages already holds this site: nothing to deploy'

# 4. Commit and push gh-pages only.
git -C "$GHP" commit -q -m "$SUBJECT"
git -C "$GHP" push origin HEAD:refs/heads/gh-pages
echo "  pushed $(git -C "$GHP" log -1 --format='%h %s')"

# 5. Wait for Pages to serve it.
echo "  waiting for $PAGES to serve $GAME $VERSION, build $BUILD (up to 10 min)"
deadline=$((SECONDS + 600))
while :; do
  now=$(date +%s)
  sw=$(curl -fsS -H 'Cache-Control: no-cache' "$PAGES/sw.js?deploy=$now" 2>/dev/null | head -n 1 || true)
  case "$sw" in
    *"$GAME $VERSION "*" build $BUILD "*)
      if [ $WEB = 1 ]; then
        sum=$(curl -fsS -H 'Cache-Control: no-cache' "$PAGES/$GAME/?deploy=$now" 2>/dev/null | sha256sum | cut -d ' ' -f 1 || true)
        [ "$sum" = "$PAGE_SUM" ] && { echo "deploy-pages: live: $sw"; exit 0; }
      else
        page=$(curl -fsS -H 'Cache-Control: no-cache' "$PAGES/acorn-guard/?deploy=$now" 2>/dev/null || true)
        case "$page" in *"$SCRIPT"*) echo "deploy-pages: live: $sw"; exit 0 ;; esac
      fi ;;
  esac
  [ $SECONDS -lt $deadline ] || fail "pushed, but after 10 min Pages still serves '${sw:-nothing}': see https://github.com/nydad/play-land/actions"
  sleep 15
done
