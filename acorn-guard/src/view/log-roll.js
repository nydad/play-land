// Keep a log on screen long enough to read its direction even when an entire short roll
// falls between two presented frames. Normal rolls follow the simulation's road distance.
export class LogRollPlayback {
  rolls=new Map();

  start(event) {
    this.rolls.set(event.id,{...event,first:true,landed:false});
  }

  frame(live,dt,place,finish) {
    if (!this.rolls.size) return live;
    const visible=[];
    for (const log of this.rolls.values()) {
      const current=live.find(row=>row.id===log.id);
      if (!current && log.landed) {
        finish(log); this.rolls.delete(log.id); continue;
      }
      if (!log.first) {
        const step=log.length*Math.min(dt/0.32,0.25);
        log.d=Math.max(current?.d??log.end,log.d-step);
      }
      log.first=false;
      place(log);
      log.landed=log.d<=log.end;
      visible.push(log);
    }
    return visible;
  }
}
