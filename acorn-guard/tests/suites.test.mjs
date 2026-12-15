// 3.7.0 the suite guard (docs/SEQUEL.md §8): tests/run.mjs runs a fixed list of suites, and a test file it does not list never runs, so it looks
// as if it passed. Every tests/*.test.mjs must be on the list, and every suite on the list must exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const DIR = new URL('./', import.meta.url);

test('3.7.0 every tests/*.test.mjs is listed in tests/run.mjs, once, and every listed suite exists', () => {
  const list = readFileSync(new URL('run.mjs', DIR), 'utf8').match(/const suites = \[([\s\S]*?)\];/);
  assert.ok(list, 'tests/run.mjs keeps its suites in `const suites = [...]`');
  const listed = [...list[1].matchAll(/'tests\/([^']+)'/g)].map(m => m[1]);
  const files = readdirSync(DIR).filter(name => name.endsWith('.test.mjs'));
  assert.deepEqual(files.filter(name => !listed.includes(name)), [], 'suites run.mjs does not run');
  assert.deepEqual(listed.filter(name => !files.includes(name)), [], 'suites run.mjs lists that do not exist');
  assert.deepEqual(listed.filter((name, i) => listed.indexOf(name) !== i), [], 'suites run.mjs lists twice');
});
