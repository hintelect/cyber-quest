import { ZZFX } from 'zzfx';

// One AudioContext shared by SFX (ZzFX) and music.
export const ctx: AudioContext = ZZFX.audioContext;
ZZFX.volume = 1;

let unlocked = false;

export function isUnlocked(): boolean {
  return unlocked;
}

export function markUnlocked(): void {
  unlocked = true;
}

// Not gated on ctx.state === 'running': resume() is async, so the sound of the
// unlocking gesture would be lost. Sounds are scheduled while resuming;
// document.hidden stops them piling up while suspended.
export function canPlay(): boolean {
  return unlocked && ctx.state !== 'closed' && !document.hidden;
}
