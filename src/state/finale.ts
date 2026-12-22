import { create } from 'zustand'

type FinaleState = {
  defeatPlaying: boolean
  celebrating: boolean
}

/**
 * In-memory only (never persisted).
 * - `defeatPlaying`: true while the 3D Glitch defeat sequence runs, so the ending waits for it.
 * - `celebrating`: true while the winner celebration overlay (and its certificate step) is on screen.
 *
 * Invariant: `defeatPlaying` is raised in the same synchronous `useProgress.subscribe` listener as the
 * stage-6 completion (see GlitchNpc). The hand-off is one `setState({ defeatPlaying: false, celebrating: true })`,
 * so no React commit ever sees both false between the defeat and the celebration. This avoids the one-commit
 * edge that `UnlockBurst` latches on.
 */
export const useFinale = create<FinaleState>()(() => ({ defeatPlaying: false, celebrating: false }))

export const endCelebration = () => useFinale.setState({ celebrating: false })
