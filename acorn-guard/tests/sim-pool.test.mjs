// tools/sim-pool.mjs: a remembered run comes back whole and only for the same job on the same loop, and no more turns are out than there are slots.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const home = mkdtempSync(join(tmpdir(), 'acorn-sim-test-'));
process.env.AG_SIM_CACHE = home; process.env.AG_SIM_SLOTS = '2';
const { everyTurn, memory, turn } = await import('../tools/sim-pool.mjs');
test.after(() => rmSync(home, { recursive: true, force: true }));

test('a run is remembered by its job, whatever its place in the batch, and forgotten when the play loop changes', () => {
  const m = memory('loop 1'), row = { seed: 3, stages: [{ stage: 1, barn: 50 }], third: null };
  assert.equal(m.get({ i: 0, kind: 'careful', seed: 3 }), null);
  m.set({ i: 0, kind: 'careful', seed: 3, last: undefined }, row);
  assert.deepEqual(m.get({ seed: 3, kind: 'careful', i: 9 }), row);
  assert.equal(m.get({ i: 0, kind: 'careful', seed: 4 }), null);
  assert.equal(memory('loop 2').get({ i: 0, kind: 'careful', seed: 3 }), null);
});
test('two slots: the third waits until one is given back, and the speed gate waits for all of them', async () => {
  const a = await turn(), b = await turn(); let third = null;
  const wait = turn().then(give => { third = give; });
  await new Promise(r => setTimeout(r, 400)); assert.equal(third, null);
  a(); await wait; assert.ok(third);
  let whole = null; const all = everyTurn().then(give => { whole = give; });
  b(); await new Promise(r => setTimeout(r, 400)); assert.equal(whole, null);
  third(); await all; assert.equal(readdirSync(join(home, 'turns')).length, 2);
  whole(); assert.equal(readdirSync(join(home, 'turns')).length, 0);
});
