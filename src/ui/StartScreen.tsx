import { useState } from 'react'
import { play } from '../audio/sfx'
import { colorsForSwitch, useProfile, type Gender } from '../state/profile'
import { HeroCustomizer, useHeroKeys } from './HeroPicker'
import { Btn } from './Modals'

function StartScreenInner() {
  const [sel, setSel] = useState<Gender>('boy')

  const pick = (gd: Gender) => {
    if (gd === sel) return
    play('tap')
    const { colors, setColors } = useProfile.getState()
    setColors(colorsForSwitch(colors, sel, gd))
    setSel(gd)
  }

  const start = () => {
    play('interact')
    // setGender from null re-runs colorsForSwitch against the boy defaults; re-apply what the kid saw.
    const { colors, setGender, setColors } = useProfile.getState()
    setGender(sel)
    setColors(colors)
  }

  useHeroKeys(sel, pick, start)

  return (
    <div
      className="hud pointer-events-auto fixed inset-0 z-[60] grid place-items-center overflow-hidden backdrop-blur-md"
      style={{ background: 'rgba(4,10,30,.6)', fontSize: 'clamp(10px, min(0.95vw, 1.75vh), 17px)' }}
    >
      <div className="anim-pop flex flex-col items-center" style={{ gap: '1em' }}>
        <div className="title-banner flex items-center" style={{ gap: '.5em', padding: '.3em 1em' }}>
          <img src="/assets/icons/shield.png" alt="" style={{ width: '2.9em', height: '2.9em' }} draggable={false} />
          <span className="title-gold" style={{ fontSize: '3em', lineHeight: 1.1 }}>
            Cyber Quest
          </span>
        </div>
        <div className="ribbon hud-text" style={{ marginTop: '-.9em', fontSize: '1.5em', fontWeight: 800, padding: '.55em 3.2em' }}>
          Избери своя герой!
        </div>
        <HeroCustomizer gender={sel} onPick={pick} onDoubleClick={start} />
        <div style={{ width: '16em' }}>
          <Btn autoFocus onClick={start}>
            Започни!
          </Btn>
        </div>
        <div style={{ fontSize: '.95em', color: '#cfe3ff' }}>← → избери · Enter започни</div>
      </div>
    </div>
  )
}

export default function StartScreen() {
  const needsHero = useProfile((s) => s.gender === null)
  return needsHero ? <StartScreenInner /> : null
}
