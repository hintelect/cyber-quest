// Downloads the Poly Haven (CC0) props into assets_raw/polyhaven/<name>/ (raw input, gitignored). Run: node scripts/fetch-polyhaven.mjs
import fs from 'node:fs'
import path from 'node:path'
import { POLYHAVEN } from './polyhaven-list.mjs'

const RES = '1k'
for (const name of Object.keys(POLYHAVEN)) {
  const dir = path.join('assets_raw/polyhaven', name)
  if (fs.existsSync(path.join(dir, `${name}_${RES}.gltf`))) continue
  const files = await (await fetch(`https://api.polyhaven.com/files/${name}`)).json()
  const g = files.gltf?.[RES]?.gltf
  if (!g) {
    console.log('NO GLTF', name)
    continue
  }
  fs.mkdirSync(dir, { recursive: true })
  const get = async (url, rel) => {
    const out = path.join(dir, rel)
    fs.mkdirSync(path.dirname(out), { recursive: true })
    fs.writeFileSync(out, Buffer.from(await (await fetch(url)).arrayBuffer()))
  }
  await get(g.url, path.basename(g.url))
  for (const [rel, v] of Object.entries(g.include ?? {})) await get(v.url, rel)
  console.log('ok', name)
}
