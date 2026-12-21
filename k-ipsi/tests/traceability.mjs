// 실행 코드와 서로 다른 문서가 같은 판을 설명하는지 검사한다.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { loadEngine } from './engine.mjs'
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const get = (name) => readFileSync(join(root, name), 'utf8')
const req = get('docs/checklist.md'),
  todo = get('docs/research-todo.md'),
  book = get('docs/fieldnotes.md')
const requestIDs = [6, 8, 9, 13, 6].flatMap((count, i) =>
  Array.from({ length: count }, (_, j) => 'ABCDE'[i] + String(j + 1).padStart(2, '0')),
)
const ids = [...req.matchAll(/^- \[x\] ([A-E]\d{2}) · /gm)].map((m) => m[1])
assert.deepEqual(ids, requestIDs)
assert(!req.includes('- [ ]') && !todo.includes('- [ ]'))
const tests = get('tests/rules.mjs').match(/^test\('/gm)
const boundaries = get('tests/contracts.mjs').match(/^probe\('/gm)
assert.equal(tests.length, 36)
assert.equal(boundaries.length, 10)
for (const part of req.split(/^- \[x\] /gm).slice(1)) {
  assert(
    (part.includes('<br>\n  [') && part.includes('](..')) ||
      part.includes('](https://github.com/nydad/'),
    part.slice(0, 25),
  )
  for (const [, group, ref] of part.matchAll(/(규칙|경계) (\d{2}(?:·\d{2})*)/g)) {
    const max = group === '규칙' ? tests.length : boundaries.length
    for (const n of ref.split('·')) assert(+n >= 1 && +n <= max, ref)
  }
}
const refs = [
  ...todo.matchAll(
    /^- \[x\] R(\d{2}) · \[[^\]]+\]\((https?:\/\/[^)]+)\) · ([\d·]+)장 · (.+?)<br>\n  (.+)$/gm,
  ),
]
const chapters = book.split('\n## ').slice(1)
assert.equal(chapters.length, 28)
const sources = new Map()
for (const [i, chapter] of chapters.entries())
  for (const [, link] of chapter.matchAll(/\]\((https?:\/\/[^)]+)\)/g)) {
    if (!sources.has(link)) sources.set(link, new Set())
    sources.get(link).add(i + 1)
  }
assert.equal(sources.size, 79)
assert.equal(refs.length, 79)
for (const [index, [, id, url, which, related, note]] of refs.entries()) {
  assert.equal(+id, index + 1)
  assert.equal(url, [...sources.keys()][index])
  assert.equal([...sources.get(url)].join('·'), which)
  for (const id of related.split(' · ')) assert(ids.includes(id), id)
  assert(note.includes('**') && note.length > 16)
  if (+id >= 63 && +id <= 69) assert.match(new URL(url).hostname, /blog\.naver\.com$/)
  if (+id >= 70) assert.match(new URL(url).hostname, /cafe\.naver\.com$/)
}
for (const doc of [
  'README.md',
  'docs/checklist.md',
  'docs/research-todo.md',
  'docs/verification.md',
  'docs/fieldnotes.md',
]) {
  const path = dirname(join(root, doc))
  for (const [, link] of get(doc).matchAll(/\]\(([^)]+)\)/g)) {
    if (!link.startsWith('https:') && !link.startsWith('http:') && !link.startsWith('#'))
      assert(existsSync(resolve(path, link.split('#')[0])), doc + ' → ' + link)
  }
}
const e = loadEngine()
const sets = [e.stories, e.everyday, e.branchRows, e.leads].map((list) => list.length)
assert.deepEqual(sets, [46, 80, 74, 24])
const scenes = sets.reduce((a, b) => a + b)
assert(book.includes(scenes + '개 사건') && book.includes(2 * scenes + '개 선택'))
assert.equal(new Set(e.colleges.map((c) => c.school)).size, 27)
assert.equal(e.colleges.length, 36)
assert.equal(e.towns.length, 11)
assert.equal(new Set(e.towns.flatMap((row) => row[5])).size, 22)
assert.equal(Object.keys(e.workingLives).length, 25)
const previews = get('game.js').split('const samplesList = [')[1].split('\n]')[0].match(/^  \[/gm)
assert.equal(previews.length, 22)
console.log(
  '요청 ' +
    ids.length +
    '개 · 조사 ' +
    refs.length +
    '개 · 본문 장 번호와 구현 근거 · 장면 ' +
    scenes +
    '개 · 링크 일치',
)
