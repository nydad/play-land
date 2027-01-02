// 3.8.0 봄숲 (M2-build §2.1, §3.8): every comparison of a stage number with a constant reads the campaign's rules (c.rules, rulesOf(,
// strengthOf(, strengthAt() or is one of the lines below, recorded from the merged 3.7.0 tree (894dc2f) minus the ten P rerouted, each with its
// meaning in 2부. A new stage gate must say which campaign it belongs to: route it through the rules, or add it here with its reason.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FORWARD = /(chapter|stage)\s*(===|!==|[<>]=?)\s*[A-Z_.]+/;
const REVERSE = /[A-Z_.]+\s*(===|!==|[<>]=?)\s*(c\.s\.|s\.|cp\.|live\.)?(chapter|stage)\b/;
const ROUTED = /c\.rules|rulesOf\(|strengthOf\(|strengthAt\(/;
// [file, trimmed line]: the stage gates whose meaning is the same in both campaigns, or that 2부 never reaches in 3.8.0.
export const ALLOWED = [
  // grownAt(path,stage): 1부 burrow growth, digest-bound; its one run caller waves.js:474 never reaches it in 2부 stages 1-4 (growth starts at 5): M3 turns it off in spring with c.rules
  ['src/data/burrows.js', 'export const grownAt=(path,stage)=>stage>=BURROW_GROWTH.stage[path];'],
  // tierOf body; every caller passes strength in spring (§3.3 enemyHp/spawn, damage-forecast :34, economy :49, UI tierName §3.5)
  ['src/data/enemies.js', 'return tier < BLACK ? tier : BLACK + (chapter >= LATE_TIERS.shadowFrom ? 2 : chapter >= LATE_TIERS.silverFrom ? 1 : 0);'],
  // isLate body; spring callers read c.rules.late first (economy :226) or are 1부-only
  ['src/data/late.js', 'export const isLate = stage => stage > AUTHORED_STAGES;'],
  // isFinal body; callers data/chapters.js:141 (1부 table) and view/enemies.js:160 (1부 final stage look; spring never reaches 20)
  ['src/data/late.js', 'export const isFinal = stage => stage >= STORY_STAGES;'],
  // SKILL_CHAPTER: stage (standToast)
  ['src/data/text.js', 'standToast: chapter => \'대장이 마지막 힘으로 달려요! \' + (chapter >= SKILL_CHAPTER.ult ? \'꿀단지와 불 통나무로 막아요\' : \'꿀단지로 막아요\'),'],
  // 1부 table build loop (late stages), not a run gate
  ['src/data/tuning.js', 'for (let stage = AUTHORED_STAGES + 1; stage <= STORY_STAGES; stage++) {'],
  // 1부 table build loop, not a run gate
  ['src/data/tuning.js', 'for (let stage = 1; stage <= STORY_STAGES; stage++) {'],
  // 1부 wave authoring (late stages), not a run gate
  ['src/data/waves.js', 'if (stage>=AUTHORED_STAGES && local>=4) {'],
  // 1부 wave authoring (debut squads), not a run gate
  ['src/data/waves.js', 'const antBodies=antFiles.reduce((n,g)=>n+g.count,0), debut=stage===AUTHORED_STAGES ? DEBUT_SQUADS[local] : null;'],
  // snowDepth: SNOW is 0 in spring (§3.5 Look); its caller view/terrain decides
  ['src/data/winter.js', 'if (endless || stage === SNOW.from) return SNOW.open + (SNOW.hold - SNOW.open) * Math.min(1, Math.max(0, progress));'],
  // snowDepth: as above
  ['src/data/winter.js', 'if (stage < SNOW.from) return 0;'],
  // snowDepth: as above
  ['src/data/winter.js', 'if (stage <= SNOW.holdTo) return SNOW.hold;'],
  // SKILL_CHAPTER: stage (log aim, §3.6)
  ['src/sim/bot.js', 'const aim=s.chapter>=SKILL_CHAPTER.ult && s.hero.ultReady ? s.hero.logPreview : null;'],
  // SKILL_CHAPTER: stage (restore ult)
  ['src/sim/checkpoint.js', 'const ult=s.chapter>=SKILL_CHAPTER.ult ? cp.hero.ult : 0;'],
  // SKILL_CHAPTER: stage
  ['src/sim/combat.js', 'if (c.s.chapter<SKILL_CHAPTER.ult || h.casting) return;'],
  // SKILL_CHAPTER: stage
  ['src/sim/combat.js', 'if (chapter<SKILL_CHAPTER.ult || !h.ultReady || (phase!==\'wave\' && phase!==\'countdown\') || h.casting>0 || c.s.logs.length) {'],
  // SKILL_CHAPTER: stage
  ['src/sim/combat.js', 'if (c.s.chapter<SKILL_CHAPTER.rally || h.rallyCd>1e-9 || h.rallyT>0 || c.s.phase!==\'wave\' || c.tick%10!==0) return;'],
  // SKILL_CHAPTER: stage (skillLocked)
  ['src/sim/index.js', 'if (Object.hasOwn(SKILL_CHAPTER,cmd.type) && c.s.chapter<SKILL_CHAPTER[cmd.type]) return \'skillLocked\';'],
  // SKILL_CHAPTER: stage
  ['src/sim/luck.js', 'export const slotSymbols=c=>SLOT.symbols.filter(key=>key===\'ult\' ? c.s.chapter>=SKILL_CHAPTER.ult : !(key in SLOT.cap) || buffRoom(c,key)>0);'],
  // SLOT.storyFrom: stage
  ['src/sim/luck.js', '(c.s.mode===\'endless\' ? c.s.wave.latest-ENDLESS.offset>=SLOT.endlessFrom : c.s.chapter>=SLOT.storyFrom);'],
  // SKILL_CHAPTER: stage
  ['src/sim/perks.js', 'return !skill || chapter>=SKILL_CHAPTER[skill];'],
  // EVENT.story.from: 2부 only (the squirrel's story wave; its one caller, sim/events.js eventWave, reads c.rules.events first)
  ['src/sim/events.js', 'if (stage < E.from || !row) return null;'],
  // ROAD_SHUFFLE.from: stage
  ['src/sim/roads.js', 'if (!wave || mode !== \'story\' || chapter < ROAD_SHUFFLE.from || namesRoad(wave.tip)) return wave;'],
  // SKILL_CHAPTER: stage
  ['src/ui/boss-hud.js', 'return [look.title,body+(chapter>=SKILL_CHAPTER.rally ? \' · 응원 나팔은 모두 깨워요\' : \'\')];'],
  // roadLine, ROAD_SHUFFLE.from: stage (as roads.js:47)
  ['src/ui/briefing.js', 'export const roadLine=chapter=>chapter===ROAD_SHUFFLE.from ? \'굴에서 나오는 길이 웨이브마다 바뀔 수 있어요 · 다음 웨이브 판을 보세요\' : \'\';'],
  // surpriseLines at SURPRISE_FROM (9): 1부 late text; spring stages 1-4 never reach it (M3 routes it with c.rules.surprises)
  ['src/ui/briefing.js', 'if(chapter!==SURPRISE_FROM) return [];'],
  // SKILL_CHAPTER: stage
  ['src/ui/index.js', 'look.name+\' 초소 곁에 \'+(six ? \'가서 \' : K.HERO.wakeTime+\'초 서서 \')+(look.accent===\'ice\'?\'깨요\':\'파내요\')+(live.chapter>=K.SKILL_CHAPTER.rally?\' · 응원 나팔은 모두 깨워요\':\'\'),'],
  // SKILL_CHAPTER: stage
  ['src/ui/index.js', 'case \'ultReady\':if(live.chapter>=K.SKILL_CHAPTER.ult) toast(\'불 통나무를 쓸 수 있어요\');break;'],
  // 3.8.0 (c) the boots' share beat: 2부 only (campaignOf), the stage-4 clear that brings them (GEAR.boots.storyAfter; gearAt's story branch)
  ['src/view/index.js', 'if (campaignOf(s) === \'spring\' && e.chapter === GEAR.boots.storyAfter) village.bootsHeld = true;'],
  // 3.9.0 (a) the feather's share beat the same way: 2부 only, the stage-8 clear (GEAR.feather.storyAfter)
  ['src/view/index.js', 'if (campaignOf(s) === \'spring\' && e.chapter === GEAR.feather.storyAfter) village.featherHeld = true;'],
  // SKILL_CHAPTER: stage (6.0.0 the early call fills the log's gauge)
  ['src/sim/feel.js', 'return { field, pot: seconds * call.pot * brave, log: s.chapter >= SKILL_CHAPTER.ult ? seconds * call.log * brave : 0,'],
  // FEEL6.shop.from: stage (6.0.0 손보는 시간: the board's own seventh stage in either campaign, when its sites stand full)
  ['src/sim/feel.js', 'const shopAt = (c, stage, mode) => { const S = row(c, \'shop\'); return S && mode === \'story\' && stage >= S.from ? S : null; };'],
  // SKILL_CHAPTER: stage (6.0.0 what the early call paid)
  ['src/ui/beats.js', 'hud.enqueue(FEEL_TEXT.dared, FEEL_TEXT.paid(number(e.coins), live.chapter >= SKILL_CHAPTER.honey && e.pot >= 1 ? Math.round(e.pot) : 0, Math.round(100 * e.log)), \'coin\', \'toast\', { duration: 2000, ttl: 1500 });'],
  // SKILL_CHAPTER: stage (6.0.0 what the early call would pay)
  ['src/ui/beats.js', 'const pot = live.chapter >= SKILL_CHAPTER.honey ? Math.round(Math.min(h.honeyCd, p.pot)) : 0, log = h.ultReady ? 0 : Math.round(100 * p.log);'],
];
const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []);

test('3.8.0 every stage gate in src reads the campaign rules or is on the recorded allowlist', () => {
  const allowed = new Set(ALLOWED.map(([file, text]) => file + '\n' + text)), seen = new Set(), stray = [];
  for (const path of files(join(ROOT, 'src'))) {
    const file = relative(ROOT, path).split('\\').join('/');
    readFileSync(path, 'utf8').split('\n').forEach((line, i) => {
      if (!FORWARD.test(line) && !REVERSE.test(line)) return;
      const key = file + '\n' + line.trim();
      if (allowed.has(key)) { seen.add(key); return; }
      if (!ROUTED.test(line)) stray.push(file + ':' + (i + 1) + ' ' + line.trim());
    });
  }
  assert.deepEqual(stray, [], 'a stage gate that reads no campaign rule: route it through c.rules / rulesOf(s), or allowlist it with its 2부 meaning');
  assert.deepEqual([...allowed].filter(key => !seen.has(key)).map(key => key.replace('\n', ': ')), [], 'an allowlisted line is gone: take it off the list');
});

test('3.8.0 the scan finds what it is meant to find (both forms, a routed line passes)', () => {
  for (const line of ['if (s.chapter>=WAVE.surgeFrom) x();', 'const a = stage < SNOW.from;']) assert.ok(FORWARD.test(line), line);
  assert.ok(REVERSE.test('if (AUTHORED_STAGES < c.s.chapter) x();'));
  assert.ok(ROUTED.test('const late=strengthOf(c.s)>=WAVE.surgeFrom;'));
  assert.ok(!FORWARD.test('s.chapter <= built') && !REVERSE.test('built >= s.chapter'));
});
