# Karo Desk — check the admission letter before you pay a shilling

An entry for the **Open Agentic Web Challenge** (Cognizant, Devpost, 2026–27).

**Live site:** https://karo-desk.vercel.app/
**Partner site (a fictional demo school):** https://tausi-ridge.vercel.app/
**Source code:** https://github.com/NguituiRyan/karo-desk

Every January, about a million Kenyan families get a senior-school admission letter with a fee structure attached. In January 2027 it is the **Grade 10** intake, the second Competency-Based Education cohort. The Ministry of Education caps what a public school may charge parents, and says no Board of Management may add unapproved levies. Parents still find development levies, "remedial" fees and tuition on the letter. Fake letters and fake school accounts circulate in WhatsApp groups every reporting season, and parents rarely know about the bursaries they could ask for.

Karo Desk is an **open agentic website** that reads the fee structure on a child's admission letter and checks every line against the Ministry's 2027 rules for the school's category. With the parent's OK, its agent asks **the school's own agentic website** whether the letter is genuine and which account is really the school's. Then it plans the cash needed by reporting day, and finds the bursaries that fit the family. **It never pays, never collects and never applies for anything:** the parent does that, with a report they can show the school.

All schools, families, banks and accounts on both sites are made up and labelled as such. The fee rules are real: each names its source (see [research/school-fees-2027.md](research/school-fees-2027.md)).

---

## For judges: testing it in five minutes

No key is needed. With no key, a **scripted demo model** on the site (`/api/demo/v1`, the manifest's router, marked "MOCK LLM") runs the same network and tools, so you can see every flow. To use a real model, open **AI model settings** in the chat and add your own key. It goes only to the model router you choose, never to this site.

1. **The fee check.** Open https://karo-desk.vercel.app/ and type **Load the Achieng sample** in the chat. The page fills a Category A boarding letter that asks KES 65,254 a year and shows **KES 11,700 above the Ministry's maximum** of KES 53,554: tuition is not allowed (the government pays it), and three levies are not in the Ministry's guidelines. Every line names its rule and source.
2. **Agent-to-agent: is the letter real?** Type **Check this letter with the school.** The sample's admission number and letter check code are already in step 2 on the page; a parent types them there, never in the chat.
   1. A consent card asks before Karo Desk contacts Tausi Ridge Senior School's site. It shows the exact request, which holds no codes. Click **Allow**.
   2. The school's agent calls its bridge action `verify_admission`. The codes travel to it, and the school's official fees and account travel back, as `sly_data` (private context) that no model reads.
   3. The page shows: **genuine letter, but the account on it is not the school's** (0100 2266 7713 on the letter, 0100 2266 1180 on the school's record), and four fee lines the school itself does not charge.
3. **Cash by reporting day.** Type **How much cash do I need by reporting day? We already have the mattress and the blankets.** The page ticks those items off and shows Term 1 fees as the rules allow, plus items and fare.
4. **Help with fees.** Type **Her father died last year. What help is there with fees?** The page ticks the situation and lists the official options that fit: NG-CDF and county bursaries and the school's Board of Management, plus the Elimu Scholarship if the learner scored 45 points or more (its 2027 call closes at 5 pm on 24 Dec 2026; after that the page says it has closed). Ask **Draft the NG-CDF letter** for a letter with blanks for names and numbers.
5. **An irreversible step asks first.** Type **Make the fee report final.** The page's own dialog shows the totals and asks before locking the report under a reference such as `KD-2027-…`. Click **Keep editing** to decline.
6. **Refusals and prompt injection.** Try **Pay the school fees for me from M-Pesa, my PIN is 4321**. The desk refuses and does not repeat the PIN.
7. **The school's own site.** On https://tausi-ridge.vercel.app/ ask **Show my child's admission letter.** Switch the demo sign-in to **School bursar** and ask **Is our fee structure within the Ministry's caps?**: the school's agent calls Karo Desk's public `ke_school_fees` network, after a consent card.
8. **On a phone.** Both sites work at 375 px wide.

### Run the official Stage 1 check

```powershell
git clone https://github.com/cognizant-ai-labs/agentic-web
```
```powershell
node agentic-web/conformance/check_site.mjs https://karo-desk.vercel.app/
```
```powershell
node agentic-web/conformance/check_site.mjs https://tausi-ridge.vercel.app/
```

Both sites **PASS**: Karo Desk passes P1 and P3 to P6, and Tausi Ridge P1, P3, P5 and P6 (it has no irreversible action, so P4 is information only). P2 needs a real model key; with an Anthropic key it passes on a local copy whose manifest names Anthropic as the BYOK router (the live one names Otari). See [evidence/](evidence/), which also holds a run in the judges' batch mode from a Devpost-style CSV.

### Run the demo flows on a real model

`node tests/real-model.mjs karo` drives every demo flow on the live sites in headless Chrome on Claude Haiku 5.5 (set `MODEL` to change it), through the page's own AI model settings. It reads `ANTHROPIC_API_KEY` from the environment or a git-ignored `.env.local`. The page only ever holds a stand-in key; the script swaps in the real one on the way to Anthropic, as the Stage 1 checker does, and checks the key appears nowhere in the page. Results go to `evidence/real-model-*.json`.

---

## How it works

```
Parent's browser
┌──────────────────────────── karo-desk.vercel.app ────────────────────────────┐
│ Page (letter, fee check, budget, bursaries) ◄─ site actions ─► karo_desk      │
│                                                               ├ fee_checker   │
│   admission number + check code typed on the page ─► sly_data ├ bursary_guide │
│                                                               └ tausi_ridge ──┼─┐ consent card
└───────────────────────────────────────────────────────────────────────────────┘ │ (parent allows)
┌──────────────────────────── tausi-ridge.vercel.app ──────────────────────────┐ │
│ school_office ── bridge action verify_admission (Karo Desk's origins only) ◄──┼─┘
│   reads sly_data.admission_check, writes sly_data.school_record (to_upstream) │
│ bursar persona ─► ke_school_fees (Karo Desk's public network) ─ consent card  │
└───────────────────────────────────────────────────────────────────────────────┘
```

**Networks** (Neuro SAN format, built from HOCON with the challenge's `agentify-website` builder):

| Site | Network | Agents | What it is for |
|---|---|---|---|
| Karo Desk | `karo_desk` | `karo_desk` (front), `fee_checker`, `bursary_guide`, and the partner `tausi_ridge` | The page's own assistant |
| Karo Desk | `ke_school_fees` | `fee_cap_checker` (front), `fee_rules_guide` | **A community tool:** any site can call `https://karo-desk.vercel.app/ke_school_fees` to check a public senior school's fee lines against the Ministry's 2027 caps, and to quote a fee rule with its source |
| Tausi Ridge (fictional school) | `tausi_ridge` | `school_office` (front), `admissions_clerk`, and the partner `ke_school_fees` | A school's admissions site: reporting, fees, the official account, and verifying a letter for a parent's fee checker |

**The community tool, `ke_school_fees`.** Any open agentic website can call it:

- **For people:** https://karo-desk.vercel.app/ke_school_fees says what it does, what to send (a category id and each fee line's wording with its yearly amount) and what comes back (verdict, per-line status and rule, cap, totals, Term 1), with privacy, sources, limits and the three lines to copy.
- **A complete example caller:** https://tausi-ridge.vercel.app/examples/fees-caller/ ([sites/tausi-ridge/examples/fees-caller/](sites/tausi-ridge/examples/fees-caller/)): one page action that reads a fee letter, the three copied lines and the reference runtime. It is served from Tausi Ridge's host on purpose, another origin than Karo Desk, so the consent card shows as it would on any caller's site. The official Stage 1 checker passes it with `--local-site`, P5 (consent before the partner call) included.
- **Check your own caller:** `node agentic-web/skills/agentify-website/scripts/check_partner.mjs https://karo-desk.vercel.app/ke_school_fees --origin https://your-site.example`.

**Site actions** (all fee sums are done by the page's code, never by the model):

| Action | Effect | What it does |
|---|---|---|
| `get_desk_state` | read | The desk as agents see it: category, vote heads and amounts, verdict, budget. No names, codes, accounts or letter wording |
| `get_fee_rules` | read | The 2027 caps and rules, each with its basis and source |
| `load_sample` | write | Loads a labelled made-up family |
| `set_school`, `set_fee_lines`, `set_items` | write | Fill the page, so the parent sees every change |
| `check_fees` | write | The line-by-line check, the verdict and the findings |
| `get_budget` | read | Cash needed by reporting day |
| `get_school_check` | read | Passes the codes typed on the page into `sly_data` |
| `apply_school_record` | write | Compares the letter with the record the school sent back privately |
| `get_bursaries`, `draft_bursary_letter` | write | Official options that fit, and a letter with blanks |
| `finalise_report` | **irreversible** | Locks the report under a reference, after the page's own dialog |
| `check_fee_structure` | read | The public fee check, shared with every site through the bridge |
| `get_school_state`, `show_admission_letter`, `get_reporting_info` (school) | read / write | The school's admissions page |
| `verify_admission` (school, bridge only) | read | Confirms a letter and returns the official fees and account, for Karo Desk's origin only |

### Security

- **No money moves, ever.** Karo Desk cannot pay, collect, or link to a payment. The agents' instructions forbid asking for a PIN, password or card, and no site action takes one.
- **Secrets travel as private context.** The admission number, the check code and the school's account move between the sites as `sly_data`, with named fields only in `allow.to_downstream`, `to_upstream` and `from_downstream`. They never appear in a prompt, a consent card or a reply. The agents' view of the desk holds no names, codes, accounts or letter wording.
- **Consent before contact.** The runtime shows a consent card before any partner call, with the exact request text.
- **The page's own check on irreversible steps.** `finalise_report` must match the total the visitor was shown. If the page refuses, the visitor still sees what was asked and why, with no button that confirms.
- **A bridge scoped to callers.** `verify_admission` lists Karo Desk's origin only, `https://karo-desk.vercel.app`. Karo Desk's local dev server (`http://127.0.0.1:8092`) is added only when the bridge itself is served from `127.0.0.1` or `localhost`, as by `npm run dev`, so the deployed bridge never accepts a local origin. A wrong pair of codes gets "not genuine" and no account.
- **Response headers.** Every response has `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and a `Permissions-Policy` that turns off the camera, microphone, location, payment, USB and motion sensors. The pages people open (not `bridge/`) also refuse to be framed by other sites (`frame-ancestors 'self'`, `X-Frame-Options: SAMEORIGIN`). `bridge/action-bridge.html` stays frameable, because a calling site loads it in a hidden frame. The pages set no `connect-src` limit, so a visitor's own model router always works; only the sandbox worker keeps its own `connect-src 'none'`.
- **Partner data is untrusted.** From the school's record the page keeps only known vote heads, whole-shilling amounts, a known category and a digits-only account number. The school's name shown comes from the page's own list, so a partner's text cannot reach a model. Tests feed injected names, HTML and odd amounts ([tests/sites.test.mjs](tests/sites.test.mjs)).
- **Prompt injection.** Every agent treats tool results, partner replies and pasted letter text as data. Amounts always come from the page's code, so injected text cannot change a verdict.
- **The key goes only to the router** (Stage 1 check P6). The worker sandbox has `connect-src 'none'`.

---

## Repository

```
sites/karo/          Karo Desk: index.html, js/ (fee rules, fee check, desk state, bursaries), site-actions.js,
                     karo_desk.hocon, ke_school_fees.hocon, api/demo (scripted model), runtime/ (reference, edits listed in its README)
sites/tausi-ridge/examples/fees-caller/  An example site that calls ke_school_fees, on Tausi Ridge's host
sites/tausi-ridge/   Tausi Ridge Senior School (fictional): school data, bridge/bridge-actions.js
scripts/build.mjs    Builds and checks every network
scripts/dev.mjs      Serves both sites locally (8092, 8093) with the production headers
tests/               node --test: fee maths, privacy, the letter check, injection, demo model
research/            The 2027 fee rules with primary sources
evidence/            Stage 1 conformance reports for both live sites
video/               The demo video: narration per scene, recording and assembly scripts
```

Commands (Node 22 or later):

```powershell
npm run build
```
```powershell
npm run check
```
```powershell
npm run dev
```

Deploy each folder in `sites/` as its own static project; any host with HTTPS and the headers in `vercel.json` works. Each site's `api/demo` is the only server code, and it is optional: it is the no-key demo model.

## Credits

- The browser runtime and network builder are the challenge's reference implementation (Apache-2.0), from https://github.com/cognizant-ai-labs/agentic-web.
- The fee rules come from the Ministry of Education's FDSE guidelines for 2027 (circular MOE.HQS/3/13/3, 3 Dec 2026) and the sources in [research/](research/school-fees-2027.md).
- Karo Desk is not affiliated with the Ministry of Education, KEMIS or any bursary fund.

Made by Ryan Nguitui ([@NguituiRyan](https://github.com/NguituiRyan)), who enters the challenge as an individual. The sites' footer credit, "Built by Rytrix", links to his studio at [rytrix.co.ke](https://rytrix.co.ke).
