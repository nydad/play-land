import { FAMILY_ORDER } from '../content/families.js';
import { BANNED_WORDS } from '../content/text.ko.js';
import { t } from './labels.js';

// Bounds used by the read-only v1 record reader and the retired save module.
const MAX_COUNTER = 2 ** 40;
const validEndlessWave = n => Number.isSafeInteger(n) && n >= 0 && n <= MAX_COUNTER;
const validRecordSeconds = n => Number.isFinite(n) && n >= 0 && n <= MAX_COUNTER / 60;
const RUN_RECORDS = 'acorn-guard-records-v3';

const SETTINGS = 'acorn-guard-settings-v1';
const RECORDS = 'acorn-guard-records-v1';
const NICK = 'acorn-guard-nick-v1';
const legacyDifficulties = ['easy', 'normal', 'hard'];
const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const cleanNick = n => typeof n === 'string' ? Array.from(n.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,12).join('') : '';
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
function readJson(key) {
  try { return JSON.parse(read(key)); } catch { return null; }
}
export function loadSettings() {
  const saved = {...readJson(SETTINGS),...readJson('acorn-guard-settings-v3')};
  const defaults = { sound:true, music:true, shake:true, flash:true, vibrate:true, quality:'auto', nick:cleanNick(read(NICK)) };
  defaults.nick = cleanNick(read('acorn-guard-nick-v3') ?? defaults.nick);
  for (const key of ['sound','music','shake','flash','vibrate','reduceMotion']) {
    if (typeof saved?.[key] === 'boolean') defaults[key] = saved[key];
  }
  if (['auto','high','low'].includes(saved?.quality)) defaults.quality = saved.quality;
  return defaults;
}
export function saveSetting(settings, key, value) {
  if (key === 'nick') {
    settings.nick = cleanNick(value);
    return write('acorn-guard-nick-v3', settings.nick);
  }
  settings[key] = value;
  const { nick, ...preferences } = settings;
  return write('acorn-guard-settings-v3', JSON.stringify(preferences));
}
export function clock(seconds) {
  const n = Math.floor(Math.max(0, seconds || 0));
  return n >= 3600 ? `${Math.floor(n/3600)}:${String(Math.floor(n/60)%60).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`
    : `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;
}
export function validRecord(r) {
  if (r?.v === 3) return typeof r.n === 'string' && cleanNick(r.n) === r.n &&
    Number.isSafeInteger(r.w) && r.w >= 0 && Number.isSafeInteger(r.b) && r.b >= 0 &&
    Number.isSafeInteger(r.retries) && r.retries >= 0 && /^(0|[1-9][0-9]*)$/.test(r.k) &&
    /^(0|[1-9][0-9]*)$/.test(r.level) && ['story','endless'].includes(r.mode);
  return !!r && r.v === 1 && typeof r.n === 'string' && cleanNick(r.n) === r.n && legacyDifficulties.includes(r.d)
    && Array.isArray(r.t) && r.t.length <= 5 && r.t.every(validRecordSeconds)
    && integer(r.k, MAX_COUNTER) && validEndlessWave(r.w) && (r.f === 1 || r.f === 0);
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
export function runRecord(state, nick) {
  const level = state.towers.reduce((best,tower) => BigInt(tower.level) > best ? BigInt(tower.level) : best,0n);
  return { v:3, n:BANNED_WORDS.some(word => cleanNick(nick).includes(word)) ? '' : cleanNick(nick),
    w:state.progress.cleared, b:state.barn.acorns, k:state.progress.kills, level:String(level),
    retries:state.run.retries, mode:state.run.mode };
}
export function renewalRecords() {
  const rows = readJson(RUN_RECORDS);
  return Array.isArray(rows) ? rows.filter(r => r?.v === 3 && validRecord(r)) : [];
}
export function rememberRun(state,nick) {
  const record = runRecord(state,nick);
  const saved = renewalRecords(), prior = saved.find(r => r.mode === record.mode);
  if (prior && (prior.w > record.w || (prior.w === record.w && BigInt(prior.k) >= BigInt(record.k)))) return;
  write(RUN_RECORDS,JSON.stringify([...saved.filter(r => r.mode !== record.mode),record]));
}
export function recordLink(record, href) {
  if (!validRecord(record)) throw new Error('Invalid record');
  const data = new TextEncoder().encode(JSON.stringify(record));
  const encoded = btoa(String.fromCharCode(...data)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
  const url = new URL(href);
  url.search = '';
  url.hash = 'r='+encoded;
  return url.href;
}
// The Android app serves the game from https://localhost: its record links point at the public page.
export const PUBLIC_URL = 'https://nydad.github.io/play-land/acorn-guard/';
export const shareBase = () => globalThis.Capacitor?.isNativePlatform?.() ? PUBLIC_URL : location.href;
export async function shareRecord(record, toast) {
  const url = recordLink(record, shareBase());
  if (typeof navigator.share === 'function') {
    try { await navigator.share({title:t('menu.title'),text:t('share.caption'),url}); return; }
    catch (error) { if (error.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast(t('share.copied')); return; } catch {}
  // Legacy clipboard support for local HTML and browsers without async clipboard access.
  const field = document.createElement('textarea');
  field.value = url;
  field.setAttribute('aria-label',t('share.link'));
  field.className = 'ag-copy';
  const previous = document.activeElement;
  (document.querySelector('#ui [role="dialog"]') || document.getElementById('ui')).append(field);
  field.select();
  try { if (document.execCommand('copy')) { toast(t('share.copied')); return; } } catch {}
  finally { field.remove(); previous?.focus({preventScroll:true}); }
  window.prompt(t('share.link'),url);
}
// Keep chapter splits and total bests separately so runs of different lengths can improve them independently.
function bestTimes(a, b) {
  if (!validRecordSeconds(b)) return a;
  return a == null ? b : Math.min(a,b);
}
function readBest(saved) {
  const best = { times:Array(5).fill(null), total:null, endless:0 };
  // Accept current rows, grouped legacy rows, and the original ungrouped table.
  for (const row of [saved, ...legacyDifficulties.map(d => saved?.[d])]) {
    if (!row) continue;
    best.times = best.times.map((time,i) => bestTimes(time,row.times?.[i]));
    best.total = bestTimes(best.total,row.total);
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
export function remember(state, storage = localStorage) {
  if (!validRecordValues(state)) return false;
  let saved;
  try { saved = JSON.parse(storage.getItem(RECORDS)); }
  catch (error) { if (!(error instanceof SyntaxError)) return false; }
  const all = recordGroups(saved);
  const group = state.run.assisted || state.run.practice ? 'assisted' : 'fair';
  const row = all[group];
  if (state.mode === 'endless') row.endless = Math.max(row.endless,state.endless.wave);
  else {
    state.stats.chapterTimes.slice(0,5).forEach((t,i)=>{
      if (row.times[i] == null || t < row.times[i]) row.times[i] = t;
    });
    if (state.phase === 'victory' && (row.total == null || state.t < row.total)) row.total = state.t;
  }
  try {
    storage.setItem(RECORDS,JSON.stringify({...all, retired:saved?.retired}));
    if (state.mode === 'story' && state.phase === 'victory') {
      const actual = records(storage)[group];
      return actual.total === row.total && actual.endless === row.endless
        && row.times.every((time, i) => time === actual.times[i]);
    }
    return true;
  }
  catch { return false; }
}

function mvpScore(family, damage) {
  if (typeof family === 'string' && FAMILY_ORDER.includes(family) && Number.isFinite(damage) && damage >= 0 && damage <= 1e12)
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
      for (let i = 1; i <= 5; i++) {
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
