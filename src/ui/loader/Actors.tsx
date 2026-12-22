import { PORTAL_NAMES, T, WORLD, pulseAt, CONFETTI_N, DUST_SLOTS, SPARKLES, type Frame } from '../../state/introTimeline.mjs'
import { MARKUP } from './markup'
import { Section, type Setup } from './Section'

const NS = 'http://www.w3.org/2000/svg'
const q = <E extends HTMLElement = HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as E
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3)
/** 0 -> 1 -> 0 envelope of a pulse that decays from 1 to 0 (d = pulseAt) */
const tri = (d: number) => (d > 0 ? 1 - Math.abs(2 * (1 - d) - 1) : 0)

// the portal plates take their names from PORTAL_NAMES, not from the static markup
let plate = 0
const PORTALS_HTML = MARKUP.portals.replace(/(<span class="cq-plate">)[^<]*/g, (_m, open: string) => open + PORTAL_NAMES[plate++ % PORTAL_NAMES.length])

const portals: Setup = (root) => {
  const P = Array.from(root.querySelectorAll<HTMLElement>('.portals-p')).map((el) => ({
    el,
    halo: q(el, '.portals-halo'),
    ring: q(el, '.portals-ring'),
    swirl: el.querySelector('.portals-swirl') as unknown as HTMLElement,
    plate: q(el, '.cq-plate'),
  }))
  return {
    draw: (F) => {
      P.forEach((p, i) => {
        const d = F.fx.portals[i]
        const lit = clamp01(d.lit)
        const glow = 0.3 + 0.7 * lit
        p.el.style.transform = `translate3d(${(d.x - F.cam) * F.u}px,${0.5 * F.u}px,0) translateX(-50%)`
        p.el.style.opacity = String(d.o)
        p.halo.style.opacity = String(glow)
        p.swirl.style.opacity = String(glow)
        p.plate.style.opacity = String(lit)
        p.plate.style.transform = `translateY(${(1 - lit) * F.u}px) scale(${0.92 + 0.08 * lit})`
        const pulse = F.reduced ? 0 : tri(pulseAt(F.t, WORLD.portals[i].t, 0.24))
        p.ring.style.transform = pulse ? `scale(${1 + 0.08 * pulse})` : ''
      })
    },
  }
}

const rays: Setup = (root) => {
  const fan = q(root, '.rays-fan')
  return {
    draw: (F) => {
      const fx = F.fx
      const base = `translate3d(${((WORLD.chest.x - F.cam) * F.u).toFixed(2)}px,0,0) translateX(-50%)`
      fan.style.opacity = (fx.rays * 0.7).toFixed(3)
      fan.style.transform = F.reduced ? base : `${base} rotate(${fx.raysRot.toFixed(2)}deg) scale(${(0.6 + 0.4 * fx.rays).toFixed(3)})`
    },
  }
}

const chest: Setup = (root) => {
  const obj = q(root, '.chest-obj')
  const box = q(root, '.chest-box')
  const closed = q(root, '.chest-lid-closed')
  const front = q(root, '.chest-lid-front')
  const under = q(root, '.chest-lid-under')
  const openLid = q(root, '.chest-lid-open')
  const glow = q(root, '.chest-glow')
  return {
    draw: (F) => {
      const lid = F.fx.lid
      root.style.opacity = String(F.theme[4])
      obj.style.transform = `translate3d(${(WORLD.chest.x - F.cam) * F.u}px,0,0) translateX(-50%)`
      const o = clamp01(lid)
      glow.style.opacity = String(o)
      if (F.reduced) {
        closed.style.transform = 'none'
        front.style.opacity = '1'
        under.style.opacity = '0'
        closed.style.opacity = String(1 - o)
        openLid.style.opacity = String(o)
        return
      }
      const s = 1 - 1.6 * lid
      closed.style.transform = `translateY(${-15 * lid}px) scaleY(${s})`
      closed.style.opacity = '1'
      front.style.opacity = s > 0 ? '1' : '0'
      under.style.opacity = s > 0 ? '0' : '1'
      openLid.style.opacity = '0'
      const k = 1 - pulseAt(F.t, T.open, 0.26)
      const age = F.t - T.open
      box.style.transform = age >= 0 && age < 0.26 ? `scaleY(${k < 0.5 ? 0.95 + 0.08 * (k / 0.5) : 1.03 - 0.03 * ((k - 0.5) / 0.5)})` : ''
    },
  }
}

const shield: Setup = (root) => {
  const mover = q(root, '.shield-pickup-mover')
  const pop = q(root, '.shield-pickup-pop')
  const halo = q(root, '.shield-pickup-halo')
  const ring = document.createElement('div')
  ring.className = 'shield-pickup-ring'
  ring.style.animation = 'none'
  ring.style.opacity = '0'
  mover.appendChild(ring)
  return {
    draw: (F) => {
      const w = WORLD.shield
      root.style.opacity = F.theme[w.stage].toFixed(3)
      const age = F.t - w.t
      const gone = F.reduced || age >= 0.42
      mover.hidden = gone
      if (gone) return
      mover.style.transform = `translate3d(${((w.x - F.cam) * F.u).toFixed(2)}px,${(-w.y * F.u).toFixed(2)}px,0)`
      if (age < 0) return
      const kp = clamp01(age / 0.26)
      const kr = clamp01(age / 0.42)
      halo.style.opacity = '0'
      pop.style.transform = `scale(${1 + 0.2 * kp})`
      pop.style.opacity = String(1 - kp)
      ring.style.transform = `scale(${1 + 1.25 * kr})`
      ring.style.opacity = String(1 - kr)
    },
  }
}

const key: Setup = (root) => {
  const obj = q(root, '.kp-obj')
  const pop = q(root, '.kp-pop')
  const ring = q(root, '.kp-ring')
  const bob = q(root, '.kp-bob')
  return {
    draw: (F) => {
      const K = WORLD.key
      root.style.opacity = String(F.reduced ? 0 : F.theme[K.stage] || 0)
      obj.style.transform = `translate3d(${(K.x - F.cam) * F.u}px,${-K.y * F.u}px,0) translateX(-50%)`
      const age = F.t - K.t
      obj.style.visibility = age >= 0.52 ? 'hidden' : ''
      if (age < 0) return
      const kp = clamp01(age / 0.26)
      const kr = clamp01(age / 0.52)
      bob.style.animation = 'none'
      pop.style.transform = `scale(${1 + 0.2 * kp})`
      pop.style.opacity = String(1 - kp)
      ring.style.transform = `scale(${1 + 1.25 * kr})`
      ring.style.opacity = String(0.9 * (1 - kr))
    },
  }
}

const FLY = 0.45
const BURST = 0.3
const bugs: Setup = (root) => {
  const els = Array.from(root.querySelectorAll<HTMLElement>('.bug'))
  return {
    draw: (F) => {
      if (F.reduced) {
        els.forEach((b) => (b.style.display = 'none'))
        return
      }
      const u = F.u
      els.forEach((el, i) => {
        const d = WORLD.bugs[i]
        const op = F.theme[d.stage]
        const off = d.x - F.cam
        const gone = F.t >= d.t + FLY + BURST
        const vis = !gone && op > 0.01 && off > -12 && off < F.view + 12
        el.style.display = vis ? 'block' : 'none'
        if (!vis) return
        el.style.opacity = op.toFixed(2)
        el.style.transform = `translate3d(${((d.x - F.cam) * u).toFixed(2)}px,0,0) translateX(-50%)`
        const fly = el.firstElementChild as HTMLElement
        const burst = q(el, '.burst')
        const e0 = F.t - d.t
        if (e0 < 0) {
          fly.style.transform = ''
          fly.style.visibility = ''
          burst.style.display = 'none'
          return
        }
        const s = Math.min(1, e0 / FLY)
        if (e0 < FLY) {
          fly.style.visibility = ''
          fly.style.transform = `translate3d(${(6 * s * u).toFixed(2)}px,${(-5 * easeOut(s) * u).toFixed(2)}px,0) rotate(${(s * 200).toFixed(1)}deg)`
          burst.style.display = 'none'
          return
        }
        fly.style.visibility = 'hidden'
        const b = Math.min(1, (e0 - FLY) / BURST)
        const bo = easeOut(b)
        burst.style.display = 'block'
        burst.style.transform = `translate3d(${(6 * u).toFixed(2)}px,${(-5 * u).toFixed(2)}px,0)`
        Array.from(burst.children).forEach((bit, n) => {
          const a = (n / 6) * Math.PI * 2 + 0.3
          const dist = (3 + (n % 3)) * u * bo
          const el2 = bit as HTMLElement
          el2.style.transform = `translate3d(${(Math.cos(a) * dist).toFixed(2)}px,${(Math.sin(a) * dist).toFixed(2)}px,0) rotate(${(bo * 90 * (n % 2 ? 1 : -1)).toFixed(0)}deg)`
          el2.style.opacity = (1 - b).toFixed(2)
        })
      })
    },
  }
}

function starPoints() {
  const p: string[] = []
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 28 : 13
    const a = -Math.PI / 2 + (i * Math.PI) / 8
    p.push(`${(30 + r * Math.cos(a)).toFixed(1)},${(30 + r * Math.sin(a)).toFixed(1)}`)
  }
  return p.join(' ')
}

/** Fixed pools of particle elements; every frame positions the ones the timeline says are alive. */
function pool(root: HTMLElement, n: number, make: (i: number) => HTMLElement): HTMLElement[] {
  const els = Array.from({ length: n }, (_, i) => {
    const el = make(i)
    el.style.opacity = '0'
    root.appendChild(el)
    return el
  })
  return els
}

const dust: Setup = (root) => {
  const flashIds = [12, 13]
  const els = pool(root, DUST_SLOTS, (i) => {
    const el = document.createElement('div')
    if (flashIds.includes(i)) {
      el.className = 'dust-flash'
      const svg = document.createElementNS(NS, 'svg')
      svg.setAttribute('viewBox', '0 0 60 60')
      const poly = document.createElementNS(NS, 'polygon')
      poly.setAttribute('points', starPoints())
      svg.appendChild(poly)
      el.appendChild(svg)
    } else el.className = 'dust-puff'
    return el
  })
  const sizes: number[] = []
  return {
    draw: (F) => {
      const live = new Set<number>()
      for (const d of F.particles.dust) {
        const el = els[d.id]
        live.add(d.id)
        if (d.kind === 'puff' && sizes[d.id] !== d.size) {
          sizes[d.id] = d.size ?? 2
          el.style.setProperty('--s', (d.size ?? 2).toFixed(2))
        }
        el.style.transform = `translate3d(${((d.x - F.cam) * F.u).toFixed(1)}px,${(-d.y * F.u).toFixed(1)}px,0) translateX(-50%) scale(${d.s.toFixed(3)})`
        el.style.opacity = d.o.toFixed(3)
      }
      els.forEach((el, i) => {
        if (!live.has(i)) el.style.opacity = '0'
      })
    },
    dispose: () => els.forEach((e) => e.remove()),
  }
}

const badge: Setup = (root) => {
  const art = q(root, '.bd-art')
  const glow = q(root, '.bd-glow')
  return {
    draw: (F) => {
      const fx = F.fx
      const x = (WORLD.chest.x - F.cam) * F.u
      const tf = `translate3d(${x}px,${-(fx.badgeY - 9) * F.u}px,0) translateX(-50%) scale(${fx.badgeS})`
      art.style.transform = tf
      art.style.opacity = String(fx.badgeO)
      glow.style.transform = tf
      glow.style.opacity = String(fx.badgeO)
    },
  }
}

const CONFETTI_COLORS = ['--gold-2', '--blue-2', '--confetti-pink', '--confetti-green', '--robot-white', '--glitch-cyan']
const confetti: Setup = (root) => {
  const els = pool(root, CONFETTI_N, (i) => {
    const el = document.createElement('i')
    el.className = 'confetti-piece' + (i % 3 === 0 ? ' is-ribbon' : '')
    el.style.color = `var(${CONFETTI_COLORS[i % CONFETTI_COLORS.length]})`
    return el
  })
  return {
    draw: (F) => {
      const live = new Set<number>()
      for (const p of F.particles.confetti) {
        const el = els[p.id]
        live.add(p.id)
        el.style.opacity = p.o.toFixed(3)
        el.style.transform = `translate3d(${((p.x - F.cam) * F.u).toFixed(1)}px,${(-p.y * F.u).toFixed(1)}px,0) translateX(-50%) rotate(${p.rot.toFixed(0)}deg) scaleX(${p.s.toFixed(2)})`
      }
      els.forEach((el, i) => {
        if (!live.has(i)) el.style.opacity = '0'
      })
    },
    dispose: () => els.forEach((e) => e.remove()),
  }
}

function starPath(size: number) {
  const c = size * 5
  const R = c - 1.6
  const r = R * 0.3
  let d = ''
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 ? r : R
    const a = -Math.PI / 2 + (i * Math.PI) / 4
    d += `${i ? 'L' : 'M'}${(c + rad * Math.cos(a)).toFixed(2)} ${(c + rad * Math.sin(a)).toFixed(2)}`
  }
  return d + 'Z'
}

const sparkles: Setup = (root) => {
  const els = pool(root, SPARKLES.length, (i) => {
    const s = SPARKLES[i]
    const el = document.createElement('div')
    el.className = 'sparkles-star'
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('viewBox', `0 0 ${s.size * 10} ${s.size * 10}`)
    svg.style.width = `calc(var(--u) * ${s.size})`
    svg.style.height = `calc(var(--u) * ${s.size})`
    const path = document.createElementNS(NS, 'path')
    path.setAttribute('d', starPath(s.size))
    path.style.fill = s.white ? '#fff' : 'var(--gold-1)'
    svg.appendChild(path)
    el.appendChild(svg)
    return el
  })
  return {
    draw: (F: Frame) => {
      const live = new Set<number>()
      for (const s of F.particles.sparkles) {
        const el = els[s.id]
        live.add(s.id)
        el.style.opacity = s.o.toFixed(3)
        el.style.transform = `translate3d(${((s.x - F.cam) * F.u).toFixed(1)}px,${(-s.y * F.u).toFixed(1)}px,0) rotate(${s.rot.toFixed(1)}deg) scale(${s.s.toFixed(3)})`
      }
      els.forEach((el, i) => {
        if (!live.has(i)) el.style.opacity = '0'
      })
    },
    dispose: () => els.forEach((e) => e.remove()),
  }
}

const SPEED = [1.15, 1.05, 0.95, 0.85]
const flash: Setup = (root) => {
  const burst = q(root, '.stage-flash-burst')
  const streaks = Array.from(root.querySelectorAll<HTMLElement>('.stage-flash-streak'))
  const hide = () => {
    burst.style.visibility = 'hidden'
    streaks.forEach((s) => (s.style.visibility = 'hidden'))
  }
  return {
    draw: (F) => {
      const fx = F.fx
      if (F.reduced || !fx.flash) return hide()
      const px = (fx.flashX - F.cam) * F.u
      const k = fx.flashK
      burst.style.visibility = 'visible'
      burst.style.opacity = String(fx.flash * 0.8)
      burst.style.transform = `translate3d(${px}px,0,0) translateX(-50%) scale(${0.6 + 0.6 * k})`
      streaks.forEach((s, i) => {
        s.style.visibility = 'visible'
        s.style.opacity = String(fx.flash * 0.7)
        s.style.transform = `translate3d(${px - 40 * k * SPEED[i] * F.u}px,0,0)`
      })
    },
  }
}

/** Portals, chest, pickups, bugs and every one-shot effect: all drawn from the frame, nothing keeps its own timer. */
export function Actors() {
  return (
    <>
      <Section id="portals" html={PORTALS_HTML} setup={portals} />
      <Section id="rays" setup={rays} />
      <Section id="chest" setup={chest} />
      <Section id="shield-pickup" setup={shield} />
      <Section id="key-pickup" setup={key} />
      <Section id="glitch-bugs" setup={bugs} />
      <Section id="dust" setup={dust} />
    </>
  )
}

/** The robot hero sits between the dust and the badge (z-order), so it is composed by the scene. */
export function ActorsFront() {
  return (
    <>
      <Section id="badge" setup={badge} />
      <Section id="confetti" setup={confetti} />
      <Section id="sparkles" setup={sparkles} />
      <Section id="stage-flash" setup={flash} />
    </>
  )
}
