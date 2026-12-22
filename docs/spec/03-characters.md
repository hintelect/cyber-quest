# 03 - Characters (player, robot helper, NPCs, 2D avatars)

Scope: everything that has a body and a face. The player kid (boy / girl, customisable), the floating robot helper and its speech bubble, the five 3D NPCs (hooded scammer, gamer, merchant, lifeguard, Glitch), the HUD SVG avatar and the 2D SVG mission avatars.

Conventions used in this file:
- World units are metres. Three.js / React Three Fiber (R3F) coordinates: +Y up, **local +Z = "forward" (face direction) for every character**, +X = character's left side in model space (the model is mirrored by `sd = -1 / +1` loops, `sd` = "side").
- "Primitive" notation: `capsule(r, len)` = `capsuleGeometry args={[r, len, capSegs, radialSegs]}` (total height = len + 2r); `sphere(r)`, `cyl(rTop, rBottom, h)`, `torus(R, tube)`, `box(w,h,d)`. Segment counts are given in `(…)` where they matter. Defaults: `roughness` is given per material; `meshStandardMaterial` unless stated.
- "glow" = `meshStandardMaterial` with `color = emissive = X`, an `emissiveIntensity`, and `toneMapped = false` (the scene has a bloom post-effect that picks these up; the Canvas uses `NoToneMapping`).
- Bulgarian text is verbatim. Gendered strings are written `готов / готова` (code: `g(masculine, feminine)` or `useG()`).
- Source files: `src/game/Character.tsx`, `src/game/Player.tsx`, `src/game/PlayerHead.tsx`, `src/game/tint.ts`, `src/state/profile.ts`, `src/ui/Avatar.tsx`, `src/ui/HeroPicker.tsx`, `src/ui/StartScreen.tsx`, `src/game/Robot.tsx`, `src/game/ScammerNpc.tsx`, `src/game/GamerNpc.tsx`, `src/game/MerchantNpc.tsx`, `src/game/BrowsingStations.tsx` (`LifeguardNpc`), `src/game/GlitchNpc.tsx`, `src/ui/missions/{Scammer,Gamer,Merchant,Lifeguard,Glitch}.tsx`.

---------------------------------------------------------------------------

## 1. Shared helpers

### 1.1 `tone(hex, k)` - src/game/tint.ts

```ts
export function tone(hex: string, k: number): string {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16)
  const ch = (v: number) => Math.round(Math.max(0, Math.min(255, v * k))).toString(16).padStart(2, '0')
  return '#' + ch((n >> 16) & 255) + ch((n >> 8) & 255) + ch(n & 255)
}
```

A plain brightness scale in sRGB space: each channel byte is multiplied by `k` and clamped to 0..255; `k = 1` returns the input unchanged, `k < 1` darkens, `k > 1` lightens. (History: an earlier version multiplied in linear space and wrote the result back as sRGB, which darkened every colour - e.g. `tone('#6b3b1c', 1)` gave `#250b03` - so skin looked orange-tan and hair almost black. That bug is fixed; the k values below were re-tuned for the correct function.)

Call sites and k values:

| use | k |
|---|---|
| skin (face, ears, shins, forearms) | 1 (the swatch); nose / neck 0.93 |
| boy hair cap | 1 (swatch); tufts `HAIR_TONE_K = [0.8, 0.87, 0.94, 1, 1.07, 1.15]`; highlights `HAIR_LIGHT_K = [1.2, 1.27, 1.35]`; bouncy top tufts 1.3 / 1.1 / 1.2 |
| girl hair | base = swatch; back panel 0.8; light tufts / clip-side highlight 1.15 |
| eyebrows (3D and SVG) | 0.5 of hair |
| hoodie hem / collar / girl skirt | 0.75 / 0.85 / 0.75 |
| HUD avatar | hair 0.8 / 1 / 1.08 / 1.15 / 1.25 (boy curls), 0.8 / 1 / 1.15 (girl); face = skin; neck / nose 0.93; neck-opening 0.75 hoodie; brows 0.5 |

Callers pass the result through three's colour management as an sRGB hex (a `color="#..."` prop or `paint()`), so the on-screen colour matches the swatch. `paint()` in PlayerHead converts a hex with `new THREE.Color(hex)` and writes the linear floats into a `color` vertex attribute.

### 1.2 `shieldShape()` - src/game/shapes.ts

2D `THREE.Shape`, about 1 wide x 1.3 tall, centred near origin: `moveTo(-0.5,0.55) -> lineTo(0.5,0.55) -> lineTo(0.5,0.05) -> bezierCurveTo(0.5,-0.35, 0.2,-0.6, 0,-0.75) -> bezierCurveTo(-0.2,-0.6, -0.5,-0.35, -0.5,0.05) -> lineTo(-0.5,0.55)`. Extruded (`ExtrudeGeometry`) with `{ depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 }` for the player's backpack and the robot's chest.

### 1.3 `shortestAngle(from, to)` - src/game/math.ts

`d = (to - from) % 2π; if d > π: d -= 2π; if d < -π: d += 2π; return d`. Used for smooth turning everywhere: `heading += shortestAngle(heading, target) * (1 - exp(-rate*dt))` with `dt = min(rawDt, 0.05)`.

### 1.4 `runtime.player` - src/game/runtime.ts

Mutable singleton `{ x, z, heading }` written by `Player` every frame; NPCs/robot read it to face the player.

---------------------------------------------------------------------------

## 2. Player profile and customisation (src/state/profile.ts)

```ts
export const PROFILE_KEY = 'cyberquest.profile.v1'     // localStorage
export type Gender = 'boy' | 'girl'
export interface HeroColors { hoodie: string; hair: string; skin: string; shoes: string }  // '#rrggbb'
```

Persisted JSON: `{ "gender": "boy"|"girl"|null, "colors": { hoodie, hair, skin, shoes } }`.

### 2.1 Default colours per gender

| | hoodie | hair | skin | shoes |
|---|---|---|---|---|
| boy | `#2f6bff` | `#6b3b1c` | `#f2b98f` | `#1f4fe0` |
| girl | `#7c4dff` | `#94622f` | `#f2b98f` | `#7c4dff` |

### 2.2 Swatch palette (exact order = display order)

| part (Bulgarian row label) | swatches |
|---|---|
| hoodie ("Суитшърт") - 8; also drives the girl's skirt | `#2f6bff #7c4dff #ff5fa2 #ef4444 #ff8a1f #ffc83d #22c55e #14b8a6` |
| hair ("Коса") - 7 | `#4a2a14 #6b3b1c #94622f #e0b552 #1d1a1f #c2501c #8b5cf6` (last = "fun" violet) |
| skin ("Кожа") - 5 | `#fbd9bd #f2b98f #d99a6c #a86b43 #6e4228` |
| shoes ("Обувки") - 7 | `#1f4fe0 #7c4dff #ef4444 #ff8a1f #22c55e #2d3138 #ff5fa2` |

⚠ Spec drift: REFINE_SPEC section 16/Customization says "hair (6 + 1 fun)" and "shoes (6)"; the code has 7 hair swatches (6 natural + 1 fun) - consistent - and 7 shoe swatches.

### 2.3 Store (zustand, `useProfile`)

State `{ gender: Gender|null, colors: HeroColors }` plus actions:
- `setGender(g)`: `colors = colorsForSwitch(colors, oldGender, g)`, save, set.
- `setColor(k, v)`: replace one colour, save, set.
- `setColors(c)`: replace all four, save, set.
- `colorsForSwitch(colors, from, to)`: if `colors` equals (all 4 fields) `DEFAULT_COLORS[from ?? 'boy']` -> return `DEFAULT_COLORS[to]`; otherwise keep the customised colours. (Untouched defaults follow the new hero type; customised colours stay.)
- `load()` at module init: read `localStorage[PROFILE_KEY]`; `gender` valid only if exactly `'boy'|'girl'` else `null`; each colour kept only if it is a string matching `/^#[0-9a-f]{6}$/i` else falls back to `DEFAULT_COLORS[gender ?? 'boy'][k]`. No stored profile (or parse/storage error) -> `{ gender: null, colors: DEFAULT_COLORS.boy }`. `save()` swallows storage errors.
- `gender === null` means "no hero chosen yet": the start screen is shown and `isInputBlocked()` is true (player cannot move). The 3D Player falls back to `'boy'` (`useProfile(s=>s.gender) ?? 'boy'`).

### 2.4 Gendered text helpers

- `g(m, f)` (non-hook): returns `f` when `gender === 'girl'`, else `m` (also when no choice yet).
- `useG()` (hook): returns a `g` bound to the current gender and re-renders on switch. Components that build robot lines use `useMemo(..., [missions, gender])` so lines refresh on a live switch.

### 2.5 Randomize ("🎲 Изненадай ме")

`setColors({ hoodie: r(SWATCHES.hoodie), hair: r(SWATCHES.hair), skin: r(SWATCHES.skin), shoes: r(SWATCHES.shoes) })` where `r(a) = a[floor(random()*a.length)]` (independent uniform pick per part, gender-independent), then `play('tap')`.

### 2.6 How colours are applied

| colour | 3D (Character.tsx / PlayerHead.tsx) | HUD SVG (Avatar.tsx) |
|---|---|---|
| hoodie | torso & sleeves = hoodie; hem ring = tone(h,0.75); hood collar = tone(h,0.85); **girl skirt = tone(h,0.75)** | hoodie body = hoodie; neck-opening shape = tone(h,0.75) |
| hair | all hair geometry derived from it with `tone(hair,k)`; brows `tone(hair,0.5)`; pigtail meshes | all hair shapes `tone(hair,k)`; brows `tone(hair,0.5)` |
| skin | head, ears, shins, forearms; nose `tone(skin,0.93)` | face = skin, ears = skin, neck `tone(skin,0.93)`, nose `tone(skin,0.93)` |
| shoes | shoe sphere only (sole and sock stay `#f4f7ff`) | not shown |

Fixed (not customisable): shorts `#2b2540` (girl) / `#2d3138` (boy); socks and soles `#f4f7ff`; gloves/hands `#2b2f3a`; backpack `#3a4660`; girl bows/bands purple (see 3.5).

Derived shades of every hoodie swatch use `tone(hoodie, k)` (plain sRGB scale, see 1.1): hem x0.75, collar x0.85, girl skirt x0.75. Hair derived tones: base = swatch, darker tufts x0.8, highlights x1.15, brows x0.5 (see 1.1 table and 3.3/3.4).

### 2.7 Customisation UI (src/ui/HeroPicker.tsx, src/ui/StartScreen.tsx)

Used both by the first-launch **StartScreen** and by the HUD **"Смени героя"** modal (opened by clicking the HUD avatar button, `aria-label="Смени героя"`).

- `HeroCustomizer({gender,onPick,onDoubleClick})`: a row `flex items-stretch justify-center gap-[1.2em]`, height `22.5em`: **HeroCards** (left column) | **BigPreview** (15em wide) | **Swatches** (20.5em wide).
- **HeroCards**: `role="radiogroup" aria-label="Герой"`; two buttons (`role="radio"`, class `hero-card`, width 8.6em), order `['boy','girl']`, labels `Момче` / `Момиче`. Each card has a 8.2em-tall live `HeroPreview` Canvas (dpr [1,1.5], camera fov 30 at [0,0.95,3.7], `lookAt(0,0.74,0)`, `NoToneMapping`, transparent, pointer-events none) rendering `<Character gender animate colors>`; the selected card uses the stored colours, the other card uses `DEFAULT_COLORS[gd]`. Click = pick; double-click = confirm/start (optional prop).
- **BigPreview**: `hero-big` panel (15em wide, full height, rounded 1.2em, `touch-none`, cursor grab). Canvas dpr [1,1.75], camera fov 28 at [0,0.9,4.2], `lookAt(0,0.72,0)`. Inside a `Turntable` group: `rotation.y = auto + drag.offset`; `auto += min(dt,0.05)*0.6` while not dragging; pointer drag adds `dx * 0.012` rad per px (pointer capture). The character gets `animate rotate={false}` (idle walk, no self-rotation).
- Lights for all previews: `ambientLight 1.3`, `hemisphereLight ['#cfe8ff','#6a5a7a', 0.9]`, `directionalLight [2.5,3.5,3] 2.4`, `directionalLight [-3,1.5,-2] 0.8 color '#9fc8ff'`.
- **Swatches**: for each of the 4 rows (labels `Суитшърт`, `Коса`, `Кожа`, `Обувки`): title (`font-black`, colour `#cfe3ff`, 1.05em) and a `role="radiogroup"` of round buttons (`role="radio"`, `aria-label` = hex, `aria-checked` when `colors[key].toLowerCase() === swatch`). Click: if not already selected `play('tap')`, `setColor`. After the rows: button with the verbatim text `🎲 Изненадай ме`.
- CSS `.swatch`: 1.9em circle, border `0.16em solid rgba(255,255,255,0.55)`, shadow `0 0.1em 0.3em rgba(0,0,0,0.4)`, hover scale 1.12; selected: border `#fff`, scale 1.1, box-shadow `0 0 0 0.16em #ffd75a, 0 0 0.9em 0.15em rgba(255,210,90,0.95)`. `.hero-big`: background `radial-gradient(ellipse at 50% 35%, rgba(70,110,190,0.55), rgba(14,26,58,0.9))`, border `0.2em solid rgba(130,190,255,0.4)`.
- **Keys** (`useHeroKeys`): `ArrowLeft` -> pick `boy`, `ArrowRight` -> pick `girl`, `Enter`/`NumpadEnter` -> confirm (default prevented).
- **StartScreen** (shown while `gender === null`; fixed inset-0, `z-[60]`, `bg-[rgba(4,10,30,0.6)] backdrop-blur-md`, font-size `clamp(10px, min(0.95vw, 1.75vh), 17px)`): title banner with shield icon (`/assets/icons/shield.png`, 2.9em) + gold text `Cyber Quest` (3em); ribbon `Избери своя герой!`; `HeroCustomizer`; button `Започни!` (`autoFocus`, 16em wide); hint `← → избери · Enter започни`. Local `sel` state starts `'boy'`. Picking a card: ignore if same, `play('tap')`, `setColors(colorsForSwitch(colors, sel, gd))`, `setSel(gd)` (so defaults follow, customised stay). Start: `play('interact')`, `setGender(sel)` (this persists and dismisses the screen).
- **HeroModal** ("Смени героя", `Backdrop title="Смени героя" wide`): `HeroCustomizer` for the current gender; picking a different card -> `play('tap')` + `setGender` immediately; button `Готово` (autoFocus) closes (`closeModal`); `useHeroKeys` with Enter = close.

---------------------------------------------------------------------------

## 3. The player character (src/game/Character.tsx, PlayerHead.tsx)

```ts
interface CharacterRig {                       // mutable animation state owned by the driver
  body, legL, legR, armL, armR: MutableRefObject<THREE.Group|null>
  walkT: MutableRefObject<number>              // walk phase (radians)
  walkAmt: MutableRefObject<number>            // 0..1 walking blend
}
useCharacterRig(): CharacterRig                // creates the refs
<Character gender animate? rotate?=animate rig? colors? />
<PlayerHead gender hair skin walkT walkAmt />
```

- Height about 1.4 m (feet at y = 0 of the Character group, head centre y = 1.15, hair tops around y ~1.45). Outer `<group ref={root}>` -> inner `<group ref={rig.body}>` containing everything.
- Colours come from `colors` prop, or else the profile store (`useProfile(s => s.colors)`).
- Without `rig` and with `animate` (menu previews): idle animation (see 3.7). With `rig` the owner (Player) drives the pose.
- Local derived palette in `Character`: `shirt = hoodie`, `hem = tone(hoodie,0.82)`, `collar = tone(hoodie,0.9)`, `sleeve = hoodie`, `skirt = tone(hoodie,0.48)`, `shorts = girl ? '#2b2540' : '#2d3138'`, `shoes = col.shoes`, `SKIN = col.skin`.

### 3.1 Body parts (identical for boy and girl unless stated)

All meshes `castShadow` unless marked "no shadow".

| part | primitive | position (parent) | scale / rotation | material |
|---|---|---|---|---|
| Leg pivot x2 (L x=-0.1, R x=+0.1) | group (ref legL/legR) | [x, 0.58, 0] (body) | rotates around X when walking | - |
| thigh/shorts | capsule(0.085, 0.1; caps 8, radial 20) | [0,-0.13,0] (leg) | - | shorts colour, rough 0.75 |
| shin | capsule(0.05, 0.1; 8,16) | [0,-0.34,0] | - | skin, rough 0.6 |
| sock | cyl(0.058, 0.062, 0.05; 16) | [0,-0.455,0] | - | `#f4f7ff`, rough 0.8 |
| shoe | sphere(1; 24,16) | [0,-0.51,0.035] | scale [0.088,0.065,0.15] | shoes colour, rough 0.5 |
| sole | sphere(1; 24,12), no shadow | [0,-0.565,0.035] | scale [0.093,0.025,0.157] | `#f4f7ff`, rough 0.6 |
| Skirt (girl only) | open-ended cyl(0.165, 0.255, 0.16; radial 28, height 1, openEnded) | [0,0.57,0] (body) | - | skirt colour, rough 0.75, `DoubleSide` |
| Torso (hoodie) | capsule(0.17, 0.2; 10,24) | [0,0.8,0] | scale [1.08,1,0.8] | hoodie, rough 0.7 |
| Hem ring | torus(0.17, 0.02; 10,28), no shadow | [0,0.66,0.02] | scale [1.1,1,0.84]; no rotation (ring stands in the XY plane) | hem tone, rough 0.7 |
| Hood collar | torus(0.115, 0.055; 12,28) | [0,1.0,-0.03] | rotation x = π/2.3 | collar tone, rough 0.7 |
| Backpack group | group | [0,0.8,-0.205] | - | - |
| Backpack body | drei `RoundedBox` args [0.3,0.36,0.14], radius 0.05, smoothness 4 | [0,0,0] | - | `#3a4660`, rough 0.6 |
| Shield on backpack | extruded shieldShape (see 1.2) | [0,0,-0.08] (backpack) | rotation y = π (faces backwards), uniform scale 0.2 | `color #9fe3ff`, `emissive #3bc8ff`, `emissiveIntensity 2.2`, `toneMapped=false` (glows/blooms), no shadow |
| Straps x2 | capsule(0.018, 0.34; 4,8), no shadow | [sd*0.09, 0.9, -0.01] (body) | rotation [0.15, 0, sd*0.05] | `#2c3550`, rough 0.7 |
| Arm pivot x2 (L x=-0.255, R x=+0.255) | group (ref armL/armR) | [x, 0.95, 0] | rotates around X when walking | - |
| upper arm / sleeve | capsule(0.062, 0.12; 8,16) | [0,-0.1,0] (arm) | - | sleeve = hoodie, rough 0.7 |
| forearm | capsule(0.045, 0.1; 8,16) | [0,-0.26,0] | - | skin, rough 0.6 |
| hand/glove | sphere(0.052; 16,12) | [0,-0.37,0.01] | - | `#2b2f3a`, rough 0.6 |
| Head | `<PlayerHead>` | group at [0,1.15,0] | see 3.2 | - |

### 3.2 Head construction (src/game/PlayerHead.tsx)

Constants: `R = 0.2` (head radius), `YS = 1.03` (vertical stretch), `SWEEP = 1` (fringe sweeps toward +X), `deg(d)=d*π/180`.

Helpers:
- `dirOf(theta, phi)` = unit vector `(sinθ sinφ, cosθ, sinθ cosφ)`; θ polar angle from +Y, φ azimuth with 0 = front (+Z) rotating toward +X.
- `onHead(az, el, r)` places things on the head surface: `pos = [r sin(az) cos(el), r sin(el) * YS, r cos(az) cos(el)]`, `rot = Euler(-el, az, 0, 'YXZ')` (so +Z of the child points out of the head).
- `teardrop(seg=12, rings=9)`: `SphereGeometry(1, seg, rings)` with every vertex X,Z multiplied by `f = 1 - 0.5 * ((y+1)/2)^1.2` -> root at y=-1 (wide), tip at y=+1 (narrow).
- `paint(geometry, hex)`: adds a `color` vertex attribute with the colour (via `new THREE.Color(hex)`) on every vertex.
- `rng(seed)`: mulberry32 variant: `s=(s+0x6d2b79f5)>>>0; t=s; t=imul(t^(t>>>15), t|1); t^=t+imul(t^(t>>>7), t|61); return ((t^(t>>>14))>>>0)/4294967296`. Hair uses `rng(7)`. (Exact random streams need not be reproduced; a similar-looking distribution is enough.)

Head parts (head-local space, origin = head centre):

| part | primitive | placement | material |
|---|---|---|---|
| Head | sphere(R=0.2; 32,24) | origin, scale [1, 1.03, 1] | skin, rough 0.55 |
| Ears x2 | sphere(0.045; 14,12) | [sd*0.195, -0.02, -0.005], scale [0.55, 1, 0.8] | skin, rough 0.6, no shadow |
| Nose | sphere(0.02; 12,10) | `onHead(0, -0.25, R*0.985)`, scale [1, 0.9, 0.85] | `tone(skin,0.93)`, rough 0.6 |
| Cheeks x2 | circleGeometry(0.028; 24) | `onHead(sd*0.68, -0.27, R*1.004)`, scale [1.25, 0.85, 1] | meshBasic `#ff6f91`, transparent, opacity 0.42, depthWrite false, toneMapped false |
| Brows x2 | capsule(0.0085, 0.04; 6,10) | group at `onHead(sd*0.43, 0.3, R*0.995)`; capsule rotated z = `π/2 - sd*0.2` ("raised, gently arched") | `tone(hair,0.8)`, rough 0.7 |

**Eyes** (the face's main feature; "big friendly eyes"): one group per side at `onHead(sd*0.4, -0.02, R*0.93)` (az 0.4 rad, el -0.02, radius 0.186), an inner group (the one that blinks) containing:
1. sclera: sphere(1; 20,16), scale [0.048, 0.06, 0.024], `#ffffff`, rough 0.25.
2. iris: sphere(1; 20,16), position [sd*-0.002, -0.004, 0.013], scale [0.034, 0.042, 0.012], `#7a4a22`, rough 0.3.
3. pupil: sphere(1; 16,12), position [sd*-0.002, -0.004, 0.021], scale [0.018, 0.024, 0.008], `#0a0a10`, rough 0.2.
4. big highlight: sphere(0.0078; 10,8), position [0.011, 0.014, 0.03], z-scale 0.5, `meshBasicMaterial #ffffff`, toneMapped false.
5. small highlight: sphere(0.0038; 8,6), position [-0.009, -0.016, 0.028], z-scale 0.5, same basic white.
6. **girl only - lashes**: for `a = [0.35, 0.7]`, index k=0,1: capsule(0.0058, 0.026; 4,6) at [sd*(0.052 + k*0.004), 0.034 - k*0.012, 0.012], rotation z = `-sd*(0.5 + a)`, `#3a1c08`, rough 0.7.

**Open smile** (group at `onHead(0, -0.52, R)`), four stacked flat `ShapeGeometry` meshes (z offsets avoid z-fighting). Shape maths with `W = 0.05`, `top(x) = -0.004 + 0.008*(x/W)^2`:
- mouth/lip outline: `moveTo(-W, top(-W)); quadraticCurveTo(0, -0.012, W, top(W)); bezierCurveTo(W*0.85, -0.06, -W*0.85, -0.06, -W, top(-W))` (curve divisions 24), geometry translated +0.02 in Y.
- teeth (`tw = 0.04`): `moveTo(-tw, top(-tw)+0.0006); quadraticCurveTo(0, -0.0071, tw, top(tw)+0.0006); lineTo(tw-0.004, top(tw)-0.009); quadraticCurveTo(0, -0.0165, -tw+0.004, top(tw)-0.009); closePath` (16 divisions), translated +0.02 Y.
- tongue: `absellipse(0, -0.031, 0.02, 0.0095)` (20 divisions), translated +0.02 Y.

| layer | geometry | position (in mouth group) | scale | colour / rough |
|---|---|---|---|---|
| lip rim | mouth shape | [0, 0.0016, 0.0012] | [1.14, 1.16, 1] | `#d9737a` / 0.5 |
| mouth interior | mouth shape | [0,0,0.0024] | 1 | `#6e1824` / 0.45 |
| tongue | tongue shape | [0,0,0.0036] | 1 | `#ff8fa3` / 0.45 |
| teeth (upper row) | teeth shape | [0,0,0.0048] | 1 | `#ffffff` / 0.35 |

**Blink**: shared by both eyes. State `{next: 2.5, start: -10}` using `clock.elapsedTime t`: when `t >= next` -> `start = t; next = t + 3 + random()*2` (a blink every 3-5 s, the first at 2.5 s). Blink phase `ph = (t - start)/0.17`; if `0 <= ph <= 1` the inner eye group `scale.y = 1 - 0.92*sin(π*ph)` (0.17 s close/open), else 1.

### 3.3 Boy hair ("fluffy curly swept brown hair") - buildHair(base)

One merged `BufferGeometry` (`mergeGeometries` of all pieces) with per-vertex colours, rendered as ONE mesh: `meshStandardMaterial vertexColors roughness 0.62`, `castShadow`. Rebuilt via `useMemo` when `gender`/`hair` changes.

Palettes from `base = hair`:
- `HAIR_BASE = base` (cap colour, true colour).
- `HAIR_TONES = [0.84, 0.93, 1, 1.09, 1.17, 1.26].map(k => tone(base, k))` (random tuft colours).
- `HAIR_LIGHT = [1.43, 1.57, 1.69].map(k => tone(base, k))` (highlight tufts, chosen with 18% probability by default).

`addTuft(theta, phi, len, wid, sweep, down = 1, lift = 0.25, light = rand() < 0.18)`:
1. `n = dirOf(theta, phi)`; `tDown = (cosθ sinφ, -sinθ, cosθ cosφ)` (down the head); `tAz = (cosφ, 0, -sinφ)` (azimuth tangent).
2. direction `d = normalize(tDown*down + tAz*sweep*SWEEP + n*lift)`.
3. `anchor = n * R*0.97; anchor.y *= YS`; `center = anchor + d*len*0.5 + n*wid*0.2`.
4. orientation = quaternion rotating +Y to `d`; scale `(wid, len*0.5, wid*0.85)`; geometry = `teardrop()` (12x9) transformed by that matrix.
5. colour = `light ? pick(HAIR_LIGHT) : pick(HAIR_TONES)` (uniform random pick).

Pieces, in this order (later pieces overlap earlier ones):
1. **Base cap**: `SphereGeometry(0.213, 36, 22, 0, 2π, 0, deg(84))`, `scale(1, YS, 1.02)`, then `rotateX(-deg(30))` (front hairline high, nape low); colour `HAIR_BASE`.
2. **Layered rings** (shingled). For each ring `{th (polar deg), n, len, wid, sweep, backOnly?}`:
   - `{52, 12, 0.10, 0.060, 0.30}`, `{70, 15, 0.11, 0.058, 0.15}`, `{88, 16, 0.11, 0.056, 0.10}`, `{104, 13, 0.10, 0.050, 0.05, backOnly}`.
   - for i in 0..n-1: `phi = ((i + (rand-0.5)*0.4)/n)*2π - π`; `frontAngle = |phi|` (0 = front, π = back). Skip (`continue`) if `th > 64 && frontAngle < 72°` (keeps the face clear); skip if `th > 76 && 64° < frontAngle < 118°` (keeps ears clear); skip if `backOnly && frontAngle < 105°`. Then `phi += (rand-0.5)*0.1`; `addTuft(deg(th + (rand-0.5)*6), phi, len*(0.85 + rand*0.35), wid*(0.9 + rand*0.25), sweep + (rand-0.5)*0.3)`.
3. **Crown**: 22 tufts: `theta = deg(6 + rand*30)`, `phi = rand*2π`, `len = 0.09 + rand*0.05`, `wid = 0.05 + rand*0.02`, `sweep = 0.7 + rand*0.4`, `down = 0.5`, `lift = 0.45`.
4. **Side tufts above the temples** for `sd = -1, +1`: `(66°, sd*78°, len 0.085, wid 0.05, sweep 0, down 1, lift 0.1)`, `(56°, sd*62°, 0.10, 0.055, sweep sd*0.35, 1, 0.1)`, `(78°, sd*100°, 0.07, 0.045, 0, 1, 0.1)` (sideburn above the ear).
5. **Swept fringe** (to +X), rows `[theta°, phi°, len, wid, sweep]`: `[40,-64,0.12,0.05,0.9] [38,-50,0.13,0.052,0.95] [36,-34,0.14,0.054,1.05] [36,-16,0.15,0.056,1.15] [37,2,0.15,0.056,1.2] [38,20,0.14,0.054,1.0] [40,38,0.12,0.05,0.7] [44,54,0.1,0.05,0.45]` and a shorter lower row `[47,-30,0.1,0.05,1.0] [46,-8,0.1,0.05,1.1] [47,14,0.09,0.05,0.9] [50,34,0.085,0.048,0.5]`; all with `down 1, lift 0.3`; light highlight chance 50% when `-20 < phi < 20` else 20%.
6. **Long swept lock**: `addTuft(34°, -24°, len 0.2, wid 0.052, sweep 1.6, down 0.9, lift 0.3, light = true)`.

**Three bouncy top tufts** (boy only, separate meshes so they can animate): each is a group at `p` with rotation `[tilt0, 0, tilt1]`, containing a teardrop (14x10) mesh at `[0, len*0.4, 0]`, scale `[wid, len*0.5, wid*0.85]`, colour `tone(hair, k)`, rough 0.62, castShadow.

| # | p | tilt [x, z] | len | wid | k | phase |
|---|---|---|---|---|---|---|
| 1 | [0.03, 0.2, 0.02] | [0.25, -0.5] | 0.13 | 0.05 | 1.58 | 0 |
| 2 | [-0.045, 0.195, -0.02] | [-0.15, 0.55] | 0.11 | 0.045 | 1.17 | 1.7 |
| 3 | [0.08, 0.18, -0.05] | [-0.35, -0.95] | 0.10 | 0.042 | 1.28 | 3.1 |

Per frame (t = clock time, w = walkAmt): `idle = sin(t*1.6 + ph)*0.04`, `bounce = sin(walkT*2 + ph)*0.2*w`; `rotation.x = tilt0 + idle + bounce`; `rotation.z = tilt1 + cos(t*1.3 + ph)*0.03 + sin(walkT + ph)*0.08*w`.

### 3.4 Girl hair - buildGirlHair(G_BASE) + accessories

Smooth (no curly clusters). `G_LIGHT = tone(base,1.14)`, `G_DARK = tone(base,0.86)`. Same merged-vertex-colour approach and material as the boy hair (roughness 0.62).
1. **Cap**: `SphereGeometry(0.215, 44, 30, 0, 2π, 0, deg(92))`, `scale(1, YS, 1.02)`, `rotateX(-deg(26))`, colour `G_BASE`.
2. **Back panel** (falls behind the head to the shoulders): unit `SphereGeometry(1, 36, 24)` scaled `(0.205, 0.2, 0.105)` and translated `(0, -0.06, -0.085)`, colour `G_DARK`.
3. **Tufts**: same placement math as the boy's `addTuft` (SWEEP weight passed directly) but flattened: scale `(wid, len*0.5, wid*0.55)`, `teardrop(16,10)`, `down`/`lift` per call.
   - Side-swept fringe `[theta°, phi°, len, wid, sweep]` (all `down 1, lift 0.3`), colour alternating `i % 2 ? G_LIGHT : G_BASE`: `[40,-66,0.13,0.085,0.5] [37,-46,0.15,0.085,0.75] [35,-26,0.16,0.085,0.9] [35,-6,0.165,0.085,1.0] [35,14,0.16,0.085,1.0] [37,34,0.15,0.085,0.85] [40,54,0.13,0.085,0.6]`.
   - Long lock: `(34°, -18°, len 0.2, wid 0.07, sweep 1.5, down 0.9, lift 0.3, G_LIGHT)`.
   - Face-framing locks (in front of the ears) for `sd = ±1`: `(66°, sd*80°, 0.15, 0.06, sweep 0, down 1, lift 0.1, G_BASE)`.
4. **Hair clip / bow on the fringe**: `Bow` (below) in a group at `clipPos = (dirOf(40°, -46°) * R*1.03)` with its Y multiplied by YS (approximately [-0.095, 0.163, 0.092]), oriented by `quaternion.setFromUnitVectors(+Z, clipNormal)`; bow scale 1.
5. **Two pigtails** (animated). For `sd = -1, +1` (index i = 0,1): group at `[sd*0.195, 0.07, -0.05]`, rotation `[0, 0, sd*0.4]`, containing:
   - band: `torus(0.05, 0.018; 10,22)` rotated x = π/2, `#7c4dff`, rough 0.45 (fixed purple, not tied to the hoodie colour);
   - upper lock: teardrop(14,10) at [0,-0.17,0], rotation x = π (wide end up at the band), scale [0.09, 0.19, 0.085], colour `hair`, rough 0.5, castShadow;
   - lower tip: teardrop at [sd*0.012, -0.3, 0.004], rotation [π, 0, -sd*0.08], scale [0.06, 0.12, 0.055], colour `tone(hair,1.14)`, rough 0.5, castShadow;
   - bow: group at [0, 0.005, 0.05] with `Bow s=1.15`.
6. **`Bow({s})`**: group scaled `s`: two lobes `sphere(1; 16,12)` at `[sd*0.03, 0, 0]`, rotation z = `sd*0.3`, scale `[0.034, 0.022, 0.014]`, `#8f5bff` rough 0.4; knot `sphere(0.013; 12,10)` at `[0,0,0.004]`, `#c3a6ff` rough 0.4.
7. Pigtail animation per frame (`ph = i*0.9`, w = walkAmt): `rotation.z = sd*0.4 + sin(t*1.5 + ph)*0.03 + sd*sin(walkT*2 + ph)*0.2*w`; `rotation.x = sin(walkT + ph)*0.22*w + sin(t*1.2 + ph)*0.02`.

The girl has NO boy top tufts; the boy has no pigtails, no clip, no lashes, no skirt.

### 3.5 Boy vs girl differences (summary)

| aspect | boy | girl |
|---|---|---|
| default hoodie / hair / shoes | `#2f6bff` / `#6b3b1c` / `#1f4fe0` | `#7c4dff` / `#94622f` / `#7c4dff` |
| lower garment | shorts `#2d3138` only | shorts `#2b2540` + flared skirt (tone(hoodie, 0.48)) |
| hair | curly merged tufts + 3 bouncy top tufts | smooth cap + back panel + side-swept fringe + two pigtails with purple bands/bows + fringe bow clip |
| eyes | no lashes | 2 lashes per eye |
| everything else (body, backpack, face, mouth, cheeks) | same | same |

### 3.6 Player driver (src/game/Player.tsx)

`<Player ref rig={CameraRig} world={World} />` (forwardRef to the root `THREE.Group`; `CameraRig.yaw` from src/game/cameraRig.ts; `World` from src/data/layout: `{ spawn:{x,z,heading}, clamp(p, margin), obstacles:{x,z,r}[], groundHeight(x,z) }`).

Constants: `SPEED = 4.6` m/s, `PLAYER_RADIUS = 0.35`.

Keys (`e.code`): `KeyW`/`ArrowUp` forward, `KeyS`/`ArrowDown` back, `KeyA`/`ArrowLeft` left, `KeyD`/`ArrowRight` right. keydown on a mapped key: ignore if `isInputBlocked()` (modal open, scene transition, mission panel open or no hero chosen), else set flag; keyup always clears; both `preventDefault`. `window blur` clears all flags. Inside the frame loop blocked input also forces all-false.

Frame (`dt = min(rawDt, 0.05)`):
1. `fwd = f - b`, `side = r - l`. Camera-relative: `dx = -sin(yaw)*fwd + cos(yaw)*side`, `dz = -cos(yaw)*fwd - sin(yaw)*side`. `moving = hypot(dx,dz) > 0.001`.
2. If moving: normalise; `position += (dx,dz)*SPEED*dt`; `world.clamp(position, PLAYER_RADIUS*0.5)`; for every obstacle circle push the player out radially to distance `o.r + PLAYER_RADIUS` (if `0.0001 < dist < min`); `target = atan2(dx, dz)`; `heading += shortestAngle(heading, target) * (1 - exp(-12*dt))`.
3. `root.rotation.y = heading`. Vertical: `y += (world.groundHeight(x,z) - y) * (1 - exp(-16*dt))` (smooth step up onto terraces). Write `runtime.player.{x,z,heading}`.
4. Walk blend: `walkAmt += ((moving?1:0) - walkAmt) * (1 - exp(-10*dt))`. If moving: `walkT += dt*11`; `stepClock += dt`; when `>= 0.4` reset to 0 and `play('step')`. If not moving: `stepClock = 0.25` (first step comes quickly after starting).
5. Pose: `swing = sin(walkT) * 0.7 * walkAmt`; `legL.rotation.x = swing; legR.rotation.x = -swing; armL.rotation.x = -swing*0.9; armR.rotation.x = swing*0.9`; `body.position.y = |sin(walkT)| * 0.06 * walkAmt`; `body.rotation.z = sin(walkT) * 0.05 * walkAmt`.
6. On mount / world change: `useLayoutEffect` sets `runtime.player` to the spawn. Initial group position `[spawn.x, 0.1, spawn.z]`, initial heading = `world.spawn.heading` (starts facing -Z towards portals/academy in the lobby; lobby spawn is `{x:0, z:0, heading:π}`).

### 3.7 Menu-preview idle animation (Character with `animate`, no rig)

`dt = min(rawDt,0.05)`; if `rotate`: `root.rotation.y += dt*0.7`; `walkT += dt*3.2`; `walkAmt = 0.45`; `swing = sin(walkT)*0.7*0.45`; legs/arms as in 3.6 step 5; `body.position.y = |sin(walkT)|*0.03`. (`rotate` defaults to the value of `animate`.)

### 3.8 HUD SVG avatar (src/ui/Avatar.tsx)

A round framed portrait used top-left in the HUD (inside a `button.avatar-btn` that opens the hero modal; button CSS: hover scale 1.06 + brighten + cyan drop-shadow `0 0 0.7em rgba(120,210,255,0.95)`, active scale 0.97, focus-visible outline `0.18em solid #8fd6ff`).

Frame (div): `5.6em x 5.6em`, `rounded-full`, `overflow hidden`, `border: 0.26em solid #3ea6ff`, `box-shadow: 0 0 1em rgba(62,166,255,0.75), inset 0 0 0.6em rgba(0,40,120,0.4), 0 0.3em 0.7em rgba(0,0,0,0.35)`, `background: linear-gradient(180deg,#8fd3ff,#4fa4f2)`. Inside: `<svg viewBox="0 0 100 100">`. Helper `t(k) = tone(hair, k)`; colours `hoodie, hair, skin` from the profile store; `girl = gender === 'girl'`. `<defs>`: radial gradient `av-bg` (cx 50% cy 35% r 75%, `#bfeaff` -> `#4a9be8`), linear gradient `av-hair` (`#8a4a22` -> `#5e3015`, defined but unused). Background `rect 100x100 fill=url(#av-bg)`.

**Draw order - girl:**
1. Back hair `path d="M21 46 C17 22 32 9 50 9 C68 9 83 22 79 46 L83 80 C68 86 32 86 17 80 Z"` fill `t(0.86)`.
2. Pigtails, fill `t(1)`: `M20 40 C6 44 4 66 8 84 C10 92 20 92 22 84 C26 70 26 54 24 42 Z` and mirror `M80 40 C94 44 96 66 92 84 C90 92 80 92 78 84 C74 70 74 54 76 42 Z`; highlight strands fill `t(1.14)` opacity 0.85: `M12 56 C10 66 11 76 13 84 C15 76 16 66 15 56 Z`, `M88 56 C90 66 89 76 87 84 C85 76 84 66 85 56 Z`.
3. Hoodie: `M6 104 C8 84 24 78 50 78 C76 78 92 84 94 104 Z` fill `hoodie`; neckline `M32 80 C38 92 62 92 68 80 C62 76 38 76 32 80 Z` fill `tone(hoodie,0.82)`; drawstrings `M44 86 l-3 16 M56 86 l3 16` stroke `#efe6ff` width 1.6 round caps.
4. (shared) neck `rect x42 y68 w16 h14 rx6` fill `tone(skin,0.93)`; ears `ellipse (22.5,52) rx4.6 ry6.4` and `(77.5,52)` fill skin; face `ellipse (50,50) rx27 ry28.5` fill `tone(skin,1.07)`.
5. Girl fringe: `M22 48 C18 22 33 10 50 10 C67 10 82 22 78 48 C76 34 66 24 50 23 C34 24 24 34 22 48 Z` `t(1)`; `M24 46 C22 28 34 20 52 22 C66 24 76 34 76 48 C70 36 62 32 52 32 C44 38 34 44 24 46 Z` `t(1)`; `M30 44 C34 32 46 26 62 30 C54 34 44 38 36 46 Z` `t(1.14)`; `M48 34 C58 30 70 32 76 46 C68 40 58 38 48 40 Z` `t(0.86)` opacity 0.7; `M23 44 C22 36 26 30 32 28 C30 34 29 40 30 48 Z` `t(1)`.
6. Girl clip: group translate(66 20): two ellipses `cx=∓4.5 rx4.8 ry3.2` rotated ∓18°, fill `#8f5bff`; centre circle r2.2 `#c3a6ff`. Pigtail bows at translate(14 42) and (86 42): ellipses `cx=±3.6 rx4 ry2.8` rotated ∓25°/±25° fill `#8f5bff`, centre circle r2 `#c3a6ff`.

**Draw order - boy:** hoodie (same shapes; drawstrings stroke `#dbe8ff`), neck, ears, face as above, then curly hair made of circles:
- back layer fill `t(0.84)`: circles (24,44,r9) (76,44,r9) (22,32,r9) (78,32,r9);
- main layer fill `t(1)`: (28,22,r11) (72,22,r11) (40,14,r12) (60,14,r12) (50,11,r11) (20,40,r7) (80,40,r7);
- light layer fill `t(1.17)`: (34,26,r9) (66,26,r9) (46,22,r9) (58,23,r9) (26,36,r6.5) (74,36,r6.5);
- swept fringe fill `t(1.26)`: (36,33,r7) (47,31,r7.5) (59,32,r7) (69,35,r6);
- highlights fill `t(1.69)` opacity 0.8: (44,27,r2.6) (62,21,r2.4) (31,19,r2.2).

**Shared face (both):** eyes whites `ellipse (38,53) rx6 ry7` and `(62,53)`, fill `#fff`; irises `(38.6,54) rx4.4 ry5.4` / `(61.4,54)` fill `#7a4a22`; pupils `(38.6,54.4) rx2.4 ry3.2` / `(61.4,54.4)` fill `#0a0a10`; highlights circles `(40.4,51.4) r1.9`, `(63.2,51.4) r1.9` `#fff`; small glints `(37,57) r0.9`, `(59.8,57) r0.9` `#fff` opacity 0.85; brows `M31 41.5 Q38 37 45 40.5` and `M55 40.5 Q62 37 69 41.5` stroke `tone(hair,0.8)` width 2.4 round caps no fill; nose `ellipse (50,60) rx2.4 ry2` fill `tone(skin,0.93)`; cheeks `ellipse (29,63) rx5 ry3.2` / `(71,63)` fill `#ff6f91` opacity 0.42; open smile `M39 66 Q50 69 61 66 C60 78 40 78 39 66 Z` fill `#6e1824` stroke `#d9737a` width 1.6 round join; tongue `ellipse (50,73.4) rx5.6 ry2.6` fill `#ff8fa3`; teeth `M42 67 Q50 69.6 58 67 L57 69.6 Q50 71.8 43 69.6 Z` fill `#fff`.

---------------------------------------------------------------------------

## 4. Robot helper (src/game/Robot.tsx)

```ts
<Robot pos?: {x,z} = ROBOT_POS, idleLook?: {x,z} = {x:0, z:4} />
export const ROBOT_POS = { x: -3.6, z: -1.0 }   // lobby
```

Cute floating white/blue helper, all primitives. Root group at `[pos.x, 0.1, pos.z]`; a `bob` group at `y = HOVER_Y = 0.95` (bobs). Local +Z = forward.

Palette: `WHITE #f6f9ff`, `BLUE #2f8cff`, `CYAN #56e4ff`, `DARK #0a1228`.

### 4.1 Geometry (all positions inside the bob group; `phys` = `meshPhysicalMaterial`)

| part | primitive | position | scale/rotation | material |
|---|---|---|---|---|
| Body | capsule(0.15, 0.14; 10,24) | [0,0.3,0] | scale [1,1,0.9] | phys WHITE, rough 0.35, clearcoat 0.6, clearcoatRoughness 0.25 |
| Waist ring | cyl(0.1, 0.075, 0.07; 20) | [0,0.1,0] | - | `#b9c6dc`, rough 0.4, metal 0.3 |
| Chest shield emblem | extruded shieldShape | [0,0.31,0.12] | uniform scale 0.14 | glow `#5ec8ff` intensity 2.4 |
| Emblem backing | sphere(0.095; 16,12) | [0,0.31,0.118] | scale [1,1.18,0.4] | `#15408f`, rough 0.4 |
| Thruster flame cone | cone(0.075, 0.26; 20 radial, 1, open-ended) | [0,-0.04,0] | rotation x = π; y-scale animates | meshBasic `#4fd8ff`, transparent opacity 0.85, additive blending, depthWrite false, DoubleSide, toneMapped false |
| Thruster core | sphere(0.06; 12,10) | [0,0.03,0] | - | glow CYAN 3 |
| Arm pivots L/R | group (refs armL/armR) | [∓0.17, 0.4, 0] | animated z rotation | - |
| arm | capsule(0.04, 0.1; 6,12) | [0,-0.09,0] | - | phys WHITE rough 0.35 clearcoat 0.5 |
| hand | sphere(0.048; 14,10) | [0,-0.19,0] | - | BLUE rough 0.35 |
| Head group | group | [0,0.66,0] | - | - |
| head shell | sphere(0.25; 36,28) | origin | scale [1.12,0.92,1] | phys WHITE rough 0.3 clearcoat 0.7 clearcoatRoughness 0.2 |
| visor | sphere(0.2; 36,28) | [0,-0.005,0.15] | scale [1.28,0.9,0.55] | phys DARK rough 0.08 metal 0.35 clearcoat 1 clearcoatRoughness 0.05 envMapIntensity 1.4 |
| happy eyes `^ ^` x2 | torus(0.04, 0.0125; 8,24, arc π) | [±0.085, -0.005, 0.262] | no rotation (the half-torus arch) | glow CYAN 4 |
| smile | torus(0.022, 0.007; 6,16, arc π) | [0,-0.075,0.258] | rotation z = π | glow CYAN 3 |
| ear discs x2 | group at [sd*0.285, -0.005, 0] rotated z = π/2 | - | - | - |
| ear body | cyl(0.075, 0.075, 0.07; 24) | in group | - | BLUE rough 0.35 metal 0.2 |
| ear light | cyl(0.048, 0.048, 0.012; 20) | [0, sd*0.038, 0] | - | glow `#7fd6ff` 2.2 |
| antennae x2 | group at [sd*0.1, 0.2, -0.02], rotation z = `-sd*0.28` | - | - | - |
| antenna stalk | cyl(0.008, 0.01, 0.12; 8) | [0,0.06,0] | - | `#9fb0cc`, rough 0.4, metal 0.4 |
| antenna tip | sphere(0.027; 14,12) | [0,0.135,0] | - | glow CYAN, intensity animated (ref tipL/tipR) |

### 4.2 Animation (per frame; `dt = min(rawDt, 0.05)`, `time` accumulates)

- **Face the player**: `dx,dz = player - pos`; `near = hypot < NEAR_DIST (7)`. Target heading = `atan2(dx,dz)` if near, else `atan2(idleLook.x - pos.x, idleLook.z - pos.z)` (looks at the plaza/path centre). `heading += shortestAngle * (1 - exp(-4*dt))`; initial heading 0.55. Applied to the root `rotation.y`.
- **Hover/sway**: `bob.position.y = 0.95 + sin(time*2)*0.055`; `bob.rotation.z = sin(time*1.3)*0.05`; `bob.rotation.x = sin(time*1.7+1)*0.025`.
- **Arms**: right arm `rotation.z = -(0.9 + sin(time*(near?6:2.2)) * (near?0.4:0.12))` (waves faster/wider when the player is near); left arm `rotation.z = 0.35 + sin(time*2+2)*0.08`.
- **Flame**: `scale.y = 1 + sin(time*18)*0.12`.
- **Antenna pulse**: both tip materials `emissiveIntensity = 3 + sin(time*3)`.
- The robot is lit by the scene and its emissive parts bloom; head top is at about y 0.89 and antenna tips about 1.02 (bob-relative).

### 4.3 Speech bubble (`SpeechBubble`, inside the bob group)

- Reads `useUI(s => s.robotSpeech)`. **Hidden** (returns null) when `activeMission !== null` OR `modal !== null` (so it never floats over mission panels or modals).
- drei `<Html position={[0, BUBBLE_Y = 1.27, 0]} zIndexRange={[5, 0]} pointerEvents="none" style={{pointerEvents:'none'}}>`: anchored ~0.25 m above the antenna tips, rides the bob. `zIndexRange [5,0]` keeps it below the HUD (`z-10`), modals (`z-40`), and start screen (`z-[60]`).
- Markup: `div.robot-bubble-anchor > div.robot-bubble[key={text}] { {text} <span.robot-bubble-tail/> }`. `key={text}` re-mounts the bubble so the pop-in animation replays on every new line.
- CSS (src/index.css):
  - `.robot-bubble-anchor { width:15em; transform: translate(-50%, calc(-100% - 0.7em)); font: 800 15px/1.25 'Nunito', system-ui, sans-serif; pointer-events:none }` (positioning lives on the wrapper so the pop-in animation cannot override it; this fixed an earlier bug where the bubble drifted).
  - `.robot-bubble { position:relative; padding:0.7em 1em; background:#fff; color:#14264f; border-radius:1.2em; text-align:center; box-shadow:0 0.3em 1em rgba(0,20,60,0.35); animation: pop-in 0.25s cubic-bezier(0.2,1.3,0.4,1) both; pointer-events:none }`.
  - `.robot-bubble-tail { position:absolute; left:calc(50% - 0.6em); bottom:-0.55em; width:1.2em; height:1.2em; background:#fff; transform: rotate(45deg) skew(8deg,8deg); border-radius: 0 0 0.3em 0 }`.
  - `@keyframes pop-in { from { opacity:0; transform: translateY(0.6em) scale(0.92) } to { opacity:1; transform:none } }`.

### 4.4 Placement, interaction and lines

- One robot per scene, positions (all from src/data/*Layout.ts): lobby `{-3.6,-1.0}` (`ROBOT_POS`, idleLook `{0,4}`), academy `ROBOT_POS_ACADEMY {-5.6, 2.6}` (idleLook `{0,6}`), messages `ROBOT_POS_MSG {-3.2, 8.8}` (`{0,-6}`), privacy `ROBOT_POS_P {-3.7, 9.3}` (`{0,14}`), scams `ROBOT_POS_S {-4.8, 8.2}` (`{0,-6}`), browsing `ROBOT_POS_B {-4.8, 8.4}` (`{0,-6}`), final `ROBOT_POS_F {-5.2, 8.6}` (`{0,-6}`; collision circle r 1.7 registered in finalLayout).
- Each scene registers an interactable: `{ id:'robot', x,z = robot pos, radius: 3.2, label:'Робот помощник' }`; `E` cycles `idx = (idx+1) % lines.length` and sets `useUI.setState({ robotLine: idx, robotSpeech: lines[idx] })`. On scene mount (and when the line list changes, e.g. progress or gender) the scene resets `robotLine 0` / `robotSpeech lines[0]`.
- Default (lobby, before completion) lines `ROBOT_LINES` (src/state/ui.ts):
  1. `Избери етап, за да започнеш приключението си!`
  2. `Започни с Академията на паролите. Силните пароли пазят всичко твое!`
  3. `Движи се с W, A, S, D и гледай с мишката. Натисни E до портал или до мен!`
- Lobby when the game is complete (`completeLines`): `Браво! Завърши всички светове! Ти си Кибер герой! / Кибер героиня!`, `Можеш да посетиш всеки свят отново, когато поискаш!`, then `ROBOT_LINES[2]`.
- Academy greeting example (gendered): `Здравей! Готов ли си да научиш как да създаваш силни пароли?` / `Здравей! Готова ли си да научиш как да създаваш силни пароли?` (the full per-scene line sets live in the scene specs; this file only defines the mechanism).
- The bubble state is global (`robotSpeech`), so mission panels and scene code can also set it (e.g. mission-specific pointers) before the bubble hides.

---------------------------------------------------------------------------

## 5. NPCs (3D)

Common NPC behaviour (all NPCs except Glitch): props `{ pos:{x,z}, lookAt:{x,z} }`; root group at `[pos.x, 0.1 (0.05 for the lifeguard, 0 for the gamer), pos.z]`; `dt = min(rawDt,0.05)`; each frame: `near = hypot(player - pos) < NEAR (9)`; target heading = `atan2(player.x - pos.x, player.z - pos.z)` if near else `atan2(lookAt.x - pos.x, lookAt.z - pos.z)`; `heading += shortestAngle*(1 - exp(-3*dt))` (initial heading = look-at heading). Each NPC has a collision circle `r: 0.5` at its position in the scene layout data. All NPC bodies use the player's proportions (legs pivot y 0.58, torso ~0.8, head ~1.15-1.17).

### 5.1 ScammerNpc - hooded scammer (academy Mission 3) - src/game/ScammerNpc.tsx

- Scene: `NpcHelper` in AcademyScene: `pos = NPC_POS {x: 8.8, z: -1.2}`, `lookAt {x: 3, z: 6}`; interactable `{ id:'scammer', radius: 2.6, label:'Непознат в качулка', onInteract: openMission(3) }`.
- Model: KayKit `Rogue_Hooded` (CC0) at `/assets/models/characters/Rogue_Hooded.glb` (meshopt-compressed; weapons removed; 5 animations kept - built by scripts/build-models.mjs), registry key `rogueHooded` in src/game/models.tsx with default scale **0.85**. Loaded with `useModel('rogueHooded')` (drei GLTF loader + Meshopt, no Draco); cloned per NPC with `SkeletonUtils.clone`.
- Animation: drei `useAnimations(animations, rigGroup)`; plays `actions['Unarmed_Idle'] ?? actions['Idle']` with `reset().fadeIn(0.2).play()`; cleanup `fadeOut(0.1)`. Only idle; the NPC does not walk.
- **Cloak tint (purple)**: for every mesh material (cloned once per distinct source material per NPC), the base-colour texture is redrawn onto a canvas, converted per pixel sRGB -> HSL, mapped, converted back, and used as a new `CanvasTexture` (sRGB, flipY/wrap copied, anisotropy 4). Mapping `toPurpleCloak(h,s,l)`: if `h > 0.2 && h < 0.5 && s > 0.2` (the green cloak) then `[0.76, min(0.9, s*0.9 + 0.1), l*0.8]` (dark purple, hue ~0.76) else unchanged. Materials/textures are disposed on unmount. `tintTexture(src, fn)` lives in src/game/models.tsx.
- Shadows: cast true, receive false (`setShadows(obj, true, false)`).
- Facing smoothing rate 3, NEAR 9 as the common behaviour. The 2D counterpart is in 6.1.

### 5.2 GamerNpc - friendly stranger "Геймър" (messages, Mission 6) - src/game/GamerNpc.tsx

Procedural, same proportions as the player. `pos = GAMER_POS {-14.9, -7.3}`, `lookAt {0, 4}`; interactable `{ id:'gamer', radius: 2.4, label:'Геймър', onInteract: openMission(6) }`. Root y = 0 (not 0.1).

Palette: hoodie `#ff8a1f`, hoodie-dark `#e96a0c`, pants `#2b4fb8`, skin `#f0b48c`, cap `#18c6c8`, cap-dark `#0f9fa2`. `glow(c,k)` = `{color, emissive:c, emissiveIntensity:k, roughness 0.4, toneMapped false}`.

| part | primitive | position | notes / material |
|---|---|---|---|
| legs x2 (x = ±0.1, pivot y 0.58) | thigh capsule(0.085, 0.14; 8,18) at [0,-0.14,0]; shin capsule(0.07, 0.1; 8,16) at [0,-0.36,0] | - | pants, rough 0.8 |
| sneaker | sphere(1; 24,16) at [0,-0.5,0.035], scale [0.09,0.07,0.155] | - | white, rough 0.5 |
| neon sole | sphere(1; 24,12) at [0,-0.565,0.035], scale [0.095,0.022,0.16] | - | glow `#ff3d6e` 0.9 |
| torso | capsule(0.17, 0.2; 10,24) at [0,0.8,0], scale [1.1,1,0.82] | - | hoodie, rough 0.7 |
| hem | torus(0.172, 0.02; 10,28) at [0,0.63,0.01], scale [1.12,1,0.86] | - | hoodie-dark |
| pocket | box(0.2,0.09,0.05) at [0,0.72,0.15], scale [1,0.6,0.4] | - | hoodie-dark, rough 0.75 |
| gamepad badge | group at [0,0.9,0.142]: box(0.14,0.14,0.03) scale [1,0.6,0.3] white; two buttons sphere(0.012; 8,6) at [∓0.03,0,0.012] | - | button colours `#2f8cff` (left) / `#ff3d6e` (right), glow 0.8 |
| hood drape | torus(0.135, 0.075; 12,28) at [0,1.0,-0.03], rotation x π/2.4 | - | hoodie-dark, rough 0.75 |
| headset band | torus(0.15, 0.02; 8,24) at [0,1.02,0.02], rotation x π/2 | - | glow `#a855f7` 0.8 |
| left arm (pivot [-0.265,0.95,0]) | upper capsule(0.066,0.12) at y-0.1; forearm capsule(0.057,0.1) at y-0.27; hand sphere(0.056) skin at [0,-0.39,0.01]; **gamepad** group at [0.02,-0.42,0.1] rotation x 0.9: box(0.2,0.1,0.08) scale [1,0.55,0.9] `#2a2f55` rough 0.45 + two buttons sphere(0.016) at [∓0.06,0.03,0.03] glow `#4fe0ff` / `#ffd24a` 1.1 | - | sleeves hoodie |
| right arm (pivot [0.265,0.95,0], waves) | upper capsule(0.066,0.12) y-0.1; forearm group at [0,-0.19,0] with capsule(0.057,0.1) at y-0.08 and hand sphere(0.058) skin at [0,-0.2,0.01] | - | sleeves hoodie |
| Head group (ref head) | at [0,1.15,0] | - | - |
| head | sphere(0.2; 32,24), scale [1,1.03,1] | - | skin, rough 0.55 |
| ears | sphere(0.04; 12,10) at [sd*0.195,-0.02,0], scale [0.5,1,0.8] | - | skin |
| eyes (simple dark ovals) | sphere(0.027; 14,12) at [±0.07,0.02,0.185], scale [1,1.25,0.6] | - | `#1a1a22`, rough 0.3 |
| cheeks | sphere(0.03; 10,8) at [±0.115,-0.035,0.168], scale [1.2,0.7,0.4] | - | `#ff8f8f`, transparent 0.7 |
| smile | torus(0.052, 0.01; 8,18, arc π) at [0,-0.055,0.19], rotation z π | - | `#8a2f2f` rough 0.6 |
| hair under cap | sphere(0.17; 20,14) at [0,0.07,-0.13], scale [1.08,0.9,0.8] | - | `#3a2414`, rough 0.65 |
| cap dome | sphere(0.215; 28,18, thetaLength 0.62π) at [0,0.1,-0.02], scale [1.04,0.78,1.06] | - | cap `#18c6c8`, rough 0.6 |
| cap button | sphere(0.025; 10,8) at [0,0.26,-0.02] | - | cap-dark |
| cap brim | hemisphere sphere(0.15; 24,12, thetaLength π/2) at [0,0.115,0.205], rotation x 0.18, scale [1,0.25,0.9] | - | cap-dark |
| cap stripe | torus(0.16, 0.012; 8,28, arc π) at [0,0.115,0.21], rotation x π/2+0.18 | - | glow `#ffd24a` 0.9 |
| headset ear cup | cyl(0.07,0.07,0.05; 20) at [-0.205,-0.01,0], rotation y π/2 | - | glow `#a855f7` 0.9 |
| headset band | torus(0.215, 0.012; 8,28, arc π) at [0,0.1,0] | - | `#2a2f55`, rough 0.5 |

Animation (`t` starts 0.7): `body.position.y = |sin(time*2.6)|*0.02`; `body.rotation.z = sin(time*1.3)*0.03`; head `rotation.y = sin(time*0.8)*0.15`, `rotation.z = sin(time*1.5+0.5)*0.05`; waving right arm fixed `rotation.z = 2.55`, `rotation.x = 0.1`, forearm `rotation.z = sin(time*6.5)*0.45`; left arm `rotation.x = -0.55 + sin(time*1.6)*0.04`, `rotation.z = -0.12`. 2D counterpart: 6.2.

### 5.3 MerchantNpc - "Търговеца" (scams/fair, Mission 12) - src/game/MerchantNpc.tsx

`pos = MERCHANT_POS {3.0, -6.4}`, `lookAt {0, 2}`; interactable `{ id:'merchant', radius: 2.5, label:'Мисия 2: Търговецът', onInteract: openMission(12) }`. Root y 0.1.

Palette: coat `#6a2fb0`, coat-dark `#4a1d80`, orange `#ff8a1f`, gold `#ffc83d`, skin `#e9b48c`, hat `#2b1646`, pants `#2a1a3a`, mustache `#2a1a14`. `orange(k)` = `{color:#ff8a1f, emissive:#ff8a1f, emissiveIntensity:k, roughness:0.45}`.

| part | primitive | position / scale | material |
|---|---|---|---|
| legs x2 (x ±0.1, pivot y 0.58) | capsule(0.07, 0.3; 8,14) at [0,-0.3,0] | - | pants rough 0.8 |
| shoes | sphere(1; 20,14) at [0,-0.5,0.045], scale [0.09,0.07,0.16] | - | `#17101f` rough 0.45 |
| shoe soles | sphere(1; 20,10) at [0,-0.565,0.045], scale [0.095,0.02,0.165] | - | orange(0.6) |
| long coat | `LatheGeometry` (28 segments) of profile points (radius, y): (0,1.0) (0.15,0.995) (0.2,0.93) (0.19,0.8) (0.2,0.66) (0.255,0.46) (0.305,0.3) (0.315,0.24); mesh scale [1.08,1,0.86] | - | coat rough 0.7, DoubleSide |
| shoulders | sphere(0.2; 20,14) at [0,0.96,0], scale [1.2,0.5,0.9] | - | coat |
| orange hem band | torus(0.312, 0.022; 8,36) at [0,0.27,0], rotation x π/2, scale [1.08,1,0.86] | - | orange(0.9) |
| front seam | box(0.03,0.74,0.01) at [0,0.62,0.262], rotation x 0.1 | - | coat-dark rough 0.8 |
| lapels x2 | box(0.07,0.24,0.02) at [sd*0.075,0.88,0.16], rotation [0.1, sd*0.28, sd*0.4] | - | orange(0.8) |
| buttons x3 | sphere(0.018; 10,8) at [0, y, 0.2+i*0.03], y = 0.8, 0.64, 0.48 | - | gold, emissive gold 1.2, rough 0.3, metal 0.6 |
| collar | torus(0.13, 0.05; 10,24) at [0,1.0,-0.01], rotation x π/2.3 | - | orange(0.7) |
| arms (pivots [∓0.255, 0.95, 0]) | upper capsule(0.068,0.12) y-0.1; forearm capsule(0.058,0.1) y-0.27; cuff torus(0.06,0.022; 8,18) at y-0.345 rotation x π/2 orange(0.9); hand sphere(0.052; 14,10) skin at [0,-0.41,0.01] | - | coat sleeves |
| Head group (ref head) | at [0,1.15,0] | - | - |
| head | sphere(0.2; 32,24) at [0,0,0.06], scale [1,1.04,1] | - | skin rough 0.55 |
| ears | sphere(0.04; 10,8) at [sd*0.2,0,0.04], scale [0.5,1,0.8] | - | skin |
| eyes (per side, group at [sd*0.07, 0.035, 0.243]) | white sphere(0.032; 14,12) scale [1.25,0.8,0.5] `#f6f2ee`; iris sphere(0.02; 12,10) at [sd*0.004,-0.004,0.012] scale [0.8,1,0.5] `#3a1e08`; **eyelid** upper hemisphere(0.034; 14,10, θ π/2) at [0,0.012,0.006] scale [1.3,0.55,0.6] skin DoubleSide ("half-lidded sly eyes"); brow box(0.095,0.02,0.022) at [0, sd>0 ? 0.062 : 0.048, 0.012], rotation z `sd*(sd>0 ? -0.25 : 0.3)` (one brow raised) | - | brow = mustache colour |
| nose | sphere(0.036; 12,10) at [0,-0.012,0.27], scale [0.9,1.15,1] | - | `#dca17a` |
| smirk | torus(0.034, 0.0075; 6,14, arc 0.85π) at [0.012,-0.112,0.252], rotation z π+0.18 | - | `#7a2a1f` |
| curled mustache x2 (group at [sd*0.05,-0.068,0.262], rotation [0, -0.3sd, 0.38sd]) | capsule(0.019, 0.07; 6,10) rotation z π/2, scale z 0.8; curl torus(0.022, 0.011; 6,12, arc 1.3π) at [sd*0.07, 0.02, 0], rotation z `sd>0 ? 0.6 : π-0.6` | - | mustache rough 0.8 |
| top hat (group `hat` at [0,0.17,0], rotation z 0.09) | brim cyl(0.285,0.285,0.03; 32) at [0,0.01,0.02]; crown cyl(0.16, 0.175, 0.32; 28) at [0,0.17,0.02]; crown top cyl(0.162,0.162,0.012; 28) at [0,0.34,0.02] `#3a2060`; band cyl(0.178,0.18,0.07; 28) at [0,0.07,0.02] orange(1.0); buckle box(0.05,0.06,0.012) at [0.06,0.07,0.19] gold emissive 1.4 | - | brim/crown hat colour, rough 0.5 |

Gesture state machine (cycle `CYCLE = 9` s, `ph = time % 9`; arm targets lerped with `k = 1 - exp(-7*dt)`): `rub = sin(time*10)*0.1`.
- `ph < 3.2` or `ph >= 6.8`: hand-rubbing "scheming" pose: `{rx:-1.2+rub, rz:-0.62, lx:-1.2-rub, lz:0.62, tip:0, nod:0}`.
- `3.2 <= ph < 4.9`: **hat tip**: `{rx:-2.85, rz:-0.5, lx:0.45, lz:0.2, tip:1, nod:0.12}`.
- else (`4.9..6.8`): `{rx:-1.5, rz:-0.12, lx:0.4, lz:0.22, tip:0, nod:0}`.
Applied: right arm `rotation.x = rx, .z = rz`; left arm `.x = lx, .z = lz`. Body: `position.y = sin(time*1.7)*0.012`, `rotation.z = sin(time*1.0)*0.03`, `rotation.x = sin(time*0.8+1)*0.02`. Head: `rotation.y = sin(time*0.6)*0.22`, `rotation.z = sin(time*1.1+0.5)*0.05`, `rotation.x = nod * tip`. Hat: `position.y = 0.17 + tip*0.07`, `rotation.z = 0.09 + tip*0.35`, `rotation.x = -tip*0.3`. Time starts at 0.5. 2D counterpart: 6.3.

### 5.4 LifeguardNpc - "Спасителя" (harbour, Mission 15) - exported from src/game/BrowsingStations.tsx

`LifeguardNpc({lookAt})`, `pos = LIFEGUARD_POS {x: 10.1, z: 6.1}` (src/data/browsingLayout.ts, collision circle r 0.5), scene `lookAt {x:0, z:9}`; interactable `{ id:'lifeguard', radius: 2.6, label:'Мисия 2: Спасителят', onInteract: openMission(15) }`. Root y = **0.05**. Local constants: `RED = '#e8344f'`, `SKIN = '#e0a67c'`, `NEAR = 9`. `shirt = {color:RED, roughness:0.7}`.

| part | primitive | position / scale | material |
|---|---|---|---|
| legs x2 (x ±0.1, pivot y 0.58) | red shorts capsule(0.098, 0.12; 8,14) at [0,-0.1,0]; skin leg capsule(0.062, 0.2; 8,14) at [0,-0.34,0]; sandal sphere(1; 16,12) at [0,-0.52,0.04], scale [0.085,0.045,0.15] | - | RED / skin rough 0.6 / `#ffd23a` rough 0.6 |
| torso (red tank top) | capsule(0.17, 0.26; 10,18) at [0,0.82,0], scale [1.12,1,0.82] | - | RED |
| white cross | two boxes at [0,0.88,0.14]: (0.04,0.14,0.012) and (0.14,0.04,0.012) | - | `#ffffff` |
| whistle cord | torus(0.1, 0.01; 6,20) at [0,0.97,0.1], rotation x π/2.4 | - | white rough 0.6 |
| whistle | box(0.06,0.035,0.04) at [0.02,0.84,0.165] | - | `#ffd23a`, emissive `#ffb300` 0.5, rough 0.4 |
| arms (pivots [∓0.235, 0.99, 0]) | red sleeve capsule(0.07, 0.07; 8,12) at y-0.07; skin forearm capsule(0.052, 0.14; 8,12) at y-0.24; hand sphere(0.055; 14,10) at y-0.375 | - | RED / skin |
| Head group (ref head) | at [0,1.17,0] | - | - |
| head | sphere(0.2; 28,20) at [0,0,0.03] | - | skin rough 0.55 |
| ears | sphere(0.04; 10,8) at [sd*0.2,-0.01,0.02], scale [0.5,1,0.8] | - | skin |
| eyes | white sphere(0.03; 12,10) at [sd*0.07,0.02,0.215]; pupil sphere(0.017; 10,8) at [sd*0.07,0.02,0.24] `#2a1a0c` | - | white rough 0.3 |
| brows | box(0.07,0.016,0.016) at [sd*0.07,0.075,0.222], rotation z sd*0.12 | - | `#4a2e14` |
| cheeks | sphere(0.03; 10,8) at [sd*0.12,-0.07,0.2], transparent 0.6 | - | `#ff9a8a` |
| zinc nose stripe | sphere(0.032; 12,10) at [0,-0.01,0.245] | - | white rough 0.5 |
| smile | torus(0.055, 0.0085; 6,16, arc 0.9π) at [0,-0.075,0.2], rotation z π | - | `#8a2a1f` |
| red cap dome | hemisphere sphere(0.215; 24,14, θ π/2) at [0,0.045,0.02], rotation x -0.12 | - | RED rough 0.6, DoubleSide |
| white cap band | open cyl(0.218,0.218,0.035; 28) at [0,0.07,0.02], rotation x -0.12 | - | white rough 0.6, DoubleSide |
| cap visor | half cyl(0.15,0.15,0.1; 20, openEnded false, thetaStart -π/2, thetaLength π) at [0,0.05,0.2], rotation x 0.08, scale [1,0.2,1] | - | RED |
| cap badge | box(0.05,0.05,0.02) at [0,0.165,0.12], rotation x -0.12 | - | white |

Animation (`t` starts 1.3; `wave` eased: `wave += ((near ? 1 : 0.15) - wave) * (1 - exp(-4*dt))`, `w = wave`): right arm `rotation.z = -0.15*(1-w) + (2.55 + sin(time*6.5)*0.28)*w`, `rotation.x = 0` (waves overhead when the player is near); left arm `rotation.z = -0.35 + sin(time*1.4)*0.05`, `rotation.x = 0.25`; body `position.y = |sin(time*2.2)|*0.02*w`, `rotation.z = sin(time*1.0)*0.025`; head `rotation.y = sin(time*0.7)*0.25`, `rotation.x = sin(time*1.1)*0.04`. Facing as common behaviour. 2D counterpart: 6.4.

### 5.5 GlitchNpc - the villain "Глич" (final scene, Mission 19) - src/game/GlitchNpc.tsx

A cute-mischievous (not scary) floating creature: a round cluster of purple / magenta / cyan cubes with big cartoon eyes and a cube-row grin. Mounted once in FinalScene (`<GlitchNpc />`). Position: root at `[GLITCH_POS.x, 0, GLITCH_POS.z] = [0, 0, -5]` (arena centre; `ARENA = {x:0,z:-5,r:7.2}`), body group at `y = GLITCH_POS.y = 2.9` plus hover. Interactable (FinalScene): `{ id:'glitch', radius: 4.6, label:'Мисия 3: Битката с Глич', onInteract: openMission(19) }`; the mission station ring there has `ringR 3.0`, colour `#c05bff`.

**Presence and phases (controller `GlitchNpc`; creature = internal `GlitchBody`)**: `beaten = useProgress(s => s.missions[19] === true)`. Initial phase `beaten ? 'gone' : 'present'`, so a later visit, a replay or an old save with 19 done has no 3D Glitch (the `glitch` interactable and the station-19 ring stay registered, so 19 can still be replayed). Phases: `present` -> `pending` when `beaten` rises while mounted -> `shaking` in `useFrame` once `!isInputBlocked()` (panel closed; plays `glitchHit`) -> after `SHAKE_S = 1.0 s` `burst` (plays `glitchPop`, body unmounted, `GlitchBurst` mounted) -> `gone` on its `onDone` (~1.6 s). `beaten` going false again (progress reset, showcase `resetTo`) returns any phase to `present`. An effect writes `useFinale.defeatPlaying = phase in {pending, shaking, burst}` (state/finale.ts, in-memory only) and its unmount cleanup writes `false`. Nothing here reads the demo switch or `SHOWCASE`.

**Shake** (`k = shake.current`, 0..1 ramp written by the controller, read by the body; no re-render): glitching forced on when `k > 0`; jitter tick threshold `0.09 - 0.06k`; body jitter `0.06 + 0.3k` y / `0.3 + 0.3k` x, roll `+ k*sin(55t)*0.08`, scale pulse `1 + 0.25k*sin(40t)`; 30% + 50%k of cubes get offsets; slice speed `9 + 25k`; flash frequency `90 + 60k` Hz and emissive intensity `+ 2.5k`; orbit pixels pulled in `r*(1 - 0.5k)` and spin `1 + 5k` faster; floor glow brighter and more opaque with `k`.

**GlitchBurst** (src/game/GlitchBurst.tsx, props `position`, `onDone`): 64 cube shards (`glitch:cube` geometry, WILD palette x2.2-2.8) + 48 sparks (`fireworks:ico`, white/cyan/pink x3-3.4, additive) as 2 InstancedMeshes, plus an additive `radialGlow` flash quad (first 0.35 s). Materials `toneMapped=false`, owned via `useDisposable`; shared geometry is not disposed. Colours are written once; fading is by scale (`max(0, 1 - u^2)`), shards drift up and shrink. At `LIFE = 1.6 s` all instances are parked and `onDone` is called once.

**Colours**: WILD `#8a3ffc #ff3dcb #2fe6ff #5a22c8`; INK `#1a0b33`; floor glow `#a64bff`; orbit pixels `WILD[i%3] x2.0`.

**Cubes**: `N_SURFACE = 36`, `N_CORE = 10` = 46 cubes, rendered as 4 `InstancedMesh` (one per colour group, shared `RoundedBoxGeometry(1,1,1, radius 0.12, 2 segs)`, material per group `meshStandardMaterial {color, emissive: color, emissiveIntensity: group 2 ? 1.25 : 0.55, roughness 0.4, metalness 0.1}`, `castShadow`, `frustumCulled=false`). Generated once with `rng(31337)` (LCG: `s = s*1664525 + 1013904223`):
- Surface cube i (0..35): Fibonacci sphere: `y = 1 - (i/35)*2`, `r = sqrt(1-y²)`, `a = i * π(3-√5)`, `rad = 0.86 + rand*0.14`, base = `(cos a * r * rad, y*rad, sin a * r * rad)`; `size = 0.3 + rand*0.2`; `group = GROUP_PATTERN[i % 12]` with `GROUP_PATTERN = [0,0,3,1,0,2,3,0,1,3,0,2]`; `phase = rand*6.28`.
- Core cube (10): base = `((rand-0.5)*0.8, ...)` per axis, `size 0.5`, `group = i%2 ? 3 : 0`.
- Overall body radius about 1.0.

**Frame logic** (`dt = min(rawDt,0.05)`; `t` accumulates):
1. **Glitch events**: if `t > nextGlitch` -> `glitchEnd = t + 0.12 + rand*0.14`, `nextGlitch = t + 2.0 + rand*3.2` (first at t = 2.5); `glitching = k > 0 || t < glitchEnd`.
2. **Jitter tick** every >`0.09 - 0.06k` s (`ticked`).
3. **Facing + hover**: target yaw = `atan2(player - GLITCH_POS)`; `yaw += shortestAngle*(1 - exp(-2.2*dt))`; body `rotation.y = yaw`. `hover = sin(t*1.8)*0.17 + (ticked ? (rand-0.5)*(0.06 + 0.3k) : 0)`; `body.position.y = 2.9 + hover`; `body.position.x = glitching ? (rand-0.5)*(0.3 + 0.3k) : 0`; squash/stretch scale `(glitching ? 1 + rand*0.2 : 1, glitching ? 0.85 + rand*0.1 : 1, 1)` times the shake pulse.
4. **Pupils** follow the player slightly: `look = clamp(dyaw*0.35, -0.1, 0.1)`, `wander = sin(t*0.9)*0.025`, pupil group position `(look + wander, -0.05 + sin(t*0.7)*0.02, 0)`.
5. **Blink**: if `t > nextBlink` -> `blinkEnd = t + 0.14`, `nextBlink = t + 2.4 + rand*3` (first at 3 s); eye group `scale.y = lerp(scale.y, blinking ? 0.12 : 1, 0.6)`.
6. **Cube jitter**: on each tick, every cube: if `rand < 0.3 + 0.5k` its offset `off` = random vector in ±0.15 per axis else `off = 0`; size jitter `sj = 1 + (rand-0.5)*0.34`.
7. **Per-cube matrix**: during a glitch, cubes with `|base.y - sliceY| < 0.28` (`sliceY = sin(t*(9 + 25k))*0.8`) get x-shift `0.5 * sign(sin(phase))`; position `= base + off + (sx, 0, 0)`; no rotation; scale `size*sj` (uniform).
8. **Colour/flash**: per group `color = WILD[i]`; `flash = glitching ? (sin(t*(90 + 60k)) > 0 ? 1 : 0.35) : 0`; `emissive = color.lerp(white, flash*0.7)`; `emissiveIntensity = (i===2 ? 1.25 : 0.55) + flash*1.4 + 2.5k`.
9. **Face**: left brow `rotation.z = -0.38`, `y = 0.66`; right brow `rotation.z = 0.18 + sin(t*2.6)*0.04`, `y = 0.78`. Grin: 9 small cubes (`boxGeometry(1,1,1)`, shared `grinM` material `INK`) placed per `u = i/8*2 - 1`: `x = u*0.5`, `y = -0.36 + 0.2u² + 0.07u`, `z = sqrt(max(0.1, 1.2² - x² - y²))`, position `(x, y, z - 0.02)`, `scale = 0.1`, `lookAt(2x,2y,2z)` (flat smirk).
10. **Floor glow**: color `#a64bff * (1.4 + 1.2k)`, opacity `min(1, 0.42 + sin(t*2)*0.05 + 0.4k)`.
11. **Orbiting pixels**: 9 instanced cubes (`meshBasicMaterial toneMapped=false`, instance colours set once: `WILD[i%3]` x2.0). Seeds from `rng(4242)`: `r = 1.55 + rand*0.55`, tilt Euler `((rand-0.5)*1.2, 0, (rand-0.5)*1.2)`, `speed = (0.5 + rand*0.6) * (i%2 ? 1 : -1)`, `phase = rand*6.28`, `size = 0.1 + rand*0.07`. Angle `ang = phase + orbitSnap * speed` where `orbitAng += dt*(1 + 5k)` and `orbitSnap` is updated only on jitter ticks (pixels hop in steps). Position `(cos ang * rr, sin(ang*1.3)*0.5, sin ang * rr)`, `rr = r*(1 - 0.5k)`, then tilt euler; rotation `(ang, ang*0.7, 0)`; scale `size * (glitching ? 1.6 : 1)`.

**Static parts** (body group):
- floor glow: plane 7.5x7.5 at root-relative `[0, 0.26, 0]`, rotation x -π/2, `meshBasicMaterial` (owned, `useDisposable`) with the `radialGlow()` texture, transparent, additive, depthWrite false, toneMapped false.
- eyes x2 at `[sd*0.4, 0.2, 0.9]`: sclera sphere(0.36; 24,18) scale [1,1.12,0.78], white + emissive white 0.25, rough 0.25; pupil group > sphere(0.19; 20,14) at [0,0,0.2] scale [1,1.08,0.6] `#120826` rough 0.2; highlight sphere(0.055; 10,8) at [0.06,0.07,0.32] basic white.
- brows: box(0.46, 0.085, 0.1) `#1a0b33` rough 0.6 at `[-0.4, 0.66, 0.98]` and `[0.4, 0.78, 0.98]` (uneven = mischievous).
- teeth: group at `[0,-0.3,1.1]` with two boxes (0.1,0.1,0.07) at x ±0.09, white, emissive white 0.3.

There is no friendly state (no pastel colours, cheeks, hat or confetti): Glitch is defeated, not befriended. 2D counterpart: 6.5.

---------------------------------------------------------------------------

## 6. 2D SVG/CSS mission avatars (src/ui/missions/*.tsx)

All pure inline SVG (no images), `aria-hidden` (Lifeguard/Glitch have `role="img"` + `aria-label`). Common drop-shadow `filter: drop-shadow(0 0.3em 0.4em rgba(0,0,0,0.5))` and a soft radial glow circle behind the figure. Used in the mission panels' scene area next to a speech bubble (`.mx-speech`, layout `.mx-scammer`).

### 6.1 Scammer (Mission 3, `Scammer.tsx`) - viewBox `0 0 120 140`, max-width 6.6em
Glow circle (60,68) r62 radial `#8a4dff` 0.45 -> 0. Torso `M8 140 C8 108 30 96 60 96 C90 96 112 108 112 140 Z` gradient `#2c2a42` -> `#14131f`, stroke `#8a4dff` 3; V-collar `M46 98 L60 126 L74 98` stroke `#8a4dff` 3; two drawstrings stroke `#b58bff` 2.5; hood `M60 6 C28 6 14 34 18 62 C20 84 36 100 60 100 C84 100 100 84 102 62 C106 34 92 6 60 6 Z` same gradient, stroke 3.5; dark face opening `#07060d`; skin strip ellipse (60,58) rx24 ry12 `#e9b894`; white eyes (48,58)/(72,58) rx7 ry5, pupils r3 `#2a1a0a`; angry brows `M38 48 L56 55`, `M82 48 L64 55` stroke `#14131f` 4.5; black mask `M33 66 C40 76 80 76 87 66 L86 84 C78 94 42 94 34 84 Z` fill `#111019` stroke `#2c2a42`.

### 6.2 Gamer (Mission 6, `Gamer.tsx`) - viewBox `0 0 120 140`, max-width 6.6em
Glow `#ffe08a` 0.5; teal hoodie gradient `#3ee0c0` -> `#14a98e` stroke `#0e7d69`; yellow button (60,118) r5 `#ffd75a`; neck rect `#f2b98f`; head ellipse (60,62) rx31 ry32 `#ffd2a8` stroke `#d99a6c`; ears `#ffc196`; headset band stroke `#3a3f6b` 4.5, pink ear cups `#ff4f7b`, mic boom to (52,88); orange cap gradient `#ffb13a` -> `#ff7a18` with brim `#ff6a00` (stroke `#c75a08`) and white button; eyes (47,68)/(73,68) white with `#2a3a8a` irises and highlights; cheeks `#ff9aa0` 0.55; big open smile (white teeth, `#e96a73` tongue line); friendly brows `#7a4a2a`. (Note the 3D gamer is orange-hoodie/teal-cap; the 2D one is teal-hoodie/orange-cap: colours are swapped.)

### 6.3 Merchant (Mission 12, `Merchant.tsx`) - viewBox `0 0 120 150`, max-width 7.4em
Glow `#ff9a3c` 0.4; purple coat gradient `#8a3fd8` -> `#53208f` stroke `#2c1048`; orange lapels `#ff9a3c` stroke `#b25c0c`; coat dots (30,128),(90,128) `#ff9a3c`; bow tie `#ff5a3c` stroke `#8a2210` with knot `#8a2210`; face ellipse (60,74) rx27 ry30 `#f1c4a0` stroke `#a8764e`; top hat: brim ellipse (60,48) rx40 ry8 `#1d1230`, crown `M36 46 L38 10 C38 5 82 5 82 10 L84 46 Z` `#2a1a46`, orange band, buckle outline `#7a3c00`; narrow eyes (49,68)/(71,68) rx6 ry4.2 with `#2a1a0a` pupils; slanted brows (`M41 61 L56 64`, `M79 61 L64 64`); nose curve; black mustache with curled ends; sly smile `#7a3c28`.

### 6.4 Lifeguard (Mission 15, `Lifeguard.tsx`, prop `className`) - viewBox `0 0 120 150`
Red body `#e5383b`; skin V `#f2c9a0`; white stripe; arms `#f2c9a0` rotated ±12°; neck `#e8b88a`; head circle (60,58) r30 `#f6d2ad`; red cap `M30 52 C30 22 90 22 90 52 Z` + brim `#c1272d`; white badge circle (60,38) r8 with red cross; eyes (48,68)/(72,68) r3.6 `#2b2118` with glints; cheeks `#f5a38b` 0.6; smile `M48 78 Q60 90 72 78` `#8a3b2a`; yellow lanyard `#ffd75a` and whistle rect `#ffd75a` stroke `#c98b10`. In the panel: `.mx-m15-guard-svg { width:8em; animation: mx-bob 2.6s ease-in-out infinite }` (5.5em on narrow screens); `@keyframes mx-bob { 0%,100% {translateY(0)} 50% {translateY(-0.25em)} }`.

### 6.5 Glitch (Mission 19, `Glitch.tsx`, props `mood: 'mean'|'defeated'`, `hit?`, `heal?`) - viewBox `0 0 160 160`
Colours: `body = '#8b3dff'`, `accent = '#ff2fd0'`, cyan `#2ff3ff`, dark `#5b1fc9`, ink `#1b0b3a`. Ground shadow ellipse (80,146) rx46 ry7 `rgba(0,0,0,0.28)`. Pixel body (all `rect`): top `46,34,68x14`, mid `34,48,92x74`, bottom `46,122,68x12`, accent blocks `34,48,18x18`, `108,104,18x18` (cyan), `62,20,16x16` (cyan), `86,14,16x16` (accent), dark cubes `40,108,14x14`, `100,48,14x14`; floating cubes `26,26,14` cyan, `120,22,12` accent, `136,64,10` cyan, `12,84,10` accent; two glitch slices `30,84,100x8` cyan 0.55 and `30,60,100x6` accent 0.5 (hidden when defeated). Eyes: white circles (62,78),(100,78) r19; pupils (65,81),(103,81) r9 `#1b0b3a`; glints (68,77),(106,77) r3.2 white. Brows: mean = angry `M46 54 L78 60`, `M84 60 L116 54` (stroke 4); defeated = flat lines `46,56→78,56` / `84,56→116,56`. Eyes: mean = pupils + glints; defeated = dizzy spiral paths (class `mx-glitch-dizzy`, spinning) instead. Mouth: mean = zigzag `M60 108 Q70 118 80 110 Q90 118 100 108` stroke 4.5; defeated = small wobbly dark "o" ellipse (80,112) rx8 ry9. Defeated aria-label «Глич се разпада на пиксели».
CSS (missions.css): `.mx-glitch` width 100%, `filter: drop-shadow(0 0 0.6em rgba(190,80,255,0.7))`; body `mx-glitch-jit 1.1s steps(1,end) infinite` (translates of 2-3px: 0:(0,0) 15%:(3,-2) 30%:(-3,1) 45%:(0,0) 60%:(2,2) 75%:(-2,-1)); defeated body uses `mx-glitch-fade 1.8s steps(6)` (opacity flicker + slight shrink) and the loose corner `rect`s drift outward and fade (`mx-glitch-drift`); `prefers-reduced-motion` turns these off; slices `mx-glitch-slice 1.7s steps` (second: delay -0.6s, 2.3s; translateX 0/14/-10/6/-16/0 px); pupils `mx-glitch-look 3.2s ease-in-out infinite` (translateX 0/-4/4/0); `hit` (not when defeated): angry face (steep V brows `44,48→78,64` / `82,64→116,48`, smaller pupils, gritted-teeth mouth, red anger mark at (118,30), `.mx-glitch-redflash` overlay) + `mx-glitch-angry 0.9s steps(1,end)` red glow flicker and a short `mx-glitch-rage` body shake; `heal`: green glow `drop-shadow(0 0 0.9em rgba(120,255,140,0.9))`.

---------------------------------------------------------------------------

## 7. Rebuild checklist

1. Add `tone()` exactly as in 1.1, `shieldShape`, `shortestAngle`, `runtime.player`, the `rng` helpers.
2. Implement `profile.ts`: types, `DEFAULT_COLORS`, `SWATCHES`, `PROFILE_KEY = 'cyberquest.profile.v1'`, load/validate/save, `colorsForSwitch`, `setGender/setColor/setColors`, `g()` and `useG()`.
3. Build `Character` with the rig interface and the body table (3.1): legs with shoes/socks/soles, skirt (girl), hoodie torso + hem + collar, backpack with the emissive shield, straps, arms with sleeves/gloves; colour derivations from 2.6.
4. Build `PlayerHead`: head, ears, eyes (sclera/iris/pupil/two highlights, lashes for girl), brows, nose, cheeks, four-layer open smile (shape maths in 3.2), blink timing (first 2.5 s, every 3-5 s, 0.17 s).
5. Boy hair: merged vertex-coloured geometry (cap + 4 rings with skip rules + 22 crown tufts + temple tufts + fringe + long lock) plus the 3 animated top tufts.
6. Girl hair: cap + back panel + side-swept fringe + face-framing locks, fringe bow clip, two animated pigtails with purple bands and bows.
7. `Player` driver: WASD/arrows camera-relative movement (SPEED 4.6, radius 0.35, obstacle circles, world clamp), heading smoothing 12, ground-height smoothing 16, walk animation constants, step sound every 0.4 s, input blocking via `isInputBlocked()`, spawn from the world.
8. Menu-preview idle animation (3.7).
9. HUD `Avatar` SVG for boy and girl (3.8) with tone-derived hair shades; avatar button opens the "Смени героя" modal.
10. `HeroPicker`/`StartScreen`: cards with live previews, big draggable turntable preview, swatch rows, "🎲 Изненадай ме", keyboard (arrows / Enter), start flow, all Bulgarian labels from 2.7.
11. `Robot`: geometry table 4.1, animation 4.2, face-the-player (NEAR 7), `SpeechBubble` via drei `Html` with the exact CSS and the hide-when-mission-or-modal rule; per-scene positions, 3.2 m interactable labelled "Робот помощник"; the default `ROBOT_LINES`.
12. `ScammerNpc` with the KayKit `Rogue_Hooded` GLB (scale 0.85, idle animation, purple cloak texture tint).
13. `GamerNpc`, `MerchantNpc` (with the 9-s gesture cycle), `LifeguardNpc` from the tables in 5.2-5.4 and their interactables (labels/radii).
14. `GlitchNpc`: 46 instanced cubes in 4 colour groups, jitter/glitch/flash, eyes/brows/grin, shake + `GlitchBurst` defeat sequence when mission 19 is first completed (then gone), 9 orbiting pixels.
15. 2D mission avatars (section 6) and their CSS animations.
16. Verify visually: boy and girl from behind (default camera) look right; hair tufts read slightly darker than the cap, skin reads as the chosen swatch (no orange shift); robot bubble sits centred above the robot, tail down, and disappears under mission panels/modals.
