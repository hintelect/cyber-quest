// Packs the curated models from assets_raw/ (KayKit Rogue_Hooded + Poly Haven props) into single .glb files under public/assets/models/<pack>/.
// Run: node scripts/build-models.mjs   (assets_raw/ is read-only input)
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, getBounds, meshopt, prune, resample, simplify, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { POLYHAVEN } from './polyhaven-list.mjs'
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

const RAW = 'assets_raw'
const OUT = 'public/assets/models'
const CHR = `${RAW}/KayKit-Character-Pack-Adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf`


// Only the hooded NPC is still used from KayKit; the scenery uses Poly Haven props (below).
const LIST = [{ pack: 'characters', src: `${CHR}/Rogue_Hooded.glb`, out: 'Rogue_Hooded', character: true }]

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
let total = 0
const rows = []
for (const it of LIST) {
  if (!it.src || !fs.existsSync(it.src)) {
    console.log('MISSING', it.out)
    continue
  }
  const doc = await io.read(it.src)
  const root = doc.getRoot()
  if (it.character) {
    // keep a small set of animations and drop the held weapons
    const keep = new Set(['Idle', 'Unarmed_Idle', 'Interact', 'Walking_A', 'Cheer'])
    for (const a of root.listAnimations()) if (!keep.has(a.getName())) {
        a.listChannels().forEach((c) => c.dispose())
        a.listSamplers().forEach((x) => x.dispose())
        a.dispose()
      }
    for (const n of root.listNodes()) if (/Knife|Crossbow|Throwable/.test(n.getName())) n.dispose()
  }
  await doc.transform(
    ...(it.character ? [resample()] : []),
    dedup(),
    prune(),
    textureCompress({ encoder: sharp, resize: [1024, 1024] }),
  )
  const dir = path.join(OUT, it.pack)
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `${it.out}.glb`)
  await io.write(file, doc)
  const sz = fs.statSync(file).size
  total += sz
  rows.push(`${it.pack}/${it.out}.glb ${(sz / 1024).toFixed(0)}KB`)
}
console.log(rows.join('\n'))
console.log('TOTAL', (total / 1048576).toFixed(2), 'MB', rows.length, 'files')

// ---------------------------------------------------------------- Poly Haven props (node scripts/fetch-polyhaven.mjs first)
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const MAX_TRIS = 15000
const PLANT_TRIS = 20000
const PLANTS = /shrub|fern|flower|periwinkle|potted_plant/
let phTotal = 0
for (const [name, tex] of Object.entries(POLYHAVEN)) {
  const src = `assets_raw/polyhaven/${name}/${name}_1k.gltf`
  if (!fs.existsSync(src)) {
    console.log('MISSING', name)
    continue
  }
  const doc = await io.read(src)
  const root = doc.getRoot()
  const count = () => {
    let t = 0
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) t += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3
    return t
  }
  const before = count()
  const target = PLANTS.test(name) ? PLANT_TRIS : MAX_TRIS
  const steps = [weld()]
  if (before > target) steps.push(simplify({ simplifier: MeshoptSimplifier, ratio: target / before, error: 0.02 }))
  steps.push(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 82 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
  await doc.transform(...steps)
  const dir = path.join(OUT, 'polyhaven')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `${name}.glb`)
  await io.write(file, doc)
  const sz = fs.statSync(file).size
  phTotal += sz
  const b = getBounds(root.listScenes()[0])
  console.log(`polyhaven/${name}.glb ${(sz / 1024).toFixed(0)}KB tris ${Math.round(before)} -> ${Math.round(count())} size ${b.max.map((v, i) => (v - b.min[i]).toFixed(2)).join('x')}`)
}
console.log('POLYHAVEN TOTAL', (phTotal / 1048576).toFixed(2), 'MB')
