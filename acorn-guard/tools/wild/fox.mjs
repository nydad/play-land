// A hand for 흉내쟁이 여우 (tools/wild/run.mjs). On a practice board most towers stand near the burrow: at=5 hat=12 brings the crowd past the fake.
import { alone, crowdOf } from './pre.mjs';
export const hand = {
  ignore: 'fox.bump.v:99',
  pre: A => ({ add: [alone('mimicFox', A, 9), crowdOf('ant', A)] }),
  // Finds it and runs into it; greedy lets it shoot the crowd he holds beside it until it is nearly bored.
  play(k, greedy) {
    const { s, sim, H } = k, f = s.wild?.fox?.[0];
    if (!f || f.state !== 'fake') return false;
    if (!greedy || f.left < 0.12) return k.go(f.x, f.z, k.dist(H, f) < 3);
    const r = k.road(f.pathId), d = k.near(r, f.x, f.z).at, off = k.at(r, d + 4);
    if (sim.hold?.on && sim.hold.n && sim.hold.left < 0.12) return k.go(off.x, off.z, true);
    return k.wait(k.at(r, d + 2.2));
  },
  abuse: () => false,
};
