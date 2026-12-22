# 02b - Scenes part B: Stage 4 Fair, Stage 5 Harbour, Stage 6 Citadel + Poly Haven prop system

Scope: `src/scenes/{ScamsScene,BrowsingScene,FinalScene}.tsx`, `src/data/{scamsLayout,browsingLayout,finalLayout}.ts`,
`src/game/{ScamsProps,ScamsStations,MerchantNpc,BrowsingProps,BrowsingWorld,BrowsingStations,FinalWorld,FinalStations,GlitchNpc}.tsx`,
the Poly Haven placement system (`src/game/phProps.tsx`, `src/game/models.tsx`, `src/data/phStages.ts`, `src/data/phDecor.ts`),
the golden-hour lighting in `src/game/SceneKit.tsx`, and the three minimap branches in `src/ui/Minimap.tsx`.

All coordinates are metres in the three.js world: **+X right, +Y up, +Z toward the spawn / camera ("south" on the minimap), -Z away ("north")**.
`rotY` is a rotation about +Y in radians; a group rotated by `rotY` has its local +Z pointing to world `(sin rotY, cos rotY)`.
Hex colors are exact. "painted" means vertex-colored geometry rendered with the shared `m.painted` material.

---

## 0. Shared building blocks used by every scene in this file

These live in other spec files (shared kit). Only the interface and the values that matter for rebuilding THESE scenes are repeated.

### 0.1 Geometry-builder idiom (`src/game/geo.ts`, `src/game/props.tsx`)
Everything that is not a Poly Haven model is built from procedural geometry, merged per material, cached once (`cached(key, build)` = a module-level Map memo), and drawn as one mesh or one `InstancedMesh`.

| Helper | Meaning |
|---|---|
| `rbox(w,h,d,r=0.04,seg=2)` | bevelled box (three `RoundedBoxGeometry`); radius is clamped to half the smallest side |
| `xf(g, pos, rot(euler XYZ), scale)` | apply a TRS matrix to a geometry in place, returns it |
| `paint(g, color, jitter?, rand?)` | write a flat per-vertex color (jitter = random brightness factor `1 +/- jitter`) |
| `paintFn(g, fn(x,y,z,nx,ny,nz,out))` | per-vertex color function |
| `boxUV(g, scale, ox, oy)` | box-projected UVs, 1 UV unit = `scale` metres (use `UVS.*` tile sizes) |
| `scaleUV(g, su, sv)` | multiply UVs (cylinders/cones) |
| `merge([...])` | merge geometries keeping only position/normal/uv/color (missing color = white, missing uv = 0) |
| `rng(seed)` | LCG: `s = (s*1664525 + 1013904223) >>> 0; return s/4294967296` (seed 0 becomes 1) |
| `Instanced({geometry, material, items:{x,y?,z,rotY?,s?}[], colors?, castShadow=true, receiveShadow=true})` | static InstancedMesh, `frustumCulled=false`; `colors` cycle per instance and multiply the material color |

Local helper shorthands re-declared in the prop files: `box(w,h,d,pos,color,r=0.03,rot)` = painted `rbox(...,r,1)`; `sph(r,pos,color,scale)` = 14x10 sphere; `cylg(r0,r1,h,pos,color,seg=14,rot)` = painted cylinder; `rod(a,b,r,color)` = painted 8-sided cylinder strut between two points; `plane(w,h,pos,color)`.

### 0.2 Materials (`src/game/materials.tsx`, `useMats()`)
`m.painted` (white, rough 0.7, vertexColors), `m.wood` / `m.woodDark` (brown_planks_05, tint `#e08a3c` / `#8f5a2c`, vertex colors), `m.stone` (castle_wall_varriation, vertex colors), `m.paving` (patterned_paving_02), `m.slate` / `m.slateLight` / `m.slateDark` (rectangular_paving), `m.grass`, `m.roofBlue` / `m.roofClay` (roof_slates_02), `m.iron` (`#2e3445`, metal 0.55), `m.brass` (`#e0a83e`), `m.glow` (emissive `#ffb347` x3, not tone mapped), `m.foliage` (white vertex-colored), `m.windowDark` (`#27324f`), `m.windowLit` (`#ffe2a0` emissive 1.4).
`UVS` tile sizes (metres per texture tile): paving 6, slab 3.4, wall 3.4, grass 3.2, wood 1.5, roof 2.0, bark 0.9.
`clothMat` (exported from `ScamsProps.tsx`): `MeshStandardMaterial({color:'#fff', roughness .82, side DoubleSide, vertexColors:true})` - used for all fabric and the palm trees.
`flagMat`: same but no vertex colors, roughness 0.8 (colored per instance).

### 0.3 Station widget `PrivacyStation` (`src/game/PrivacyProps.tsx`) - the glowing ground ring + floating sign used by M11-M19
Props `{def: PrivacyStationDef, onInteract, children?}`, where `def = {id, num, x, z, ringR, color, name, label, signY, signX?, signZ?, signScale?}`.
* Registers interactable `id:'station-<id>'`, radius **3.1**, `label: def.label`.
* `done = progress.missions[def.id]`; color = `#ffc83d` (gold) when done else `def.color`; `k = done ? 0.45 : 1`.
* Ground group at `(def.x, 0, def.z)`: (1) additive glow plane `ringR*4.4` square at y 0.10 using the radial-glow texture, opacity `(0.6 + 0.1 sin(2.4t)) * (done?0.5:1)`; (2) torus ring radius `ringR`, tube 0.075 at y 0.11, emissive `(3.2 + 0.8 sin 2.4t) * k`; (3) inner torus radius `ringR*0.74`, tube 0.035, emissive `(2 + 0.5 sin(2.4t+1.2)) * k`; (4) open hologram cylinder radius `ringR*0.98`, height 2.8 at y 1.4, additive, vertical-gradient texture, color x1.6, opacity `(0.2 + 0.04 sin 2.4t) * (done?0.55:1)`. Timer `t` starts at `id*1.3`, advances `min(dt,0.05)`.
* Sign: drei `Billboard follow lockX lockZ` (turns around Y only) at world `(signX ?? x, signY, signZ ?? z)`, scale `(lines>1 ? 0.8 : 1) * (signScale ?? 1)`, where `lines = max(1, ceil(name.length*0.27*0.56/3.3))`, `signH = 0.62 + lines*0.36`. Content: glowing box `3.7 x (signH+0.16) x 0.08` (color, emissive 1.4, x0.6 when done) behind a RoundedBox `3.54 x signH x 0.12` radius 0.12 (color x0.22, emissive 0.18); text "Мисия" (Nunito 800 Cyrillic, 0.3) at x -0.24 and the number (`def.num ?? def.id`, Latin font) at x 0.5, both at y `signH/2-0.3`; the name at y -0.22 (size 0.27, max width 3.3, centred, outline 0.012 `#10182b`; a trailing "?" is drawn with the Latin font because the Cyrillic subset has no "?"). White text.
* The sign always draws on top of the world (`useOnTop`: depthTest/depthWrite off, `renderOrder = 1000 + round(z*100)` every frame) - REFINE_SPEC standing rule 3.
* When done: a green check `#2fd06a` (two rounded boxes) floats at the sign position + 0.95 m up, spins 1.15 rad/s, bobs +/-0.1 at 1.8 rad/s.
* Interacting calls `onInteract` -> `openMission(def.id)` (opens the mission panel).

### 0.4 Gates and portals
* `GateWall` (`Academy.tsx`): stone backing for a portal, local -Z side: rounded boxes `6.8x5.6x0.9` @ (0,2.8,-1.05) `#ece3d6`; cap `7.2x0.3x1.2` @ y 5.75 `#fff8ee`; two pillars (sd = +/-1) `1.3x6.4x1.3` @ (sd*3.5,3.2,-1.05) `#f4efe8`, caps `1.6x0.3x1.6` @ y 6.5 `#fff8ee`, finials `1.0x0.5x1.0` @ y 6.9 `#fff`; material `m.stone`.
* `Portal({stage, badge, hideSign})` (`Portal.tsx`): stone arch, dark tinted doorway, glowing rim in `stage.color`, floor ring + spill, symbol (`padlock` / `shield` / `arrow` / `star`), and a wooden sign board at y 4.78 showing the big `badge` number (empty string hides it and centres the name) and `stage.name`. Locked = dim (rim emissive 1.25) with a padlock; unlocked = pulsing rim and the symbol. A rejected interaction shakes/flashes the padlock for 0.6 s using `runtime.shake[stage.id] = performance.now()`.
* `UnlockBurst({unlocked,color,spark})` (`AcademyScene.tsx`): when `unlocked` flips false->true it waits until no mission panel is open, then plays two expanding rings + floor ring + 28 sparks for 1.9 s and shows the toast **"Порталът е отворен!"**.
* Toasts: `showToast(text, ms=2500)`; at most 3 shown.

### 0.5 Interaction + collision contracts
* `useInteractable({id,x,z,radius,label,onInteract})`; `InteractionSystem` (mounted once per scene) each frame picks the nearest registered interactable whose distance <= its radius and stores `ui.nearby = {id,label}`; key **E** (`KeyE`, no repeat) calls its `onInteract` (plays the `interact` sfx). Input is ignored while a modal is open.
* `World` contract (`data/layout.ts`): `{spawn:{x,z,heading}, obstacles:Circle[], clamp(p,margin), groundHeight(), clampCamera(v)}`. Player collides with the circles `{x,z,r}` and `clamp()`s to the walkable rectangle shrunk by `margin` (player radius supplied by `Player`). All three worlds here use `groundHeight = () => 0` and spawn heading `Math.PI` (the player faces -Z, camera behind at +Z).
* `Player` and `CameraController` take `rig = createCameraRig()` (new rig per scene mount), the ref of the player group, and the scene's `world`.

### 0.6 Common per-scene structure (all three scenes follow this template)
```
usePhPreload(<STAGE>.models)                  // preload only this scene's GLBs
scene content ... <Stations/> <Npc/> <RobotHelper/> <ExitPortal|VictoryPortal/> <LobbyGate/> <InteractionSystem/>
<Player ref rig world/>  <CameraController target rig world/>
```
**RobotHelper** (identical logic in the three scenes, only data differs):
1. `lines = useMemo(() => robotLines(progress.missions), [missions, profile.gender])`.
2. `useEffect([lines])`: `idx = 0; ui.robotLine = 0; ui.robotSpeech = lines[0]`.
3. Interactable `id:'robot'`, radius **3.2**, label **"Робот помощник"**; each E press: `idx = (idx+1) % lines.length; ui.robotLine = idx; ui.robotSpeech = lines[idx]`.
4. Renders `<Robot pos={ROBOT_POS_*} idleLook={{x:0,z:-6}}/>`; the speech bubble is rendered by the HUD from `ui.robotSpeech`.
5. `robotLines(missions)`: `next` = first mission id of the stage not done; if none -> the "all done" list; else `started = any mission of the stage done`; if started -> `[hint[next], ...tips]` else `[greet, hint[next], tip1]` (see per scene). `g(m,f)` picks the masculine/feminine string from the profile gender (marked below as "m / f").
**ExitPortal** (stage 4 and 5): `unlocked = isStageCleared(stage, progress.stagesCompleted)` (01 §6.1: in normal play `stagesCompleted.includes(stage)`; always open in showcase mode). Interactable `id:'exit-portal'` at `(talkX, portal.z)`, radius 3.2, label **"Портал към следващия етап"**. On E: if completed -> `goToScene(next)` (scams -> `browsing`, browsing -> `final`; no toast); else `runtime.shake[nextStage.id] = performance.now()` and toast **"Завърши трите мисии, за да отключиш портала!"**. Visual: `<group at portal, rotY><GateWall/><Portal stage badge/><UnlockBurst/></group>`; the `stage` is `{id: nextId, name:'Към: <next stage name>', color, symbol: unlocked ? 'star' : 'padlock', locked: !unlocked, built:false}`.
**LobbyGate**: interactable `id:'lobby-gate'` at `(gate.x, gate.talkZ)`, radius 3.0, label **"Обратно към лобито"**, E -> `goToScene('lobby')`; visual `GateWall + Portal(stage {id:0, name:'Обратно към лобито', color:'#35d0c0', symbol:'arrow', locked:false}, badge:"")`.

### 0.7 Cross-references (not repeated here)
HUD title/subtitle strings per scene (`ui/Hud.tsx`): scams "Свят на измамите" / "Етап 4: Не се хващай на измами"; browsing "Свят на безопасното сърфиране" / "Етап 5: Сърфирай безопасно"; final "Финално предизвикателство" / "Етап 6: Победи Глич". Mission card shows "Мисии: X/3" for stages 4-6. Per-scene music keys `scams`, `browsing` (and final) are in `src/audio/music.ts`. Mission panels M11-M19 are `src/ui/missions/Mission11..19.tsx`; NPC portraits for the merchant, lifeguard and Глич are `ui/missions/{Merchant,Lifeguard,Glitch}.tsx`.

---

## 1. Poly Haven prop placement system

### 1.1 Model library (`src/game/models.tsx`)
`MODELS` maps a `ModelKey` to `{pack, file, scale, pivot?}`; URL = `/assets/models/<pack>/<file>.glb` (packed with meshopt, loaded with drei `useGLTF(url, false /*draco*/, true /*meshopt*/)`).

| key | file (`public/assets/models/polyhaven/`) | default scale | pivot |
|---|---|---|---|
| streetLamp | street_lamp_01 | 1.05 | - |
| bench | painted_wooden_bench | 1.45 | - |
| barrel | wine_barrel_01 | 1.2 | - |
| crateA | wooden_crate_01 | 1.4 | - |
| crateB | wooden_crate_02 | 1.4 | - |
| chest | treasure_chest | 1.5 | - |
| lantern | wooden_lantern_01 | 1.6 | - |
| planterBox | planter_box_01 | 1.6 | - |
| clayPot | planter_pot_clay | 2.4 | - |
| pottedPlant | potted_plant_02 | 1.5 | - |
| fern | fern_02 | 0.5 | center |
| gazania | flower_gazania | 0.6 | center |
| ursinia | flower_ursinia | 0.6 | center |
| empodium | flower_empodium | 0.8 | center |
| firePit | stone_fire_pit | 1.3 | center |
| pebbles | sand_rocks_small_01 | 0.6 | center |
| rocksA | rock_moss_set_01 | 0.4 | center |
| rocksB | rock_moss_set_02 | 0.4 | center |
| rogueHooded | characters/Rogue_Hooded (KayKit NPC, Academy only) | 0.85 | - |

`pivot:'center'` re-centres the model on the bounding-box XZ centre (`offset = (-cx, 0, -cz)`). All 18 Poly Haven GLBs are 75-380 KB each (<= 8 MB total); they are produced by `scripts/build-models.mjs` (see REFINE_SPEC section 17). Poly Haven trees are never used.
* `useModel(name)`: loads the GLB and, once per material, **brightens** Poly Haven materials (`color *= 1.4`, `envMapIntensity = 1.5`) because photoreal textures look dark next to the stylized scene.
* `<Model name position rotation scale castShadow=true receiveShadow=true/>` clones the scene (SkeletonUtils clone if skinned) inside `<group scale={def.scale*scale}>`.
* `<InstancedModel name items castShadow receiveShadow colors?/>`: one `InstancedMesh` per mesh in the model (all instances share the model's materials); each instance matrix = `compose(pos=(x, y??0, z), quat=rotY, scale = def.scale*(s??1)) * meshBaseMatrix` where `meshBaseMatrix = translate(pivotOffset) * mesh.matrixWorld`.
* `preloadModels(keys)` = `useGLTF.preload`.

### 1.2 Components (`src/game/phProps.tsx`)
* `usePhPreload(keys)` - call at the top of a scene.
* `PhLamp({position})` = `<Model name="streetLamp">`. A one-time effect lights the shared lamp GLB: materials whose name matches `/glass/` get color `#ffe2a8`, emissive `#ffb454`, emissiveIntensity 1.6, metalness 0, roughness 0.4, `toneMapped=false` (so it blooms); materials matching `/bulb/` get emissive `#fff3d0`, intensity 3, not tone mapped. The lamp is ~4 m tall.
* `PhBench({x,z,rotY?})` = `<Model name="bench" position=[x,0.1,z] rotation=[0, rotY ?? atan2(-x,-z), 0]>` (default = faces the scene origin).
* `PhDecor({items: DecorItem[]})` where `DecorItem = {name, x, z, y?, rotY?, s?}`: groups by model name into `InstancedModel`s (`castShadow` false for names starting with rocks/fern/gazania/ursinia/empodium/pebbles). Extras: for every `lantern` item a tiny warm sphere (r 0.07, 10x8) at `(x, y + 0.3*1.6*s, z)` with `MeshBasicMaterial` color `#ffb454 * 2.6`, not tone mapped (bloom glow). For every `firePit` item: group at `(x, y, z)` scale `s`: cone r 0.28 h 0.75 @ y 0.34, basic color `#ff8a2a * 2.2`, opacity 0.9, transparent, depthWrite off; cone r 0.15 h 0.5 @ y 0.30, basic color `#ffe08a * 2.6`. Flames are static (no animation).
* `PhPlanters({items, y=0})` where `Planter = [x, z, rotY, plant]`, plant in `fern | gazania | ursinia | empodium`: instanced `planterBox` at `(x, y, z)` + plant instance at `y + 0.52`, `rotY + (i%2)*PI`, scale `fern 1.5 / empodium 1.4 / gazania & ursinia 1.55`.

### 1.3 Per-stage data (`src/data/phStages.ts`)
`build(decor, planters, walk, extraModels)` returns `{decor, planters, obstacles, models}`:
* `obstacles` = decor items whose model has a radius in `R` AND lie inside `|x| < walk.x+0.2 && walk.zMin-0.2 < z < walk.zMax+0.2` -> circle `r = R[name]*(s ?? 1)`; plus every planter inside the same box -> circle r 0.9. `R = {barrel .5, crateA .6, crateB .6, chest .75, pottedPlant .55, clayPot .4, lantern .3, firePit .85}`; rocks, pebbles, flowers have NO collision.
* `models` (preload list) = the unique decor names + (if any planter) `planterBox` + the planter plants + `streetLamp`, `bench` + extras.

Walk boxes passed to `build`: MESSAGES `{x 19.4, zMin -16.9, zMax 14.4}`, PRIVACY `{19.9, -17.0, 17.2}`, SCAMS `{21.2, -17.0, 17.0}`, BROWSING `{21.2, -14.4, 17.0}`, FINAL `{20.9, -16.6, 17.0}`. (Props must stay low and to the sides so mission signs stay readable from the spawn camera.)

**Scams (stage 4) decor** (`name x z [rotY] [s]`):
barrel -14.2 -14.6; crateA -13.0 -14.2 r0.5; barrel -13.6 -13.2 s0.95; barrel 13.8 -10.6; crateB 14.9 -10.0 r-0.5 s0.85; barrel -4.8 -12.2; crateA 4.8 -12.4 r0.2; barrel 5.9 -11.6 s0.95; crateB -17.4 15.2 r1.4 s0.9; barrel -16.4 15.8; crateA 16.4 3.8 r0.3 s0.85; lanterns (-8.1,6.2,r0.2) (8.1,6.2,r-0.2) (-9.2,-7.2) (9.2,-7.2); rocksA -24.0 12.0 s0.9 r0.5; rocksB 24.2 -12.0 s0.9 r2.0; rocksA 24.0 12.5 s0.9 r1.4. Planters (rot PI/2 unless noted): (-17.4,3.6,gazania) (17.2,-2.4,ursinia) (16.6,13.4,empodium) (-17.2,-2.8,fern) (-9.8,13.0, rot 0, gazania) (9.8,13.0, rot 0, ursinia).

**Browsing (stage 5) decor**: barrels (4.2,-9.6) (5.0,-8.9 s0.95 r1) (-4.3,-9.8) (-5.1,-9.1 s0.95 r2) (-3.6,-10.4 s1.05 r3); crateA (4.9,-10.2 r0.3) (-4.4,-10.6 r-0.2); crateB (3.8,-8.6 r0.9 s0.85); on the pier (y 0.05): barrel (1.1,-17.6 s1.05), crateA (-1.1,-19.6 r1.6), barrel (-1.1,-22.2), crateB (1.0,-23.4 r0.1 s0.85); lanterns (-9.8,-0.8 r0.3) (9.8,-0.8 r-0.3) (-2.0,8.2) (2.0,8.2); pebbles (y 0.03): (-9.0,-15.2 r0.4) (9.0,-15.4 r2.4) (-23.0,4.0 s1.1 r1.1) (23.2,2.0 s1.1 r2.0) (-12.0,20.4 r0.2) (12.4,20.8 r3.0) (-22.4,14.0 s0.9 r0.9); empodium (-8.0,10.0 s1.4) (8.4,9.6 s1.4). Planters (rot 0): (-13.8,8.4,gazania) (13.4,10.2,empodium) (-8.0,15.6,ursinia) (8.0,15.8,fern).

**Final (stage 6) decor**: firePit (-14.2,7.0 r0.4) (14.2,6.6 r1.2); barrel (17.8,12.2); crateA (19.0,13.2 r0.4); crateB (16.6,13.6 r1.3 s0.85); barrel (-17.6,-14.6); barrel (-16.4,-15.4 s0.95); chest (-18.4,-11.8 r0.6); crateA (-15.0,-14.2 r0.3 s0.85); lanterns (-12.9,4.8 r0.2) (12.9,4.8 r-0.2) (19.6,10.6) (19.6,4.2); rocksA (-18.0,9.8 s0.6 r0.8); rocksB (9.6,15.2 s0.6 r2.2); rocksA (-15.6,15.0 s0.6 r1.4). Planters: (-4.4,-14.2,0,gazania) (4.4,-14.2,0,empodium) (-13.2,14.0,0.3,fern).

**Messages (stage 2) and Privacy (stage 3)** use the same system (data in `phStages.ts`):
* MESSAGES decor: barrel (-17.6,-5.6); crateA (-18.7,-4.6 r0.5 s0.9); crateB (-16.5,-4.4 r1.2 s0.8); barrel (14.8,-10.8 s1.05); crateA (16.4,-11.2 r-0.3); crateB (13.2,-10.4 r0.4 s0.8); lanterns (8.9,5.6 r0.4) (6.7,-6.2 r-0.5) (-6.4,-12.6 r0.8) (12.7,-3.3); pottedPlant (-2.9,13.2) (2.9,13.2 s1.1); clayPot (-13.4,12.2) (-13.4,3.0); flowers s1.4: ursinia (-2.6,3.4) empodium (3.4,1.6) ursinia (3.0,-8.2) empodium (-3.2,-7.0) gazania (4.2,9.0); rocksA (-23.4,1.5 s0.9 r0.6) rocksB (23.6,-3.5 s0.9 r2.2) rocksB (-23.0,15.0 s0.9 r1.0) rocksA (24.0,11.0 s0.9 r2.8). Planters (rot PI/2): (-3.9,8.0,gazania) (3.9,8.0,ursinia) (-13.8,7.2,fern) (13.6,5.0,empodium).
* PRIVACY decor: pottedPlant (-7.3,9.2) (5.4,-8.6 s1.1); clayPot (-12.0,4.6) (3.4,8.1); lanterns (-3.2,-8.4 r0.4) (3.2,-8.0 r-0.4) (-4.0,9.4) (12.4,-8.4); rocksA (-18.8,9.2 s0.7 r0.4) rocksB (18.8,-8.4 s0.7 r2.1) rocksB (-23.5,-6.0 s0.9 r1.0) rocksA (23.6,6.0 s0.9 r2.6) rocksA (23.0,-14.0 s0.9 r0.2) rocksB (-23.0,13.0 s0.9 r1.8). Planters: (-3.4,13.4,PI/2,gazania) (3.9,12.6,PI/2,ursinia) (-9.2,7.8,0.3,fern) (-1.8,7.4,0.2,empodium) (8.2,5.8,-0.3,gazania) (-9.0,-1.0,0.2,ursinia) (10.4,-4.8,0,fern).

### 1.4 Lobby and Academy decor (`src/data/phDecor.ts`)
* Lobby planters: for angles `[118,140,162,-118,-140,-162]` deg at radius 11.4 on the plaza-front ring (`pol(a,r) = (sin a * r, -cos a * r)`), rotY `-rad(a)`, plant alternates `fern` (even index) / `gazania` (odd). Lobby decor: pottedPlant (-9.2,0.4) (9.2,0.4 s1.1); clayPot (-9.4,4.6) (9.4,4.6); lantern (-10.6,4.4 r0.5) (10.6,4.4 r-0.4); barrels (-17.4,6.8) (-18.5,7.9 s0.95 r1) (16.6,8.8 s1.05); crateA (-16.8,8.4 r0.4) (17.2,7.2 r-0.3); crateB (-18.3,5.4 r1.9) (18.5,8.4 r0.6 s0.9); rocksA (-19.5,7.0 r0.3) (10.0,19.0 r3.0) (-24.5,-3.0 r1.2 s1.2); rocksB (20.5,6.5 r2.0) (-9.5,18.8 r0.8) (25.0,-3.5 r0.2 s1.2). Collision circles: planters r0.9; pottedPlants r0.55 at (+-9.2,0.4); clayPots r0.4 at (+-9.4,4.6); lanterns r0.3 at (+-10.6,4.4).
* Academy planters: (-3.5,-11.0,0,gazania) (3.5,-11.0,0,fern) (-12.8,-0.4,PI/2,fern) (12.8,-5.2,PI/2,gazania). Decor: lanterns (-2.3,-11.1 r0.3) (2.3,-11.1 r-0.3); barrel (-12.6,-7.4); crateA (-12.4,-5.7 r1.4 s0.9); chest (12.4,-7.0 r-2.1); barrel (12.8,-3.0 s0.95); crateB (-12.5,-3.2 r0.2 s0.9); pottedPlant (-3.0,10.2) (3.0,10.2 s1.1); rocksA (-18.8,-2.5 s0.8 r0.6) (14.6,17.4 s0.8 r2.8); rocksB (18.8,-2.0 s0.8 r2.2) (-14.6,16.6 s0.8 r1.0). Academy colliders: (-12.6,-7.4 r.5) (-12.4,-5.7 .5) (12.4,-7.0 .7) (12.8,-3.0 .5) (-12.5,-3.2 .5) (-3.0,10.2 .5) (3.0,10.2 .5) (-3.5,-11.0 .9) (3.5,-11.0 .9). `ACADEMY_ROCK_CLEAR` = circles r 3.2 around academy rocks (the generated academy forest avoids them).
* `LOBBY_MODELS = [streetLamp, bench, planterBox, fern, gazania, pottedPlant, clayPot, lantern, barrel, crateA, crateB, rocksA, rocksB]`; `ACADEMY_MODELS = LOBBY_MODELS + chest`.

---

## 2. Stage 4 - "Панаирът" (scene `scams`, Fair)

**Concept.** A 44 x 36 m packed-earth fairground, orange accent (stage color `#ff8a1f`). Spawn at the front (+Z), the merchant's tent at the back (-Z), a Ferris wheel far behind as a non-enterable backdrop. Fenced on all sides, with a lobby gate behind the spawn (south) and the exit portal in the east fence. Files: `src/scenes/ScamsScene.tsx`, `src/data/scamsLayout.ts`, `src/game/ScamsProps.tsx`, `src/game/ScamsStations.tsx`, `src/game/MerchantNpc.tsx`.

### 2.1 Dimensions, walk bounds, spawn, camera
| Item | Value |
|---|---|
| Fair yard `FAIR` | x -22..22, z -18..18 (44 x 36) |
| Walk box `WALK` | `|x| <= 21.2`, `-17.0 <= z <= 17.0` (each minus player margin) |
| Spawn | `(0, 12.5)`, heading PI (faces -Z) |
| Camera clamp | x in [-22.4, 22.4], z in [-18.4, 18.3] |
| Plaza `PLAZA` | centre (0, 1.6), r 4.4 (wheel of fortune) |
| Ferris wheel `FERRIS` | centre (17.5, y 13.4, z -34), r 11.2 |
| Robot `ROBOT_POS_S` | (-4.8, 8.2) |
| Exit portal `EXIT_PORTAL_S` | (22.0, 7.5), rotY -PI/2 (local +Z faces -X), talk point x 20.4 |
| Lobby gate `LOBBY_GATE_S` | (0, 17.9), rotY PI (local +Z faces -Z), talk z 16.2 |
| Merchant NPC `MERCHANT_POS` | (3.0, -6.4), looks at (0, 2) |

Layering/mount order in `ScamsScene`: `Ground` (420 m grass disc), `GrassField(GRASS_S)`, `FairGround`, `Houses(HOUSES_FAR_S)`, `FerrisWheel`, `TreeSet(near, shadow)`, `TreeSet(FOREST_S, no shadow)`, `Bushes`, `PhPlanters`, `PhDecor`, `RoundTents`, `Booths`, `ArcadeBooth`, `ShopBooth`, `MerchantTent`, `FortuneWheel`, `LightStrings`, `Balloons`, orange `BannerPole`s, `PhLamp`s, `PhBench`es, `Stations`, `Merchant`, `RobotHelper`, `ExitPortal`, `LobbyGate`, `InteractionSystem`, `Player`, `CameraController`.

### 2.2 Stations (`SCAM_STATIONS`, all rendered through `PrivacyStation`)
| id | num | ring centre (= interaction point) | ringR | ring color | name (sign) | label (prompt) | signY | sign x,z | signScale |
|---|---|---|---|---|---|---|---|---|---|
| 11 | 1 | (-11.59, -3.25) = ARCADE + fwd(0.95)*3.7 | 1.35 | `#ff8a1f` | Изскачащите прозорци | Мисия 1: Изскачащите прозорци | 6.2 | (-14.6, -5.4) | 1 |
| 12 | 2 | (0, -5.2) | 1.4 | `#b45cff` | Търговецът | Мисия 2: Търговецът | 8.4 | (0, -10.8) | 1.5 |
| 13 | 3 | (11.59, -3.25) = SHOP + fwd(-0.95)*3.7 | 1.35 | `#ff6a3d` | Истинският сайт | Мисия 3: Истинският сайт | 6.2 | (14.6, -5.4) | 1 |

All three call `openMission(id)`. The merchant NPC adds an interactable `id:'merchant'` at `(3.0,-6.4)`, radius 2.5, label "Мисия 2: Търговецът" -> `openMission(12)`. Stations are >= 8 m from the spawn and >= 9 m apart.

### 2.3 Robot lines (`robotLines` in `ScamsScene.tsx`)
* greet = **m:** "Добре дошъл на панаира! Тук ще се научим да разпознаваме измамите!" / **f:** "Добре дошла на панаира! Тук ще се научим да разпознаваме измамите!"
* TIP_1 = "Ако нещо изглежда прекалено хубаво, за да е истина, вероятно е измама!"
* TIP_2 = "Преди да натиснеш или да платиш, попитай възрастен, на когото вярваш!"
* hints: 11 "Аркадата отляво е за Мисия 1: Изскачащите прозорци. Не натискай нищо там!" / 12 "Шатрата с търговеца отпред е за Мисия 2: Търговецът. Внимавай с офертите му!" / 13 "Магазинът вдясно е за Мисия 3: Истинският сайт. Кой от двата е истински?"
* all three done: `["Браво! Никоя измама не може да те подведе!", "Порталът вдясно те чака. Натисни E до него!", TIP_2]`
* started: `[hint, TIP_1, TIP_2]`; not started: `[greet, hint, TIP_1]`.

### 2.4 Exit portal / gate specifics
Next stage object: `{id:5, name:'Към: Свят на безопасното сърфиране', color:'#dfe8f5'}`; unlocked E -> `goToScene('browsing')`; `<Portal badge="5"/>`; `UnlockBurst color '#bcd8ff' spark '#eaf3ff'`; unlocked when `isStageCleared(4, stagesCompleted)`. Toasts as in 0.6.

### 2.5 Ground, paths, pads, fence (`FairGround`)
* Dirt plane 44 x 36 at y 0.02, rotated flat, `MeshStandardMaterial` with a 256 px canvas texture: base `#d9b27c`, 1500 random dots (r 1-4.6 px) of `rgba(150,100,55,.22)` (p .5), `rgba(255,230,180,.2)` (p .3), `rgba(110,70,40,.3)` (p .2) via `rng(99)`; repeat `(44/4, 36/4)`, anisotropy 4; material color `#fff0d8`, roughness 1.
* Paths = 10 Catmull-Rom (centripetal) polylines resampled every 0.55 m, built with `ribbon(pts, width, y, color, uvScale, seed)` (strip whose half-width wobbles `1 + 0.05 sin(0.8 i + seed)`, per-vertex brightness 0.92-1.08, UV = `xz/uvScale`). Edge strip: width `w+0.5`, y 0.03, `#b79c78`, uvScale `UVS.wall`, `m.stone`; top strip: width `w`, y 0.055, `#ffffff`, uvScale `UVS.paving`, `m.paving`; seed 10+i / 30+i.

| # | width | control points |
|---|---|---|
| 1 | 3.0 | (0,16.4) (0.8,12.6) (-0.7,8.6) (0.3,5.0) |
| 2 | 2.8 | (0,-1.0) (0.3,-3.0) (0,-5.2) |
| 3 | 2.6 | (-3.6,0.6) (-6.8,-0.3) (-9.4,-1.8) -> station 11 |
| 4 | 2.6 | (3.6,0.6) (6.8,-0.3) (9.4,-1.8) -> station 13 |
| 5 | 2.6 | (3.6,2.8) (9.0,3.8) (14.5,5.6) (18.6,7.2) (20.4,7.5) -> exit |
| 6 | 2.2 | (-4.0,3.4) (-9.5,5.6) (-14.5,6.8) (-17.0,6.5) |
| 7 | 2.2 | (-9.5,5.6) (-12.8,10.0) (-17.0,12.5) |
| 8 | 2.2 | (9.0,3.8) (12.5,9.0) (17.0,14.5) |
| 9 | 2.0 | (-7.0,-0.2) (-11.5,0.9) (-17.0,0.5) |
| 10 | 2.0 | (7.0,-0.2) (11.5,0.9) (17.0,0.5) |

* Pads (paved discs, cylinder height 0.12 centred at y 0 so top = 0.06, `m.paving`, boxUV(UVS.paving,0.1,0.4)): plaza (0,1.6) r4.4; stations 11/12/13 r2.4 each at their ring centres; lobby gate pad (0,16.4) r2.3; exit pad (20.4,7.5) r2.2. Each pad has curb stones: `n = max(12, round(2*PI*r/0.72))` rbox `0.62 x 0.2 x 0.42` (r 0.06) at radius `r+0.12`, y 0.06, rotated tangent, `m.stone`, uv from `rng(61)`, brightness jitter 0.08. The plaza also has two flat torus inlays (tube 0.06, y 0.075): radius `0.86*4.4` in `#ff8a1f` and `0.5*4.4` in `#ffd23a` (`m.painted`).
* Wooden fence (`FenceItems`, 2 m sections from `buildFence`: post 0.19x1.15x0.19 + cap 0.26x0.08x0.26 + two rails 2.06x0.13x0.07 at y 0.46/0.86): west side x = -21.9 for z = -17,-15,...,17 (rotY PI/2); east x = +21.9 same z but **skipped for z in (3.1, 11.9)** (the exit gap); north z = -17.8 for x = -21,-19,...,21 (rotY 0); south z = 17.9 for x = -21..21 step 2 with `|x| > 5.4` only (lobby gate gap).

### 2.6 Decor tents, booths, bunting, balloons, wheel of fortune
**Round striped tents** (`ROUND_TENTS`, `buildRoundTent`): wall = open cylinder radius r height h (16 seg), roof = open cone radius `1.2r`, height `0.95r` at y `h + roofH/2`; both painted with `stripe(geometry, 8, colorA, colorB)` (alternating wedges by triangle centroid angle; `clothMat`). 16 scallops: cone r 0.26 h 0.42 (4 seg) hanging from the roof rim (radius `roofR-0.05`, y `h-0.18`, flipped, 45 deg) coloured by wedge index. Pole cylinder 0.04->0.05 h 1.5 cream `#fff6e6` at y `h+roofH+0.55`; finial sphere 0.1 `#ffc83d` at y `h+roofH+1.35`; pennant triangle (0.95 x 0.42) `#ff8a1f` at y `h+roofH+0.7`; base ring cylinder r+0.05 h 0.18 `#6b4a2a`; door box 1.0x1.7x0.06 `#3b2230` at (0,0.9,r+0.01) and gold lintel 1.2x0.14x0.1 `#ffc83d` at y 1.8 (door faces local +Z; solid parts `m.painted`).

| x | z | r | h | rotY | colors a / b |
|---|---|---|---|---|---|
| -17.6 | -12.6 | 2.9 | 2.3 | 0.3 | `#ff8a1f` / `#fff6e6` |
| 17.4 | -13.4 | 2.9 | 2.3 | 0.8 | `#e8344f` / `#ffd23a` |
| -8.2 | -14.6 | 2.4 | 2.1 | 1.5 | `#ffd23a` / `#fff6e6` |
| 8.4 | -14.8 | 2.4 | 2.1 | 0.1 | `#e8344f` / `#fff6e6` |

**Decor booths** (`BOOTHS`, `buildBooth`; local +Z = front): 4 corner posts `0.14x2.7x0.14` at `(+-(w/2-0.1), 1.35, +-(d/2-0.1))`, two side rails `0.1x2.4x(d-0.2)`, back wall `(w-0.2)x2.4x0.1` at z `-d/2+0.1` (all `m.wood`, boxUV(UVS.wood), jitter 0.08); counter box `(w-0.4)x1.0x0.7` colour `a` at z `d/2-0.35` + counter top `(w-0.2)x0.08x0.92` colour `b` at y 1.04; awning = `round(w/0.6)` striped planks (colours alternate a/b, thickness 0.05) sloping from y 2.95 at z `-d/2-0.2` down to y 2.45 at z `d/2+0.55`, each with a hanging scallop cone (r `0.7*stripWidth`, h 0.36) and a bulb sphere r 0.06 under it (`bulbMat` = basic `(2.2,2.2,2.2)`, not tone mapped). Roof-top display by kind: **popcorn** striped bucket (cylinder r .62->.46 h .95, red `#e8344f`/cream) with 16 popcorn spheres (`#fff1b8 #ffe69a #fffbe8`) + 3 small buckets on the counter; **candy** (cotton candy) pink/white striped disc r 0.62 on a stick + 3 jars (`#9fe0ff #ffd1e8 #d8ffb5`) with coloured lids + 2 cones with scoops; **balloons** 6 balloons on sticks around a ring (`BAL` colors) + 5 small balloons on the counter; **rings** striped target board r 0.75 (red/white 4 wedges) with blue `#2aa8ff` and gold `#ffd23a` inner discs + 5 bottles with red/gold rings on the counter.
| kind | x | z | rotY | a | b | w x d |
|---|---|---|---|---|---|---|
| popcorn | -19.4 | 6.6 | PI/2 | `#e8344f` | `#fff6e6` | 4.2 x 2.4 |
| candy | -19.4 | 12.6 | PI/2 | `#ff6fb5` | `#fff6e6` | 4.2 x 2.4 |
| rings | -19.4 | 0.6 | PI/2 | `#ffd23a` | `#ff8a1f` | 4.2 x 2.4 |
| rings | 19.6 | 0.6 | -PI/2 | `#ff8a1f` | `#fff6e6` | 4.2 x 2.4 |
| balloons | 19.6 | 14.6 | -PI/2 | `#2aa8ff` | `#fff6e6` | 4.2 x 2.4 |

**String lights + bunting** (`LightStrings`): 14 poles `[x, z, height]`: 0 (-4.23,-4.22,5.2), 1 (4.23,-4.22,5.2), 2 (-4.6,3.4,5.2), 3 (-4.13,7.5,5.2), 4 (4.13,7.5,5.2), 5 (5.0,5.2,5.2), 6 (-9.5,12.4,4.8), 7 (9.5,12.4,4.8), 8 (-13.8,6.2,4.6), 9 (13.8,6.2,4.6), 10 (-9.2,-8.8,4.8), 11 (9.2,-8.8,4.8), 12 (-6.4,-16.2,5.0), 13 (6.4,-16.2,5.0) (poles 0-4 are on a radius-7.2 ring around the plaza at angles -36, 36, -105, -145, 145 deg; pole 2 and 5 were hand-moved so no strand crosses the M1/M3 signs from the spawn view). Pole mesh: `bands = round(h/0.45)` cylinder bands r 0.075->0.085 alternating red `#e8344f` / cream `#fff6e6`, base disc r 0.3->0.34 h 0.16 `#8a6a4a`, ball r 0.14 `#ffc83d` at y `h+0.06`. Strands `[poleA, poleB, sag, kind]`: (2,3,.5,L) (3,4,.6,L) (4,5,.5,L) (5,1,.5,**F**) (1,0,.5,L) (0,2,.5,**F**) (3,6,.55,L) (4,7,.55,L) (2,8,.55,L) (5,9,.55,L) (0,10,.55,L) (1,11,.55,L) (10,12,.5,**F**) (11,13,.5,**F**) (12,13,.8,L); L = lights, F = flags. A strand hangs from `h-0.15` at both ends and sags as a parabola `y = lerp - sag*4*t*(1-t)`; wire = tube r 0.017 (13 curve points, 24 tube segments, 4 radial) `#2a2a33`. Bulbs on L strands: `n = max(3, floor(len/0.75))`, sphere r 0.09 at `t=(i+0.5)/n`, 0.1 below the wire, colours cycle `['#ffd23a','#ff8a1f','#ff4a6a','#fff2c8','#7fe0ff']` by `(strandIndex+i)`; **twinkle**: colour * `0.72 + 0.28 sin(2.4 t + phase)`, `phase = strandIdx*1.7 + i*0.9`, updated every 2nd frame via instance colors; material basic `(2.4,2.4,2.4)`, not tone mapped. Flags on F strands: `n = max(3, floor(len/0.7))` triangles (0.38 wide at top, 0.46 tall, pointing down) in colours cycling `['#ff8a1f','#e8344f','#ffd23a','#fff6e6','#2aa8ff','#3ddc4a']`, rotated to follow the strand.

**Balloons** (`Balloons`, instanced + animated): clusters `[x,z,count]`: (17.6,12.4,6) (17.8,16.4,4) (-17.8,10.0,5) (-2.1,1.6,4) (2.1,1.6,4) (-12.4,8.2,3) (12.4,11.4,3) (-12.4,-9.6,4) (12.2,-9.8,4) (-5.6,15.4,4) (5.6,15.4,4). Each cluster has a stand: pole r 0.035 h 0.95 cream, base cylinder 0.28->0.32 h 0.14 `#6b4a2a`, gold ball r 0.07 at y 0.97. Per balloon (seeded `rng(2025)`): `tilt 0.12 + r*0.3`, `phi = i/n*2PI + r*0.8`, `len 1.1 + r*1.5`, `ph = r*6.28`, `s 0.85 + r*0.3`, colour `BAL[floor(r*6)]`, `BAL = ['#ff3b3b','#ffd23a','#2aa8ff','#ff6fb5','#3ddc4a','#ff8a1f']`. Each frame: `a = tilt + sin(0.9 t + ph)*0.07; phi' = phi + sin(0.4t+ph)*0.25; len' = len + sin(1.3t+ph)*0.12; dir = (sin a cos phi', cos a, sin a sin phi')`; string = unit cylinder (r 0.008) scaled `(1,len',1)` oriented along `dir` from `(x,0.97,z)`; balloon at `(x,0.97,z) + dir*len'`, scale `s`. Balloon geometry: sphere r 0.34 (16x12) scaled (0.9,1.15,0.9) lifted 0.4 + small knot cone (r 0.05, h 0.1). Material `MeshPhysicalMaterial` rough 0.25, clearcoat 0.8, clearcoatRoughness 0.2, per-instance color; strings `#e8e8e8`, rough 0.7.

**Wheel of fortune** (`FortuneWheel`, decor in the plaza centre at (0,1.6)): disc = 12-sided cylinder r 1.1 thickness 0.16 turned to face +Z; face triangles coloured by sector `k = floor((atan2(y,x)/(2PI)+0.5)*12) % 6` from `['#ff3b3b','#ffd23a','#2aa8ff','#ff8a1f','#3ddc4a','#ff6fb5']`, rim gold `#ffc83d`; 24 cream pegs (r 0.06, 12 per face at radius 1.12, z +-0.1); gold hub sphere r 0.2 at z 0.14. The wheel group sits at y 2.15 and rotates `z -= min(dt,0.05)*0.35` rad/s. Stand: base cylinder 0.55->0.65 h 0.24 `#8a6a4a`; post box 0.22x1.5x0.22 red `#e8344f` at (0,0.95,-0.2); top box 0.16x0.55x0.16 gold at y 3.35; red pointer triangle at (-0.2,3.28,0.2).

### 2.7 Ferris wheel backdrop (`FerrisWheel`, non-enterable, no collision)
Group at (17.5, 13.4, -34). `GONDOLAS = 12`, `WHEEL_R = 11.2`. **Fixed part** (`m.painted`): for z in {-1.6, +1.6}: two A-frame legs (strut r 0.28, cream `#f4f0e6`) from the hub (0,0,z) to `(+-7.2, -13.4, z*1.7)`; a cross-brace strut r 0.14 orange at y `-13.4*0.62` between x +-4.4; feet boxes 1.6x0.5x0.9 `#8a6a4a`; plus the hub cylinder r 0.9 length 4.2 (along Z) `#ff8a1f`. **Rotating group** (`spin.rotation.z += min(dt,0.05)*0.07` rad/s): per rim z in {-1, +1}: torus R tube 0.16 (8x72) `#f6efe0`, inner torus 0.5R tube 0.1 `#ff8a1f`, 24 spokes (strut r 0.06 alternating `#f6efe0`/`#ff8a1f`) hub->rim, plus 12 cross-struts r 0.1 `#c9bba0` between the two rims at the gondola angles; 48 rim bulbs (sphere r 0.17, 8x6, alternating z +-1.12, colours cycling the bulb palette, basic `(2.4,2.4,2.4)`). **Gondolas** are instanced OUTSIDE the spin group so they stay upright: instance i at `(cos a * R, sin a * R, 0)` with `a = ang + i/12 * 2PI`, colour `GOND_COLORS = ['#ff8a1f','#e8344f','#ffd23a','#2aa8ff','#ff6fb5','#3ddc4a']` cycling, `meshStandardMaterial white vertexColors rough 0.6`. Gondola geometry: body rbox 1.7x1.15x1.5 @ y -1.55 (r 0.12) white; lip 1.9x0.12x1.7 @ y -0.93; roof cone (r 1.25 h 0.6, 4 sides, scale z 0.9) @ y -0.62; two hanger struts r 0.035 `#e8e8e8`; band 1.72x0.4x1.52 @ y -1.45 `#4a5a8a`.

### 2.8 Mission station props (`ScamsStations.tsx`)
Font for all 3D text: Nunito 800 (`@fontsource/nunito` woff, Cyrillic subset `nunito-cyrillic-800-normal.woff`, Latin subset `nunito-latin-800-normal.woff`), white with 0.012 outline `#10182b` unless noted.

**ARCADE booth (M11)** - group at `(-14.6, 0, -5.4)`, rotY 0.95 (front faces the ring). Body (`m.painted`): base slab 5.6x0.3x2.8 @ (0,0.15,0.1) `#3a3f66`; back 4.9x3.0x0.5 @ (0,2.2,-0.2) `#10163a`; two side pillars 0.34x4.1x1.1 @ x +-2.75 `#2a3470`; header 5.9x0.8x1.1 @ y 4.55 `#1a2150`; tilted control deck 4.6x0.36x1.4 @ (0,1.12,0.95) rot x -0.28 `#2a3470`; deck front 4.6x0.9x0.9 @ (0,0.72,0.8) `#1a2150`; joystick stick (cyl 0.04 h 0.5 `#c9ccd8`) @ (-1.5,1.45,0.82) + red ball r 0.12 `#e8344f` @ y 1.75; four coin buttons (cyl r 0.15 h 0.06, rot x -0.28) at x 0.4/0.9/1.4/1.9, y 1.31, z 0.9 colours `#ffc83d #2aa8ff #3ddc4a #ff6fb5`. Orange neon trim (box emissive `#ff8a1f`, intensity 2.6, not tone mapped): top bar 5.7x0.07 at (0,4.17,0.62) and two verticals 0.06x4.0 at (+-2.75,2.25,0.62); the top bar pulses `emissiveIntensity = 2.6 + sin(3t)*0.7`. Text "АРКАДА" (0.44) at (0,4.55,0.63). **Screen**: group at (0,2.2,0.07): blue plane 4.5x2.6 `#17236e` (basic, not tone mapped), grey title bar 4.5x0.24 `#c8cfe6` at y 1.18 with three traffic-light dots (r 0.05) `#ff5f57 #ffbd2e #28c840` at x -2.05/-1.9/-1.75. **6 pop-up windows** (`POPUPS`, each: a `#f2f5ff` window of w x h, title bar 0.2 high in its color, a red `#e8344f` close box 0.15 with white X, yellow warning triangle `#ffc83d` with "!" bars `#3a2a10`, two grey text lines `#aab4cf`, green button `#2fd06a` with a white label bar; border plane (w+0.07, h+0.07) behind): 
  `[x, y, w, h, title color, phase, period]` = (-1.3,0.45,1.5,1.0,`#2f56d9`,0.0,3.1) (0.95,0.15,1.7,1.12,`#e8344f`,0.8,3.7) (-0.3,-0.5,1.6,1.0,`#ff8a1f`,1.6,2.9) (1.45,0.7,1.2,0.8,`#9b4dff`,2.3,4.1) (-1.55,-0.7,1.3,0.9,`#2fa84f`,2.9,3.3) (0.05,0.62,1.4,0.95,`#e8344f`,1.1,3.9). Each is placed at z `0.02 + index*0.02`; per frame `p = (t + phase) % period`; visible when `p > 0.35`, scale `min(1, 0.7 + (p-0.35)*3)`; border colour flips red `#ff3b3b` / yellow `#ffd23a` with `sign(sin(9t + index))`. **Red alarm beacon**: sphere r 0.22 at (0,5.1,0.05), emissive `#ff2020` blinking `sin(7t) > 0 ? 4 : 0.4`, with an additive glow quad 1.6x1.6 `#ff3b3b` opacity 0.35 at z 0.1 (renderOrder 3). Collision: row of circles r 0.85 across the booth width 5.2.

**SHOP booth (M13)** - group at `(14.6, 0, -5.4)`, rotY -0.95. Solid (`m.painted`): base 7.6x0.3x2.8 `#3a3f66` @ (0,0.15,0.2); back panel 7.2x3.9x0.3 `#242a48` @ (0,2.4,-0.95); two screen frames 3.4x2.5x0.16 `#0f1430` @ (+-1.75,2.5,-0.72); orange posts 0.26x4.5x0.26 `#ff8a1f` @ x +-3.7; orange counter 6.6x1.0x0.8 @ (0,0.8,1.05) with cream top 6.8x0.08x1.0 `#fff6e6`; three parcels (yellow `#ffd23a`+red ribbon, blue `#2aa8ff`+white ribbon, pink `#ff6fb5`+cream ribbon). Awning: 12 planks over w 8.0 alternating `#ff8a1f`/`#fff6e6`, sloping from y 5.0 (z -1.3) to y 4.5 (z 1.7) + scallop cones (`clothMat`). **Both screens are the same little shop page ("spot the difference", like the M13 panel)**; each screen group at (+-1.75,2.5,-0.62) draws: page plane 3.2x2.3 `#f3f6ff`; address bar 2.75x0.3 `#eef1fb` at y 0.88 with text "https://game-shop.bg" (0.15, Latin font, `#13204a`) and a small green padlock (same padlock geometry as before, scale 0.2) at (-1.2,0.88); logo bar 3.0x0.32 `#2b5cff` at y 0.46 with white Cyrillic text "ГЕЙМ ШОП" (0.19); product tile 1.2x0.95 `#dfe6fb` at (-0.7,-0.12) holding a merged gamepad (body rbox `#3a3f66`, two grips, white d-pad, four coloured buttons, scale 0.8); at x 0.85: "Геймпад Про" (0.16, y 0.12), price "19,99 €" (0.3, y -0.15), blue button 1.3x0.26 `#2b5cff` at y -0.5 with white "В количката" (0.1); three grey review lines `#cfd6ea` at y -0.82/-0.98/-1.14. Nothing is red, nothing pulses, and there is no warning triangle. Sign "МАГАЗИН" (0.4) at (0,0.82,1.46). (The old red `-90%` star price tag was removed.) Collision: circles r 0.85 across width 6.6.

**MERCHANT tent "Магически подаръци" (M12)** - group at `(0, 0, -10.8)`, rotY 0, w 6.6, d 4.8. Gable tent: eave height 3.1, ridge 4.7, eave z `d/2+0.4 = 2.8`; 12 stripes across width `w+0.5` alternating purple `#6a2fb0` (even) / orange `#ff8a1f` (odd), two roof slopes (planks thickness 0.07), a scallop cone under each front eave (r `0.7*stripe`, h 0.4), and a back wall of stripes `sw x 3.1 x 0.08` at z `-d/2`. Gables: purple-dark `#4a1d80` triangle each side, gold `#ffc83d` star (`starShape(.45,.2)`) at y `eaveY+0.6`, side wall boxes `0.08 x 3.1 x d`, ridge poles cream (cyl .035/.04 h 1.2) with orange pennants. Two front posts `0.18 x 3.2 x 0.18` at x +-(w/2-0.15) (`m.wood`). Floor rug: three stacked boxes 5.8x3.9, 5.5x3.6, 5.3x3.4 colours `#4a1d80`, `#ffb22e`, `#6a2fb0` (y 0.03-0.04). Counter 3.6x1.0x0.8 `#3a1666` @ (-1.4,0.5,1.0) with gold top 3.8x0.08x1.0 `#ffb22e` and gold strip. Gift boxes (colour from `['#e8344f','#ffd23a','#2aa8ff','#3ddc4a','#ff6fb5','#ff8a1f','#9b4dff']`, cream ribbon cross + bow) on the counter and floor; three shelves (y 1.2, 2.0, 2.8) `#5a3a2a` 5.6x0.06x0.5 along the back wall each holding 7 small gifts (seeded `rng(612)`). Crystal ball: gold base cylinder r .16->.22 at (0.45,1.14,1.0) + sphere r 0.2 at (0.45,1.42,1.0) colour `#b99aff`, emissive `#8a5cff`, intensity `2.2 + sin(2t)*0.8`. Four hanging lanterns at x -2.4/-0.8/0.8/2.4 (z 0.2): wire r 0.008 from y 4.15, lantern ellipsoid r 0.2 (scale y 1.2) at y 3.55, colours alternate violet `#c9a0ff`/emissive `#9b4dff` and orange `#ffb066`/`#ff8a1f`, emissive 2.6 (first one pulses `2.6 + sin(3.1t)*0.5`). Hanging sign at (0,2.4,d/2+0.6 = 3.0): gold plate 4.4x0.8x0.1 (metal .4) with dark inset 4.2x0.62x0.08 `#2b1646`, two hanging wires, text **"Магически подаръци"** (size 0.3, max width 4.0, colour `#ffc83d`, outline 0.01 `#1a0c30`) at z 0.09. Collision: two rows of circles r 1.1 across width 6.6 at local z +1.4 and -1.2.

### 2.9 MerchantNpc (`src/game/MerchantNpc.tsx`)
Props `{pos:{x,z}, lookAt:{x,z}}`; group at `(pos.x, 0.1, pos.z)`, local +Z forward. Colours: coat `#6a2fb0`, dark coat `#4a1d80`, orange `#ff8a1f` (used with emissive), gold `#ffc83d`, skin `#e9b48c`, hat `#2b1646`, pants `#2a1a3a`, moustache `#2a1a14`.
* Parts: two legs (capsule r .07 len .3 at y .28, shoe ellipsoid `#17101f` + orange sole), long coat = **Lathe** profile `[(0,1.0) (.15,.995) (.2,.93) (.19,.8) (.2,.66) (.255,.46) (.305,.3) (.315,.24)]` 28 seg, scale (1.08,1,0.86), double sided; shoulders ellipsoid at y .96; orange hem torus (r .312, tube .022) at y .27; front seam; two orange lapels; three gold buttons at y .8/.64/.48; orange collar torus; arms at x +-0.255, y .95 (upper capsule, lower capsule, orange cuff torus, skin hand); head at y 1.15 (skin sphere r .2, ears, sly half-lidded eyes with eyelids and one raised brow, nose, smirk torus, two curled moustache halves with curls); top hat: brim cyl r .285 h .03, crown cyl r .16->.175 h .32, top disc `#3a2060`, orange band cyl h .07, gold buckle box.
* Behaviour (per frame, dt clamped to 0.05; `t` starts 0.5): **facing** - if the player is within `NEAR = 9` m, yaw target = angle to the player else angle to `lookAt`; `heading += shortestAngle * (1 - exp(-3 dt))`. **Idle gesture cycle `CYCLE = 9 s`** by `ph = t % 9`: `ph < 3.2 or ph >= 6.8` -> rubbing hands (arm rx -1.2 +/- rub where `rub = sin(10t)*0.1`, rz -/+0.62); `3.2 <= ph < 4.9` -> tipping the hat (right arm rx -2.85 rz -0.5, left rx .45 lz .2, tip 1, head nod 0.12, hat lifts `y 0.17 + 0.07*tip`, tilts `z 0.09 + 0.35*tip`, `x -0.3*tip`); `4.9 <= ph < 6.8` -> presenting (rx -1.5, rz -.12, lx .4, lz .22). Arm values ease with `k = 1 - exp(-7 dt)`. Body bob `y = sin(1.7t)*0.012`, roll `sin(1.0t)*0.03`, pitch `sin(0.8t+1)*0.02`; head yaw `sin(0.6t)*0.22`, roll `sin(1.1t+0.5)*0.05`.

### 2.10 Collision (`OBSTACLES_S`, circles `{x,z,r}`)
`SCAMS.obstacles` (Poly Haven decor/planters, section 1.3) + booth/tent rows (`rowC(x,z,rotY,w,dz,r)`: `n = max(2, round(w/(1.5r)))`, `n+1` circles spread along local X from `-w/2 + 0.6r` to `w/2 - 0.6r`) for ARCADE (w 5.2, r .85), SHOP (w 6.6, r .85), TENT (two rows, r 1.1), decor BOOTHS (w 4.2, dz 0.2, r 0.9); merchant (3.0,-6.4) r 0.5; plaza wheel (0,1.6) r 1.0; each round tent = one circle r `0.62*tentR` + 8 ring circles r 0.7 at radius `0.85*tentR`; benches r 1.0; lamps r 0.35; light poles inside `|x|<21,|z|<17` r 0.3; banner poles with `|x|<20.6` r 0.3; trees inside `|x|<21.5,|z|<17.4` r 0.45; bushes inside `|x|<21.2,|z|<17.2` r `0.7*s`.

### 2.11 Scenery tables
* Benches (`PhBench`, default rotation faces origin): (-6.6,6.2) (6.6,6.2) (-7.4,-7.2) (7.4,-7.2) (12.8,11.0).
* Street lamps (`PhLamp`): (-2.2,10.4) (2.2,10.4) (-2.7,6.6) (2.7,6.6) (-8.4,-4.4) (8.4,-4.4) (-3.4,-6.4) (5.2,-8.4) (17.4,4.0) (17.4,11.0) (-16.0,9.4) (-12.4,3.4) (12.4,3.4).
* Orange banner poles (`BannerPole height, w 1.4, h = height*0.5, color #ff8a1f` = iron pole r .07->.1 with a banner cloth hanging from a crossbar near the top, z offset 0.15): (-7.6,16.2,6.4) (7.6,16.2,6.4) (-12.6,-16.4,7.0) (12.6,-16.4,7.0) (-21.0,-7.0,6.2) (21.0,-7.0,6.2).
* Bushes `[x,z,scale]`: (-21,16.6,1.0) (21,16.6,1.0) (-21,-16.6,1.1) (21,-16.6,1.1) (-9.8,15.6,.9) (9.8,15.6,.9) (-20.6,9.6,.8) (-20.6,3.8,.8) (20.8,-3.6,.9) (20.8,17.0,.9) (-4.4,-17.0,.9) (4.4,-17.0,.9) (-19.8,-8.4,.9) (19.8,-8.8,.9) (-22.6,0,1.3) (22.6,-2,1.3).
* Near trees `[x,z,s,kind]` (shadow-casting `TreeSet`, size factor `s*0.72`): (-20,15.6,1.3,round) (20.2,-16,1.3,pine) (-20.6,-17,1.4,round) (-25,8,1.8,round) (-25.5,-6,1.9,pine) (25,3,1.8,round) (25.4,-9,1.9,pine) (25,15,1.7,round) (-24.5,20,1.7,pine) (-14,-21,1.9,round) (-2,-22,1.7,pine) (4,-21.5,1.8,round) (16,-21.5,1.9,pine) (-22,-19,2.0,round) (23,-19.5,2.0,round) (-14,22,1.8,pine) (14,22,1.8,round).
* Far houses (`Houses`, variant 0-2, rotY = `atan2(-x,-z) +/- (i%2 ? 0.1 : -0.08)`, scale `1.05 + ((i*37)%10)/40`): (-34,6,v0) (-35,24,v1) (35,8,v1) (34,26,v2) (-40,-14,v2) (41,-12,v0) (-20,36,v2) (22,37,v0).
* Forest ring `FOREST_S`: 140 trees, `rng(8642)`, up to 9000 tries: `a = rand*2PI`, `r = 24 + rand^1.3*95`, `(x,z) = (sin a * r, -cos a * r)`; reject if inside the fair rectangle expanded by 4.5 (south +1.4 more), within 10 m of the Ferris centre, within 11 m of a house or 5 m of a near tree, or within 4.2 m of an accepted tree; scale `1.5 + rand*1.4 + r*0.012`, kind pine with p 0.35 else round, random rotation. No shadows.
* Grass tufts `GRASS_S`: 3000, `rng(777)`, `r = 17 + rand^1.8*58`, same polar placement, rejected inside the fair (+0.6), scale `0.8 + rand*0.9`.

---

## 3. Stage 5 - "Пристанището на компаса" (scene `browsing`, Harbour)

**Concept.** A sandy rounded-rectangle island in an animated sea (sea on ALL sides), wooden boardwalk paths, a compass-rose plaza, a pier with moored sailboats to the north, beach huts, umbrellas, palms, a striped lighthouse on a rocky point far to the north-west (backdrop). Accents: silver `#dfe8f5` and sea blue `#2a8fd8`. Files: `src/scenes/BrowsingScene.tsx`, `src/data/browsingLayout.ts`, `src/game/BrowsingWorld.tsx`, `src/game/BrowsingProps.tsx`, `src/game/BrowsingStations.tsx`.

### 3.1 Dimensions, walk bounds, spawn, camera
| Item | Value |
|---|---|
| Island `ISLAND` | centre (0, 4), half-extents hx 27, hz 21, corner radius 6 (rounded rectangle; sea everywhere else) |
| `islandSdf(x,z)` | signed distance (negative inside): `q = |p - c| - (h - r); hypot(max(q,0)) + min(max(qx,qz),0) - r` |
| `sandHeight(sd)` | `sd <= 0 ? 0 : -1.8*(1 - exp(-0.22*sd))` |
| `WATER_Y` | -0.18 |
| Lighthouse rock `LIGHTHOUSE` | (-22, -29), mound radius 8 |
| Walk box `WALK` | `|x| <= 21.2`, `z <= 17.0`, northern limit -14.4 |
| Pier `PIER` | x 0, halfW 1.7, walkHalf 1.45, z0 -13.0 (shore) -> z1 -25.6 (end) |
| Spawn | (0, 12.5), heading PI |
| Camera clamp | x [-24, 24], z [-27, 19] |
| Plaza `PLAZA_B` | (0, 2.0), r 3.9 |
| Robot `ROBOT_POS_B` | (-4.8, 8.4) |
| Lifeguard NPC `LIFEGUARD_POS` | (10.1, 6.1), looks at (0, 9) |
| Exit portal `EXIT_PORTAL_B` | (22.0, 7.5), rotY -PI/2, talkX 20.4 |
| Lobby gate `LOBBY_GATE_B` | (0, 17.9), rotY PI, talkZ 16.2 |

**`browsingWorld.clamp(p, margin)`** (pier rule): `x` clamped to +-(21.2 - margin); `z <= 17.0 - margin`; let `edge = -14.4 + margin`: if `z < edge`: if `|x| <= 1.45` (on the pier) -> `z = max(z, -25.6 + 0.4 + margin)` (can walk to the pier end); else if `z < edge - 0.5` -> `x` is squeezed into `[-1.45, 1.45]` (snaps onto the pier); else `z = edge` (stopped at the shoreline).

Mount order in `BrowsingScene`: `Sea`, `SandIsland`, `FarHills`, `Lighthouse`, `Gulls`, `SandRocks`, `Boardwalk`, `Pier`, `Boats`, `SeaBuoys`, `SandBuoys`, `BeachFence`, `Palms`, `Huts`, `BeachSets`, `PhDecor(BROWSING.decor)`, `PhPlanters`, `CompassTable`, `LifeguardTower`, `Newsstand`, `BannerPole`s (alternating silver `#dfe8f5` / blue `#2a8fd8`), `PhLamp`s, `PhBench`es, `Stations`, `Lifeguard`, `RobotHelper`, `ExitPortal`, `LobbyGate`, `InteractionSystem`, `Player`, `CameraController`. (No `Ground` grass disc, no trees, no houses.) The `Cargo` barrels/crates procedural component exists but is NOT mounted (Poly Haven barrels/crates replaced it); the old `BARRELS`/`CRATES` lists are still used for collision circles (r .42 / .55) at the same positions as the Poly Haven ones.

### 3.2 Stations
| id | num | ring centre | ringR | color | name | label | signY | sign x,z | signScale |
|---|---|---|---|---|---|---|---|---|---|
| 14 | 1 | (0, -5.6) = `COMPASS` | 2.3 | `#4fb4ff` | Компасът на търсенето | Мисия 1: Компасът на търсенето | 4.2 | (0,-5.6) | 1.15 |
| 15 | 2 | (11.70, 3.39) = TOWER + fwd(-1.15)*3.4 | 1.35 | `#ff5a4d` | Спасителят | Мисия 2: Спасителят | 8.0 | (14.8, 2.0) | 1 |
| 16 | 3 | (-11.31, 3.47) = KIOSK + fwd(1.15)*3.6 | 1.35 | `#ffd23a` | Истина или измислица? | Мисия 3: Истина или измислица? | 5.4 | (-14.6, 2.0) | 1 |
Defs are `PrivacyStationDef`; all use `PrivacyStation` -> `openMission(id)`. Lifeguard interactable `id:'lifeguard'` at (10.1, 6.1), radius 2.6, label "Мисия 2: Спасителят" -> `openMission(15)`. Stations 14-18 m from spawn.

### 3.3 Robot lines (`BrowsingScene.tsx`)
* greet = **m:** "Добре дошъл на пристанището! Тук ще се научим да сърфираме безопасно в интернет!" / **f:** "Добре дошла на пристанището! Тук ще се научим да сърфираме безопасно в интернет!"
* TIP_1 = "Ако нещо те разстрои онлайн, затвори го и кажи на възрастен!"; TIP_2 = "Преди да повярваш на нещо, провери го на втори сайт!"
* hints: 14 "Голямата маса с компас отзад е за Мисия 1: Компасът на търсенето. Научи се да търсиш безопасно!" / 15 "Спасителната кула вдясно е за Мисия 2: Спасителят. Той знае какво да правиш, когато нещо те разстрои!" / 16 "Павилионът с вестници вляво е за Мисия 3: Истина или измислица? Кое е вярно?"
* all done: `["Супер! Вече си капитан на безопасния интернет!", "Порталът вдясно те чака. Натисни E до него!", TIP_2]`; started: `[hint, TIP_1, TIP_2]`; otherwise `[greet, hint, TIP_1]`.

Exit portal: next stage `{id:6, name:'Към: Финално предизвикателство', color:'#ffc83d'}`, unlocked E -> `goToScene('final')`, `badge="6"`, UnlockBurst `color '#ffd36b' spark '#fff2b0'`, completed check `isStageCleared(5, stagesCompleted)`.

### 3.4 Sea (`Sea` in `BrowsingWorld.tsx`) - water shader
A single plane 1800 x 1800 at y `WATER_Y` (-0.18), rotated flat, `renderOrder 1`, `ShaderMaterial` (transparent, depthWrite false). Uniforms: `uTime` (= `clock.elapsedTime`), `uShallow #47e2cf`, `uDeep #0a62b4`, `uHaze #bddcf0`, `uSun = normalize(22,32,14)`. Vertex shader just forwards world position `vWorld`. Fragment shader:
1. `p = vWorld.xz`. Surface gradient `g` = sum of 4 travelling sine waves: directions/frequencies/speeds/amps `(0.95,0.31)` k0.55 w0.9 a0.055; `(-0.37,0.93)` k0.95 w1.2 a0.057; `(0.7,0.7)` k1.7 w1.7 a0.068; `(-0.9,-0.43)` k3.1 w2.1 a0.078 (each term `dir * cos(dot(dir,p)*k + t*w) * a`), plus value-noise `np = p*2.4 + (0.35t, -0.25t)`: `g += (vnoise(np), vnoise(np+7.3)) - 0.5) * 0.14`. Normal `n = normalize(-g.x, 1, -g.y)`; view `V = normalize(cameraPosition - vWorld)`.
2. Distance to land: `dIsl = sdIsland(p) - 0.48` (same SDF/constants as `islandSdf`, baked in via template literals), `dRock = length(p - lighthouse) - 8`, `dd = min(dIsl, dRock)`.
3. Colour: `k = smoothstep(0,13,dd)`; `col = mix(uShallow, uDeep, pow(k,0.65))`; `col *= 1 - 0.18*smoothstep(12,90,dd)`; Fresnel `fres = pow(1 - clamp(dot(n,V),0,1), 4)`; `col = mix(col, uHaze*1.05, clamp(fres*0.8 + 0.05, 0, 1))`; sun glint `R = reflect(-uSun, n); spec = pow(max(dot(R,V),0), 110); col += (1,0.95,0.8)*spec*2.4`.
4. Foam: `nz = vnoise(p*1.3 + (0.2t,-0.15t))`; first wash line `lap = 0.55 + 0.4 sin(0.8t + nz*5 + dd*0.5)`, `front = smoothstep(0.22,0,|dd-lap|) * smoothstep(0.3,0.6,nz+0.25)`; second line `lap2 = 1.9 + 0.6 sin(0.6t + nz*3 + 1.5)`, `front2 = smoothstep(0.18,0,|dd-lap2|) * smoothstep(0.45,0.7,nz+0.1) * 0.5`; shoreline `edge = smoothstep(0.4,0,dd) * (0.55 + 0.45 nz)`; `foam = clamp(0.9 front + front2 + edge, 0, 1)`; `col = mix(col, (0.97,0.99,1.0), foam*0.92)`.
5. Alpha: `a = mix(0.4, 0.93, smoothstep(0.1, 3.2, dd))`, `a = max(a, foam*0.95)`; distance haze `hz = smoothstep(120, 560, |camera - vWorld|)`, `col = mix(col, uHaze, hz*0.9)`, `a = mix(a, 1, hz)`.
`vnoise` = smoothstep-interpolated value noise on `hash(p) = fract(sin(dot(p,(127.1,311.7)))*43758.5453)`.

### 3.5 Sand island, boardwalk, fence, rocks, hills, gulls
* **Sand mesh**: plane 70 x 60 with 140 x 120 segments laid flat, centred at (0, 0, 5); every vertex `y = sandHeight(islandSdf(x,z))`, UV `= (x/9, z/9)`; vertex colour = `dry #e9e2d6` lerp `wet #c9a874` by `smoothstep(sd,-2.4,0.5)`, then lerp `deep #9d8a66` by `smoothstep(sd,0.6,3.0)`, x `0.97 + rand*0.06` (`rng(5)`). Material `MeshStandardMaterial({map: sandTexture, vertexColors, roughness 1, envMapIntensity 0.8})` receives shadows. `sandTexture`: 256 px canvas, base `#f4dfae`, 2600 specks r 0.6-2.2 of `rgba(200,160,100,.2)` (p .45), `rgba(255,245,215,.3)` (p .35), `rgba(150,115,70,.22)` (p .2) from `rng(31)`.
* **Boardwalk** (`Boardwalk`, `m.wood`): 6 ribbons: edge strip `w+0.4` y 0.03 `#a07848` (uvScale 2.2); top strip `w` y 0.055 `#f4dcb8`. Paths: (1) w 3.2 (0,16.6) (0.7,12.8) (-0.5,8.8) (0.1,5.4); (2) w 2.8 (0,-1.2) (0,-3.0) (0,-4.4); (3) w 3.0 (0,-8.0) (0,-11.0) (0,-14.0); (4) w 2.6 (-3.4,2.3) (-6.6,2.9) (-9.6,3.3) -> station 16; (5) w 2.6 (3.4,2.3) (6.6,2.9) (9.6,3.1) -> station 15; (6) w 2.6 (0.4,9.4) (5.0,10.4) (10.5,10.0) (16.0,9.2) (20.4,7.5) -> exit. Pads (cylinders h 0.14 `#f4dcb8`, boxUV 2.2, with a torus rim r+0.02 tube 0.07 at y 0.07 `#7a5230`): plaza (0,2) r3.9; station 14 r3.1; stations 15, 16 r2.4; lobby gate pad (0,16.4) r2.3; exit pad (20.4,7.5) r2.2. **Compass-rose inlay on the plaza** (`m.painted`): 4-point star outer 2.6 inner 0.65 rotated 45 deg `#dfe8f5` at y 0.072 (extruded 0.02); 4-point star 3.45/0.55 `#2a8fd8` at y 0.092; torus r 3.62 tube 0.06 `#dfe8f5` at y 0.085; torus r 0.85 tube 0.05 at y 0.12; gold disc r 0.5 `#ffd23a` at y 0.115.
* **Rope fence** (`BeachFence`): posts every ~2.2 m along x = -21.9 (z -15.2..18.6), x = +21.9 (skipped for z in (2.9, 12.1)), z = -15.2 (skipped for |x| < 2.6, pier opening) and z = 18.6 (skipped for |x| < 5.6, lobby-gate opening). Post: cylinder r .075->.09 h 1.05 alternating `#2a8fd8` / `#eef4fc`, white ball r 0.1 at y 1.08; between neighbours two rope struts r 0.028 `#e9d9b0` sagging from y 0.92 to 0.74 at the midpoint. `m.painted`.
* **Rocks**: `ROCKS_SAND` `[x,z,s]` = (-24.6,-14,1.1) (-25.8,-6,.8) (24.2,-14.6,1.3) (25.4,-8,.9) (-25,18,1.0) (25.6,20,1.1); geometry = icosahedron(1, detail 1) with each vertex scaled `k*(1,0.75,1)`, `k = 0.78 + rand*0.4` (`rng(88)`), no UVs, painted white, instance colours from `['#8d8a86','#77746f','#9b958b','#6c6a68','#a39a8a']`; y 0.1, rotY `i*1.3`.
* **Far hills** (`FarHills`): 14 clusters x 3 flattened spheres, `rng(1234)`: angle `i/14*2PI + rand*0.3`, radius 240-310, size w 50-110, h 12-32, d 30-50, y -3, colours from `['#6a9c8c','#5c8f7f','#78a893','#6a9a76']` blended toward `#8dbf78` on up-facing normals; `meshStandardMaterial vertexColors roughness 1`.
* **Seagulls** (`Gulls`, decor): 5 birds `[radius, height, speed, phase]` = (14,20,0.18,0) (25,27,-0.12,2) (19,16,0.15,4) (34,31,-0.1,1) (10,13,0.22,5), scale 1.4. Position `x = cos(a)*r`, `z = -12 + sin(a)*r*0.75`, `a = phase + t*speed`, `y = height + sin(0.7t + phase)*0.8`, yaw follows the tangent, bank `z = -0.25*sign(speed)`; wings flap `flap = sin(5t + 3phase)*0.35 + (sin(0.5t+phase) > 0.6 ? -0.2 : 0)` (right wing `z = flap`, left `z = PI - flap`). Body: ellipsoid r .13 scale (.9,.8,2.6) + head sphere .085 + orange `#ff9f1c` beak cone + tail cone; wings: three stacked boxes (white, `#d7dee8`, dark tip `#3a4252`), all `m.painted`.

### 3.6 Lighthouse backdrop (`Lighthouse`; not enterable, no collision)
At `LIGHTHOUSE (-22, -29)`. Rock mound: sphere r 8 flattened `y*0.22` coloured green `#78b655` on tops else grey `#8a8780` (x 0.85-1.15), plus 16 rocks ring (`rng(404)`, radius 6.2-9.8, y -0.35..-0.05, scale 0.9-2.5). Tower: 6 lathe bands from y 1.7 to 16.8 alternating `#ffffff` / `#e8344f` (i%2), radius linear 2.7 -> 1.7 (`clothMat`). Gallery: dark disc r 2.35 at y 17.0 (`#2e3445`), white cone-ring r 2.0->1.7 at y 16.75, rail torus r 2.25 at y 17.95 + 16 posts; lantern room: 8 mullions r 0.06 at radius 1.32 (y 18.3, h 2.1), floor disc r 1.38 y 17.25, ceiling disc r 1.45 y 19.4, red cone roof `#e8344f` (r 1.85 h 1.5 at y 20.2), gold ball r 0.2 y 21.1, spire. Glowing lantern glass: cylinder r 1.28 h 2.0 at y 18.3 with `m.glow`; additive billboard glow 11x11 colour `(2.0,1.6,0.9)`. **Rotating beam**: two opposite cones (each a cone 80 long lying along +X: radius 0.25 at the lantern widening to 5.5 at the far end, open, additive `ShaderMaterial`, alpha `fresnel^1.5*(1 - t)*smoothstep(0,0.05,t)*0.5`, colour `(2.0,1.75,1.1)`, double-sided) at (-22, 18.3, -29), `rotation.y += min(dt,0.05)*0.55` rad/s. Door and two windows on the side facing the spawn (`FACE = atan2(0 - lx, 14 - lz) = 0.4729` rad): door 1.0x1.8 `#5a3d22` at y 3.4; windows `#27324f` 0.55x0.95 at y 6.6 and 0.5x0.9 at y 13.0. **Compass emblem**: a 1.55-radius circle with the `compassRoseTexture` (basic, not tone-mapped) + silver torus (r 1.6, tube 0.09, `#dfe8f5`, metal .5) on the tower at y 9.2 facing `FACE`. Keeper's house: white box 3.6x2.1x2.7 at (+4.7, y 2.25, +1.4) relative to the tower base, rotated -0.3, with a red `#e8344f` gable roof (extruded triangle 4.2 wide, 1.2 high, depth 3.1).

### 3.7 Beach props (`BrowsingProps.tsx`)
* **Compass-rose texture** (`compassRoseTexture`, 512 px canvas, north up): radial gradient disc (`#2d7fd0` -> `#0f4a92` @0.8 -> `#0a3570`), white ring (`#e8f1ff`, width 12, at m-14) and inner ring (r 0.66m, width 3), 72 ticks (every 6th long, widths 5/2.5), two 4-point stars (r 0.5m / 0.72m, light blue `#9fc4ee`/`#c8defa` and white `#ffffff`/`#cfdcf0`, half-shaded), a red `#e8344f` north triangle, cardinal letters **С** (top), **И** (right), **Ю** (bottom), **З** (left) in `800 62px Nunito` white with `#0a2a5a` stroke 6 at inset 86/84 px, gold centre dot r 15 `#ffd23a`.
* **Palms** (19, `[x,z,scale]`): (-20.6,-12,1.2) (20.6,-12.4,1.1) (-21,16,1.15) (21,16.8,1.2) (-9,16.4,1.0) (9,16.6,1.05) (-10,-2,1.1) (10.2,-2.2,1.0) (-4.6,-12.8,1.15) (4.6,-12.8,1.1) (-17,-14,1.2) (17,-14.2,1.15) (-16.5,-3.8,1.0) (-23.6,-4,1.3) (23.8,-3,1.35) (-24,12,1.3) (24,14,1.25) (-23,-12,1.4) (23,-11,1.3). Three geometry variants `buildPalm(seed, lean, fronds)` = (11, 1, 10 fronds) (23, -0.8, 9) (37, 0.35, 11); instance `i` uses variant `i%3`, rotY `(i*2.399) % 2PI`. Trunk: 9 frustum segments along a curve `(lean*t^2*1.6, t*4.7, 0.3 sin(2.6t))`, radius `0.27 - 0.12t` (+0.06 at the base), alternating `#8e6a43` / `#a47b4f`; crown sphere r 0.2 `#7a5a36`; 3 coconuts r 0.13 `#6b4a26`; each frond = a folded 9-segment strip: azimuth `k/n*2PI + (rand-0.5)*0.35`, length `2.5 + rand*0.9`, elevation `0.45 + rand*0.4`, droop `1 + rand*0.6`, tint `0.85 + rand*0.3`, half-width `0.5*sin(PI*min(1, 0.1 + 0.92 t))^0.8` (odd steps x0.6), colours `#1f6e2a -> #3fb03a -> #8ad84a` along the length. Material `clothMat`. Collision r 0.4 for palms inside `|x|<21.8, -15<z<18.5`.
* **Beach huts** (`HUTS`, `buildHut`): body rbox 2.5x1.9x2.2; gable roof = extruded triangle (3.1 wide, 1.0 high, depth 2.7) at y 1.86; porch deck 2.7x0.12x1.15 (`m.wood`) at z 1.55; door (white frame 0.9x1.62 + brown `#8a5a2c` leaf 0.72x1.5 + gold knob), window with white frame + blue glass `#9fd6ff` + cross + two blue `#2a8fd8` shutters; round gable window (`#9fd6ff` disc r 0.2 + white ring); three vertical white slats; ridge cap. Instanced 4 times (wall = `m.painted` coloured per hut, roof = per hut colour, wood, trim).
| x | z | rotY | wall | roof |
|---|---|---|---|---|
| -19.0 | 10.6 | PI/2 | `#ff7a6b` | `#fff3df` |
| -19.6 | -6.4 | PI/2 | `#5ed0c0` | `#ff7a6b` |
| 19.4 | -6.6 | -PI/2 | `#ffd23a` | `#2a8fd8` |
| -12.5 | -11.8 | 0.15 | `#6db6ff` | `#fff3df` |
| 12.8 | -11.6 | -0.15 | `#ff9fc4` | `#2aa7a0` |
| 19.2 | 15.0 | -PI/2 | `#9be66a` | `#e8344f` |
Collision r 1.45 each.
* **Umbrellas + deck chairs** (`BeachSets`, `BEACH_SPOTS [x,z,variant]` = (-5.6,-10.2,0) (5.6,-10.4,1) (-9.0,13.6,2) (9.4,14.6,0)): umbrella = pole (cyl .035 h 2.5 `#f5ead0`, tilted 0.1 rad about Z) + 8-wedge striped open cone (r 1.55, h 0.62, y 2.78; `stripe(…, 8, a, b)`) + gold tip; variants colours `[#e8344f,#fff]`, `[#2a8fd8,#fff]`, `[#ffd23a,#fff]`. Two deck chairs per spot at `(x -/+ 0.95, z + 0.55)` rotY `PI + 0.08 + i*0.05` and `PI - 0.1 - i*0.04`: wooden frame rods `#a8794a` + 5 slats on seat and back alternating a/b (variant 2's a = `#2a8fd8`). Collision: umbrella pole r 0.35 at the spot, chairs r 0.5 at `(x+-1.0, z+1.0)`.
* **Buoys**: `buildBuoy` = stacked cylinders r .31 (red `#e8344f` y .17, white y .49, red y .77 r .31->.27) + white cone + dark post + gold ball r .09 at y 1.5. `SAND_BUOYS` (-17.2,-9.6) (14.8,-10.2) (-16.8,12.0), scale 0.9, collision r 0.38. `SEA_BUOYS` (13, instanced, bobbing): (-8,-22) (8.6,-21.5) (12,-27) (-3,-30) (20,-24) (31,-4) (-31,14) (-30,-12) and the swim-line (-19,-21) (-16.4,-21.4) (-13.8,-21.8) (-11.2,-22) (-8.6,-22.3) (indices >= 8 scale 0.7). Per buoy `ph = i*1.7`: `y = WATER_Y - 0.12 + sin(1.3t+ph)*0.07`, tilt x `sin(0.9t+ph)*0.1`, z `sin(0.7t+ph+1)*0.12`, yaw `i`.
* **Sailboats** (`Boats`, `buildBoat(hull, sail)`): hull = extruded bezier outline (length 4.4, beam 1.6, depth 0.5, small bevel), hull colour on the side, white above y 0.12, bottom x0.7; tan deck `#d9b27c`; cabin box 0.9x0.34x1.1 `#f4ead2` with hull-coloured roof; mast cyl r .05->.06 h 4.6 `#f5ead0`, boom rod, gold ball; two triangular sails (main in `sail`, jib `#ffe6a8` if main is white else `#ffffff`) + a small red `#e8344f` pennant (`clothMat`). Bob each frame: `y = WATER_Y - 0.05 + sin(1.2t+ph)*0.06*k`, roll z `sin(0.9t+ph)*0.045*k`, pitch x `sin(1.1t+ph+1)*0.03*k`, yaw `rotY + (moored ? 0 : sin(0.25t+ph)*0.06)`, `k = moored ? 1 : 1.4`. Moored boats get 2 ropes each (rod r 0.025 `#e9d9b0`) from the pier edge `(+-1.65, 0.4, z+-1.3)` to the hull.
| x | z | rotY | hull | sail | scale | moored | phase |
|---|---|---|---|---|---|---|---|
| 3.4 | -21.2 | 0.05 | `#e8344f` | `#ffffff` | 1 | yes | 0 |
| -3.5 | -23.4 | -0.06 | `#ffffff` | `#2a8fd8` | 1.05 | yes | 1.7 |
| 3.6 | -26.4 | 0.08 | `#ffd23a` | `#ff7a6b` | 0.95 | yes | 3.1 |
| -15 | -31 | 0.7 | `#2a8fd8` | `#ffffff` | 1.5 | no | 0.6 |
| 17 | -34 | -0.9 | `#ffffff` | `#e8344f` | 1.6 | no | 2.3 |
| 36 | -9 | 1.9 | `#2aa7a0` | `#fff3df` | 1.4 | no | 4.2 |
* **Pier** (`Pier`): deck rbox 3.4 wide x 0.14 x 12.6 long (z -13 -> -25.6) at y -0.01, `#f1d6b0`, `m.wood`; dark edge beams 0.2x0.22 `#6b4a2a` at x +-1.65; under-deck cross beams every 1.8 m (`#5a3d22`); every 2.4 m on both sides a piling (cyl r .13->.15 h 2.9 at y -1.1, `#4a3524`) + rail post 0.14x0.95x0.14 `#7a5430` + white ball r 0.1; rails: top bar `#e8f0fb` at y 0.95, lower bar `#2a8fd8` at y 0.6; 4 iron bollards (r .1->.13 h .32) near the end; an iron mast (r .05 h 3.4) at z -25.15 carrying a blue `#2a8fd8` pennant (1.3 x 0.44 triangle at y 3.0).

### 3.8 Mission station props (`BrowsingStations.tsx`)
**Compass table (M14)** at (0,0,-5.6): wooden pedestal (lathe `[(0.8,0) (0.8,0.1) (0.55,0.2) (0.34,0.42) (0.3,0.8) (0.46,0.92) (0.5,0.96)]`, `#f1d3a8`, `m.wood`); round top cylinder r 1.25 h 0.14 at y 1.0; gold `#e0a83e` rim torus (r 1.25, tube .07) at y 1.07, inner ring torus r 1.13 tube .03, gold centre disc r .5; two rolled maps (cyl r .075 len .62 `#f6e7bd`), a brass telescope (`#c98a2e` + `#e0a83e`), a dark lantern `#3a4252` with gold top; ship's wheel on a post at (-2.9, 0, -6.8) (post cyl r .07->.09 h 1.4 `#a8794a` + base box; wheel torus r .5 tube .05 at y 1.55 + 4 spokes + gold hub), collision circle r 0.35 at (-2.9, -6.8). The compass rose disc (`compassRoseTexture`, basic color x1.15, radius 1.1) lies at y 1.082. **Needle** group at y 1.13: red `#e8344f` cone (emissive 1.4) pointing -Z and a pale `#eaf2ff` cone pointing +Z, gold centre sphere; `rotation.y = 0.7 t + sin(2.2 t)*0.25`. **Halo**: torus r 1.0 tube 0.018 colour `(0.9,1.9,2.6)` opacity 0.7 floating at `y = 1.5 + sin(1.6t)*0.04`, `rotation.z = 0.4t`. Collision circle r 1.35 at the table.

**Lifeguard tower (M15)** at (14.8, 0, 2.0), rotY -1.15: 4 splayed legs (rod r .085 white from `(+-1.15,0,+-1.15)` to `(+-0.9,3.05,+-0.9)`), red X cross-bracing (r .04), platform 2.5x0.16x2.5 at y 3.1 (`m.wood`, `#f1d3a8`), cabin with corner posts 0.12x1.7x0.12 (white), back + side half walls 0.85 high (white) with red top rails, front rail white + red bars, **8-stripe red/white conical roof** (open cone r 1.95 h 0.95 at y 5.35, `stripe`) + gold finial, flag pole at the back corner (cyl r .035->.045 h 3.2 at (0.98,4.6,-0.98)), front stairs (two white stringers + 8 wooden treads 1.2x0.05x0.3 from z 2.5 up to z 1.2), a life-ring (4 red/white torus quarters r 0.3, tube .095) at (0.62,3.78,1.04), two surfboards (yellow `#ffd23a`, blue `#2a8fd8`; flattened ellipsoids) leaning on the back-left legs. **Waving flag** (`WaveFlag`): plane 1.3x0.8 (12 segments) at (0.98,5.7,-0.98) top half red `#e8344f` bottom half white; every frame `z = sin(x*5 - 5t)*0.1*x` (waves from the pole). Collision: 4 circles r 0.42 at radius 0.95 around the tower base.

**Lifeguard NPC "Спасителя"** (`LifeguardNpc({lookAt})`) at (10.1, 0.05, 6.1): red `#e8344f` tank top with a white cross, red shorts, skin `#e0a67c`, yellow `#ffd23a` sandals, whistle on a cord (+ small gold whistle), red cap with white band and visor + white badge, zinc-white nose stripe, blush cheeks, smile. Behaviour: faces the player when within 9 m else faces `lookAt` (0,9) (`heading += shortestAngle*(1-exp(-3dt))`); **wave** value eases toward `near ? 1 : 0.15` (`1-exp(-4dt)`): right arm `rotation.z = -0.15*(1-w) + (2.55 + sin(6.5t)*0.28)*w` (raised and waving when you are near), left arm `z = -0.35 + sin(1.4t)*0.05`, `x = 0.25`; body hop `abs(sin(2.2t))*0.02*w`, roll `sin(t)*0.025`; head yaw `sin(0.7t)*0.25`. Collision r 0.5.

**Newsstand (M16)** at (-14.6, 0, 2.0), rotY 1.15, w 4.6, d 2.6: blue `#2a8fd8` back/side walls (2.5 high) and counter front 1.0 high; white header strip + 5 white slats; wooden floor board and counter ledge (`m.wood`); two interior shelves (y 1.45, 2.0) with 9 + 9 small newspapers each (cream `#f7f6ee` page 0.26x0.34 with a coloured masthead from `['#e8344f','#2a8fd8','#2fa84f','#ff8a1f','#9b4dff']`, a grey photo block `#9db4c8` and grey text lines `#8d939c`; `newsMat` = vertex colored, double sided); slate-blue roof (`m.roofBlue`, two panels + white gable ends + red ridge beam `#e8344f`); striped white/blue awning (10 planks, y 1.85 -> 1.5) with scallops; two A-frame newspaper racks beside the kiosk (3x3 papers each) and a bundle on the counter. Sign **"ВЕСТНИЦИ"** (0.4, colour `#10203f`, no outline) at (0, 2.2, d/2+0.03). Collision: two rows of circles r 0.85 across 4.6 at local z 0 and -0.6.

### 3.9 Scenery tables
Banner poles `[x,z,height, color]`: (-7.6,15.6,6.4,silver) (7.6,15.6,6.4,blue) (-21,-1,6.2,blue) (21,-1,6.2,silver) (-6.2,-14,6.8,silver) (6.2,-14,6.8,blue). Lamps: (-5.6,11) (5.6,11) (-6.2,2) (6.2,2) (-2.6,-8.4) (2.6,-8.4) (-10,6.6) (10,14). Benches `{x,z,rotY?}`: (-8.6,-0.8) (8.6,-0.8) (-16.6,-12.8, rotY PI) (16.6,-12.8, rotY PI). Collision also includes banner poles `|x|<21.8` (r .3), lamps (r .35), benches (r 1.0).

---

## 4. Stage 6 - "Цитаделата" (scene `final`, Citadel)

**Concept.** The inner courtyard of a castle at golden-hour light, 44 x 36.2 m, gold accent `#ffc83d`. Spawn at the south end on a red carpet leading to a central round arena where the villain Глич hovers; a huge castle gate (M17) in the west wall, a hedge maze (M18) in the north-east, braziers, torches, golden banners and a big star-and-shield emblem on the north wall. A golden victory portal in the east wall exists only after stage 6 is completed. Files: `src/scenes/FinalScene.tsx`, `src/data/finalLayout.ts`, `src/game/FinalWorld.tsx`, `src/game/FinalStations.tsx`, `src/game/GlitchNpc.tsx`.

### 4.1 Dimensions, bounds, spawn
| Item | Value |
|---|---|
| Courtyard inner faces `COURT_F` | x +-22, zN -18 (north wall), zS 18.2 (south wall) |
| Walk box `WALK` | `|x| <= 20.9`, `-16.6 <= z <= 17.0` |
| Spawn | (0, 12.5), heading PI |
| Camera clamp | x [-21.4, 21.4], z [-17.4, 17.8] |
| Arena `ARENA` | centre (0, -5), r 7.2 |
| Gate M17 `GATE17` | origin (-22, -2.4) on the west wall face, rotY PI/2 (local +Z faces +X), ringDist 6.6 |
| Maze `MAZE` | NW corner (11.0, -16.4), cell 2.4, 4 columns x 5 rows -> x 11..20.6, z -16.4..-4.4 |
| Maze entrance `MAZE_ENTRANCE` | (14.6, -4.4) (south edge, column 1) |
| Maze goal `MAZE_GOAL` | (17.0, -15.2) (cell col 2, row 0) |
| Robot `ROBOT_POS_F` | (-5.2, 8.6) |
| Glitch `GLITCH_POS` | (0, y 2.9, -5) |
| Lobby gate `LOBBY_GATE_F` | (0, 17.6), rotY PI, talkZ 15.9 |
| Victory portal `VICTORY_PORTAL` | (21.2, 7.4), rotY -PI/2, talkX 19.4 |
| Red carpet `CARPET` | x 0, width 3.0, z 2.5 -> 16.2 |
Mount order in `FinalScene`: `Ground` (420 m grass disc), `CourtFloor`, `CourtWalls`, `WallEmblem`, `FloorEmblem`, `GoldBanners`, `Fires`, `CastleGate`, `HedgeMaze`, `FlowerPots`, `TreeSet(TREES_F, shadow)`, `Bushes(BUSHES_F)`, `Flowers(FLOWER_SPOTS_F)`, `PhPlanters`, `PhDecor`, `PhBench`es, `GlitchNpc`, `Stations`, `ExtraInteractables`, `RobotHelper`, `VictoryPortal`, `LobbyGate`, `InteractionSystem`, `Player`, `CameraController`. (No lamp posts, houses or grass tufts; lighting is the golden preset, see 4.9.)

### 4.2 Stations and interactables
| id | num | ring centre | ringR | color | name | label | signY | sign x,z | signScale |
|---|---|---|---|---|---|---|---|---|---|
| 17 | 1 | (-15.4, -2.4) = GATE17 + (sin,cos of PI/2)*6.6 | 1.9 | `#ffc83d` | Портата с паролата | Мисия 1: Портата с паролата | 7.8 | (-20.8, -2.4) | 1.2 |
| 18 | 2 | (14.6, -1.0) = entrance + (0, 3.4) | 1.9 | `#3ddc9a` | Лабиринтът на измамите | Мисия 2: Лабиринтът на измамите | 5.4 | (14.6, -4.8) | 1.15 |
| 19 | 3 | (0, -5) = arena centre | 3.0 | `#c05bff` | Битката с Глич | Мисия 3: Битката с Глич | 6.6 | (0,-5) | 1.25 |
("Лабиринтът на измамите" is 22 chars -> two lines: `lines = 2`, board scale `0.8*1.15`.) Extra interactables (`ExtraInteractables`): `id:'glitch'` at (0,-5) radius **4.6**, label "Мисия 3: Битката с Глич" -> `openMission(19)`; `id:'castle-gate'` at `(GATE17.x+2.4, GATE17.z) = (-19.6,-2.4)`, radius 3.0, label "Мисия 1: Портата с паролата" -> `openMission(17)`. Each station and the `glitch` / `castle-gate` interactables go through `finalMissionLock(id, missions)` (`data/finalLayout.ts`): mission 19 requires 17 and 18 first, otherwise a toast shows instead of opening: both missing «Първо мини Мисия 1 и Мисия 2!», only 17 missing «Първо мини Мисия 1!», only 18 missing «Първо мини Мисия 2!» (17 and 18 are never locked). Each station is `PrivacyStation` -> `openFinal(id)` (lock check, then `openMission(id)`) (gold ring colour; done = gold; the minimap uses green for done). Stations >= 9 m apart.

### 4.3 Robot lines (`FinalScene.tsx`)
* greet = **m:** "Това е последното предизвикателство! Глич е събрал всички трикове. Готов ли си?" / **f:** "Това е последното предизвикателство! Глич е събрал всички трикове. Готова ли си?"
* hints: 17 "Голямата порта с катинара отляво е за Мисия 1: Портата с паролата. Покажи какво знаеш за паролите!" / 18 "Лабиринтът от храсти вдясно е за Мисия 2: Лабиринтът на измамите. Внимавай, всичко изглежда еднакво!" / 19 "Арената в средата е за Мисия 3: Битката с Глич. Използвай всичко, което научи!"
* `robotLinesF(done, girl, phase)` has three phases from `stagesCompleted.includes(6)`, `defeatPlaying`, `celebrating`: **play** (stage not done): lines below; **ending** (done and defeat or celebration running): `["Браво! Глич губи сили — гледай!"]`; **won** (done, ending over): `[ m: "Ти си истински Кибер герой! 🏆" / f: "Ти си истинска Кибер героиня! 🏆", "Глич се разпиля на безобидни пикселчета — мрежата е в безопасност!", "Златният портал вдясно те връща в лобито. Натисни E до него!" ]`.
* started: `[hint, "Глич обича да обърква. Спокойно, ти знаеш какво да правиш!"]` (once 19 is beaten but the stage is not complete: the second line is `"Глич е победен, но още не е изчезнал! Довърши последните изпитания!"`); not started: `[greet, hint]`.

### 4.4 Victory portal and gate
* `VictoryPortal`: `realDone = stagesCompleted.includes(6)`, `defeatPlaying`/`celebrating` = `useFinale`, `ended = stageDone && !defeatPlaying && !celebrating`, `open = demo || SHOWCASE || ended` (the portal waits for the Glitch defeat and the victory overlay; with the demo switch on it is visible from the start). Group at (21.2, 0, 7.4) rotY -PI/2. When `open`: `GateWall` + `Portal(stage {id:6, name:'Победа! Към лобито', color:'#ffc83d', symbol:'star', locked:false}, badge:"")` and interactable `id:'victory-portal'` at (19.4, 7.4), radius 3.2, label "Златният портал към лобито" -> `goToScene('lobby')`. `UnlockBurst(unlocked=ended, color '#ffd36b', spark '#fff2b0')` always mounted, keyed on `ended` only so it also plays with demo on (plays + toast "Порталът е отворен!" the moment the celebration ends). `FinalFireworks` (court fireworks, `Fireworks` at `FIREWORKS_F`, spread 16) runs once stage 6 is done and the defeat is not playing.
* Lobby gate = as in 0.6 at (0,17.6).

### 4.5 Floor (`CourtFloor`, `buildFloor`)
* Paving slab: rounded rectangle (corner r 0.2) x -22.5..22.5, z -18.5..18.7 extruded 0.06, UV `UVS.paving`, `m.paving`.
* Four lawns (`LAWNS`, `[x0,x1,z0,z1]`): (-21.2,-8.6,-17.2,-8.0), (-21.2,-8.6,4.2,16.6), (5.6,16.4,10.0,16.6), (10.1,21.3,-17.2,-3.5) (the last = maze area: `x0 = MAZE.x0-0.9`, `z1 = MAZE.z0 + 12 + 0.9`). Each lawn: grass extrusion (corner r 1.0, height 0.12, `m.grass`) inside a stone rim (rounded rect expanded 0.3, corner r 1.3, height 0.15, `#f1ddb8`, `m.stone`).
* Paved pads `PADS_F` (cylinder h 0.16 at y 0.08, `m.slateLight`, with curb blocks 0.62x0.17x0.42 `#f6e7c8`, `n = max(12, round(2PI r/0.72))`): station 17 ring centre r 3.1; station 18 ring centre r 3.1; robot (-5.2,8.6) r 1.7; lobby gate (0,16.3) r 2.4; victory (19.4,7.4) r 2.3.
* Arena: outer cream disc r 7.2 h 0.16 (`m.slateLight`) with 56 curb blocks 0.9x0.26x0.6 at radius 7.4; inner disc r 6.05 h 0.2 at y 0.1 (`m.slate`, blue-ish); floor emblem (4.6).
* Red carpet (`m.painted`, flat planes): base `#a81f2c` 3.0 wide at y 0.075; inner `#c52a3a` 2.5 wide at y 0.08; gold `#f0b92e` borders (0.14 wide at x +-1.4) and fine lines (0.08 wide at x +-1.18) at y 0.085; gold diamonds (4-sided circle r 0.34) every 2.2 m from z 3.6 to 15.6 at y 0.09.

### 4.6 Walls, towers, keep (`CourtWalls`, `buildCastle`)
All stone is `m.stone` with colours near `#f5e4c2` (`STONE`), `#ecd6b0`, cap `#fbeccb`. Wall heights: north 9, south 7.6, west/east 6.4; thickness 1.4. North wall x +-23.4 z -18.7; south wall z 18.9; side walls at x +-(22+0.7). Each wall = bevelled block + parapet cap (0.36 thick). Plinth strips (0.7 high x 0.5 deep) along all four inner faces; a string course at y 4.9 on the north face; crenellation merlons (0.55 x 1.0 x 1.2, every 2.1 m) on both edges of every wall. Arched windows (`archShape` extrusions 0.3 deep with a sill): north wall at x -16.6/-8.4/8.4/16.6, y 6.9 (lit = `m.windowLit` if `|x| < 10`, else `m.windowDark`); west at z 7.2 (y 4.0, 1.0x2.4 dark), east at z -8.7 (y 4.0, dark); south at x +-16, y 3.6 (lit). Four corner towers at (+-22.2, -18.2) r 3.7 h 15.5 roof 8.4 and (+-22.2, 18.4) r 3.2 h 12.0 roof 7.2 (cylinder body r -> r*1.07, ring r*1.26 at the top, band at 0.55h, clay cone roof r*1.45 (`m.roofClay`), iron spire r .07, brass ball r .22, golden pennant `#f2b61f` 2.6 x 1.15 tapered), two arched windows per tower facing the courtyard (lit above 0.5h). **The keep** behind the north wall: block 28 x 17 x 9 centred at z -23.4 (= zN - 1.4 - 4.0) (colour `#efdcb6`) with cap and merlons, three lit windows 1.5x3.2 at x -8.6/0/8.6, y 12.6, plus two tall round towers (r 2.4->2.5, h 21, cone roof r 3.4 h 7.5, brass ball) at x +-12.2.
Materials: `m.stone`, `m.roofClay`, `m.windowDark`, `m.windowLit`, `m.iron`, `m.brass`, and a vertex-coloured double-sided cloth material (rough .75) for pennants. No collision on walls (the walk box keeps the player inside); four corner circles r 2.1 at (+-20.4, +-17.0) exist for the corner towers.

### 4.7 Emblem, banners, fires, pots
* **Emblem** (`EmblemModel({s})`): gold shield (`shieldShape` extrusion depth 0.06, material gold `#ffcf45` emissive `#ff9a1a` 0.28, metalness .85, rough .32) + navy `#1c3a8c` shield scale 0.84 at z 0.05 + glowing star (`starShape(0.5,0.215)`, `#ffe38a` emissive `#ffb81f` 1.5, not tone mapped) scale 0.7 at (0,0.1,0.1) + thin torus r 0.6. **WallEmblem** at (0, 6.0, -17.9): emblem width 4.6 + gold ring torus r 3.55 tube 0.09 (emissive 1.4) + additive glow quad 13x13 `#ffb84a` x1.4 opacity 0.4. **FloorEmblem** on the arena (y 0.205, centred at (0,-4.5)): gold shield scale 6.7, navy 5.9 (y +0.03), star 5.1 (y +0.06), (laid flat with `rotateX(-PI/2)`: the shield's flat top edge faces north toward the main wall and its pointed tip faces south toward the spawn); two gold tori at (0,0.215,-5) r 7.0 (tube .07) and r 6.05 (tube .05), emissive 1.1.
* **Golden banners** (`GoldBanners`, instanced cloth 1.7 x 4.2 swallow-tail with gentle vertex ripple, base `#f2b61f`, border/top `#fff0b0`, brightness varied by a sine; gold shield `#ffd96a` (1.28) + navy `#1c3a8c` (1.1) + star (0.88) on the lower part; iron crossbar + brass end balls). Wall banners `[x, y(top of cloth), z, rotY, scale]`: north (-12,8.2,-18) (-4.6,8.2,-18) (4.6,8.2,-18) (12,8.2,-18) rot 0 s1.15; west (-22,6.4,12.4) (-22,6.4,-15.4) rot PI/2 s1.0; east (22,6.4,-6.4) (22,6.4,-14.6) rot -PI/2 s1.0; south (-12,5.6,18.2) (12,5.6,18.2) rot PI s0.9. Free poles `[x,z,height]`: (-3.2,1.4,6.0) (3.2,1.4,6.0) (-2.6,15.0,5.4) (2.6,15.0,5.4): iron pole (r .07->.1) + banner hung at `y = h - 0.5`, z +0.15, scale 1.05 for the 6.0 poles else 1.0; collision r 0.3.
* **Fires** (`Fires`): braziers `BRAZIERS_F` (-9.4,-10.2) (9.4,-10.2) (-6.4,2.2) (6.4,2.2): stone base cyl .62->.7 h .28 + column cyl .2->.3 h .55 + iron lathe bowl (r up to .58 at y .76-1.14) + rim torus + 3 legs + glowing coals disc r .5 (`m.glow`); wall torches (11) `TORCHES_F [x,y(3.6/3.4),z,rotY]`: (-16,3.6,-18,0) (-8,3.6,-18,0) (8,3.6,-18,0) (16,3.6,-18,0) (-22,3.6,9,PI/2) (-22,3.6,-12.6,PI/2) (22,3.6,-2,-PI/2) (22,3.6,-11,-PI/2) (22,3.6,15.2,-PI/2) (-6.4,3.4,18.2,PI) (6.4,3.4,18.2,PI): iron bracket + cup lathe. **Flames** = 15 instances (4 braziers at y 1.04 scale 1.0 phase `i*1.7`; 11 torches at `(x + sin(rot)*0.5, y + 0.6, z + cos(rot)*0.5)` scale 0.42 phase `5 + i*0.93`) of two lathe flame shapes (profile `(0,0) (.17,.06) (.23,.22) (.17,.48) (.07,.76) (0,1)`, inner is 0.72 high) in basic unlit colours outer `#ff7a1c x2.3`, inner `#ffe27a x3.0` (not tone mapped, fog off). Flicker per frame: `fl = 1 + sin(13t+ph)*0.1 + sin(27t+2.1ph)*0.06`, `sway = sin(7t+1.3ph)*0.07`; outer scale `(s*(1.05-(fl-1)*0.8), s*fl*1.2, same)`, rotation `(sway*0.8, 0, sway)`; inner width x0.62 and height `s*fl*1.1`. Four point lights (one per brazier) at (x, 1.9, z), colour `#ff9440`, distance 13, decay 2, `intensity = 20 + sin(11t+2i)*3 + sin(23t+i)*2`; plus an additive floor glow quad 8x8 `#ff8a2a x1.3` opacity 0.45 at y 0.2. Brazier collision r 0.6. (The two Poly Haven fire pits at (-14.2,7.0) and (14.2,6.6) have static flames and collision r 0.85.)
* **Flower pots** (`FlowerPots`, `POTS_F [x,z,variant]`): (-4.4,16.6,0) (4.4,16.6,1) (-3.6,-16.6,2) (3.6,-16.6,0) (-16,1.4,1) (-16,-7,2) (9,4,0) (-9,2,1) (9.4,-9.4,2) (20.4,15.8,1) (-21,17,0) (-8,-16.6,1) (8,-16.6,2); terracotta lathe pot `#c9693a`, 4 leaf blobs `#3f9a2c`, 8 stalks with flower heads in palette 0 `['#ff5a7a','#ffd23a','#ffffff']`, 1 `['#c07bff','#ffffff','#ff9a3a']`, 2 `['#ffd23a','#ff5a7a','#ff9a3a']` with gold cores; instance rotY `i*1.9`, scale `1.15 + (i%3)*0.15`; collision r 0.42.

### 4.8 Mission station props (`FinalStations.tsx`)
**CastleGate (M17)**, group at (-22, 0, -2.4), rotY PI/2: arched stone frame (outer arch 9.4 wide x 5.2 straight + semicircle, with an inner arch hole 7.4 x 4.3, extruded 0.9, `#f2dfba`), wooden double door (arch 7.5x4.3 x0.3, `m.woodDark`), iron bands at y 1.0/2.7/4.4 (7.4 x 0.3 x 0.1) + centre seam (0.12 x 8.0), brass studs (r 0.075 every 0.78 m, skipping |x|<0.6) and 15 gold studs around the arch (r 0.09), gold keystone shield above (y 8.8), two flanking round turrets at x +-5.9 (cyl r 1.75->1.85 h 12, ring, clay cone roof r 2.55 h 5.2, brass ball, two iron slit windows each), stone steps (7.4x0.2x1.6 and 8.2x0.14x2.4). A warm additive glow quad 5.6x5.6 (`#ffc13a x1.4`, opacity `0.55 + sin(2.2t)*0.1`) at (0,3.3,0.56). **Golden padlock** (scale 1.9, at (0, 3.15 + sin(1.1t)*0.04, 0.74), rocking `z = sin(1.4t)*0.05*(1-open)`): rounded body 1.2x1.0x0.46 + plate, shackle torus (r 0.38 tube 0.1, half circle), dark keyhole. Gold material `#ffcf45`, emissive `#ff9a1a`, `emissiveIntensity = (0.5 + sin(2.2t)*0.12)*(1+open)`, metal .9. **Open animation**: `open` eases toward `missions[17] ? 1 : 0` with rate `1-exp(-3dt)` (initially already 1 if done); `shackle.y = 0.5 + open*0.26`, `shackle.rotation.y = open*2.2` (the shackle pops up and swings open).
**HedgeMaze (M18)**: hedge grid 4 x 5 cells of 2.4 m. Walls = one segment per grid edge (2.4 m long, scale `2.4/1.98 + 0.03`, y 0.12): horizontal edges on grid lines i = 0..5 (outer lines 0 and 5 are *tall* 1.2 m; interior lines 0.85 m) skipping the entrance edge (line 5, column 1) and any interior edge that is "open"; vertical edges on lines j = 0..4 likewise. **Open passages** (spanning tree, `[col,row,col,row]`): (1,4)-(1,3), (1,3)-(1,2), (1,2)-(2,2), (2,2)-(2,1), (2,1)-(2,0), (1,3)-(0,3), (0,3)-(0,4), (0,3)-(0,2), (0,2)-(0,1), (0,1)-(0,0), (0,1)-(1,1), (1,1)-(1,0), (2,2)-(3,2), (3,2)-(3,3), (3,3)-(3,4), (3,3)-(2,3), (2,3)-(2,4), (3,2)-(3,1), (3,1)-(3,0). The path from the entrance (col 1, row 4) to the goal (col 2, row 0) exists via (1,4)->(1,3)->(1,2)->(2,2)->(2,1)->(2,0). Hedge piece: rounded box 1.98 x h x 0.86 (r 0.3) `#2f9a3a` + 5 foliage blobs on top and 4 on the sides (`['#2f9a3a','#38a535','#4cbb3c','#2a8a38']`), `m.foliage`. Collision: 4 circles r 0.55 per segment. Entrance arch at (14.6, 0.1, -4.4): two stone pillars 0.75x3.7x0.75 at x +-1.35 with caps and gold balls, a stone half-torus arch (r 1.35, tube 0.26) at y 3.7, ivy clumps (icosahedra, greens) along the arch and pillars, small gold shield keystone above; collision circles r 0.45 at x 14.6 +-1.35. **Maze goal** (decor pedestal at (17.0,-15.2), collision r 0.7): stone cylinder r .46->.55 h .7 + brass cap + a floating, spinning gold star (`starShape`, extruded 0.12; `rotation.y = 1.2t`, `y = 1.55 + sin(1.8t)*0.1`).

### 4.9 Scenery tables and lighting
* Trees `TREES_F [x,z,s,kind]`: (-19.6,-15.2,1.3,round) (-10.6,-15.6,1.1,pine) (-19.8,6.2,1.2,pine) (-19.4,14.6,1.35,round) (-10.2,14.8,1.1,round) (15,14.8,1.2,pine) (7.2,15.2,1.0,round); collision r 0.45.
* Bushes `[x,z,s]`: (-15,-15.4,1.0) (-20.4,-10,.9) (-9.4,-9.2,.9) (-14.8,15.6,1.0) (-20.4,10.4,.9) (-9.8,6.0,.8) (11.6,15.6,.95) (6.6,11.2,.8) (16,11.2,.8) (20.4,-6,.8); collision r `0.5*s`.
* Flower patches (`Flowers`): (-17.2,-12.6) (-13,-10.2) (-12.4,8.4) (-17,10.6) (-16.4,13.2) (9.6,13.0) (13.2,12.0) (20.2,-2.2).
* Benches `{x,z,rotY}`: (-11.4,3.6,PI) (11.4,3.6,PI) (-10,-13.6,PI/2) (-14.4,12,0) (10.4,12.6,0); collision r 1.0.
* **Golden-hour lighting** (`src/game/SceneKit.tsx`, `Lighting`, `golden = ui.scene === 'final'`). Other scenes: fog `#c4def2` (near 120, far 400), directional sun at (22,32,14) intensity 2.6 colour `#fff0d2`, environment intensity 0.85. **Final scene**: fog `#f2d3a6` (120/400); directional sun at **(26, 22, 12)** (lower, more sideways) intensity **3.0** colour **`#ffb25e`**; environment (1k HDRI `kloofendal_48d_partly_cloudy_puresky`) intensity **0.7**; an extra `hemisphereLight(sky '#ffd9a8', ground '#b9803f', 0.55)`. Common to all: sky background = the 2k HDRI (`background="only"`, rotation `Euler(0, 2.2, 0)`; the same rotation for the 1k lighting HDRI); sun `castShadow`, shadow map 2048, shadow camera +-26 left/right/top/bottom, near 1, far 90, bias -0.0004, normalBias 0.05, radius 4. Post-processing (`PostFx`): N8AO (radius 1.6, distanceFalloff 1, intensity 1.6, medium, half-res) -> Bloom (intensity 0.9, luminanceThreshold 1, smoothing 0.2, mipmapBlur, radius 0.7) -> ACES Filmic tone mapping -> SMAA. Anything with `toneMapped:false` and colour/emissive > 1 blooms (flames, rings, neon, lantern glass).

### 4.10 GlitchNpc (`src/game/GlitchNpc.tsx`)
Cute-mischievous pixel creature hovering above the arena: a ball of cubes with cartoon eyes and a grin. Placement `(0, 0, -5)` with the body at local y **2.9** (+ hover). Controller `GlitchNpc` (03 §5.5): Glitch counts as beaten (mission 19 done) but stays in the arena until **stage 6 completes** (all of 17, 18, 19). The defeat plays on the stage-6 completion edge, once the panel closes: it shakes (~1 s, `glitchHit`), bursts into glowing pixel shards (`GlitchBurst`, `glitchPop`) and is gone, then one update hands off `defeatPlaying:false, celebrating:true` (`state/finale.ts`, in-memory) and the victory overlay (04 §8.6) starts. `defeatPlaying` is raised in the same store update as the completion; the portal, robot lines and fireworks wait for it. Visits after the win mount with Glitch already gone.
* **Cubes**: 36 surface cubes on a Fibonacci sphere (`y = 1 - i/35*2`, `r = sqrt(1-y^2)`, angle `i*PI*(3-sqrt5)`), radius factor `0.86 + rand*0.14` (r 1 unit), size `0.3 + rand*0.2`, colour group `[0,0,3,1,0,2,3,0,1,3,0,2][i%12]`; plus 10 core cubes (random in +-0.4, size 0.5, group 3 (odd) / 0 (even)); `rng(31337)`. Cube = `rbox(1,1,1,0.12,2)`, one `InstancedMesh` per group (4). Group materials (wild -> friendly): `#8a3ffc`->`#b9a2ff`, `#ff3dcb`->`#ffa8dc`, `#2fe6ff`->`#92f0ff`, `#5a22c8`->`#9a86ee`, emissive = own colour, intensity 0.55 (group 2: 1.25) -> 0.3, roughness 0.4, metalness 0.1.
* **Per-frame**: `t += dt`. Glitch event: when `t > nextGlitch` start a flicker lasting `0.12 + rand*0.14` s and schedule the next at `t + 2.0 + rand*3.2` (first at t = 2.5 s). A jitter "tick" fires every ~0.09 s. Yaw slowly follows the player (`yaw += shortestAngle*(1 - exp(-2.2 dt))`). Body y = `2.9 + sin(1.8t)*0.17 + tickJitter 0.06`; roll `sin(1.3t)*0.04`; while glitching: x shift random +-0.15, scale `(1 + rand*0.2, 0.85 + rand*0.1, 1)`. Cube jitter on each tick: 30% of cubes get a random offset (+-0.15 per axis) else 0, and a size jitter factor `1 +/- 0.17`; cube position `= base + off + (glitch slice shift)`, glitch slice: cubes whose `|base.y - sin(9t)*0.8| < 0.28` shift sideways by +-0.5 while glitching; cube scale `size*sj`. Material flash while glitching: emissive lerped to white by `0.7*flash`, `flash = sin(90t) > 0 ? 1 : 0.35`, intensity `+1.4*flash`.
* **Face**: eyes at (+-0.4, 0.2, 0.9): white ellipsoid (r 0.36, scale (1,1.12,0.78), slight emissive) with a dark pupil (`#120826`, r 0.19) and a white highlight; pupils drift toward the player (`clamp(dyaw*0.35, -0.1, 0.1) + sin(0.9t)*0.025`); blink every `2.4 + rand*3` s (eye scale Y -> 0.12 for 0.14 s). Eyebrows (boxes 0.46x0.085x0.1, `#1a0b33`) at y 0.66 / 0.78: wild = angry slant (-0.38 / +0.18 + wiggle), friendly = soft (+0.16 / -0.16, raised). **Grin** = 9 small cubes along a curve (`x = u*(0.5 + fr*0.08)`, `y = lerp(-0.36 + 0.2u^2 + 0.07u, -0.28 + 0.3u^2, fr)` -> a smile when friendly), colour `#1a0b33` -> `#8a1f55`; two white teeth (0.1 cubes) at y -0.3 -> -0.2. **Friendly extras**: blush cheeks (circles r 0.15 `#ff7fb0`, opacity `0.75*fr`) and a **party hat** (pink `#ff5fa8` / yellow `#ffd23a` / cyan `#38d9ff` stacked cones + gold ball) at (0.12, 1.05, 0) that pops in (`scale = fr * (1 + sin(min(1,fr)*9)*0.06*(1-fr))`) and sways.
* **Orbiting pixels**: 9 small cubes (size 0.1-0.17) orbiting at radius 1.55-2.1 on randomly tilted planes (`rng(4242)`, speed 0.5-1.1 alternating direction). They move in steps (angle snaps on every jitter tick). Colours `WILD[i%3] x2.0`; scale x1.6 while glitching; basic unlit material.
* **Floor glow**: additive 7.5x7.5 quad on the arena at y 0.26, colour `#a64bff` (x1.4), opacity `0.42 + sin(2t)*0.05`.
* Not collidable. Interactable `glitch` (4.6 m radius) opens M19. The M19 boss panel also shows Глич; the defeat sequence starts only when stage 6 completes (not on the first M19 win alone). The shake adds jitter, faster flicker and pulls the orbit pixels in (03 §5.5).

---

## 5. Minimap branches (`src/ui/Minimap.tsx`)
Common: 120 css px circle canvas (`SIZE = 120`, DPR <= 2) clipped to a circle, redrawn every 80 ms from `useUI.scene` and `runtime.player` (no React renders). Background radial gradient grass `#5fae48` -> `#3e8a3a`. World -> pixel: `mx(x) = c + (x - vx)*k`, `my(z) = c + (z - vz)*k` (north = -z at top), `k = (SIZE/2 - 3) / view.r`. Player arrow: gradient `#3db4ff` fill, white stroke 1.6, rotated by heading `atan2(sin h, -cos h)`. An "N" badge sits above the ring (background `#16305f`, border `#7cc4ff`). The frame: border 0.22em `#3ea6ff`, glow shadow, background `#10203f`. Dots are 4.2 px radius circles with 1.5 px `#10203f` stroke.

| scene | view `{cx, cz, r}` |
|---|---|
| scams | (0, 0, 25) |
| browsing | (0, -1, 26) |
| final | (0, 0, 25) |

**`drawScams`**: fair rectangle fill `#d9b27c` stroke `#8a6a4a` (2 px); path polylines `#efe0c4` (round caps/joins), line width `max(2, w*k*0.8)`; pads filled `#efe0c4` (radius `r*k`); red plaza wheel dot `#e8344f` r 2.5; round tents orange `#ff8a1f` circles r `tent.r*k*0.8` with `#10203f` stroke 1.2; booths `#ffb066` circles r 3.2; merchant tent rectangle `#c28bff` (TENT w x d); banner poles `#ff8a1f` 3x3 squares (those with |x| <= 22); station dots `#ff8a1f`, **gold `#ffc83d` when done**; lobby gate rect `#35d0c0` 12x4 at the south; exit portal rect `#dfe8f5` 4x12 at the east, alpha 1 if `isStageCleared(4, stagesCompleted)` else 0.5.
**`drawBrowsing`**: radial sea gradient (centre `#2fb6d6`, edge `#1569b8`) over the whole disc; island rounded rect fill `#f0d9a0` stroke `#f7fbff` 2.5 (`ctx.roundRect` with corner `ISLAND.r*k`); pier rect `#9a6a3c` (x +-1.7, from z -25.6 over `z0-z1+4`); boardwalk polylines `#b98650`; pads `#b98650`; compass dot `#dfe8f5` r 3.4 on the plaza; huts = 5x5 squares in their wall colour with `#10203f` stroke 1; station dots `#2a8fd8` (gold when done); lobby gate `#35d0c0`; exit portal `#ffc83d` (alpha 1 if `isStageCleared(5, stagesCompleted)` else 0.5).
**`drawFinal`**: outer walls rect `#8a7556` (court expanded 1.6 each side); court `#e4cfa4`; corner towers `#c4553a` circles r `3.3*k` at the four corners (+-22, -18 / 18.2); lawns `#6fae52`; carpet `#b02a38` (x +-1.4, from z 2.4 to south wall - 1.8); maze `#2f8f3a` filled rect with `#1f6a2a` stroke; arena disc `#9fb0d8` with gold `#ffc83d` stroke 2 and a 5-point gold star (outer 4.0 m, inner 1.8 m radius) on it; west gate rect `#7a5a34` (4x12 px) at (-22,-2.4); station dots `#ffc83d`, **green `#3ddc4a` when done**; lobby gate `#35d0c0` (12x4 at (0,17.6)); victory portal rect `#ffd24a` 4x12 at (21.2,7.4) drawn ONLY when `isStageCleared(6, stagesCompleted)`.

---

## 6. Spec drift / quirks to preserve or fix consciously
* **Browsing sea**: REFINE_SPEC 13 says "sea on one or two sides"; code surrounds the island on all sides (1800 m plane + SDF-based shoreline).
* **Final castle**: REFINE_SPEC 14 says "reuse castle builders"; the code has dedicated builders in `FinalWorld.tsx` (the lobby `Castle` is not reused). The final scene has no lamp posts.
* `ScamsScene` registers the PhBench default rotation (faces the world origin), so benches at the back face the plaza; Browsing/Final pass explicit `rotY`.
* The stage-4/5 "next stage" portal objects are built with `built:false`; their sign names the next stage ("Към: …") and shows number badge "5"/"6".

---

## 7. Rebuild checklist (in order)
1. Implement the shared geometry toolkit (`rbox/xf/boxUV/paint/paintFn/merge/rng/cached/Instanced`), `MaterialsProvider` (`useMats`), `clothMat`/`stripe`/`strut`, the radial-glow + hologram-gradient textures, `useOnTop`, `PrivacyStation` (ring + billboard sign + done check), `GateWall`, `Portal`, `UnlockBurst`, interaction system and the `World` contract (sections 0.1-0.5).
2. Implement the Poly Haven model layer: `MODELS` table, `useModel` (+ brighten), `Model`, `InstancedModel` (pivot centering), `PhLamp` (lit glass), `PhBench`, `PhDecor` (instancing + lantern glow spheres + static fire-pit flames), `PhPlanters`; then the `build()` helper with collision radii and the per-stage decor/planter tables (section 1.3), including lobby/academy tables (1.4).
3. Scams: `scamsLayout.ts` (FAIR, WALK, spawn, stations, ARCADE/SHOP/TENT, paths, pads, tents, booths, poles/strands, balloon spots, lamp/bench/banner/bush/tree tables, obstacle list, world clamp, forest + grass + far houses generators).
4. Scams visuals in this order: ground (dirt texture, paths, pads, fence) -> far houses/trees/forest/grass -> round tents -> decor booths -> string lights/bunting/poles -> balloons -> fortune wheel -> Ferris wheel -> ArcadeBooth (flashing pop-ups, neon, beacon) -> ShopBooth -> MerchantTent -> MerchantNpc (lathe coat, idle gesture cycle, proximity facing).
5. Scams logic: 3 `PrivacyStation`s, merchant interactable, robot lines/cycling, exit portal toasts, lobby gate, orange banner poles, lamps, benches.
6. Browsing: `browsingLayout.ts` (island SDF/height, pier clamp rule, stations, paths, pads, huts, palms, props, boats, buoys, obstacle list).
7. Browsing visuals: sea shader (4 sine waves + noise normals, island/rock distance, foam, haze) -> sand island mesh (SDF height + vertex colours + canvas texture) -> boardwalk + compass inlay -> rope fence -> rocks/far hills -> lighthouse (stripes, gallery, rotating additive beams, glow, compass emblem, keeper's house) -> gulls -> palms -> huts -> umbrellas/chairs -> buoys -> boats (bobbing, ropes) -> pier -> compass table (rose texture, spinning needle, halo) -> lifeguard tower (waving flag) -> lifeguard NPC (waves when near) -> newsstand "ВЕСТНИЦИ".
8. Browsing logic: 3 stations, lifeguard interactable, robot lines, exit portal (stage 6 badge), lobby gate, pier-aware `clamp`.
9. Final: `finalLayout.ts` (court, arena, gate, maze grid + open-edge list, stations, extra interactables, scenery tables, obstacle list, victory portal).
10. Final visuals: floor (slab, lawns, pads, arena, carpet) -> walls/towers/keep -> wall emblem + floor emblem -> golden banners -> braziers + torches + flicker + point lights -> castle gate with animated padlock -> hedge maze + entrance arch + goal star -> flower pots -> trees/bushes/flowers/planters/decor/benches -> GlitchNpc (cubes, face, glitch events, defeat shake + GlitchBurst).
11. Final logic: 3 stations + `glitch` and `castle-gate` interactables, robot lines (gendered), `finalMissionLock` toasts, robot lines in three phases, Glitch defeat on the stage-6 completion edge then the victory overlay, victory portal appears/plays burst after the celebration, court fireworks after the win, lobby gate.
12. Lighting: golden-hour branch in `Lighting` (fog, sun, environment intensity, hemisphere light) switched by `scene === 'final'`; shared post FX chain.
13. Minimap: add the `drawScams`, `drawBrowsing`, `drawFinal` branches and the three view settings (section 5).
14. Verify: spawn framing (signs clear of props), spacing (>= 8 m stations from spawn), collision (no props block paths), all Bulgarian strings verbatim, gendered pairs, completion visuals (gold rings + check, padlock opening, exit portal unlock burst, Глич defeat burst), and the toasts "Очаквай следващото приключение!", "Завърши трите мисии, за да отключиш портала!", "Порталът е отворен!".
