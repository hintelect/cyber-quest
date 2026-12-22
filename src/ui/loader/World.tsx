import type { Frame } from '../../state/introTimeline.mjs'
import { Section, type Setup } from './Section'

const q = <E extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as E
const tr = (x: number, y = 0) => `translate3d(${x}px,${y}px,0)`

const clouds: Setup = (root) => {
  const layer = q(root, '#sky-clouds-layer')
  return { draw: (f) => (layer.style.transform = tr(-f.cam * 0.08 * f.u)) }
}
const hills: Setup = (root) => {
  const art = q(root, '#hills-art')
  return { draw: (f) => (art.style.transform = tr(-f.cam * 0.22 * f.u)) }
}
const bubbles: Setup = (root) => {
  const layer = q(root, '.layer')
  return {
    draw: (f) => {
      root.style.opacity = String(f.theme[1])
      layer.style.transform = tr(-f.lcam * 0.5 * f.u)
    },
  }
}
const racks: Setup = (root) => {
  const layer = q(root, '.layer')
  return {
    draw: (f) => {
      layer.style.transform = tr(-f.lcam * 0.6 * f.u)
      root.style.opacity = String(f.theme[0])
    },
  }
}
const padlocks: Setup = (root) => {
  const items = Array.from(root.querySelectorAll<HTMLElement>('.pl-item'))
  const xs = items.map((el) => parseFloat(el.getAttribute('data-x') ?? '0'))
  return {
    draw: (f) => {
      root.style.opacity = String(f.theme[0])
      items.forEach((el, i) => (el.style.transform = `${tr((xs[i] - f.lcam * 0.8) * f.u)} translateX(-50%)`))
    },
  }
}
const fakeSite: Setup = (root) => {
  const inner = q(root, '.fs-inner')
  return {
    draw: (f) => {
      root.style.opacity = String(f.theme[2])
      inner.style.transform = tr(-f.lcam * 0.7 * f.u)
    },
  }
}
const browser: Setup = (root) => {
  const inner = q(root, '.bw-inner')
  return {
    draw: (f) => {
      root.style.opacity = String(f.theme[3])
      inner.style.transform = tr(-f.lcam * 0.7 * f.u)
    },
  }
}
const ground: Setup = (root) => {
  const strip = q(root, '.ground-strip')
  return { draw: (f: Frame) => (strip.style.transform = tr(-f.cam * f.u)) }
}

/** Sky tints and the 8 back layers of the world: parallax follows the camera, stage props follow the stage-local camera. */
export function WorldBack() {
  return (
    <>
      <Section id="sky-clouds" setup={clouds} />
      <Section id="hills" setup={hills} />
      <Section id="msg-bubbles" setup={bubbles} />
      <Section id="server-racks" setup={racks} />
      <Section id="padlocks" setup={padlocks} />
      <Section id="fake-site" setup={fakeSite} />
      <Section id="browser-window" setup={browser} />
      <Section id="ground" setup={ground} />
    </>
  )
}
