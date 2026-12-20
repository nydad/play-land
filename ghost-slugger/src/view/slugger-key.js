function rideKey(p) {
  const base = p.sheet === 'hero' || p.sheet === 'sori' ? 4 : p.sheet === 'gangsoe' ? 12 : 8
  const frame =
    p.st === 'atk'
      ? p.t * 60 < p.atk?.start
        ? 2
        : 3
      : p.st === 'charge'
        ? 2
        : p.st === 'dodge' ||
            p.st === 'airatk' ||
            p.st === 'airswing' ||
            p.st === 'special' ||
            p.st === 'desp'
          ? 3
          : p.st === 'jump' || Math.floor(p.ride.step) % 2
            ? 1
            : 0
  return (p.throwBase >= 8 ? 'motion:' : 'haetae:') + (base + frame)
}
export function playerKey(p) {
  if (p.ride) return rideKey(p)
  if (typeof p.frame !== 'string') return p.sheet + ':' + p.frame
  const frame = +p.frame.slice(1)
  const second = p.throwBase >= 8
  const offset = p.sheet === 'hero' || p.sheet === 'sori' ? 0 : 8
  if (p.frame[0] === 'W') return (second ? 'weave2:' : 'weave:') + (offset + frame)
  if (p.frame[0] === 'R') return (second ? 'rally2:' : 'rally:') + (offset + frame)
  if (p.frame[0] === 'Y') return (second ? 'climb2:' : 'climb:') + frame
  if (p.frame[0] === 'T') return second ? 'motion:' + (offset + frame) : 'throws:' + (p.throwBase + frame)
  const id = second ? p.sheet : p.sheet === 'hero' ? 'danbi' : 'taejin'
  return id + (p.frame[0] === 'K' ? '_tech:' : '_brawl:') + frame
}
