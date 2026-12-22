import { Component, type ReactNode } from 'react'
import { loadingFailed } from '../state/loading'

/** Catches anything that throws out of the Canvas; the loading overlay (outside) shows the error and retry. */
export default class LoadErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(err: unknown) {
    console.error('[cq] load failed', err)
    loadingFailed()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
