// Per-route records are independent of classic race stars, rescue checkpoints,
// and the three crane locations in each open village.
const number = (n, max) => (Number.isFinite(n) && n >= 0 && n <= max ? n : 0);
const count = (n, max) => (Number.isInteger(n) ? number(n, max) : 0);
export function loadRuns(data) {
  const theme = count(data?.theme, 7);
  const routes = Array.from({ length: 8 }, (_, i) => {
    const b = data?.routes?.[i];
    return {
      score: count(b?.score, 1e9),
      time: number(b?.time, 500),
      combo: count(b?.combo, 999),
      cranes: count(b?.cranes, 7),
      runs: count(b?.runs, 1e9),
    };
  });
  return { theme, routes };
}
export function recordRun(book, j) {
  const row = book.routes[j.village.theme];
  const first = row.runs === 0;
  const result = {
    first,
    score: j.score > row.score,
    fast: !row.time || j.time < row.time,
    previous: row.score,
    newCranes: j.cranes & ~row.cranes,
    reward: row.cranes !== 7 && (row.cranes | j.cranes) === 7,
  };
  row.score = Math.max(row.score, Math.round(j.score));
  row.time = result.fast ? j.time : row.time;
  row.combo = Math.max(row.combo, j.bestCombo);
  row.cranes |= j.cranes;
  row.runs++;
  return result;
}
export const distance = (n) => (n / 1000).toFixed(2) + ' km';
export const digits = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
