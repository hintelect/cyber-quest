/**
 * Showcase step implementations. Contract: `run` of step i resolves only when the start state of step i+1 is on
 * screen (scene ready, expected DOM present, settle delay over). `prepare` lands directly on the step's start state.
 */
import { bumpSceneNonce, closeMission, goToScene, openMission, useUI, type MissionId, type SceneId } from '../state/ui'
import { useProgress } from '../state/progress'
import { endCelebration, useFinale } from '../state/finale'
import { DEFAULT_COLORS, useProfile, type HeroColors } from '../state/profile'
import { resetJoystick, useInput } from '../state/input'
import { useLoading } from '../state/loading'
import { NICKNAME_KEY } from '../ui/missions/nickname'
import { $, hold, nextFrame, pickClick, waitFor } from './dom'
import { approach, interact } from './walk'
import { demoProgress, type Featured } from './seed'
import type { StepName } from './steps'

export interface StepCtx {
  signal: AbortSignal
  turbo: boolean
  sleep(ms: number): Promise<void>
  warn(msg: string): void
}

export interface StepImpl {
  prepare?: (c: StepCtx) => Promise<void>
  run: (c: StepCtx) => Promise<void>
}

/** Demo hero colours (all from SWATCHES): pink hoodie, purple shoes. */
export const DEMO_COLORS: HeroColors = { hoodie: '#ff5fa2', hair: '#94622f', skin: '#f2b98f', shoes: '#7c4dff' }

const SCENE_TIMEOUT = 30000
const STABLE_FRAMES = 6

// ------------------------------------------------------------------ scene helpers

/** Scene on screen: the target scene is current, no fade, every loading fallback resolved (stable for a few frames). */
export async function sceneReady(c: StepCtx, scene: SceneId) {
  const ok = () => {
    const ui = useUI.getState()
    const ld = useLoading.getState()
    return ui.scene === scene && !ui.transitioning && ld.started && ld.pending === 0
  }
  let stable = 0
  await waitFor(() => (ok() ? ++stable >= STABLE_FRAMES : ((stable = 0), false)), {
    signal: c.signal,
    timeoutMs: SCENE_TIMEOUT,
    label: `scene ${scene}`,
  })
  await hold(c, 'settle')
}

/** Shared prepare primitive: a clean scene at spawn with the demo progress for `done`. */
async function resetTo(c: StepCtx, scene: SceneId, done: readonly Featured[], opts: { hero: boolean }) {
  // a pending transitionTo callback would otherwise swap the scene back later
  await waitFor(() => !useUI.getState().transitioning, { signal: c.signal, timeoutMs: 5000, label: 'transition end' })
  resetJoystick()
  useUI.setState({ activeMission: null, modal: null, nearby: null, scrollsFound: [], scene, fade: 0 })
  bumpSceneNonce()
  useFinale.setState({ defeatPlaying: false, celebrating: false })
  useProgress.setState(demoProgress(done))
  // memory storage only (boot.ts isolated it): the certificate must ask for the nickname again
  localStorage.removeItem(NICKNAME_KEY)
  useProfile.setState(opts.hero ? { gender: 'girl', colors: { ...DEMO_COLORS } } : { gender: null, colors: DEFAULT_COLORS.boy })
  // no touch joystick overlay in the footage
  useInput.setState({ mode: 'keyboard', touchActive: false })
  await waitFor(() => !$('.mx-root'), { signal: c.signal, label: 'mission panel closed' })
  await sceneReady(c, scene)
}

const missionMarkup = () => $('.mx-root [data-showcase-pick]') ?? $('.mx-root .mx-mail')

async function prepareMission(c: StepCtx, scene: SceneId, done: readonly Featured[], id: MissionId) {
  await resetTo(c, scene, done, { hero: true })
  openMission(id)
  await waitFor(missionMarkup, { signal: c.signal, timeoutMs: 15000, label: `mission ${id} markup` })
  await hold(c, 'settle')
}

/** After interacting with a station: the mission panel shows its first round. */
async function missionOpened(c: StepCtx, id: MissionId) {
  await waitFor(() => useUI.getState().activeMission === id && missionMarkup(), { signal: c.signal, timeoutMs: 15000, label: `mission ${id} open` })
  await hold(c, 'settle')
}

/** Walk to a station / NPC and open its mission (fallback: open it directly). */
async function walkToMission(c: StepCtx, route: Route, id: MissionId) {
  const reached = await approach(c, route)
  if (!(reached && (await interact(c, reached)))) openMission(id)
  await missionOpened(c, id)
}

/** Walk into a portal and arrive in the next scene (fallback: the game's own scene switch). */
async function walkToScene(c: StepCtx, route: Route, next: SceneId) {
  const reached = await approach(c, route)
  if (!(reached && (await interact(c, reached)))) goToScene(next)
  await sceneReady(c, next)
}

// ------------------------------------------------------------------ missions

const enabledPick = () => $<HTMLButtonElement>('.mx-root [data-showcase-pick]:not(:disabled)')
const advanceBtn = () => $<HTMLButtonElement>('.mx-root .mx-actions .mx-btn:not(:disabled)')
const openMail = () => $<HTMLButtonElement>('.mx-root .mx-mail:not(:disabled):not(.mx-mail-out)')

type Move = { kind: 'result' } | { kind: 'pick' | 'advance' | 'mail'; el: HTMLButtonElement }

/** Play every round: (M5: select the mail), highlight + click the correct answer, hold the feedback, advance. */
async function playMission(c: StepCtx, id: MissionId) {
  for (let n = 0; n < 60; n++) {
    const move = await waitFor<Move>(
      () => {
        if ($('.mx-root .mx-result')) return { kind: 'result' }
        const p = enabledPick()
        if (p) return { kind: 'pick', el: p }
        const a = advanceBtn()
        if (a) return { kind: 'advance', el: a }
        const m = id === 5 ? openMail() : null
        return m ? { kind: 'mail', el: m } : null
      },
      { signal: c.signal, label: `mission ${id} round` },
    )
    if (move.kind === 'result') {
      await hold(c, 'settle')
      return
    }
    if (move.kind === 'advance') {
      move.el.click()
      await hold(c, 'afterNext')
    } else {
      await pickClick(move.el, c)
      if (move.kind === 'pick') await hold(c, 'feedbackHold')
    }
    // let React commit before probing again (never click a stale button twice)
    await nextFrame(c.signal)
  }
  throw new Error(`mission ${id}: did not reach result`)
}

const wrongPick = () => $<HTMLButtonElement>('.mx-root [data-showcase-wrong]:not(:disabled)')
const fakeMail = () => $<HTMLButtonElement>('.mx-root .mx-mail[data-showcase-fake]:not(:disabled):not(.mx-mail-out)')
const wrongFeedback = () => $('.mx-root .mx-feedback.mx-fb-bad')

/**
 * Mistake beat: on the open mission's first round (M5: a fake mail), ring a wrong answer red, pause, click it.
 * Resolves when the game's own red ✖ feedback is on screen. Never finishes the mission, so progress is untouched.
 */
async function makeMistake(c: StepCtx, id: MissionId) {
  if (id === 5) {
    const mail = await waitFor(fakeMail, { signal: c.signal, label: 'fake mail' })
    await pickClick(mail, c)
    await nextFrame(c.signal)
  }
  const wrong = await waitFor(wrongPick, { signal: c.signal, label: `mission ${id} wrong answer` })
  await pickClick(wrong, c, { wrong: true })
  await waitFor(wrongFeedback, { signal: c.signal, label: `mission ${id} wrong feedback` })
  await hold(c, 'settle')
}

/** Holds the mistake's feedback, then closes and reopens the mission: the next step starts from a fresh first round. */
async function mistakeToFresh(c: StepCtx, id: MissionId) {
  await hold(c, 'mistakeHold')
  closeMission()
  await waitFor(() => !$('.mx-root'), { signal: c.signal, label: 'mission panel closed' })
  openMission(id)
  await missionOpened(c, id)
}

/** "Браво!" result -> stage celebration -> panel closed. */
async function resultToClosed(c: StepCtx) {
  await hold(c, 'resultHold')
  const cont = await waitFor(() => $<HTMLButtonElement>('.mx-root .mx-result .mx-btn:not(.mx-btn-gold)'), { signal: c.signal, label: 'result continue' })
  await pickClick(cont, c)
  await waitFor(() => $('.mx-root .mx-celebrate-title'), { signal: c.signal, label: 'stage celebration' })
  await hold(c, 'celebrateHold')
  const close = await waitFor(() => $<HTMLButtonElement>('.mx-root .mx-result .mx-btn'), { signal: c.signal, label: 'celebration continue' })
  await pickClick(close, c)
  await waitFor(() => useUI.getState().activeMission === null && !$('.mx-root'), { signal: c.signal, label: 'panel closed' })
  await hold(c, 'settle')
}

// ------------------------------------------------------------------ routes (verified against the scene colliders)

type Route = { waypoints: [number, number][]; targetIds: string[]; aim: [number, number] }

const ROUTES = {
  lobbyToPortal2: { waypoints: [[0, -3.5], [-2.8, -8.5], [-5.6, -12.6]], aim: [-6.4, -14.2], targetIds: ['portal-2'] },
  messagesToMailbox: { waypoints: [[4, 4], [9.6, -2.8]], aim: [11.0, -4.6], targetIds: ['station-5'] },
  messagesToExit: { waypoints: [[12, 4], [16.5, 6.5]], aim: [18.1, 7.0], targetIds: ['exit-portal'] },
  privacyToChest: { waypoints: [[0, 4], [0, -1.8]], aim: [0, -5.4], targetIds: ['station-7'] },
  privacyToExit: { waypoints: [[10, 6], [17.5, 6.8]], aim: [19.2, 7.0], targetIds: ['exit-portal'] },
  scamsToMerchant: { waypoints: [[0, 4], [1.6, -3.2]], aim: [3.0, -6.0], targetIds: ['merchant', 'station-12'] },
  finalToGlitch: { waypoints: [[0, 4], [0, -0.8]], aim: [0, -5], targetIds: ['glitch', 'station-19'] },
} satisfies Record<string, Route>

// ------------------------------------------------------------------ the tour

const swatch = (row: string, color: string) => $<HTMLButtonElement>(`[role="radiogroup"][aria-label="${row}"] button.swatch[aria-label="${color}"]`)
const startButton = () =>
  [...document.querySelectorAll<HTMLButtonElement>('.hud button')].find((b) => b.textContent?.trim() === 'Започни!') ?? null

export const TOUR: Record<StepName, StepImpl> = {
  start: {
    prepare: async (c) => {
      await resetTo(c, 'lobby', [], { hero: false })
      await waitFor(() => document.querySelectorAll('.hero-card').length === 2 && startButton(), { signal: c.signal, timeoutMs: 15000, label: 'start screen' })
      await hold(c, 'settle')
    },
    run: async (c) => {
      const girl = await waitFor(
        () => {
          const cards = [...document.querySelectorAll<HTMLButtonElement>('.hero-card')]
          return cards.find((b) => b.getAttribute('aria-label')?.includes('Момиче') || b.textContent?.includes('Момиче')) ?? cards[1]
        },
        { signal: c.signal, label: 'hero card' },
      )
      await pickClick(girl, c)
      await nextFrame(c.signal)
      const hoodie = await waitFor(() => swatch('Суитшърт', DEMO_COLORS.hoodie), { signal: c.signal, label: 'hoodie swatch' })
      await pickClick(hoodie, c)
      const shoes = await waitFor(() => swatch('Обувки', DEMO_COLORS.shoes), { signal: c.signal, label: 'shoes swatch' })
      await pickClick(shoes, c)
      const go = await waitFor(startButton, { signal: c.signal, label: 'start button' })
      await pickClick(go, c)
      await waitFor(() => useProfile.getState().gender !== null && !startButton(), { signal: c.signal, label: 'start screen closed' })
      await sceneReady(c, 'lobby')
    },
  },
  lobby: {
    prepare: (c) => resetTo(c, 'lobby', [], { hero: true }),
    run: (c) => walkToScene(c, ROUTES.lobbyToPortal2, 'messages'),
  },
  messages: {
    prepare: (c) => resetTo(c, 'messages', [], { hero: true }),
    run: async (c) => {
      await walkToMission(c, ROUTES.messagesToMailbox, 5)
      await makeMistake(c, 5)
    },
  },
  'phishing-mistake': {
    prepare: async (c) => {
      await prepareMission(c, 'messages', [], 5)
      await makeMistake({ ...c, turbo: true }, 5)
    },
    run: (c) => mistakeToFresh(c, 5),
  },
  'mission-phishing': {
    prepare: (c) => prepareMission(c, 'messages', [], 5),
    run: (c) => playMission(c, 5),
  },
  'phishing-complete': { run: resultToClosed },
  'portal-privacy': {
    prepare: (c) => resetTo(c, 'messages', [5], { hero: true }),
    run: async (c) => {
      await hold(c, 'hudHold')
      await walkToScene(c, ROUTES.messagesToExit, 'privacy')
    },
  },
  privacy: {
    prepare: (c) => resetTo(c, 'privacy', [5], { hero: true }),
    run: (c) => walkToMission(c, ROUTES.privacyToChest, 7),
  },
  'mission-privacy': {
    prepare: (c) => prepareMission(c, 'privacy', [5], 7),
    run: (c) => playMission(c, 7),
  },
  'privacy-complete': { run: resultToClosed },
  'portal-scams': {
    prepare: (c) => resetTo(c, 'privacy', [5, 7], { hero: true }),
    run: async (c) => {
      await hold(c, 'hudHold')
      await walkToScene(c, ROUTES.privacyToExit, 'scams')
    },
  },
  scams: {
    prepare: (c) => resetTo(c, 'scams', [5, 7], { hero: true }),
    run: async (c) => {
      await walkToMission(c, ROUTES.scamsToMerchant, 12)
      await makeMistake(c, 12)
    },
  },
  'scams-mistake': {
    prepare: async (c) => {
      await prepareMission(c, 'scams', [5, 7], 12)
      await makeMistake({ ...c, turbo: true }, 12)
    },
    run: (c) => mistakeToFresh(c, 12),
  },
  'mission-scams': {
    prepare: (c) => prepareMission(c, 'scams', [5, 7], 12),
    run: (c) => playMission(c, 12),
  },
  'scams-complete': {
    run: async (c) => {
      await resultToClosed(c)
      await hold(c, 'hudHold')
      await waitFor(() => !useUI.getState().transitioning, { signal: c.signal, label: 'transition end' })
      goToScene('final')
      await sceneReady(c, 'final')
    },
  },
  final: {
    prepare: (c) => resetTo(c, 'final', [5, 7, 12], { hero: true }),
    run: (c) => walkToMission(c, ROUTES.finalToGlitch, 19),
  },
  'mission-final': {
    prepare: (c) => prepareMission(c, 'final', [5, 7, 12], 19),
    run: (c) => playMission(c, 19),
  },
  'final-complete': {
    run: async (c) => {
      await hold(c, 'resultHold')
      const cont = await waitFor(() => $<HTMLButtonElement>('.mx-root .mx-result .mx-btn:not(.mx-btn-gold)'), { signal: c.signal, label: 'result continue' })
      await pickClick(cont, c)
      await waitFor(() => useUI.getState().activeMission === null, { signal: c.signal, label: 'mission closed' })
      await waitFor(() => $('.vc-root .vc-title'), { signal: c.signal, timeoutMs: 15000, label: 'victory celebration' })
      await hold(c, 'celebrateHold')
      const cert = await waitFor(() => $<HTMLButtonElement>('.vc-cert-btn'), { signal: c.signal, label: 'certificate button' })
      await pickClick(cert, c)
      const nick = await waitFor(() => $<HTMLButtonElement>('.mx-root .mx-cert-nicks button'), { signal: c.signal, timeoutMs: 15000, label: 'nickname picker' })
      await pickClick(nick, c)
      await waitFor(() => $('.mx-root .mx-cert'), { signal: c.signal, label: 'certificate' })
      await hold(c, 'settle')
    },
  },
  certificate: {
    run: async (c) => {
      await hold(c, 'certHold')
      endCelebration()
    },
  },
}
