import { create } from 'zustand'

export const PROFILE_KEY = 'cyberquest.profile.v1'

export type Gender = 'boy' | 'girl'

export interface HeroColors {
  hoodie: string
  hair: string
  skin: string
  shoes: string
}

export const DEFAULT_COLORS: Record<Gender, HeroColors> = {
  boy: { hoodie: '#2f6bff', hair: '#6b3b1c', skin: '#f2b98f', shoes: '#1f4fe0' },
  girl: { hoodie: '#7c4dff', hair: '#94622f', skin: '#f2b98f', shoes: '#7c4dff' },
}

export const SWATCHES: Record<keyof HeroColors, string[]> = {
  hoodie: ['#2f6bff', '#7c4dff', '#ff5fa2', '#ef4444', '#ff8a1f', '#ffc83d', '#22c55e', '#14b8a6'],
  hair: ['#4a2a14', '#6b3b1c', '#94622f', '#e0b552', '#1d1a1f', '#c2501c', '#8b5cf6'],
  skin: ['#fbd9bd', '#f2b98f', '#d99a6c', '#a86b43', '#6e4228'],
  shoes: ['#1f4fe0', '#7c4dff', '#ef4444', '#ff8a1f', '#22c55e', '#2d3138', '#ff5fa2'],
}

const HEX = /^#[0-9a-f]{6}$/i
const sameColors = (a: HeroColors, b: HeroColors) => a.hoodie === b.hoodie && a.hair === b.hair && a.skin === b.skin && a.shoes === b.shoes

interface ProfileState {
  gender: Gender | null
  colors: HeroColors
  setGender: (g: Gender) => void
  setColor: (k: keyof HeroColors, v: string) => void
  setColors: (c: HeroColors) => void
}

function load(): { gender: Gender | null; colors: HeroColors } {
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    if (raw) {
      const v = JSON.parse(raw) as { gender?: unknown; colors?: Partial<Record<keyof HeroColors, unknown>> }
      const gender = v.gender === 'boy' || v.gender === 'girl' ? v.gender : null
      const def = DEFAULT_COLORS[gender ?? 'boy']
      const pick = (k: keyof HeroColors) => (typeof v.colors?.[k] === 'string' && HEX.test(v.colors[k] as string) ? (v.colors[k] as string) : def[k])
      return { gender, colors: { hoodie: pick('hoodie'), hair: pick('hair'), skin: pick('skin'), shoes: pick('shoes') } }
    }
  } catch {
    /* ignore */
  }
  return { gender: null, colors: DEFAULT_COLORS.boy }
}

function save(gender: Gender | null, colors: HeroColors) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ gender, colors }))
  } catch {
    /* storage unavailable: the choice just doesn't persist */
  }
}

/** Colours after switching hero type: untouched defaults follow the new type, customised ones stay. */
export function colorsForSwitch(colors: HeroColors, from: Gender | null, to: Gender): HeroColors {
  return sameColors(colors, DEFAULT_COLORS[from ?? 'boy']) ? DEFAULT_COLORS[to] : colors
}

export const useProfile = create<ProfileState>()((set, get) => ({
  ...load(),
  setGender: (gender) => {
    const colors = colorsForSwitch(get().colors, get().gender, gender)
    save(gender, colors)
    set({ gender, colors })
  },
  setColor: (k, v) => {
    const colors = { ...get().colors, [k]: v }
    save(get().gender, colors)
    set({ colors })
  },
  setColors: (colors) => {
    save(get().gender, colors)
    set({ colors })
  },
}))

/** Gendered text (non-hook): masculine `m` for a boy (or no choice yet), feminine `f` for a girl. */
export const g = (m: string, f: string) => (useProfile.getState().gender === 'girl' ? f : m)

const gBoy = (m: string, _f: string) => m
const gGirl = (_m: string, f: string) => f

/** Hook version: returns a stable `g`-like function for the current gender, so the component re-renders on switch. */
export function useG() {
  return useProfile((s) => s.gender === 'girl') ? gGirl : gBoy
}
