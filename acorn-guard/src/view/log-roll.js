// Keep a log on screen long enough to read its direction even when an entire short roll
// falls between two presented frames. Normal rolls follow the simulation's road distance. 3.2.3: the burning log rolls either way along its
// road (event.dir: -1 toward the burrow, +1 toward the barn), so every comparison below is made in the direction of the roll.
// 3.6.0 손맛 한 방: a thrown log (held) is still in the air for FEEL.throwFlight s (view/hand-feel.js): it is not placed, shown or heard until
// release(id), when it lands at the spot and rolls on from there (the crushes the sim made meanwhile come with the landing and queue here). A fall
// the log made (a 'kill' by 'log', which names no log and no spot) waits behind its own crush while that is still queued (follow), so the animal
// pops as the log reaches it, not before.
export class LogRollPlayback {
  rolls=new Map();
  constructor(rumble) { this.rumble=rumble; }

  start(event,held=false) {
    this.rolls.set(event.id,{...event,dir:event.dir??-1,start:event.d,first:true,landed:false,held,contacts:[],at:event.d});
  }

  release(id) {
    const log=this.rolls.get(id);
    if (log) log.held=false;
  }

  end(event) {
    const log=this.rolls.get(event.id);
    if (!log) return;
    if (log.back==='due') log.home=event.d; else log.end=event.d;
  }

  queue(event) {
    const log=this.rolls.get(event.logId);
    if (log) log.contacts.push(event);
    return !!log;
  }

  // Queues a fall right behind the crush of the same body still waiting in a log's queue; false when none waits (it plays now).
  follow(event) {
    for (const log of this.rolls.values()) {
      const list=log.contacts;
      let at=-1;
      for (let i=list.length-1;i>=0;i--) if (list[i].id===event.id && list[i].contactD!==undefined) { at=i; break; }
      if (at<0) continue;
      list.push(event);
      for (let i=list.length-1;i>at+1;i--) list[i]=list[i-1];
      list[at+1]=event;
      return true;
    }
    return false;
  }

  frame(live,dt,place,finish,impact=()=>{}) {
    if (!this.rolls.size) { this.rumble?.(null); return live; }
    const visible=[];
    for (const log of this.rolls.values()) {
      if (log.held) continue;
      const current=live.find(row=>row.id===log.id);
      if (!current && log.landed && log.back!=='due') {
        finish(log); this.rolls.delete(log.id); continue;
      }
      // 5.2.0 되도는 통나무: the sim turns the log round at the end of its roll. Its picture finishes the way there first, then rolls back.
      if (!log.back && current?.dir!==undefined && current.dir!==log.dir) log.back='due';
      if (log.back==='due' && log.landed) {
        log.back='turned'; log.dir=-log.dir; log.landed=false; [log.start,log.end]=[log.end,log.home??log.start];
      }
      const sign=-log.dir;
      if (!log.first) {
        const step=Math.abs(log.start-log.end)*Math.min(dt/0.32,0.25);
        const to=log.back==='due' ? log.end : current?.d??log.end;
        log.d=log.dir<0 ? Math.max(to,log.d-step) : Math.min(to,log.d+step);
      }
      log.first=false;
      if ((log.d-log.end)*sign<=1e-9) log.d=log.end;
      place(log);
      // A queued fall has no spot of its own: it goes with the crush before it (log.at, the last spot passed).
      while (log.contacts.length && (log.d-(log.contacts[0].contactD??log.at))*sign<=1e-9) {
        const contact=log.contacts.shift();
        if (contact.contactD!==undefined) log.at=contact.contactD;
        impact(contact);
      }
      log.landed=(log.d-log.end)*sign<=1e-9;
      visible.push(log);
    }
    this.rumble?.(dt>0 ? visible.find(log=>!log.landed)??null : null);
    return visible;
  }
}
