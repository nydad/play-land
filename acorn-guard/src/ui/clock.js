// One clock for the HUD's periodic work (ui/index.js). It runs on UI time: `tick(dt)` moves it, and a job is due once its
// turn has come. A job is booked on a grid of `period` seconds shifted by `offset` (so the jobs land on different frames, also
// after a hitch), or some seconds ahead; `force` makes it due at the next look, and a job never booked is due at once.
// A stopwatch counts the time `tick` was told was running (the boss bar skips the frames a screen covers the field).
//   first: the turn each job takes when the clock starts or resets, watches: the stopwatch names.
export function makeClock(first={},watches=[]) {
  let now=0,at={...first};
  const watch=Object.fromEntries(watches.map(name=>[name,0]));
  return {
    tick(dt,running=true) {
      now+=dt;
      if(running) for(const name in watch) watch[name]+=dt;
    },
    due(name) {return now>=(at[name] ?? 0);},
    book(name,offset=0,period=.12) {at[name]=(Math.floor((now-offset)/period)+1)*period+offset;},
    ahead(name,seconds) {at[name]=now+seconds;},
    force(name) {at[name]=0;},
    // The seconds counted since the last lap.
    lap(name) {const seconds=watch[name];watch[name]=0;return seconds;},
    reset() {
      now=0;at={...first};
      for(const name in watch) watch[name]=0;
    },
  };
}
