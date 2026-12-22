export type PrivacyStationId = 7 | 8 | 9 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19

export interface PrivacyStationDef {
  id: PrivacyStationId
  /** number shown on the sign (defaults to the id) */
  num?: number
  signScale?: number
  /** centre of the glowing ground ring (= interaction point) */
  x: number
  z: number
  ringR: number
  color: string
  name: string
  label: string
  signY: number
  /** world position of the floating sign (default to the ring centre) */
  signX?: number
  signZ?: number
}

/** World position of the local offset (dx, dz) of an object placed at (x, z) with rotation rotY. */
export const toWorld = (x: number, z: number, rotY: number, dx: number, dz: number) => ({
  x: x + dx * Math.cos(rotY) + dz * Math.sin(rotY),
  z: z - dx * Math.sin(rotY) + dz * Math.cos(rotY),
})
