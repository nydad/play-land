// Keep a burst slot until both its ring and its moving stars have expired.
export function transformCue(fx,x,z,calm,clock,expires) {
  if (calm) {
    fx.transient('marker',x,0.08,z,1.1,0xb4ef83,0.45,0.78);
    return;
  }
  const slot=expires.findIndex(end=>end<=clock);
  if (slot<0) return;
  expires[slot]=clock+0.65;
  fx.ring(x,z,1.4,0xb4ef83,0.65);
  fx.sparkles(x,0.8,z,6,1.4,false,0.6);
}
