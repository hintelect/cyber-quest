/** Demo progress for the showcase tour. Pure: only uses progress.ts exports. */
import { applyCompletion, levelForXP, MISSION_COUNT, type Progress } from '../state/progress'

/** Missions the tour plays (M5 phishing, M7 privacy, M12 scams, M19 boss fight), in tour order. */
export const FEATURED = [5, 7, 12, 19] as const
export type Featured = (typeof FEATURED)[number]

const BASE_XP = 1100

function baseSeed(): Progress {
  const featured: readonly number[] = FEATURED
  return {
    v: 1,
    xp: BASE_XP,
    coins: 300,
    gems: 4,
    level: levelForXP(BASE_XP),
    stagesCompleted: [1, 5],
    stagesUnlocked: [1, 2, 6],
    missions: Object.fromEntries(Array.from({ length: MISSION_COUNT }, (_, i) => [i + 1, !featured.includes(i + 1)])),
  }
}

/** The base seed with the given featured missions completed (perfect runs), in order. */
export function demoProgress(done: readonly Featured[]): Progress {
  let p = baseSeed()
  for (const id of done) {
    const patch = applyCompletion(p, id, true)
    if (patch) p = { ...p, ...patch }
  }
  return p
}
