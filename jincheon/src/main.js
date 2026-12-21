import { createNight } from './sim/sim.js';
import { createBot } from './sim/bot.js';
import { STEP, WATCHES, WATCH_SECONDS, WATCH_NAMES, GATE, CELL, GW, GH, KINDS, CARDS, BETS, LEVELS, RANKS, rankOf } from './sim/data.js';
import { createScene } from './view/scene.js';
import { createAudio } from './audio.js';

const $ = id => document.getElementById(id), show = (id, v) => { $(id).hidden = !v; }, fmt = n => Math.round(n).toLocaleString('ko-KR');
const KEY = 'jincheon:v1', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, rec = { best: 0, chain: 0, far: 0, dawns: 0, heat: 0, runs: 0, met: {}, days: {}, learned: false, sound: true, calm: false, ...load() }, save = () => { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch {} };
const scene = createScene($('c')), audio = createAudio(); audio.on = rec.sound;
if (!scene) { $('tag').textContent = '이 브라우저는 WebGL2를 못 켭니다. 다른 브라우저로 열어 주세요.'; $('tonight').disabled = $('any').disabled = true; }
const today = new Date(), dayKey = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`, dayName = `${today.getMonth() + 1}월 ${today.getDate()}일`, daySeed = today.getFullYear() * 372 + today.getMonth() * 31 + today.getDate();
const WORDS = [[25, '옳지'], [40, '일거'], [70, '일망타진'], [110, '쑥대밭'], [170, '난장판'], [260, '천지개벽']], wordOf = n => { let w = ''; for (const [a, b] of WORDS) if (n >= a) w = b; return w; };
let sim = null, bot = null, mode = 'title', kind = 'any', heat = 0, acc = 0, last = 0, paused = false, slow = 1, hitch = 0, reported = false;
let ptr = null, hover = null, aim = null, ghost = null, clump = null, clumpT = 0, liveN = 0, liveT = 0, liveAt = null, sayT = 0, tut = null, uiT = 0, lastAmmo = 0, inert = 0, saidSurge = 0, backT = 0;
const sayQ = []; const say = (a, b = '', t = 2.2) => { sayQ.push([a, b, t]); if (sayQ.length > 3) sayQ.shift(); };

// ---- runs ------------------------------------------------------------------------------------------
function begin(m, k, h = 0, seed) {
  mode = m; kind = k; heat = h; seed ??= k === 'day' ? daySeed : 1 + Math.floor(Math.random() * 1e6); sim = createNight({ seed, heat: h }); bot = m === 'title' ? createBot(sim, 'expert', seed) : null; scene.reset(sim); paused = false; acc = 0; slow = 1; ptr = hover = aim = ghost = clump = null; liveN = 0; liveAt = null; reported = false; sayQ.length = 0; sayT = 0; $('say').className = ''; lastAmmo = sim.state.ammo; inert = 0;
  for (const p of ['title', 'cards', 'bets', 'end', 'stop']) show(p, p === 'title' && m === 'title'); show('hud', m === 'play'); $('hint').className = ''; show('finger', false); tut = m === 'play' && !rec.learned ? { step: 0, t: 0 } : null; if (m === 'play') { rec.runs++; save(); }
}
function goTitle() {
  begin('title', 'any'); for (let i = 0; i < 30 * 16; i++) { bot.tick(); sim.step(); if (sim.state.phase === 'lost') break; } sim.drain();
  const d = rec.days[dayKey]; $('tonightLine').textContent = d ? `${dayName}, 내 공훈 ${fmt(d.merit)}` : `${dayName}, 누구에게나 같은 밤`; $('anyLine').textContent = '매번 다른 산길, 다른 떼'; $('rec').textContent = rec.best ? `최고 공훈 ${fmt(rec.best)}, 한 방에 ${rec.chain}` : ''; const H = $('heat'); show('heat', rec.dawns > 0); if (rec.dawns) { H.innerHTML = '<span>역병</span>' + Array.from({ length: Math.min(9, rec.heat + 1) }, (_, i) => `<button data-h="${i}">${i}</button>`).join(''); pickHeat = Math.min(pickHeat, rec.heat); [...H.querySelectorAll('button')].forEach(b => { b.className = +b.dataset.h === pickHeat ? 'on' : ''; b.onclick = () => { pickHeat = +b.dataset.h; audio.play('tap'); [...H.querySelectorAll('button')].forEach(q => q.className = +q.dataset.h === pickHeat ? 'on' : ''); }; }); }
}
let pickHeat = rec.heat || 0;

// ---- events from the rules ---------------------------------------------------------------------------
function onEvent(e) {
  scene.onEvent(e); if (mode !== 'play') return; const s = sim.state;
  switch (e.type) {
    case 'boom': audio.play('boom', e.r); if (e.r > 0.8) { hitch = 0.05; flash(0.16); buzz(18); } break;
    case 'die': if (e.by === 'bomb') audio.play('pop'); break; case 'stake': audio.play('stake', e.k); break; case 'break': if (!e.own) audio.play('crack'); break; case 'throw': audio.play('throw'); break; case 'loaded': audio.play('loaded'); break; case 'arrow': audio.play('arrow'); break; case 'volley': audio.play('volley'); break; case 'gong': audio.play('gong'); break;
    case 'bite': audio.play('bite'); $('gate').classList.remove('hit'); void $('gate').offsetWidth; $('gate').classList.add('hit'); if (e.n > 9) buzz(60); break;
    case 'surge': audio.play('surge'); say('떼가 온다', '', 1.3); break;
    case 'arrive': if (!rec.met[e.kind]) { rec.met[e.kind] = 1; save(); say(KINDS[e.kind].name, KINDS[e.kind].line, 3); } else if (e.kind === 'boss') say('두억시니', '', 2); break;
    case 'watch': say(WATCH_NAMES[e.watch - 1], ['해가 졌다', '발소리가 늘었다', '갑옷 끄는 소리가 난다', '개도 안 짖는다', '이것만 넘기면 새벽'][e.watch - 1], 2.2); break;
    case 'chain': if (e.n >= 8 && s.chains) { liveAt = [e.x, e.y]; liveN = Math.max(liveN, e.n); liveT = e.n >= 40 ? 1.25 : 0.7; $('count').lastElementChild.textContent = wordOf(e.n) || ''; } if (e.back) { audio.play('back'); $('back').textContent = '탄 +1'; show('back', true); backT = 0.7; } if (e.n >= 70) buzz(40); if (tut?.step === 2) { tut.step = 3; tut.t = 0; } break;
    case 'card': audio.play('card'); setTimeout(dealCards, 420); break; case 'watchEnd': audio.play('card'); setTimeout(dealBets, 500); break;
    case 'bossdown': say('두억시니가 넘어갔다', '', 2.4); flash(0.5); break; case 'lost': audio.play('lost'); setTimeout(finish, 1300); break; case 'dawn': audio.play('dawn'); setTimeout(finish, 1500); break;
  }
}
const flash = v => { if (!rec.calm) { $('flash').style.transition = 'none'; $('flash').style.opacity = v; requestAnimationFrame(() => { $('flash').style.transition = 'opacity .35s'; $('flash').style.opacity = 0; }); } }, buzz = ms => { if (!rec.calm) try { navigator.vibrate?.(ms); } catch {} };

// ---- choices ---------------------------------------------------------------------------------------
const haveText = () => Object.entries(sim.state.cards).map(([k, n]) => CARDS[k].name + (n > 1 ? ' ' + n : '')).join(', ');
function dealCards() {
  if (mode !== 'play' || sim.state.phase !== 'card') return; ptr = aim = null; const s = sim.state; inert = performance.now() + 320; $('cards').querySelector('h2').textContent = s.pend > 1 ? `상이 내렸다 (${s.pend}장)` : '상이 내렸다';
  $('deal').innerHTML = s.offer.map((k, i) => { const c = CARDS[k], n = s.cards[k] || 0; return `<button class="card" data-i="${i}"><i>${c.tag}</i><b>${c.name}</b><span>${c.line}</span>${n ? `<em>${n + 1}번째</em>` : ''}</button>`; }).join(''); [...$('deal').children].forEach(b => { b.onclick = () => takeCard(+b.dataset.i); }); $('reroll').textContent = `다시 뽑는다 (${s.rerolls}번 남음)`; $('reroll').disabled = s.rerolls < 1; $('have').textContent = haveText(); show('cards', true);
}
function takeCard(i) { if (performance.now() < inert || !sim.pick(i)) return; audio.play('pick'); show('cards', false); if (sim.state.phase === 'card') return dealCards(); if (sim.state.phase === 'put') { const k = sim.state.put; ghost = { kind: k, x: 5, y: 8, ok: sim.canPut(5, 8) }; hint(`${CARDS[k].name} 놓을 자리를 눌러라`); } }
function dealBets() { if (mode !== 'play' || sim.state.phase !== 'bet') return; ptr = aim = null; const s = sim.state; inert = performance.now() + 320; $('bets').querySelector('h2').textContent = `${WATCH_NAMES[s.watch]}이 온다`; $('betLine').textContent = '더 험하게 넘기면 먼저 받는다'; $('betDeal').innerHTML = s.bets.map(k => { const b = BETS[k]; return `<button class="card bet" data-k="${k}"><i>방</i><b>${b.name}</b><span>${b.pay}</span><span>대신 ${b.risk}</span></button>`; }).join(''); [...$('betDeal').children].forEach(b => { b.onclick = () => takeBet(b.dataset.k); }); show('bets', true); }
function takeBet(k) { if (performance.now() < inert || !sim.bet(k)) return; audio.play('pick'); show('bets', false); if (sim.state.phase === 'card') dealCards(); }

// ---- the report --------------------------------------------------------------------------------------
function finish() {
  if (reported || mode !== 'play') return; reported = true; const s = sim.state, won = s.phase === 'dawn', m = Math.round(s.merit), r = rankOf(m), best = m > rec.best, chainBest = s.stats.best > rec.chain; rec.best = Math.max(rec.best, m); rec.chain = Math.max(rec.chain, s.stats.best); rec.far = Math.max(rec.far, s.watch); if (won) { rec.dawns++; if (kind === 'any' && heat >= rec.heat || !rec.heat) rec.heat = Math.min(8, Math.max(rec.heat, heat + 1)); pickHeat = rec.heat; }
  if (kind === 'day') { const d = rec.days[dayKey]; if (!d || m > d.merit) rec.days = { [dayKey]: { merit: m, watch: s.watch, won, chain: s.stats.best } }; } save();
  const lead = won ? '새벽까지 문을 지켰음.' : `${WATCH_NAMES[s.watch - 1]}에 문이 열렸음.`, note = won ? ['문짝은 새로 달아야 함.', '두억시니 치울 사람 구함.', '밤새 화약 냄새에 동네 개가 다 도망갔음.'][s.seed % 3] : s.stats.best < 40 ? `한 방에 ${s.stats.best}. 화약이 아깝다는 말이 돌고 있음.` : s.killer === '장수귀' ? '장수귀는 문을 두드리지 않음.' : s.killer === '달음귀' ? '빠른 놈들은 목책 틈으로 먼저 들어옴.' : s.killer === '두억시니' ? '두억시니는 곁에 떼가 있을 때 더 아파함.' : s.stats.walls < 8 ? '목책을 거의 안 그었음. 길이 넓었음.' : s.ammo >= 2 ? `탄이 ${Math.floor(s.ammo)}발 남아 있었음. 할 말 없음.` : '떼는 많았고 문은 하나였음.';
  $('report').innerHTML = `<h3>장계</h3><p class="lead">${kind === 'day' ? dayName + ' 밤, ' : ''}${lead}</p><dl><dt>한 방에 최고</dt><dd class="big">${s.stats.best}</dd><dt>쓰러뜨린 역귀</dt><dd>${fmt(s.stats.kills)}</dd><dt>공훈</dt><dd class="${best ? 'new' : ''}">${fmt(m)}${best ? ' 최고' : ''}</dd><dt>품계</dt><dd>${RANKS[r][1]}</dd></dl><p class="note">${note}</p>`;
  $('copy').textContent = '장계 베끼기'; show('hud', false); $('hint').className = ''; show('end', true);
}
async function copyReport() { const s = sim.state, won = s.phase === 'dawn', cells = Array.from({ length: WATCHES }, (_, i) => won || i < s.watch - 1 ? '■' : i === s.watch - 1 ? '▨' : '□').join(''), url = /github\.io$|web\.app$/.test(location.hostname) ? '\n' + location.origin + location.pathname : '', text = `진천뢰 ${kind === 'day' ? dayName + ' 밤' : heat ? '역병 ' + heat : ''}\n${cells} ${won ? '새벽' : WATCH_NAMES[s.watch - 1]}\n한 방에 ${s.stats.best}, 공훈 ${fmt(s.merit)}${url}`; try { await navigator.clipboard.writeText(text); $('copy').textContent = '베꼈음'; } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); $('copy').textContent = ok ? '베꼈음' : '못 베낌'; } }

// ---- fingers: a stroke is a wall, a tap is a throw, a hold is a look before the throw --------------------
const canvas = $('c'), pos = e => scene.toWorld(e.clientX, e.clientY);
canvas.addEventListener('pointerdown', e => {
  audio.start(); if (mode !== 'play' || paused || ptr) return; const s = sim.state, [x, y] = pos(e); try { canvas.setPointerCapture(e.pointerId); } catch {} hover = null;
  if (s.phase === 'put') { ptr = { id: e.pointerId, put: true }; moveGhost(x, y); return; } if (s.phase !== 'run' || e.button > 0) return; ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x, y, lx: x, ly: y, t: performance.now(), mode: null, touch: e.pointerType !== 'mouse', made: 0 };
});
canvas.addEventListener('pointermove', e => {
  const [x, y] = pos(e); if (mode !== 'play' || paused) return; if (!ptr) { if (e.pointerType === 'mouse') { hover = [x, y]; if (sim.state.phase === 'put') moveGhost(x, y); } return; } if (e.pointerId !== ptr.id) return; if (ptr.put) { moveGhost(x, y); return; } ptr.x = x; ptr.y = y; const d = Math.hypot(e.clientX - ptr.x0, e.clientY - ptr.y0);
  if (!ptr.mode && d > 11) { ptr.mode = 'wall'; } if (ptr.mode === 'wall' && Math.hypot(x - ptr.lx, y - ptr.ly) > CELL * 0.45) { const made = sim.buildWall([[ptr.lx, ptr.ly], [x, y]]); ptr.made += made; if (!made && sim.state.wood < CELL) jolt('wood'); ptr.lx = x; ptr.ly = y; if (tut?.step === 0 && ptr.made > 1.6) { tut.step = 1; tut.t = 0; } }
});
const up = e => {
  if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; aim = null; if (mode !== 'play' || paused) return; const [x, y] = pos(e);
  if (p.put) { moveGhost(x, y); if (e.type !== 'pointercancel' && sim.put(x, y)) { ghost = null; hint(''); audio.play('stake', 1); if (sim.state.phase === 'card') dealCards(); } return; }
  if (e.type === 'pointercancel' || p.mode === 'wall' || sim.state.phase !== 'run') return; if (y > GATE + 0.3) return; if (sim.throwBomb(x, y)) { buzz(8); if (tut && tut.step < 2) { tut.step = 2; tut.t = 0; } } else { jolt('ammo'); audio.play('tap'); }
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { hover = null; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
const moveGhost = (x, y) => { if (sim.state.put) ghost = { kind: sim.state.put, x, y, ok: sim.canPut(x, y) }; }, jolt = id => { const n = $(id); n.classList.remove('none'); void n.offsetWidth; n.classList.add('none'); }, hint = t => { $('hint').textContent = t || $('hint').textContent; $('hint').className = t ? 'on' : ''; };
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (e.target === canvas) e.preventDefault(); }, { passive: false });
const tap = (id, fn) => { $(id).onclick = () => { audio.start(); audio.play('tap'); fn(); }; };
tap('tonight', () => begin('play', 'day')); tap('any', () => begin('play', 'any', rec.dawns ? pickHeat : 0)); tap('again', () => begin('play', kind, kind === 'any' ? heat : 0)); tap('leave', goTitle); tap('copy', copyReport); tap('reroll', () => { if (sim.reroll()) dealCards(); }); tap('quiet', () => takeBet(null));
function pause(v) { if (mode !== 'play' || reported) return; paused = v; ptr = aim = null; show('stop', v); if (v) { $('stopHave').textContent = haveText() || '받은 상이 아직 없음'; labels(); } audio.pause(v && document.hidden); last = 0; }
const labels = () => { $('sound').textContent = rec.sound ? '소리 켜짐' : '소리 꺼짐'; $('calm').textContent = rec.calm ? '흔들림 꺼짐' : '흔들림 켜짐'; scene.reduced = rec.calm; };
tap('pause', () => pause(true)); tap('resume', () => pause(false)); tap('sound', () => { rec.sound = !rec.sound; audio.on = rec.sound; save(); labels(); }); tap('calm', () => { rec.calm = !rec.calm; save(); labels(); }); tap('quit', () => { paused = false; goTitle(); });
addEventListener('keydown', e => { if (mode !== 'play') return; if (e.key === 'Escape' || e.key === ' ' || e.key === 'p') { e.preventDefault(); if (!$('stop').hidden || sim.state.phase === 'run') pause(!paused); } const i = '123'.indexOf(e.key); if (i >= 0 && e.key) { if (!$('cards').hidden && sim.state.offer?.[i]) takeCard(i); else if (!$('bets').hidden) takeBet(i < 2 ? sim.state.bets[i] : null); } if (e.key === 'r' && !$('cards').hidden && sim.reroll()) dealCards(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play' && !paused && !reported) pause(true); audio.pause(true); } else audio.pause(false); });
addEventListener('resize', () => scene?.resize());

// ---- first night: three things, each said once, when it is time -------------------------------------------
function teach(dt) {
  if (!tut) return; tut.t += dt; const s = sim.state, F = $('finger'); if (s.phase !== 'run') { show('finger', false); if (s.phase !== 'put') $('hint').className = ''; return; }
  if (tut.step === 0) { if (tut.t < 0.8) return; tut.row ??= (() => { let b = 99, r = 40; for (let cy = 20; cy < 48; cy++) { let o = 0; for (let cx = 0; cx < GW; cx++) if (!s.solid[cy * GW + cx]) o++; if (o < b) { b = o; r = cy; } } const run = []; let a = null, best = [0, 0]; for (let cx = 0; cx <= GW; cx++) { const open = cx < GW && !s.solid[r * GW + cx]; if (open && a === null) a = cx; if (!open && a !== null) { if (cx - a > best[1] - best[0]) best = [a, cx]; a = null; } } return [r, ...best]; })(); hint('길목에 선을 그어라'); const [r, a, b] = tut.row, k = Math.min(1, (tut.t % 1.7) / 1.1), [px, py] = scene.toScreen((a + 0.5 + (b - a - 1) * k) * CELL, (r + 0.5) * CELL); F.style.transform = `translate(${px}px,${py}px)`; show('finger', true); if (tut.t > 14) { tut.step = 1; tut.t = 0; } }
  else if (tut.step === 1) { if (clump && s.ammo >= 1 && (clump.n >= 11 && clump.y > 5 || tut.t > 16 && clump.n > 6)) { hint('뭉친 데를 눌러라'); const [px, py] = scene.toScreen(clump.x, clump.y), q = 1 + 0.25 * Math.sin(tut.t * 7); F.style.transform = `translate(${px}px,${py}px) scale(${q})`; show('finger', true); } else { show('finger', false); $('hint').className = ''; } }
  else if (tut.step === 2) { show('finger', false); $('hint').className = ''; if (tut.t > 4) { tut.step = 3; tut.t = 0; } }
  else if (tut.step === 3) { if (tut.t > 1.2 && tut.t < 5) hint('빽빽할수록 멀리 번진다'); else if (tut.t > 6 && tut.t < 10) hint(`한 방에 ${sim.backAt()}이면 탄이 돌아온다`); else $('hint').className = ''; if (tut.t > 10) { tut = null; rec.learned = true; save(); $('hint').className = ''; } }
}

// ---- the readouts --------------------------------------------------------------------------------------
$('watch').innerHTML = WATCH_NAMES.map(n => `<li>${n[0]}</li>`).join(''); const marks = [...$('watch').children];
function readouts(dt) {
  const s = sim.state; uiT -= dt;
  if (uiT <= 0) { uiT = 0.05; marks.forEach((m, i) => { m.className = i < s.watch - 1 ? 'done' : i === s.watch - 1 ? 'now' : ''; m.style.setProperty('--p', i === s.watch - 1 ? Math.min(1, s.wt / WATCH_SECONDS).toFixed(3) : 0); }); const need = s.level < LEVELS.length ? LEVELS[s.level] : LEVELS.at(-1) * 1.2; $('merit').firstElementChild.style.width = Math.min(100, s.bar / need * 100).toFixed(1) + '%'; const g = $('gate'); g.querySelector('b').style.transform = `scaleX(${Math.max(0, s.gate / 100).toFixed(3)})`; g.lastElementChild.textContent = Math.ceil(s.gate); g.classList.toggle('low', s.gate < 35); $('wood').querySelector('b').style.transform = `scaleX(${(s.wood / sim.maxWood()).toFixed(3)})`; const A = $('ammo'), n = Math.max(sim.maxAmmo(), s.ammo); while (A.children.length < n) A.append(document.createElement('i')); while (A.children.length > n) A.lastChild.remove(); [...A.children].forEach((i, k) => { const full = k < s.ammo; if (full && i.classList.contains('out')) i.className = 'in'; else if (!full) { i.className = 'out'; i.style.setProperty('--p', k === s.ammo ? s.reload.toFixed(3) : 0); } }); }
  // the biggest clump, and what a throw there would take
  clumpT -= dt; if (clumpT <= 0 && s.phase === 'run') { clumpT = 0.14; let bn = 0, bi = -1; const look = i => { if (i < 0 || i >= s.n || s.y[i] < 0.3) return; const n = sim.forecast(s.x[i], s.y[i]); if (n > bn) { bn = n; bi = i; } }; if (clump) { look(s.uid.indexOf(clump.uid)); } for (let k = 0; k < 7; k++) look(Math.floor(Math.random() * s.n)); clump = bi >= 0 ? { n: bn, uid: s.uid[bi], x: clump ? clump.x + (s.x[bi] - clump.x) * 0.5 : s.x[bi], y: clump ? clump.y + (s.y[bi] - clump.y) * 0.5 : s.y[bi] } : null; }
  const C = $('clump'), shown = aim ? { n: aim.n, x: aim.x, y: aim.y - 1.5 } : clump && clump.n >= 12 && !s.bombs.length && liveT <= 0 && s.phase === 'run' ? { ...clump, y: clump.y - 1.2 } : null; if (shown) { const [x, y] = scene.toScreen(shown.x, shown.y), k = Math.min(2.1, 0.8 + shown.n / 70) * (aim ? 1.25 : 1); C.textContent = shown.n; C.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${k})`; C.className = shown.n >= sim.backAt() ? 'hot' : ''; C.style.opacity = aim ? 1 : s.ammo >= 1 ? 0.9 : 0.4; } else C.style.opacity = 0;
  // the count that climbs while it runs
  let n = 0, at = null; for (const c of s.chains.values()) if (c.src === 'bomb' && c.n > n) { n = c.n; at = c.m ? [c.x / c.m, c.y / c.m] : null; } if (n >= 5) { if (liveT <= 0) liveN = 0; if (n > liveN) { liveN = n; $('count').lastElementChild.textContent = wordOf(n); } liveAt = at; liveT = Math.max(liveT, 0.5); } liveT -= dt; const L = $('count'); if (liveT > 0 && liveAt) { const [x, y] = scene.toScreen(liveAt[0], liveAt[1]), k = Math.min(1.7, 0.55 + liveN / 110), half = 70 * k; L.firstElementChild.textContent = liveN; L.style.opacity = Math.min(1, liveT * 4); L.style.transform = `translate(${Math.max(half, Math.min(scene.view.w - half, x))}px,${Math.max(130, y)}px) translate(-50%,-50%) scale(${k})`; } else { L.style.opacity = 0; }
  if (backT > 0) { backT -= dt; const r = $('ammo').getBoundingClientRect(); $('back').style.transform = `translate(${r.left}px,${r.top - 34 - (0.7 - backT) * 26}px)`; if (backT <= 0) show('back', false); }
  if (s.phase !== 'run') { $('say').className = ''; sayT = Math.min(sayT, 0.3); } else sayT -= dt; if (s.phase === 'run' && sayT <= 0) { const q = sayQ.shift(); if (q) { $('say').innerHTML = `${q[0]}${q[1] ? `<small>${q[1]}</small>` : ''}`; $('say').className = 'on'; sayT = q[2]; } else if (sayT > -1) $('say').className = ''; }
}

// ---- the loop ------------------------------------------------------------------------------------------
function frame(now) {
  requestAnimationFrame(frame); if (!sim) return; const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016); last = now; if (paused) return; const s = sim.state;
  if (mode === 'title') { bot.tick(); if (s.phase === 'lost' || s.phase === 'dawn') { begin('title', 'any'); return; } }
  if (ptr && !ptr.put && !ptr.mode && now - ptr.t > 170) ptr.mode = 'aim'; const spot = ptr?.mode === 'aim' ? [ptr.x, ptr.y] : hover && s.phase === 'run' && mode === 'play' && !ptr ? hover : null; if (spot && spot[1] < GATE + 0.3) { const list = []; aim = { x: spot[0], y: spot[1], list, n: sim.forecast(spot[0], spot[1], list) }; } else aim = null;
  let want = ptr?.mode === 'aim' ? 0.45 : 1; for (const c of s.chains.values()) if (c.src === 'bomb' && c.n >= 55 && c.t < 0.2) want = 0.6; slow += (want - slow) * Math.min(1, dt * 14); if (hitch > 0) { hitch -= dt; } else acc += dt * slow; let guard = 0; while (acc >= STEP && guard++ < 4) { sim.step(); acc -= STEP; for (const e of sim.drain()) onEvent(e); } if (guard >= 4) acc = 0; for (const e of sim.drain()) onEvent(e);
  scene.draw(Math.min(1, acc / STEP), dt, { aim, ghost }); if (mode === 'play') { readouts(dt); teach(dt); audio.tick(Math.min(1, s.n / 320), s.phase === 'run'); } else audio.tick(0, false);
}
if (scene) { labels(); if (window.PLAY_LAND_SITE) show('home', true); scene.resize(); const go = () => { goTitle(); requestAnimationFrame(frame); }; document.fonts?.ready ? Promise.race([document.fonts.load('40px JB', '진'), new Promise(r => setTimeout(r, 900))]).then(go, go) : go(); }
window.__jc = { get sim() { return sim; }, scene, begin, get mode() { return mode; }, rec };
