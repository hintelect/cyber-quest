import { create } from 'zustand'

export const AUDIO_KEY = 'cyberquest.audio.v1'

export interface AudioSettings {
  musicOn: boolean
  musicVolume: number
  sfxOn: boolean
  sfxVolume: number
}

export const AUDIO_DEFAULTS: AudioSettings = { musicOn: true, musicVolume: 0.7, sfxOn: true, sfxVolume: 0.7 }

const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback)

const volume = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback

function sanitize(p: Partial<Record<keyof AudioSettings, unknown>>, base: AudioSettings): AudioSettings {
  return {
    musicOn: bool(p.musicOn, base.musicOn),
    musicVolume: volume(p.musicVolume, base.musicVolume),
    sfxOn: bool(p.sfxOn, base.sfxOn),
    sfxVolume: volume(p.sfxVolume, base.sfxVolume),
  }
}

export function parseAudioSettings(raw: string | null): AudioSettings {
  if (!raw) return { ...AUDIO_DEFAULTS }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return { ...AUDIO_DEFAULTS }
    return sanitize(parsed as Partial<Record<keyof AudioSettings, unknown>>, AUDIO_DEFAULTS)
  } catch {
    return { ...AUDIO_DEFAULTS }
  }
}

function load(): AudioSettings {
  try {
    return parseAudioSettings(localStorage.getItem(AUDIO_KEY))
  } catch {
    return { ...AUDIO_DEFAULTS }
  }
}

export const useAudioSettings = create<AudioSettings>()(() => load())

let lastWritten: string | null = null

useAudioSettings.subscribe((s) => {
  const str = JSON.stringify({
    musicOn: s.musicOn,
    musicVolume: s.musicVolume,
    sfxOn: s.sfxOn,
    sfxVolume: s.sfxVolume,
  })
  if (str === lastWritten) return
  try {
    localStorage.setItem(AUDIO_KEY, str)
    lastWritten = str
  } catch {
    /* storage unavailable: settings live in memory only */
  }
})

export function setAudio(patch: Partial<AudioSettings>): void {
  useAudioSettings.setState(sanitize(patch, useAudioSettings.getState()))
}
