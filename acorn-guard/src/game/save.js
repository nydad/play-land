import { campaignOf, rulesOf } from '../data/campaigns.js';
import { createSim, RULES_VERSION } from '../sim/index.js';
import { keepSplit, normalizeMvpRows, remember, validRecordValues } from '../ui/share.js';

const STORY = 'acorn-guard-save-v1';
const ENDLESS = 'acorn-guard-endless-v1';
// 3.8.0 봄숲: 2부 keeps its own slot (no older build reads it), beside 1부's and the endless forest's.
const SPRING = 'acorn-guard-spring-v1';
const LEASE = 'acorn-guard-lease';
const LOCK = 'acorn-guard-save';
const HEARTBEAT = 5000;
const EXPIRES = 15000;
const RETRY = 2000;
const LEGACY = Symbol('legacy');
const noticeKey = 'acorn-guard-rules-' + RULES_VERSION + '-notice';
const transition = '새 버전이라 이전 진행은 이어갈 수 없어요. 기록은 그대로 남아 있어요';
// A slot ('story', 'endless' or 'spring') names a run's storage: slotOf(state) is the one a running state writes.
const slotKey = slot => slot === 'endless' ? ENDLESS : slot === 'spring' ? SPRING : STORY;
export const slotOf = state => state.mode === 'endless' ? 'endless' : ['spring', 'v5'].includes(campaignOf(state)) ? campaignOf(state) : 'story';

// 3.8.0: a 2부 save a later update wrote (sim/checkpoint.js readSave: newerSave) is kept as it is and read as {newer, next}: the stage it waits for.
function newerOf(save) {
  const cp = save.checkpoints.wave ?? save.checkpoints.chapter;
  return { newer: true, next: save.run.waitFor ?? (cp.cleared ? cp.chapter + 1 : cp.chapter) };
}
// 2부's slot as the title shows it: null (no run), a run to resume ({stage, waveIndex}: the stage it plays next), or a run that waits for the next
// update ({waiting, next}: a clear of the last built stage, or a save a later update wrote).
export function springSlot(entry) {
  if (!entry) return null;
  if (entry.newer) return { waiting: true, next: entry.next };
  const state = entry.sim.state, cp = entry.checkpoint, built = rulesOf(state).built;
  if (cp.cleared === built && state.run.waitFor > built) return { waiting: true, next: state.run.waitFor };
  return { stage: cp.cleared ? cp.chapter + 1 : cp.chapter, waveIndex: cp.cleared ? 0 : cp.wave.latestIndex + 1 };
}
function parseEntry(raw, slot, runId) {
  let save;
  try {
    save = JSON.parse(raw);
    if (!save) return null;
    if (save.v === 1 && Number.isInteger(save.rules) && save.rules >= 0 && save.rules < RULES_VERSION) return LEGACY;
    const sim = createSim({ save, runId, manualUpgrade: true, holdIntro: true, nearTowers: true, autoBuild: false });
    if (slotOf(sim.state) !== slot) return null;
    return { sim, checkpoint: save.checkpoints.wave ?? save.checkpoints.chapter,
      mvp: save.mvp == null ? undefined : normalizeMvpRows(save.mvp) };
  } catch (error) { return error?.message === 'newerSave' && slot === 'spring' ? newerOf(save) : null; }
}

function leaseOf(storage) {
  try { return JSON.parse(storage.getItem(LEASE)); }
  catch (error) { if (error instanceof SyntaxError) return null; throw error; }
}

// One detached row per mode and record group, even across restarts.
// 3.7.0: the admin's deep-forest board (main.js adminBoard, run.admin) keeps its slot like any run but writes no record: null, no row.
function mergeRecord(records, state, archive) {
  // 5.0.0 본편은 여기에 아무것도 남기지 않는다: 진행은 제 칸에 산다 (game/v5-progress.js).
  if (state.run.admin || campaignOf(state) === 'v5') return null;
  const { mode, phase, t, run, stats, endless } = state;
  // 3.8.0: and per campaign (2부's row goes to its own record, share.js remember).
  const key = [mode, run.campaign ?? 'winter', run.assisted ? 'assisted' : 'fair'].join('/');
  let row = records.get(key);
  if (!row) {
    row = { mode, run: { assisted: run.assisted, ...(run.campaign && { campaign: run.campaign }) }, phase, t,
      stats: { chapterTimes: [] }, endless: { wave: 0 } };
    records.set(key, row);
  }
  if (mode === 'endless') row.endless.wave = Math.max(row.endless.wave, endless.wave);
  else {
    const times = row.stats.chapterTimes;
    for (let i = 0; i < Math.min(rulesOf(state).data.CHAPTERS.length, stats.chapterTimes.length); i++) {
      const current=i+1===state.chapter && stats.chapterStats?.mvp;
      const candidate=current ? {family:current.family,damage:current.dmgDealt} : archive?.[i+1];
      keepSplit(times,row,i,stats.chapterTimes[i],candidate);
    }
    if (phase === 'victory') {
      row.t = row.phase === 'victory' ? Math.min(row.t, t) : t;
      row.phase = 'victory';
    }
  }
  return key;
}

export function createSaveStore({ disabled, toast, onChange, titleVisible, presentNotice, onStorageFailure, host = window }) {
  const tab = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  const locks = host.navigator?.locks;
  const warned = new Set(), archives = new Map();
  const latest = new Map(), waiting = new Set();
  let active = null, prepared = null, owned = false, announced = false, observed = null, nextCheck = 0;
  const records = new Map();
  let recordRetryAt = 0, maintenanceAt = 0, releaseDue = false, pageHidden = false;
  let noticePending = false;
  let requested = false, lockRetryAt = 0;
  function warn(message) {
    if (!warned.has(message)) { warned.add(message); toast(message); }
  }
  const storageFailed = onStorageFailure ?? (() => warn('저장이 안 돼요'));

  function foreign(lease, now) {
    return typeof lease?.tab === 'string' && lease.tab !== tab && Number.isFinite(lease.at)
      && lease.at <= now && now - lease.at < EXPIRES;
  }
  function heartbeat(storage, lease, now) {
    if (!foreign(lease, now) && (lease?.tab !== tab || !Number.isFinite(lease.at) || lease.at > now || now - lease.at >= HEARTBEAT)) {
      storage.setItem(LEASE, JSON.stringify({ tab, at: now }));
      lease = leaseOf(storage);
    }
    const other = foreign(lease, now);
    if (other && !announced && observed?.tab === lease.tab && observed.at !== lease.at) {
      toast('다른 탭에서 저장하고 있어요. 여기서는 저장을 쉬어요');
      announced = true;
    }
    observed = other ? lease : null;
    owned = lease?.tab === tab;
    nextCheck = other ? Math.min(now + HEARTBEAT, lease.at + EXPIRES) : now + HEARTBEAT;
    if (owned) nextCheck = lease.at + HEARTBEAT;
    return owned;
  }

  // A job's `mode` is its slot (slotKey).
  function newSlot(mode, raw) {
    const job = { mode, raw, pending: null, remove: null, retryAt: 0, blocked: false, starting: false };
    latest.set(mode, job);
    return job;
  }

  function setRunning(on, mode = 'story') {
    if (disabled) return;
    if (on && mode === 'v5') on = false;   // 5.0.0 본편은 판 중간을 저장하지 않는다
    if (on) {
      active = prepared?.mode === mode ? prepared : latest.get(mode) ?? newSlot(mode, undefined);
      active.starting = !active.blocked;
      // A newly started run supersedes this slot's deferred victory cleanup.
      active.remove = null;
    } else {
      if (active) releaseDue = true;
      active = null;
    }
    prepared = null;
    owned = announced = false;
    observed = null;
    nextCheck = 0;
    retry();
  }

  function classify(job, entry) {
    if (entry && entry !== LEGACY) return entry;
    job.legacy = entry === LEGACY;
    archives.set(job.mode,job);
    if (!job.legacy) warn('저장 기록을 읽을 수 없어서 새로 시작해요');
    return null;
  }
  function readEntry(mode = 'story', runId) {
    if (disabled) return null;
    try {
      noticePending=host.localStorage.getItem(noticeKey)==='pending';
      const disk = host.localStorage.getItem(slotKey(mode));
      let job = latest.get(mode);
      if (job && job.raw === undefined) {
        job.raw = disk;
        if (job.pending && disk !== null) classify(job,parseEntry(disk,mode));
      }
      if (!job || job.blocked || job.raw !== disk) {
        // A title/continue read acknowledges a new revision for the next run.
        // Work queued by the old run must never inherit that permission.
        if (job) { job.blocked = true; waiting.delete(job); archives.delete(mode); }
        job = newSlot(mode, disk);
      }
      const raw = job.pending ?? disk;
      if (raw === null) return null;
      const entry = parseEntry(raw, mode, runId);
      return raw === disk ? classify(job,entry) : entry;
    } catch { storageFailed(); return undefined; }
    finally { if (archives.size) retry(); }
  }

  function matches(job, disk) {
    if (job.blocked) return false;
    if (job.raw === disk) return true;
    job.blocked = true;
    job.pending = job.remove = null;
    waiting.delete(job);
    archives.delete(job.mode);
    if (active === job && owned) { releaseDue = true; owned = false; }
    toast('다른 탭에서 바뀐 기록이 있어요. 여기서는 저장하지 않아요');
    return false;
  }

  // A title read can fail. Establish the first baseline under the grant before
  // activating a writer. Later takeovers always compare against that baseline.
  function observeStart(job, storage) {
    const disk = storage.getItem(slotKey(job.mode));
    if (job.raw === undefined) {
      job.raw = disk;
      if (disk !== null) classify(job,parseEntry(disk,job.mode));
    }
    job.starting = false;
    matches(job, disk);
  }

  function repair(storage, now) {
    for (const [mode, job] of archives) {
      const key = slotKey(mode);
      try {
        if (!matches(job, storage.getItem(key))) continue;
        if (job.legacy) {
          // Archive before releasing the active slot, including when storage is full.
          let dest=key+'-legacy', n=1;
          let archived=storage.getItem(dest);
          while (archived!==null && archived!==job.raw) {
            dest=key+'-legacy-'+(++n);
            archived=storage.getItem(dest);
          }
          if (archived!==job.raw) {
            storage.setItem(dest,job.raw);
            if (storage.getItem(dest)!==job.raw) throw Error('Legacy archive write failed');
          }
          if (storage.getItem(noticeKey)===null) {
            storage.setItem(noticeKey,'pending');
            noticePending=true;
          }
        } else storage.setItem(key+'-bad',job.raw);
        storage.removeItem(key);
        job.raw = null;
        archives.delete(mode);
      } catch { storageFailed(); }
    }
    maintenanceAt = archives.size ? now + RETRY : 0;
  }

  function writeSlot(job, storage, remove) {
    const key = slotKey(job.mode);
    const old = storage.getItem(key);
    if (!matches(job, old)) return;
    if (remove) storage.removeItem(key);
    else if (old !== job.pending) {
      if (old !== null) storage.setItem(key + '-prev', old);
      storage.setItem(key, job.pending);
    }
    job.raw = remove ? null : job.pending;
    job.pending = null;
    if (remove) job.remove = null;
    if (active === job && announced) {
      toast('이 탭에서 다시 저장해요');
      announced = false;
    }
  }

  // Called synchronously inside one exclusive lock grant (or by the fallback).
  function service() {
    const now = Date.now();
    const due = Array.from(waiting).filter(job => now >= job.retryAt);
    for (const job of due) job.retryAt = now + RETRY;
    const recordDue = records.size && now >= recordRetryAt;
    if (recordDue) recordRetryAt = now + RETRY;
    const repairDue = archives.size && now >= maintenanceAt;
    if (repairDue) maintenanceAt = now + RETRY;
    try {
      const storage = host.localStorage;
      if (releaseDue) {
        if (leaseOf(storage)?.tab === tab) storage.removeItem(LEASE);
        releaseDue = false;
        owned = false;
      }
      const lease = leaseOf(storage);
      const starting = active?.starting;
      if (starting) {
        try { observeStart(active, storage); }
        catch { nextCheck = now + RETRY; storageFailed(); }
      }
      if (active && !active.starting && !active.blocked && !pageHidden) {
        const takingOver = !owned || lease?.tab !== tab;
        if (!heartbeat(storage, lease, now)) return;
        if (takingOver && !starting) matches(active, storage.getItem(slotKey(active.mode)));
      } else if (foreign(lease, now)) { maintenanceAt=now+RETRY; return; } // Title retries never claim a lease.
      if (archives.size && (repairDue || due.length || starting)) repair(storage, now);
      if (noticePending && !host.document.hidden && titleVisible?.()) {
        if (storage.getItem(noticeKey)!=='pending') noticePending=false;
        else if (presentNotice(transition)) {
          storage.setItem(noticeKey,'1');
          noticePending=false;
        }
      }
      let changed = false;
      if (recordDue) {
        for (const [key, row] of records) {
          if (remember(row, storage)) { records.delete(key); changed = true; }
          else storageFailed();
        }
      }
      for (const job of due) {
        try {
          if (job.starting) {
            if (job === active) continue; // Its observation already failed this grant.
            observeStart(job, storage);
          }
          if (archives.get(job.mode) === job) continue;
          const remove = job.remove && !records.has(job.remove);
          if (job.pending || remove) { writeSlot(job, storage, remove); changed = true; }
          if (!job.pending && !job.remove) waiting.delete(job);
        } catch { storageFailed(); }
      }
      if (changed) onChange?.();
    } catch { lockRetryAt = now + RETRY; storageFailed(); }
  }
  function retry() {
    const now = Date.now();
    if (disabled || requested || now < lockRetryAt) return;
    const leaseDue = releaseDue || (active && !active.blocked && !pageHidden && now >= nextCheck);
    const repairDue = archives.size && now >= maintenanceAt;
    const recordDue = records.size && now >= recordRetryAt;
    const noticeDue=noticePending && !host.document.hidden && titleVisible?.() && now>=maintenanceAt;
    if (!noticeDue && !recordDue && !leaseDue && !repairDue && (!waiting.size || !Array.from(waiting).some(job => now >= job.retryAt))) return;
    if (!locks?.request) { service(); return; }
    requested = true;
    function rejected() { requested = false; lockRetryAt = Date.now() + RETRY; storageFailed(); }
    try {
      locks.request(LOCK, () => {
        try { service(); }
        finally { requested = false; }
      }).catch(rejected);
    } catch { rejected(); }
  }
  function persist(sim, events, mvp) {
    if (!active || active.blocked || active.mode !== slotOf(sim.state) || sim.state.run.practice || !events.length) return;
    const state = sim.state;
    const checkpoint = events.some(e => e.type === 'checkpoint' || e.type === 'starRoll' || e.type === 'starSeen');
    const victory = state.mode === 'story' && (events.some(e => e.type === 'victory')
      || (state.phase==='victory' && events.some(e=>e.type==='starSeen')));
    const best = victory || events.some(e => e.type === 'chapterClear'
      || (state.mode === 'endless' && (e.type === 'waveStart' || e.type === 'lost')));
    if (!checkpoint && !best) return;
    if (checkpoint) {
      const envelope = sim.save();
      if (mvp && state.mode === 'story') envelope.mvp = mvp;
      active.pending = JSON.stringify(envelope);
    }
    if (best && validRecordValues(state)) {
      const book=normalizeMvpRows(mvp);
      const key = mergeRecord(records,state,{...book.chapter?.chapters,...book.wave?.chapters});
      if (victory && !state.run.starReceipts?.length) active.remove = key;
      recordRetryAt = 0;
    }
    active.retryAt = 0;
    if (active.pending || active.remove) waiting.add(active);
    retry();
  }

  // A lifecycle flush uses the same exclusive grant as every other mutation.
  function flushPending() {
    lockRetryAt = recordRetryAt = maintenanceAt = 0;
    for (const job of waiting) job.retryAt = 0;
    retry();
  }
  // Leaving on purpose (play land's hub button): resolves once the writes waiting now have had their grant.
  function flush() {
    flushPending();
    if (disabled || !locks?.request) return Promise.resolve();
    return locks.request(LOCK, () => {}).catch(() => {});
  }
  host.document.addEventListener('visibilitychange', () => { if (host.document.hidden) flushPending(); });
  host.addEventListener('pagehide', () => {
    pageHidden = true;
    if (active) releaseDue = true;
    flushPending();
  });
  host.addEventListener('pageshow', () => { pageHidden = false; nextCheck = 0; retry(); });
  host.addEventListener('storage', event => {
    if (event.key === LEASE || event.key === null) nextCheck = 0;
  });
  function read(mode, runId) {
    const entry = readEntry(mode, runId);
    return entry ? entry.sim : entry;
  }
  async function readForStart(mode, runId) {
    function observe() {
      const entry = readEntry(mode, runId);
      // A title refresh between this grant and activation cannot rebase this run.
      prepared = latest.get(mode);
      return entry;
    }
    if (disabled || !locks?.request) return observe();
    try { return await locks.request(LOCK, observe); }
    catch { prepared = null; storageFailed(); return undefined; }
  }
  return { read, readEntry, readForStart, persist, retry, flush, setRunning, get pendingRecordCount() { return records.size; },
    get readOnly() { return !owned || !active || !!active.blocked; } };
}
