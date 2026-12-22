// R3F's setFrameloop() resets clock.elapsedTime to 0 on every change (pause and resume). Anything that stores
// absolute times (blink schedules, firework slots) would stall. Keep the clock monotonic across the reset.
export function keepElapsed(last, elapsed, step) {
  if (elapsed >= last) return elapsed
  return last + Math.min(elapsed, step ?? 1 / 60)
}
