// Put a ghost through a second defender, then follow the line on foot.
// There is no resource to manage. A hit spoils the run, a miss spends it.
// The runner remains fully steerable and vulnerable on the way in.
const turns = {
  hero: {
    title: '쐐기타',
    color: '#ffdd64',
    // Slide through the front guard. The second pass is a line drive.
    dmg: 16,
    reach: 42,
    depth: 17,
    lunge: 339,
    lastLaunch: [464, 187],
    z1: 55,
  },
  jin: {
    title: '비상차기',
    color: '#6aeaff',
    // Pop them up with the knee, tap attack again for the air pursuit.
    dmg: 22,
    rise: true,
    reach: 39,
    depth: 16,
    lunge: 386,
    launch: [45, 334],
    hop: 29,
  },
  sori: {
    title: '회오리장단',
    color: '#ff9bdc',
    // Sweep both rows with two beats of the sash.
    dmg: 14,
    back: 51,
    reach: 60,
    depth: 32,
    lunge: 292,
    lastLaunch: [287, 212],
  },
  gangsoe: {
    title: '밀어메치기',
    color: '#ff9e48',
    // Shoulder out a heavy, even if its shield is still up.
    dmg: 40,
    reach: 44,
    depth: 21,
    lunge: 456,
    launch: [532, 232],
  },
}

export function battedRun(w, flyer, n) {
  if (
    !w.belt ||
    (w.room.opener && w.wave === 0) ||
    w.phase !== 'fight' ||
    w.arena ||
    n !== 1 ||
    w.player.dying
  )
    return
  const f = flyer.fly
  if (!f || f.relay || !(f.clean || f.returned || f.sweet || f.by === 'throw')) return
  const p = w.player
  if (p.relay?.until > w.time && w.time - p.relay.t < 0.22) return
  const color = turns[p.sheet].color
  p.relay = { t: w.time, until: w.time + 3.2, swing: f.swingFrame }
  w.belt.driveWave = w.wave
  w.run.count('hitRuns')
  w.addFx({ type: 'ring', x: p.x, y: p.y, z: 1, r: 25, flat: true, life: 0.26, color })
  w.sfx('ping', { pitch: 1.28 })
  if (w.comboT > 0) w.comboT = Math.max(w.comboT, 2.4 + w.b.comboTime)
}

// Up or down alone still walks. A run can round a bend before committing
// to either side. A planted tap, a jump or a dodge retains its own move.
export function onBase(w, p) {
  return !!(p.relay?.until > w.time && !(p.webUntil > w.time) && !p.dying)
}
// The direction and button must belong to the same new press.
// A buffered tap before the collision, a joystick still held after a
// neutral strike or a tap while carrying an item cannot steal a move.
export function followThrough(w, p) {
  return onBase(w, p) && !p.held && p.aimX && p.buf.a >= p.relay.t
}
export function runningAttack(w, p, a) {
  if (!(a.slide || a.knee) || !onBase(w, p)) return a
  p.relay = null
  const extra = turns[p.sheet]
  w.run.count('runSwings')
  w.sfx('rushhit')
  const smear = a.smear?.r ? { ...a.smear, r: a.smear.r + 10, th: a.smear.th + 1 } : a.smear
  return {
    ...a,
    ...extra,
    smear,
    smearColor: extra.color,
    hs: a.hs + 1,
    relay: true,
    breaks: true,
    fin: !extra.rise,
    rec: Math.max(9, a.rec - 4),
  }
}
