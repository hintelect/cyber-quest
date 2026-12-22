import { create } from 'zustand'
import { resetScrolls } from './ui'

export const PROGRESS_KEY = 'cyberquest.progress.v1'
export const XP_PER_LEVEL = 300
export const MISSION_XP = 100
export const MISSION_COINS = 25
export const STAGE_COUNT = 6

export interface Progress {
  v: 1
  xp: number
  coins: number
  gems: number
  level: number
  stagesUnlocked: number[]
  stagesCompleted: number[]
  /** Missions by id: stage 1 = 1..3, see STAGE_MISSIONS. */
  missions: Record<number, boolean>
}

export function defaultProgress(): Progress {
  return {
    v: 1,
    xp: 0,
    coins: 0,
    gems: 0,
    level: 1,
    stagesUnlocked: [1],
    stagesCompleted: [],
    missions: Object.fromEntries(Array.from({ length: MISSION_COUNT }, (_, i) => [i + 1, false])),
  }
}

/**
 * Missions of each stage (explicit, ids are not contiguous per stage).
 * Mission 10 "Двойна защита" (2FA) was added later to stage 1 (owner request 2026-12-11).
 */
export const STAGE_MISSIONS: Record<number, number[]> = {
  1: [1, 2, 3, 10],
  2: [4, 5, 6],
  3: [7, 8, 9],
  4: [11, 12, 13],
  5: [14, 15, 16],
  6: [17, 18, 19],
}
export const MISSION_COUNT = 19
/** Stage a mission belongs to. */
export const stageOfMission = (id: number) =>
  Number(Object.keys(STAGE_MISSIONS).find((st) => STAGE_MISSIONS[Number(st)].includes(id)) ?? 0)
/** Mission ids of a stage. */
export const missionsOfStage = (stage: number) => STAGE_MISSIONS[stage] ?? []

export const levelForXP = (xp: number) => 1 + Math.floor(xp / XP_PER_LEVEL)

const num = (x: unknown, fb: number) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : fb)
const stageList = (x: unknown, fb: number[]) =>
  Array.isArray(x) ? [...new Set(x.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= STAGE_COUNT))] : fb

/** Safe parse: anything unexpected falls back to defaults. */
export function parseProgress(raw: string | null): Progress {
  const d = defaultProgress()
  if (!raw) return d
  try {
    const o = JSON.parse(raw)
    if (!o || typeof o !== 'object' || o.v !== 1) return d
    const m = o.missions && typeof o.missions === 'object' ? o.missions : {}
    const xp = num(o.xp, 0)
    const unlocked = stageList(o.stagesUnlocked, [1])
    if (!unlocked.includes(1)) unlocked.push(1)
    return {
      v: 1,
      xp,
      coins: num(o.coins, 0),
      gems: num(o.gems, 0),
      level: levelForXP(xp),
      stagesUnlocked: unlocked.sort((a, b) => a - b),
      stagesCompleted: stageList(o.stagesCompleted, []).sort((a, b) => a - b),
      missions: Object.fromEntries(Array.from({ length: MISSION_COUNT }, (_, i) => [i + 1, m[i + 1] === true])),
    }
  } catch {
    return d
  }
}

function load(): Progress {
  try {
    return parseProgress(localStorage.getItem(PROGRESS_KEY))
  } catch {
    return defaultProgress()
  }
}

/** Rewards patch for completing mission `id`; null when the id is unknown or already done (no double rewards). */
export function applyCompletion(s: Progress, id: number, perfect: boolean): Partial<Progress> | null {
  if (!(id in s.missions) || s.missions[id]) return null
  const missions = { ...s.missions, [id]: true }
  const xp = s.xp + MISSION_XP
  const next: Partial<Progress> = {
    missions,
    xp,
    level: levelForXP(xp),
    coins: s.coins + MISSION_COINS,
    gems: s.gems + (perfect ? 1 : 0),
  }
  const stage = stageOfMission(id)
  if (missionsOfStage(stage).every((m) => missions[m])) {
    next.stagesCompleted = [...new Set([...s.stagesCompleted, stage])].sort((a, b) => a - b)
    if (stage + 1 <= STAGE_COUNT) next.stagesUnlocked = [...new Set([...s.stagesUnlocked, stage + 1])].sort((a, b) => a - b)
  }
  return next
}

interface ProgressActions {
  addXP: (n: number) => void
  /** Returns true when rewards were granted (first completion only). */
  completeMission: (id: number, perfect: boolean) => boolean
  resetProgress: () => void
}

export const useProgress = create<Progress & ProgressActions>()((set, get) => ({
  ...load(),
  addXP: (n) => set((s) => ({ xp: s.xp + n, level: levelForXP(s.xp + n) })),
  completeMission: (id, perfect) => {
    const next = applyCompletion(get(), id, perfect)
    if (!next) return false
    set(next)
    return true
  },
  resetProgress: () => {
    set(defaultProgress())
    resetScrolls()
  },
}))

// persist (data fields only); skip the write when nothing changed
let lastWritten: string | null = null
useProgress.subscribe((s) => {
  const data: Progress = {
    v: 1,
    xp: s.xp,
    coins: s.coins,
    gems: s.gems,
    level: s.level,
    stagesUnlocked: s.stagesUnlocked,
    stagesCompleted: s.stagesCompleted,
    missions: s.missions,
  }
  const json = JSON.stringify(data)
  if (json === lastWritten) return
  try {
    localStorage.setItem(PROGRESS_KEY, json)
    lastWritten = json
  } catch {
    /* storage unavailable: keep playing in memory */
  }
})
