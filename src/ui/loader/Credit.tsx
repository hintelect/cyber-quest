import { useContext, useLayoutEffect, useRef } from 'react'
import { clamp, eyeFromRects, type Credit as CreditFrame } from '../../state/introTimeline.mjs'
import { STRINGS } from '../../state/startup.mjs'
import { IntroBusContext, useIntroFrame } from './frameBus'
import { Section, type Setup } from './Section'

const NS = 'http://www.w3.org/2000/svg'
const q = <E extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as E
const rad = (d: number) => (d * Math.PI) / 180

const backdrop: Setup = (root) => {
  const glow = q(root, '#credit-backdrop-glow')
  return {
    draw: (F) => {
      const c = F.credit
      glow.style.opacity = String(0.4 + 0.6 * c.glow)
      glow.style.transform = `scale(${1 + 0.08 * c.vortex.pulse * c.vortex.o})`
    },
  }
}

export function CreditBackdrop() {
  return <Section id="credit-backdrop" setup={backdrop} />
}

/** The vortex belongs on the credit text: its eye is the measured centre of the text line. */
export function CreditVortex() {
  const bus = useContext(IntroBusContext)
  const setup: Setup = (root) => {
    const svg = q<SVGSVGElement>(root, '#credit-vortex-svg')
    const glow = q(root, '#credit-vortex-glow')
    const flash = q(root, '#credit-vortex-flash')
    const halo = q(root, '#credit-vortex-halo')
    const arcs = [
      { el: q(root, '#credit-vortex-a'), f: 1, s: 1 },
      { el: q(root, '#credit-vortex-b'), f: 0.82, s: 1.3 },
      { el: q(root, '#credit-vortex-c'), f: 0.64, s: 1.7 },
    ]
    const layer = q(root, '#credit-vortex-sparks')
    const sparks = Array.from({ length: 10 }, (_, i) => {
      const color = i % 2 === 0 ? 'var(--gold-1)' : 'var(--blue-1)'
      const trail = document.createElementNS(NS, 'path')
      trail.setAttribute('class', 'cv-trail')
      trail.setAttribute('fill', color)
      const star = document.createElementNS(NS, 'path')
      star.setAttribute('class', 'cv-spark')
      star.setAttribute('fill', color)
      star.setAttribute('d', 'M0 -1 C0.12 -0.3 0.3 -0.12 1 0 C0.3 0.12 0.12 0.3 0 1 C-0.12 0.3 -0.3 0.12 -1 0 C-0.3 -0.12 -0.12 -0.3 0 -1Z')
      layer.appendChild(trail)
      layer.appendChild(star)
      return { trail, star, a: i * 36 + (i % 3) * 7, rf: 0.6 + 0.5 * ((i * 0.37) % 1), rate: 1.0 + 0.6 * ((i * 0.23) % 1), size: 1.5 + 1.0 * ((i * 0.51) % 1) }
    })
    let placed = ''
    return {
      draw: (F) => {
        const C = F.credit
        const eye = bus?.eye.current ?? { x: C.hw * C.cu, y: C.hh * C.cu }
        const pos = `${eye.x.toFixed(2)}px|${eye.y.toFixed(2)}px`
        if (pos !== placed) {
          placed = pos
          for (const el of [svg, glow, flash]) {
            el.style.left = `${eye.x.toFixed(2)}px`
            el.style.top = `${eye.y.toFixed(2)}px`
          }
        }
        const v = C.vortex
        const o = F.reduced ? 0 : v.o
        svg.style.opacity = String(o)
        glow.style.opacity = String(o)
        glow.style.transform = `scale(${0.8 + 0.4 * v.pulse})`
        const fl = F.reduced ? 0 : C.flash
        flash.style.opacity = String(fl * 0.9)
        flash.style.transform = `scale(${0.5 + 0.7 * fl})`
        if (o <= 0) return
        const r = v.r
        halo.setAttribute('r', String(r))
        halo.setAttribute('stroke-width', String(Math.max(r * 0.35, 0.1)))
        for (const a of arcs) {
          a.el.setAttribute('r', String(Math.max(r * a.f, 0.01)))
          a.el.setAttribute('transform', `rotate(${v.spin * a.s})`)
        }
        for (const s of sparks) {
          const rr = r * s.rf
          const ang = s.a + v.spin * s.rate
          const x = rr * Math.cos(rad(ang))
          const y = rr * Math.sin(rad(ang))
          s.star.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(ang * 2).toFixed(1)}) scale(${s.size})`)
          const steps = 8
          const w = s.size * 0.5
          let out = ''
          let back = ''
          for (let k = 0; k <= steps; k++) {
            const t = k / steps
            const th = rad(ang - 38 * t)
            const wt = w * (1 - t)
            out += `${k ? 'L' : 'M'}${((rr + wt) * Math.cos(th)).toFixed(2)} ${((rr + wt) * Math.sin(th)).toFixed(2)}`
            back = `L${((rr - wt) * Math.cos(th)).toFixed(2)} ${((rr - wt) * Math.sin(th)).toFixed(2)}${back}`
          }
          s.trail.setAttribute('d', `${out}${back}Z`)
        }
      },
      dispose: () => sparks.forEach((s) => (s.trail.remove(), s.star.remove())),
    }
  }
  return <Section id="credit-vortex" setup={setup} />
}

const LEN = [14, 22, 18, 24, 16, 20, 26, 18]
const ANG = [20, 65, 110, 155, 200, 245, 290, 335]
const SLOW = [1, 0.85, 0.95, 0.8, 1, 0.9, 0.8, 0.95]
const whoosh: Setup = (root) => {
  const burst = q(root, '.credit-whoosh-burst')
  const streaks = Array.from(root.querySelectorAll<HTMLElement>('.credit-whoosh-streak'))
  const rim = q(root, '.credit-whoosh-rim')
  return {
    draw: (F) => {
      const C = F.credit
      const w = C.whoosh
      if (F.reduced || !(w.o > 0)) {
        root.style.visibility = 'hidden'
        return
      }
      const cu = C.cu
      root.style.visibility = 'visible'
      root.style.setProperty('--cu', `${cu}px`)
      burst.style.opacity = String(w.o * 0.9)
      burst.style.transform = `translate3d(${w.x}px,${w.y}px,0) translate(-50%,-50%) scale(${(2 * w.R * (0.3 + 0.9 * w.k)) / (200 * cu)})`
      streaks.forEach((s, i) => {
        s.style.width = `${LEN[i] * cu}px`
        s.style.opacity = String(w.o * 0.7)
        s.style.transform = `translate3d(${w.x}px,${w.y}px,0) rotate(${ANG[i]}deg) translate(${(4 + 70 * w.k * SLOW[i]) * cu}px,0)`
      })
      if (C.iris >= 1) {
        rim.style.opacity = String(w.o)
        rim.style.transform = `translate3d(${w.x}px,${w.y}px,0) translate(-50%,-50%) scale(${(C.iris * 2) / 100})`
        rim.style.borderWidth = `${(1.2 * cu * 100) / (C.iris * 2)}px`
      } else rim.style.opacity = '0'
    },
  }
}
export function CreditWhoosh() {
  return <Section id="credit-whoosh" setup={whoosh} />
}

const LETTERS = Array.from(STRINGS.credit)

/** The credit line: one solid gold text layer, letters snap in; below it the one link, which only appears at the hold. */
export function CreditText() {
  const bus = useContext(IntroBusContext)
  const host = useRef<HTMLDivElement>(null)
  const state = useRef({ offs: [] as number[], last: [] as number[], cu: -1, tall: null as boolean | null, h: 0, w: 0, c: null as CreditFrame | null })

  function parts() {
    const el = host.current as HTMLElement
    return {
      el,
      line: el.querySelector('.ct-line') as HTMLElement,
      pill: el.querySelector('.ct-pill') as HTMLElement,
      letters: Array.from(el.querySelectorAll<HTMLElement>('.cq-gold')),
      loaderRoot: el.closest('.cq') as HTMLElement,
    }
  }

  function fit(C: CreditFrame) {
    const { el, line, pill, letters, loaderRoot } = parts()
    const s = state.current
    const tall = C.hh >= 1.25 * C.hw
    const target = C.cu * (tall ? 60 : 40)
    line.style.setProperty('--fit', '1')
    let w = line.offsetWidth
    if (!w || !target) return
    line.style.setProperty('--fit', String(target / w))
    w = line.offsetWidth
    if (w) line.style.setProperty('--fit', String((target / w) * (parseFloat(line.style.getPropertyValue('--fit')) || 1)))
    const half = line.offsetWidth / 2
    s.offs = letters.map((l) => l.offsetLeft + l.offsetWidth / 2 - half)
    pill.style.setProperty('--fit', line.style.getPropertyValue('--fit'))
    const hl = line.offsetHeight
    const hu = pill.offsetHeight
    const gap = (parseFloat(getComputedStyle(pill).fontSize) || 18) * 0.8
    el.style.setProperty('--ct-dy', `${(-(hl + gap + hu) / 2 + hl / 2).toFixed(2)}px`)
    el.style.setProperty('--ct-uy', `${(hl / 2 + gap + hu / 2).toFixed(2)}px`)
    const lr = line.getBoundingClientRect()
    const rr = loaderRoot.getBoundingClientRect()
    if (bus) bus.eye.current = eyeFromRects(lr, rr)
    s.last = []
    s.cu = C.cu
    s.tall = tall
    s.h = el.offsetHeight
    s.w = el.offsetWidth
  }

  function drawLetter(i: number, p: number, letters: HTMLElement[]) {
    const s = state.current
    if (s.last[i] === p) return
    s.last[i] = p
    const el = letters[i]
    if (p >= 1) {
      el.style.transform = ''
      el.style.opacity = ''
      return
    }
    if (p <= 0) {
      el.style.transform = 'none'
      el.style.opacity = '0'
      return
    }
    const e = 1 - Math.pow(1 - p, 3)
    const g = 0.25 + 0.75 * Math.min(p / 0.6, 1)
    let sx: number
    let sy: number
    if (p < 0.6) {
      sx = 0.82 * g
      sy = 1.22 * g
    } else if (p < 0.78) {
      const a = (p - 0.6) / 0.18
      sx = 0.82 + 0.3 * a
      sy = 1.22 - 0.34 * a
    } else {
      const b = (p - 0.78) / 0.22
      sx = 1.12 - 0.12 * b
      sy = 0.88 + 0.12 * b
    }
    el.style.transform = `translateX(${(-s.offs[i] * (1 - e)).toFixed(2)}px) scale(${sx.toFixed(3)},${sy.toFixed(3)})`
    el.style.opacity = String(Math.min(1, p * 5))
  }

  function frame(C: CreditFrame) {
    if (!host.current) return
    const s = state.current
    s.c = C
    const { el, letters } = parts()
    const tall = C.hh >= 1.25 * C.hw
    if (C.cu !== s.cu || tall !== s.tall || s.offs.length !== letters.length || el.offsetHeight !== s.h || el.offsetWidth !== s.w) fit(C)
    letters.forEach((_, i) => drawLetter(i, clamp((C.lt - 0.035 * i) / 0.24, 0, 1), letters))
  }

  useIntroFrame((F) => frame(F.credit))

  // the web font arrives after the first frame: measure again once it is there
  useLayoutEffect(() => {
    let live = true
    void document.fonts?.ready.then(() => {
      if (!live) return
      state.current.cu = -1
      if (state.current.c) frame(state.current.c)
    })
    return () => {
      live = false
    }
    // frame reads only refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={host} className="cq-credit-copy">
      <p className="ct-line">
        {LETTERS.map((ch, i) =>
          ch === ' ' ? (
            <span key={i} className="ct-sp">
              {' '}
            </span>
          ) : (
            <span key={i} className="cq-gold">
              {ch}
            </span>
          ),
        )}
      </p>
      <p className="ct-pill">
        <a className="cq-credit-url" href={STRINGS.creditHref} target="_blank" rel="noopener noreferrer">
          {STRINGS.creditUrl}
        </a>
      </p>
    </div>
  )
}
