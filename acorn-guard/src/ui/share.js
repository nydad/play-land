import {CHAPTERS} from '../data/chapters.js';
import {TOWERS} from '../data/towers.js';
import {TRIAL} from '../site.js';
import {MAX_COUNTER, validEndlessWave, validRecordSeconds} from '../sim/checkpoint.js';

const SETTINGS = 'acorn-guard-settings-v1';
const RECORDS = 'acorn-guard-records-v1';
// 3.8.0 봄숲: 2부's records live apart, so 1부's key keeps its 3.7.0 bytes (remember) and older builds never read a spring row.
const SPRING_RECORDS = 'acorn-guard-records-spring-v1';
const SPRING_STAGES = 16;
const NICK = 'acorn-guard-nick-v1';
const legacyDifficulties = ['easy', 'normal', 'hard'];
const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const cleanNick = n => typeof n === 'string' ? Array.from(n.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,12).join('') : '';
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
function readJson(key) {
  try { return JSON.parse(read(key)); } catch { return null; }
}
// Play speed (the HUD's speed button, G): how many times as fast the simulation runs. It is a preference, unlike
// the ?speed= test speed, which marks a run as practice and turns saving off. 3.0.7 (owner: "2배 속도는 설정에서
// 세팅할수있게하고 admin만 가능하도록", "1.5배속은 없애도돼"): everyone plays at 1×; 2× exists in admin mode only.
export const PACES = Object.freeze([1, 2]);
// The admin password (owner: "비밀번호는 0512"). A convenience lock for a game with no server, not a secret.
export const ADMIN_PASSWORD = '0512';
export const checkAdminPassword = text => !TRIAL && String(text ?? '').trim() === ADMIN_PASSWORD;
// The pace a run really uses: a saved 2 (or a stale settings object) is 1 unless admin mode is on.
export const paceOf = settings => settings?.admin === true && settings.pace === 2 ? 2 : 1;
// The difficulties a shared record may name (v1.0 links and v2.1.0 runs carried one; v2.1.1 plays 보통 only).
const DIFFICULTIES = Object.freeze(['easy', 'normal', 'hard']);
export function loadSettings() {
  const saved = readJson(SETTINGS);
  const defaults = { sound:true, music:true, shake:true, flash:true, vibrate:true, quality:'auto', pace:1, admin:false,
    nick:cleanNick(read(NICK)) };
  for (const key of ['sound','music','shake','flash','vibrate']) {
    if (typeof saved?.[key] === 'boolean') defaults[key] = saved[key];
  }
  if (['auto','high','low'].includes(saved?.quality)) defaults.quality = saved.quality;
  // A saved 1.5 or 2 plays at 1 unless admin mode is on (and 1.5 no longer exists).
  defaults.admin = saved?.admin === true;
  defaults.pace = paceOf({ admin: defaults.admin, pace: saved?.pace });
  return defaults;
}
export function saveSetting(settings, key, value) {
  if (key === 'nick') {
    settings.nick = cleanNick(value);
    return write(NICK, settings.nick);
  }
  if (key === 'admin') {
    settings.admin = value === true;
    if (!settings.admin) settings.pace = 1;
  } else if (key === 'pace') settings.pace = paceOf({ admin: settings.admin, pace: value });
  else settings[key] = value;
  const { nick, ...preferences } = settings;
  return write(SETTINGS, JSON.stringify(preferences));
}
export function clock(seconds) {
  const n = Math.floor(Math.max(0, seconds || 0));
  return n >= 3600 ? `${Math.floor(n/3600)}:${String(Math.floor(n/60)%60).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`
    : `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;
}
// A shared record names its run's difficulty (d). v1.0 links carried it; v1.1-v2.0 had one difficulty and always
// wrote 'normal', so their links still load (as 보통). v2.1 writes the run's own again.
function validRecord(r) {
  return !!r && r.v === 1 && typeof r.n === 'string' && cleanNick(r.n) === r.n && DIFFICULTIES.includes(r.d)
    && Array.isArray(r.t) && r.t.length <= CHAPTERS.length && r.t.every(validRecordSeconds)
    && (r.start===undefined || (Number.isInteger(r.start) && r.start>=1 && r.start<=CHAPTERS.length && r.start+r.t.length-1<=CHAPTERS.length))
    && integer(r.k, MAX_COUNTER) && validEndlessWave(r.w) && (r.f === 1 || r.f === 0)
    // 3.8.0: a 2부 run's splits ride in `s` (t stays empty, so a 3.7.0 page reads the link as a run with no splits).
    && (r.s === undefined || (Array.isArray(r.s) && r.s.length <= SPRING_STAGES && r.s.every(validRecordSeconds) && r.t.length === 0));
}
export function receivedRecord(hash) {
  if (!/^#r=[A-Za-z0-9_-]{1,1024}$/.test(hash)) return null;
  try {
    const raw = atob(hash.slice(3).replace(/-/g,'+').replace(/_/g,'/'));
    const json = new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0)));
    const r = JSON.parse(json);
    return validRecord(r) ? r : null;
  } catch { return null; }
}
// d: the difficulty the run is played at (a run lowered part-way counts as the lower one, and as helped).
export function firstSplitStage(s) {
  if (!s.run.practice || s.mode!=='story') return 1;
  if (s.run.practiceStart) return s.run.practiceStart;
  const complete=['chapterClear','victory'].includes(s.phase) || s.suspended?.phase==='chapterClear';
  return Math.max(1,s.chapter-s.stats.chapterTimes.length+(complete ? 1 : 0));
}
export function runRecord(state, nick) {
  const d = DIFFICULTIES.includes(state.difficulty) ? state.difficulty : 'normal';
  const first=firstSplitStage(state);
  if (state.mode==='story' && state.run.campaign==='spring')
    return { v:1, n:cleanNick(nick), d, t:[], s:state.stats.chapterTimes.slice(0,SPRING_STAGES).map(Math.round), k:state.stats.kills, w:0,
      f:state.run.assisted || state.run.practice ? 0 : 1 };
  return { v:1, n:cleanNick(nick), d,...(first>1 && {start:first}), t:state.stats.chapterTimes.slice(0,CHAPTERS.length).map(Math.round),
    k:state.stats.kills, w:state.mode === 'endless' ? state.endless.wave : 0,
    f:state.run.assisted || state.run.practice ? 0 : 1 };
}
export function recordLink(record, href) {
  if (!validRecord(record)) throw new Error('기록을 읽을 수 없어요');
  const data = new TextEncoder().encode(JSON.stringify(record));
  const encoded = btoa(String.fromCharCode(...data)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
  const url = new URL(href);
  url.search = '';
  url.hash = 'r='+encoded;
  return url.href;
}
// The Android app serves the game from https://localhost: its record links point at the public page.
const PUBLIC_URL = TRIAL ? '' : 'https://nydad.github.io/play-land/acorn-guard/';
const shareBase = () => globalThis.Capacitor?.isNativePlatform?.() ? PUBLIC_URL : location.href;
export async function shareRecord(record, toast) {
  const url = recordLink(record, shareBase());
  if (typeof navigator.share === 'function') {
    try { await navigator.share({title:'도토리 수비대',text:'우리 숲의 수비 기록이에요!',url}); return; }
    catch (error) { if (error.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('기록 링크를 복사했어요'); return; } catch {}
  // Legacy clipboard support for local HTML and browsers without async clipboard access.
  const field = document.createElement('textarea');
  field.value = url;
  field.setAttribute('aria-label','기록 링크');
  field.className = 'ag-copy';
  const previous = document.activeElement;
  (document.querySelector('#ui [role="dialog"]') || document.getElementById('ui')).append(field);
  field.select();
  try { if (document.execCommand('copy')) { toast('기록 링크를 복사했어요'); return; } } catch {}
  finally { field.remove(); previous?.focus({preventScroll:true}); }
  window.prompt('기록 링크를 복사해 주세요',url);
}
// Keep chapter splits and total bests separately so runs of different lengths can improve them independently.
function bestTimes(a, b) {
  if (!validRecordSeconds(b)) return a;
  return a == null ? b : Math.min(a,b);
}
export function keepSplit(times, holder, i, time, candidate) {
  if (!validRecordSeconds(time) || (times[i]!=null && times[i]<=time)) return;
  times[i]=time;
  const score=mvpScore(candidate?.family,candidate?.damage);
  if (score) (holder.stageMvps??={})[i+1]=score;
  else if (holder.stageMvps) delete holder.stageMvps[i+1];
}
function readBest(saved) {
  const best = { times:Array(CHAPTERS.length).fill(null), total:null, endless:0 };
  // Accept current rows, grouped legacy rows, and the original ungrouped table.
  for (const row of [saved, ...legacyDifficulties.map(d => saved?.[d])]) {
    if (!row) continue;
    // Earlier versions stored five-stage totals. Keep that course's best separately.
    const previousCourse = Array.isArray(row.times) && row.times.length === 5 && CHAPTERS.length > 5;
    // 3.0.9 lengthened the story from eight stages to twenty: an eight-stage row's splits are stages 1-8 of this course too and
    // keep counting, but its total belongs to the shorter course and is kept apart (legacyTotal8), so it never blocks a new best.
    const eightStages = Array.isArray(row.times) && row.times.length === 8 && CHAPTERS.length > 8;
    const earlier=previousCourse ? row.times : row.legacyTimes;
    if (Array.isArray(earlier)) best.legacyTimes=Array.from({length:5},(_,i)=>bestTimes(best.legacyTimes?.[i]??null,earlier[i]));
    if (!previousCourse) best.times.forEach((_,i)=>keepSplit(best.times,best,i,row.times?.[i],row.stageMvps?.[i+1]));
    const legacy = bestTimes(best.legacyTotal ?? null, previousCourse ? row.total : row.legacyTotal);
    if (legacy !== null) best.legacyTotal = legacy;
    const eight = bestTimes(best.legacyTotal8 ?? null, eightStages ? row.total : row.legacyTotal8);
    if (eight !== null) best.legacyTotal8 = eight;
    if (!previousCourse && !eightStages) best.total = bestTimes(best.total,row.total);
    if (validEndlessWave(row.endless)) best.endless = Math.max(best.endless,row.endless);
  }
  return best;
}
function recordGroups(saved) {
  return { fair:readBest(saved?.fair ?? saved), assisted:readBest(saved?.assisted) };
}
export function records(storage) {
  try { return recordGroups(JSON.parse((storage ?? localStorage).getItem(RECORDS))); }
  catch { return recordGroups(null); }
}
export function validRecordValues(state) {
  if (state.mode === 'endless') return validEndlessWave(state.endless.wave);
  return state.stats.chapterTimes.every(validRecordSeconds)
    && (state.phase !== 'victory' || validRecordSeconds(state.t));
}
// 3.8.0 봄숲: 2부's best per group: its stage splits (16), the furthest stage cleared (best) and the whole run's time (total, only once stage 16 is
// won: 3.8.0 never sets it). A row that is not a plain object reads as empty.
function springBest(row) {
  const best = { times:Array(SPRING_STAGES).fill(null), total:null, best:0 };
  if (!row || typeof row !== 'object' || Array.isArray(row)) return best;
  best.times.forEach((_,i)=>{ if (validRecordSeconds(row.times?.[i])) best.times[i]=row.times[i]; });
  if (validRecordSeconds(row.total)) best.total = row.total;
  if (integer(row.best, SPRING_STAGES)) best.best = row.best;
  return best;
}
const springGroups = saved => ({ fair:springBest(saved?.fair), assisted:springBest(saved?.assisted) });
export function springRecords(storage) {
  try { return springGroups(JSON.parse((storage ?? localStorage).getItem(SPRING_RECORDS))); }
  catch { return springGroups(null); }
}
// The endless forest opens for a 1부 total (or the old eight-stage one: 3.0.9) or a 2부 total; 3.8.0 never writes a 2부 total, so a cleared act 1
// alone does not open it.
export const endlessOpen = (bests, spring) => Object.values(bests).some(row => row.total !== null || row.legacyTotal8 != null)
  || Object.values(spring).some(row => row.total !== null);
function rememberSpring(state, storage) {
  let saved;
  try { saved = JSON.parse(storage.getItem(SPRING_RECORDS)); }
  catch (error) { if (!(error instanceof SyntaxError)) return false; }
  const all = springGroups(saved), row = all[state.run.assisted || state.run.practice ? 'assisted' : 'fair'];
  const times = state.stats.chapterTimes.slice(0,SPRING_STAGES);
  times.forEach((t,i)=>{ if (validRecordSeconds(t) && (row.times[i] == null || t < row.times[i])) row.times[i] = t; });
  row.best = Math.max(row.best, times.length);
  if (state.phase === 'victory' && (row.total == null || state.t < row.total)) row.total = state.t;
  // fair and assisted first, then whatever else a later build keeps there (only from a plain object: a corrupt value is replaced).
  const { fair, assisted, ...rest } = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  try { storage.setItem(SPRING_RECORDS, JSON.stringify({ fair:all.fair, assisted:all.assisted, ...rest })); return true; }
  catch { return false; }
}
export function remember(state, storage = localStorage) {
  if (!validRecordValues(state)) return false;
  if (state.run?.campaign === 'spring') return rememberSpring(state, storage);
  let saved;
  try { saved = JSON.parse(storage.getItem(RECORDS)); }
  catch (error) { if (!(error instanceof SyntaxError)) return false; }
  const all = recordGroups(saved);
  const group = state.run.assisted || state.run.practice ? 'assisted' : 'fair';
  const row = all[group];
  if (state.mode === 'endless') row.endless = Math.max(row.endless,state.endless.wave);
  else {
    state.stats.chapterTimes.slice(0,CHAPTERS.length).forEach((t,i)=>{
      const stored=state.stageMvps?.[i+1];
      const current=state.chapter===i+1 ? state.stats.chapterStats?.mvp : null;
      keepSplit(row.times,row,i,t,stored || (current && {family:current.family,damage:current.dmgDealt}));
    });
    if (state.phase === 'victory' && (row.total == null || state.t < row.total)) row.total = state.t;
  }
  try {
    storage.setItem(RECORDS,JSON.stringify({...all, retired:saved?.retired}));
    if (state.mode === 'story' && state.phase === 'victory') {
      const actual = records(storage)[group];
      return actual.total === row.total && actual.endless === row.endless
        && row.times.every((time, i) => time === actual.times[i])
        && row.legacyTotal===actual.legacyTotal && row.legacyTotal8===actual.legacyTotal8 && (row.legacyTimes??[]).every((time,i)=>time===actual.legacyTimes?.[i])
        && Object.entries(row.stageMvps??{}).every(([stage,m])=>
          m.family===actual.stageMvps?.[stage]?.family && m.damage===actual.stageMvps[stage].damage);
    }
    return true;
  }
  catch { return false; }
}

function mvpScore(family, damage) {
  if (typeof family === 'string' && Object.hasOwn(TOWERS,family) && Number.isFinite(damage) && damage >= 0 && damage <= 1e12)
    return {family,damage};
  return null;
}
export function normalizeMvpRows(source) {
  const rows = {};
  for (const kind of ['wave','chapter']) {
    const row = source?.[kind];
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const score = mvpScore(row.family,row.damage);
    const chapters = {};
    if (row.chapters && typeof row.chapters === 'object' && !Array.isArray(row.chapters)) {
      for (let i = 1; i <= CHAPTERS.length; i++) {
        const entry = row.chapters[i];
        const best = mvpScore(entry?.family,entry?.damage);
        if (best) chapters[i] = best;
      }
    }
    if (score || Object.keys(chapters).length) rows[kind] = {...score,chapters};
  }
  return rows;
}

// The wave and chapter rows travel in the same save envelope as their sim snapshots.
export function makeMvpBook() {
  const plots=new Map();
  let sold=null,chapters={},rows={},captured={},loaded=null;
  function track(s) {
    for(const t of s.towers) plots.set(t.plotId,t);
  }
  function legacyRows(s,cp,chapterCp) {
    const old=readJson(RECORDS)?.retired;
    if(!old || old.seed!==s.run.seed || old.difficulty!==s.run.startDifficulty || !cp) return {};
    const index=cp.wave.next;
    const wave=[old.wave,old.chapter].find(row=>row?.index===index)
      ?? (cp.wave.latestIndex===-1 && old.wave?.index===index-1 ? old.wave : null);
    const opening=chapterCp?.wave.next;
    const chapter=old.chapter?.index===opening ? old.chapter
      : old.wave?.index===opening-1 ? old.wave : null;
    return {wave,chapter};
  }
  function finishChapter(chapter,mvp) {
    const best=mvpScore(mvp?.family,mvp?.dmgDealt);
    if(best) chapters[chapter]=best;
  }
  function reset(s,reason,checkpoints) {
    plots.clear();track(s);
    if(reason==='retry') {
      // A chapter retry can share its wave number with the first wave after building.
      if(checkpoints.wave===captured.chapter) rows.wave=rows.chapter;
    } else {
      rows=reason==='load' && s.mode==='story'
        ? normalizeMvpRows(loaded?.mvp ?? legacyRows(s,loaded?.checkpoint ?? checkpoints.wave,checkpoints.chapter)) : {};
    }
    const row=rows.wave ?? rows.chapter;
    sold=row && Number.isFinite(row.damage) && row.damage>0 ? {family:row.family,damage:row.damage} : null;
    chapters={...row?.chapters};
    if(loaded?.checkpoint.cleared) finishChapter(loaded.checkpoint.cleared,loaded.checkpoint.stats.chapterStats.mvp);
    // A clear restore already created the next chapter's opening snapshots.
    captured=loaded?.checkpoint.cleared ? {} : checkpoints;
    loaded=null;
  }
  function sale(plotId) {
    const t=plots.get(plotId);
    if(t && t.dmgDealt>(sold?.damage || 0)) sold={family:t.type,damage:t.dmgDealt};
    plots.delete(plotId);
  }
  function checkpoint(checkpoints) {
    for(const kind of ['chapter','wave']) {
      const cp=checkpoints[kind];
      if(!cp || cp===captured[kind]) continue;
      if(cp.cleared) finishChapter(cp.cleared,cp.stats.chapterStats.mvp);
      rows[kind]={family:sold?.family ?? null,damage:sold?.damage ?? 0,chapters:{...chapters}};
    }
    captured=checkpoints;
  }
  return {track,reset,sale,checkpoint,finishChapter,load(entry){loaded=entry;},
    get archive(){return rows;},get best(){return sold;},get chapters(){return chapters;}};
}
