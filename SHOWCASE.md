# Showcase mode (promo video)

Showcase mode is a scripted, deterministic autopilot tour through the real game, made for automated promo-video
capture. It is off unless the URL asks for it; without the parameter the game behaves exactly as before.

- Every stage, lobby portal, stage exit portal, the final victory portal, every station and the M4 notice board
  (normally gated by scrolls) are open. Each mission's own flow is unchanged.
- The hero walks through the game's own movement (the virtual joystick path): real animation, collisions and step
  sounds. Nothing is teleported during a walk.
- Answers are picked visibly: the button gets a highlight ring (`.sc-pick`), a short pause, then the click.
- Two mistake beats show a wrong answer on purpose: the wrong button gets a red ring (`.sc-pick-wrong`), a short
  pause, then the click, and the game's own red ✖ feedback stays on screen to be read. The mission is then closed and
  reopened, so the mistake is never scored and the main mission still ends with 3 stars.
- No captions or overlays are added; all in-game text stays Bulgarian.

## URL parameters

| Parameter | Values | Default | Meaning |
|---|---|---|---|
| `showcase` | `1` or `true` | off | Turns showcase mode on. Anything else (missing, `0`, `false`) is normal play. |
| `step` | index (`0`–`18`) or name | `0` | Start the tour at that step. An unknown value records a warning and starts at `0`. |
| `autoplay` | `0` / `false` | on | `autoplay=0` parks on the start step without playing (for capture scripts). |
| `seed` | integer | `1` | Seed for the game's random shuffles, so every take looks the same. |

Examples:

- Full tour: `http://localhost:5173/?showcase=1`
- Park on the scams mission: `http://localhost:5173/?showcase=1&step=mission-scams&autoplay=0`

## Steps

"Start state" is what `goto` lands on (the screenshot moment). "Plays" is what runs from that step to the next one.
Seconds are measured run times at the default pace on a desktop GPU (Chrome, Apple M3 Pro).

| # | Name | Start state (screenshot moment) | Plays | ~s |
|---|---|---|---|---|
| 0 | `start` | Start screen over the lobby, no hero chosen | Picks "Момиче", pink hoodie, purple shoes, presses "Започни!" | 4 |
| 1 | `lobby` | Lobby at spawn, demo hero, all 6 portals open | Walks into the (normally locked) stage-2 portal, fade to Messages | 5 |
| 2 | `messages` | Messages scene at spawn | Walks to the mailbox, M5 opens, selects a fake mail, red ring on "Отвори 📖", clicks it | 8 |
| 3 | `phishing-mistake` | M5 with the fake mail opened by mistake: red "✖ Опа! Това беше измама. Не отваряй такива съобщения." and the robot's explanation | Holds the feedback about 3.6 s, closes and reopens M5 (fresh inbox, nothing scored) | 5 |
| 4 | `mission-phishing` | M5 "Пощенската кутия" open, inbox visible | 6 mails: select, pick the correct answer, hold the feedback, advance | 24 |
| 5 | `phishing-complete` | M5 "Браво!" result (3 stars, +100 XP, +25, +1 gem) | Result, stage-2 celebration, panel closes | 8 |
| 6 | `portal-privacy` | Messages, panel closed, HUD shows the stage badge «Ниво 2» and rank 5 | Holds on the HUD, walks into the exit portal, fade to Privacy | 11 |
| 7 | `privacy` | Privacy scene at spawn | Walks to the chest, M7 opens | 4 |
| 8 | `mission-privacy` | M7 "Кое е лично?" open, first card | 10 cards, correct pick and "Напред" each | 31 |
| 9 | `privacy-complete` | M7 result | Result, stage-3 celebration, panel closes | 8 |
| 10 | `portal-scams` | Privacy, panel closed, HUD updated | Holds, walks into the exit portal, fade to Scams | 9 |
| 11 | `scams` | Scams scene at spawn | Walks to the merchant, M12 opens, red ring on the wrong answer to the first offer, clicks it | 6 |
| 12 | `scams-mistake` | M12 first offer answered wrong: red ✖ feedback (for the password offer "Опа! С паролата непознатият взима целия ти акаунт…") and the robot's tip | Holds the feedback about 3.6 s, closes and reopens M12 (fresh offers, nothing scored) | 5 |
| 13 | `mission-scams` | M12 "Търговецът" open, first offer | 4 offers | 13 |
| 14 | `scams-complete` | M12 result | Result, stage-4 celebration, panel closes, HUD hold, fade to the final scene | 15 |
| 15 | `final` | Final scene at spawn | Walks to Glitch, M19 opens | 4 |
| 16 | `mission-final` | M19 boss fight open, first attack | 6 attacks, "Победа! ➜", "Към наградите" | 19 |
| 17 | `final-complete` | M19 result (rank 6) | Glitch's 3D defeat, the victory overlay, «Вземи сертификата», picks the nickname `СинДракон77` | 9 |
| 18 | `certificate` | Certificate with the nickname, 6 medals and the XP | Holds about 6 s, then status `done` | 6 |

The M12 offers are shuffled, and other game code also draws from the seeded random numbers while frames run, so which
offer comes first can differ between takes. The mistake is always made on the first offer shown, and every wrong
M12 answer shows the red ✖ feedback.

The whole tour lasts a little over 3 minutes (measured before the mistake beats: 178 s from the first click to
`done`; the two beats add about 18 s). All delays live in the `PACE` object in `src/showcase/dom.ts`; it is the
only place to tune the length.

The progress moment: the demo profile has every mission done except M5, M7, M12 and M19, starting at rank 4. Each
featured mission completes its stage, so the real result screen, the stage celebration and the HUD XP / coins / rank
change appear (the stage badge shows the world's stage, «Ниво N»). Rank 4 → 5 after M5, and → 6 after M19.

## Control API

`window.__showcase` (present only in showcase mode):

| Member | Meaning |
|---|---|
| `steps` | The step names, in order. |
| `goto(n \| name)` | Lands on the step's start state; resolves with the state once it is on screen. Keeps playing if it was playing. Rejects with `showcase: unknown step "<ref>"` for an unknown step (nothing changes), and with an `AbortError` when a newer `goto` supersedes it. |
| `play()` | Runs from the current step to the end; resumes when paused. |
| `pause()` | Halts at the next await point and releases the joystick (status `paused`). |
| `next()` | `goto(index + 1)`; at the last step it resolves with the state unchanged. |
| `state()` | A copy of `{ index, name, status, playing, warnings, error }`. |
| `debug.player()` | The hero's `{ x, z }` (for capture checks). |

Status values: `booting`, `preparing`, `ready`, `running`, `paused`, `done`, `error`. A step that fails sets
`error` to `"<step>: <message>"`; `goto` still works afterwards. A walk that cannot reach its target in 25 s records
`approach-timeout:<target>` in `warnings` and the tour continues with the game's own action (open the mission or
switch the scene).

DOM attributes on `<html>`, updated on every change:

- `data-showcase-step="<name>"`: set when that step's start state is on screen.
- `data-showcase-status="<status>"`
- `data-showcase-index="<n>"`

## Capture recipe

Screenshots of single steps:

```js
await page.goto('http://localhost:5173/?showcase=1&autoplay=0')
await page.waitForSelector('html[data-showcase-status="ready"]', { state: 'attached' })
await page.evaluate(() => window.__showcase.goto('mission-scams'))
await page.waitForSelector('html[data-showcase-step="mission-scams"][data-showcase-status="ready"]', { state: 'attached' })
await page.screenshot({ path: 'mission-scams.png' })
```

The full video: open `?showcase=1`, start recording, and stop when `html[data-showcase-status="done"]` appears.

**Audio:** browsers only unlock audio after a trusted input, and the autopilot's clicks are not trusted. Send one real
key press first, for example `await page.keyboard.press('Shift')`. Never press Esc or X: they close missions.

## Save data

The player's real save data is never read or written in showcase mode. Before any game code runs, `localStorage` is
replaced by an in-memory storage, so the demo profile is fresh on every load and disappears when the page closes. If
the browser does not allow that swap, showcase mode turns itself off (a console warning says so) and the game runs
normally.

## Checks

- `npm test`: unit tests of the pure logic (parameters, storage isolation, RNG, steering, gates, demo seed, step table).
- `node tools/showcase-check.mjs [baseUrl] [outDir] [--full]` against `npm run dev`: normal mode is unchanged, every
  step is reachable by name and by index (screenshots go to `outDir`), real save data stays byte-identical, and with
  `--full` the whole tour runs to `done` with no warnings. Its launch flags are the swiftshader ones from
  `tools/shot.mjs`. Software WebGL can run at about 2 fps, and the tour's walks and waits scale with the frame rate,
  so `--full` may take around 20 minutes there; the timeout is 30 minutes. It uses the bundled Playwright Chromium, or the installed
  Google Chrome when that build is not downloaded.
