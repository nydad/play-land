export function derive(seed, stream, wave, ordinal) {
  let h=0x811c9dc5;
  for (const ch of `ag3|${seed}|${stream}|${wave}|${ordinal}`) h=Math.imul(h^ch.charCodeAt(0),0x01000193)>>>0;
  return h;
}

export function openStream(seed, stream, wave, ordinal=0) {
  const initial=derive(seed,stream,wave,ordinal);
  return {wave,ordinal,initial,word:initial,cursor:0};
}

export function next32(s) {
  s.word=(s.word+0x6d2b79f5)>>>0;
  let t=Math.imul(s.word^(s.word>>>15),s.word|1);
  t^=t+Math.imul(t^(t>>>7),t|61);
  s.cursor++;
  return (t^(t>>>14))>>>0;
}

export function uniform(s,n) {
  if (!Number.isSafeInteger(n) || n<1 || n>0x100000000) throw RangeError('uniform');
  const limit=0x100000000-0x100000000%n;
  let x;
  do { x=next32(s); } while (x>=limit);
  return x%n;
}

export function waveStreams(seed,wave) {
  const streams={algorithm:'fnv1a-mulberry32-v1'};
  for (const name of ['slot','reward','combat','spawn']) streams[name]=openStream(seed,name,wave);
  return streams;
}
