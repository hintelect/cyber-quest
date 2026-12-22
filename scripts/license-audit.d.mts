import type { Plugin } from 'vite'

export type AssetEntry = {
  asset: string
  source: string
  license: string
  publicUse: string
  commercialUse: string
  attribution: string
}
export type NpmEntry = {
  name: string
  version: string
  license: string
  copyright: string
  scope: string
  inBundle: string
}
export type LicenseAudit = { assets: AssetEntry[]; npm: NpmEntry[] }

export const ASSET_HEADER: readonly string[]
export const NPM_HEADER: readonly string[]
export const VIRTUAL_ID: 'virtual:license-audit'

export class LicenseAuditError extends Error {}
export function parseLicenseAudit(markdown: string): LicenseAudit
export function licenseAuditModule(opts?: { source?: string }): Plugin
