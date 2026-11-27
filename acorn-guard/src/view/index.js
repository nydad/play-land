import { MAP } from '../data/map.js';
import { Assets, RigBatches } from './art.js';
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
import { SceneryFade } from './scenery-fade.js';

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
  const fx = new Effects(stage.scene, assets, camera.camera, feel);
  const terrain = new Terrain(stage.scene, MAP, routes, assets, batches, fx, scenery);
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
    locations = new Map();
  let gen = null,
    needsReset = true,
    load = false,
    ready = false,
    disposed = false,
    clock = 0,
    renderDt = 0;
  function clear(s) {
    gen = s.gen;
    needsReset = false;
    clock = 0;
    feel.reset();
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
    fx.finale = s.phase === 'victory';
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
  function event(e, s) {
    const h = s.hero;
    switch (e.type) {
      case 'chapterStart':
        if (!load && s.mode !== 'endless' && e.newPaths?.length) {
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
        else fx.shot(e, village.muzzle(e.owner));
        break;
      case 'hit': {
        const enemy = enemies.find(e.id);
        const height = enemies.headHeight(enemy ?? locations.get(e.id));
        const y = e.y + height + terrain.height(e.x, e.z);
        numbers.add(
          e.id,
          e.dmg,
          e.x,
          y,
          e.z,
          e.crit ? 'crit' : e.blocked ? 'blocked' : e.dtype === 'poison' ? 'poison' : 'normal',
          e.blocked,
        );
        enemies.hit(e.id);
        fx.hit(e, y - height * 0.25);
        if (e.crit && (enemy?.boss || bossIds.has(e.id))) feel.hitStop();
        break;
      }
      case 'dot':
      case 'heal': {
        const m = enemies.find(e.id) ?? locations.get(e.id);
        if (m)
          numbers.add(
            e.id,
            e.dmg ?? e.amount,
            m.x,
            (m.y ?? 0) + enemies.headHeight(m) + terrain.height(m.x, m.z),
            m.z,
            e.type === 'heal' ? 'heal' : 'poison',
          );
        break;
      }
      case 'kill':
        enemies.kill(e, s.mode !== 'endless');
        break;
      case 'chain': {
        const origin = e.points[0];
        const tower = s.towers.find(t => t.type === 'shroom' && t.x === origin[0] && t.z === origin[2]);
        fx.chain(e.points, e.kind, tower && village.muzzle(tower.id));
        break;
      }
      case 'explode':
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
        feel.bump(FEEL.ultimate);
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
        feel.bump(FEEL.leak);
        fx.burst('chip', s.barn.x, 1.4, s.barn.z, 5, 0xb88253, 2);
        break;
      case 'levelUp':
        fx.ring(h.x, h.z, 2.4, 0xffcf56, 0.55);
        fx.burst('star', h.x, 1, h.z, 9, 0xffe285, 2);
        break;
      case 'crateOpen':
        fx.burst('confetti', h.x, 1, h.z, 10, 0xffbd5b, 2);
        break;
      case 'chapterClear':
        fx.burst('coin', s.barn.x, 3, s.barn.z, 22, 0xffffff, 3.4);
        break;
      case 'victory':
        fx.finale = true;
        fx.firework = 0;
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
  function update(s, dt, realDt = dt) {
    if (disposed) return;
    if (!needsReset && s.gen !== gen) pending.length = 0;
    if (needsReset || s.gen !== gen) clear(s);
    ready = true;
    dt = Math.max(0, Math.min(0.25, dt || 0));
    realDt = Math.max(0, Math.min(0.25, realDt || 0));
    renderDt = realDt;
    clock += dt;
    feel.update(realDt);
    enemies.index(s);
    bossIds.clear();
    locations.clear();
    for (const e of pending)
      if (e.type === 'spawn' || e.type === 'kill') {
        locations.set(e.id, e);
        if (e.boss) bossIds.add(e.id);
      }
    for (const e of pending) event(e, s);
    pending.length = 0;
    load = false;
    camera.update(s, realDt, feel);
    stage.lightAt(camera.point, camera.distance);
    terrain.update(s, dt, clock);
    enemies.update(s, dt, s.t, realDt);
    village.update(s, dt, clock, camera.overview);
    scenery.focus(scenery.uniforms.heroFocus, camera.camera, village.hero.rig.root.position, 0.85, realDt);
    const boss = s.bosses[0], root = boss && enemies.bosses.get(boss.id)?.rig.root;
    scenery.focus(scenery.uniforms.bossFocus, camera.camera, root?.visible && root.position,
      root ? enemies.headHeight(enemies.find(boss.id)) * 0.5 : 0, realDt);
    items.update(s, dt, clock);
    if (fx.finale) terrain.festival(clock);
    fx.update(dt, s, camera.point);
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
      canvas.removeEventListener('wheel', wheel);
      pending.length = 0;
      locations.clear();
      bossIds.clear();
      numbers.dispose();
      village.clear();
      items.dispose();
      enemies.dispose();
      terrain.dispose();
      fx.dispose();
      batches.dispose();
      scenery.dispose();
      assets.dispose();
      stage.dispose();
    },
  };
}
