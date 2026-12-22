# Third-party licenses and credits

This is the single source of truth for the licenses of everything cyber-quest **ships** (the built `dist/`) or **publishes** (tracked repo files). At build time it is copied verbatim into `dist/third-party-licenses.txt`, followed by an auto-generated list of the npm packages actually bundled. The game links to that file from Settings ("Лицензи и благодарности").

- Audit date: 2026-12-20.
- The project's own license is not yet chosen; see [Owner action required](#owner-action-required).
- Check this document with `npm run licenses:check`.

## License table

| Asset | Source (URL) | License | Public use allowed | Commercial use allowed | Attribution required |
|---|---|---|---|---|---|
| Fluent Emoji (3D) icons: coin, gem_stone, gear, backpack, trophy, world_map, wrapped_gift, stopwatch, locked, shield, star, envelope, warning, check_mark_button, robot (`public/assets/icons/*.png`) | https://github.com/microsoft/fluentui-emoji | MIT, Copyright (c) Microsoft Corporation | Yes | Yes | Yes — MIT notice with copyright |
| Poly Haven texture `patterned_paving_02` (2k; diff / nor_gl / arm; `public/assets/textures/patterned_paving_02/`) — Dimitrios Savva | https://polyhaven.com/a/patterned_paving_02 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven texture `rectangular_paving` (1k; diff / nor_gl / arm; `public/assets/textures/rectangular_paving/`) — Dimitrios Savva | https://polyhaven.com/a/rectangular_paving | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven texture `castle_wall_varriation` (1k; diff / nor_gl / arm; `public/assets/textures/castle_wall_varriation/`) — Rob Tuytel | https://polyhaven.com/a/castle_wall_varriation | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven texture `leafy_grass` (1k; diff / nor_gl / arm; `public/assets/textures/leafy_grass/`) — Charlotte Baglioni | https://polyhaven.com/a/leafy_grass | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven texture `brown_planks_05` (1k; diff / nor_gl / arm; `public/assets/textures/brown_planks_05/`) — Rob Tuytel | https://polyhaven.com/a/brown_planks_05 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven texture `roof_slates_02` (1k; diff / nor_gl / arm; `public/assets/textures/roof_slates_02/`) — Rob Tuytel | https://polyhaven.com/a/roof_slates_02 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven HDRI `kloofendal_48d_partly_cloudy_puresky` (`kloofendal_48d_partly_cloudy_puresky_1k.hdr`, `kloofendal_48d_partly_cloudy_puresky_2k.jpg`; `public/assets/hdri/`) — Greg Zaal, Jarod Guest | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `fern_02` (`public/assets/models/polyhaven/fern_02.glb`, optimized) — Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/fern_02 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `flower_empodium` (`public/assets/models/polyhaven/flower_empodium.glb`, optimized) — Jenelle van Heerden, Rico Cilliers | https://polyhaven.com/a/flower_empodium | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `flower_gazania` (`public/assets/models/polyhaven/flower_gazania.glb`, optimized) — James Ray Cock, Jenelle van Heerden | https://polyhaven.com/a/flower_gazania | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `flower_ursinia` (`public/assets/models/polyhaven/flower_ursinia.glb`, optimized) — Jenelle van Heerden, Rico Cilliers | https://polyhaven.com/a/flower_ursinia | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `painted_wooden_bench` (`public/assets/models/polyhaven/painted_wooden_bench.glb`, optimized) — Kirill Sannikov | https://polyhaven.com/a/painted_wooden_bench | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `planter_box_01` (`public/assets/models/polyhaven/planter_box_01.glb`, optimized) — James Ray Cock | https://polyhaven.com/a/planter_box_01 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `planter_pot_clay` (`public/assets/models/polyhaven/planter_pot_clay.glb`, optimized) — Amal Kumar | https://polyhaven.com/a/planter_pot_clay | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `potted_plant_02` (`public/assets/models/polyhaven/potted_plant_02.glb`, optimized) — Rico Cilliers | https://polyhaven.com/a/potted_plant_02 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `rock_moss_set_01` (`public/assets/models/polyhaven/rock_moss_set_01.glb`, optimized) — Kless Gyzen | https://polyhaven.com/a/rock_moss_set_01 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `rock_moss_set_02` (`public/assets/models/polyhaven/rock_moss_set_02.glb`, optimized) — Kless Gyzen | https://polyhaven.com/a/rock_moss_set_02 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `sand_rocks_small_01` (`public/assets/models/polyhaven/sand_rocks_small_01.glb`, optimized) — Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/sand_rocks_small_01 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `stone_fire_pit` (`public/assets/models/polyhaven/stone_fire_pit.glb`, optimized) — Sebastian Platen | https://polyhaven.com/a/stone_fire_pit | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `street_lamp_01` (`public/assets/models/polyhaven/street_lamp_01.glb`, optimized) — Josh Dean | https://polyhaven.com/a/street_lamp_01 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `treasure_chest` (`public/assets/models/polyhaven/treasure_chest.glb`, optimized) — Rico Cilliers | https://polyhaven.com/a/treasure_chest | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `wine_barrel_01` (`public/assets/models/polyhaven/wine_barrel_01.glb`, optimized) — James Ray Cock | https://polyhaven.com/a/wine_barrel_01 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `wooden_crate_01` (`public/assets/models/polyhaven/wooden_crate_01.glb`, optimized) — James Ray Cock | https://polyhaven.com/a/wooden_crate_01 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `wooden_crate_02` (`public/assets/models/polyhaven/wooden_crate_02.glb`, optimized) — James Ray Cock, Jurita Burger | https://polyhaven.com/a/wooden_crate_02 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| Poly Haven model `wooden_lantern_01` (`public/assets/models/polyhaven/wooden_lantern_01.glb`, optimized) — James Ray Cock | https://polyhaven.com/a/wooden_lantern_01 | CC0 1.0 | Yes | Yes | No (credit appreciated) |
| KayKit Character Pack: Adventures 1.0 — `Rogue_Hooded` (`public/assets/models/characters/Rogue_Hooded.glb`; created/distributed by Kay Lousberg; green cloak recoloured in code) | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 | CC0 1.0 | Yes | Yes | No (credit appreciated, not mandatory) |
| Nunito font, `@fontsource/nunito` 5.3.1 (latin and cyrillic, 700/800/900; 12 woff/woff2 files in `dist/assets`) | https://github.com/googlefonts/nunito | SIL OFL 1.1 (no Reserved Font Name declared) | Yes | Yes (not sold by itself) | Yes — OFL text and copyright must accompany the font |
| In-game music: original Web Audio code, `src/audio/music.ts` | – (authored for this project) | – (project license not chosen) | Yes | Yes | No |
| Sound effects: `zzfx` 1.4.0 (synthesised at runtime, no audio files) | https://github.com/KilledByAPixel/ZzFX | MIT, Copyright (c) 2019 Frank Force | Yes | Yes | Yes — MIT notice |
| Game screenshots and footage (Showcase mode) | – (original) | – | Yes | Yes | No |
| Game text and spec: written with AI assistance (`REFINE_SPEC.md`) | – | No third-party license | Yes | Yes | No |
| Source code under `src/` | – (authored for this project; no copied snippets found) | – (project license not chosen) | Yes | Yes | No |

All 54 files in `public/assets/**` are listed above. Code loads assets only from `/assets/...`; there are no external asset fetches (no drei `preset` environment, no Draco decoder, every drei `<Text>` uses a local font).

## npm dependencies

Versions are those installed at the audit date (`package-lock.json`). The shipped file lists the packages in the build's output chunks with full license texts.

| Package | Version | License | Copyright | Runtime/dev | In built bundle |
|---|---|---|---|---|---|
| react | 19.3.1 | MIT | Meta Platforms, Inc. | runtime | yes |
| react-dom | 19.3.1 | MIT | Meta Platforms, Inc. | runtime | yes |
| scheduler | 0.28.0 | MIT | Meta Platforms, Inc. | runtime | yes |
| zustand | 5.1.0 | MIT | Paul Henschel | runtime | yes |
| three | 0.187.0 | MIT | mrdoob / three.js authors | runtime | yes |
| @react-three/fiber | 9.8.2 | MIT (no LICENSE file in package) | Paul Henschel | runtime | yes |
| @react-three/drei | 10.7.9 | MIT | Copyright (c) 2020 react-spring | runtime | yes |
| @react-three/postprocessing | 3.2.2 | MIT | Copyright (c) 2020 react-spring | runtime | yes |
| postprocessing | 6.39.6 | Zlib | Raoul van Rüschen (2015) | runtime | yes |
| n8ao | 2.1.1 | ISC per package.json; LICENSE file is CC0 1.0 (conflict, both permissive) | no copyright holder stated | runtime (transitive) | yes |
| three-stdlib | 2.36.1 | MIT | Copyright (c) 2021-2023 Poimandres | runtime (transitive) | yes |
| troika-three-text / troika-three-utils | 0.52.5 | MIT | Copyright (c) 2019 ProtectWise; Copyright (c) 2021 Jason Johnston | runtime (transitive) | yes |
| troika-worker-utils | 0.52.0 | MIT | Copyright (c) 2019 ProtectWise; Copyright (c) 2021 Jason Johnston | runtime (transitive) | yes |
| bidi-js | 1.1.0 | MIT | Jason Johnston | runtime (transitive) | yes |
| webgl-sdf-generator | 1.1.1 | MIT | Jason Johnston | runtime (transitive) | yes |
| its-fine | 2.1.1 | MIT | Copyright (c) 2022-2025 Poimandres | runtime (transitive) | yes |
| @monogrid/gainmap-js | 3.7.5 | MIT | Copyright (c) 2023 MONOGRID | runtime (transitive) | yes |
| fflate | 0.6.11 | MIT | Arjun Barrett (see package LICENSE) | runtime (transitive) | yes |
| react-use-measure | 2.1.7 | MIT | Copyright (c) 2019-2025 Poimandres | runtime (transitive) | yes |
| use-sync-external-store | 1.7.0 | MIT | Meta Platforms, Inc. and affiliates | runtime (transitive) | yes |
| suspend-react | 0.1.3 | MIT | Paul Henschel | runtime (transitive) | yes |
| zzfx | 1.4.0 | MIT | Copyright (c) 2019 Frank Force | runtime | yes |
| @fontsource/nunito | 5.3.1 | OFL-1.1 | Copyright 2014 The Nunito Project Authors | runtime (font files) | yes |
| webgl-constants | 1.1.1 | MIT (LICENSE file; no license field) | Copyright (c) 2019 Tim van Scherpenzeel | runtime (transitive) | no (tree-shaken out) |
| vite, @vitejs/plugin-react, tailwindcss, @tailwindcss/vite, @types/* | see package.json | MIT | various | dev | no |
| typescript | see package.json | Apache-2.0 | various | dev | no |
| @gltf-transform/*, meshoptimizer | see package.json | MIT | various | dev (asset scripts only) | no |
| sharp | see package.json | Apache-2.0 | various | dev (asset scripts only) | no |

The full dependency tree (about 280 packages) has these license counts: MIT 242, ISC 13, Apache-2.0 11, BlueOak 6, BSD-3-Clause 3, MPL-2.0 2, 0BSD 1, BSD-2-Clause 1, OFL-1.1 1, LGPL 1, Zlib 1, missing 1 (`webgl-constants`, see above). `@react-three/fiber` ships no LICENSE file; its package metadata says MIT, author Paul Henschel.

### Copyleft packages (flagged)

| Package | License | How it is reached | Status |
|---|---|---|---|
| @img/sharp-libvips-* | LGPL-3.0-or-later | via `sharp`, used only by `npm run assets:optimize` | build-only, not in dist |
| @img/sharp-wasm32, @img/sharp-win32-* | includes LGPL-3.0 parts | via `sharp` | build-only, not in dist |
| lightningcss, lightningcss-* | MPL-2.0 | via vite and @tailwindcss/node | build-only, not in dist |

The build fails if a bundled package has a copyleft license (`scripts/third-party-licenses-plugin.ts`).

## Trademark review

- No real brand names, logos, card BINs or trade dress were found in `src/` (including `siteCards.tsx`, `realCards.tsx`, `src/data/` and the mission CSS).
- The names in use are fictional: "Гейм Шоп", game-shop.bg, superigri.bg, burzkurier-bg.top and *.xyz scam domains.
- Residual risk: some fictional domains may be real registrations. They are left unchanged.
- Suggestion for the owner: RFC 2606 `.example` / `.test` domains would be safe, but they would weaken the lesson of spotting suspicious TLDs.

## Removed media

Removed in this change because their license or origin cannot be confirmed (files remain in git history):

- `docs/promo/cyber-quest-promo-1080p60.mp4`, `docs/promo/cyber-quest-promo.srt`, `docs/promo/cyber-quest-presentation.pdf`.
- `reference/academy.png`, `reference/hub_alt.png`, `reference/mission3_npc.png`: carry OpenAI C2PA manifests (ChatGPT / gpt-image, `trainedAlgorithmicMedia`), so they are provably AI-generated, not original work.
- `reference/lobby.png`: no metadata, origin unprovable.
- `src/data/modelCredits.ts`: dead, divergent copy of the model credits (replaced by this document).

None of these was served by the game or imported by code.

## Items whose license cannot be confirmed

| Item | Why unconfirmed | Action (replaced / removed / needs owner input) |
|---|---|---|
| `docs/promo` mp4 voiceover | The TTS service is untraceable; no tags in the file | removed; needs owner input to restore |
| `docs/promo` mp4 background music | Source untraceable | removed; needs owner input to restore |
| `docs/promo` SRT | Author or generator untraceable; contains unsourced statistics | removed |
| PDF: blue robot mascot | 2D mascot not in the repo, origin untraceable | removed; needs owner input |
| PDF: embedded `.SFNS-Regular` (Apple San Francisco) font | Licensed for Apple platforms only, cannot be redistributed | removed; re-export with Nunito or another OFL/CC0 font |
| PDF as a whole | Contains the items above | removed |
| `reference/lobby.png` | No metadata, origin unprovable | removed |
| `reference/{academy,hub_alt,mission3_npc}.png` | OpenAI C2PA manifests: AI-generated, not original | removed |
| QR code (in the PDF and mp4) | Encodes the project URL, which is not copyrightable; the generator is unknown and the file went with the removed media | removed |
| "Built with Worca" credit | Existed only in the mp4 | removed with the mp4; can be re-added when the promo is restored |
| Fictional domains that might be real registrations | See Trademark review | needs owner input |

## Owner action required

1. Choose a LICENSE for the game. None has been added.
2. Decide whether to purge the removed media from git history (not done here).
3. Supply provenance (TTS service and plan, music source and license, mascot source) if the promo is to be restored.
4. Fact-check the narration statistics if the narration is restored.

## License texts (verbatim)

### MIT — Microsoft Fluent Emoji

MIT License

Copyright (c) Microsoft Corporation.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### MIT — ZzFX

MIT License

Copyright (c) 2019 Frank Force

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### SIL OFL 1.1 — Nunito (`@fontsource/nunito`)

Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito) Nunito-Italic[wght].ttf: Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.

### CC0 1.0 — Poly Haven and KayKit

Poly Haven assets and the KayKit Character Pack are released under CC0 1.0 Universal (public domain dedication): https://creativecommons.org/publicdomain/zero/1.0/ . Poly Haven: https://polyhaven.com/license . KayKit (Kay Lousberg): https://kaylousberg.com/ .

### Other bundled npm packages

The notices of all other bundled npm packages are appended automatically at build time in `dist/third-party-licenses.txt`.
