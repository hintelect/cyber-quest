// Downloads the KayKit (CC0) source packs into assets_raw/ (raw input, gitignored).
// Source: official GitHub https://github.com/KayKit-Game-Assets
// Run: node scripts/fetch-kaykit.mjs
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

// Only the character pack is used today (Rogue_Hooded NPC). The other packs were evaluated and rejected
// by the owner (too flat / low-poly); add them back here if ever needed.
const REPOS = ['KayKit-Character-Pack-Adventures-1.0']

fs.mkdirSync('assets_raw', { recursive: true })
for (const repo of REPOS) {
  const dir = path.join('assets_raw', repo)
  if (fs.existsSync(dir)) {
    console.log('exists', dir)
    continue
  }
  console.log('cloning', repo)
  execFileSync('git', ['clone', '--depth', '1', `https://github.com/KayKit-Game-Assets/${repo}.git`, dir], { stdio: 'inherit' })
}
