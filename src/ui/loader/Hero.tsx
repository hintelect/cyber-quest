import { Section, type Setup } from './Section'

const setup: Setup = (root) => {
  const sel = (s: string) => root.querySelector(s) as HTMLElement
  const mover = sel('.hero-mover')
  const shadow = sel('.hero-shadow')
  const shadowSvg = shadow.querySelector('svg') as SVGElement
  const body = sel('.hero-body')
  const footA = root.querySelector('.hero-foot-a') as SVGElement
  const footB = root.querySelector('.hero-foot-b') as SVGElement
  const armB = root.querySelector('.hero-arm-back') as SVGElement
  const armF = root.querySelector('.hero-arm-front') as SVGElement
  const keyEl = root.querySelector('.hero-key') as SVGElement
  const setFoot = (el: SVGElement, x: number, y: number) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
  const setArm = (el: SVGElement, deg: number) => el.setAttribute('transform', `rotate(${deg.toFixed(1)})`)
  return {
    draw: (F) => {
      const h = F.hero
      const u = F.u
      const px = (h.x - F.cam) * u
      mover.style.transform = `translate3d(${px}px,${-h.y * u}px,0) translateX(-50%)`
      shadow.style.transform = `translate3d(${px}px,0,0) translateX(-50%)`
      const k = Math.max(0.35, 1 - h.y / 22)
      shadowSvg.style.transform = `scale(${k})`
      shadowSvg.style.opacity = String(0.2 * (0.4 + 0.6 * k))
      body.style.transform = `rotate(${h.rot}deg) scale(${h.sx},${h.sy})`
      root.setAttribute('data-pose', h.pose)
      root.setAttribute('data-face', h.face)
      root.setAttribute('data-shield', h.shield ? '1' : '0')
      const a = 2 * Math.PI * h.step
      let fa = [0, 0]
      let fb = [0, 0]
      let ab = 8
      let af = -8
      if (h.pose === 'run') {
        fa = [Math.sin(a) * 10, -Math.max(0, Math.cos(a)) * 5]
        fb = [-Math.sin(a) * 10, -Math.max(0, -Math.cos(a)) * 5]
        ab = Math.sin(a) * 32
        af = h.shield ? -25 : -Math.sin(a) * 32
      } else if (h.pose === 'bash') {
        fa = [-6, 0]
        fb = [8, 0]
        ab = 35
        af = -90
      } else if (h.pose === 'brake') {
        fa = [12, 0]
        fb = [20, 0]
        ab = 40
        af = -50
      } else if (h.pose === 'cheer') {
        ab = 160
        af = -160
      }
      setFoot(footA, fa[0], fa[1])
      setFoot(footB, fb[0], fb[1])
      setArm(armB, ab)
      setArm(armF, af)
      const hasKey = h.key && !F.reduced && h.pose !== 'cheer'
      root.setAttribute('data-key', hasKey ? '1' : '0')
      if (hasKey) {
        const r = (ab * Math.PI) / 180
        keyEl.setAttribute('transform', `translate(${(24 - 20 * Math.sin(r)).toFixed(2)} ${(74 + 20 * Math.cos(r)).toFixed(2)}) rotate(-4)`)
      }
    },
  }
}

export function Hero() {
  return <Section id="hero" setup={setup} />
}
