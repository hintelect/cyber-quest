// Shrinks the Poly Haven textures and the visible sky for faster first load. Run: node scripts/optimize-textures.mjs
//   textures: assets_raw/polyhaven-src/textures/<name>/<name>_<kind>_<res>.jpg  ->  public/assets/textures/<name>/<name>_<kind>_<res>.webp
//   sky:      assets_raw/polyhaven-src/hdri/<name>_2k.hdr (Radiance RGBE)       ->  public/assets/hdri/<name>_2k.jpg (LDR sRGB equirect)
// Missing sources are downloaded from the Poly Haven API (CC0). The 1k .hdr used for lighting is copied as is.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const SRC = 'assets_raw/polyhaven-src'
const OUT = 'public/assets'
const SKY = 'kloofendal_48d_partly_cloudy_puresky'
// The sky JPG stores linear radiance / SKY_SCALE (the sun and cloud highlights reach >50); SceneKit sets backgroundIntensity = SKY_SCALE to undo it.
const SKY_SCALE = 4

// [name, source res, output res (null = keep), webp quality per kind]
const TEXTURES = [
  ['patterned_paving_02', '2k', '2k'],
  ['rectangular_paving', '1k', '1k'],
  ['castle_wall_varriation', '1k', '1k'],
  ['leafy_grass', '1k', '1k'],
  ['brown_planks_05', '1k', '1k'],
  ['roof_slates_02', '1k', '1k'],
]
const KINDS = { diff: { api: 'Diffuse', q: 82 }, nor_gl: { api: 'nor_gl', q: 90 }, arm: { api: 'arm', q: 82 } }
const SIZE = { '1k': 1024, '2k': 2048 }

const files = {}
async function polyhaven(name) {
  return (files[name] ??= await (await fetch(`https://api.polyhaven.com/files/${name}`)).json())
}
async function ensure(file, getUrl) {
  if (fs.existsSync(file)) return
  const url = await getUrl()
  console.log('download', url)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, Buffer.from(await (await fetch(url)).arrayBuffer()))
}
const kb = (f) => `${(fs.statSync(f).size / 1024).toFixed(0)} KB`

for (const [name, srcRes, outRes] of TEXTURES) {
  for (const [kind, { api, q }] of Object.entries(KINDS)) {
    const src = `${SRC}/textures/${name}/${name}_${kind}_${srcRes}.jpg`
    await ensure(src, async () => (await polyhaven(name))[api][srcRes].jpg.url)
    const out = `${OUT}/textures/${name}/${name}_${kind}_${outRes}.webp`
    fs.mkdirSync(path.dirname(out), { recursive: true })
    await sharp(src).resize(SIZE[outRes], SIZE[outRes], { fit: 'fill' }).webp({ quality: q, effort: 6 }).toFile(out)
    console.log(out, kb(src), '->', kb(out))
  }
}

// ---- sky: decode the 2k RGBE .hdr, scale by 1/SKY_SCALE, clamp, encode as sRGB JPEG
function readHdr(buf) {
  let pos = 0
  const line = () => {
    let s = ''
    while (buf[pos] !== 10) s += String.fromCharCode(buf[pos++])
    pos++
    return s
  }
  while (line() !== '') {} // header up to the blank line
  const [, h, , w] = line().split(' ') // "-Y 1024 +X 2048"
  const W = +w
  const H = +h
  const px = new Float32Array(W * H * 3)
  const scan = new Uint8Array(W * 4)
  for (let y = 0; y < H; y++) {
    if (buf[pos] !== 2 || buf[pos + 1] !== 2 || ((buf[pos + 2] << 8) | buf[pos + 3]) !== W) throw new Error('only RLE .hdr supported')
    pos += 4
    for (let c = 0; c < 4; c++) {
      let x = 0
      while (x < W) {
        let n = buf[pos++]
        if (n > 128) {
          n -= 128
          const v = buf[pos++]
          while (n--) scan[x++ * 4 + c] = v
        } else {
          while (n--) scan[x++ * 4 + c] = buf[pos++]
        }
      }
    }
    for (let x = 0; x < W; x++) {
      const e = scan[x * 4 + 3]
      const f = e ? Math.pow(2, e - 136) : 0
      const i = (y * W + x) * 3
      px[i] = scan[x * 4] * f
      px[i + 1] = scan[x * 4 + 1] * f
      px[i + 2] = scan[x * 4 + 2] * f
    }
  }
  return { W, H, px }
}
const toSrgb = (v) => {
  const c = Math.min(1, Math.max(0, v / SKY_SCALE))
  return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055
}

const hdr2k = `${SRC}/hdri/${SKY}_2k.hdr`
await ensure(hdr2k, async () => (await polyhaven(SKY)).hdri['2k'].hdr.url)
const { W, H, px } = readHdr(fs.readFileSync(hdr2k))
let clipped = 0
const rgb = Buffer.alloc(W * H * 3)
for (let i = 0; i < px.length; i++) {
  if (px[i] > SKY_SCALE) clipped++
  // +-0.5 LSB of dither keeps the smooth sky gradient free of banding
  rgb[i] = Math.max(0, Math.min(255, Math.round(toSrgb(px[i]) * 255 + (Math.random() - 0.5))))
}
console.log(`sky ${W}x${H}: ${((clipped / px.length) * 100).toFixed(3)} % of channel values above the encodable range (clipped)`)
const skyOut = `${OUT}/hdri/${SKY}_2k.jpg`
await sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 95, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(skyOut)
console.log(skyOut, kb(hdr2k), '->', kb(skyOut))
