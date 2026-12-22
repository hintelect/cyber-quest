import { MODELS, type ModelKey } from '../game/models'
import { Bushes, Flowers, TreeSet } from '../game/props'
import { BannerPole, Houses } from '../game/structures'
import { FenceItems, GateWall } from '../game/stageKit'
import { PrivacyStation } from '../game/PrivacyStation'
import { PhDecor } from '../game/phProps'
import ScammerNpc from '../game/ScammerNpc'
import GamerNpc from '../game/GamerNpc'
import type { DecorItem } from '../data/phDecor'
import type { PrivacyStationDef } from '../data/stationDef'

const SAMPLE_STATION: PrivacyStationDef = {
  id: 7,
  x: 6,
  z: -8,
  ringR: 1.6,
  color: '#3ddc4a',
  name: 'Sample station',
  label: 'Sample station',
  signY: 3,
}

const DECOR_ROW: DecorItem[] = (Object.keys(MODELS) as ModelKey[])
  .filter((k) => k !== 'rogueHooded')
  .map((name, i) => ({ name, x: -9 + i * 1.8, z: 8 }))

/** Dev-only kit gallery (`?kit=1`): one of each kit piece, laid out around the origin. */
export default function KitPreview() {
  return (
    <>
      <TreeSet
        shadow
        trees={[
          { x: -8, z: -8, s: 1, kind: 'round' },
          { x: -5, z: -8, s: 1, kind: 'pine' },
        ]}
      />
      <Bushes items={[[-2, -8, 1]]} />
      <Flowers spots={[[0, -8]]} />
      <Houses specs={[{ x: -8, z: -14, rotY: 0, scale: 1, variant: 0 }]} />
      <group position={[10, 0, -14]}>
        <BannerPole />
      </group>
      <group position={[0, 0, -16]}>
        <GateWall />
      </group>
      <FenceItems items={[{ x: 4, z: -4 }, { x: 6, z: -4 }]} />
      <PrivacyStation def={SAMPLE_STATION} onInteract={() => console.info('[kit] station', SAMPLE_STATION.name)} />
      <PhDecor items={DECOR_ROW} />
      <ScammerNpc pos={{ x: 4, z: 2 }} lookAt={{ x: 0, z: 8 }} />
      <GamerNpc pos={{ x: -4, z: 2 }} lookAt={{ x: 0, z: 8 }} />
    </>
  )
}
