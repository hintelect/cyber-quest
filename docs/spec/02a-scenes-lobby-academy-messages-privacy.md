# 02a — Scenes part A: Lobby, Academy, Messages town, Privacy garden

Rebuild-grade description of the four hand-built 3D scenes of "Cyber Quest" (Vite + React 19 + TypeScript + React Three Fiber + drei + zustand + Tailwind, UI language Bulgarian). Scenes B (Scams fair, Browsing harbour, Final citadel) are in a sibling file. Everything below describes what the code does today (cross-checked against `REFINE_SPEC.md`; differences are marked "⚠ Spec drift").

Source map for this file:

| Area | Files |
|---|---|
| Lobby | `src/scenes/LobbyScene.tsx`, `src/data/layout.ts`, `src/data/scenery.ts`, `src/data/phDecor.ts`, `src/data/stages.ts`, `src/game/structures.tsx`, `src/game/props.tsx`, `src/game/Portal.tsx`, `src/game/Fireworks.tsx`, `src/game/phProps.tsx` |
| Academy | `src/scenes/AcademyScene.tsx`, `src/data/academyLayout.ts`, `src/game/Academy.tsx`, `src/game/Station.tsx`, `src/game/ScammerNpc.tsx` |
| Messages | `src/scenes/MessagesScene.tsx`, `src/data/messagesLayout.ts`, `src/data/phStages.ts` (MESSAGES), `src/game/MessagesProps.tsx`, `src/game/GamerNpc.tsx` |
| Privacy | `src/scenes/PrivacyScene.tsx`, `src/data/privacyLayout.ts`, `src/data/phStages.ts` (PRIVACY), `src/game/PrivacyProps.tsx` |
| Shared helpers | `src/game/geo.ts`, `shapes.ts`, `materials.tsx`, `models.tsx`, `interaction.ts`, `onTop.ts`, `glowTextures.ts`, `Robot.tsx`, `SceneKit.tsx`, `runtime.ts`, `src/state/ui.ts`, `progress.ts`, `profile.ts`, `src/ui/Minimap.tsx` |

---

## 0. Conventions shared by all four scenes

### 0.1 Coordinates, units, orientation
- Units are metres. Three.js right-handed, **Y up**. The play area is on the X/Z plane. **-Z is "forward/back of the scene"** (portals, castle, academy building, vault are at negative Z); the player spawns at positive or zero Z and faces -Z.
- Heading convention (`runtime.player.heading`): forward vector = `(sin h, cos h)` in (x, z). Spawn `heading = Math.PI` ⇒ forward = (0, -1) = -Z. Player/NPC/Robot meshes have **local +Z = forward**.
- "Compass angle" `a` (deg) used for polar placement: `pol(a, r) = (sin(a)·r, -cos(a)·r)`; 0° = straight ahead (-Z), +90° = +X (right), 180° = +Z (behind the spawn).
- Ground ("Ground", `structures.tsx`): `CircleGeometry(420, 72)` rotated flat, box-UV with `UVS.grass`, material `grass`, receives shadows. It is the same in every scene (y = 0).
- Scene mounting (`src/App.tsx`): one `<Canvas shadows="percentage" dpr=[1,1.75] camera={fov 52, near 0.3, far 600, position [0,2.5,5.6]} gl={antialias:false, toneMapping:NoToneMapping, powerPreference:'high-performance'}>`; children `MaterialsProvider > Lighting + <ActiveScene/> + PostFx`. Scene = `useUI.scene` ('lobby' default | 'academy' | 'messages' | 'privacy' | …). Lighting/post (`SceneKit.tsx`): fog `#c4def2` 120→400, HDRI `kloofendal_48d_partly_cloudy_puresky` (1k for IBL intensity 0.85, 2k as background), sun `directionalLight` at (22,32,14) intensity 2.6 colour `#fff0d2`, 2048² shadow map, shadow frustum ±26, N8AO + Bloom(intensity 0.9, luminanceThreshold 1, smoothing 0.2, mipmapBlur, radius 0.7) + ACES ToneMapping + SMAA. **Bloom only picks up emissive/basic materials with colour values > 1 and `toneMapped:false`** — that is how every "glow" in this document works.
- Camera/player (documented elsewhere): player speed 4.6 m/s, collision radius 0.35 m (passed to `world.clamp` as `margin` and used against obstacle circles), mouse orbit camera, `world.clampCamera` keeps the camera inside each scene.

### 0.2 The `World` interface (per scene walking rules, `src/data/layout.ts`)
```ts
interface Circle { x:number; z:number; r:number }
interface World {
  spawn: { x:number; z:number; heading:number }
  obstacles: Circle[]                       // player (radius 0.35) cannot enter these discs
  clamp(p:{x,z}, margin:number): {x,z}      // keep player walkable (mutates p)
  groundHeight(x:number, z:number): number  // player feet height
  clampCamera(v:{x,z}): void                // keep camera inside the scene (mutates v)
}
```
Each scene exports a `World` (`lobbyWorld`, `academyWorld`, `messagesWorld`, `privacyWorld`) passed to both `<Player world>` and `<CameraController world>`.

### 0.3 Procedural helpers (`src/game/geo.ts`) — needed to reproduce the look
- `rng(seed)`: LCG `s = (s*1664525 + 1013904223) >>> 0; return s/4294967296` (seed `>>>0 || 1`). **Every "random" layout in the project uses this generator with a fixed seed** so scenes are identical on every load (re-implement it exactly if you want the same tree/grass positions; any other PRNG gives an equivalent-looking scene).
- `rbox(w,h,d,r=0.04,seg=2)`: three `RoundedBoxGeometry` (bevelled box); radius clamped to ≤ half of each side.
- `xf(geo, pos, rotEuler, scale)`: bake position/rotation(XYZ euler)/scale into geometry.
- `boxUV(geo, scale, ox, oy)`: box-projected UVs in world metres (1 UV unit = `scale` m). All textures use `repeat 1`; `UVS` constants (m per tile): paving 6, slab 3.4, wall 3.4, grass 3.2, wood 1.5, roof 2.0, bark 0.9.
- `paint(geo, colour, jitter?, rand?)`: flat vertex colour (optional ±jitter brightness). `paintFn` = per-vertex colour function. `merge([...])` merges geometries (keeps position/normal/uv/color, adds white colour/zero uv if missing) → one draw call per material.
- `polar(a,r)`, `sectorShape(r0,r1,a0,a1,steps)` (annular sector in the extrude plane), `extrudeUp(shape, height, bevel, uvScale)` (shape y = -world z; base y=0, top y=height), `extrudeXY(shape, depth, bevel, uvScale)` (centred on z=0).
- Shapes (`shapes.ts`): `archShape(w,h,inset)` = rectangle width w, straight height h topped by a semicircle (total height h + w/2); `shieldShape()` ≈ 1 wide × 1.3 tall (top edge y 0.55, tip y −0.75, x ±0.5, bezier sides); `starShape(outer=0.5, inner=0.22)` 10-point; `arrowShape()` left-pointing arrow ~1.1 wide.
- `cached(key, build)` module-level memo for built geometries; `<Instanced geometry material items>` = static `InstancedMesh` from `{x,y?,z,rotY?,s?}` placements (frustumCulled false).

### 0.4 Materials (`src/game/materials.tsx`, provided by `MaterialsProvider`/`useMats()`)
Poly Haven CC0 PBR textures from `/assets/textures/<name>/<name>_{diff,nor_gl,arm}_<res>.jpg` (diffuse = sRGB, normal + ARM = linear; wrap repeat, anisotropy 8). Textures: `patterned_paving_02` (2k), `rectangular_paving`, `castle_wall_varriation`, `leafy_grass`, `brown_planks_05`, `roof_slates_02` (1k). The ARM map is used as aoMap + roughnessMap + metalnessMap; roughness 1, metalness 0.

| Material | Texture | Tint colour × gain | Normal | Notes |
|---|---|---|---|---|
| paving | patterned_paving_02 | `#ebd2c0` ×2.75 | 0.9 | world-space colour variation scale 0.09, amount 0.22, tint (1.08,0.95,0.9) |
| slate | rectangular_paving | `#8ea0d0` ×3.4 | 0.8 | blue-grey inlay |
| slateLight | rectangular_paving | `#f2e6d6` ×3.8 | 0.8 | light stone trim |
| slateDark | rectangular_paving | `#566090` ×3.0 | 0.8 | emblem |
| stone | castle_wall_varriation | `#e4dfd8` ×4.8 | 0.9 | vertexColors; variation scale 0.18 amount 0.12 |
| grass | leafy_grass | `#5dd22a` ×2.6 | 0.7 | variation scale 0.055 amount 0.35 tint (1.3,1.15,0.55) |
| wood | brown_planks_05 | `#e08a3c` ×3.2 | 0.8 | vertexColors |
| woodDark | brown_planks_05 | `#8f5a2c` ×2.6 | 0.8 | vertexColors |
| bark | brown_planks_05 | `#8a5a34` ×2.2 | 1.0 | vertexColors |
| roofBlue | roof_slates_02 | `#3f78ee` ×3.4 | 0.9 | vertexColors |
| roofClay | roof_slates_02 | `#e2663a` ×3.4 | 0.9 | vertexColors |
| plaster | — | `#ffffff` rough 0.92 | | vertexColors; variation scale 0.35 amount 0.1 |
| iron | — | `#2e3445` rough 0.42 metal 0.55 | | |
| brass | — | `#e0a83e` rough 0.35 metal 0.7 | | |
| glow (lamp glass) | — | `#ffd58a`, emissive `#ffb347` ×3, toneMapped false | | |
| emblem | — | `#e3efff`, emissive `#7fb4ff` ×0.45 | | |
| windowDark | — | `#27324f` rough 0.25 metal 0.2 | | |
| windowLit | — | `#ffe2a0`, emissive `#ffb347` ×1.4 | | |
| cloth | — | `#2b6bff` rough 0.75, DoubleSide, vertexColors | | banners |
| foliage / painted | — | `#ffffff` rough 0.82 / 0.7, vertexColors | | tree/bush/hedge, generic painted props |

### 0.5 Fonts / text
All floating text uses drei `<Text>` with **@fontsource/nunito weight 800**: `nunito-cyrillic-800-normal.woff` for Cyrillic and `nunito-latin-800-normal.woff` for Latin glyphs, digits and "?" (the Cyrillic subset has no digits/"?" — numbers and question marks are rendered with the Latin font as separate `<Text>`; see `SignName` in §4.4). White text, dark outline (`outlineWidth` 0.012–0.025, colour dark navy of the panel).

### 0.6 Interaction system (`src/game/interaction.ts`)
- `useInteractable({id,x,z,radius,label,onInteract})` registers a point in a module registry while mounted.
- `<InteractionSystem/>` (mount once per scene) each frame finds the **nearest** interactable with `distance ≤ radius` to `runtime.player` and writes `useUI.nearby = {id,label}` (null if none) — the HUD shows the label as the "press E" prompt. Key `KeyE` (no repeat) → `triggerInteract()`: ignored while `isInputBlocked()` (a modal open, a scene transition running, a mission panel open, or the hero/gender not yet chosen); otherwise plays sfx `interact` and calls the nearest interactable's `onInteract`.
- Scene change: `goToScene(scene)` = fade-to-white (`transitionTo`: `transitioning=true, fade=1`; after 510 ms run callback; fade back at +200 ms; unblock at +200+450 ms) and sets `scene`, `nearby=null`.
- Toast: `showToast(text, ms=2500)` keeps at most 3 toasts (`slice(-2)` + new).
- `runtime.shake[stageId] = performance.now()` triggers the locked-portal shake (§1.5).

### 0.7 Robot helper (`src/game/Robot.tsx`) — placed in every scene
Procedural floating robot. Props `pos {x,z}` (default lobby `ROBOT_POS = (-3.6, -1.0)`), `idleLook {x,z}` (default (0,4)). Group at `(pos.x, 0.1, pos.z)`; inner "bob" group hovers at `HOVER_Y 0.95 + sin(t·2)·0.055`, `rotation.z = sin(1.3t)·0.05`, `rotation.x = sin(1.7t+1)·0.025`. Heading: within `NEAR_DIST 7` m of the player it turns to face the player, otherwise faces `idleLook`; smoothing `1 - exp(-4 dt)`; `dt` clamped ≤ 0.05.
Parts (local, relative to bob group): body capsule r 0.15 len 0.14 at y 0.3 scale (1,1,0.9), `meshPhysicalMaterial #f6f9ff` rough 0.35 clearcoat 0.6; waist cylinder (0.1→0.075, h 0.07) at y 0.1 `#b9c6dc`; chest shield emblem (shieldShape extruded depth 0.05, scale 0.14, emissive `#5ec8ff` ×2.4) over a dark-blue ellipsoid `#15408f`; thruster cone (r 0.075, h 0.26, additive `#4fd8ff` opacity 0.85, y-scale flicker `1 + sin(18t)·0.12`) + cyan ball r 0.06 at y 0.03; two arms at (±0.17, 0.4) (capsule r 0.04 + blue hand sphere `#2f8cff`); right arm swings `rotation.z = -(0.9 + sin(t·(near?6:2.2))·(near?0.4:0.12))` (waves faster when player near), left `0.35 + sin(2t+2)·0.08`; head group at y 0.66: sphere r 0.25 scaled (1.12,0.92,1), dark glossy visor sphere r 0.2 scaled (1.28,0.9,0.55) at z 0.15 colour `#0a1228`, two "^ ^" eyes (half torus r 0.04 tube 0.0125, cyan `#56e4ff` emissive ×4) at x ±0.085 z 0.262, tiny smile, ear discs `#2f8cff` at x ±0.285 with glowing inner discs `#7fd6ff`, two antennae with pulsing tips (emissive `3 + sin(3t)`). 
Speech bubble: drei `<Html>` at local y 1.27 (`BUBBLE_Y`) inside the bob group, `zIndexRange [5,0]`, pointer-events none; text from `useUI.robotSpeech`; hidden while `activeMission !== null || modal !== null`. CSS: `.robot-bubble-anchor` width 15em, `translate(-50%, calc(-100% - 0.7em))`, font Nunito 800 15px/1.25; `.robot-bubble` white, text `#14264f`, padding .7em 1em, radius 1.2em, pop-in animation .25 s; tail = rotated white square 1.2em.
Every scene registers an interactable `id:'robot'`, radius 3.2, label `'Робот помощник'`; each press advances `idx = (idx+1) % lines.length` and sets `useUI.robotLine = idx, robotSpeech = lines[idx]`. Each scene recomputes its `lines` from progress (the logic is per scene below) and, when the lines change, resets `idx=0` and `robotSpeech = lines[0]`.

### 0.8 Shared scenery kit (`props.tsx`, `structures.tsx`, `scenery.ts`)

**Trees** (`TreeSet`): 5 instanced variants — 3 round (`buildRoundTree(0..2)`), 2 pine; kind `round` → variant `i % 3`, `pine` → `3 + i % 2`; instance scale = `item.s · 0.72`; rotY = `item.rot ?? (i·2.399) mod 2π`. Each variant = trunk (material `bark`) + foliage (`foliage`, vertex-coloured). Round tree: trunk `trunkGeo(2.3, 0.2, 0.13, lean 0.12)` (cylinder r1 0.13 top → r0 0.2 bottom, plus root flare r 0.2→0.31 h 0.35) + `6+v` lumpy foliage clumps (icosphere detail 3, r 0.7–1.05) on a ring radius 0.85–1.25 at y 2.2–3.8 plus a central clump r 1.35 at y 3.0; greens `['#38a535','#4cbb3c','#62cd47','#2f9a3a','#78d94f']`; clump vertices displaced by `1 + 0.11 sin(4.3x+s) sin(3.7y+1.7s) + 0.07 sin(7.1z+5x+2.3s)`, y squashed 0.92, vertex colour = base × (0.62+0.5·up) × lower-canopy darkening. Pine: trunk 1.6 m + 5 open cones tiers (r 1.55→0.5, h 1.5→1.15, y from 1.5 step 0.85, 16 radial segments) with bottom-dark/top-light vertex gradient (`#2f9a4a` or `#3aa655` lerp `#5ccf6a`) and a dark underside disc per tier. Near trees cast shadows; far "forest ring" trees do not.
**Bushes** (`Bushes`): 3 variants of 5 overlapping clumps (centres (0,0.5,0) r 0.78 etc.); variants 1–2 carry 14 tiny flowers (colours `['#ff5a7a','#ffd23a','#ffffff','#ff9a3a','#c07bff']`, gold core `#ffcc33`); item `[x,z,s]`, variant `i % 3`, y 0.1, rotY `i·1.7`.
**Flower patches** (`Flowers`): one instanced geometry of 7 stems (h 0.2–0.32) with flat head sphere r 0.055 + leaf blob; item `[x,z]` → y 0.1, rotY `i·2.1`, scale `0.9 + (i%4)·0.2`.
**Grass** (`GrassField`): one tuft = 7 blades (3 segments, height 0.22–0.48, width 0.035–0.055 tapering, lean 0.05–0.21, offset ±0.11) coloured `#2e8f1e` → `#a6e24f`; `MeshStandardMaterial` vertexColors DoubleSide rough 0.9, **wind sway in vertex shader** (`k = y²·3`; `x += sin(1.9t + ip.x·0.55 + ip.z·0.35)·0.06k`, `z += cos(1.5t + ip.x·0.3 + ip.z·0.6)·0.045k`); per-instance colour = one of 64 HSL colours (`h 0.24–0.29, s 0.55–0.75, l 0.5–0.75`, ×1.5, rng seed 9); item scale `0.8–1.7`, no shadows.
**Procedural lamp post** (`Lamp`, used on the lobby terrace only): stone plinth (two rbox: 0.62×0.34×0.62 and 0.46×0.2×0.46), iron lathe foot + pole (cyl r 0.055→0.07, h 2.7) + 3 torus collars at y 1.0/1.95/3.15 + 2 scroll arcs + hexagonal lantern frame (6 posts) + roof cone r 0.3 h 0.26 at y 3.97; brass finial + collar ball; glass (hex cylinder r 0.17→0.14 h 0.5 at y 3.58 + sphere r 0.09) with material `glow` (blooms). Overall ≈ 4.2 m tall.
**Poly Haven models** (`models.tsx`, glTF in `/assets/models/polyhaven/*.glb`, meshopt; loaded with drei `useGLTF(url,false,true)`; albedo ×1.4 and envMapIntensity 1.5 applied once per material): key → file, default scale: streetLamp `street_lamp_01` 1.05; bench `painted_wooden_bench` 1.45; barrel `wine_barrel_01` 1.2; crateA `wooden_crate_01` 1.4; crateB `wooden_crate_02` 1.4; chest `treasure_chest` 1.5; lantern `wooden_lantern_01` 1.6; planterBox `planter_box_01` 1.6; clayPot `planter_pot_clay` 2.4; pottedPlant `potted_plant_02` 1.5; fern `fern_02` 0.5 (pivot centre); gazania `flower_gazania` 0.6 (c); ursinia `flower_ursinia` 0.6 (c); empodium `flower_empodium` 0.8 (c); firePit `stone_fire_pit` 1.3 (c); pebbles `sand_rocks_small_01` 0.6 (c); rocksA `rock_moss_set_01` 0.4 (c); rocksB `rock_moss_set_02` 0.4 (c). `PhDecor items` = `{name,x,z,y?,rotY?,s?}` → instanced per model (item `s` multiplies the default scale); a glowing sphere r 0.07 (`#ffb454` ×2.6, toneMapped false) is added inside every `lantern` at y = `(y??0) + 0.3·1.6·s`; shadows cast except rocks/ferns/flowers/pebbles. `PhPlanters [x,z,rotY,plant]`: planterBox at y plus the plant at `y+0.52`, rotY `rotY + (i%2)·π`, scale fern 1.5 / empodium 1.4 / gazania & ursinia 1.55. `PhLamp(position)`: `street_lamp_01` (~4 m); its glass material (`/glass/`) is turned emissive (`#ffb454` ×1.6, colour `#ffe2a8`, toneMapped false) and bulb material (`/bulb/`) emissive `#fff3d0` ×3. `PhBench(x,z,rotY?)`: model at y 0.1, default rotY `atan2(-x, -z)` (faces the world origin).
**Banner pole** (`BannerPole {height=10.4, w=1.7, h=4.2, color?}`): iron pole (cyl r 0.07→0.1 + sphere r 0.16) with a `Banner` hung near the top (`y = height − 0.5 − h/2`, z 0.15): cloth plane w×h (5×14 segments, swallow-tail bottom `y += 0.14h(1 − |x|/(w/2))`, wave `z = 0.07 sin(2.3y+3.1x)(0.4 + (h/2−y)/h)`), vertex colours base (default `#2b6bff`) with gold `#ffd35a` side/top edge trim, shading `0.8 + 0.25 sin(2.3y+3.1x+1)`; a shield emblem (extruded shieldShape depth 0.04, scale w·0.5, material `emblem`, at y h·0.06, z 0.06), iron crossbar (cyl r 0.05, length w+0.5) with two brass balls r 0.09. When `color` is given the cloth material is cloned white so the colour comes from the vertex colours only.
**Houses** (`Houses specs` → `HouseSpec {x,z,rotY,variant 0..2,scale}`): 3 hand-built variants merged per material (plaster / wood / roof / glass / stone), drawn as instances (no shadows):

| variant | w × d | wall height h | roof rise rh | plaster | floors | roof material |
|---|---|---|---|---|---|---|
| 0 | 6.4 × 5.4 | 3.3 | 2.4 | `#f7e6c4` | 1 | roofBlue |
| 1 | 7.2 × 5.6 | 5.6 | 2.6 | `#f3cdb8` | 2 | roofClay |
| 2 | 5.6 × 5.0 | 3.8 | 2.2 | `#efd9a0` | 1 | roofBlue |

Construction (all rbox, small bevels): body box + stone footing (w+0.25 × 0.55 × d+0.25, `#e6dccf`); half-timber frame (4 corner posts 0.24 thick, horizontal beams 0.22 high at each floor line on all four sides, two diagonal braces on the front); door frame 1.3×2.4 + door 1.0×2.1 `#5a3a22` + step slab; windows 1.15×1.25 frame + 0.85×0.95 glass + sill + cross mullions (2 on ground floor, +1 centre window on upper floors); roof = two slabs (length hypot(w/2+0.35, rh)+0.1, thickness 0.2, depth d+0.9) tilted by `atan2(rh, w/2+0.35)` + ridge beam 0.3×0.26 + two gable infill triangles (extruded 0.3) with diagonal beams; round attic window (cyl r 0.4, torus ring) on the front gable; chimney 0.8×2.2×0.8 + cap. Instance scale = `spec.scale`. Rotation `rotY` makes local +Z (front/door) face the play area.
**Castle backdrop** (`Castle {position, scale}`): static non-enterable. Blocks (rbox r 0.25, stone material, UV scale 5.5): curtain wall 84×16×9 at (0,8,0); upper keep 20×14×10 at (0,23,-2); top block 11×6×8 at (0,33,-2); gatehouse 12×22×8 at (0,11,4.2); crenellations (1.2×1.5×1.0) 42 along the wall at y 16.9 z 4.1 step 2 from x −41, 10 at y 30.8 z 2.6 from x −9, 6 at y 36.6 z 1.4 from x −5, 6 at y 22.8 z 7.7 from x −5; gate arch (archShape 5×5.5, dark `#2a2236`) at z 8.3; arched windows (dark `#222a44`; four lit ones `windowLit`) along wall rows y 10.5 / 4.6 (x = 6i, |i| ≥ 2, i ∈ −6..6, z 4.6), keep rows; 7 round towers `{x,z,r,h,roof}`: (−36,2,3.6,22,blue) (−22,8,3,28,blue) (−9,3,3.2,24,purple) (0,−6,5,34,blue) (10,4,3.2,26,blue) (24,8,3,29,purple) (37,2,3.8,21,blue); each tower = cylinder (r → 1.1r, 24 seg) + corbel ring (r·1.22, h 0.9) + cone roof (r·1.45, height 3r, blue = `roofBlue`, purple = `roofBlue` clone with colour `#9a6cff`×3.2) + spire cylinder r 0.06 h 3 + pennant plane 2.4×1.2 + windows; plus shield `Banner`s: w 2.4 × h 6 at x ∈ {−30,−15,15,30}, y 11.5, z 4.8; and w 2.2 × h 7 at x ±5, y 25, z 3.3. Placement: lobby `position [0,0,-78] scale 1`; academy `[0,0,-62] scale 0.95`; messages `[0,0,-64] scale 0.95`; privacy has none.
**Gate wall** (`GateWall`, `Academy.tsx`; stone backing behind a portal, local −Z side): rbox slab 6.8×5.6×0.9 at (0,2.8,−1.05) `#ece3d6`, cap 7.2×0.3×1.2 at y 5.75 `#fff8ee`, two pillars ±3.5: 1.3×6.4×1.3 `#f4efe8` at y 3.2, cap 1.6×0.3×1.6 at y 6.5, top block 1.0×0.5×1.0 at y 6.9; material `stone`, casts+receives shadow.
**Fence section** (`FenceItems`, 2 m long along local X; `rotY = π/2` runs along Z): post 0.19×1.15×0.19 at the origin (+ cap 0.26×0.08×0.26 at y 1.17) and two rails 2.06×0.13×0.07 at y 0.46 and 0.86, z 0.06; material `wood`.
**Info signboard** (`InfoSignboard {x,z,rotY,y,scale}`): two posts 0.16×2.35×0.16 at x ±1.0, frame (top/bottom bars 2.5×0.16×0.2 at y 2.25/0.85, side bars 0.16×1.56×0.2 at x ±1.17, y 1.55), cap 2.9×0.12×0.5 at y 2.5, cream panel 2.2×1.4×0.08 `#f3e3bd`, a blue shield (`#2f8cff` scale 0.7 + inner `#d7ecff` scale 0.5 + dark-blue lock block `#1d56b8`) at x −0.62, and three checklist rows (green `#3fbf55` box with a white tick + brown `#7a5a3a` bar) at y 1.88/1.54/1.20. No text.
**UnlockBurst** (`export function UnlockBurst {unlocked, color='#5cb6ff', spark='#9bd8ff'}` in `AcademyScene.tsx`, also used by messages/privacy): child of a portal group at local (0,1.7,0.5). When `unlocked` flips false→true it sets `pending`; the burst starts on the next frame in which `!isInputBlocked()` (so it waits for the mission panel to close), shows toast **«Порталът е отворен!»** and runs 1.9 s: 2 expanding rings (ringGeometry 0.85–1.0, additive, colour×2.2; ring1 starts at t=0, ring2 at t=0.25 s; scale `0.4 + a·4.6`, opacity `1 − a/1.3`, visible while 0<a<1.3), a floor ring (flat, local y −1.6, z 0.4, scale `0.4 + a·3.4`), and 28 sparks (instanced spheres, additive, colour×2.6, direction `a_i = i/28·2π + (i%3)·0.4`, speed `1.8 + ((i·37)%10)/4`, position `(dx·age·0.9, dy·age·0.9 − age²·0.8, dz·age·0.6)`, scale `0.14·(1 − age/1.9)`).
**Portal component** (`Portal.tsx`; used by lobby, exit gates, lobby gates, castle gate): described in §1.5.

---

## 1. LOBBY (scene `lobby`) — "Cyber Quest" hub

### 1.1 Concept
Round paved plaza with a shield emblem inlay; six stage portals (stone arch + glowing doorway + sign with number and name + crest) on a curved terrace along a crenellated stone wall behind (−Z) the plaza; lamp posts between portals; two benches; bushes, planters, trees, village houses in a ring and a huge non-enterable castle backdrop far behind. The player spawns in the plaza centre facing the portals. The robot floats next to the spawn. When the whole game is complete (stage 6 in `stagesCompleted`) fireworks light the sky above the castle and the robot/HUD congratulate.

### 1.2 Dimensions, walkable bounds, collision (`data/layout.ts`)
| Constant | Value |
|---|---|
| `PLAZA_RADIUS` | 12 (visible paved disc, grass beyond except the front-of-portal sector) |
| `WALK_RADIUS` | 15.6 (player centre limit from origin; effective `15.6 − margin`) |
| `PORTAL_RADIUS` | 17 (portal centres on the back arc) |
| `TERRACE_RADIUS` | 17.9 |
| `WALL_RADIUS` | 18.4 |
| `PORTAL_SPAN_DEG` | 40 (portals at −40…+40°) |
| `PORTAL_POCKET_MIN_Z` | 1.2, `PORTAL_POCKET_HALF_W` 1.0 |
| `TERRACE_Y` (= `PLATFORM_TOP`) | 0.28; plaza top 0.1; step top 0.19 |
| `CAMERA_MAX_R` | `WALL_RADIUS − 1.2` = 17.2 |

- **Spawn**: `(0, 0)` heading `π` (facing −Z toward the portals).
- `arcPoint(angleDeg, radius)` → `{x = sin a·r, z = −cos a·r, rotY = −a}`; `rotY` makes the group's local +Z point to the plaza centre.
- `PORTAL_ANGLES` = 6 values `−40 + i·16` = `[−40, −24, −8, 8, 24, 40]`.
- **Walkable clamp** `clampWalkable(p, margin)`: if `|p| ≤ 15.6 − margin` unchanged. Otherwise, for each portal: transform into portal-local (`lz` toward plaza centre, `lx` across the doorway); if `|lx| ≤ 1.0` and `0 < lz < 4`, push `lz` up to at least 1.2 and return (this "pocket" lets the player step onto the terrace steps right in front of a doorway, up to 1.2 m from the portal centre). Else scale p radially back to `15.6 − margin` (so arches/walls are never entered).
- **groundHeight(x,z)**: `r<15.6 → 0.1`; else angle `|atan2(x,−z)|` (deg) ≤ 86 → (`r<16.15 → 0.19`, else `0.28`); else 0.1.
- **Obstacles** (discs): decor obstacles (6 planters r 0.9 at their positions; pottedPlant (−9.2,0.4) & (9.2,0.4) r 0.55; clayPot (±9.4,4.6) r 0.4; lantern (±10.6,4.4) r 0.3), benches (±9.2, 2.5) r 1.2, front-lamp posts (±13.2, 4) r 0.35, bushes `r = 0.9·s` for the 6 bushes with `hypot < 17.6` (all of `BUSHES` except (−15.5,10) and (16,8)). House bushes, trees, barrels/crates/rocks are decorative only (outside the walk radius).
- **Camera clamp**: if `hypot(v) > 17.2` scale back to 17.2.

### 1.3 Element placement table
All positions world metres.

| Element | Position / params |
|---|---|
| Plaza slab | polygon: outer arc r 15.65 for compass −92°…+92° (the portal sector) joined to r 12 for the remaining 176°; height 0.1, material `paving` (see §1.4) |
| Plaza curb | 45 rbox blocks (1.05×0.26×0.55) at r 12.32, compass angles `95°…265°` (n = 44 steps from 95 to 265), y 0.13, material `stone`, painted with ±10 % jitter |
| Steps ring | `sectorShape(15.60, 16.15, ±86°)` height 0.19 (`slateLight`) |
| Terrace platform | `sectorShape(16.10, 17.98, ±86°)` height 0.28 (`slateLight`); trim `sectorShape(15.37, 15.62, ±86°)` height 0.115 |
| Centre inlay | dark disc r 4.9 (h 0.03 @ y 0.1, `slate`) + shield r×4.0 (h 0.05 @ 0.13, `slate`); light rings r 4.55–4.9, 3.95–4.12 (h 0.055 @ 0.13) + shield ×3.5 (h 0.075) + outer ring r 10.12–10.34 (h 0.02 @ 0.1) in `slateLight`; emblem shield ×2.1 (h 0.095 @ 0.13) in `slateDark` |
| Portals 1..6 | at `arcPoint(a, 17)`, y 0.28, rotY `−a`: 1 (−10.93, −13.02) rot 0.70; 2 (−6.91, −15.53) 0.42; 3 (−2.37, −16.83) 0.14; 4 (2.37, −16.83) −0.14; 5 (6.91, −15.53) −0.42; 6 (10.93, −13.02) −0.70 |
| Terrace lamps (procedural `Lamp`) | radius 17.2, y 0.28, angles −32, −16, 0, 16, 32, −48, 48 → (−9.11,−14.59) (−4.74,−16.53) (0,−17.2) (4.74,−16.53) (9.11,−14.59) (−12.78,−11.51) (12.78,−11.51) |
| Front lamps (PhLamp) | (−13.2, 0, 4) and (13.2, 0, 4) |
| Benches (PhBench) | (−9.2, 2.5) and (9.2, 2.5), y 0.1, facing origin |
| Wall | arc radius 18.4, compass −80°…+80° step 2.9° (56 segments); see §1.4 |
| Wall banners | 3 `BannerPole` (height 10.4, w 1.7, h 4.2, blue) at compass −20°, 0°, +20°, radius 19.6 |
| Castle | `Castle position (0,0,−78) scale 1` |
| Robot | `ROBOT_POS = (−3.6, −1.0)`, idleLook (0,4); interact radius 3.2 |
| Lobby planters (`PhPlanters`, y 0.1) | at radius 11.4, compass 118, 140, 162, −118, −140, −162, rotY `−rad(a)` (tangent): (10.07,5.35) fern; (7.33,8.73) gazania; (3.52,10.84) fern; (−10.07,5.35) gazania; (−7.33,8.73) fern; (−3.52,10.84) gazania |
| Decor (`LOBBY_DECOR`) | pottedPlant (−9.2,0.4) s1, (9.2,0.4) s1.1; clayPot (−9.4,4.6), (9.4,4.6); lantern (−10.6,4.4) rotY 0.5, (10.6,4.4) rotY −0.4; barrels (−17.4,6.8), (−18.5,7.9) s0.95 rotY 1, (16.6,8.8) s1.05; crateA (−16.8,8.4) rotY 0.4, (17.2,7.2) rotY −0.3; crateB (−18.3,5.4) rotY 1.9, (18.5,8.4) rotY 0.6 s0.9; rocksA (−19.5,7.0) rotY 0.3, (10.0,19.0) rotY 3.0, (−24.5,−3.0) s1.2 rotY 1.2; rocksB (20.5,6.5) rotY 2.0, (−9.5,18.8) rotY 0.8, (25.0,−3.5) s1.2 rotY 0.2 |
| Bushes (`BUSHES` [x,z,s]) | (−12.6,7,.9) (12.8,7.5,1.0) (−13.4,−3,.8) (13.6,−2,.9) (−8.5,−13.2,.7) (8.8,−13.4,.7) (−15.5,10,1.1) (16,8,1.0) + 30 "house bushes" (2 per house, see below); all at y 0.1 |
| Trees near (`TREES` [x,z,s,kind]) | (−24,−8,1.3,R) (−22,2,1.5,P) (−18,12,1.2,R) (−14,20,1.4,P) (−6,24,1.3,R) (6,25,1.5,P) (14,21,1.2,R) (19,11,1.4,P) (22,1,1.3,R) (24,−9,1.5,P) (−26,−16,1.8,R) (27,−14,1.7,P) (−11,−27,1.6,R) (12,−27,1.6,R) (0,−30,1.8,P) |
| Trees behind wall (`BACK_TREES`) | (−38,−27,2.2,R) (−28,−31,2.0,P) (−20,−27,2.3,R) (−10,−31,2.0,P) (−3,−27,2.4,R) (6,−32,2.1,R) (15,−27,2.2,P) (25,−31,2.3,R) (35,−27,2.0,P) (−46,−38,2.6,P) (46,−37,2.6,R) (−16,−40,2.7,R) (14,−42,2.7,P) (−30,−46,2.8,R) (28,−48,2.8,P) (0,−50,3.0,R) (−8,−58,3.0,P) (9,−60,3.0,R) |

Both tree lists form the "near" `TreeSet` (cast shadows).

**Houses (15, `HOUSE_SLOTS [compassDeg, radius, variant]`, `rotY = −rad(a) + (i odd ? +0.12 : −0.10)`, `scale = 1 + ((i·37) mod 10)/40`)**:

| i | (a, r) | x | z | rotY | variant | scale |
|---|---|---|---|---|---|---|
| 0 | −150, 40 | −20.00 | 34.64 | 2.52 | 0 | 1.00 |
| 1 | −125, 41 | −33.59 | 23.52 | 2.30 | 1 | 1.18 |
| 2 | −100, 38 | −37.42 | 6.60 | 1.65 | 2 | 1.10 |
| 3 | −78, 42 | −41.08 | −8.73 | 1.48 | 0 | 1.02 |
| 4 | −58, 49 | −41.55 | −25.97 | 0.91 | 1 | 1.20 |
| 5 | −40, 56 | −36.00 | −42.90 | 0.82 | 2 | 1.13 |
| 6 | 40, 56 | 36.00 | −42.90 | −0.80 | 1 | 1.05 |
| 7 | 58, 49 | 41.55 | −25.97 | −0.89 | 0 | 1.23 |
| 8 | 78, 42 | 41.08 | −8.73 | −1.46 | 2 | 1.15 |
| 9 | 100, 38 | 37.42 | 6.60 | −1.63 | 1 | 1.08 |
| 10 | 125, 41 | 33.59 | 23.52 | −2.28 | 0 | 1.00 |
| 11 | 150, 40 | 20.00 | 34.64 | −2.50 | 2 | 1.18 |
| 12 | 180, 38 | 0.00 | 38.00 | −3.24 | 1 | 1.10 |
| 13 | 165, 50 | 12.94 | 48.30 | −2.76 | 0 | 1.02 |
| 14 | −165, 50 | −12.94 | 48.30 | 2.78 | 2 | 1.20 |

**House bushes** (`HOUSE_BUSHES`): per house `i`, `rand = rng(900+i)`; for side −1 and +1: `lx = side·(2.8 + rand·1.2)·scale`, `lz = (2.4 + rand)·scale`, world = `(h.x + lx·cos(rotY) + lz·sin(rotY), h.z − lx·sin(rotY) + lz·cos(rotY))`, scale `1.1 + rand·0.5`.

**Outer forest ring** (`OUTER_TREES`, `rng(1234)`, up to 170 trees, ≤ 6000 attempts): `a = rand·360 − 180`, `r = 26 + rand^1.35·95`, position `pol(a, r)`; reject if `z < −48 && |x| < 46` (keeps the castle front clear) or `−48 < z < −20 && |x| < 12`, or within 11 m of any house, 5 m of any `TREES`/`BACK_TREES` tree, 4 m of a bench, or 4.2 m of an already placed tree; scale `1.5 + rand·1.4 + r·0.012`, kind `pine` if `rand < 0.35` else `round`, `rot = rand·2π`. Rendered with `shadow=false`.

**Grass tufts** (`GRASS_TUFTS`, `rng(777)`, **3400**, ≤ 40000 attempts): `a = rand·360 − 180`, `r = 12.4 + rand^1.9·42`; `inBack = |a| < 94`; skip if `inBack && r < 18.9` (plaza + terrace) or `!inBack && r < 12.5`; skip `z < −48 && |x| < 46`; skip within 1.6 m of a bench; scale `0.8 + rand·0.9`, rot `rand·2π`.

**Flower spots** (`FLOWER_SPOTS`, `rng(31)`, **46**): `a = rand·360 − 180`, `r = 13 + rand·6`, skip `|a| < 96`, skip within 2 m of a bench.

### 1.4 How the plaza / wall / terrace are built (`structures.tsx`)
- Plaza slab uses `extrudeUp(plazaShape, 0.1, bevel 0.03, UVS.paving)`; curb blocks get random UV offsets (`rng(3)`).
- Steps/platform/trim merged into one mesh with `slateLight`. Centre inlays: `slate`, `slateLight`, `slateDark` meshes (receive shadow).
- **Wall segment** (for each angle `a` from −80 to 80 step 2.9 → 56): body `rbox(L, 3.2, 1.2, 0.07)` with `L = (2π·18.4·2.9/360)·1.02` ≈ 0.95 m, centre y 1.6; cap `rbox(L+0.03, 0.24, 1.5)` at y 3.32 (`#fff8ee`); two merlons `rbox(0.95,0.78,0.85)` at local x ±L/4, y 3.83. End towers at compass ±84°, radius 18.2: pillar 1.7×4.8×1.7 (`#f4efe8`) y 2.4, cap 2.1×0.3×2.1 y 4.95, top 1.3×0.5×1.3 y 5.35. Material `stone`, casts/receives shadow. Each wall piece is placed by `arcPoint(a, r)` + local offset along the tangent, `rotY = −a`.

### 1.5 Portals — the central lobby object (`src/game/Portal.tsx`)
`<Portal stage badge? hideSign?>`; origin on the floor at the doorway, local +Z faces the viewer/plaza. Constants: `OPEN_W 2.5` (doorway width), `OPEN_H 2.2` (straight height; arch top at 2.2 + 1.25 = 3.45), `SPRING 2.2`.

**Stone** (merged, material `stone`): per side `sd=±1`: plinth `rbox(1.0,0.34,1.2)` at x `sd·(1.25+0.3)`, y 0.17; 5 stacked pillar blocks, heights `[0.4,0.34,0.4,0.36,0.36]` starting y 0.34, width `0.6 + (i%2)·0.06`, depth `0.92 + (i%2)·0.05`, x `sd(1.55 + (i%2)·0.015)`; impost block `0.78×0.24×1.06` at y 2.18; 9 voussoir wedges (arc band inner radius 1.25, outer 1.85, gap 0.014 rad, depth 0.92; the centre keystone radius −0.02/+0.14, depth 1.06, `#fff6ea`); hood moulding band r 1.87–2.05 (depth 1.08, `#fbf3e6`); small caps `0.5×0.2×1.0` and balls r 0.17 at x `sd·1.93`, y 2.3/2.54. Colours `#ffffff` with ±10 % jitter (seed 1717).
**Doorway interior**: `ShapeGeometry(archShape(2.5, 2.2))` at z −0.38, `meshBasicMaterial vertexColors toneMapped false`; vertex colour gradient by `t = clamp(y/3.45)`: bottom = stage colour × (unlocked 0.42 / locked 0.22) → top = colour × (0.10 / 0.05); `doorMat.color = 0.9 + 0.1·pulse` when unlocked.
**Glow rim** (blooms): extruded arch outline (outer archShape 2.5×2.2 minus 2.2×2.2, depth 0.1, bevel 0.015) at z −0.36, `meshStandardMaterial color=emissive=stage colour, toneMapped false`, `emissiveIntensity` unlocked `3.6 + 0.9·pulse` / locked 1.25. Inner outline (archShape(1.8,1.55, inset 0.3) minus (1.7,1.55,0.3), depth 0.05) at z −0.34: unlocked `1.6 + 0.5·pulse` / locked 0.5. `pulse = sin(t·2.2)` (t = accumulated frame dt, independent per portal).
**Floor glow**: ring (`ringGeometry 0.85–1.15, 48`, flat at y 0.02, z 0.15, scale (1,0.8,1)), basic material colour = stage colour ×2.2 (locked ×1.1), opacity `0.8 + 0.2·pulse` (locked 0.4); additive spill plane 3.6×3.2 at y 0.015, z 0.35 with the radial gradient texture (white centre 1 → 0.45 at 45 % → 0 at edge, 128² canvas), colour = stage colour, opacity `0.5 + 0.12·pulse` (locked 0.22).
**Symbol** (group at (0,1.7,−0.28); depends on `stage.symbol`):
- `padlock` (locked): body box 0.8×0.65×0.2 at y −0.15 + shackle half-torus (r 0.24, tube 0.07) at y 0.17 + keyhole (cyl r 0.07 + box 0.05×0.16, `#222a3a`); colour `#e6ebf5`, emissive same ×0.55; whole group scale 1.15. **Reject feedback**: for 0.6 s after `runtime.shake[stage.id]` set: `position.x = sin(55·age)·0.09·k`, `rotation.z = sin(45·age)·0.12·k` with `k = 1 − age/0.6`, lock material emissive flashes `#ff4455` with intensity `0.5 + |sin(14·age)|·2.2`, then returns to `#e6ebf5` ×0.55.
- `shield` (stage 1 or any unlocked-not-final stage): extruded shield (depth 0.1, bevel 0.025) scale 1.25, colour `#8fd6ff`, emissive `#4cc3ff` ×(1.9 + 0.5·pulse), plus a dark-blue (`#0d3b86`) padlock on it (box 0.36×0.3×0.06 + half torus r 0.1).
- `arrow` (back-to-lobby gates): extruded left arrow scale 1.5, colour `#c8fff6`, emissive `#35d0c0` ×(1.9 + 0.5·pulse).
- `star` (stage 6 when unlocked, and unlocked exit portals): 10-point star outer 0.62 inner 0.27, scale 1.2, `#ffd24a` emissive `#ffb300` ×1.6.
**Sign board** (group at (0, 4.78, 0.62), hidden if `hideSign`): iron chains (two cyl at x ±1.3), wooden frame (top/bottom bars 3.85×0.2×0.26 at y ±0.72, side bars 0.2×1.64×0.26 at x ±1.82), four brass studs r 0.075, panel box 3.5×1.3×0.12 colour = stage colour ×0.3, emissive stage colour ×0.22; two thin glowing trim lines (3.4×0.045×0.03 at y ±0.6, emissive ×1.5); **number** (Latin font, `badge ?? String(stage.id)`, hidden if `badge === ''`) fontSize 0.62 at y +0.34 (white, outline 0.02 `#10182b`); **name** (Cyrillic font) fontSize 0.23, maxWidth 3.1, lineHeight 1.05, centred, at y −0.24 (or 0 when no number); crest on top: brass shield scale 0.46 at (0,1.08,−0.02) and stage-coloured emissive (×1.4) shield scale 0.34 at z 0.03.

### 1.6 Stage data (`src/data/stages.ts`) — the portals
```ts
type StageSymbol = 'shield'|'padlock'|'star'|'arrow'
interface Stage { id; name; color; symbol; locked; built }
isStageUnlocked(id, stagesCompleted, open = SHOWCASE) = open || id === 1 || stagesCompleted.includes(id - 1)
isStageCleared(stage, stagesCompleted, open = SHOWCASE) = open || stagesCompleted.includes(stage)   // exit / victory portals
```
`SHOWCASE` is `false` in normal play; with `?showcase=1` (showcase mode, 01 §18.1) every portal is open.
| id | name (verbatim, shown on the sign) | colour | default symbol |
|---|---|---|---|
| 1 | Академия на паролите | `#2b8cff` | shield |
| 2 | Свят на съобщенията | `#a855f7` | padlock |
| 3 | Свят на личните данни | `#3ddc4a` | padlock |
| 4 | Свят на измамите | `#ff8a1f` | padlock |
| 5 | Свят на безопасното сърфиране | `#dfe8f5` | padlock |
| 6 | Финално предизвикателство | `#ffc83d` | star |

All `built: true`. `liveStage(stage, completed)` (LobbyScene): `unlocked = isStageUnlocked(...)`; `locked = !unlocked`; stage 6 → symbol `unlocked ? 'star' : 'padlock'`; others → symbol `'shield'` when unlocked and default symbol was padlock, else unchanged. So a newly unlocked portal shows the open glowing shield with a lock, stage 6 shows a padlock until unlocked and then its gold star. (Unlock chain: stage N is unlocked when stage N−1 ∈ `stagesCompleted`; in showcase mode all are unlocked.)

### 1.7 Interactables, robot lines, toasts (LobbyScene)
- **Portal i** (`id: 'portal-<stage.id>'`, point `arcPoint(angle_i, PORTAL_RADIUS − 0.8)` = 16.2 m, **radius 3**, label = `stage.name`). `onInteract`: read `isStageUnlocked(stage.id, progress.stagesCompleted)` fresh from the store:
  - locked → `runtime.shake[stage.id] = now` and toast **«Този етап е заключен 🔒»**;
  - unlocked but `!stage.built` → toast **«Очаквай следващото приключение!»** (dead path today, all stages are built);
  - else `goToScene(...)`: stage 1 → `academy`, 2 → `messages`, 3 → `privacy`, 4 → `scams`, 5 → `browsing`, 6 → `final`.
- **Robot** (`id:'robot'`, radius 3.2, label «Робот помощник»). Lines (`src/state/ui.ts ROBOT_LINES`):
  1. «Избери етап, за да започнеш приключението си!»
  2. «Започни с Академията на паролите. Силните пароли пазят всичко твое!»
  3. «Движи се с W, A, S, D и гледай с мишката. Натисни E до портал или до мен!»
  When `stagesCompleted` includes 6 (game complete), lines = [g(«Браво! Завърши всички светове! Ти си Кибер герой!», «Браво! Завърши всички светове! Ти си Кибер героиня!»), «Можеш да посетиш всеки свят отново, когато поискаш!», `ROBOT_LINES[2]`]. A `useEffect` on `[robotLines]` sets `useUI.robotLine = 0, robotSpeech = lines[0]` when entering the lobby, when the game completes, and when gender changes (`g()` strings). (Quirk: the lobby does not reset its local `idx` ref when lines change; the academy/messages/privacy robots do.)
- HUD title (`src/ui/Hud.tsx TitleBanner`) in the lobby: gold title «Cyber Quest»; ribbon: normally «Избери етап, за да започнеш!»; when game complete g(«6/6 — Ти си Кибер герой! 🏆», «6/6 — Ти си Кибер героиня! 🏆»); plus pill «Етапи: N/6 отключени» where N = number of unlocked stages (`STAGES.filter(isStageUnlocked).length`). The pill is shown only in the lobby.

### 1.8 Game-complete celebration — Fireworks (`src/game/Fireworks.tsx`)
Mounted only when `stagesCompleted.includes(6)`. One `InstancedMesh` of `SLOTS 7 × (P 72 + 1)` = 511 tiny `IcosahedronGeometry(1, 0)` instances, `meshBasicMaterial color #ffffff, toneMapped false, fog false`; instance colours > 1 so the bloom catches them. `frustumCulled=false`. Palette: `#ffd24a #ff4fa3 #4fd8ff #ffffff #7dff8a #c28bff #ff8a3a`.
- **Scheduler** (per frame, `t = clock.elapsedTime`): first launch when `t ≥ 0.4`; then `next = t + 0.7 + rand·1.1`. A launch takes a free slot (max 7 concurrent): burst origin `ox = (0.1 + rand·0.9)·32·(±1)`, `oy = 24 + rand·15`, `oz = −50 − rand·16` (sky above/in front of the castle at −78); rocket start `sx = ox + (rand − 0.5)·8`, `sz = oz − 8`; colours c1, c2 random from the palette; `ring = rand < 0.3`; `tilt = (rand − 0.5)·1.2`.
- **Rocket phase** (`ROCKET_T 0.85 s`): instance 0 of the slot flies from `(sx, 6, sz)` to the burst origin with ease-out `e = 1 − (1 − u)²`, scale `0.5 + (1−u)·0.15`, colour `#ffe9a8` ×3.4; the 72 spark instances are scaled to ~0.
- **Burst phase** (`BURST_T 2.6 s`): spark directions are a Fibonacci sphere (`y = 1 − (i+0.5)/72·2`, `a = i·π(3−√5)`), speed factor `k_i = 0.82 + ((i·37) mod 11)/55`; if `ring` the direction is a horizontal circle `(cos ra, 0, sin ra)` (ra = i/72·2π) rotated by `tilt`: `dx = cos ra, dy = sin ra·sin(tilt), dz = sin ra·cos(tilt)`. Position = `origin + dir·(20·k_i)·travel − (0, ½·3.4·b², 0)` with `b` = seconds since burst start, `travel = (1 − e^(−1.7 b))/1.7`. Fade `max(0, 1 − u²·1.05)` (u = b/2.6), twinkle `0.75 + 0.25·sin(30t + 1.7i)`, scale `max(0.0001, 0.85·fade·twinkle)`, colour = (`i % 3 === 0 ? c2 : c1`) ×`2.6·(0.6 + 0.4·fade)`. After `0.85 + 2.6 s` the slot becomes free. Inactive instances are parked at y −50 scale 0.0001.
- Accompanying changes: robot congratulates (lines above) and HUD ribbon text (above). The final stage's own victory portal / certificate belong to the Final scene.

### 1.9 Lobby minimap branch (`src/ui/Minimap.tsx`)
Common to all scenes: DOM wrapper 8.4 em circle, border 0.22 em `#3ea6ff`, glow shadow, background `#10203f`, "N" tag at top; `<canvas>` 120 CSS px (× dpr ≤ 2), redrawn every 80 ms from `runtime` (no React renders), clipped to a circle, background radial gradient `#5fae48` → `#3e8a3a`, `k = (60 − 3)/viewRadius`, `mx(x) = 60 + (x − vx)·k`, `my(z) = 60 + (z − vz)·k` (map-up = −Z). Player arrow: polygon (0,−7) (5,5) (0,2) (−5,5) fill `#3db4ff`, stroke white 1.6, rotated by `atan2(sin h, −cos h)`.
Lobby view: centre (0,0), radius `WORLD_R 21` m. Draw order: terrace/wall band = arc stroke `#a79a86`, lineWidth `(17.9 − 12)·k`, centred radius `((17.9+12)/2)·k`, from angle `−π/2 − 1.5` to `−π/2 + 1.5`; plaza disc r 12 fill `#d9c3a1` stroke `#b79c78` 1.5; emblem discs r 4.4 `#7f8fa8` and r 2.2 `#c8d6ea`; 6 portal dots (radius 4 px) at `arcPoint(angle, 17)` filled with the stage colour, stroke `#10203f` 1.5, `globalAlpha 1` if the stage is unlocked else 0.55.

---

## 2. ACADEMY (scene `academy`) — "Академия на паролите" (stage 1)

### 2.1 Concept
A paved courtyard in front of a large blue-roofed academy building (facade at the back, −Z, with a glowing arched doorway, a big sign and a shield-and-padlock emblem), wooden fences left/right, four holographic mission pedestals in a zig-zag arc, a hooded "scammer" NPC (mission 3), the robot, an exit portal in the right fence, a back-to-lobby gate in front (+Z), a castle far behind, and village houses and a forest ring outside. Reference: `reference/academy.png` (mockups removed from the repo — see THIRD_PARTY_LICENSES.md).

### 2.2 Dimensions, walkable area, spawn (`data/academyLayout.ts`)
- Courtyard `COURT = {x0:−14, x1:14, z0:−12, z1:11}`; paved slab x −14…14, z −12.7…12.0, height `COURT_Y = 0.1`. Fence line `FENCE_X = 13.6`.
- Walk rectangle (player centre): `|x| ≤ 13.0`, `−11.4 ≤ z ≤ 10.2`, each reduced by `margin`.
- `groundHeight` = 0.1 everywhere. Camera clamp: `x ∈ [−13.2, 13.2]`, `z ∈ [−11.8, 10.4]`.
- **Spawn** `(0, 5.5)`, heading `π` (facing −Z toward the building).
- Obstacles: `ACADEMY_DECOR_OBSTACLES`, stations r 1.7, NPC r 0.5, benches r 1.1, lamps r 0.35, signboard r 0.9, bushes with `|x| < 13.6` r `0.85·s`. Decor obstacle circles: barrel (−12.6,−7.4) 0.5, crateA (−12.4,−5.7) 0.5, chest (12.4,−7.0) 0.7, barrel (12.8,−3.0) 0.5, crateB (−12.5,−3.2) 0.5, pottedPlants (±3.0, 10.2) 0.5, planters (±3.5,−11.0) 0.9.

### 2.3 Element placement table
| Element | Position / params |
|---|---|
| Courtyard slab | rect x −14..14, z −12.7..12.0, h 0.1, `paving` (UVS.paving) |
| Curb | rbox 0.55×0.26×1.05 at x = ±(14 + 0.1), y 0.13, z from −12.2 to 11.6 step 1.1; skipped on the right side for `3.2 − 2.5 < z < 3.2 + 2.6` (exit-portal gap); `stone` |
| Inlay path | paved lighter strip x −1.9..1.9, z −12.7..−0.5, h 0.03 at y 0.1 (`slateLight`) — leads from the building steps between the two inner stations |
| Fences (`Fences`) | left x −13.6 and right x +13.6, sections at z = −11,−9,…,11 (`rotY π/2`, y 0.1); right side skips z = 2 and 4 (gap for the exit portal at z 3.2); front returns at z = 11.3 (`rotY 0`) for x = ±5,±7,±9,±11,±13 (gap for the lobby gate) |
| Academy building | group at (0, 0, −14·(1−0.82) = −2.52) with scale `ACADEMY_SCALE = 0.82` (pivot = the front plane z = −14); see §2.4 |
| Castle | `Castle position (0,0,−62) scale 0.95` |
| Stations | table in §2.5 |
| Scammer NPC | `NPC_POS = (8.8, −1.2)`, `lookAt (3, 6)` |
| Robot | `ROBOT_POS_ACADEMY = (−5.6, 2.6)`, `idleLook (0, 6)` |
| Info signboard | `SIGNBOARD = (−10.6, −2.2)` rotY 0.9, y 0.1 |
| Exit portal | `EXIT_PORTAL = (13.3, 3.2)`, rotY −π/2 (portal local +Z faces −X), talk point x 11.7 z 3.2; group at y `COURT_Y` with `GateWall` + `Portal` + `UnlockBurst` |
| Lobby gate | `LOBBY_GATE = (0, 11.4)`, rotY π (local +Z faces −Z), talk point z 9.2; `GateWall` + `Portal(LOBBY_STAGE, badge "")` |
| Entrance banners | 2 `BannerPole(height 7.4, w 1.6, h 3.6, blue)` at (±8.8, 0.1, −10.6) |
| Lamps (`PhLamp`, y 0.1) | (−12.2,−5.2) (12.2,−5.2) (−12.2,9.6) (12.2,9.8) |
| Benches | (−11.8, 6.2) rotY π/2; (11.6, 7.2) rotY −π/2 |
| Planters (`ACADEMY_PLANTERS`, y 0.1) | (−3.5,−11.0,0,gazania) (3.5,−11.0,0,fern) (−12.8,−0.4,π/2,fern) (12.8,−5.2,π/2,gazania) |
| Decor (`ACADEMY_DECOR`; y = 0.1 except rocks y 0) | lantern (−2.3,−11.1) rotY 0.3, (2.3,−11.1) rotY −0.3; barrel (−12.6,−7.4); crateA (−12.4,−5.7) rotY 1.4 s0.9; chest (12.4,−7.0) rotY −2.1; barrel (12.8,−3.0) s0.95; crateB (−12.5,−3.2) rotY 0.2 s0.9; pottedPlant (−3.0,10.2), (3.0,10.2) s1.1; rocksA (−18.8,−2.5) s0.8 rotY 0.6, (14.6,17.4) s0.8 rotY 2.8; rocksB (18.8,−2.0) s0.8 rotY 2.2, (−14.6,16.6) s0.8 rotY 1.0 |
| Bushes (`BUSHES_A` [x,z,s]) | (−12.5,−9.8,1.0) (12.5,−9.8,1.1) (−12.6,2.4,.9) (−12.6,8.0,.8) (12.5,−1.4,.9) (−15.2,−2.5,1.3) (−15.6,8.5,1.2) (15.8,−3.5,1.3) (15.6,8.0,1.2) (−15.4,−11.5,1.2) (15.4,−11.8,1.2) |
| Near trees (`TREES_A`) | (−17.5,−7.5,1.9,R) (−17.0,3.8,2.0,P) (−18.6,13.0,1.8,R) (17.8,−8.0,2.0,R) (17.4,7.5,1.9,P) (19.2,−15.5,2.2,R) (−19.2,−16.0,2.2,P) (18.5,14.5,1.8,R) |
| Far houses (`HOUSES_A`, 10) | (x,z,variant): (−30,−14,0) (−34,0,1) (−31,14,2) (−42,−26,1) (31,−12,1) (34,2,0) (30,15,2) (42,−24,0) (−24,30,0) (24,32,1); `rotY = atan2(−x, −6 − z) + (i odd ? 0.1 : −0.08)` (faces (0,−6)): 1.23, 1.85, 2.06, 1.23, −1.46, −1.70, −2.26, −1.07, 2.47, −2.48; `scale = 1.05 + ((i·37)%10)/40`: 1.05, 1.23, 1.15, 1.08, 1.25, 1.18, 1.10, 1.28, 1.20, 1.13 |
| Forest (`FOREST_A`) | `rng(4321)`, 150 trees (≤ 8000 attempts): `a = rand·2π`, `r = 24 + rand^1.3·95`, `x = sin a·r`, `z = −6 − cos a·r`; reject if inside yard+building rectangle padded 5 (`x ∈ (−19, 19), z ∈ (−31, 17.6)`, i.e. `inYardOrBuilding(x,z,5)`), if `|x| < 30 && −52 < z < −26` (castle readable), within 11 m of a far house, 5 m of a near tree, 4.2 m of a placed tree, or inside a rock-clear circle r 3.2 around each academy rock; scale `1.5 + rand·1.4 + r·0.012`, 35 % pines |
| Grass (`GRASS_A`) | `rng(555)`, **3200** tufts: `a = rand·2π`, `r = 8 + rand^1.8·55`, `(sin a·r, −6 − cos a·r)`; skip inside yard/building (pad 0.4) and 30 % of those with `|x|<30 && −52<z<−26` |
| Flowers (`FLOWERS_A`) | `rng(61)`, **40**: `x = (2rand−1)·21`, `z = −14 + rand·30`; skip inside yard rect (pad 0.8) or `|x| < 14.8`, or `z < −12 && |x| < 17` |

`inYardOrBuilding(x,z,pad) = x > −14−pad && x < 14+pad && z > −26−pad && z < 12.6+pad`.

### 2.4 The academy building (`src/game/Academy.tsx`, `buildAcademy`)
Built big then shrunk by 0.82. Constants: `PODIUM_TOP 0.74`, `HALL_H 7.6`, `HALL_FRONT −14`, `FRONT −13.85`, `TOWER_H 16.4`, `TOWER_Z −16.45`. Stone blocks use rbox r 0.2, UV scale 4.5, `#…` tints (±3 % jitter, seed 2025):
- podium 31×0.64×10 at (0, 0.42, −18.6) `#e6dccf`; four entrance steps (`i=0..3`: front z `−12.4 − 0.32i`, height `0.16(i+1)`, width `7.8 − 0.25i`, `#f2e9dc`);
- low hall 12.4×7.6×5.5 at (0, 4.54, −16.75) `#efe6da`; tall central block 8.4×16.4×5.2 at z −16.45 `#e6dcd2`; two wings 7.8×7.6×5.2 at x ±9.8, z −16.6 (`#e9dfd6` left, `#efe6da` right); belt courses; crenellations ±(4.9, 6.0);
- entrance arch frame: `archShape(4.7,3.4)` minus `archShape(3.4,3.4)`, depth 0.5 at z −13.75, `#fff7ec`; keystone; two door pilasters 0.5×4.6×0.6 at x ±2.75 with caps;
- arched windows `win(x,y,z,w,h,lit)` (dark `#222a44` or lit): ±8.2/±11.4 at y 5.3 (1.1×2.3) and y 1.9 (0.8×1.2), plus lit ones at ±5.35, y 4.9;
- roofs (`roofBlue`): main pyramid roof over the tower (hx 5.1, hz 3.7, rise 6.0) with iron finial (cyl, h 3.4) + brass ball r 0.2; wing hip roofs (hx 4.5, hz 3.2, rise 3.2); four round turrets (cyl + corbel ring + cone roof + finial + 2 windows): at x ±6.4, z −14.75, r 1.45, h 12.4, roof 5.0 and at x ±13.6, z −15.4, r 1.9, h 9.6, roof 4.6;
- **glowing doorway**: `ShapeGeometry(archShape(3.4, 3.4))` at (0, 0.74, −13.82), `meshBasicMaterial vertexColors toneMapped false`, vertical gradient `#3f94ff`×1.25 (bottom) → `#1a48d0`×0.8 (top, `t = clamp(y/5.1)^0.8`); rim = extruded arch outline (archShape 3.4×3.4 minus 3.1×3.4, depth 0.06) at z −13.80, colour `#6cc4ff`, emissive `#3aa8ff` intensity `3.4 + 0.7·sin(1.6 t)`; light spill plane 9×5.6 on the ground at (0, 0.111, −11.2) (additive radial glow, colour `#2f8cff`, opacity `0.5 + 0.1·sin(1.6 t)`);
- **Sign** at (0, 8.7, −13.65) in building space: glowing box 6.9×2.3×0.2 (`#59b4ff`, emissive `#2f8cff` ×1.5), inner `RoundedBox 6.6×2.0×0.3` (`#1c4fb5`), two end plates 0.5×2.6×0.34 (`#163f93`) at x ±3.55; text **«Академия\nна паролите»** (two lines, Cyrillic font, size 0.78, lineHeight 1.0, white, outline 0.025 `#0b2a66`) at z +0.2;
- **Emblem** at (0, 12.24, −13.63), scale 2.9: shield (outer extruded depth 0.14, `#3d9cff` emissive `#1f7bff` ×(1.5 + 0.35·sin 1.8t); inner ×0.8 `#1450c8` emissive 0.5+0.12 sin) with a white padlock (RoundedBox 0.46×0.36×0.1 + half-torus shackle, `#f2f9ff` emissive `#bfe4ff` ×0.7).
Merged meshes: stone (`stone`), roof (`roofBlue`), dark (`windowDark`), lit (`windowLit`), iron, brass.

### 2.5 Mission stations (`STATIONS`, `src/game/Station.tsx`)
```ts
interface StationDef { id: 1|2|3|10; num: number; x; z; color: string; name: string; symbol: 'padlock'|'shield'|'envelope'|'phone' }
```
| id | num (shown) | x | z | colour | name (verbatim) | symbol |
|---|---|---|---|---|---|---|
| 1 | 1 | −10.8 | −9.0 | `#2f8cff` | Слабата парола | padlock |
| 2 | 2 | −4.2 | −4.0 | `#2fe27a` | Създай защита | shield (with check) |
| 3 | 3 | 4.2 | −4.0 | `#ff9a2b` | Тайната на акаунта | envelope |
| 10 | 4 | 10.8 | −9.0 | `#7c5cff` | Двойна защита | phone |

Zig-zag arc; neighbour distances ≥ 8.2 m; nearest station 9.5 m from spawn (spacing rule §10 of REFINE_SPEC).
**Interactable**: `id 'station-<id>'`, point = station (x,z), **radius 3.1**, label `Мисия <num>: <name>` (e.g. «Мисия 4: Двойна защита»), `onInteract: openMission(def.id)` (mission panel opens; missions UIs belong to another spec).

**Build** (group at `(x, COURT_Y, z)`; `done = useProgress.missions[id]`; `colour = done ? '#ffc83d' (GOLD) : def.color`; glow multiplier `k = done ? 0.45 : 1`; local time starts at `def.id·1.7`):
- additive light-spill plane 6.4×6.4 at y 0.012 (radial glow texture, colour, opacity `(0.55 + 0.1·pulse)·(done?0.5:1)`);
- stone pedestal (merged, `stone`): cylinders (r 1.82→1.9 h 0.3 at y 0.15 `#efe6da`; r 1.6→1.74 h 0.26 at y 0.43 `#e2d7cc`; r 1.5 h 0.1 at y 0.61 `#f6eee2`; r 1.42→1.46 h 0.1 at y 0.71 `#e8dfd2`) + 12 stud blocks (0.5×0.22×0.34) at radius 1.82, y 0.43, alternating `#f3ebe0`/`#e4d9cc`;
- dark glass disc r 1.38 at y 0.77 (colour×0.16, emissive colour ×0.25k, rough 0.25 metal 0.3);
- glowing rings at `RING_Y 0.78`: torus R 1.22 tube 0.075 (emissive `(3.2 + 0.8·pulse)·k`) and torus R 0.92 tube 0.035 (emissive `(2 + 0.5·sin(2.4t+1.2))·k`); `pulse = sin(2.4t)`;
- two translucent additive hologram columns (open cylinders, height `COLUMN_H 2.4`, centred y 3.0−…: at `RING_Y + 1.2`): outer r 1.12 opacity `(0.22 + 0.04·pulse)·(done?0.55:1)`, inner r 0.72→0.9 opacity `(0.1 + 0.03·sin(3.1t))·(done?0.5:1)`, texture = vertical gradient (alpha 0.05 at top → 0.3 at 60 % → 0.95 at bottom), colour ×1.6/1.8, renderOrder 2;
- **floating symbol** at `SYMBOL_Y 1.95` spinning `rotation.y = 1.15·t`, bobbing `1.95 + 0.1·sin(1.8t)`; symbols are symmetric (look right from every side): Padlock (RoundedBox 0.98×0.76×0.3 `#9fd4ff` emissive `#2f8cff` ×0.5k, half-torus shackle R 0.28, keyhole on both faces `#17315e`, scale 1.05); ShieldCheck (extruded shield scale 1.5 `#4aa6ff`/`#2a86ff` ×0.9k, white tick on both faces); Envelope (RoundedBox 1.5×1.0×0.12 `#fff1d6`, two flaps `#f4d09c`, red "!" badge sphere `#ff3b3b` with white bar+dot on both faces, scale 1.15); PhoneCode (RoundedBox 0.82×1.45×0.14 `#241a52`, screen plane 0.68×1.3 `#1a1240` emissive `#7c5cff` with six white dots (2×3 grid) and two overlapping shields `#4aa6ff`/`#9b82ff` on both faces). When `done`, the symbol is replaced by a big green check (`BigCheck`, two RoundedBoxes `#2fd06a`, emissive `#16b04c` ×1.1, scale 1.55) spinning/bobbing the same way;
- **floating title sign** at `SIGN_Y 3.8`: drei `Billboard follow lockX lockZ` (always faces camera around Y); `useOnTop` draws it over world geometry (all materials depthTest/depthWrite off, `renderOrder = 1000 + round(z·100)`); outer box 3.3×1.28×0.08 (colour, emissive ×1.4×(done?0.6:1)), inner `RoundedBox 3.14×1.12×0.12` (colour×0.22, emissive ×0.18); texts: «Мисия» (Cyrillic, 0.3) at (−0.24, 0.27), the number (Latin font, 0.3) at (0.5, 0.27), the name at (0, −0.2) with `fontSize = min(0.33, 2.85/(len·0.56))`, maxWidth 3.0, centre aligned. White text, outline 0.012 `#10182b`.
- **Completed look**: colour turns gold, glow ×0.45, symbol → green check.

### 2.6 NPC — hooded scammer for Mission 3 (`ScammerNpc.tsx`)
KayKit `Rogue_Hooded` glTF (`/assets/models/characters/Rogue_Hooded.glb`, scale 0.85, skinned, clone via SkeletonUtils), cloak recoloured to dark purple at load time by hue-shifting the diffuse texture (`tintTexture`: pixels with `h∈(0.2,0.5)` and `s>0.2` → `h 0.76, s = min(0.9, 0.9s+0.1), l×0.8`); plays animation `Unarmed_Idle` (fallback `Idle`) with 0.2 s fade; shadows cast only. Group at `(x, 0.1, z)`; within 9 m of the player it turns to face the player, otherwise faces `lookAt`; heading smoothing `1 − exp(−3dt)`.
Interactable: `id 'scammer'`, point NPC_POS, **radius 2.6**, label «Непознат в качулка», `onInteract: openMission(3)`.

### 2.7 Exit portal, lobby gate
- **Exit portal** (`ExitPortal`): `unlocked = isStageCleared(1, progress.stagesCompleted)` (in normal play `stagesCompleted.includes(1)`, never revoked ⇒ players who completed stage 1 before mission 10 existed keep it open). Stage object `NEXT_STAGE = {id 2, name «Към: Свят на съобщенията», color '#a855f7' (stage-2 purple), symbol padlock, locked true, built false}`, with `locked = !unlocked`, `symbol = unlocked ? 'star' : 'padlock'`; sign number badge **"2"**. `UnlockBurst(color '#c58bff', spark '#e6ccff')`. Interactable `id 'exit-portal'`, point `(11.7, 3.2)`, radius 3.2, label «Портал към следващия етап»; `onInteract`: if `isStageCleared(1, stagesCompleted)` → `goToScene('messages')` (teleport, no toast); else `runtime.shake[2] = now` + toast «Завърши мисиите в Академията, за да отключиш портала!».
- **Lobby gate**: `LOBBY_STAGE = {id 0, name «Обратно към лобито», color '#35d0c0', symbol 'arrow', locked false}`; sign shows the name only (badge ""); interactable `id 'lobby-gate'`, point (0, 9.2), radius 3.0, label «Обратно към лобито», `onInteract: goToScene('lobby')`.

### 2.8 Robot script (AcademyScene `robotLines(missions)`; recomputed on `missions` or gender change)
Constants: `STAGE1 = [1,2,3,10]`, `MISSION_NAME = {1:'Слабата парола', 2:'Създай защита', 3:'Тайната на акаунта', 10:'Двойна защита'}`, `TIP_1 = «Силната парола е дълга и смесва думи, цифри и символи!»`, `TIP_2 = «Никога не споделяй паролата си с никого, дори с приятел!»`.
```
done = count(STAGE1 missions done)
if done == 4: return ['Браво! Завърши Академията! Порталът е отворен!', 'Порталът вдясно те чака. Натисни E до него!', TIP_2]
next = first undone id in [1,2,3,10]
hints = {
 1: 'Започни с Мисия 1: Слабата парола. Застани до синия светещ стълб и натисни E!',
 2: 'Отлично! Сега опитай Мисия 2: Създай защита. Зелената колона те чака!',
 3: 'Остана Мисия 3: Тайната на акаунта. Внимавай с човека в качулката!',
 10:'Научи как кодът от телефона пази акаунта ти — Мисия 4: Двойна защита!' }
hint = done==0 ? hints[1] : (next==1 ? 'Върни се към Мисия 1: Слабата парола!' : hints[next])
greet = g('Здравей! Готов ли си да научиш как да създаваш силни пароли?', 'Здравей! Готова ли си да научиш как да създаваш силни пароли?')
return done==0 ? [greet, hint, TIP_1] : [hint, TIP_1, TIP_2]
```
Initial line shown on entering = `lines[0]`; E on the robot cycles.

### 2.9 Academy minimap (`drawAcademy`)
View: centre (0, −0.5), radius 18 m. Paved rect (fill `#d9c3a1`, stroke `#a58a66` 2) x −14..14, z −12.7..12; building: `#8c97b4` rect x −15.5.., z −23, 31×9.4 m, door `#3f7fe8` rect x −4, z −20, 8×6 m; 4 stations circle radius 4.2 px (fill station colour, gold `#ffc83d` when done, stroke `#10203f` 1.5); exit portal rect 6×12 px fill `#2b8cff` at (13.3, 3.2) with alpha 1 if `isStageCleared(1, stagesCompleted)` else 0.5; lobby gate rect 12×6 px `#35d0c0` at (0, 11.4).

---

## 3. MESSAGES TOWN (scene `messages`) — "Свят на съобщенията" (stage 2)

### 3.1 Concept
Purple-accent cosy town square (visual reference `reference/hub_alt.png` (mockups removed from the repo — see THIRD_PARTY_LICENSES.md)), 40 × 34 m, fenced. A winding stepping-stone path runs from the spawn (front, +Z) past a round paved square with a shield inlay to a **non-enterable castle gate** («Сигурен интернет») at the back, with the big castle behind. Four houses, a **post office** with a big **mailbox** (M5), a striped **market stall "игри"** with the friendly stranger **Геймър** (M6), and a **notice board** (M4) — plus **4 hidden glowing message scrolls** to collect for M4. Back-to-lobby gate at the front, exit portal in the right fence. Spacing rule: stations ≥ 9 m apart and ≥ 8 m from spawn.

### 3.2 Dimensions, bounds, spawn (`data/messagesLayout.ts`)
- Fence rectangle: `FENCE_X = 20`, `FENCE_Z0 = −18.4`, `FENCE_Z1 = 15.6` (40 × 34 m). Walk box: `|x| ≤ 19.4`, `−16.9 ≤ z ≤ 14.4` (minus margin). `groundHeight` 0. Camera clamp x ±20.6, z ∈ [−17.6, 14.9].
- **Spawn** `(0, 10.2)`, heading π.
- Obstacles (`OBSTACLES_M`): `MESSAGES.obstacles` (barrel r 0.5, crates r 0.6, pottedPlant r 0.55, clayPot r 0.4, lantern r 0.3, planters r 0.9 — for the items of `phStages.MESSAGES` inside the walk box ±0.2) + building footprints turned into overlapping circles + mailbox (11.6,−5.5) r 0.75 + Геймър (−14.9,−7.3) r 0.5 + notice board (−9.1,−2.0) r 0.9 and (−9.1,−3.0)/(−9.1,−1.0) r 0.7 + benches r 1.0 + lamps r 0.35 + banner poles r 0.3 + bushes in/near the box r `0.75·s` + trees in/near the box r 0.45.
  Footprint circles (`boxCircles(box, r=0.85)`): grid of circles over the axis-aligned box of each footprint (houses `HOUSES_M` with their variant dims × scale, `POST_OFFICE`, `STALL`); `nx = max(1, ceil((w − r)/(1.3r)))`, same for z; circle centres spread from `x0 + 0.55r` to `x1 − 0.55r`. Footprint bounding boxes swap w/d when `|sin rotY| > 0.5` (all rotations are multiples of 90°). House dims `HOUSE_DIMS = [[6.4,5.4],[7.2,5.6],[5.6,5.0]]`.

### 3.3 Element placement table
| Element | Position / params |
|---|---|
| Town square disc | `SQUARE = (0, −4.0), r 3.6`: cylinder r 3.6 h 0.12 (`paving`), 26 curb blocks (0.62×0.2×0.42) at r 3.75, y 0.06, flat shield inlay (extruded shieldShape depth 0.03: outer ×2.1 `#8e54e8` at y 0.07, inner ×1.6 `#eadfff` at y 0.1, shifted z +0.3) and a torus ring R 3.0 (3.6·0.82) tube 0.05 `#a98cf0`, y 0.07 |
| Stepping-stone path | `pathX(z) = 1.3·sin(0.2 z)`; stones every 1.1 m from z 8.2 down to −16.0 (skipping stones within `SQUARE.r − 0.2` of the square centre); each stone rbox 0.95×0.12×0.76 (r 0.05) with `paving` material; jitter from `rng(88)`: `x += (rand−.5)·0.5`, `z += (rand−.5)·0.18`, `rotY = (rand−.5)·0.7`, `s = 0.92 + rand·0.28` |
| Fences (`TownFences`) | left x = −20 for z from −17.8 to 15.2 step 2 (skipping footprints), right x = +20 same, skipping `z ∈ (3.1, 11)` (exit portal gap: `EXIT_PORTAL_M.z ± ...` = `z > 3.1 && z < 11`); back (z −18.4) and front (z 15.6) rows for x = −19, −17,…,19 skipping the gate openings (`|x| ≤ 5.2` at the back, `|x| ≤ 4.8` at the front) and footprints |
| Castle gate | `CASTLE_GATE = (0, −18.3)`: `GateWall` + `Portal(SAFE_INTERNET, badge "", hideSign)` (stage `{id 90, name 'Безопасна мрежа', color '#2b8cff', symbol 'shield', locked false}` = glowing blue shield doorway) + `GateSign`; **no interactable and unreachable (walk limit −16.9)** |
| Castle | `Castle position (0,0,−64) scale 0.95` |
| Notice board (M4) | `NOTICE_BOARD = (−9.1, −2.0)`, rotY π/2, scale 1.25, y 0, drawn with `InfoSignboard` |
| Mailbox (M5) | `MAILBOX = (11.6, −5.5)`, rotY −π/2, scale 1.35 |
| Post office | `POST_OFFICE = (16.2, −5.5)`, rotY −π/2, 7×5 footprint |
| Market stall "игри" | `STALL = (−17.5, −9.5)`, rotY π/2, 4.4×2.4 footprint |
| Геймър NPC (M6) | `GAMER_POS = (−14.9, −7.3)`, `lookAt (0, 4)` |
| Robot | `ROBOT_POS_MSG = (−3.2, 8.8)`, `idleLook (0, −6)` |
| Exit portal | `EXIT_PORTAL_M = (19.7, 7.0)`, rotY −π/2, talk point x 18.1 z 7.0; group at y 0: `GateWall` + `Portal(NEXT_STAGE, badge "3")` + `UnlockBurst(color '#6dff7a', spark '#b8ffbf')` |
| Lobby gate | `LOBBY_GATE_M = (0, 15.4)`, rotY π, talk point z 13.6 |
| Houses (`HOUSES_M`) | (−17.2, 3.8) rotY π/2 variant 0; (−10.0, 12.3) rotY π v2; (−10.0, −15.0) rotY 0 v2; (9.8, −15.1) rotY 0 v1; all scale 1 |
| Far houses (`HOUSES_FAR`, 10) | (x,z,variant): (−31,−10,0) (−33,9,1) (−29,24,2) (31,−8,1) (33,11,0) (29,26,2) (−18,31,1) (18,32,0) (−44,−26,2) (44,−24,1); `rotY = atan2(−x, −z) + (i odd ? 0.1 : −0.08)`: 1.18, 1.94, 2.18, −1.22, −1.97, −2.20, 2.54, −2.53, 0.96, −0.97; scales 1.05, 1.23, 1.15, 1.08, 1.25, 1.18, 1.10, 1.28, 1.20, 1.13 |
| Purple banner poles (`BANNERS_M` [x,z,height]) | (−4.8,−15.4,6.6) (4.8,−15.4,6.6) (−4.8,13.2,5.6) (4.8,13.2,5.6); `BannerPole(height, w 1.4, h = height·0.5, color '#a855f7')` (PURPLE) |
| Lamps (`PhLamp` y 0) | (−1.4,6.2) (2.5,6.2) (−4.6,−9.0) (4.6,−9.0) (10.0,5.5) (−18.2,0.0) (−12.0,−2.0) (14.0,−14.2) |
| Benches (`PhBench`) | (7.6, 5.0) rotY π; (6.6,−4.0) rotY −π/2; (−6.4,−11.0) rotY π/2 (y 0.1) |
| Scrolls | see §3.7 |
| Bushes (`BUSHES_M`, 19) | (−19,−12.4,.8) (−19.2,−17,.9) (−15.9,−16.8,.8) (19,−17,1.0) (6.4,−10.2,.8) (16.4,2.2,.9) (14.2,0,.8) (−16.4,10.4,.9) (−14,8.4,.8) (−19,13.4,.9) (18.6,12.8,.9) (13.4,13.8,.8) (−6.2,8.6,.7) (−21.6,−4,1.3) (−21.8,10,1.2) (21.8,−8,1.3) (21.6,15.5,1.2) (−21.4,−17.5,1.2) (21.4,−18,1.2) |
| Near trees (`TREES_M`) | (−17.6,13,1.3,R) (16.4,12.6,1.3,R) (−24,−13,1.9,R) (−24.5,4.5,2.0,P) (−23.5,19.5,1.8,R) (24,−14,2.0,R) (24.5,16,1.9,P) (−12,22.5,1.8,R) (12,23.5,1.9,P) (−26,−22,2.2,R) (26,−21,2.2,P) (−22.5,−22,2.0,P) |
| Decor (`MESSAGES.decor`) | barrel (−17.6,−5.6); crateA (−18.7,−4.6) rotY .5 s.9; crateB (−16.5,−4.4) rotY 1.2 s.8; barrel (14.8,−10.8) s1.05; crateA (16.4,−11.2) rotY −.3; crateB (13.2,−10.4) rotY .4 s.8; lanterns (8.9,5.6) rotY .4, (6.7,−6.2) rotY −.5, (−6.4,−12.6) rotY .8, (12.7,−3.3); pottedPlant (−2.9,13.2), (2.9,13.2) s1.1; clayPot (−13.4,12.2), (−13.4,3.0); ursinia (−2.6,3.4) s1.4, (3.0,−8.2) s1.4; empodium (3.4,1.6) s1.4, (−3.2,−7.0) s1.4; gazania (4.2,9.0) s1.4; rocksA (−23.4,1.5) s.9 rotY .6, (24.0,11.0) s.9 rotY 2.8; rocksB (23.6,−3.5) s.9 rotY 2.2, (−23.0,15.0) s.9 rotY 1.0 |
| Planters (y 0) | (−3.9, 8.0, π/2, gazania) (3.9, 8.0, π/2, ursinia) (−13.8, 7.2, π/2, fern) (13.6, 5.0, π/2, empodium) |

Scenery generation (`messagesLayout.ts`): `inTown(x,z,pad)` = inside the fence rectangle expanded by `pad`; `blocked(x,z,pad)` = inside a footprint box (+pad), within `SQUARE.r + pad` of the square, within `ringR + 0.5 + pad` of a station, within `0.8 + pad` of a path stone, `x > 16 && 3.5 < z < 10.5` (exit mouth), or `|x| < 4.5 && (z > 12.6 || z < −15.5)` (gates).
- **Forest** (`FOREST_M`, `rng(2468)`, 150): `a = rand·2π`, `r = 26 + rand^1.3·92`, `(sin a·r, −cos a·r)`; skip `inTown(pad 4.5)`, skip `|x| < 30 && −72 < z < −22` (castle readable), within 11 m of far houses, 5 m of near trees, 4.2 m of other forest trees; scale `1.5 + rand·1.4 + r·0.012`, 35 % pines.
- **Grass** (`GRASS_M`, `rng(909)`): 3000 tufts outside the fence (`r = 18 + rand^1.8·58`, skip `inTown(pad 0.4)`, 30 % of those with `|x|<30 && −58<z<−30` dropped) + 1500 tufts inside the fence at uniform random positions skipping `blocked(..., 0.3)`; scale outside `0.8 + rand·0.9`, inside `0.7 + rand·0.8`.
- **Flowers** (`FLOWERS_M`, `rng(71)`): 34 inside the fence (skipping `blocked(...,0.8)`, within 1.8 m of a bench, 1.6 m of a scroll) then up to 56 total in a ring outside the fence (`|x| < 28`, `z ∈ [−21, 19]`, outside `FENCE_X + 0.8`).

### 3.4 Mission stations (ground stations, `MSG_STATIONS`, `GroundStation` in `MessagesProps.tsx`)
```ts
interface MsgStationDef { id: 4|5|6; num: 1|2|3; x; z; ringR; color; line1; name; label; signY }
```
| id | x | z | ringR | colour | sign line 1 | name (sign) | interact label | signY |
|---|---|---|---|---|---|---|---|---|
| 4 (num 1) | −7.0 | −2.0 | 1.25 | `#a855f7` | Мисия 1 | Открий измамното съобщение | Мисия 1: Измамното съобщение | 3.3 |
| 5 (num 2) | 11.6 | −5.5 | 1.55 | `#5a8bff` | Мисия 2 | Пощенската кутия | Мисия 2: Пощенската кутия | 4.6 |
| 6 (num 3) | −14.3 | −9.5 | 1.3 | `#d05bff` | Мисия 3 | Непознат в чата | Мисия 3: Непознат в чата | 6.0 |

(Sign heights differ so the three floating signs never overlap from the spawn camera. Station 5 ring is centred on the mailbox; station 4 ring sits 2.1 m in front of the notice board; station 6 near the stall.) The number on the sign is the per-stage `def.num` (1, 2, 3), not the global id.
`GroundStation` build (group at (x, 0, z); `done` → colour `#ffc83d`, `k = 0.45`): additive spill plane `4.4·ringR` square at y 0.02 (opacity `(0.6 + 0.1·pulse)·(done?.5:1)`); torus R `ringR` tube 0.075 at y 0.05 (emissive `(3.2 + 0.8·pulse)·k`); inner torus R `0.74·ringR` tube 0.035 (emissive `(2 + 0.5·sin(2.4t+1.2))·k`); hologram cylinder (open, r `0.98·ringR`, height 2.8, centred y 1.4, opacity `(0.2 + 0.04·pulse)·(done?.55:1)`); if done a green check (`#2fd06a`, two RoundedBoxes, emissive 1.3) at `y = signY − 1.25` spinning (`1.15 t`) and bobbing `±0.1·sin(1.8t)`; Billboard sign (`useOnTop`) at `signY`: lines `= max(1, ceil(name.length·0.27·0.56/3.3))`, panel height `signH = 0.62 + lines·0.36`, scale 0.8 when lines > 1; outer box 3.7×(signH+0.16)×0.08, inner RoundedBox 3.54×signH×0.12; «Мисия» (0.3) at (−0.24, signH/2−0.3), number (Latin 0.3) at (0.5, …), name fontSize 0.27 maxWidth 3.3 lineHeight 1.1 at y −0.22. Interact `id 'station-<id>'`, radius 3.1.
**Interactions** (`Stations`): stations 5 and 6 → `openMission(id)`. Station 4 (`onBoard`): `n = scrollsFound.length`; if `!SHOWCASE && n < 4 && !missions[4]` → toast «Намери още <4−n> съобщения в града!» else `openMission(4)` (in showcase mode the board always opens M4).
**Gamer NPC interactable**: `id 'gamer'`, point (−14.9, −7.3), radius 2.4, label «Геймър», `onInteract: openMission(6)`.

### 3.5 Buildings and props (how they are built, `MessagesProps.tsx`)
**Post office** (`PostOffice`, 7×5 footprint, wall height 3.9, roof rise 2.3): lilac plaster box `#ece1fa`, stone footing, half-timber frame (posts + beams at y 1.3 and y 3.9), door frame 1.5×2.5 + door 1.1×2.2 `#7a3fd0` with gold knob `#ffc83d`, two windows (frame 1.5×1.35, glass 1.2×1.05, sill, mullions) at x ±2.3, y 1.95; sign plaque above the door: gold `#ffd35a` rbox 3.7×1.05×0.12 + blue `#2b4fd6` rbox 3.5×0.85×0.2 at y 3.25 with text **«Поща»** (Cyrillic, 0.62, white, outline 0.02 `#0b1a60`) at z 2.77; roof slabs in `roofBlue` clone with colour `#9a6cff` ×3.2 (purple); ridge, gable infills `#ece1fa`, chimney `#e0d0c0`, small envelope emblem (white box 0.9×0.62 + lilac flap `#b99bff`) on the gable at y 4.7.
**Mailbox** (`Mailbox`, ×1.35 scale; painted material): base 1.2×0.1×1.0 `#d3c9e0`; pedestal 0.55³ `#5a3aa8`; body rbox 1.2×1.3×1.0 at y 1.2 `#6d56ee`; rounded top = cylinder r 0.6 length 1.0 lying along Z at y 1.85 `#7f6cff`; two gold bands `#ffd35a` at y 0.68, 1.72; slot 0.72×0.1×0.08 `#1a1030` at y 1.5; envelope emblem (white 0.56×0.38 + lilac flap) on the front; red flag (pole + 0.38×0.22 `#ff3b3b`) on the side at x 0.67–0.86.
**Market stall "игри"** (`MarketStall`, 4.2 wide): wood posts (front 3.0 high, back 4.6 high so the awning slopes forward), counter 4.0×1.0×0.9 + top 4.4×0.1×1.25, back wall 4.1×2.5×0.1 with two shelves (y 1.5, 2.1), crates, coloured game cases (`['#ff4d6d','#ffcf3f','#35d0c0','#6d8cff','#a855f7','#4cd964','#ff9a2b']`, 0.3×0.42×0.06; 9 per shelf + 4 on the counter), **striped awning** of 11 slanted slabs (stripe colours cycling `['#e4372f','#fbf7ef','#2d6be0']`, tilt `atan2(0.55, 2.45)`) with round scalloped discs on the front edge; glowing blue screen plane 0.9×0.55 (`#6fd0ff`, emissive `#3aa8ff` ×1.6) at (1.3, 1.62, −0.93); **gamepad sign** above the awning at (0, 4.55, −0.82): gold RoundedBox 3.9×1.3×0.16 (`#ffd35a`, emissive `#ffb300` ×0.6) + dark RoundedBox 3.7×1.1×0.2 (`#232a6b`), a purple gamepad model (RoundedBox 1.25×0.6×0.2 `#8d5bff` + two grips (capsules) + d-pad + 4 coloured buttons `#4cd964 #4fa9ff #ff4d6d #ffd24a` + 2 sticks) at x −1.2, and text **«игри»** (Cyrillic, size 0.78, white, outline 0.03 `#0b0f40`) at x 0.75; the sign sways `rotation.z = sin(1.2t)·0.012`.
**Castle gate sign** (`GateSign`, local to the castle gate at y 6.75, z −0.45): glowing box 5.5×1.45×0.22 (`#59b4ff`, emissive `#2f8cff` ×(1.4 + 0.3 sin 1.6t)), RoundedBox 5.25×1.2×0.3 `#1c4fb5`, text **«Сигурен интернет»** (Cyrillic 0.56, white, outline 0.02 `#0b2a66`).
**Геймър NPC** (`GamerNpc.tsx`, procedural, same proportions as the player): group at (x, 0, z); colours hoodie `#ff8a1f` (dark `#e96a0c`), pants `#2b4fb8`, skin `#f0b48c`, cap `#18c6c8` (dark `#0f9fa2`). Parts: legs (two capsules each + white sneaker ellipsoid with a pink `#ff3d6e` glowing sole), hoodie torso capsule scaled (1.1,1,0.82) + hem torus + pocket box, gamepad badge on the chest, hood drape torus, glowing purple (`#a855f7`) headset ring at the neck; left arm bent forward holding a small dark gamepad (`#2a2f55` with cyan/yellow buttons); **right arm waving** (`armR.rotation.z = 2.55, x 0.1`, forearm swings `sin(6.5t)·0.45`); head sphere r 0.2 with ears, happy eyes, cheeks, smile, brown hair under a teal cap (dome + brim + button + gold `#ffd24a` stripe), purple headset ear-cup. Idle: body bob `|sin(2.6t)|·0.02`, sway `sin(1.3t)·0.03`; head yaw `sin(0.8t)·0.15`. Heading: within 9 m of the player it turns toward the player, else toward `lookAt`; smoothing `1 − exp(−3dt)`.

### 3.6 Mission 4 scrolls (hidden message scrolls)
`SCROLLS` (`SCROLL_COUNT = 4`): s0 (−17.4, −14.8) behind the market stall, back-left corner; s1 (5.3, −11.4) by the corner of the back-right house; s2 (−15.6, 9.2) between the front-left houses; s3 (15.2, 1.0) behind a bush by the right fence.
`ScrollItem` (group at (x, 0, z)): purple additive ground glow (plane 2.8² at y 0.03, `#b983ff`, opacity 0.65), faint golden beam (open cylinder r 0.38, h 3.4, `#ffd35a`, opacity 0.2, vertical gradient texture); floating envelope body at y `1.15 + sin(2t)·0.12`, `rotation.y = 1.3t`, `rotation.z = sin(1.4t)·0.08` (time offset `(x+z)·0.37`): RoundedBox 0.7×0.46×0.08 `#f4ecff` (emissive `#b27cff` ×0.9), flaps `#d9c2ff`, wax seal spheres `#8a3ffc` on both faces; golden **"!" waypoint** (billboard): additive glow plane 2.6² `#ffc83d` (opacity 0.55) + gold material `#ffd23a` emissive `#ffb800` ×2.4 shapes (cylinder r 0.17→0.1 h 0.62, ball r 0.17, dot r 0.108) bobbing `y = 2.95 + 0.14·sin 2t` and pulsing scale `1 + 0.05 sin 3.2t`.
Interactable: `id 'scroll-<x>-<z>'`, radius 2.3, label «Съобщение», `onInteract` = collect.
Collect (`Scrolls` in MessagesScene): `collectScroll(i)` (adds i to `useUI.scrollsFound`, which also plays sfx `collect`), `useBursts.add(x, 1.2, z)` (particle burst), toast **«Намери съобщение! (n/4)»**; when `n ≥ 4` additionally toast **«Всички са намерени! Отиди до дъската за обяви.»** (3200 ms). Already found scrolls are not rendered; once mission 4 is done **no scrolls render at all**. `scrollsFound` is in-memory only (not persisted; `resetScrolls` exists but is never called) so a page reload re-hides them.
**Burst** (`Bursts`, a zustand list): 26 sparks, additive spheres (colours cycle `#ffd35a`, `#d6b8ff`, `#ffffff` ×2.4), direction `a_i = i/26·2π + (i%3)·0.5`, horizontal speed `1.2 + ((37 i) % 10)/5`, up `1.0 + ((13 i) % 7)/4`, position `(dx·age, dy·age − 2.2 age², dz·age)`, scale `0.11(1 − age/1.3)`, plus an expanding floor ring (0.85–1.0, scale `0.3 + 3.2 age`, `#c79bff` ×2.2, opacity `1 − age/0.9`); removed after 1.3 s.

### 3.7 Robot script (MessagesScene `robotLines(missions, found)`)
`STAGE2 = [4,5,6]`; `TIP_1 = «Не отваряй съобщения от непознати и никога не натискай странни връзки!»`; `TIP_2 = «Ако нещо те притеснява, веднага кажи на възрастен, на когото вярваш!»`; `greet = «Здравей! Днес ще научим как да разпознаваме измамите в съобщенията!»`.
```
next = first undone in [4,5,6]
if none: ['Супер! Вече знаеш как да пазиш съобщенията си!', 'Порталът вдясно те чака. Натисни E до него!', TIP_2]
left = max(0, 4 - found)            // found = scrollsFound.length (reactive)
hints = {
 4: left > 0 ? `Намери 4 скрити съобщения в града! Остават ${left}.`
             : 'Намерих всичките! Върни се при дъската за обяви и започни Мисия 1!',
 5: 'Отиди до голямата пощенска кутия пред пощата за Мисия 2: Пощенската кутия!',
 6: 'Поговори с Геймъра до магазина за игри за Мисия 3. Внимавай какво му отговаряш!' }
started = any stage-2 mission done || found > 0
return started ? [hints[next], TIP_1, TIP_2] : [greet, hints[next], TIP_1]
```
Recomputed when `missions` or `found` changes (so the robot's counter updates live).

### 3.8 Exit portal and gates
`ExitPortal`: `unlocked = isStageCleared(2, progress.stagesCompleted)`. Stage `NEXT_STAGE = {id 3, name 'Към: Свят на личните данни', color '#3ddc4a', symbol padlock, locked true, built false}`; badge **"3"**; locked ⇒ padlock, unlocked ⇒ star. Interactable `id 'exit-portal'`, point (18.1, 7.0), radius 3.2, label «Портал към следващия етап»: if `isStageCleared(2, stagesCompleted)` → `goToScene('privacy')` (teleport); else `runtime.shake[3] = now` and toast «Завърши трите мисии, за да отключиш портала!». Lobby gate: label «Обратно към лобито», `goToScene('lobby')`, radius 3.0.

### 3.9 Messages minimap (`drawMessages`)
View centre (0, −1.4), radius 24 m. Fence rectangle fill `#7cc15f` stroke `#a58a66` 2; paved square (circle r 3.6, `#d9c3a1`); path stones as 4×3 px rects; building footprints `#9a86c9`; stations circle radius 4.2 px (station colour, gold when done, stroke `#10203f`); gates: castle gate rect 12×4 px `#2b8cff` at (0,−18.3), lobby gate `#35d0c0` at (0, 15.4), exit portal rect 4×12 px `#3ddc4a` at (19.7, 7.0) alpha 1 when `isStageCleared(2, stagesCompleted)` else 0.5; unfound scrolls (only while mission 4 not done and found < 4): gold `#ffc83d` circles r 3 px stroke `#7a4b00` 1.2.

---

## 4. PRIVACY GARDEN (scene `privacy`) — "Градината на тайните" (stage 3)

### 4.1 Concept
A green-accent park of ~42 × 36 m enclosed by hedges. A winding paved avenue leads from the back-to-lobby gate (front, +Z) past a **fountain** to a round stone **vault «Трезор»** at the back (−Z) with a huge round vault door with a glowing green fingerprint (not enterable). A **treasure chest** in front of the vault (M7), a **profile kiosk** with a big glowing screen on the left (M8), and a **photo booth** with a tripod camera on the right (M9). Flower beds, hedges, benches, lamps, green banners, far village houses and a forest ring outside. Exit portal in the right hedge.

### 4.2 Dimensions, bounds, spawn (`data/privacyLayout.ts`)
- `PARK = {x0:−20.6, x1:20.6, z0:−17.8, z1:17.0}` (hedge line). Walk box: `|x| ≤ 19.9`, `−17.0 ≤ z ≤ 17.2` (minus margin). `groundHeight` 0. Camera clamp x ±21.0, z ∈ [−18.0, 17.3]. Colour `GREEN = '#3ddc4a'`.
- **Spawn** `(0, 12.5)` heading π.
- Obstacles: `PRIVACY.obstacles` (decor + planters inside the box), vault ring (16 circles r 1.4 on radius `VAULT.r − 0.7 = 4.1`) + vault centre r 3.4 + two small ones at (∓3.6, −9.2) r 0.7, fountain r `2.5 + 0.3`, chest r 0.9, kiosk feet (3 circles r 0.8 at local x −1.5/0/1.5), booth feet (r 1.1 at local x −0.6, 0.7; camera tripod r 0.45), benches r 1.0, lamps r 0.35, banner poles r 0.3, trees (`|x|<19.5`, `|z|<17`) r 0.45, bushes (`|x|<18.5`, `|z|<16.4`) r `0.7·s`, **low hedges** (polyline → circles r 0.5 every ≤ 0.9 m). Tall boundary hedges are not circles (the walk box handles them). 
  Computed footprints: kiosk feet world (−14.05,−2.36) (−13.20,−3.60) (−12.35,−4.84); booth feet (12.91,−2.73) (13.54,−1.59); `BOOTH_CAM` at (9.61, −3.54) rotY 0.78. (`toWorld(x,z,rotY,dx,dz) = (x + dx cos r + dz sin r, z − dx sin r + dz cos r)`.)

### 4.3 Element placement table
| Element | Position / params |
|---|---|
| Vault «Трезор» | `VAULT = (0, −13.2)`, radius 4.8, height 5.6; plaza pad `VAULT_PLAZA = (0, −6.4) r 3.3` |
| Fountain | `FOUNTAIN = (−5.4, 4.6)`, radius 2.5, paved plaza r 4.0; built at y 0.06 |
| Chest (M7) | `CHEST = (0, −5.4)`, rotY 0, y 0.1 |
| Profile kiosk (M8) | `KIOSK = (−13.2, −3.6)`, rotY 0.97 (faces ≈ (+0.83, +0.56)), ring distance 3.2 |
| Photo booth (M9) | `BOOTH = (13.2, −2.2)`, rotY −1.07, ring distance 3.2; tripod camera `BOOTH_CAM = (9.61, −3.54)` rotY 0.78 |
| Stations | §4.4 |
| Robot | `ROBOT_POS_P = (−3.7, 9.3)`, `idleLook (0, 14)` |
| Exit portal | `EXIT_PORTAL_P = (20.8, 7.0)`, rotY −π/2, talk (19.2, 7.0); hedge gap `z ∈ (2.6, 11.4)` on the east side |
| Lobby gate | `LOBBY_GATE_P = (0, 17.9)`, rotY π, talk z 16.2; hedge gap `|x| < 5.2` on the south side |
| Paved pads (`PADS` [x,z,r]) | fountain (−5.4,4.6,4.0); vault plaza (0,−6.4,3.3); station-8 pad (−10.56,−1.79,2.3); station-9 pad (10.39,−0.66,2.3); lobby-gate pad (0,16.4,2.3); exit pad (19.2,7.0,2.2) |
| Benches (`BENCHES_P`) | (−5.4,9.6,π) (−10.4,4.6,π/2) (3.4,6.4,−π/2) (−5.6,−6.4,π/2) (5.6,−6.4,−π/2) (11.6,−8.6,−π/2) (−10.8,−10.2,0.6) |
| Lamps (`LAMPS_P` PhLamp y 0) | (3.8,8.6) (2.8,3.0) (2.9,−0.6) (−3.9,−9.6) (3.9,−9.6) (−9.8,−6.4) (9.6,−6.0) (18.3,4.4) (18.3,9.6) (−11.6,1.2) (−10.8,9.6) (5.2,4.6) |
| Green banners (`BANNERS_P` [x,z,height]) | (−8.0,15.6,6.4) (8.0,15.6,6.4) (−9.0,−10.4,6.8) (9.0,−10.4,6.8); `BannerPole(height, w 1.4, h = height·0.5, color '#3ddc4a')` |
| Bushes (`BUSHES_P`) | (−19.4,15.8,1.0) (19.4,15.8,1.0) (−19.2,−16.4,1.1) (19.2,−16.4,1.1) (8.0,8.8,.8) (−11.6,12.4,.9) (12.4,12.6,.9) (−18.4,−2.0,1.0) (18.8,−5.2,1.0) (−16.6,3.8,.9) (−7.6,−12.8,.9) (7.8,−13.6,.9) (−12.2,−15.6,1.0) (12.4,−15.4,1.0) |
| Near trees (`TREES_P`) | (−17.2,13.6,1.5,R) (17.4,9.6,1.4,P) (−17.8,−7.0,1.6,R) (18.4,−6.6,1.6,P) (−10.4,−14.8,1.5,R) (10.8,−14.6,1.5,P) (−17.6,3.2,1.5,R) (13.4,16.0,1.4,R) (−13.4,15.8,1.4,P) (19.0,−14.4,1.7,R) (−19.0,−13.6,1.7,P) |
| Far houses (`HOUSES_FAR_P`, 10) | (−30,−4,0) (−31,12,1) (31,−2,1) (32,14,2) (−24,28,2) (26,28,0) (−14,−32,1) (15,−33,0) (−38,−22,2) (38,−20,1); rotY (same formula `atan2(−x,−z) ± …`): 1.36, 2.04, −1.59, −1.88, 2.35, −2.29, 0.33, −0.33, 0.97, −0.99; scales 1.05, 1.23, 1.15, 1.08, 1.25, 1.18, 1.10, 1.28, 1.20, 1.13 |
| Decor (`PRIVACY.decor`) | pottedPlant (−7.3,9.2), (5.4,−8.6) s1.1; clayPot (−12.0,4.6), (3.4,8.1); lantern (−3.2,−8.4) rotY .4, (3.2,−8.0) rotY −.4, (−8.1,6.2) rotY .2, (8.1,6.2) rotY −.2, (−9.2,−7.2), (9.2,−7.2); rocksA (−24.0,12.0) s.9 rotY .5, (24.0,12.5) s.9 rotY 1.4; rocksB (24.2,−12.0) s.9 rotY 2.0 |
| Planters (y 0) | (−17.4,3.6,π/2,gazania) (17.2,−2.4,π/2,ursinia) (16.6,13.4,π/2,empodium) (−17.2,−2.8,π/2,fern) (−9.8,13.0,0,gazania) (9.8,13.0,0,ursinia) |
| Path flowers | generated in the scene: for the first 3 paths, every 7th sample point (from index 4 to `len − 4`) gets a clump of kind `['ursinia','empodium','fern','gazania'][(i + pathIndex) % 4]` at the path normal offset `w/2 + 0.9`, alternating sides (`side = ((i/7) % 2 < 1) ? +1 : −1`), `rotY = i`, scale 1.5 — added to `PRIVACY.decor` as extra `PhDecor` items |

**Paths** (`PATHS`, Catmull-Rom centripetal curves sampled every ≈ 0.55 m; `{w, pts}`): ① w 2.8 lobby gate → vault plaza: (0,16.4) (1.0,14.0) (−1.0,11.2) (0.9,7.8) (−0.8,4.4) (0.7,0.8) (−0.7,−2.2) (0,−3.8); ② w 2.4 fountain → kiosk: (−6.0,1.2) (−8.2,0.1) (−10.2,−0.8) (S8); ③ w 2.4 avenue → booth: (0.7,0.9) (4.2,2.2) (7.4,2.4) (9.0,0.6) (S9); ④ w 2.4 east branch → exit: (7.0,2.6) (10.6,5.2) (15.0,6.6) (19.2,7.0); ⑤ w 2.2: (−2.6,−7.6) (−6.4,−8.8) (−10.0,−8.2) (−13.2,−10.6); ⑥ w 2.2: (2.6,−7.6) (6.4,−8.8) (10.0,−8.4) (13.4,−10.8). Rendered as ribbon meshes: a wider light edge ribbon (`w + 0.55`, y 0.025, colour `#c4b8a2`, material `stone`, UV UVS.wall) under the top ribbon (`w`, y 0.05, white, `paving`, UV UVS.paving); half-width wobble `1 + 0.05 sin(0.8 i + seed)`, per-vertex brightness 0.92–1.08.
**Pads**: cylinder h 0.12 (`paving`) + curb blocks every ≈ 0.72 m (0.62×0.2×0.42 `stone`) + for pads r > 3 a green inlay torus R `0.84r` tube 0.05 (`#58c866`) at y 0.07.
**Hedges** (`HEDGES` polylines, segment every 1.9 m, rbox 1.98×h×0.86 r 0.3 + 5 top spheres + 4 side spheres, colours `['#2f9a3a','#38a535','#4cbb3c','#2a8a38']`, `foliage` material; **low** h 0.85 / **tall** h 1.35): tall boundary — west x −20.6 z −17.8…17.0; east x 20.6 z −17.8…2.6 and 11.4…17.0 (exit gap); south z 17.0 x −20.6…−5.2 and 5.2…20.6; north z −17.8 x −20.6…−5.8 and 5.8…20.6. Low garden hedges: (−4.6,11.0)→(−4.6,15.8); (4.6,11.0)→(4.6,15.8); (−5.6,−3.0)→(−8.8,−3.0)→(−8.8,−5.2); (5.6,−3.0)→(8.8,−3.0)→(8.8,−5.2). Segment rotY = `atan2(dx, dz) − π/2`.
**Flower beds** (`BEDS` ellipses {x,z,rx,rz,rotY}): (−13.0,10.8,2.3,1.2,.15) (9.6,10.2,2.3,1.2,0) (−17.2,4.8,1.7,1.5,.4) (16.8,14.0,1.9,1.5,−.3) (4.6,−1.8,1.4,1.0,−.2) (16.6,3.0,1.4,1.1,.1) (−15.4,−12.6,2.4,1.4,.3) (16.0,−11.4,2.4,1.4,−.3); soil = squashed cylinder h 0.14 `#5e3d25`, edge blocks (0.5×0.26×0.3) every ≈ 0.55 m; flowers = `Flowers` patches on a 0.62 m grid inside each ellipse (`BED_FLOWERS`); plus 26 loose flower spots (`rng(515)`, skipping `blocked(...,1.0)`).
**Scenery generation**: `blocked(x,z,pad)` = within `VAULT.r + pad + 0.4` of the vault, inside any pad+pad, within `ringR + 1.3 + pad` of a station, inside a bed ellipse, within `3.2 + pad` of the kiosk or `2.6 + pad` of the booth, near a path (`w/2 + pad`), `x > 17 && 3 < z < 11`, or `|x| < 4.5 && (z > 16 || z < −17)`. **Forest** `FOREST_P` (`rng(1357)`, 150): `r = 22 + rand^1.3·95`, `(sin a r, −cos a r)`, skip `inPark(pad 4.5)` (`x ∈ (−25.1, 25.1)`, `z ∈ (−22.3, 22.9)`), 11 m from far houses, 5 m from near trees, 4.2 m from trees. **Grass** `GRASS_P` (`rng(424)`): 3000 outside (`r = 16 + rand^1.8·55`, skip `inPark(pad 0.4)`) + 2600 inside the park (uniform, skipping `blocked(..., 0.3)` and within 1 m of a bench).

### 4.4 Mission stations (`PRIV_STATIONS`, `PrivacyStation`)
```ts
interface PrivacyStationDef { id; num?; signScale?; x; z; ringR; color; name; label; signY; signX?; signZ? }
```
| id | ring centre (interaction point) | ringR | colour | name (sign) | label | signY | sign position |
|---|---|---|---|---|---|---|---|
| 7 (num 1) | (0, −5.4) = chest | 1.7 | `#3ddc4a` | Кое е лично? | Мисия 1: Кое е лично? | 1.9 | (0, signY, −3.0) (`signZ = CHEST.z + 2.4`) |
| 8 (num 2) | `KIOSK + fwd(0.97)·3.2` = (−10.56, −1.79) | 1.35 | `#22d3a0` | Безопасният профил | Мисия 2: Безопасният профил | 5.7 | above the kiosk (−13.2, 5.7, −3.6) |
| 9 (num 3) | `BOOTH + fwd(−1.07)·3.2` = (10.39, −0.66) | 1.35 | `#9be63a` | Снимката издава | Мисия 3: Снимката издава | 6.3 | above the booth (13.2, 6.3, −2.2) |

The sign number is the per-stage `num` (1, 2, 3), not the global id. `fwd(rotY) = (sin rotY, cos rotY)`. Interaction: `id 'station-<id>'`, radius 3.1, label as above, `onInteract: openMission(id)`. Build is the same as the Messages `GroundStation` (ring at y 0.11, spill plane at y 0.10, hologram column height 2.8; done → gold, ×0.45, green check at `signY + 0.95`) but with the sign offset by `(signX − x, signZ − z)` and the number from `def.num ?? def.id`. **Sign title** is rendered by `SignName`: if the name ends with «?» the base text is drawn with the Cyrillic font (shifted x −0.08) and the «?» is a separate Latin-font `<Text>` positioned after the measured text width (`onSync` reads `textRenderInfo.blockBounds`), because the Cyrillic subset lacks "?" (title font size 0.27, maxWidth 3.3, lineHeight 1.1, y −0.22; scale 0.8 when the name wraps to >1 line; `signH = 0.62 + lines·0.36`, `lines = max(1, ceil(len·0.27·0.56/3.3))`).

### 4.5 How the big props are built (`PrivacyProps.tsx`)
**Fountain** (at (−5.4, 0.06, 4.6)): lathe basin (profile r,y: (0,0.02) (2.7,0.02) (2.72,0.6) (2.5,0.72) (2.22,0.72) (2.2,0.46) (0,0.46), 56 seg, `#ece5d8`); tower = stem (cyl 0.28→0.42, h 1.1, y 0.95) + bowl 1 (lathe to r 1.5, y 1.2–1.74) + stem 2 (y 1.6) + bowl 2 (r 0.8, y 2.0–2.36) + top ball r 0.2 at y 2.4, all `#f1ebdf`, `stone` material; water disc r 2.24 at y 0.58 (`meshPhysicalMaterial #41b9ec`, emissive `#0a7bb5` ×(0.28 + 0.05·sin 1.4t), clearcoat 1, opacity 0.88); 3 expanding ripple rings (ring 0.92–1.0, scale `0.5 + ph·1.5`, opacity `(1−ph)·0.55`, `ph = (0.32 t + i/3) mod 1`); a vertical jet (cyl 0.05→0.1 × 0.4 at y 2.52, `y-scale = 1 + 0.08 sin 5.5t`); **34 water drops** (instanced spheres r 0.035–0.065) following parabolas: `p = (0.75 t + phase) mod 1`, radius `0.12 + rmax·p`, `y = 2.5 + (0.58 − 2.5)p² + h·4p(1−p)·1.4`, clamped ≥ 0.58.
**Vault «Трезор»** (at (0, 0, −13.2), R 4.8, H 5.6): cylinder body (y centre H/2 + 0.35), base ring (R+0.55 → R+0.62, h 0.35), step (R+0.3, h 0.22), cornice + lip, all `#ebe4d6`; 14 pilasters (0.62×H×0.55, `#f4efe5`) around the back/sides (skipping the ±0.62 rad front sector); round portholes (cyl r 0.32, `windowLit`) at y `0.62H + 0.35` except the front; copper-green dome = hemisphere r R + 0.18 scaled y 0.58 at y H + 0.87 (`MeshStandard #58bd8f` metal 0.55 rough 0.38) with 10 half-torus ribs (`#f1ebdf`), brass ball r 0.36 + brass cone (r 0.16 h 1.1) finial. **Door** on +Z at (0, 2.75, R): stone cylinder r 2.5 (lying, length 1.4), brass torus R 2.42 tube 0.17, steel disc r 2.18 (`#aab6c4` metal 0.92), dark-steel ring R 2.1, 12 brass bolts at radius 1.82, two iron hinges at x −2.3 y ±1.05, recess disc r 1.48 (`#0b1d14`), glowing ring R 1.42 tube 0.05 and **fingerprint** = 8 concentric partly-broken arcs (radius `0.2 + 0.125 i`, gap `0.45 + ((37 i) % 7)·0.09`, rotation `1.1 + 0.83 i`, tube 0.04/0.03) + extra short inner arcs on odd rings (i = 3,5,7) + centre dot, material `#6dff7a` emissive `#3ddc4a` intensity `3.4 + 0.8·sin 2t` (blooms); additive green halo plane 4.6² at z +0.95 (opacity `0.5 + 0.1 sin 2t`); green floor spill plane 6.4×5.2 at (0, 0.095, R+2.2) (opacity `0.55 + 0.1 sin 2t`). **Two pillars** at (±3.5, 0, 4.0) local (stone cylinders, plinth/shaft/capital) topped by green orbs r 0.34 (`#8dff98`, emissive `#3ddc4a` ×(2.6 + 0.6 sin 2t)). **Name plaque** at (0, H+1.55, R+0.5): glowing box 4.5×1.3×0.2 (`#7dff8c` emissive ×(1.5 + 0.3 sin 1.6 t)), RoundedBox 4.26×1.06×0.3 `#12502a`, text **«Трезор»** (Cyrillic 0.62, white, outline 0.02 `#0b2f19`).
**Treasure chest** (M7, at (0, 0.1, −5.4)): wooden body rbox 1.6×0.7×1.0 + base + three iron straps + corner studs; gold heap inside (flattened sphere `#ffd34d`, emissive `#ff9d1a` ×0.55, metal 0.8) + 4 coins; a hinged arched lid (half-cylinder r 0.5, length 1.6) pivoting at (0, 0.8, −0.5) with iron bands and a brass lock; front brass lock plate. **Lid animation**: `target = 1` if mission 7 done or the player is within 6.5 m of the chest, else 0; `open += (target − open)(1 − exp(−4 dt))`; `lid.rotation.x = −open·0.62`; gold glow plane opacity `open·(0.55 + 0.12 sin 3t)`.
**Profile kiosk** (M8, group at (−13.2, 0, −3.6) rotY 0.97): stone base 5.0×0.34×1.7; two dark-metal posts (0.3×3.4×0.3 at x ±2.15, y 1.9; material `#232b3d` metal 0.6); screen frame 4.7×2.9×0.32 at y 2.95; **screen** = 1024×600 canvas texture plane 4.3×2.52 (`meshBasicMaterial map`, brightness `0.92 + 0.06 sin 2.1t`): dark teal gradient background (`#0a2a3a`→`#0b4a33`) with a 48 px green grid, rounded card (stroke `#4dffa0` 6 px), title **«МОЯТ ПРОФИЛ»** (800 44px Nunito), shield-with-tick top right, a yellow smiley avatar (radius 140 at (230,335), small red hat triangle), nickname **«СинДракон77»** (70px white), two faded text bars, a green pill with lock icon and **«Само приятели»**, and a 5-bar safety meter (4 filled `#4dffa0`, 1 faint); a moving scan line (plane 4.3×0.07 additive, `y = 2.75 + ((0.35 t) mod 1 − 0.5)·2.3`); glowing green strip 4.7×0.14×0.45 at y 4.5 (emissive `2.4 + 0.5 sin 2.4t`); additive halo plane 7.2×4.8 at z +0.6 (`#3ddc90`, opacity `0.34 + 0.05 sin 2.1t`); a control podium at z 1.55 (stone box 1.5×1.0×0.7 + tilted tablet 1.3×0.1×0.8 with a bright green `#58ffa8` screen).
**Photo booth** (M9, group at (13.2, 0, −2.2) rotY −1.07): floor 3.2×0.24×2.5 `#4a3f6e`; back wall 2.9×3.3×0.22 `#19b8b0` at z −1.0; left wall `#ff5fa2`, right wall `#ffb62e` (0.24×3.3×2.2 at x ±1.45); roof 3.5×0.34×2.8 `#7a4dff` at y 3.7 with three yellow stripes (`#ffe14a`); warm light panel 2.4×2.6 (`#fff1c8`, emissive `#ffd27a` ×0.75) on the back wall; a stool (cyl + red `#e8344f` seat); brass curtain rod + two pulled-aside curtains made of 5 red strips each (`['#e8344f','#c9243f','#f0485f']`); roof sign RoundedBox 2.5×0.78×0.3 `#2a1a5c` with text **«ФОТО»** (Cyrillic 0.48, `#ffe14a`, outline `#3a1a00`) and 5 pulsing bulbs (emissive `1.6 + 0.9 sin 6t`). **Tripod camera** at `BOOTH_CAM` (rotY `BOOTH.rotY + 1.85`): 3 iron legs, head, body RoundedBox 0.62×0.42×0.36 `#2b3144`, lens cylinders, blue lens glass, flash box, red LED, billboard flash glow plane 3.2² and a `pointLight` (colour `#fff4d6`, distance 10, decay 2). **Flash cycle** every 3.4 s: `f = ph < 0.45 ? exp(−8 ph) : 0` (ph = t mod 3.4) → point light intensity `55 f`, flash box emissive `0.6 + 9 f`, glow opacity `min(1, 1.1 f)`; the LED blinks (intensity 4 vs 0.4 at 4 Hz) during `ph ∈ (2.4, 3.4)`.

### 4.6 Robot script (PrivacyScene `robotLines(missions)`; recomputed on `missions` change)
`STAGE3 = [7,8,9]`; `TIP_1 = «Личните данни са като тайни: не ги казвай на непознати!»`; `TIP_2 = «Преди да споделиш нещо онлайн, попитай възрастен, на когото вярваш!»`; `greet = «Здравей! Тук ще научим кои данни са лични и как да ги пазим!»`.
```
next = first undone in [7,8,9]
if none: ['Страхотно! Твоите тайни са в безопасност!', 'Порталът вдясно те чака. Натисни E до него!', TIP_2]
hints = {
 7: 'Отиди до сандъка пред Трезора за Мисия 1: Кое е лично?',
 8: 'Големият екран отляво е за Мисия 2: Безопасният профил!',
 9: 'Фотобудката вдясно те чака за Мисия 3: Снимката издава!' }
started = any of [7,8,9] done
return started ? [hints[next], TIP_1, TIP_2] : [greet, hints[next], TIP_1]
```

### 4.7 Exit portal and gates
`ExitPortal`: `unlocked = isStageCleared(3, progress.stagesCompleted)`; stage `NEXT_STAGE = {id 4, name 'Към: Свят на измамите', color '#ff8a1f', symbol padlock, locked true, built false}`, badge **"4"**; `UnlockBurst(color '#ffb066', spark '#ffd9b0')`. Interactable `id 'exit-portal'`, point (19.2, 7.0), radius 3.2, label «Портал към следващия етап»: completed → `goToScene('scams')` (teleport); else `runtime.shake[4] = now` + toast «Завърши трите мисии, за да отключиш портала!». Lobby gate: `id 'lobby-gate'`, point (0, 16.2), radius 3.0, label «Обратно към лобито», `goToScene('lobby')`, `GateWall` + `Portal(LOBBY_STAGE, badge "")`.

### 4.8 Privacy minimap (`drawPrivacy`)
View centre (0, −0.4), radius 22 m. Park rect fill `#6fbf5a` stroke `#2f7a3a` 2; paths stroked `#d9c3a1` (round caps/joins, `lineWidth = max(2, w·k·0.8)`); low hedges stroked `#2f8a3c` 2 px (tall ones skipped); pads discs `#d9c3a1`; fountain disc `#58c4f0` radius `FOUNTAIN.r·0.85`; vault disc `#9aa7b4` radius `VAULT.r`, stroke `#10203f` 1.5, with a green `#3ddc4a` dot (3 px) at (0, `VAULT.z + VAULT.r − 0.6`); stations green `#3ddc4a` (gold `#ffc83d` when done) 4.2 px circles; lobby gate rect 12×4 px `#35d0c0` at (0, 17.3); exit portal rect 4×12 px `#ff8a1f` at (20.8, 7.0), alpha 1 when `isStageCleared(3, stagesCompleted)` else 0.5.

---

## 5. Rebuild checklist (in order)

1. **Foundations**: coordinate/heading conventions (§0.1); the LCG `rng`; geometry helpers (`rbox`, `xf`, `boxUV`, `paint`, `merge`, `extrudeUp`, `extrudeXY`, polar sector shapes); shapes (arch, shield, star, arrow); `cached()` and `Instanced`.
2. **Materials**: six Poly Haven textures (paths in §0.4) + the material table with world-space colour variation; fonts Nunito 800 (Cyrillic + Latin) for all `<Text>`; Latin font for digits and "?".
3. **Scene kit**: Canvas settings, HDRI sky/IBL, sun with 2048 shadow, fog, N8AO + Bloom (threshold 1) + ACES + SMAA (§0.1).
4. **Interaction + World + UI store contract**: `useInteractable`/`InteractionSystem` (E key, nearest in radius), `World` interface, `goToScene` fade, `showToast`, `runtime.shake`, `robotSpeech`, `isInputBlocked`.
5. **Shared props**: Ground, GrassField (wind shader, 64 tints), tree variants (3 round + 2 pine), bushes (3), flower patch, procedural Lamp, house variants (3), castle backdrop, banner/BannerPole, fence section, GateWall, InfoSignboard, Poly Haven model table + `PhLamp/PhBench/PhDecor/PhPlanters`, Robot (bob/wave/bubble), UnlockBurst, Portal.
6. **Portal component** with all states (locked padlock + shake/flash, unlocked pulsing glow, shield/arrow/star symbols, sign board with number/name/crest) — used by lobby, exit gates, lobby gates, castle gate.
7. **Lobby**: constants + `clampWalkable` + `groundHeight` + obstacles; plaza/steps/terrace/inlay, 56-segment wall + end towers, 3 wall banners, castle at (0,0,−78), 15 houses (table) + bushes + near/back trees + 170-tree outer ring + 3400 grass tufts + 46 flower spots; 6 portals on the ±40° arc at radius 17 with `liveStage` lock logic; 7 terrace lamps + 2 front PhLamps + 2 benches + planters + decor; robot at (−3.6,−1) with the 3-line / game-complete scripts; portal interactables (radius 3, toasts); `Fireworks` when stage 6 complete; HUD title/ribbon/pill; minimap lobby branch.
8. **Academy**: court slab/curbs/inlay/fences with gaps; building (0.82 scale, doorway glow, sign «Академия на паролите», shield+padlock emblem); castle (0,0,−62); 4 stations (table, pedestal, rings, columns, floating symbols, billboard signs, gold/check completed look) with `Мисия N: name` labels; scammer NPC at (8.8,−1.2) (purple Rogue_Hooded, mission 3); signboard; entrance banners; planters/decor/lamps/benches; exit portal (badge 2, burst, toasts, ⚠ non-teleporting) and lobby gate; robot lines logic (4 missions); forest/grass/flowers; minimap academy branch.
9. **Messages**: 40×34 fence, stepping-stone path, shield-inlay square, 4 houses + 10 far houses, post office («Поща»), mailbox, stall («игри», gamepad sign), notice board, castle gate with «Сигурен интернет» sign (non-interactive) + castle (0,0,−64); 3 ground stations (4/5/6) with special board logic; Геймър NPC; 4 scrolls with waypoint markers, collect toasts and burst; purple banners; exit portal (badge 3, mission-based unlock) and lobby gate; robot lines with live scroll counter; scenery generation (forest 150, grass 3000+1500, flowers 34+22); minimap messages branch (incl. unfound scroll dots).
10. **Privacy**: 42×36 park with winding paths (Catmull-Rom ribbons), pads, hedges (tall/low), 8 flower beds, fountain (animated ripples/jet/drops), vault «Трезор» (fingerprint door, dome, pillars, plaque), treasure chest with proximity-opening lid, profile kiosk (canvas-textured screen, scan line), photo booth + tripod camera flash cycle, 3 stations (7/8/9; `SignName` with Latin «?»), green banners, lamps, benches, path flowers, far houses/forest/grass; exit portal (badge 4, mission-based) and lobby gate; robot lines; minimap privacy branch.
11. **Verify**: spawn positions/facing (lobby (0,0), academy (0,5.5), messages (0,10.2), privacy (0,12.5), all heading π); nearest station ≥ 8 m from spawn; all labels/toasts/robot lines match the Bulgarian text above (including `g()` pairs: «Готов/Готова ли си…», «Кибер герой/героиня»); locked portal shake + toast; scroll counting 1…4 and board gating; unlock burst waits for the mission panel to close; fireworks only after stage 6.
