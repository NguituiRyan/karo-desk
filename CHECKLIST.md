# What only Ryan (or the coordinator with him) can do, with dates

All times are Nairobi (EAT). Hard deadline: **Mon 11 Jan 2027, 19:00**.

| # | Do this | By | Why only you |
|---|---|---|---|
| 1 | **Pick the video voice.** The default cut is Kokoro `af_heart` (`video/out/karo-desk-demo.mp4`, 1:40). A Kenyan English cut, as on Ushuru Desk, is ready too (`video/out/kenya/karo-desk-demo.mp4`, 1:43). | Mon 4 Jan | Taste. |
| 2 | **Upload the chosen cut to YouTube, Public**, with the title and description in `SUBMISSION.md` §8. Optionally add the matching `.srt`. | Thu 7 Jan | Your YouTube channel. |
| 3 | **Fill in the Devpost form and submit** a second project, from `SUBMISSION.md`. Upload the gallery images one at a time, in order. | Thu 7 Jan | Your Devpost account. |
| 4 | **Strongly recommended:** a low-limit model key, so the agents can be tested on a real small model as judges will use them (a free OpenRouter key costs nothing; an Otari key also runs the check's P2). It goes in `.env` only, never in git. Any spend needs your OK. So far every flow has been tested with the scripted demo model only. | Sun 27 Dec | Your account and money. |
| 5 | *Optional:* add a subdomain such as `karo.rytrix.co.ke` (CNAME `karo` → `cname.vercel-dns.com` at HostAfrica). If we switch the submitted URL, the partner links and the bridge's allowed origins get updated first. | Sun 3 Jan | DNS is at your registrar. |
| 6 | *Optional:* pick a licence for your code. With no licence file, others may read it but not reuse it; the vendored runtime keeps its Apache-2.0 licence. | any time | Your IP. |
| 7 | **Keep both sites live**, unchanged in substance, until at least **Tue 19 Jan, 04:00**. Don't delete the Vercel projects `karo-desk` and `tausi-ridge`. | 19 Jan | Your Vercel account. |
| 8 | If it wins: sign the affidavit and the W-8BEN in your own name. | late Jan | Legal. |

## Already done

- Both sites live on Vercel: https://karo-desk.vercel.app/ and https://tausi-ridge.vercel.app/.
- Official Stage 1 check: **PASS** on both (`evidence/`). Karo Desk: P1 and P3 to P6 pass; P2 skipped for want of a key. Judges' batch mode from a Devpost-style CSV: PASS (`evidence/judge-batch/`).
- The letter check between the live sites is tested end to end, both directions (Karo Desk → school; school's bursar → `ke_school_fees`).
- 22 automated tests pass (`npm run check`).
- Every demo flow passes on a real model (Claude Haiku 5.5) on the live sites: `node tests/real-model.mjs karo` (needs `ANTHROPIC_API_KEY` in `.env.local`, never committed).
- Stage 1 P2 passes with an Anthropic key on a local copy whose manifest names Anthropic as `byok_router` (`evidence/*-p2-anthropic-variant.txt`).
- Both sites checked at 375 px: no sideways scrolling; "Built by Rytrix" in every footer, 404 pages included.
- Public repo: https://github.com/NguituiRyan/karo-desk. No secrets, and no personal email, in any file or commit; opens signed out.
- Fee figures checked against the Ministry's 2027 circular itself (`research/school-fees-2027.md`); every school, family, bank and account is fictional and labelled.
