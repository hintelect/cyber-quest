/** Scale a hex colour's brightness by k in sRGB space (clamped): k<1 darker, k>1 lighter, k=1 unchanged. */
export function tone(hex: string, k: number): string {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16)
  const ch = (v: number) => Math.round(Math.max(0, Math.min(255, v * k))).toString(16).padStart(2, '0')
  return '#' + ch((n >> 16) & 255) + ch((n >> 8) & 255) + ch(n & 255)
}
