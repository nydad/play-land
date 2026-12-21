// 같은 브라우저 스크립트를 격리된 컨텍스트에서 불러온다. 상태를 복제한 테스트용 모델을 만들지 않는다.
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
const files = [
  'events',
  'base',
  'model',
  'locations',
  'school',
  'aspiration',
  'careers',
  'endings',
  'life',
  'house',
  'memories',
  'voice',
  'calendar',
  'deadline',
]
const source = files
  .map((f) => readFileSync(new URL('../' + f + '.js', import.meta.url), 'utf8'))
  .join('\n')
const bindings = [...source.matchAll(/^(?:function|const)\s+([\w가-힣]+)/gm)].map((m) => m[1])
bindings.push('month', 'monthInSchool', 'stamp', 'tracks', 'mean', 'mainTrack', 'sum')
export function loadEngine() {
  return vm.runInNewContext(source + ';\n({' + bindings.join(',') + '})', {
    Math,
    Number,
    String,
    Object,
    Array,
    Date,
    JSON,
    Boolean,
    Set,
    Map,
    Error,
    structuredClone,
  })
}
