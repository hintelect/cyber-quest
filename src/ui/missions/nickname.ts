export const NICKNAME_KEY = 'cyberquest.nickname'

/** Made-up names only, never a real name. */
export const NICKNAMES = ['СинДракон77', 'ЗвезденЩит', 'КиберСова', 'ЛуненРицар', 'СребренаСтрела', 'ПикселенЛис', 'ГромовенВълк', 'ТихаЛуна42'] as const

/** The stored nickname, only when it is one of NICKNAMES. */
export function readNickname(): string | null {
  try {
    const v = localStorage.getItem(NICKNAME_KEY)
    return v !== null && (NICKNAMES as readonly string[]).includes(v) ? v : null
  } catch {
    return null
  }
}

export function saveNickname(n: string): void {
  try {
    localStorage.setItem(NICKNAME_KEY, n)
  } catch {
    /* storage unavailable: the choice still shows for this visit */
  }
}
