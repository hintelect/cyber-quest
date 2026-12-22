import { Suspense, useEffect, useRef, useState } from 'react'
import './missions.css'
import { closeMission, useUI, type MissionId } from '../../state/ui'
import { missionsOfStage, stageOfMission, useProgress } from '../../state/progress'
import { watchMissionFeedback } from '../../audio/missionFeedback'
import { certificateBody, certificateLoader, missionBody } from './registry'
import { MissionHeader, ResultScreen, type MissionResult } from './shared'

/** Heading of every mission (04 §8.1); used by the "not built yet" panel. */
const MISSION_HEADS: Record<MissionId, { img: string; title: string; sub: string }> = {
  1: { img: 'locked', title: 'Мисия 1: Слабата парола', sub: 'Слаба или силна е тази парола?' },
  2: { img: 'shield', title: 'Мисия 2: Създай защитата', sub: 'Събери блокчетата в силна парола!' },
  3: { img: 'envelope', title: 'Мисия 3: Тайната на акаунта', sub: 'Не споделяй паролата си! Избери бързо.' },
  4: { img: 'warning', title: 'Мисия 4: Открий измамното съобщение', sub: 'Истинско или измама? Виж кой праща и какво иска!' },
  5: { img: 'envelope', title: 'Мисия 5: Пощенската кутия', sub: 'Отвори истинските, изтрий измамите!' },
  6: { img: 'shield', title: 'Мисия 6: Непознат в чата', sub: 'Как ще отговориш на непознат?' },
  7: { img: 'locked', title: 'Мисия 7: Кое е лично?', sub: 'Какво можеш да споделиш и какво е тайна?' },
  8: { img: 'shield', title: 'Мисия 8: Безопасният профил', sub: 'Направи си профил за игра, който пази тайните ти.' },
  9: { img: 'world_map', title: 'Мисия 9: Снимката издава', sub: 'Намери всичко, което издава къде живееш и учиш.' },
  10: { img: 'locked', title: 'Мисия 4: Двойна защита', sub: 'Паролата е първата ключалка, а кодът — втората.' },
  11: { img: 'warning', title: 'Мисия 1: Изскачащите прозорци', sub: 'Затвори всеки прозорец с истинския малък бутон.' },
  12: { img: 'shield', title: 'Мисия 2: Търговецът', sub: 'Честна размяна или капан? Помисли, преди да отговориш.' },
  13: { img: 'world_map', title: 'Мисия 3: Истинският сайт', sub: 'Сайтове, имейли и съобщения — открий разликата!' },
  14: { img: 'world_map', title: 'Мисия 1: Компасът на търсенето', sub: 'Търси умно и избирай надеждни източници.' },
  15: { img: 'shield', title: 'Мисия 2: Спасителят', sub: 'Ако нещо в мрежата те притесни, знаеш какво да правиш.' },
  16: { img: 'check_mark_button', title: 'Мисия 3: Истина или измислица?', sub: 'Новина ли е, или е измислица? Провери, преди да повярваш.' },
  17: { img: 'locked', title: 'Мисия 1: Портата с паролата', sub: 'Бързи въпроси за пароли и кодове — имаш 15 секунди за всеки.' },
  18: { img: 'world_map', title: 'Мисия 2: Лабиринтът на измамите', sub: 'Съобщения, сайтове и размени — кое е истинско?' },
  19: { img: 'shield', title: 'Мисия 3: Битката с Глич', sub: 'Избери щит срещу всяка атака — роботът е на твоя страна!' },
}

/** Tiny fallback while a mission chunk downloads. */
const PanelFallback = () => (
  <div className="hud-text py-[2.5em] text-center text-[1.4em] font-extrabold text-white" role="status">
    Зареждане…
  </div>
)

function ComingSoon({ id }: { id: MissionId }) {
  const h = MISSION_HEADS[id]
  return (
    <>
      <MissionHeader img={h.img} title={h.title} sub={h.sub} />
      <div className="mx-note">Тази мисия идва скоро.</div>
      <div className="mx-actions" style={{ justifyContent: 'center' }}>
        <button type="button" className="mx-btn mx-btn-small" onClick={closeMission}>
          Затвори
        </button>
      </div>
    </>
  )
}

function Panel({ id }: { id: MissionId }) {
  const [result, setResult] = useState<MissionResult | null>(null)
  const [cert, setCert] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const finished = useRef(false)

  useEffect(() => (rootRef.current ? watchMissionFeedback(rootRef.current) : undefined), [])

  const onFinish = (perfect: boolean) => {
    if (finished.current) return
    finished.current = true
    const stage = stageOfMission(id)
    // A stage that was already completed (older saves) gets no celebration.
    const stageWasDone = useProgress.getState().stagesCompleted.includes(stage)
    const first = useProgress.getState().completeMission(id, perfect)
    const missions = useProgress.getState().missions
    const allDone = first && !stageWasDone && missionsOfStage(stage).every((m) => missions[m])
    setResult({ perfect, first, allDone, stage })
  }

  const Cert = cert ? certificateBody() : null
  const Body = missionBody(id)
  let content
  if (Cert) content = <Cert onClose={closeMission} />
  else if (result) content = <ResultScreen result={result} onCertificate={id === 19 && certificateLoader !== null ? () => setCert(true) : undefined} />
  else if (Body) content = <Body onFinish={onFinish} />
  else content = <ComingSoon id={id} />

  return (
    <div className="mx-root" role="dialog" aria-modal="true" aria-label="Мисия" ref={rootRef}>
      <Suspense fallback={<PanelFallback />}>{content}</Suspense>
    </div>
  )
}

function isEditable(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false
  return t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable
}

export default function MissionHost() {
  const active = useUI((s) => s.activeMission)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (useUI.getState().activeMission === null) return
      const plainX = e.code === 'KeyX' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !e.repeat && !isEditable(e.target)
      if (e.code === 'Escape' || plainX) {
        e.preventDefault()
        closeMission()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (active === null) return null
  return (
    <div className="mx-backdrop">
      <Panel key={active} id={active} />
    </div>
  )
}
