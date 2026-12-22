import { memo, useLayoutEffect, useMemo, useRef } from 'react'
import { createIntroClock } from '../../state/introClock.mjs'
import { T, ramp, type Frame, type Metrics } from '../../state/introTimeline.mjs'
import { ActorsFront, Actors } from './Actors'
import { CreditBackdrop, CreditText, CreditVortex, CreditWhoosh } from './Credit'
import { CreditPieces } from './CreditPieces'
import { IntroBusContext, type IntroBus } from './frameBus'
import { Hero } from './Hero'
import { Banner, ProgressBar, ProgressLabel } from './Hud'
import { WorldBack } from './World'

export type ScriptPhase = 'finale' | 'credit' | 'end'

interface SceneBus extends IntroBus {
  emit(f: Frame): void
}

/** The startup intro: DOM of the approved scene, driven by ONE clock; frames write transforms/opacity through refs. */
function IntroSceneImpl(p: { reduced: boolean; onPhase: (ph: ScriptPhase) => void }) {
  const root = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const shake = useRef<HTMLDivElement>(null)
  const credit = useRef<HTMLDivElement>(null)
  const onPhase = useRef(p.onPhase)
  onPhase.current = p.onPhase
  const bus = useMemo<SceneBus>(() => {
    const subs = new Set<(f: Frame) => void>()
    return {
      eye: { current: null },
      subscribe(fn) {
        subs.add(fn)
        return () => subs.delete(fn)
      },
      emit: (f) => subs.forEach((fn) => fn(f)),
    }
  }, [])

  useLayoutEffect(() => {
    const r = root.current as HTMLDivElement
    const sc = scene.current as HTMLDivElement
    let m: Metrics = { cw: 1, ch: 1, view: 100, u: 10, sceneLeft: 0, sceneTop: 0, sceneH: 1 }
    const remeasure = () => {
      const rr = r.getBoundingClientRect()
      const sr = sc.getBoundingClientRect()
      const view = parseFloat(getComputedStyle(sc).getPropertyValue('--view')) || 100
      m = {
        cw: r.clientWidth || m.cw,
        ch: r.clientHeight || m.ch,
        view,
        u: sc.clientWidth / view || m.u,
        sceneLeft: sr.left - rr.left + sc.clientLeft,
        sceneTop: sr.top - rr.top + sc.clientTop,
        sceneH: sc.clientHeight,
      }
    }
    remeasure()
    const clock = createIntroClock({ reduced: p.reduced, measure: () => m, onPhase: (ph) => onPhase.current(ph) })
    const offBus = clock.subscribe(bus.emit)
    const attrs: Record<string, string> = {}
    const setAttr = (k: string, v: string) => {
      if (attrs[k] === v) return
      attrs[k] = v
      r.setAttribute(k, v)
    }
    const offOwn = clock.subscribe((F) => {
      setAttr('data-phase', F.phase)
      setAttr('data-stage', String(F.stage + 1))
      setAttr('data-scene', F.scene)
      setAttr('data-reduced', String(F.reduced))
      const sh = shake.current as HTMLDivElement
      sh.style.transform = F.shake.x || F.shake.y ? `translate3d(${(F.shake.x * F.u).toFixed(2)}px,${(F.shake.y * F.u).toFixed(2)}px,0)` : ''
      const cl = credit.current as HTMLDivElement
      const on = F.t >= T.WHOOSH
      cl.style.visibility = on ? 'visible' : 'hidden'
      if (F.reduced) {
        cl.style.clipPath = ''
        cl.style.opacity = String(ramp(F.t, T.WHOOSH, T.SCENE))
      } else {
        cl.style.opacity = ''
        // documented exception: the 0.35 s iris is a clip-path, kept for fidelity
        cl.style.clipPath = !on || F.t >= T.SCENE ? '' : `circle(${F.credit.iris.toFixed(2)}px at ${F.credit.whoosh.x.toFixed(2)}px ${F.credit.whoosh.y.toFixed(2)}px)`
      }
    })
    const redo = () => {
      remeasure()
      clock.redraw()
    }
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(redo)
    ro?.observe(r)
    ro?.observe(sc)
    let live = true
    void document.fonts?.ready.then(() => live && redo())
    clock.start()
    return () => {
      live = false
      ro?.disconnect()
      offBus()
      offOwn()
      clock.stop()
    }
    // the scene plays once per mount; reduced motion is read at mount and never restarts it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <IntroBusContext.Provider value={bus}>
      <div ref={root} className="cq" data-phase="run" data-reduced={String(p.reduced)} data-stage="1" data-scene="game">
        <div className="cq-stage">
          <header className="cq-top">
            <Banner />
          </header>
          <div className="cq-mid" aria-hidden="true">
            <div ref={scene} className="cq-scene">
              <div ref={shake} className="cq-shake">
                <div className="cq-sky">
                  <i className="s1" />
                  <i className="s2" />
                  <i className="s3" />
                  <i className="s4" />
                  <i className="s5" />
                </div>
                <div className="cq-world">
                  <WorldBack />
                  <Actors />
                  <Hero />
                  <ActorsFront />
                </div>
              </div>
            </div>
          </div>
          <footer className="cq-bottom">
            <div className="cq-hud">
              <ProgressBar />
              <ProgressLabel />
            </div>
          </footer>
        </div>
        <div ref={credit} className="cq-credit">
          <CreditBackdrop />
          <CreditVortex />
          <CreditPieces />
          <CreditText />
        </div>
        <div className="cq-whoosh" aria-hidden="true">
          <CreditWhoosh />
        </div>
      </div>
    </IntroBusContext.Provider>
  )
}

export default memo(IntroSceneImpl)
