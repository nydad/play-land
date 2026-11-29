import { RULESET, CONTENT_HASH } from '../content/index.js';
import { createSim } from '../core/index.js';
import { canonical, hashCanonical } from '../core/checkpoint.js';

export const RUN_KEY = 'acorn-guard-run-v3';
const PREV = RUN_KEY + '-prev', BAD = RUN_KEY + '-bad', LEASE = RUN_KEY + '-lease';
const HEARTBEAT = 5000, EXPIRY = 15000, RETRY = 2000;

function checksum(envelope) {
  const { checksum: omitted, ...fields } = envelope;
  return hashCanonical(fields);
}
export const diskStamp = e => e ? { runId:e.runId, revision:e.revision, checksum:e.checksum } : null;
const same = (a,b) => a === b || !!a && !!b && a.runId === b.runId && a.revision === b.revision && a.checksum === b.checksum;
const parse = raw => typeof raw === 'string' ? JSON.parse(raw) : raw;

let browserStore;
export function browserRunSave(options) { return browserStore ??= createRunSave(options); }
export const read = () => browserRunSave().read();
export const commit = (envelope,expectedDisk) => browserRunSave().commit(envelope,expectedDisk);
export const flush = () => browserRunSave().flush();
export const release = () => browserRunSave().release();

export function createRunSave({disabled = false, onStatus = () => {}, host = globalThis,
  validate = envelope => createSim({save:envelope})} = {}) {
  const owner = Array.from(host.crypto.getRandomValues(new Uint32Array(4))).join('-');
  let opening, tail = Promise.resolve(), pending, disk = null, lastRaw, blocked = false, busy = 0;
  let heartbeat, retry, retryAt = 0, owned = false, detached = false, retainLease = false;
  const warned = new Set();
  function report(code) {
    if (!warned.has(code)) { warned.add(code); onStatus(code); }
  }
  function stopTimers() { clearInterval(heartbeat); clearTimeout(retry); heartbeat = retry = null; }
  function block(code) { blocked = true; owned = false; pending = null; stopTimers(); report(code); }
  function inspect(raw) {
    if (raw === undefined) return {kind:'empty', value:null};
    try {
      const e = parse(raw);
      if (!e || checksum(e) !== e.checksum) return {kind:'bad'};
      if (e.schemaVersion !== 3 || e.rulesetId !== RULESET.id || e.contentHash !== CONTENT_HASH)
        return {kind:'version'};
      validate(e);
      return {kind:'ok', value:e};
    } catch { return {kind:'bad'}; }
  }
  function db() {
    if (!opening) opening = new Promise((resolve,reject) => {
      const req = host.indexedDB.open('acorn-guard-renewal', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('IDB blocked'));
      req.onsuccess = () => {
        const conn = req.result;
        conn.onversionchange = () => { conn.close(); opening = null; };
        resolve(conn);
      };
    }).catch(error => { opening = null; throw error; });
    return opening;
  }
  // Reads and conditional writes run inside one live IDB transaction, including repair.
  async function transaction(keys, mode, action) {
    const conn = await db();
    return new Promise((resolve,reject) => {
      const tx = conn.transaction('kv', mode), kv = tx.objectStore('kv');
      let remaining = keys.length, answer, failure;
      const rows = {};
      tx.oncomplete = () => resolve(answer);
      tx.onabort = () => reject(failure ?? tx.error ?? new Error('IDB aborted'));
      for (const key of keys) {
        const req = kv.get(key);
        req.onsuccess = () => {
          rows[key] = req.result;
          if (--remaining) return;
          try { answer = action(kv, rows); }
          catch (error) { failure = error; tx.abort(); }
        };
      }
    });
  }
  function serialize(fn) {
    busy++;
    const work = tail.then(fn);
    tail = work.catch(() => {}).finally(() => { busy--; });
    return work;
  }
  const locked = fn => host.navigator?.locks ? host.navigator.locks.request(RUN_KEY + '-lock', fn) : fn();
  function getLease(kv, row) {
    const now = Date.now();
    if (row && row.owner !== owner && row.at <= now && now - row.at < EXPIRY) return false;
    kv.put({owner,at:now}, LEASE);
    return true;
  }
  function keepAlive() {
    owned = true;
    if (heartbeat) return;
    heartbeat = setInterval(() => {
      if (busy || !owned || blocked || detached) return;
      void serialize(async () => {
        try {
          const kept = await locked(() => transaction([LEASE], 'readwrite', (kv,r) => getLease(kv,r[LEASE])));
          if (!kept) block('conflict');
        } catch { report('unavailable'); }
      });
    }, HEARTBEAT);
  }
  async function read() {
    if (disabled || detached) return null;
    return serialize(async () => {
      try {
        const result = await locked(() => transaction([RUN_KEY,PREV,LEASE], 'readwrite', (kv,r) => {
          const entry = inspect(r[RUN_KEY]);
          if (entry.kind !== 'bad') return {...entry,raw:r[RUN_KEY]};
          if (!getLease(kv,r[LEASE])) return {kind:'conflict'};
          kv.put(r[RUN_KEY], BAD);
          const prev = inspect(r[PREV]);
          if (prev.kind === 'ok' || prev.kind === 'version') kv.put(r[PREV], RUN_KEY);
          else kv.delete(RUN_KEY);
          kv.delete(LEASE);
          return prev.kind === 'version' ? prev : {kind:'recovered',value:prev.value ?? null,raw:prev.kind === 'ok' ? r[PREV] : undefined};
        }));
        if (result.kind === 'version' || result.kind === 'conflict') { block(result.kind); return null; }
        if (result.kind === 'recovered') report('recovered');
        disk = diskStamp(result.value); lastRaw = result.raw;
        return result.value;
      } catch { report('unavailable'); return null; }
    });
  }
  function scheduleRetry() {
    clearTimeout(retry);
    retryAt = Date.now() + RETRY;
    retry = setTimeout(() => { retry = null; void flush(); }, RETRY);
  }
  async function writePending() {
    const job = pending;
    if (!job || blocked || detached) return false;
    try {
      const serialized = canonical(job.value);
      const result = await locked(() => transaction([RUN_KEY,LEASE], 'readwrite', (kv,r) => {
        const old = r[RUN_KEY];
        let current;
        try { current = diskStamp(parse(old)); } catch { return 'conflict'; }
        if (!same(job.expected,current)) return 'conflict';
        if (old !== undefined && old !== lastRaw && inspect(old).kind !== 'ok') return 'conflict';
        if (!getLease(kv,r[LEASE])) return 'conflict';
        if (!same(current,diskStamp(job.value))) {
          if (old !== undefined) kv.put(old, PREV);
          kv.put(serialized, RUN_KEY);
        }
        if (!retainLease || detached) kv.delete(LEASE);
        return 'saved';
      }));
      if (result !== 'saved') { block(result); return false; }
      disk = diskStamp(job.value); lastRaw = serialized;
      if (pending === job) pending = null;
      clearTimeout(retry); retry = null; retryAt = 0;
      if (retainLease && !detached) keepAlive();
      return true;
    } catch { report('unavailable'); scheduleRetry(); return false; }
  }
  function commit(envelope, expectedDisk) {
    if (disabled || detached || blocked) return Promise.resolve(false);
    return serialize(() => {
      retainLease = true;
      pending = {value:envelope,expected:expectedDisk};
      return Date.now() < retryAt ? false : writePending();
    });
  }
  function flush() {
    if (disabled || detached || blocked) return Promise.resolve(false);
    return serialize(writePending);
  }
  function release() {
    stopTimers();
    if (disabled) return Promise.resolve();
    return serialize(async () => {
      owned = retainLease = false;
      try {
        await locked(() => transaction([LEASE], 'readwrite', (kv,r) => {
          if (r[LEASE]?.owner === owner) kv.delete(LEASE);
        }));
      } catch { report('unavailable'); }
      if (pending && !blocked && !detached) scheduleRetry();
    });
  }
  function disable() { detached = true; pending = null; if (owned || busy) void release(); else stopTimers(); }
  return { read, commit, flush, release, disable, idle:() => tail, get disk() { return disk; },
    get readOnly() { return disabled || blocked || detached; }, get busy() { return busy > 0; } };
}
