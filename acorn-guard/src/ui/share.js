const SETTINGS = 'acorn-guard-settings-v1';
const RECORDS = 'acorn-guard-records-v1';
const NICK = 'acorn-guard-nick-v1';
export const difficulties = { easy:'쉬움', normal:'보통', hard:'어려움' };
const validDifficulty = d => typeof d === 'string' && Object.hasOwn(difficulties, d);
const timeLimit = 315360000;
const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const validTime = n => Number.isFinite(n) && n >= 0 && n <= timeLimit;
const cleanNick = n => typeof n === 'string' ? Array.from(n.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,12).join('') : '';
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
function readJson(key) {
  try { return JSON.parse(read(key)); } catch { return null; }
}
export function loadSettings() {
  const saved = readJson(SETTINGS);
  const defaults = { sound:true, music:true, shake:true, flash:true, vibrate:true, quality:'auto', nick:cleanNick(read(NICK)) };
  for (const key of ['sound','music','shake','flash','vibrate']) {
    if (typeof saved?.[key] === 'boolean') defaults[key] = saved[key];
  }
  if (['auto','high','low'].includes(saved?.quality)) defaults.quality = saved.quality;
  return defaults;
}
export function saveSetting(settings, key, value) {
  if (key === 'nick') {
    settings.nick = cleanNick(value);
    return write(NICK, settings.nick);
  }
  settings[key] = value;
  const { nick, ...preferences } = settings;
  return write(SETTINGS, JSON.stringify(preferences));
}
export function clock(seconds) {
  const n = Math.floor(Math.max(0, seconds || 0));
  return n >= 3600 ? `${Math.floor(n/3600)}:${String(Math.floor(n/60)%60).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`
    : `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;
}
export function validRecord(r) {
  return !!r && r.v === 1 && typeof r.n === 'string' && cleanNick(r.n) === r.n && validDifficulty(r.d)
    && Array.isArray(r.t) && r.t.length <= 5 && r.t.every(validTime)
    && integer(r.k, Number.MAX_SAFE_INTEGER) && integer(r.w, 100000000) && (r.f === 1 || r.f === 0);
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
  return { v:1, n:cleanNick(nick), d:state.difficulty, t:state.stats.chapterTimes.slice(0,5).map(Math.round),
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
export async function shareRecord(record, toast) {
  const url = recordLink(record, location.href);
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
function readRows(saved) {
  const result = {};
  for (const d of Object.keys(difficulties)) {
    const row = saved?.[d] || {};
    result[d] = { times:Array.from({length:5},(_,i)=>validTime(row.times?.[i]) ? row.times[i] : null),
      total:validTime(row.total) ? row.total : null, endless:integer(row.endless,100000000) ? row.endless : 0 };
  }
  return result;
}
export function records() {
  const saved = readJson(RECORDS);
  return { fair:readRows(saved?.fair ?? saved), assisted:readRows(saved?.assisted) };
}
export function remember(state) {
  const all = records();
  const group = state.run.assisted || state.run.practice ? all.assisted : all.fair;
  const row = group[state.difficulty];
  if (!row) return false;
  if (state.mode === 'endless') row.endless = Math.max(row.endless,state.endless.wave);
  else {
    state.stats.chapterTimes.slice(0,5).forEach((t,i)=>{
      if (validTime(t) && t > 0 && (row.times[i] == null || t < row.times[i])) row.times[i] = t;
    });
    if (state.phase === 'victory' && (row.total == null || state.t < row.total)) row.total = state.t;
  }
  return write(RECORDS,JSON.stringify({...all, retired:readJson(RECORDS)?.retired}));
}

// A sold tower leaves the live array. Keep its record beside the device bests, at the
// same wave and chapter boundaries as the sim, so a retry also rewinds its MVP entry.
export function makeMvpBook(onStorageError) {
  const plots=new Map();
  let sold=null,history=null,hadArchive=false;
  function track(s) {
    for(const t of s.towers) plots.set(t.plotId,t);
  }
  function reset(s,reason) {
    plots.clear();track(s);
    let saved=history;
    if(reason!=='retry' || !history) saved=readJson(RECORDS)?.retired;
    hadArchive=!!saved;
    history={seed:s.run.seed,difficulty:s.run.startDifficulty,wave:null,chapter:null};
    sold=null;
    if(reason==='start' || s.mode!=='story' || saved?.seed!==history.seed || saved.difficulty!==history.difficulty) return;
    history.chapter=saved.chapter;
    const restored=[saved.wave,saved.chapter].find(row=>row?.index===s.wave.next);
    if(restored) {
      history.wave=restored;
      if(typeof restored.family==='string' && Number.isFinite(restored.damage) && restored.damage>0)
        sold={family:restored.family,damage:restored.damage};
    }
  }
  function sale(plotId) {
    const t=plots.get(plotId);
    if(t && t.dmgDealt>(sold?.damage || 0)) sold={family:t.type,damage:t.dmgDealt};
    plots.delete(plotId);
  }
  function checkpoint(s,event) {
    if(!history || s.mode!=='story' || (!sold && !hadArchive)) return;
    const row={index:event.globalIndex,family:sold?.family ?? null,damage:sold?.damage ?? 0};
    history.wave=row;
    if(event.index===0) history.chapter=row;
    const data=readJson(RECORDS) || {};
    if(!write(RECORDS,JSON.stringify({...data,retired:history}))) onStorageError();
    hadArchive=true;
  }
  return {track,reset,sale,checkpoint,get best(){return sold;}};
}
