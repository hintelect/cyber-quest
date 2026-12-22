/** Returns `elapsed` while time moves forward; after a reset to ~0 continues from `last` by at most one step. */
export function keepElapsed(last: number, elapsed: number, step?: number): number
