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
  'tests/spring-waves.test.mjs', 'tests/events.test.mjs', 'tests/spring-act3.test.mjs', 'tests/flowers.test.mjs',
  'tests/windmill.test.mjs', 'tests/spring-moves.test.mjs', 'tests/spring-act4.test.mjs', 'tests/hoard.test.mjs',
  'tests/links.test.mjs', 'tests/evolved.test.mjs', 'tests/v5-screens.test.mjs', 'tests/v5-data.test.mjs',
  'tests/v5-sim.test.mjs', 'tests/v5-reso.test.mjs', 'tests/director.test.mjs', 'tests/v5-faces.test.mjs',
  'tests/v5-art.test.mjs', 'tests/v5-audio.test.mjs',
  'tests/v5-stage.test.mjs',
  'tests/star-traits.test.mjs', 'tests/boss-warning.test.mjs', 'tests/placement.test.mjs',
  'tests/hero.test.mjs', 'tests/simplify.test.mjs', 'tests/arrows.test.mjs',
  'tests/phone-perf.test.mjs', 'tests/tiers.test.mjs', 'tests/offline-assets.test.mjs',
  'tests/ui.test.mjs',
  'tests/sites.test.mjs', 'tests/star-presentation.test.mjs', 'tests/slot.test.mjs', 'tests/roles.test.mjs', 'tests/burrows.test.mjs', 'tests/awaken.test.mjs', 'tests/variants.test.mjs',
  'tests/disable.test.mjs', 'tests/roads.test.mjs',
  'tests/hero-looks.test.mjs', 'tests/bosses.test.mjs', 'tests/surprise.test.mjs', 'tests/arc.test.mjs', 'tests/grow.test.mjs',
  'tests/endless-forest.test.mjs', 'tests/endless-view.test.mjs',
  'tests/visitors.test.mjs', 'tests/guests.test.mjs', 'tests/detail.test.mjs', 'tests/display.test.mjs', 'tests/flow.test.mjs', 'tests/resume.test.mjs', 'tests/admin.test.mjs', 'tests/music.test.mjs',
  'tests/endless-pay.test.mjs', 'tests/story-adapt.test.mjs', 'tests/endless-leaders.test.mjs', 'tests/endless-hunt.test.mjs',
  'tests/suites.test.mjs', 'tests/forest-year.test.mjs', 'tests/zones.test.mjs', 'tests/natives.test.mjs',
  'tests/phase.test.mjs', 'tests/econ-band.test.mjs',
  'tests/campaign-freeze.test.mjs', 'tests/stage-gates.test.mjs', 'tests/spring-deal.test.mjs', 'tests/spring-save.test.mjs', 'tests/spring-continuity.test.mjs', 'tests/spring-acts.test.mjs', 'tests/spring-act2.test.mjs', 'tests/spring-ui.test.mjs',
  'tests/spring-waves.test.mjs',
  'tests/events.test.mjs', 'tests/spring-act3.test.mjs', 'tests/flowers.test.mjs', 'tests/windmill.test.mjs',
  'tests/spring-moves.test.mjs',
  'tests/spring-act4.test.mjs', 'tests/hoard.test.mjs', 'tests/links.test.mjs',
  'tests/evolved.test.mjs', 'tests/v5-screens.test.mjs',
  'tests/v5-data.test.mjs', 'tests/v5-sim.test.mjs', 'tests/v5-reso.test.mjs', 'tests/v5-stage.test.mjs', 'tests/v5-bosses.test.mjs', 'tests/v5-vary.test.mjs',
];
const result = spawnSync(process.execPath, ['--test', ...suites], { stdio: 'inherit' });
if (result.error) throw result.error;
const status = result.status ?? 1;
console.log(status === 0 ? 'Simulation, data and save checks passed.' : 'Simulation, data or save checks failed.');
process.exitCode = status;
