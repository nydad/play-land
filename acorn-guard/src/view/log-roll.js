// Keep a log on screen long enough to read its direction even when an entire short roll
// falls between two presented frames. Normal rolls follow the simulation's road distance. 3.2.3: the burning log rolls either way along its
// road (event.dir: -1 toward the burrow, +1 toward the barn), so every comparison below is made in the direction of the roll.
export class LogRollPlayback {
  rolls=new Map();
  constructor(rumble) { this.rumble=rumble; }

  start(event) {
    this.rolls.set(event.id,{...event,dir:event.dir??-1,start:event.d,first:true,landed:false,contacts:[]});
  }

  end(event) {
    const log=this.rolls.get(event.id);
    if (log) log.end=event.d;
  }

  queue(event) {
    const log=this.rolls.get(event.logId);
    if (log) log.contacts.push(event);
    return !!log;
  }

  frame(live,dt,place,finish,impact=()=>{}) {
    if (!this.rolls.size) { this.rumble?.(null); return live; }
    const visible=[];
    for (const log of this.rolls.values()) {
      const current=live.find(row=>row.id===log.id);
      if (!current && log.landed) {
        finish(log); this.rolls.delete(log.id); continue;
      }
      const sign=-log.dir;
      if (!log.first) {
        const step=Math.abs(log.start-log.end)*Math.min(dt/0.32,0.25);
        log.d=log.dir<0 ? Math.max(current?.d??log.end,log.d-step) : Math.min(current?.d??log.end,log.d+step);
      }
      log.first=false;
      if ((log.d-log.end)*sign<=1e-9) log.d=log.end;
      place(log);
      while (log.contacts.length && (log.d-log.contacts[0].contactD)*sign<=1e-9) impact(log.contacts.shift());
      log.landed=(log.d-log.end)*sign<=1e-9;
      visible.push(log);
    }
    this.rumble?.(dt>0 ? visible.find(log=>!log.landed)??null : null);
    return visible;
  }
}
