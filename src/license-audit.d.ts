// Keep these shapes in sync with scripts/license-audit.d.mts (a test pins the field names).
declare module 'virtual:license-audit' {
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
  const data: LicenseAudit
  export default data
}
