import { create } from 'zustand'

export const DEMO_KEY = 'cyberquest.demo.v1'

interface DemoState {
  /** demo switch: every stage reads as open; saved progress is never touched */
  demoUnlock: boolean
  setDemoUnlock: (v: boolean) => void
  toggleDemoUnlock: () => void
}

function load(): boolean {
  try {
    return localStorage.getItem(DEMO_KEY) === '1'
  } catch {
    return false
  }
}

function save(v: boolean) {
  try {
    localStorage.setItem(DEMO_KEY, v ? '1' : '0')
  } catch {
    /* storage unavailable: the switch just doesn't persist */
  }
}

export const useDemo = create<DemoState>()((set, get) => ({
  demoUnlock: load(),
  setDemoUnlock: (demoUnlock) => {
    save(demoUnlock)
    set({ demoUnlock })
  },
  toggleDemoUnlock: () => get().setDemoUnlock(!get().demoUnlock),
}))
