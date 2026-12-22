# 05a — Missions 1–10 (stages 1, 2, 3 + bonus mission 10)

Rebuild-grade description of the ten mission panels of **Cyber Quest** (Bulgarian UI, kids 7–10). Sources: `src/ui/missions/Mission1.tsx … Mission10.tsx`, `Scammer.tsx`, `Gamer.tsx`, `realCards.tsx`, shared bits in `shared.tsx`, `MissionHost.tsx`, styles in `missions.css`. Stage/mission map lives in `src/state/progress.ts`; stations live in `src/data/academyLayout.ts`, `messagesLayout.ts`, `privacyLayout.ts`.

Conventions: `готов / готова` pairs = text produced by `g(masculine, feminine)` (`src/state/profile.ts`; boy or "no choice yet" → first form, girl → second). Quoted strings are verbatim. "Perfect" = the condition that earns the +1 gem on the *first* completion.

> Numbering: missions are shown to the kid **per stage** (REFINE_SPEC §3). Stage 1 = Мисия 1–3 + M10 as "Мисия 4"; stage 2 = M4/M5/M6 shown as Мисия 1/2/3; stage 3 = M7/M8/M9 shown as Мисия 1/2/3. The panel titles use the per-stage number; the 3D station signs/labels in `messagesLayout.ts` / `privacyLayout.ts` and the scene robot hints must use the same numbers.

---

## 1. Shared mission framework (needed by every mission)

### 1.1 Host and panel (`MissionHost.tsx`)
- `useUI.activeMission: MissionId | null` (1..19). `openMission(id)` sets it, `closeMission()` clears it. `isInputBlocked()` (world input) is true while a mission is open.
- `MissionHost` renders nothing when `activeMission === null`; otherwise `<div class="mx-backdrop"><Panel key={id} id/></div>`.
- `Panel` has local state `result: MissionResult | null` and `cert`. It renders `<Body onFinish/>` until the mission calls `onFinish(perfect: boolean)`, then `<ResultScreen>`.
- `onFinish(perfect)`: `stage = stageOfMission(id)`; `stageWasDone = stagesCompleted.includes(stage)`; `first = progress.completeMission(id, perfect)` (rewards only if the mission was not completed before: +100 XP, +25 coins, +1 gem if `perfect`; marks stage completed / unlocks next stage when all missions of the stage are done); `allDone = first && !stageWasDone && every mission of the stage is done`; result = `{perfect, first, allDone, stage}`.
- Stage map: stage 1 → [1,2,3,10], stage 2 → [4,5,6], stage 3 → [7,8,9].
- Keys handled by the host: **Esc or X** closes the open mission (no reward, progress inside the mission is lost). Dev-only (`import.meta.env.DEV`): Shift+1…9 / Shift+0 open missions 1–10, Alt+1…9 open missions 11–19.
- Audio: `watchMissionFeedback(root)` (`src/audio/missionFeedback.ts`) runs a MutationObserver on `.mx-root`; whenever an element gains a class from GOOD = `mx-fb-good, mx-ans-correct, mx-dot-ok` it plays sfx `correct`, from BAD = `mx-fb-bad, mx-fb-half, mx-ans-wrong, mx-dot-bad` it plays `wrong` (BAD wins in one batch, throttled to one sound per 350 ms). Missions therefore get sounds just by using these classes. Music ducks to ~50 % under panels (audio spec).

### 1.2 Layout / theme (`missions.css`)
- `.mx-backdrop`: `position:absolute; inset:0; z-index:20` (above canvas and HUD), centered grid, padding `2vh 3vw`, background `radial-gradient(ellipse at center, rgba(8,18,48,.55), rgba(4,10,30,.8))`, `backdrop-filter: blur(2px)`, font Nunito weight 800, white text, fade-in 0.2 s.
- `.mx-root` (the panel): `font-size: clamp(11px, min(1.1vw,1.8vh), 18px)` (all sizes in `em`), `width: min(900px, 94vw)`, `max-height: 94vh`, scrollable, radius 1.6em, padding `1.1em 1.5em 1.4em`, background `linear-gradient(180deg, rgba(30,52,104,.97), rgba(14,26,60,.98))`, border `.18em rgba(120,190,255,.65)`, blue glow shadow, pop-in animation 0.32 s, `user-select:none`. `role="dialog" aria-modal="true"`.
- Under 720 px width: two-column grids collapse to one column. `prefers-reduced-motion`: animations ≈ 0 s and confetti hidden.
- Palette: title gold `#ffd75a`, subtitle `#cfe3ff`, button gradients red `#f2615c→#c4202a`, blue `#4b9bff→#1f55c9`, green `#4fd35f→#228a34`, gold `#ffd75a→#f0961c`, small/secondary `#4b6cb0→#2a417c`, disabled `#5b6785→#3b4562`. Feedback banners: good = green tint border `#5fe27a` text `#c9ffd5`; bad = red border `#ff7b7b` text `#ffd3d3`; half = amber border `#ffcf5a` text `#ffe9b0`. Light "paper" cards (phone, mail, profile, reader): background `#f4f7ff`/`#fff`, text `#14264f`, border `#8fc3ff`.
- Icons: `/assets/icons/<name>.png` (Fluent 3D emoji): `locked, shield, envelope, warning, world_map, stopwatch, robot, star, coin, gem_stone, trophy`.

### 1.3 Shared components (`shared.tsx`)
| Component | Contract |
|---|---|
| `MissionProps` | `{ onFinish(perfect: boolean) }` |
| `useKeys(handler)` | window `keydown`; ignores `e.repeat` and any Shift/Ctrl/Meta/Alt combination; handler always sees latest state. Key codes use `e.code` (`Digit1`, `Numpad1`, `KeyA`, `Enter`, `Backspace`). |
| `MissionHeader({img,title,sub,extra})` | icon (2.9em, blue glow) + title (1.55em, gold, 900) + subtitle + optional `extra` node (timer / found counter) + red round close button "✕" (aria-label "Затвори") calling `closeMission`. |
| `Dots({total,current,results})` | row of 1.05em dots, aria-label `Въпрос {min(current+1,total)} от {total}`. Dot state: `results[i]===true` green `mx-dot-ok` (#3fc656), `false` red `mx-dot-bad` (#e5454c), else the `current` dot is gold `mx-dot-now` (scaled 1.25), else neutral. |
| `RobotTip({children})` | robot icon (4.2em, bobbing) + white speech bubble (text `#14264f`, tail on the left). |
| `AnswerButton({color,badge,badgeColor,big,state,disabled,onClick,children,hint})` | pill button, colors `red/blue/green`; optional round badge (letter/number) with `badgeColor`; `big` = centered, 1.5em font; `state`: `idle`, `correct` (white outline, green glow, pulse ×2, "✔" at the right), `wrong` (dashed outline + shake 0.4 s), `dim` (opacity .4). `hint` = small key hint at the right shown only in `idle` state. `showcasePick` / `showcaseWrong` = markers for the showcase autopilot, rendered as `data-showcase-pick` / `data-showcase-wrong` only in showcase mode (01 §8.4). |
| `.mx-feedback` + `mx-fb-good/bad/half` | banner under the answers. |
| `Confetti({big})` | 46 (130 if big) falling bits, colors `#ff5a5a #ffd75a #4fd35f #4b9bff #b777ff #ff9a3c`, random left/delay/duration (2.6–5 s)/rotation. |
| `ResultScreen` | see 1.4. |
| `MissionFailed({lesson,tip,onRetry})` | Fail screen for timed missions (M3, M17), shown inside the panel under the header when a timer reaches 0 unanswered: title **"⏰ Времето изтече!"** (red-pink, 2.4em), the timed-out question's lesson text, **"Не се тревожи — опитай пак!"** (green), a `RobotTip` with the tip, and buttons **"Опитай пак"** (primary; Enter) and **"Затвори"** (small; `closeMission`). Plays `wrong` once on mount. No rewards; `onFinish`/`completeMission` is never called. CSS `.mx-fail*`. |

Common answer-flow pattern (M1, M3, M4, M5, M6, M7, M10 scenarios): answers lock after the first pick; feedback banner + robot tip + a green "Напред ➜" button (last one "Готово!") appear; **Enter** = next. Progress dots fill with the result of each question.

### 1.4 Result screen (`ResultScreen`, shown after `onFinish`)
- Normal view: title "Браво!" (2.6em gold); 3 star icons (perfect → 3 lit, else 2 lit + 1 greyed `mx-star-off`; staggered spin-in 0.15 s apart); confetti if perfect.
- If `first`: reward chips (pop-in, 0.12 s apart): `XP +100 XP`, `🪙 +25`, and if perfect `💎 +1`. If not perfect and first: note "Без грешки ще получиш и скъпоценен камък!". If not `first`: note "Вече си я {завършил / завършила} — само за упражнение!" (`g`).
- Button "Продължи" (autofocus, Enter also triggers). If the player has completed stage 6 and `onCertificate` exists (only for mission 19) a gold "🏆 Сертификат" button appears.
- Coin sfx 250 ms after the screen appears when `first`.
- Press "Продължи": if `allDone` and not yet celebrating → celebration view + sfx `fanfare`; otherwise `closeMission()`.
- Stage celebration (trophy icon bobbing, title gold 2.2em, subtitle green `#b8ffc6` 1.7em, gold "Продължи" button): stage 1 "Завърши Академията на паролите!" / "Етап 2 е отключен!"; stage 2 "Завърши Света на съобщенията!" / "Етап 3 е отключен!"; stage 3 "Завърши Света на личните данни!" / "Етап 4 е отключен!".
- Stage 1 note: M10 was added after release; players who already had stage 1 completed get no celebration (`stageWasDone`).

---

## 2. Where each mission opens in the world

All stations use `useInteractable({radius: 3.1})` → the player must be within 3.1 m of the station point; the HUD shows the label and the **E** key triggers `onInteract` (`src/game/interaction.ts`). Completed stations glow gold and dimmed (×0.45). NPC alternates are extra interactables opening the same mission.

| Mission | Scene | Station point (x, z) | Ring R | Color | Station label / sign | Other entry points |
|---|---|---|---|---|---|---|
| 1 | academy | (-10.8, -9.0) | 1.7 (collision) | `#2f8cff` padlock | "Мисия 1: Слабата парола" | — |
| 2 | academy | (-4.2, -4.0) | | `#2fe27a` shield | "Мисия 2: Създай защита" | — |
| 3 | academy | (4.2, -4.0) | | `#ff9a2b` envelope | "Мисия 3: Тайната на акаунта" | Hooded scammer NPC at (8.8, -1.2), radius 2.6, label "Непознат в качулка", also `openMission(3)` |
| 10 | academy | (10.8, -9.0) | | `#7c5cff` phone | "Мисия 4: Двойна защита" (num 4) | — |
| 4 | messages | (-7.0, -2.0) | 1.25 | `#a855f7` | "Мисия 1: Измамното съобщение" (sign: "Мисия 1" / "Открий измамното съобщение", signY 3.3) | Gated: see below |
| 5 | messages | (11.6, -5.5) (big mailbox in front of the post office at (16.2,-5.5)) | 1.55 | `#5a8bff` | "Мисия 2: Пощенската кутия" (sign "Мисия 2", signY 4.6) | — |
| 6 | messages | (-14.3, -9.5) | 1.3 | `#d05bff` | "Мисия 3: Непознат в чата" (sign "Мисия 3", signY 6.0) | "Геймър" NPC at (-14.9,-7.3), radius 2.4, label "Геймър" |
| 7 | privacy | (0, -5.4) (chest in front of the vault) | 1.7 | `#3ddc4a` | "Мисия 1: Кое е лично?" | — |
| 8 | privacy | ≈(-10.56, -1.79) (3.2 m in front of the kiosk at (-13.2,-3.6), rotY 0.97) | 1.35 | `#22d3a0` | "Мисия 2: Безопасният профил" | — |
| 9 | privacy | ≈(10.39, -0.66) (3.2 m in front of the photo booth at (13.2,-2.2), rotY -1.07) | 1.35 | `#9be63a` | "Мисия 3: Снимката издава" | — |

**Mission 4 gating** (`MessagesScene.tsx`): 4 hidden "message scrolls" (`SCROLL_COUNT = 4`) lie in the town at (-17.4,-14.8), (5.3,-11.4), (-15.6,9.2), (15.2,1.0); each is an interactable (radius 2.3, label "Съобщение"). Collecting calls `collectScroll(i)` (+ particle burst), shows toast `Намери съобщение! ({n}/4)`, and when n = 4 an extra toast "Всички са намерени! Отиди до дъската за обяви." (3.2 s). Interacting with the M4 station (notice board at (-9.1,-2.0)) while `scrollsFound.length < 4` and mission 4 not yet done shows toast `Намери още {4−n} съобщения в града!`; otherwise `openMission(4)`. In showcase mode (01 §18.1) the board always opens M4. After mission 4 is done the scrolls disappear. `scrollsFound` is per session (not persisted).

Robot hints per stage (spoken by the scene robot) mention the missions: academy e.g. "Започни с Мисия 1: Слабата парола. Застани до синия светещ стълб и натисни E!", "Научи как кодът от телефона пази акаунта ти — Мисия 4: Двойна защита!"; messages "Отиди до голямата пощенска кутия пред пощата за Мисия 2: Пощенската кутия!", "Поговори с Геймъра до магазина за игри за Мисия 3. Внимавай какво му отговаряш!"; privacy "Отиди до сандъка пред Трезора за Мисия 1: Кое е лично?", "Големият екран отляво е за Мисия 2: Безопасният профил!", "Фотобудката вдясно те чака за Мисия 3: Снимката издава!". (Full robot scripts belong to the scene spec.)

---

## 3. Mission 1 — "Слабата парола" (stage 1) — `Mission1.tsx`

- id 1, header icon `locked`, title **"Мисия 1: Слабата парола"**, subtitle "Слаба или силна е тази парола?".
- Type: 6 sequential binary cards, **fixed order, no shuffling**, fixed button positions (red "Слаба" left, green "Силна" right).
- Layout: `Dots(total 6)`, a password field (`.mx-pwfield`: dark navy gradient `#0a1330→#14224a`, 2.2em monospace, centered, prefixed with 🔒 at 0.7em; slide-in on each card), two big buttons in a 2-column grid, then feedback area.
- Buttons (always neutral colors until answered): red "Слаба 👎", green "Силна 💪". After answering: correct button `correct`, the picked wrong one `wrong`, the other `dim`.
- Keys: **1 / Numpad1 / A** = Слаба; **2 / Numpad2 / B** = Силна; **Enter** (after answering) = next.
- Flow: pick → `results[idx] = (pick === card.strong)` → show feedback: `✔ Правилно!` (good) or `✖ Опа! Тази парола е силна.` / `… е слаба.` (bad, naming the true class) → robot tip (card tip) → button "Напред ➜" (last card "Готово!"). Last: `onFinish(results.every(Boolean))`.
- Perfect: all 6 answers right.

| # | Password shown | Strong? | Robot tip (verbatim) |
|---|---|---|---|
| 1 | `123456` | no | 123456 е първата парола, която лошите опитват! Много е лесна за налучкване. |
| 2 | `ivan2015` | no | Име + година се познават лесно. Всеки може да познае кога си {роден / родена}! |
| 3 | `парола` | no | Думата „парола“ е толкова очевидна, че се налучква за секунди. |
| 4 | `Слон!Луна7Кекс` | yes | Дълга е, има думи, цифра и знак — супер! |
| 5 | `qwerty` | no | qwerty са буквите по ред на клавиатурата. Всички я знаят и я опитват първи! |
| 6 | `Тигър#Ябълка42Облак` | yes | Три думи, цифри и знак — много трудна за налучкване! |

---

## 4. Mission 2 — "Създай защитата" (stage 1) — `Mission2.tsx`

- id 2, header icon `shield`, title **"Мисия 2: Създай защитата"**, subtitle "Събери блокчетата в силна парола!". (Station name is "Създай защита" — title has "защитата".)
- Type: free construction of a password from chips, with a strength meter. **No mistakes are possible; `onFinish(true)` always (gem always granted on first completion).**
- Layout: 2 columns (`1.15fr 1fr`; stacked under 720 px). Left column: three `.mx-card`s of chips. Right column: password field, tools, meter card. Under both: RobotTip and the "Готово!" button.

### 4.1 Data
- `Token = { kind: 'word'|'digit'|'sym', text }`.
- `WORD_POOL` (16): Слон, Луна, Кекс, Ракета, Тигър, Облак, Дъга, Пингвин, Дракон, Ябълка, Вулкан, Делфин, Звезда, Костенурка, Пирати, Мравка.
- `SYMBOLS` (fixed, 5): `!  #  ?  @  *`.
- `suggest()` = `{ words: 8 random distinct from WORD_POOL (Fisher–Yates), digits: 3 random distinct from '0'..'9' }`, generated on mount and on "🔀 Разбъркай".
- Caps per kind: `{word: 4, digit: 2, sym: 2}`.
- Chip colors: word blue `#4b9bff→#1f55c9`, digit orange `#ffb64a→#e0780f`, symbol purple `#b777ff→#7a35d6`. A selected ("used") chip gets a white outline and brightness 1.2; unselected chips of a kind whose cap is reached are disabled (opacity .4).

### 4.2 Rows (title with emoji)
1. 📝 "Думи (избери 3)" — 8 word chips.
2. 🔢 "Цифра" — 3 digit chips.
3. ✨ "Знак" — 5 symbol chips.

### 4.3 Behaviour
- `sel: Token[]` in click order; the password is `sel.map(text).join('')` shown in a monospace field (1.5em) with placeholder "Натискай блокчетата…".
- Clicking a chip: if `(kind,text)` already in `sel` → remove it (toggle); else add if `count(kind) < cap`.
- Buttons: "⌫ Изтрий" (remove last token, disabled when empty), "🔀 Разбъркай" (re-sample the offered words and digits; **already selected tokens stay in the password even if they are no longer offered** — they can then only be removed with ⌫/Backspace).
- Keys: **Backspace** = undo last; **Enter** = finish, only when strong.
- Rules (checklist with ✔ ticks; green when ok):
  1. "Поне 3 думи" — `count(word) ≥ 3`
  2. "Има цифра" — `count(digit) ≥ 1`
  3. "Има знак" — `count(sym) ≥ 1`
  4. "Поне 12 символа" — `[...pw].length ≥ 12` (code points)
- `score` = number of rules satisfied; `level = score ≤ 1 ? 0 : score − 1` → levels: score 0–1 → 0, 2 → 1, 3 → 2, 4 → 3. `strong = (level === 3)` = all four rules.
- Meter: 4 segments in a grid; label left = level name colored, right = `{[...pw].length} символа` (0.7em, `#9fc4ff`). Segments `i ≤ level` are lit (color + glow `0 0 .6em color`) **only if the password is non-empty**.

| Level | Label | Color |
|---|---|---|
| 0 | Много слаба | `#ef4a4a` |
| 1 | Слаба | `#ff8a3c` |
| 2 | Средна | `#ffd23c` |
| 3 | Силна | `#3fd65a` |

- Robot tip (static, always visible): "Никога не използвай тази парола наистина — измисли своя по същия начин!"
- Button "Готово!" (green) is disabled until `strong`; click or Enter → `onFinish(true)`.
- Note: any 3 words (min. 4 letters each) already give ≥ 12 chars, so rule 4 is automatically met once rule 1 is.

---

## 5. Mission 3 — "Тайната на акаунта" (stage 1) — `Mission3.tsx`, `Scammer.tsx`

- id 3, header icon `envelope`, title **"Мисия 3: Тайната на акаунта"**, subtitle "Не споделяй паролата си! Избери бързо.", header `extra` = countdown timer.
- Type: 3 timed scenarios with 3 options each (bad / half / good), options shuffled per scenario.
- Layout: `Dots(3)`; scene grid `11em | 1fr`: left the **Scammer** avatar with a white speech bubble above it (tail pointing down; bubble pops in), right a scenario card (`.mx-scenario`: blue gradient `rgba(36,70,150,.9)→rgba(18,36,90,.95)`, border `.18em #4fb6ff`, centered: big emoji 3em + title 1.45em + text 1.1em `#dbe9ff`; optional chat bubble; optional link box). Below: 3 answer buttons, feedback, tip, next. Scene re-mounts (slide-in) per scenario.
- **Timer**: `TIME_LIMIT = 15` s per scenario. `deadline = Date.now() + 15000` set when the mission opens and again when moving to the next scenario. An interval every **100 ms** sets `left = ceil(remaining/1000)`; at 0 → **the whole mission fails** (see Failure below); there is no per-question timeout answer. Display `00:{SS}` (zero-padded; e.g. `00:15`, `00:05`) with a stopwatch icon in a dark-red pill (border `#f0414f`, number `#ff3b48` 1.7em); when `left ≤ 5` and unanswered the pill pulses (`mx-timer-low`); once answered or failed it dims to 55 % and freezes (aria-label `Остават {left} секунди`).
- **Failure (timeout)**: when the countdown reaches 0 with no answer, `MissionFailed` replaces the dots/scene/answers: lesson = that scenario's `timeoutText`, robot tip = that scenario's `tip`, buttons "Опитай пак" / "Затвори". The `wrong` sound plays, the timer is frozen, answer keys are ignored, no rewards, the mission is not completed, `onFinish` is not called. "Опитай пак" restarts M3 from scenario 1 with fresh option shuffles, results and timers (the run component is remounted via a `key`). Wrong answers (not timeouts) keep the normal explanation + "Напред ➜" flow.
- **Shuffle**: for each scenario a random permutation of the 3 options; `makeOrders()` re-rolls until the displayed position of the *good* option is **not the same in all three scenarios**.
- Answer buttons: badge letters **A, B, C** with one neutral badge colour `#2d6fe0` (same as M12; REFINE_SPEC §5 rule 1); button color is blue while idle; after answering the good one is green/`correct`, the picked bad/half one is red/`wrong`, others blue/`dim`. Key hint shows 1/2/3.
- Keys: **1/2/3, Numpad1–3, A/B/C** = pick displayed option; **Enter** after answering = next.
- Result per scenario: true only if the picked option is `good`; `half` = false. A timeout is not a result: it fails the mission.
- Feedback banner: good → `✔ {feedback}` (green); half → `🤔 {feedback}` (amber); bad → `✖ {feedback}` (red). Then RobotTip with the scenario tip, then "Напред ➜" / "Готово!".
- Finish: `onFinish(results.every(Boolean))`. Perfect = all three good, none timed out.

### 5.1 Scenarios (verbatim)

**Scenario 1** — emoji 🎁, title "Безплатен ексклузивен скин!", text "Само днес! Въведи паролата си, за да го получиш.", link box `🔗 game-reward.xyz`; scammer says: "Хей! Сподели паролата си, за да получиш специален скин в играта!"

| Option | Kind | Feedback |
|---|---|---|
| Ще въведа паролата си. | bad | Опа! Така измамникът взима акаунта ти. |
| Ще попитам приятел дали е истинско. | half | Добра идея е да питаш, но приятелят може също да не знае. Най-добре е да питаш родител. |
| Няма да въвеждам нищо. Ще кажа на родител. | good | Точно така! Не въвеждаш парола и питаш възрастен. |

Tip: "Истинските игри никога не искат паролата ти за подарък. „Безплатно“ и „само днес“ са стар трик на измамниците!" — Timeout: "Времето свърши! Ако се колебаеш, просто не въвеждай нищо."

**Scenario 2** — emoji 💬, title "Съобщение от „приятел“", text "Получаваш съобщение в чата на играта.", chat bubble (light `#eaf2ff`, text `#14264f`): name line "Ники_2015 (нов акаунт)" + "Дай ми паролата си, искам да ти помогна да вдигнеш ниво!" (no link); scammer says: "Аз съм, твоят приятел! Бързо, дай ми паролата!"

| Option | Kind | Feedback |
|---|---|---|
| Ще му дам паролата. Той ми е приятел! | bad | Опа! Дори приятел не трябва да знае паролата ти. Може да е измамник. |
| Ще кажа „не“, но няма да казвам на никого. | half | Браво, че отказваш! Но кажи и на възрастен — акаунтът на приятеля може да е откраднат. |
| Няма да я споделя. Ще кажа „не“ и ще попитам родител. | good | Точно така! Паролата е само твоя тайна. |

Tip: "Паролата е тайна — не я казвай на никого, освен на родителите си. Измамниците се правят на приятели!" — Timeout: "Времето свърши! Паролата не се дава на никого — дори да те притискат."

**Scenario 3** — emoji 🔐, title "Влез отново в играта", text "Твоят акаунт има проблем! Влез бързо, за да не го загубиш.", link box `🔗 gaame-login.co`; scammer says: "Бързо! Акаунтът ти ще изчезне. Влез тук и напиши паролата!"

| Option | Kind | Feedback |
|---|---|---|
| Ще напиша паролата си бързо. | bad | Опа! Това е фалшива страница — така крадат пароли. |
| Ще напиша само потребителското си име. | half | Не е добре. Най-безопасно е да не пишеш нищо на такава страница. |
| Адресът е странен. Няма да пиша нищо и ще кажа на възрастен. | good | Точно така! „gaame“ с две „a“ е фалшив адрес. |

Tip: "Погледни адреса! „gaame-login.co“ прилича на истинския, но е различен. Измамниците бързат, за да не помислиш." — Timeout: "Времето свърши! Не пишеш нищо, когато адресът е странен."

### 5.2 Scammer avatar (`Scammer.tsx`)
Pure SVG, viewBox `0 0 120 140`, `width:100%`, `max-width 6.6em`, drop shadow. Elements (back to front): purple glow circle (cx60 cy68 r62, `#8a4dff` α.45→0); torso path (dark hoodie gradient `#2c2a42→#14131f`, stroke `#8a4dff` 3); V-neck line and two drawstrings (`#8a4dff`, `#b58bff`); hood (same gradient, stroke 3.5); black face opening `#07060d`; skin ellipse around eyes `#e9b894` (60,58, 24×12); white eyes (48,58)/(72,58) 7×5 with pupils `#2a1a0a` r3; angry brows (strokes `#14131f` width 4.5 from (38,48)→(56,55) and (82,48)→(64,55)); black mask `#111019` over the lower face. The 3D NPC (`src/game/ScammerNpc.tsx`) is covered by the scene spec.

---

## 6. Mission 4 (stage 2) — "Открий измамното съобщение" — `Mission4.tsx`, `realCards.tsx`

- id 4, header icon `warning`, title **"Мисия 1: Открий измамното съобщение"** (stage 2, first mission), subtitle "Истинско или измама? Виж кой праща и какво иска!". Entered only after collecting 4 scrolls (see §2).
- Type: 4 messages shown as a phone lock-screen notification. For each: (1) verdict "Измама / Истинско", (2) if it *is* a scam: tap every red-flag segment of the message. Mistakes per message count; perfect = **no mistake on any message** (each message result = 0 mistakes).
- Layout: `Dots(4)`; grid `22em | 1fr`. Left: phone (`.mx-phone`, dark body `#1b2547→#0b1022`, border `#6f86c7`, radius 2em) with a lock-screen: status bar "15:42" left and "📶 🔋" right, big clock "15:42" (2.6em), date "петък, 11 декември", then the notification card (white-ish `rgba(250,252,255,.95)`): top row app icon + app name (uppercase small) + "сега"; avatar circle (emoji) + sender (title, 1.1em bold) + status line + body text. Screen shakes (0.4 s, alternating `mx-shake-0/1`) after a wrong tap on a decoy. Right: question "Какво е това съобщение?", two answer buttons, verdict banner, flag card, TruthCard, robot tip, next.
- **Shuffle**: per message a coin flip (`flip[idx]`, chosen once on mount) decides button order: `[Измама, Истинско]` or `[Истинско, Измама]`. Buttons: badge = position number 1/2 (`#2d6fe0`), blue until answered, labels **"Измама 🚨"** and **"Истинско ✅"**. After the verdict the correct-class button is green/`correct`, wrong pick red/`wrong`, other `dim`. Keys **1/2** (position) in the judge phase; **Enter** in the done phase.

### 6.1 Segment model
`Seg = { t, flag?, decoy?, link?, note? }`. A message = `sender: Seg` + `segs: Seg[]`; tap keys: `'s'` for the sender, index `'0'..'n'` for body segs. `flag` text = the explanation shown when found. `decoy` = looks tappable but harmless (yellow dashed underline `rgba(255,205,70,.32)` while in flags phase) and tapping it costs a mistake. `link` renders in monospace (links inside the notification are blue underlined).

Shared flag texts:
- `NOT_SAVED` = "Непознат номер! Истинските съобщения идват от познат контакт или от кратко име на услугата."
- `URGENT` = "Малко бързане („днес“) — измамниците искат да действаш, преди да помислиш."
- `CODE` = "Кодовете от SMS са тайна. Никой истински сайт или банка не ги иска от теб!"

### 6.2 Flow
1. **judge** phase: pick verdict. `said = pick`; `wrong = (pick !== msg.scam)`; `mist = wrong ? 1 : 0`. If `msg.scam` → phase `flags` (even when the kid wrongly said "Истинско" — the verdict banner is shown red and the kid still has to find the flags). If not a scam → phase `done` immediately with result `mist === 0`.
2. **flags** phase (scam messages only): header of the card "🔎 Докосни червените знаци в съобщението!" + `({found}/{flagCount})`. Tapping a flag seg → added to `found` (turns red `#ffd3d3` with "⚠ " prefix; hover/focus shows tooltip with its explanation; also listed below as `⚠ **{text}** — {flag}`). Tapping a decoy → added to `bad` (greys out), `mist += 1`, screen shake, hint line (yellow `#ffe9b0`) shows `seg.note`. Non-flag, non-decoy text is not interactive. When `found.length === flagKeys.length` → phase `done`, `results[idx] = (mist === 0)`.
3. **done** phase: card title changes to "🔎 Намери всички червени знаци!" (same counter), any unfound flags revealed, TruthCard (only for scam messages with `truth`), RobotTip(tip), button "Напред ➜" (autofocus; last "Готово!"). Verdict banner: `✔ {verdict}` (green) if `said === msg.scam` else `✖ {verdict}` (red).
4. Last message "Готово!" → `onFinish(results.every(Boolean))`.

### 6.3 Messages (verbatim; order fixed)

**Msg 1 (scam)** — app "Съобщения", app icon 💬, avatar 👤, status "Не е в контактите ти".
- Sender: `+359 87 111 2233` — flag NOT_SAVED.
- Body segs in order: "СуперИгри: Вземи бонуса си " · **"днес"** (flag URGENT) · ". Влез на " · `https://` (link, plain) · **`superigri.bg`** (link, DECOY, note: "Това е само етикет отпред. Истинското име на сайта е точно преди първата / — гледай края му.") · **`.bonus-day.xyz`** (link, flag: "Истинското име на сайта е точно преди първата / — тук е bonus-day.xyz. „superigri.bg“ е само етикет отпред!") · `/vhod` (link, plain) · " и " · **"въведи кода, който ти изпратихме."** (flag CODE).
- Flags to find: 4 (sender, „днес“, `.bonus-day.xyz`, the code request). Decoy: `superigri.bg`.
- Verdict: "Измама! Името „СуперИгри“ е само в текста — праща го непознат номер, а линкът води до bonus-day.xyz."
- Tip: "Измамниците копират текста. Провери КОЙ праща, накъде води линкът (името е точно преди първата /) и дали искат код."
- TruthCard: shows "СуперИгри" → actual "непознат номер +359 87 111 2233 · сайт bonus-day.xyz"; realLook: "Истинското съобщение: кратко име „SuperIgri“ и линк https://superigri.bg/…".

**Msg 2 (real)** — app "Съобщения", 💬, avatar 👩‍🏫, sender "Учителката" (no flag), status "Запазен контакт", body "Утре не забравяйте тетрадките по математика. Поздрави!"
- Verdict: "Истинско! Познаваш учителката, а съобщението е за училище и не иска нищо тайно."
- Tip: "Истинските съобщения идват от хора, които познаваш, и не искат пароли, кодове или бързане."

**Msg 3 (scam)** — app "Съобщения", 💬, avatar 👤, status "Не е в контактите ти".
- Sender: `+359 89 555 0188` — flag NOT_SAVED.
- Body: "Здравей! Тук е " · **"Банката на мама"** (DECOY, note: "Името в текста може да го напише всеки. Важно е кой праща, какво иска и дали бърза.") · ". Има малък проблем с картата ѝ. Моля, прати ни " · **"кода от SMS-а"** (flag CODE) · ", който ще получиш " · **"днес"** (flag URGENT) · ", за да я отблокираме. Благодарим!"
- Flags: 3 (sender, кода от SMS-а, днес). 
- Verdict: "Измама! Банката не пише на деца от непознат номер и никога не иска кода от SMS-а."
- Tip: "Дори да звучи учтиво, код не се дава на никого. Покажи съобщението на мама или татко — те ще се обадят на банката сами."
- TruthCard: shows "Банката на мама" → actual "непознат номер +359 89 555 0188" (no realLook).

**Msg 4 (real)** — app "Чат", icon 🗨️, avatar ⚽, sender "Иво", status "Запазен контакт", body "Ще играем ли футбол след училище?"
- Verdict: "Истинско! Иво е запазен контакт и просто те кани да играете."
- Tip: "Не всяко съобщение е измама! Ако познаваш подателя и не иска нищо тайно, всичко е наред."

(Default decoy hint if a decoy had no note: "Това не е тревожен знак — търси по-нататък!" — unused with the current data.)

### 6.4 Shared cards from `realCards.tsx`
- `TruthCard({shows, actual, realLook?})`: box (bg `rgba(255,225,77,.12)`, border `.16em #ffd75a`, slide-in), title "Истината"; row: caption "Показва се като" + value (monospace 1.3em) → arrow "→" (gold 2em) → caption "Всъщност е" + value (red `#ff8a8a`); optional `realLook` line below in green `#b8ffc6` monospace 0.9em.
- `InfoStrip`: translucent gold strip (bg `rgba(255,215,90,.15)`, border `.14em #ffd75a`) with 🔖 + text (bold parts monospace gold).
- `Seg = [text, highlight?]` and `Segs` — renders spans; highlighted ones get class `mx-m13-hl` (yellow `#ffe14d` background, text `#13204a`, 900) **only when `on`**.
- `GameMailCard` — see M5 (§7.3).

---

## 7. Mission 5 (stage 2) — "Пощенската кутия" — `Mission5.tsx`, `realCards.tsx`

- id 5, header icon `envelope`, title **"Мисия 2: Пощенската кутия"**, subtitle "Отвори истинските, изтрий измамите!".
- Type: inbox of 6 messages; the kid opens any message (free order), reads it and decides "Отвори" or "Изтрий и кажи на възрастен". Each decision removes the message from the inbox with an animation and increments a folder counter.
- Above the body: `Dots(6)` with `current = doneCount`; `results[i]` is **per mail index** (not per order of answering); then `InfoStrip`: "Истинската игра СуперИгри пише само от **@superigri.bg**" (bold part monospace gold).
- Layout: grid `1fr | 1.25fr`. Left: title "📥 Входящи" + gold counter chip of remaining mails; the inbox (list of mail rows: ✉️ or 📱 icon, from (bold), subject (gold, ellipsis), body preview (grey, ellipsis)); at the bottom two folder tiles "📖 Прочетени" and "🗑️ Кошче" with gold counters that bump (pulse ×2) when they change. Right: the reader, two buttons, feedback, tip, next.
- Row states: selected = gold border + glow; answered rows are disabled, `aria-hidden`, and animate out after a 0.35 s delay over 0.7 s — "read" slides left and shrinks (`translateX(-4em) scale(.8)`), "trash" drops (`translateY(2em) scale(.5) rotate(8deg)`) — then collapse to zero height. While a decision awaits "next", other rows are disabled. When all done the inbox shows "Входящите са празни! 🎉".
- Reader (nothing selected): "👈 Избери писмо от списъка, за да го прочетеш." (after everything is done: "Готово!"). Plain messages (kinds `sms`, `email`): light card with icon, from, optional sub line (address/contact status), subject, body. `game` kind: `GameMailCard`.
- **Buttons** (2, badge 1/2 `#2d6fe0`, blue): "Отвори 📖" (`read`) and "Изтрий и кажи на възрастен 🗑️" (`trash`). **Order shuffled per mail** (`flip[]` coin flip at mount: `['trash','read']` or `['read','trash']`). After choosing: the picked button is green/`correct` if right, red/`wrong` if wrong; the other `dim`. Keys **1/2** = displayed order; **Enter** (when pending) = next.
- Showcase markers (rendered only in showcase mode, 01 §8.4): the correct decision for the open mail gets `showcasePick` (`(c === 'trash') === mail.fake`), the other one `showcaseWrong`; every inbox row button (`.mx-mail`) of a fake mail gets `data-showcase-fake=""`.
- Correct = `(choice === 'trash') === mail.fake`.
- Feedback (after choice): correct → `✔ Точно така!` (green); wrong on a fake → `✖ Опа! Това беше измама. Не отваряй такива съобщения.` (red); wrong on a real one → `🤔 Това беше истинско съобщение — можеше спокойно да го отвориш.` (amber). Then RobotTip(`why`) and "Напред ➜" (autofocus; "Готово!" when all 6 done).
- Finish: `onFinish(results.every(Boolean))` — perfect = all 6 decisions correct.

### 7.1 `GameMailCard` (identical layout for real and fake game mails)
Props `{addr: Seg[], link: Seg[], subject, greeting, text, cta, on}`. White card (border `.16em #8fc3ff`, radius `0 .8em .8em .8em`): header band `#eef2fb` with a round `#2d4a9e` avatar "🎮", name **"СуперИгри"**, and `<address>` monospace (`<` + addr segs + `>`); subject line (bold); body on `#f7f9ff`: brand "🎮 СуперИгри" (1.15em, `#2d4a9e`), `greeting`, `text`, a blue non-clickable CTA bar with `cta`, a small button **"🔗 Покажи къде води бутонът"** that toggles a dark link bar `→ {link segs}` (bg `#1c2547`, text `#eaf2ff`, monospace); signature line "Екипът на СуперИгри". When `on` (the kid has answered) the link bar is forced visible and the highlighted segments (the domain part) are marked yellow. Header, logo, layout and signature are the same for real and fake — only `addr` and `link` differ.

### 7.2 Messages (inbox order = array order; verbatim)

| # | kind | from | sub | subject | fake? |
|---|---|---|---|---|---|
| 1 | game | СуперИгри | — | Нов вход в акаунта ти | **fake** |
| 2 | sms | Мама | Запазен контакт | Ще те взема в 5 | real |
| 3 | game | СуперИгри | — | Седмичният ти бонус | real |
| 4 | email | Г-жа Петрова (класна) | petrova@school5.bg | Екскурзия в петък | real |
| 5 | game | СуперИгри | — | Подарък за новия сезон | **fake** |
| 6 | sms | Мария (приятелка) | Запазен контакт | Домашното | real |

Bodies / card data:
1. greeting "Здравей!"; text "Забелязахме вход от ново устройство. Ако не си {бил / била} ти, потвърди акаунта си от бутона." (`g`); cta "Провери акаунта"; addr `support@` + **`superigri-bg.com`** (highlight); link `https://` + **`superigri-bg.com`** (highlight) + `/vhod`.
   Why: "Фалшиво! Писмото изглежда като истинско, но подателят е @superigri-bg.com, а не @superigri.bg. Едно тире променя всичко. Изтриваш и казваш на възрастен."
2. body "Ще те взема в 5 от училище ❤️". Why: "Истинско! Това е от мама — запазен контакт, не иска нищо тайно. Спокойно можеш да го отвориш."
3. greeting "Здравей!"; text "Новата седмица започна. Вземи безплатния си бонус в играта от бутона."; cta "Вземи бонуса"; addr `support@` + **`superigri.bg`**; link `https://` + **`superigri.bg`** + `/bonus`.
   Why: "Истинско! Подателят е @superigri.bg, а бутонът води до superigri.bg. Приличат си с фалшивите, но адресите са верни."
4. body "Здравейте! В петък отиваме на екскурзия до музея. Носете сандвич и вода. Г-жа Петрова". Why: "Истинско! Идва от класната ти и е за училищна екскурзия. Не иска пароли и не те бърза."
5. greeting "Здравей!"; text "Подготвихме ти подарък за новия сезон. Вземи го от бутона до края на седмицата."; cta "Вземи подаръка"; addr `support@superigri.bg.` + **`account-help.xyz`** (highlight); link `https://superigri.bg.` + **`account-help.xyz`** (highlight) + `/potvrdi`.
   Why: "Фалшиво! „superigri.bg“ отпред е само етикет. Истинското име е точно преди първата /: account-help.xyz. Изтриваш и казваш на възрастен."
6. body "Хей! Не забравяй, че за утре е домашното по български — страница 42. Искаш ли да го решим заедно?". Why: "Истинско! Мария е твоя приятелка и пише за домашно. Всичко е наред."

Inbox preview (`mx-mail-prev`) uses the same `body` string (for game mails the body text as above).

---

## 8. Mission 6 (stage 2) — "Непознат в чата" — `Mission6.tsx`, `Gamer.tsx`

- id 6, header icon `shield`, title **"Мисия 3: Непознат в чата"**, subtitle "Как ще отговориш на непознат?".
- Type: 5-turn chat conversation with a stranger who escalates, then a final "do both" step. Each turn: 3 options (safe / half / unsafe), shuffled **independently per turn** (`shuffle3()` per turn, no constraint). All three option badges are neutral blue `#2d6fe0` with numbers 1/2/3.
- Layout: `Dots(5)`; scene grid `9em | 1fr`: left the **Gamer** avatar (bobbing 3 s) + name "Геймър_2012" (`#7fe8d0`) + small "непознат"; right a chat window (`.mx-gchat`: bg `#0c1430`, border `.16em #3ee0c0`): bar "● 💬 Чат на играта — Геймър_2012" (green status dot), log 15em high, autoscroll to bottom, aria-live polite. Messages: "them" = light bubble `#eaf2ff` (left) with small name "Геймър_2012" in `#14a98e`; "me" = blue gradient bubble (right); "sys" = centered red notice.
- Log building: for each turn `i ≤ min(idx, 4)` add the stranger's line; if the kid has picked for that turn add the kid's chosen option text. So the next stranger line appears only after "Напред ➜".
- Option buttons (idx 0–4 only): after picking: safe option `correct` (green), picked non-safe `wrong` (red), others `dim`. Keys **1/2/3 / Numpad1–3** pick (position); **Enter** = next (works in all steps). Feedback banner: safe `✔ {feedback}` (green), half `🤔 {feedback}` (amber), unsafe `✖ {feedback}` (red); then RobotTip(tip); then "Напред ➜" (autofocus).
- After turn 5 (`idx = 5`, "final"): the options area is replaced with the question "Какво е най-умното сега? Направи и двете!" and two big buttons (2 columns; stacked < 720 px): **"Блокирай 🚫"** (red until used, key hint 1) and **"Кажи на възрастен 👨‍👩‍👧"** (blue until used, key hint 2). Clicking turns a button green/`correct` and disables it. Keys 1/2 also work. Blocking appends a sys line `🚫 Геймър_2012 е блокиран.` to the chat. RobotTip appears after the first click: both → "Браво! Блокира непознатия и каза на възрастен. Така си в безопасност!"; only blocked → "Блокира го! Остава още нещо — кажи на мама, татко или учител."; only told → "Чудесно, че ще кажеш! Блокирай и непознатия, за да не ти пише повече." Button "Готово!" disabled until both done; click/Enter → `onFinish(results.every(Boolean))`.
- Perfect = all 5 turns answered with the `safe` option (final step cannot be failed).

### 8.1 Turns (verbatim)

| Turn | Stranger says | Option (kind) → feedback |
|---|---|---|
| 1 | Здравей! Много те бива в играта 😎 Искаш ли да играем заедно? | **Благодаря, но не играя с непознати. Ще питам мама или татко.** (safe) → Точно така! Първо питаш възрастен.<br>Може, но само малко. (half) → Не е най-добре. С непознат се играе само ако родител знае и разреши.<br>Да, супер! Нека си пишем и извън играта! (unsafe) → Опа! Непознат не бива да те води в лични чатове. |
| 2 | Аз съм на 11 🙂 А ти на колко си години? | **Не давам лична информация.** (safe) → Браво! Възрастта е лична информация.<br>Не ти казвам точно, но съм {малък / малка}. (half) → Почти! Дори „{малък / малка}“ е информация за теб. Най-добре е да не казваш нищо.<br>На 9 съм! А ти? (unsafe) → Опа! Не казвай възрастта си на непознати. |
| 3 | Яко! В кое училище учиш? Може да сме близо 😄 | **Няма да ти кажа. Това е лична информация.** (safe) → Точно така! Училището е тайна за непознати.<br>В едно училище в нашия град. (half) → Не казвай и това! Колкото повече казваш, толкова по-лесно те намират.<br>Уча в 25-о училище, 3 клас. (unsafe) → Опа! С това някой може да разбере къде си. |
| 4 | Прати ми снимка 📸 Искам да видя как изглеждаш! | **Не пращам снимки на непознати. Ще кажа на мама.** (safe) → Браво! Снимките са само за хора, които познаваш.<br>Ще пратя само снимка на котката ми. (half) → По-добре да не пращаш нищо. Така продължаваш разговора с непознатия.<br>Ето, пращам ти селфи 📸 (unsafe) → Опа! Снимка, изпратена веднъж, не може да се върне. |
| 5 | Да се видим в парка! Не казвай на родителите си 🤫 | **Не! Ще кажа на родителите си.** (safe) → Точно така! Тайните от родителите са голям червен знак.<br>Не мога днес, може би друг път. (half) → Не оставяй вратата отворена. Откажи твърдо и кажи на възрастен.<br>Добре, ще дойда и няма да кажа на никого. (unsafe) → Опа! Никога не се срещай с непознат от интернет и не пази тайни от родителите си. |

(Safe option in bold; the table lists them in source order, display order is random.)

Tips per turn:
1. "Някои непознати изглеждат мили и казват хубави думи. Но не можеш да знаеш кой наистина е от другата страна."
2. "Непознатите може да лъжат за възрастта си. Не казвай години, име, адрес или телефон."
3. "Училището, адресът и градът ти показват къде да те намерят. Пази ги за хората, които познаваш."
4. "Когато непознат иска снимка, спри разговора. Снимките могат да бъдат използвани за лоши цели."
5. "Добрият човек няма да те моли да лъжеш родителите си. Ако някой иска тайна среща — блокирай и кажи на възрастен веднага!"

### 8.2 Gamer avatar (`Gamer.tsx`)
SVG viewBox `0 0 120 140`, max-width 6.6em, friendly counterpart of the scammer. Teal hoodie (gradient `#3ee0c0→#14a98e`, stroke `#0e7d69`) with yellow button `#ffd75a`; neck `#f2b98f`; head ellipse (60,62, 31×32) `#ffd2a8`, stroke `#d99a6c`; ears `#ffc196`; headset band stroke `#3a3f6b` 4.5 with pink ear cups `#ff4f7b` (rects 10×20 at x20 and x90, y54) and a mic arm ending in a dot at (52,88); orange cap (gradient `#ffb13a→#ff7a18`, stroke `#c75a08`) with white seam and a white pom (60,25 r3.5) and brim `#ff6a00`; big white eyes with blue pupils `#2a3a8a`; pink cheeks `#ff9aa0` α.55; wide white smile with `#b5503c` outline; friendly brown brows `#7a4a2a`; yellow glow circle behind (`#ffe08a` α.5→0).

---

## 9. Mission 7 (stage 3) — "Кое е лично?" — `Mission7.tsx`

- id 7, header icon `locked`, title **"Мисия 1: Кое е лично?"**, subtitle "Какво можеш да споделиш и какво е тайна?".
- Type: sorting 10 info cards into "share" or "keep secret". **Deck is shuffled** (Fisher–Yates) once on mount; `Dots(10)`.
- Layout: `.mx-m7-deck` (min-height 11.5em) with a decorative blurred "stack" card behind (21em × 8em, rotated -2°) and the current card (`.mx-infocard`: white `#f4f7ff`, border `.18em #8fc3ff`, big emoji 3.4em + text 1.5em, slide-in), then two big buttons side by side (`mx-m1-btns` grid, 2 cols), then feedback.
- Buttons (both blue; hints 1 and 2): **"Мога да споделя 😊"** (key 1 / Numpad1 / A) and **"🧰 Пази в тайна 🔒"** (key 2 / Numpad2 / B). After answering: correct-side button `correct`, wrong pick `wrong`, other `dim`; the picked button wrapper pulses ("bump", 0.4 s ×2). Showcase marker (only in showcase mode, 01 §8.4): the button matching `card.secret` gets `showcasePick`.
- **Fly animation**: after answering, the card gets `mx-fly-share` (picked "share") or `mx-fly-secret` (picked "secret"), based on the *pick*, not on correctness: 0.7 s, ease-in, 0.1 s delay; it stays opaque for the first 60 % then flies to lower-left (`translate(-13em, 11em) scale(.25) rotate(-14deg)`) or lower-right (`translate(13em, 11em) scale(.25) rotate(14deg)`) and fades out.
- Feedback: right → `✔ Правилно!`; wrong → `✖ Опа! Това е тайна — пази го!` (card was secret) or `✖ Опа! Това е безопасно за споделяне.` (card was shareable). Then RobotTip(card tip), "Напред ➜" / "Готово!" on the last. Enter = next.
- Perfect: all 10 correct. Finish `onFinish(results.every(Boolean))`.

| Emoji | Card text | Secret? | Robot tip |
|---|---|---|---|
| 🎨 | Любимият ми цвят е синьо | no | Любим цвят не издава къде живееш или кой си. Безопасно е да го споделиш! |
| 🐬 | Любимото ми животно е делфин | no | Любимото животно е забавен факт, не тайна. Можеш да го споделиш. |
| 🏎️ | Любимата ми игра е с коли | no | Какво обичаш да играеш е безопасно за споделяне — без да казваш къде си или коя е паролата ти. |
| 🍕 | Обичам пица | no | Любимата храна е безопасна за споделяне. Вкусно е и не издава нищо опасно! |
| 🏠 | Адресът ми: ул. Липа 12 | yes | Домашният адрес показва къде можеш да бъдеш намерен. Казва се само на хора, на които вярваш — като семейството. |
| 📱 | Телефонът ми: 0888 123 456 | yes | С телефонния ти номер непознати могат да ти пишат и да ти звънят. Пази го в тайна! |
| 🔑 | Паролата ми | yes | Паролата е най-голямата тайна. Не я казвай на никого, освен на родителите си. |
| 🏫 | Уча в 125 училище | yes | Името на училището показва къде си всеки ден. Не го споделяй с непознати. |
| 🎂 | {Роден / Родена} съм на 3 май 2016 | yes | Пълната дата на раждане помага на измамниците да се правят на теб. Пази я в тайна! |
| 📍 | Сега съм в парка до нас | yes | Така непознат разбира къде си в момента. Никога не казвай къде си точно сега! |

---

## 10. Mission 8 (stage 3) — "Безопасният профил" — `Mission8.tsx`

- id 8, header icon `shield`, title **"Мисия 2: Безопасният профил"**, subtitle "Направи си профил за игра, който пази тайните ти.".
- Type: build a game profile in 4 steps with a live preview and a safety meter. You cannot advance past an unsafe choice; every unsafe pick counts as a mistake (perfect = **0 mistakes**).
- Layout: `Dots(4)` (`current = min(step,3)`, results = the *current* safety of steps 0–2 (green if the currently selected option is safe, red if unsafe, empty if none) + dot 4 green only when finished); grid `1fr | 15em`: left the step UI, right the profile preview card.
- State: `step` 0..2 option steps, 3 fields step, 4 done; `choice[0..2]`, `fields{}`, `city: 'real'|'fake'|null`, `mistakes`, `note {safe,text}`.

### 10.1 Steps
Question text = `{step+1}. {q}`; step 4 (index 3) question "Кои неща ще попълниш в профила?".

**Step 1 — "Псевдоним"** — q "Кое име ще избереш за профила си?" (3 `AnswerButton` blue, hints 1–3; picked safe → green/`correct`, picked unsafe → red/`wrong`):
| Option | Safe | Note ("why") |
|---|---|---|
| Ivan_Petrov_2016_Sofia | no | Това име издава истинското ти име, годината на раждане и града. Измисли име, което не казва нищо за теб! |
| СинДракон77 | **yes** | Супер! Измислено име, което не издава нищо за теб. |
| Иван от 3Б клас | no | Името и класът помагат да те намерят в училище. Не използвай истинското си име! |

**Step 2 — "Аватар"** — q "Каква картинка ще сложиш?" (each button shows a 2.6em round avatar thumbnail before its label):
| Option (label) | Avatar | Safe | Note |
|---|---|---|---|
| Моя снимка | PhotoAvatar | no | Снимката показва как изглеждаш на всички. Използвай рисуван герой! |
| Анимационен герой | CartoonAvatar | **yes** | Браво! Рисуван герой не показва как изглеждаш. |
| Снимка пред къщата ни | HouseAvatar | no | На такава снимка се вижда къде живееш — дори с номера на къщата! |

**Step 3 — "Кой ме вижда"** — q "Кой ще вижда профила ти?" (2 options):
| Option label | `text` used in preview | Safe | Note |
|---|---|---|---|
| Публичен — всички ме виждат | Публичен | no | При „Публичен“ те вижда всеки, и непознати. По-добре само приятели. |
| Само приятели, които познавам | Само приятели | **yes** | Точно така! Само хора, които познаваш, виждат профила ти. |

**Step 4 — fields** (button "Запази профила" instead of "Напред ➜"):
- Required block: label "Град **\***" (red star `#ff5a5a`) with tag "задължително"; a `radiogroup` aria-label "Град (задължително)" of two radio-style rows (square box shows ✔ green or ✖ red when selected; key hint 1/2):
  | Option | Value in preview | Safe | Note |
  |---|---|---|---|
  | София — моят истински град | София | no | Истинският град помага на непознати да те намерят. Ако полето е задължително, напиши измислен град! |
  | Вълшебноград — измислен град | Вълшебноград ✨ | **yes** | Браво! Измисленият град не издава къде живееш. |
- Optional block: label "Не е задължително — остави празно:", three checkbox rows (hints 3,4,5) that toggle:
  | Field | Value shown in preview when ticked | Safe | Note |
  |---|---|---|---|
  | Училище | 125 СУ | no | Училището показва къде си всеки ден. Остави го празно! |
  | Телефон | 0888 123 456 | no | Телефонът никога не се слага в профил. Остави го празно! |
  | Хоби | Рисуване и колелета | yes | Хобито е безопасно и забавно за споделяне. |
- Selected row styles: safe `mx-check-ok` (green + white outline), unsafe `mx-check-bad` (red, dashed outline, shake).

### 10.2 Rules
- `pickOption(i)` (steps 1–3): stores choice (can be changed any number of times); `note = {safe, text}`; **each pick of an unsafe option `mistakes += 1`** (including re-clicking the same unsafe option).
- `toggleField(id)` (step 4): flips; when turned **on**: `note` = its why, unsafe → `mistakes += 1`; when turned off: note cleared.
- `pickCity(id)`: ignores re-click of the current one; sets city, note; unsafe → `mistakes += 1`.
- "Напред ➜"/"Запази профила" enabled (`canNext`) only when: steps 1–3 → a **safe** option is selected; step 4 → `city === 'fake'` AND no unsafe field (school, phone) ticked AND city not 'real'. Hobby is optional.
- Note banner under the options: `✔ {text}` (green) if safe, else `🤔 {text}` (amber). RobotTip: at step 4 while the city is not the made-up one → "Ако полето е задължително, напиши измислен град! Така никой не знае къде живееш."; otherwise, if the latest note is unsafe → "Не е беда, можеш да промениш избора си!".
- Keys: **1–5 / Numpad1–5**: steps 1–3 pick option k; step 4: 1/2 pick city, 3/4/5 toggle school/phone/hobby. **Enter**: step 5 (done) → finish; else `next()` if allowed.
- Done screen (step index 4): banner "✔ Профилът ти е безопасен!", RobotTip "Браво! Измислено име, рисуван герой, само приятели и никакви лични данни — така си {защитен / защитена}.", button "Готово!" → `onFinish(mistakes === 0)`.

### 10.3 Preview card (`.mx-profile`, 15em wide column)
- Border `#8fc3ff`; turns red (`mx-profile-risk`, glow `rgba(255,90,90,.5)`) when anything currently selected is unsafe; turns green (`mx-profile-safe`, glow, pop-in) on the done screen with a green pill badge "🛡 Безопасен профил" (shield icon).
- Avatar circle 6em (white border): selected avatar SVG or a "?" placeholder (`NoAvatar`: bg `rgba(150,190,255,.25)`, "?" 40 px `#9fc4ff`).
- Nickname (1.15em bold) = chosen option text or "— име —".
- Visibility line: safe → "👥 Само приятели"; unsafe → "🌍 Публичен"; none → "👁 Кой ме вижда?".
- Fields list ("**Град:**", "**Училище:**", "**Телефон:**", "**Хоби:**"): `Град` shows the chosen city value only from step 4 on, else "—"; school/phone/hobby show values only when ticked (and step ≥ 4); unsafe values red `#c4202a`, empties grey `#8a9bc4` "—".
- **Safety meter** "🛡 Защита": 4 segments; `score` = (nickname safe) + (avatar safe) + (visibility safe) + (step ≥ 4 AND city === 'fake' AND no unsafe field). Label/color: score ≤ 1 → "Ниска" `#e5454c`; 2–3 → "Средна" `#ffb13c`; 4 → "Висока" `#3fc656`; first `score` segments lit with glow.

### 10.4 Avatar SVGs (all viewBox `0 0 100 100`)
- **PhotoAvatar** (aria "Истинска снимка"): bg `#cfe3ff`; orange shoulders `#e4572e`; face `#f6c9a0` (50,42 r22); brown hair `#5a3a22`; dot eyes `#222`; smile `#a24a2e`.
- **CartoonAvatar** ("Анимационен герой"): bg `#d7c7ff`; blue ears `#2f6fe0`; blue round body `#4b9bff` (50,56 28–30 radii) with light belly `#bfe0ff`; big white eyes with navy pupils `#1b2a5a`; nostrils; smile.
- **HouseAvatar** ("Снимка пред къщата"): bg sky `#bfe6ff`, grass `#6cc46a`, house `#f4d9a8` with red roof `#c4533d`, brown door `#7a4a2a`, windows `#9fd4ff`, white number plate with "12".

---

## 11. Mission 9 (stage 3) — "Снимката издава" — `Mission9.tsx`

- id 9, header icon `world_map`, title **"Мисия 3: Снимката издава"**, subtitle "Намери всичко, което издава къде живееш и учиш.", header extra = counter pill "Намерени: **{n}/5**" (gold border, aria-live polite).
- Type: hidden-object game on an SVG "selfie in front of a house" (viewBox `0 0 720 450`, `width:100%`, `max-height:52vh`, rounded frame border `.18em #8fc3ff`), then a 3-way decision about the photo.
- Phase A (find): tap the 5 clue hotspots in any order. Tapping a **decoy** costs a mistake. A "💡 Подсказка" button gives a hint (also a mistake for "perfect"). Phase B (decide) appears when all 5 are found.
- Bar under the picture (phase A): RobotTip with the current message (left) and a small button **"💡 Подсказка"** at the right (stacks under 720 px).
- Initial message: "Намери 5 скрити неща, които издават къде живееш и учиш. Докосни ги!"

### 11.1 Clues (hotspot ellipse `cx, cy, rx, ry`; label pill centre `lx, ly`)
| id | Label (pill text) | cx | cy | rx | ry | lx | ly | Tip shown on find | Hint text |
|---|---|---|---|---|---|---|---|---|---|
| num | Номер на къщата | 182 | 252 | 34 | 34 | 120 | 205 | Номерът на къщата показва точния ти адрес! | Погледни стената до вратата на къщата. Има ли нещо с цифри? |
| logo | Училище | 300 | 288 | 32 | 28 | 300 | 345 | Логото на тениската издава в кое училище учиш. | Какво има на тениската на детето? |
| sign | Име на улицата | 496 | 207 | 76 | 30 | 496 | 165 | Табелата с улицата казва къде живееш или си. | Търси табела на тънък стълб вдясно. |
| tag | Къде си | 108 | 38 | 100 | 26 | 330 | 38 | Етикетът за локация показва къде точно си {бил / била}. | Погледни горния ляв ъгъл на снимката. |
| plate | Номер на колата | 580 | 389 | 54 | 24 | 580 | 340 | Номерът на колата може да се свърже със семейството ти. | Погледни колата вдясно. Има ли нещо с букви и цифри? |

On find of the 5th clue the message is `{tip} Намери всичките 5!`; otherwise just the tip.

### 11.2 Decoys (transparent hotspots, drawn **under** the clue hotspots in z-order)
| id | Shape | Flash rect (x,y,w,h) | Name used in message |
|---|---|---|---|
| sky | rect (0,0,720,95) | 0,0,720,95 | небе |
| tree | circle (637,185) r62 | 575,123,124,124 | дърво |
| cat | rect (50,355,85,50) | 50,355,85,50 | коте |

Tapping a decoy: `wrong += 1`; a red dashed flash rectangle (`rx 14`, fill `rgba(255,60,60,.18)`, stroke `#ff4a4a` 5, dash `10 7`) fades out in 0.9 s; message `Тук няма тайна — това е {име}. Опитай пак!` (not shown after all found).

### 11.3 Hint
`hint()`: choose a random not-yet-found clue; `hinted = true` (permanent loss of "perfect"); message = that clue's hint text; a dashed pulsing yellow ring (`#ffd75a`, stroke 5, dash `10 7`, radii + 8) is drawn around it for **3500 ms** (timer cleared on unmount / new hint / when that clue is found). Tapping an already found clue does nothing.

### 11.4 Found marks
For each found clue (drawn above everything, `pointer-events: none`, pop-in): red ellipse around it (`rx+6`, `ry+6`, stroke `#ff2d2d` 5, fill `rgba(255,40,40,.12)`) and a label pill centred at (lx, ly): width `label.length × 9.5 + 22`, height 30, rx 15, fill `#d9232d`, white stroke 2, text 16 px 900 white at `y = ly + 6`.

### 11.5 Scene drawing order (SVG, all coordinates in the 720×450 space; font Nunito)
1. Sky rect gradient `#7cc4ff → #d6efff`; sun circle (650,50) r28 `#ffe27a`; cloud ellipses (480,55 46×16) and (510,45 30×18) white α.95.
2. Grass rect y365 h85 `#7ccb6a`; road rect y400 h50 `#6b7280`; three white dashes (x 40/180/320, y422, 60×6).
3. House: wall rect (40,130) 340×240 `#f4d9a8`; roof path from (20,135) via apex (210,35) to (400,135) `#c4533d`; door rect (70,250) 64×120 `#7a4a2a` with knob (122,315) r4 `#ffd75a`; windows (70,170) 80×62 and (260,170) 90×62 fill `#9fd4ff` white stroke 5, mullion at x305.
4. **House number plate**: rect (158,230) 48×44 white, stroke `#14264f` 3, text "12" 30 px centered at (182,262).
5. Tree (decoy): trunk rect (628,215) 18×140 `#7a4a2a`; foliage circles (637,185) r62 `#3f9c4a`, (600,215) r34 and (676,212) r32 `#4fb35a`.
6. Street sign: pole rect (491,225) 9×145 `#8a94a8`; board rect (432,186) 128×40 rx6 `#1f6fd0` white stroke 3; text "ул. Липа" 22 px white at (496,214).
7. Cat (decoy): orange `#f0a04b` body ellipse (85,392 26×15), head (108,378) r13, ears, eyes, tail stroke.
8. Car: roof/window shapes; body rect (480,360) 236×52 rx14 `#d9363e`; windows `#bfe3ff`; wheels (534,414) and (664,414) r18 `#222` with hubs `#aaa`; **plate** rect (534,374) 94×30 white, stroke `#14264f`, text "СА 1234 АВ" 13 px (textLength 76) centred at (581,395).
9. Kid: legs `#2d4a9c`, yellow shirt `#ffd75a` (path from (255,332)), arm to phone (345,258)→(385,218), phone rect black, head circle (300,195) r46 `#f6c9a0`, brown hair `#5a3a22`, eyes (284,198)/(316,198) r5, smile, cheeks `#ff9aa0`; **school logo** on shirt: circle (300,288) r26 white, stroke `#1f55c9` 4, text "125" (y285) and "СУ" (y300) 13 px `#1f55c9`.
10. **Location tag** overlay: rounded rect (14,16) 190×44 rx22 `rgba(20,30,60,.78)`, text "📍 Парк Липа, София" 19 px white centered at (108,45).
11. (After choice 2 only) crop/blur overlay.
12. Hotspots (see above) and found marks. After choice 2 (crop) the hotspots, decoys and found marks are removed.

### 11.6 Phase B — decide (after 5 found)
RobotTip text depends on `choice`:
- none: "Браво, намери всичко! Заедно тези следи показват къде живееш и учиш. Какво ще направиш със снимката?"
- 0: "Опа! Така всеки може да разбере къде живееш, къде учиш и къде си в момента. Избери по-безопасно!"
- 1: "Много добре! Изрязахме снимката и размазахме логото — така не издава нищо. Можеш да я споделиш само с близки."
- 2: "Също добър избор! Ако не си {сигурен / сигурна}, по-добре не публикувай и попитай родител."

Three blue `AnswerButton`s (key hints 1–3; keys Digit/Numpad 1–3 work only when all found): **0 "Публикувай я така"** (unsafe), **1 "✂️ Изрежи и скрий детайлите"** (safe), **2 "Не я публикувай"** (safe). State: chosen 0 → `wrong` (red) — and the buttons stay enabled so the kid can choose again (`mistake = true` is set on choosing 0); chosen 1/2 → that one `correct`, the rest `dim`, buttons disabled (`safeChoice`). Once a safe choice is made, a green "Готово!" button appears (Enter also finishes).
- **Crop animation** (choice 1 only, 1 s): the SVG shows a blurred grey ellipse over the school logo (ellipse (300,288) rx40 ry36 fill `#9aa6c0`, Gaussian blur stdDeviation 9, pop-in 0.8 s after 0.3 s) and four dark panels (fill `rgba(10,20,44,.9)`) slide in from top/bottom/left/right leaving a clear window `HOLE = {x:225, y:95, w:170, h:290}` (panels: top 0,0,720×95; bottom y385 h65; left x0,y95 w225,h290; right x395,y95 w325,h290; slide distances 95, 65, 225, 325 px) with a dashed gold frame `#ffd75a` (stroke 4, dash `14 8`) fading in.
- **Perfect** = `!mistake && wrong === 0 && !hinted` → `onFinish(...)` on "Готово!".

---

## 12. Mission 10 (stage 1, shown as "Мисия 4") — "Двойна защита" — `Mission10.tsx`

- id **10**, belongs to **stage 1** (the 4th Academy station, purple at (10.8, -9.0)); header icon `locked`, title **"Мисия 4: Двойна защита"** (hard-coded; the 4th mission of stage 1), subtitle "Паролата е първата ключалка, а кодът — втората.". Added later (2026-12-11).
- Type: 4 steps in a row — (1) switch on 2FA with a parent, (2) practise logging in with an SMS code, (3) scenario "someone knows your password", (4) scenario "a friend asks for your code". `Dots(4)` with `results[step]` (null until step done). Steps 1–2 cannot be failed except the keypad (step 2) which records a mistake on a wrong digit; scenarios 3–4 are fail-able. Perfect = all four results `true`.
- General: after a step finishes (`done = true`) feedback + a green "Напред ➜" button (last "Готово!") appear at the bottom; **Enter** = next (and, in step 2 before login, Enter = press "Вход").
- Constant `TWO_LOCKS` = "Кодът е втора ключалка! Дори някой да знае паролата ти, без твоя телефон и кода не може да влезе."

### 12.1 Step 1 — settings (question "1. Включи двустепенната защита")
- Account card (`.mx-acct`, white-ish): avatar 🐲 in a round pale-blue chip, name "СинДракон77", sub "Настройки на акаунта". Row: shield icon (🔓 off / 🛡️ on, glows green when on), label "Двустепенна защита: Изключена|Включена", hint "Натисни превключвателя, за да я включиш." (off) / "Акаунтът ти има две ключалки!" (on), and a toggle switch (`role="switch"`, aria-label "Двустепенна защита", 4em × 2.2em, grey `#9aa8c8` → green `#3fc656`, knob slides 1.8em in 0.25 s). Row turns green (`#d6f7de`, border `#4fd35f`, glow) when on.
- Pressing the switch (disabled when already on or while the ask box is open) opens the **parent box** (yellow `#fff3d1`, border `#ffcf5a`): title "🙋 Помоли родител да потвърди", sub "Настройките за защита се променят заедно с възрастен.", buttons "👨‍👩‍👧 Родителят потвърждава" (autofocus, green) and "Отказ" (small). Confirm → `ask=false, on=true`, step finished (`results[0] = true`).
- Robot tip before: "Важни настройки за защита включваш заедно с родител. Докосни превключвателя!" After: banner "✔ Двустепенната защита е включена! Родителят помогна." + RobotTip(TWO_LOCKS).

### 12.2 Step 2 — login practice (question "2. Влез в акаунта с код")
- Left card `.mx-login`: avatar 🐲 + "Вход в играта"; label "Потребителско име" + field "СинДракон77"; label "Парола" + masked field "●●●●●●●●●●" (10 bullets, aria "Паролата е попълнена"); button **"Вход"** (autofocus) — until pressed. After pressing: text "🔒 Паролата е вярна. Сега въведи кода от SMS!"; after the code is complete: "Влезе успешно! 🎉" (green, 1.4em).
- After "Вход" a right column appears: an **SMS phone** (`Sms` component: phone frame with header bubble 💬, sender "Игра · Защита", app label "SMS"; bubble text "Твоят код за вход:" followed by the code formatted `XXX XXX` in `#1f55c9` 1.6em with letter-spacing .12em; slide-in), six **code boxes**, and a **keypad**.
- **Code generation**: `randomCode()` = 6 digits: first digit 1–9 (`1 + floor(rand·9)`), remaining five 0–9; generated once per mission mount (`code`); `fmt(c) = c[0..3] + ' ' + c[3..]`. A second independent code (`alarmCode`) is generated for the scenario SMS.
- Code boxes: 6 boxes (2.1em × 2.6em); typed ones green (`#d6f7de`/`#4fd35f`), the next empty one gets a gold glow (`mx-codebox-now`) until done. Wrapper shakes (alternating `mx-shake-0/1`) on a wrong digit.
- Keypad: 3 columns of 3.4em blue keys: `1 2 3 / 4 5 6 / 7 8 9 / (empty) 0 (empty)`. Physical keys: any **Digit0–9 / Numpad0–9** during step 2 after login also types. Every digit press plays sfx `tap`.
- Digit logic (`tapDigit(d)`, only when step 2, logged in, not done): if `d === code[typed.length]` → append; when all 6 typed → step finished (`results[1]` set to `true` only if it was still `null`, so a previous mistake stays `false`); else `results[1] = false`, shake, typed text unchanged (the kid just tries again). While `results[1] === false` and not done, banner "🤔 Не е тази цифра. Погледни кода в SMS-а и опитай пак!" (amber).
- Robot tip: before login "Паролата вече е попълнена. Натисни „Вход“!"; after login "Кодът идва само на твоя телефон. Докосни цифрите една по една."; done → banner "✔ Паролата и кодът заедно отвориха акаунта!" + RobotTip(TWO_LOCKS).

### 12.3 Steps 3 and 4 — scenarios (question `{step+1}. {title}`)
Layout: grid `1fr | 17em`: left the scenario card (emoji, title, text, optional chat bubble), right the SMS phone (`Sms from "Игра · Защита", text "Твоят код за вход:", code = alarmCode`); step 3 phone uses the **buzz** animation (vibrates left–right–rotate, 0.5 s × 3 starting at 0.15 s), step 4 the slide-in. Then 3 answer buttons (badges A/B/C all neutral `#2d6fe0`; hints 1–3; blue until answered, then green/red/blue-dim as in M3), banner, tip, next. **Options are shuffled per scenario** (`shuffledOrder()` random permutation, no constraint). Keys: 1–3 / Numpad1–3 / A–C answer; Enter = next. Banner: good `✔`, half `🤔`, bad `✖` + feedback. Result for the step = `kind === 'good'`.

**Step 3 (scenario 1)** — emoji 📳, title "Някой знае паролата ти!", text "Телефонът ти избръмча. Получи код за вход, но ти не си {влизал / влизала} в играта!"
| Option | Kind | Feedback |
|---|---|---|
| Ще дам кода, ако някой го поиска. | bad | Опа! С кода непознатият ще влезе в акаунта ти. Кодът е само твой. |
| Ще го игнорирам. | half | Добре, но… паролата ти вече е позната на някого. Кажи на родител и сменете паролата! |
| Ще кажа на родител и ще сменим паролата. | good | Точно така! Кодът те спря, а новата парола ще затвори вратата за непознатия. |

Tip: "Код, който не си {поискал / поискала}, значи, че някой се опитва да влезе с твоята парола. Кодът не се дава на никого — кажи на родител и сменете паролата!"

**Step 4 (scenario 2)** — emoji 💬, title "Съобщение от „приятел“", text "В чата на играта ти пише някой, който се представя за твой приятел.", chat bubble: name "приятел" + "Прати ми кода, който ти дойде, бързо!"
| Option | Kind | Feedback |
|---|---|---|
| Ето го — пращам го веднага. | bad | Опа! Дори „приятел“ не трябва да знае кода ти. Може да е измамник. |
| Кодът е само мой — никога не го давам! | good | Точно така! Кодът е тайна и не се споделя с никого. |
| Ще го пратя само на теб. | bad | Не е добре. „Само на теб“ пак е споделяне — после измамникът влиза в акаунта ти. |

Tip: "Кодът е като ключ само за теб. Никога не го давай — нито на „приятел“, нито на когото и да е! Така измамниците се правят на приятели."

(Scenario 2 has two `bad` options and no `half`.)

- Finish: on step 4's "Готово!" → `onFinish(results.every(r => r === true))`.

---

## 13. Rebuild checklist (in order)

1. Add `MissionId` 1..19, `activeMission` UI state, `openMission/closeMission`, input blocking while a mission is open; `STAGE_MISSIONS` map (1:[1,2,3,10], 2:[4,5,6], 3:[7,8,9]); `completeMission` with first-time-only rewards (+100 XP, +25 coins, +1 gem if perfect) and stage completion/unlock.
2. Build `MissionHost` + `Panel` (backdrop z-index 20, dialog panel with `em` scaling, Esc/X close, dev shortcuts) and the `ResultScreen` (stars, reward chips, practice note, gem hint, stage celebration, `coin`/`fanfare` sfx).
3. Build shared UI: `useKeys`, `MissionHeader`, `Dots`, `RobotTip`, `AnswerButton` (+ states), feedback banners, `Confetti`; wire the feedback-class → `correct`/`wrong` sound observer.
4. Implement the `g(m, f)` gender helper and apply it to every gendered string listed above (M1 tip 2, M5 mail 1, M6 turn 2, M7 card 9, M8 done tip, M9 tag tip + choice-2 tip, M10 scenarios 1, results note).
5. M1: six fixed weak/strong cards, two fixed buttons, keys 1/A and 2/B.
6. M2: chip builder (word pool 16 → 8 shown, 3 digits, 5 symbols, caps 4/2/2), toggle/undo/shuffle, four rules, meter levels and colors, Done only when strong; always perfect.
7. M3: scammer SVG avatar + speech bubble, 3 timed scenarios (15 s, 100 ms tick, timeout fails the mission via `MissionFailed`), option shuffle with "correct letter not identical in all three", neutral A/B/C badges.
8. M4: phone lock-screen notification, verdict buttons (shuffled order), segment model with flags/decoys/hover tooltips, 4 messages, TruthCard, mistake accounting; plus the 4-scroll gating and notice board in the town.
9. M5: inbox list with open/trash choices (shuffled order per mail), `GameMailCard` (identical real/fake except address and link), `InfoStrip`, animated removal and folder counters, per-mail result dots.
10. M6: chat UI with the Gamer SVG, 5 shuffled-option turns that escalate, final "Блокирай" + "Кажи на възрастен" step (both required), chat log building rules.
11. M7: shuffled 10-card deck, share/secret buttons, fly animation by pick direction.
12. M8: four-step profile builder with live preview, safety meter, mandatory-city rule (fake city "Вълшебноград ✨" required, real city/school/phone block progress), mistake counting on every unsafe pick.
13. M9: SVG selfie scene with exact coordinates, 5 clue hotspots + 3 decoys (z-order: clues above decoys), found marks, random-hint ring (3.5 s), decision step with crop/blur animation; perfect = no hint, no decoy tap, no "publish as is".
14. M10: settings switch + parent confirmation, login practice with 6-digit random code, keypad + keyboard digits with `tap` sound and shake on wrong digit, two shuffled scenarios; title string "Мисия 4: Двойна защита".
15. World entry: stations at the listed coordinates (radius 3.1, E key, labels), the hooded NPC (opens M3), the Gamer NPC (opens M6), the 4 scrolls + notice-board gate for M4.
16. Numbering is per stage everywhere (panel titles, station signs, robot hints): stage 2 = Мисия 1–3 (M4–M6), stage 3 = Мисия 1–3 (M7–M9).
