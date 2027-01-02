import { spawnSync } from 'node:child_process';

const suites = [
  'tests/sim.test.mjs', 'tests/depth.test.mjs', 'tests/data.test.mjs', 'tests/save.test.mjs',
  'tests/practice.test.mjs', 'tests/v12.test.mjs', 'tests/v2.test.mjs', 'tests/stars.test.mjs',
  'tests/star-traits.test.mjs', 'tests/boss-warning.test.mjs', 'tests/placement.test.mjs', 'tests/hero.test.mjs',
  'tests/simplify.test.mjs', 'tests/arrows.test.mjs', 'tests/phone-perf.test.mjs', 'tests/tiers.test.mjs',
  'tests/offline-assets.test.mjs', 'tests/ui.test.mjs', 'tests/sites.test.mjs', 'tests/star-presentation.test.mjs',
  'tests/slot.test.mjs', 'tests/roles.test.mjs', 'tests/burrows.test.mjs', 'tests/awaken.test.mjs',
  'tests/variants.test.mjs', 'tests/disable.test.mjs', 'tests/roads.test.mjs', 'tests/hero-looks.test.mjs',
  'tests/bosses.test.mjs', 'tests/surprise.test.mjs', 'tests/arc.test.mjs', 'tests/grow.test.mjs',
  'tests/endless-forest.test.mjs', 'tests/endless-view.test.mjs', 'tests/visitors.test.mjs', 'tests/guests.test.mjs',
  'tests/detail.test.mjs', 'tests/display.test.mjs', 'tests/flow.test.mjs', 'tests/resume.test.mjs',
  'tests/admin.test.mjs', 'tests/music.test.mjs', 'tests/endless-pay.test.mjs', 'tests/story-adapt.test.mjs',
  'tests/endless-leaders.test.mjs', 'tests/endless-hunt.test.mjs', 'tests/suites.test.mjs', 'tests/forest-year.test.mjs',
  'tests/zones.test.mjs', 'tests/natives.test.mjs', 'tests/phase.test.mjs', 'tests/econ-band.test.mjs',
  'tests/campaign-freeze.test.mjs', 'tests/stage-gates.test.mjs', 'tests/spring-deal.test.mjs', 'tests/spring-save.test.mjs',
  'tests/spring-continuity.test.mjs', 'tests/spring-acts.test.mjs', 'tests/spring-act2.test.mjs', 'tests/spring-ui.test.mjs',
  'tests/spring-waves.test.mjs', 'tests/v6-late.test.mjs', 'tests/events.test.mjs', 'tests/spring-act3.test.mjs',
  'tests/flowers.test.mjs', 'tests/windmill.test.mjs', 'tests/spring-moves.test.mjs', 'tests/spring-act4.test.mjs',
  'tests/v6.test.mjs', 'tests/v6-threat.test.mjs', 'tests/v6-stagger.test.mjs', 'tests/v6-power.test.mjs',
  'tests/v6-feel.test.mjs', 'tests/v6-field.test.mjs', 'tests/v6-hud.test.mjs', 'tests/v6-dust.test.mjs',
  'tests/v6-hands.test.mjs', 'tests/v6-tail.test.mjs', 'tests/sim-pool.test.mjs', 'tests/v6-combine.test.mjs',
  'tests/v6-feel2.test.mjs', 'tests/v6-repair.test.mjs', 'tests/v6-wild.test.mjs', 'tests/v6-wild-ball.test.mjs',
  'tests/v6-wild-plank.test.mjs', 'tests/v6-wild-spider.test.mjs', 'tests/v6-wild-fox.test.mjs', 'tests/v6-wild-tiger.test.mjs',
  'tests/v6-wild-tree.test.mjs', 'tests/v6-wild-ice.test.mjs', 'tests/v6-rules.test.mjs', 'tests/v6-mend.test.mjs',
  'tests/v6-finale.test.mjs',
];
// --part=i/n: every n-th suite from the i-th, one process at a time. n of them started together share the work and say sooner which part failed.
const part = process.argv.find(a => a.startsWith('--part='))?.slice(7).split('/').map(Number);
const run = part ? ['--test-concurrency=1', ...suites.filter((_, i) => i % part[1] === part[0] - 1)] : suites;
const result = spawnSync(process.execPath, ['--test', ...run], { stdio: 'inherit' });
if (result.error) throw result.error;
const status = result.status ?? 1;
console.log(status === 0 ? 'Simulation, data and save checks passed.' : 'Simulation, data or save checks failed.');
process.exitCode = status;
