import { MAP } from '../data/map.js';
import { ENEMIES } from '../data/enemies.js';
import { PAD } from '../data/constants.js';
import { Assets, RigBatches, towerStarHeight } from './art.js';
import { PortableRigs } from './portable.js';
import { FEEL, Feel, SHAKING_ABILITIES } from './feel.js';
import { Stage } from './renderer.js';
import { CameraFollow, routesOf } from './camera.js';
import { Terrain } from './terrain.js';
import { Effects } from './effects.js';
import { Enemies } from './enemies.js';
import { Items } from './items.js';
import { Village } from './village.js';
import { Numbers } from './numbers.js';
import { jackpotFundsPurchase } from './reward-cues.js';
import { SceneryFade } from './scenery-fade.js';
import { Ambient } from './ambient.js';
import './level-up.css';

function findId(list, id) {
  for (const row of list) if (row.id === id) return row;
}
export function createView(canvas, options = {}) {
  const routes = routesOf(MAP),
    camera = new CameraFollow(MAP, routes),
    feel = new Feel(options.reducedMotion);
  const scenery = new SceneryFade(),
    stage = new Stage(canvas, camera.camera, options, scenery.uniforms),
    assets = new Assets();
  const batches = stage.renderer.extensions.has('WEBGL_multi_draw')
    ? new RigBatches(stage.scene, scenery)
    : new PortableRigs(stage.scene, scenery);
  const fx = new Effects(stage.scene, assets, camera, feel);
  const terrain = new Terrain(stage.scene, MAP, routes, assets, batches, fx, scenery);
  const ambient = new Ambient(stage.scene, terrain, fx, scenery);
  const enemies = new Enemies(stage.scene, assets, batches, terrain, fx, camera.camera, feel);
  const items = new Items(stage.scene, assets, batches, terrain, fx);
  const village = new Village(assets, batches, terrain, fx, enemies),
    numbers = new Numbers(canvas, camera);
  function wheel(e) {
    if (camera.overview || e.ctrlKey || !e.deltaY) return;
    e.preventDefault();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1);
    camera.zoom = Math.min(1.6, Math.max(0.75, camera.zoom * Math.exp(-pixels * 0.0015)));
  }
  canvas.addEventListener('wheel', wheel, { passive: false });
  const pending = [],
    bossIds = new Set(),
    goldWaves = new Set(),
    starBursts = new Set(),
    locations = new Map();
  let latestWave = 0, lastSimTime = 0, lastMultiStop = -Infinity;
  let previewPlot = null, previewRange = 0;
  let gen = null,
    needsReset = true,
    load = false,
    ready = false,
    disposed = false,
    clock = 0,
    renderDt = 0, blast = null;
  function clear(s) {
    gen = s.gen;
    needsReset = false;
    clock = 0;
    previewPlot = null;
    latestWave = s.wave.latest;
    lastSimTime = s.t;
    goldWaves.clear();
    starBursts.clear();
    ambient.reset();
    feel.reset();
    lastMultiStop = -Infinity;
    delete canvas.dataset.levelBurst;
    camera.reset();
    scenery.reset();
    numbers.reset();
    fx.reset();
    enemies.reset();
    items.reset();
    terrain.reset(s);
    village.reset(s);
    locations.clear();
    bossIds.clear();
    if (s.phase === 'victory') startFinale();
  }
  function startFinale() {
    camera.overview = false;
    fx.finale = true;
    fx.festivalAge = 0;
    fx.firework = 0;
  }
  function resize(w, h) {
    if (disposed) return;
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    stage.resize(w, h);
    camera.resize(w, h);
    scenery.resize(w, h);
    numbers.resize(w, h);
  }
  function event(e, s, index) {
    const h = s.hero;
    switch (e.type) {
      case 'waveStart':
        latestWave = e.globalIndex;
        break;
      case 'waveMod':
        if (e.kind === 'gold') goldWaves.add(e.wave);
        break;
      case 'chapterStart':
        if ((!load || e.chapter > 1) && s.mode !== 'endless' && e.newPaths?.length) {
          terrain.start(s, e.newPaths, e.chapter);
          camera.open(e.newPaths);
        }
        break;
      case 'bossAbility':
        if (e.ability === 'intro') {
          camera.boss(e.id, e.x, e.z);
          feel.bossIntro();
        } else {
          if (SHAKING_ABILITIES.has(e.ability)) {
            feel.bump(FEEL.bossAbility);
            fx.ring(e.x, e.z, Math.max(1.8, e.r), e.ability === 'roar' ? 0xffab86 : 0xf2ce8c, 0.56);
          }
          if (e.ability === 'dig' || e.ability === 'surface' || e.ability === 'burrow')
            fx.burst('dust', e.x, 0.2, e.z, 12, 0xc6a57a, 2);
        }
        break;
      case 'shot':
        if (e.kind === 'ultCone') items.fallingCone(e, s);
        else fx.shot(e, village.muzzle(e.owner), s.fever.t > 0);
        break;
      case 'spawn':
        if (e.bush) {
          const animal=enemies.find(e.id);
          terrain.bushSpawn(e,animal?.yaw ?? 0);
          if (animal && enemies.byId.has(e.id)) enemies.bushSpawns.add(e.id);
        }
        break;
      case 'hit': {
        const enemy = enemies.find(e.id) ?? locations.get(e.id);
        const height = enemies.headHeight(enemy);
        const y = e.y + height + terrain.height(e.x, e.z);
        const group = e.dtype === 'blast' && blast &&
          (e.x-blast.x)**2+(e.z-blast.z)**2 <= (blast.r+(enemy?.size ?? 1.8))**2 ? blast : null;
        const def = ENEMIES[enemy?.enemy ?? enemy?.type];
        const maxHp = enemy?.maxHp ?? (def?.hp ?? e.dmg)*s.wave.hpMul*(enemy?.elite ? 4 : 1);
        numbers.add(
          e.id,
          e.dmg,
          group?.x ?? e.x,
          y,
          group?.z ?? e.z,
          e.crit ? 'crit' : e.blocked ? 'blocked' : e.dtype === 'poison' ? 'poison' : 'normal',
          e.blocked,
          maxHp, !!group,
        );
        enemies.hit(e.id);
        fx.hit(e, y - height * 0.25);
        if (e.crit && (enemy?.boss || bossIds.has(e.id))) feel.hitStop();
        else if (e.crit && enemy?.elite) feel.hitStop(FEEL.bigCritStop);
        break;
      }
      case 'dot':
      case 'heal': {
        const m = enemies.find(e.id) ?? locations.get(e.id);
        if (!m) break;
        const y = (m.y ?? 0) + enemies.headHeight(m) + terrain.height(m.x, m.z);
        if (e.type === 'heal') fx.particle('star', m.x, y, m.z, 0, 0.8, 0, 0x82ed92, 0.18, 0.32, 0);
        else numbers.add(e.id, e.dmg, m.x, y, m.z, 'poison', false, m.maxHp);
        break;
      }
      case 'kill': {
        const wave = enemies.find(e.id)?.wave ?? latestWave;
        if (e.enemy === 'toad' || goldWaves.has(wave)) {
          // A kill follows its coinSpawn (and a second pile for stolen loot).
          // Keep the tint on these IDs even if the wave ends before pickup.
          for (let i = index - 1; i >= 0; i--) {
            const drop = pending[i];
            if (drop.type !== 'coinSpawn' || drop.x !== e.x || drop.z !== e.z) break;
            items.gildDrop(drop.ids);
          }
        }
        enemies.kill(e, s.mode !== 'endless');
        break;
      }
      case 'jackpot': {
        // A lucky toad can emit both its rolled tier and its toad tier for the same drop.
        const next = pending[index + 1];
        if (next?.type === 'jackpot' && next.tier === 'toad' && next.x === e.x &&
            next.z === e.z && next.amount === e.amount) break;
        const y = terrain.height(e.x, e.z);
        if (jackpotFundsPurchase(s, e.amount)) fx.jackpot(e, y);
        numbers.add(e, e.amount, e.x, y + 1.6, e.z, 'gold');
        break;
      }
      case 'luckyUpgrade':
        starBursts.add(e.towerId);
        break;
      case 'multiKill':
        // Cannons clear ant swarms several times a second late in a fight: freeze at most every 1.2 s.
        if (camera.project(e.x, 0.3, e.z).onScreen && feel.clock - lastMultiStop >= FEEL.multiStopGap) {
          feel.hitStop(FEEL.multiStop);
          lastMultiStop = feel.clock;
        }
        fx.ring(e.x,e.z,2.2,0xffe580,.45,.90);
        fx.sparkles(e.x,.98,e.z,16,3.65,false,.82);
        numbers.add(e,e.count,e.x,2.35,e.z,'multi');
        break;
      case 'chain': {
        const origin = e.points[0];
        const tower = s.towers.find(t => t.type === 'shroom' && t.x === origin[0] && t.z === origin[2]);
        fx.chain(e.points, e.kind, tower && village.muzzle(tower.id));
        break;
      }
      case 'explode':
        blast = e;
        if (!items.deferImpact(e)) fx.explode(e);
        break;
      case 'pulse':
        fx.ring(
          e.x,
          e.z,
          e.r,
          e.kind === 'lantern' ? 0xffd584 : e.kind === 'freeze' ? 0xc7f4ff : 0x7fdbff,
          0.52,
          0.944,
        );
        fx.burst(
          e.kind === 'lantern' ? 'star' : 'drop',
          e.x,
          0.44,
          e.z,
          5,
          e.kind === 'lantern' ? 0xffdc78 : 0x98e2f5,
          1.2,
        );
        break;
      case 'status': {
        if (!e.on) break;
        const m = enemies.find(e.id) ?? locations.get(e.id);
        if (!m) break;
        const y = (m.y ?? 0) + (m.size ?? 0.5);
        if (e.status === 'shellBreak') {
          fx.burst('chip', m.x, y, m.z, 9, 0x7e6290, 2.6);
          if (m.type === 'kingbeetle') enemies.shells.set(e.id, (enemies.shells.get(e.id) ?? 0) + 1);
        } else if (e.status === 'stun' || e.status === 'revealed') fx.burst('star', m.x, y, m.z, 4, 0xffce65, 1.2);
        else if (e.status === 'wet' || e.status === 'frozen')
          fx.burst('drop', m.x, y * 0.7, m.z, 6, e.status === 'wet' ? 0x64c6ee : 0xcffaff, 1.6);
        break;
      }
      case 'knock': {
        const m = enemies.find(e.id) ?? locations.get(e.id);
        if (m) fx.burst('dust', m.x, 0.15, m.z, 4, 0xc19970, 1 + e.dist);
        break;
      }
      case 'ult':
        camera.ultimate(e.x,e.z,e.r);
        feel.bump(FEEL.ultImpact);
        fx.ring(e.x, e.z, e.r * 1.45, 0xffb242, 0.64, 0.945);
        break;
      case 'coinPick':
        fx.burst('star', h.x, 0.62, h.z, e.golden ? 5 : 2, e.golden ? 0xffce42 : 0xffe69f, 0.95);
        break;
      case 'coinSteal':
        items.steal(e, enemies.find(e.thiefId), s);
        break;
      case 'build':
      case 'upgrade':
      case 'pay': {
        const p = findId(s.plots, e.plotId);
        if (!p) break;
        const count = e.type === 'pay' ? 1 : 4;
        for (let i = 0; i < count; i++)
          fx.zip(h.x + Math.sin(i * 2) * 0.27, 0.74, h.z + Math.cos(i) * 0.2, p.padX, 0.26, p.padZ, i * 0.036);
        if (e.type !== 'pay') fx.build(p.x, p.z, e.level ?? 1);
        if (e.type === 'upgrade') {
          const y = terrain.height(p.x,p.z) + 2.9;
          numbers.add(e.towerId,e.level,p.x,y,p.z,'upgrade');
        }
        break;
      }
      case 'sell': {
        const p = findId(s.plots, e.plotId);
        if (p) fx.burst('dust', p.x, 0.32, p.z, 9, 0xcfad87, 1.6);
        break;
      }
      case 'wake':
        village.wakeAt(findId(s.towers, e.towerId));
        break;
      case 'disable': {
        const t = findId(s.towers, e.towerId);
        if (t) fx.burst('dust', t.x, 0.15, t.z, 8, 0xc19c74, 1.6);
        break;
      }
      case 'leak':
      case 'bossLeak':
        if (e.type === 'leak' && ENEMIES[e.enemy]?.boss) break;
        enemies.leak(e, s, locations.get(e.id));
        feel.bump(e.type === 'bossLeak' ? FEEL.maxFrameTrauma : FEEL.leak * Math.min(1.5, Math.sqrt(e.bite / 2)));
        fx.burst('chip', s.barn.x, 1.4, s.barn.z, 5, 0xb88253, 2);
        break;
      case 'levelUp':
        feel.level = FEEL.levelTime;
        canvas.dataset.levelBurst = '';
        fx.levelUp(h.x,h.z);
        break;
      case 'crateOpen':
        fx.burst('confetti', h.x, 1, h.z, 10, 0xffbd5b, 2);
        break;
      case 'chapterClear':
        fx.burst('coin', s.barn.x, 3, s.barn.z, 22, 0xffffff, 3.4);
        fx.sparkles(h.x,1,h.z,20,3.8);
        break;
      case 'victory':
        startFinale();
        break;
    }
  }
  function handle(events) {
    if (disposed) return;
    for (const e of events) {
      if (e.type === 'reset') {
        pending.length = 0;
        needsReset = true;
        load = e.reason !== 'start';
        feel.reset();
        fx.reset();
        numbers.reset();
        camera.reset();
      } else pending.push(e);
    }
  }
  function towerAccents(s) {
    for (const tower of s.towers) {
      const rec = village.towers.get(tower.id);
      if (!rec) continue;
      if (tower.level===5 && tower.overdrive>0) {
        const y=terrain.height(tower.x,tower.z)+0.09;
        fx.mark(tower.x,y,tower.z,1.63,0x5a482d,0.66,0.89);
        fx.mark(tower.x,y+0.006,tower.z,1.63,0xffcf46,0.98,0.89,tower.overdrive/PAD.boostCap);
      }
      if (tower.fireT < FEEL.recoilTime && !tower.disabled && !tower.stunned) {
        const recoil = rec.recoil ??= rec.rig.parts.head.getObjectByName('recoil');
        if (recoil) {
          const kick = (1 - tower.fireT / FEEL.recoilTime) ** 2 * feel.motion;
          // The rig restores its articulated joint before each frame's accent.
          recoil.position.z = -(tower.type === 'cannon' ? 0.34 : 0.13) * kick;
          batches.sync(rec);
        }
        if (s.fever.t > 0 && tower.type !== 'tree') {
          const tip = village.muzzle(tower.id);
          if (tip) fx.glow(tip.x, tip.y, tip.z, 0.8 * (1 - tower.fireT / FEEL.recoilTime), 0xffb727);
        }
      }
      if (!tower.stars) continue;
      const y = towerStarHeight(rec);
      if (starBursts.has(tower.id)) fx.sparkles(tower.x, y, tower.z, 12, 2.3);
      const right = camera.camera.matrixWorld.elements;
      for (let i = 0; i < tower.stars; i++) {
        const offset = (i - (tower.stars - 1) * 0.5) * FEEL.starRadius * 2.15;
        const x = tower.x + offset * right[0], z = tower.z + offset * right[2];
        const top = y + 0.04 * Math.sin(clock * 3 + i);
        fx.facingStar(x, top, z, FEEL.starRadius, 0x87541b);
        fx.facingStar(x + right[8] * 0.04, top + right[9] * 0.04, z + right[10] * 0.04,
          FEEL.starRadius * 0.83, 0xffdf57);
      }
    }
    starBursts.clear();
  }
  function update(s, dt, realDt = dt) {
    if (disposed) return;
    if (!needsReset && s.gen !== gen) pending.length = 0;
    if (needsReset || s.gen !== gen) clear(s);
    ready = true;
    dt = Math.max(0, Math.min(0.25, dt || 0));
    realDt = Math.max(0, Math.min(0.25, realDt || 0));
    // Result cards can stay open indefinitely while the simulation stands still.
    if (s.phase === 'victory') dt = realDt;
    renderDt = realDt;
    clock += dt;
    feel.update(realDt);
    if (!feel.level && canvas.hasAttribute('data-level-burst')) delete canvas.dataset.levelBurst;
    enemies.index(s);
    bossIds.clear();
    locations.clear();
    for (const e of pending)
      if (e.type === 'spawn' || e.type === 'kill') {
        locations.set(e.id, e);
        if (e.boss) bossIds.add(e.id);
      }
    blast = null;
    for (const w of s.wave.running) if (w.mod === 'gold') goldWaves.add(w.globalIndex);
    for (let i = 0; i < pending.length; i++) event(pending[i], s, i);
    for (const id of goldWaves) {
      let alive = false;
      for (const w of s.wave.running) if (id === w.globalIndex) { alive = true; break; }
      if (!alive) goldWaves.delete(id);
    }
    blast = null;
    pending.length = 0;
    load = false;
    camera.update(s, realDt, feel);
    stage.lightAt(camera.point, camera.distance);
    terrain.update(s, dt, clock);
    ambient.update(s,clock*feel.motion,camera.point);
    enemies.update(s, dt, s.t, realDt);
    village.update(s, dt, clock, camera.overview);
    if (previewPlot && previewRange>0 && previewPlot===s.hero.padPlotId) {
      const plot=findId(s.plots,previewPlot);
      if (plot && plot.towerId==null)
        fx.mark(plot.x,terrain.height(plot.x,plot.z)+0.07,plot.z,previewRange,0x8ee9ff,0.84,0.977);
    }
    towerAccents(s);
    fx.runner(s.hero, village.hero.rig.root.position.y, s.fever.t > 0, Math.max(0, s.t - lastSimTime));
    lastSimTime = s.t;
    scenery.focus(scenery.uniforms.heroFocus, camera.camera, village.hero.rig.root.position, 0.85, realDt);
    const boss = s.bosses[0], root = boss && enemies.bosses.get(boss.id)?.rig.root;
    scenery.focus(scenery.uniforms.bossFocus, camera.camera, root?.visible && root.position,
      root ? enemies.headHeight(enemies.find(boss.id)) * 0.5 : 0, realDt);
    items.update(s, dt, clock);
    if (fx.finale) terrain.festival(fx.festivalAge);
    fx.update(s.phase === 'lost' ? realDt : dt, s, camera.point);
    batches.present?.(camera.camera);
    numbers.update(dt);
    stage.watchPerf(realDt);
  }
  resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  return {
    init(s) {
      needsReset = true;
      pending.length = 0;
      load = false;
      update(s, 0, 0);
    },
    handle,
    update,
    resize,
    replayFinale() {
      if (fx.finale && !needsReset && !disposed) startFinale();
    },
    render() {
      if (ready && !disposed) {
        stage.render(renderDt);
        numbers.draw();
      }
    },
    worldToScreen(x, y, z) {
      return camera.project(x, y, z);
    },
    setOverview(on) {
      camera.overview = !!on;
    },
    setRecommend(plotId) {
      village.recommend = plotId ?? null;
    },
    setBuildPreview(plotId,range) {
      previewPlot=plotId;
      previewRange=range;
    },
    setSettings(settings) {
      feel.settings(settings);
      if (settings.quality && settings.quality !== stage.quality) stage.setQuality(settings.quality);
    },
    timeScale() {
      return feel.scale();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      delete canvas.dataset.levelBurst;
      canvas.removeEventListener('wheel', wheel);
      pending.length = 0;
      locations.clear();
      bossIds.clear();
      numbers.dispose();
      village.clear();
      items.dispose();
      enemies.dispose();
      ambient.dispose();
      terrain.dispose();
      fx.dispose();
      batches.dispose();
      scenery.dispose();
      assets.dispose();
      stage.dispose();
    },
  };
}
