# SPEC: Karo Desk film (storyline A, "Marked in red pen")

GOAL:    A Kenyan parent remembers that Karo Desk marks a Grade 10 admission letter against the Ministry's caps, asks the school itself whether the letter and its account are real, and never touches money.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps, H.264 MP4, plus .srt subtitles and a 1280 x 720 thumbnail.
TIME:    103.5 s x 30 = 3105 frames. Narration is the clock; cuts on phrase ends.

## Narration placement (absolute seconds; files unchanged from `../narration/`, Kokoro af_heart)

| Line | File | Starts | Ends | Phrase starts inside the line (s) |
| ---- | ---- | ------ | ---- | --------------------------------- |
| s1 | s1.wav | 4.00 | 19.53 | 0, 3.87 ("with a fee structure…"), 5.95 ("The Ministry caps…"), 8.86 ("but extra levies…"), 12.62 ("Karo Desk checks…") |
| s2 | s2.wav | 20.00 | 39.78 | 0, 2.40 ("for a Category A…"), 4.69 ("Its agents…"), 7.54 ("and the page's code…"), 12.87 ("The letter asks…"), 16.70 ("tuition,"), 17.58 ("and three levies…") |
| s3 | s3.wav | 40.20 | 50.06 | 0, 2.90 ("a fictional demo school."), 4.66 ("The admission number…"), 8.84 ("never in the chat.") |
| s4 | s4.wav | 50.50 | 66.27 | 0, 3.28 ("It asks before…"), 6.14 ("The codes and…"), 9.70 ("so no AI model…"), 12.24 ("The letter is genuine,"), 13.74 ("but the account…") |
| s5 | s5.wav | 66.70 | 79.63 | 0, 2.94 ("without the things…"), 5.21 ("Tell it the learner…"), 7.28 ("and it finds…"), 10.85 ("It never applies…") |
| s6 | s6.wav | 80.10 | 88.57 | 0, 3.24 ("the page itself asks first."), 5.45 ("It never takes money…") |
| s7 | s7.wav | 89.00 | 99.88 | 0, 5.54 ("Both sites pass…"), 8.67 ("Karo Desk."), 9.78 ("Built by Rytrix.") |

Cold open 0–4.0 s has no voice. End card holds 99.88–103.5.

## LOOK: the school exercise book

- **Paper:** Karo's `#f7f8fc` with ruled lines `#dfe4f3` every 44 px and the red margin `#d9534f` (2 px, 160 px from the left edge), a 1.5 % paper-fibre noise. Every 2D world sits on this paper; there is no dark ground anywhere in this film.
- **The desk** (3D only): warm wood `#b07a4a` to `#8a5a34` with a procedural grain (seeded noise in a canvas texture), morning window light from the left: key `#fff4e0` at 30° elevation, intensity 2.4, soft shadows (PCFSoft, radius 6), a cool fill `#dfe8ff` at 0.4. Depth of field on the letter's focus line.
- **Inks:** navy ballpoint `#1d2550` for everything read; **red pen** `#d9534f` for marks the check makes (strikes, totals, circles); gold `#f2a93b` once a shot as the focus (a highlighter swipe); green `#145c37` only for "genuine" and "within the cap".
- **Type:** display "Palatino Linotype" (local font face, the site's own `--serif`) 700 at 100–120 px; hand marks in a pen stroke drawn as SVG paths (no handwriting font); body "Segoe UI" 600 at 34–40 px; figures in "Cascadia Mono"/Consolas 600. Captions: Segoe UI 600 40 px, navy `#1d2550` on a paper `#ffffff` band at 94 % opacity with a 6 px red margin bar on its left, bottom 9 %, max 2 lines.
- **Product footage:** flat, in a browser frame drawn in Karo's tokens: 14 px radius, toolbar `#eceef7`, dots `#d5d9ea`, the real URL (`karo-desk.vercel.app`, `tausi-ridge.vercel.app`) in a pill in monospace 18 px `#3a4270`. Shadow 0 24 px 60 px rgba(29,37,80,0.22). The window lies on the exercise-book paper like a printed page.
- **Callouts:** red-pen marks drawn on around the real UI element (a hand-drawn ellipse or underline as an SVG stroke, 4 px, `#d9534f`, drawn on in 0.3 s), with a short handwritten-style label in Segoe UI 700 30 px red. They live inside the camera wrapper so they track the UI.

## OBJECTS

- **The admission letter** (3D, three.js): an A4 sheet (0.21 x 0.297 scale x 4) with a slight curl (a bent plane, 24 x 32 segments), lying on the desk with a soft contact shadow. Its texture is a canvas built from real material only: the Tausi Ridge letter as captured from `tausi-ridge.vercel.app` (header, learner, admission number, check code), and the fee lines exactly as Karo Desk's Achieng sample lists them, with the total KES 65,254. The canvas carries "(fictional)" as the site does. Red-pen strikes and the margin total are drawn onto the same canvas texture from timeline time.
- **The red pen:** a simple cylinder pen with a red cap, casting a shadow, which moves along each strike as it is drawn (its tip follows the stroke path).
- **The envelope** (2D, paper world): a navy-lined paper envelope sealed with a gold sticker "private context"; it carries the codes out of the letter and comes back with the school's record; a speech bubble labelled "AI model" sits beside its path and stays empty.
- **The school's own page:** real footage of `tausi-ridge.vercel.app`, maroon `#6b1f3a` world.

## MOTION

- Eases: arrival `expo.out`, camera `power2.inOut`, zoom-through `power3.in`; pen strokes linear in length (constant pen speed, 900 px/s), each with a 2-frame ink settle. Stamps: 3-frame press (scale 1.12 → 0.98 → 1.0), damping 0.8.
- Camera dives: 0.7–0.9 s, from 1.0 to 2.6 scale onto one line, motion blur on.
- Titles per word, 0.1 s apart, from light grey `#c9cde3` to navy, no translate.

## SHOTS

| # | Frames (s) | Hero move | What the viewer reads | Sound | Hand-off |
| - | ---------- | --------- | --------------------- | ----- | -------- |
| 1 | 0–4.0 | 3D: the letter on the desk, camera at 35° settles; the pen strikes the over-cap lines (0.6–2.4 s) and writes "−11,700" in the red margin (2.4–3.4 s) | the struck lines, "KES 65,254", the margin total | pen scratches, paper slide, bed enters soft | camera holds |
| 2 | 4.0–16.6 | camera drifts across the letter (8° tilt, 0.6 % push a second) while s1 speaks; on "fake school accounts" (12.9 s) the account line on the letter gets a gold highlighter swipe | "Fee structure attached", the account line | highlighter swipe | camera rises to top-down |
| 3 | 16.6–19.9 | top-down: "Karo Desk" is written onto the ruled paper in navy (per word, on its name at 16.6 s), with the line "checks the letter before you pay" | "Karo Desk" | pen | the paper slides left and becomes the browser window's page |
| 4 | 19.9–39.8 | footage s2: chat → the fee check; dive onto the verdict "KES 11,700 above the Ministry's maximum" (32.9 s); red strikes drawn over the four real flagged lines as the voice names tuition and the levies (36.7–39.5 s) | the verdict, "Category A boarding", the struck lines | key ticks, pen scratches (two takes, rotated) | the account line on the page lifts out |
| 5 | 39.8–50.1 | footage s3: the school's own site in its maroon world; the letter opens, the two codes highlighted; the codes typed on Karo's page (48.0 s) | "TRS/G10/27/0417", "TR-K7Q4", "never in the chat" | key ticks | the codes slide into the envelope |
| 6 | 50.1–66.3 | footage: consent card push-in ("may use up to 15,000 of your AI tokens" circled in red, 53.8 s), Allow; paper world: the envelope travels from Karo's page to the school's and back, past the empty "AI model" bubble (56.6–62.4 s); footage: the school's answer, "Genuine letter, but the account on it is not the school's" (62.7–66.3 s), green tick and red cross stamped | the two stamps: GENUINE, NOT THE SCHOOL'S ACCOUNT | click, paper slides, riser into the stamps at 62.6 s, stamp ×2 | the page scrolls to the budget |
| 7 | 66.3–79.9 | footage s5: "Cash needed by reporting day" punch-in; the bursaries list with NG-CDF; kinetic line "Never applies. Never pays." on 77.6 s | the cash figure, "NG-CDF" | pops on the figures | the "Make it final" button grows into the dialog |
| 8 | 79.9–88.8 | footage s6: the page's own dialog, punch-in on its total check and "Make it final"; "No money. No PINs. No passwords." per word on 85.6 s | the dialog, the KD-2027 report number | click, stamp | camera pulls back onto the paper |
| 9 | 88.8–97.5 | paper world: the public fee checker `ke_school_fees` written as a ruled ledger of who calls it (Karo Desk's page, the school's bursar view, the "Fee helper" example, any school or bursary site); the example caller's own `fees_caller.network.json` slides in with its three real lines, each `ke_school_fees` highlighted (88.8–93.3); then the real checker lines from `evidence/conformance-karo-desk.txt` print, 27 PASS and one INFO (P2, no key set), "Result: PASS" stamped red for karo-desk, then for tausi-ridge (93.5–96.3) | "ke_school_fees", the hostnames, "PASS" stamped red | key ticks, stamp | the page clears to the paper |
| 10 | 97.5–103.5 | the Karo Desk mark (the site's own `favicon.svg`) pressed like a stamp on "Karo Desk." (97.67 s in the voice), the wordmark written in, the URL underlined in red pen, then a rule and "Built by Rytrix" on 98.78 s, `rytrix.co.ke` | "Karo Desk", "karo-desk.vercel.app", "Built by Rytrix" | stamp, bed resolves, 1.5 s fade to the blank page | end |

## BANNED

The spec.md defaults, plus: any dark ground; 3D spaces that look like the Ushuru film (no studio sweep, no data arcs in space, no plinths); glow, particles, glass; a handwriting font (marks are strokes); product UI tilted in 3D; any invented screen, figure or result; government crests or payment-brand marks; the logo before the end card; the same pen-scratch take twice in a row.

## QA

Contact sheet every 2.5 s. Must show: 0.5 s (letter on the desk), 3.5 s (red strikes and −11,700), 13.0 s (account line highlighted), 17.5 s (Karo Desk written), 33.5 s (verdict), 38.5 s (strikes on the real flagged lines), 46.0 s (the school's site and codes), 54.0 s (consent card, 15,000 circled), 59.0 s (envelope past the empty AI bubble), 64.0 s (GENUINE and NOT THE SCHOOL'S ACCOUNT), 75.0 s (bursaries), 84.0 s (dialog), 96.5 s (PASS), 102.5 s (end card).

## Build notes (22 Dec)

- Scenes written: letter (3D desk), title, check, school, consent, envelope, answer, budget, final, ledger, endcard, captions. `npx hyperframes lint`: 0 errors, 0 warnings; every scene script and `assets/js/*.js` parse with `node --check`. Nothing has run in a browser yet: the first snapshot pass (Wed 23 Dec 09:30+) is also the first runtime test of `desk.js`.
- Footage in `assets/footage/` is still the OLD 1280x720 recording (placeholders). Re-record Wed at 1600x900 CSS px, then re-time every `data-media-start`, mark rect and camera rect against the new takes. The new takes must show: the consent card with its token line (the live card now reads "may use up to 15,000 of your AI tokens", which the mark's note quotes; confirm it in the new take), the flagged rows of the fee table, the answer box, the budget and bursaries, the final dialog and the report number.
- `assets/stills/karo-check.jpg` and `tausi-letter.jpg` (used on the envelope cards) come from the old footage; replace them from the new takes.
- Captions: `py -3 tools/make_captions.py captions.json` writes `compositions/captions.html` and `out/karo-desk-film.srt` (31 cues). The tool now matches each pause to the nearest word gap, preferring punctuation, so a breath mid-sentence no longer shifts the next lines. Burned-in captions drop where a title says the same words (16.6–19.6, 77.4–79.7, 85.4–88.6, end card).
- Sound effects: 61 cues, all synthesised locally by `py -3.12 tools/make_sfx.py assets/sfx` (seeded, no downloads; spectrograms checked, no end clicks). `sfx-cues.json` lists them in absolute seconds; `py -3.12 tools/place_sfx.py sfx-cues.json` writes the block between the SFX markers in `index.html`, one lane free at a time, no take twice in a row. Re-run it after any re-timing.
- Music bed: not placed yet. Waiting on Ryan: two CC0 tracks (needs his yes to download) or a locally made bed by Wed 12:00. Duck it under the voice.
- YouTube title, description and chapters: `YOUTUBE.md` (music credit still a placeholder).
