#!/usr/bin/env bash
# Publishes play land (the hub, 도토리 수비대 and 참치랜드) to GitHub Pages, which serves the gh-pages branch.
# Usage (from anywhere in the repo):
#   hub/scripts/deploy-pages.sh [--dry-run] <version> "<summary>"
#     <version>   도토리 수비대's version, e.g. 3.6.0. acorn-guard/package.json must say it, and both APKs must carry it
#                 as versionName: run `npm run apk -- --acorn-guard` in hub/ first.
#     <summary>   ends the commit subject: "Deploy play land with 도토리 수비대 <version>: <summary>"
#     --dry-run   does every local step (the APK checks, the site build, the hub tests, the gh-pages worktree, the copy,
#                 git status and diff --stat), then stops before the commit and the push.
#   PLAY_LAND_APK_DIR=<folder> takes the APKs from there instead of hub/apk/, as hub/build.mjs does.
#
# It refuses, before building anything, when hub/apk/acorn-guard.apk or hub/apk/play-land.apk is missing, is older than
# 2 hours, or has another versionName than <version>. versionName comes from `aapt dump badging` (the newest
# build-tools under ANDROID_HOME, ANDROID_SDK_ROOT or /opt/android-sdk), else from the manifest through apkanalyzer.
#
# Steps:
#   1. cd hub && npm run site && npm test       site-dist/ at the repo root, with the fresh apk/ and .nojekyll
#   2. git fetch origin gh-pages (not in a dry run, which uses origin/gh-pages as it is), then
#      git worktree add --detach <tmp>/ghp origin/gh-pages
#   3. rsync -a --delete --exclude .git site-dist/ <tmp>/ghp/   (without rsync: empty the worktree but .git, then cp -a)
#      .nojekyll is kept: site-dist has it, and the copy puts it back if it did not.
#   4. commit "Deploy play land with 도토리 수비대 <version>: <summary>" and push HEAD:refs/heads/gh-pages, nothing else.
#   5. poll https://nydad.github.io/play-land/acorn-guard/ and sw.js for up to 10 min, until sw.js carries
#      "acorn-guard <version>" and the build hash of this site-dist/, and the game page loads this build's script.
# It never checks out, commits to or pushes main: main is fast-forwarded by hand afterwards, which runs the release.
# The temporary worktree is removed on every exit, then `git worktree prune`.
set -euo pipefail

DRY=0
ARGS=()
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY=1 ;;
    -h|--help) sed -n '2,/^set -euo/p' "$0" | sed '$d; s/^# \{0,1\}//'; exit 0 ;;
    --*) echo "deploy-pages: unknown flag $arg" >&2; exit 2 ;;
    *) ARGS+=("$arg") ;;
  esac
done
if [ "${#ARGS[@]}" -ne 2 ]; then
  echo 'usage: hub/scripts/deploy-pages.sh [--dry-run] <version> "<summary>"' >&2
  exit 2
fi
VERSION=${ARGS[0]}
SUMMARY=${ARGS[1]}
fail() { echo "deploy-pages: $*" >&2; exit 1; }
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "version '$VERSION' is not like 3.6.0"
[ -n "${SUMMARY// /}" ] || fail 'the summary is empty'

ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
SITE="$ROOT/site-dist"
APK_DIR=${PLAY_LAND_APK_DIR:-$ROOT/hub/apk}
APK_DIR=$(cd "$APK_DIR" 2>/dev/null && pwd) || fail "no APK folder ${PLAY_LAND_APK_DIR:-$ROOT/hub/apk}: run npm run apk -- --acorn-guard in hub/"
PAGES=https://nydad.github.io/play-land
SUBJECT="Deploy play land with 도토리 수비대 $VERSION: $SUMMARY"
[ $DRY = 1 ] && echo "deploy-pages: DRY RUN, $VERSION \"$SUMMARY\"" || echo "deploy-pages: $VERSION \"$SUMMARY\""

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
GAME_VERSION=$(node -p "require('$ROOT/acorn-guard/package.json').version")
[ "$GAME_VERSION" = "$VERSION" ] || fail "acorn-guard/package.json says $GAME_VERSION, not $VERSION"
if [ -n "$(git -C "$ROOT" status --porcelain --untracked-files=no)" ]; then
  [ $DRY = 1 ] || fail 'the working tree has uncommitted changes, and the site is built from it: commit or stash them first'
  echo '  note: uncommitted changes in the working tree (a real run refuses here)'
fi

# 1. The site and its tests.
export PLAY_LAND_APK_DIR="$APK_DIR"
(cd "$ROOT/hub" && npm run site && npm test)
[ -f "$SITE/.nojekyll" ] || fail 'site-dist/.nojekyll is missing'
for apk in acorn-guard.apk play-land.apk; do
  cmp -s "$APK_DIR/$apk" "$SITE/apk/$apk" || fail "site-dist/apk/$apk is not the checked $APK_DIR/$apk"
done
HEADER=$(head -n 1 "$SITE/sw.js")
BUILD=$(sed -n 's/.* build \([0-9a-f][0-9a-f]*\) .*/\1/p' <<<"$HEADER")
case "$HEADER" in *"acorn-guard $VERSION "*) ;; *) fail "site-dist/sw.js says '$HEADER', not acorn-guard $VERSION" ;; esac
[ -n "$BUILD" ] || fail "no build hash in site-dist/sw.js: '$HEADER'"
SCRIPT=$(grep -o 'assets/[^"]*\.js' "$SITE/acorn-guard/index.html" | head -n 1)
[ -n "$SCRIPT" ] || fail 'site-dist/acorn-guard/index.html loads no assets/*.js'
echo "  site: $HEADER"

# 2. A temporary gh-pages worktree, removed on every exit.
TMP=$(mktemp -d "${TMPDIR:-/tmp}/deploy-pages.XXXXXX")
GHP="$TMP/ghp"
cleanup() {
  if [ -d "$GHP" ]; then git -C "$ROOT" worktree remove --force "$GHP" >/dev/null 2>&1 || true; fi
  rm -rf "$TMP"
  git -C "$ROOT" worktree prune
}
trap cleanup EXIT
if [ $DRY = 1 ]; then echo '  dry run: no fetch, origin/gh-pages as it is'
else git -C "$ROOT" fetch origin gh-pages; fi
git -C "$ROOT" worktree add --detach "$GHP" origin/gh-pages
echo "  gh-pages: $(git -C "$GHP" log -1 --format='%h %s')"

# 3. The copy. --delete drops files the new site no longer has; .git stays.
if command -v rsync >/dev/null; then
  rsync -a --delete --exclude .git "$SITE/" "$GHP/"
else
  echo '  (no rsync: emptying the worktree but .git, then cp -a)'
  find "$GHP" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
  cp -a "$SITE/." "$GHP/"
fi
[ -f "$GHP/.nojekyll" ] || : > "$GHP/.nojekyll"
git -C "$GHP" add -A
CHANGES=$(git -C "$GHP" status --short | wc -l)
echo "  git status ($CHANGES changes):"
git -C "$GHP" status --short | head -n 60 | sed 's/^/    /'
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
echo "  waiting for $PAGES to serve acorn-guard $VERSION, build $BUILD (up to 10 min)"
deadline=$((SECONDS + 600))
while :; do
  now=$(date +%s)
  sw=$(curl -fsS -H 'Cache-Control: no-cache' "$PAGES/sw.js?deploy=$now" 2>/dev/null | head -n 1 || true)
  page=$(curl -fsS -H 'Cache-Control: no-cache' "$PAGES/acorn-guard/?deploy=$now" 2>/dev/null || true)
  case "$sw" in
    *"acorn-guard $VERSION "*" build $BUILD "*)
      case "$page" in *"$SCRIPT"*) echo "deploy-pages: live: $sw"; exit 0 ;; esac ;;
  esac
  [ $SECONDS -lt $deadline ] || fail "pushed, but after 10 min Pages still serves '${sw:-nothing}': see https://github.com/nydad/play-land/actions"
  sleep 15
done
