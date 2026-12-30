import { STEP } from './aero.js';
import { Flight } from './flight.js';
import { Cadence } from './session.js';
import { smooth } from '../math.js';

export const WARMUP_MS = 1200;
export const SAMPLE_MS = 8000;
const END_MS = WARMUP_MS + SAMPLE_MS;
const ENTRY_SECONDS = 17;
// Fractional rAF origins can turn an exact boundary into 9199.999999999998.
const EPS_MS = 1e-7;

// Run the full contact model through a dive, a pull-up and alternating banks.
// Controls depend on the 120 Hz physics tick, never on how fast a view draws.
function steer(flight, seconds) {
  const bank = 0.32 * Math.sin((seconds * Math.PI) / 2);
  const pull = smooth((seconds - 1.8) / 0.3);
  const level = smooth((3.4 - seconds) / 0.4);
  flight.update(STEP, bank, -0.76 * (1 - pull) + 0.75 * pull * level);
}

export class ViewCheck {
  constructor(world, options) {
    this.world = world;
    this.options = { ...options };
    this.clock = new Cadence(4096);
    this.rows = [];
  }

  start() {
    const flight = new Flight(this.world, this.options);
    this.flight = flight;
    flight.start();
    flight.update(ENTRY_SECONDS);
    flight.popEvents();
    this.first = this.rows.length === 0;
    this.startTime = null;
    this.previous = null;
    this.elapsedMs = 0;
    this.steps = 0;
    this.delivered = 0;
    this.complete = false;
    this.clock.reset();
    return flight;
  }

  tick(now, total) {
    if (this.complete) return true;
    if (!Number.isFinite(now)) return false;
    this.startTime ??= now;
    let elapsed = now - this.startTime;
    if (Math.abs(elapsed - WARMUP_MS) < EPS_MS) elapsed = WARMUP_MS;
    if (Math.abs(elapsed - END_MS) < EPS_MS) elapsed = END_MS;
    if (this.previous !== null && elapsed <= this.elapsedMs) return false;
    // Use the unclamped rAF timestamp. A stall must cost frames without
    // shortening the simulation or making one pass fly a different line.
    this.elapsedMs = Math.min(END_MS, elapsed);
    const target = Math.floor((this.elapsedMs + EPS_MS) / (1000 * STEP));
    for (; this.steps < target; this.steps++) steer(this.flight, this.steps * STEP);
    this.flight.popEvents();

    // Only one new image can be presented per animation tick, even when
    // several worker replies have arrived. Record the real interval between
    // observations, never fabricated timestamps at the sample boundaries.
    const delivered = this.previous !== null && total > this.previous;
    this.previous = total;
    if (delivered && elapsed >= WARMUP_MS && elapsed <= END_MS) {
      this.clock.sample(now);
      if (elapsed > WARMUP_MS) this.delivered++;
    }
    if (elapsed < END_MS) return false;

    // Count frames over the entire window. A stalled renderer at either
    // end would look fast if we divided only by the completed intervals.
    const hz = (this.delivered * 1000) / SAMPLE_MS;
    this.rows.push({ ...this.clock.summary(), first: this.first, hz });
    this.complete = true;
    return true;
  }
}
