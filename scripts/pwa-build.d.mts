import type { Plugin } from 'vite'

export type SwConfig = {
  version: string
  shellCache: string
  assetsCache: string
  precache: string[]
  runtimePrefixes: string[]
}

export const PWA_PUBLIC_FILES: readonly string[]
export function buildPrecacheList(bundleFileNames: string[], publicFiles: string[]): string[]
export function listRuntimePrefixes(publicAssetsDir: string): string[]
export function hashDirectory(dir: string): string
export function renderServiceWorker(template: string, config: SwConfig): string
export function assertNoPrefixCollision(fileNames: string[], prefixes: string[]): void
export function serviceWorkerPlugin(): Plugin
