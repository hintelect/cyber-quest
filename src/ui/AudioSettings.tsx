import { play } from '../audio/sfx'
import { setAudio, useAudioSettings } from '../audio/settings'

const SLIDER_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])

export function SoundRow({
  label,
  on,
  volume,
  onToggle,
  onVolume,
}: {
  label: string
  on: boolean
  volume: number
  onToggle: () => void
  onVolume: (v: number) => void
}) {
  return (
    <div
      style={{
        borderRadius: '.9em',
        border: '.12em solid rgba(130,200,255,.4)',
        background: 'rgba(10,22,54,.6)',
        padding: '.6em 1em',
      }}
    >
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={onToggle}
        className="hud-btn hud-text"
        style={{
          width: '100%',
          minHeight: 44,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '.7em',
          cursor: 'pointer',
          background: 'transparent',
          border: 0,
          color: 'inherit',
          fontSize: '1.2em',
          fontWeight: 900,
          padding: 0,
        }}
      >
        <span>{label}</span>
        <span
          aria-hidden="true"
          style={{
            position: 'relative',
            flex: 'none',
            width: '3.4em',
            height: '1.8em',
            borderRadius: '.9em',
            background: on ? 'linear-gradient(#58e08a,#25b858)' : '#4a5878',
            transition: 'background .2s',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: '.2em',
              left: on ? '1.8em' : '.2em',
              width: '1.4em',
              height: '1.4em',
              borderRadius: '50%',
              background: '#fff',
              transition: 'left .2s',
            }}
          />
        </span>
      </button>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(volume * 100)}
        disabled={!on}
        aria-label={`${label}: сила на звука`}
        onChange={(e) => onVolume(Number(e.target.value) / 100)}
        onPointerUp={() => play('tap')}
        onKeyUp={(e) => {
          if (SLIDER_KEYS.has(e.key)) play('tap')
        }}
        style={{ width: '100%', height: 44, marginTop: '.5em', accentColor: '#58e08a', opacity: on ? 1 : 0.4 }}
      />
    </div>
  )
}

export function AudioSettingsRows() {
  const musicOn = useAudioSettings((s) => s.musicOn)
  const musicVolume = useAudioSettings((s) => s.musicVolume)
  const sfxOn = useAudioSettings((s) => s.sfxOn)
  const sfxVolume = useAudioSettings((s) => s.sfxVolume)
  return (
    <div className="flex flex-col gap-[0.8em]">
      <SoundRow
        label="Музика"
        on={musicOn}
        volume={musicVolume}
        onToggle={() => {
          setAudio({ musicOn: !musicOn })
          play('tap')
        }}
        onVolume={(v) => setAudio({ musicVolume: v })}
      />
      <SoundRow
        label="Звуци"
        on={sfxOn}
        volume={sfxVolume}
        onToggle={() => {
          if (sfxOn) {
            setAudio({ sfxOn: false })
          } else {
            setAudio({ sfxOn: true })
            play('tap')
          }
        }}
        onVolume={(v) => setAudio({ sfxVolume: v })}
      />
    </div>
  )
}
