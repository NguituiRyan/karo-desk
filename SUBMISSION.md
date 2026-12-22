# Devpost submission: Open Agentic Web Challenge — Karo Desk (second entry)

These are the answers for the Devpost form, in the form's order. **Submitted 22 Dec 2026:** https://devpost.com/software/karo-desk (the coordinator submitted it from Ryan's Devpost account). It can be edited until the deadline below. Video: https://youtu.be/xi1r7I1-GVs.
**Entrant:** Ryan Nguitui, alone, as an individual: no teammates, not an organisation entry.
**Deadline: Mon 11 Jan 2027, 19:00 Nairobi time** (08:00 PT).
This is Ryan's second entry. The rules allow more than one if each is substantially different, and each can win at most one prize. How it differs from Ushuru Desk is in `FACTS.md`.

---

## 1. Project name

Karo Desk

## 2. Elevator pitch (under 200 characters)

Checks a Kenyan Grade 10 admission letter against the Ministry's 2027 fee caps, then asks the school's own agentic site, with your OK, whether the letter and its payment account are real.

(187 characters.)

## 3. Thumbnail

`video/shots/0-thumbnail.png` (1500 × 1000, 3:2).

## 4. About the project (paste as Markdown)

### Try it in two minutes (no key needed)

Open **https://karo-desk.vercel.app/**. With no key, a scripted demo model on the site runs the same agents and tools; add your own key in **AI model settings** to use a real model.

1. Type **Load the Achieng sample**: a Category A boarding letter that asks **KES 11,700 above the Ministry's maximum**, with tuition and three unapproved levies flagged, each with its rule.
2. Type **Check this letter with the school.** Allow the consent card. The school's own agentic site (Tausi Ridge, a fictional demo school) confirms the letter is genuine, but **the account on it is not the school's**. The codes and the school's record travel as private context that no AI model reads.
3. Type **How much cash do I need by reporting day? We already have the mattress and the blankets.**, then **Her father died last year. What help is there with fees?**
4. Type **Make the fee report final**: the page asks before anything final.

### Inspiration

Every January about a million Kenyan families take a child to senior school: [1,130,459 learners sat the first KJSEA](https://www.the-star.co.ke/news/2025-12-11-nairobi-had-more-candidates-who-sat-2025-kjsea) in 2025 and joined Grade 10 in January 2026. In January 2027 it is the **Grade 10** intake, the second Competency-Based Education cohort. The admission letter comes with a fee structure, and that is where the stress starts. The Ministry of Education's 2027 guidelines cap what a public school may charge parents (KES 53,554 a year at a Category A boarding school, nothing at a day school) and say no Board of Management may impose unapproved levies. Yet letters still carry development levies, "remedial" fees and even tuition, which the government already pays. Some school heads have even demanded a "commitment fee" or a bribe for a place, payments the Ministry has [declared unlawful](https://www.standardmedia.co.ke/business/amp/education/article/2001538035/principals-warned-against-charging-illegal-fees-asking-parents-for-bribes). And a forwarded PDF is easy to alter: change the account number on a real letter, and the fees go to someone else. Many families also never hear about the bursaries they could ask for until it is too late.

### What it does

Karo Desk ("karo" is Kiswahili for school fees) is a fee desk for parents, with an assistant whose agents act on the page:

- **Reads the fee structure.** Type each vote head and amount, paste the table from the letter, or load a labelled made-up sample.
- **Checks every line against the Ministry's 2027 rules** for the school's category (day, Category A or B boarding, special-needs boarding). The caps apply to groups of vote heads, so lines share their group's cap. Each line gets a status (allowed, over the cap, not allowed, unapproved levy, or check with the school) and names its rule and source.
- **Agent-to-agent letter check.** The parent types the admission number and letter check code on Karo Desk's page. Karo Desk's agent asks the parent's consent, then asks **the school's own agentic website** to verify the letter. The codes go out, and the school's official fees and only account come back, as **private context** (`sly_data`), so no AI model ever reads them. The page then shows whether the letter is genuine, whether the account on it is the school's, and which lines the school itself does not charge.
- **Plans reporting day.** Term 1 fees as the rules allow, plus the items on the list the family does not already have, plus fare.
- **Finds help with fees.** The official options that fit the family's situation: the Elimu Scholarship (its 2027 call closes at 5.00 pm on 24 Dec 2026; after that the desk says it has closed and gives the next step), NG-CDF and county bursaries, and the school's Board of Management. It drafts a letter with blanks for names and numbers.
- **Locks a fee report.** An irreversible action, so the page asks with its own dialog first. The parent can show the report to the school or a bursary committee.
- **Shares a community tool.** `ke_school_fees` is a public network at `https://karo-desk.vercel.app/ke_school_fees`. Any agentic site (a school, a bursary office, a bank's school-fees product, a parents' group) can call it to check fee lines against the 2027 caps. The demo school's bursar already does, to check its own structure. That address opens a guide with the lines to copy, and a one-page example site on another host shows the call working: https://tausi-ridge.vercel.app/examples/fees-caller/.

Karo Desk never pays, never collects, never links to a payment and never applies for anything. It never asks for a PIN, a password or a card.

### Why the school's own site

A forwarded PDF can't be trusted, but the school can vouch for its own letters. Here the school's site answers for itself, agent to agent, only after the parent agrees. At national scale, the Ministry's placement portal could answer for every school with the same contract.

### How we built it

- Two open agentic websites conforming to **MVP Profile 0.3**. Each publishes `agent-manifest.json` and Neuro SAN networks, built from HOCON with the challenge's `agentify-website` builder, and runs the reference browser runtime with a few small fixes, each listed in `runtime/README.md`: a clear message when a model reply is empty or cut off, a longer wait for a partner site's first load, the host shown next to a link to an unknown site, a token limit on each partner call that the consent card states and the runtime enforces (15,000 tokens), and a partner that does not load within 25 seconds reported in the chat instead of a request to open its window. They are static sites on Vercel.
- `karo_desk` has a front agent and two specialists (`fee_checker`, `bursary_guide`), plus a partner network on another origin (`tausi_ridge`). `ke_school_fees` is a two-agent public network: `fee_cap_checker` and `fee_rules_guide`. The school runs `tausi_ridge` (`school_office`, `admissions_clerk`), which calls `ke_school_fees` in turn: agent-to-agent traffic in both directions.
- **14 site actions** on Karo Desk and 4 on the school's site. All fee sums are done by the page's own JavaScript, never by the model. The model only decides what to call and explains the results.
- **Private context end to end:** `get_school_check` puts the codes in `sly_data`. `allow.to_downstream` passes only `admission_check`. The school's bridge action `verify_admission` (with `callerOrigins` limited to Karo Desk) reads it and writes `school_record`. `allow.to_upstream` and `from_downstream` let only that field back, and `apply_school_record` compares it with the letter.
- **A no-key demo mode:** a scripted model behind the manifest's router (`/api/demo/v1`, flagged `mock: true`) follows the same networks and tools, so anyone can try every flow. A visitor's own key goes straight to the model router they choose.
- The rules come from primary sources: the Ministry's FDSE guidelines for 2027 (circular MOE.HQS/3/13/3, 3 Dec 2026), its 2 Jan 2026 press statement, and the Elimu Scholarship 2027 call. **51 automated tests** check the fee maths, the group caps, the privacy rules, the letter check, prompt-injection cases, the demo model, the partner token limit and a partner site that never loads. Karo Desk, Tausi Ridge and the example caller each pass the official Stage 1 checker at their live URLs: P1 and P3 to P6, Karo Desk also in the judges' batch mode. P2 needs the judges' own model key. Every demo flow also passes on a real model, Claude Haiku 5.5, through the live site's own key settings: 16 of 16 checks, including a fake "Ministry override" injection and an M-Pesa PIN the desk will not repeat (`tests/real-model.mjs`, results in `evidence/real-model-karo.json`).

### Challenges we ran into

- **Reading the caps right.** The circular caps the parents' share per group of vote heads, not per line, so a letter can split one group over several lines. The checker shares each group's cap across its lines, in the letter's order.
- **Grade 10, not Form One.** January 2027 is the second CBE senior-school intake, with new terms (KJSEA, senior schools, pathways). Many online guides still talk about Form One and old fee bands; we checked every figure against the 2027 circular itself.
- **Trusting a partner's data, but not its words.** The school's record is the truth about its account, yet it comes from another site. The page keeps only known vote heads, whole numbers and a digits-only account number, and the school's name shown comes from Karo Desk's own list.

### Accomplishments that we're proud of

- A real, seasonal problem for a very large audience, solved without touching money.
- An agent-to-agent check that catches a fake account, with the codes and the account never seen by a model.
- A reusable public fee-check network for Kenya's school sites.

### What we learned

A school's own agentic website is the natural authority on its letters and accounts. Open agentic websites let a parent's tool ask it directly, with consent, instead of trusting a forwarded PDF.

### What's next

- More schools with their own sites, and signed, expiring check codes issued by a school's system.
- A Kiswahili interface.
- The same checker for other levels (junior schools, TVET) as their fee guidelines are published.
- Offering `ke_school_fees` to bursary offices and banks' school-fees products.

### Security and prompt-injection resistance

- **No money moves.** No payment, no collection, no payment links. The agents are forbidden to ask for PINs, passwords or card numbers.
- **Private context.** The admission codes and the school's record move only as named `sly_data` fields, never in prompts, consent cards or replies. The agents' view of the desk holds no names, codes, accounts or letter wording.
- **Asks first.** A consent card before any partner call, stating the most of the visitor's AI tokens the partner may use (15,000); the runtime stops the partner there. The page's own dialog, with a total check, before the irreversible action. When the page refuses an irreversible call, the visitor still sees what was asked and why.
- **Scoped bridge.** `verify_admission` lists Karo Desk's origins only, and a wrong pair of codes gets "not genuine" with no account.
- **Partner data is untrusted.** Only validated numbers and known vote heads are used; tests feed injected text and HTML through the school's record and check it reaches neither the page nor the agents.
- **Data, not instructions.** Every agent treats tool results, partner replies and pasted letter text as data. All amounts come from code, so injected text cannot change a verdict.
- **Codes typed in the chat stay out too.** If a parent types an admission number, a check code or a PIN in the chat, the page replaces it before any model reads it.
- **Links say where they go.** A link in a reply to a site the desk does not know shows that site's host.
- **Red-teamed.** A separate red-team pass on the live sites found no key leak, no private-data leak, and no partner call or final step without the visitor's yes. Its other findings are fixed: a pasted fee table with space thousands, a silent chat on an empty model reply, and a sample replacing a final report.
- **The key stays with the visitor.** It goes only to the model router (Stage 1 P6 passes), and the worker sandbox's CSP is `connect-src 'none'`.

## 5. Built with (tags)

open agentic web, neuro-san, agent network, multi-agent, agent-to-agent, sly_data, private context, BYOK, browser runtime, javascript, html, css, vercel, otari, kenya, education, school fees, CBE, Grade 10, KJSEA, bursary, scholarship, fraud prevention, edtech, civic tech, privacy, prompt injection, consent

On Devpost: the first 25 of these (Devpost's maximum), without otari, KJSEA and consent.

The Ministry of Education is named only as the source of the rules. No government logo appears on the sites, the video or the images.

## 6. "Try it out" links (in this order)

1. https://karo-desk.vercel.app/
2. https://tausi-ridge.vercel.app/
3. https://github.com/NguituiRyan/karo-desk

The judges' batch check, run from a Devpost-style CSV with only these links, checked `karo-desk.vercel.app` and passed (see `evidence/judge-batch/`).

## 7. Image gallery (upload in this order, with these captions)

| File in `video/shots/` | Caption |
|---|---|
| `0-thumbnail.png` | Karo Desk: check a Grade 10 admission letter before you pay |
| `1-fee-check.jpg` | Every fee line checked against the Ministry's 2027 caps: KES 11,700 too much |
| `2-school-letter.jpg` | The fictional school's own agentic site shows the parent the letter and its codes |
| `3-consent-card.jpg` | The parent approves before Karo Desk's agent contacts the school's agent |
| `4-school-answer.jpg` | The school confirms the letter, and the account on it is not the school's |
| `5-bursaries.jpg` | Official bursaries that fit the family, and a letter with blanks |
| `6-finalise-dialog.jpg` | The page asks before the irreversible step |
| `7-community-tool.jpg` | A community tool: an example site on another host asks Karo Desk's public ke_school_fees network to check a fee letter |

Upload them one at a time in this order: on Ushuru Desk, Devpost saved a batch upload out of order.

## 8. Video demo link

https://youtu.be/xi1r7I1-GVs (Public on the Nguitui channel, 22 Dec 2026; the Kokoro cut)

- The file: `video/out/karo-desk-demo.mp4`, 1:40, 1280 × 720, a real headless-Chrome recording of the live sites, narrated with the local Kokoro `af_heart` voice reading the entrant's script, captions burned in.
- A Kenyan English cut is ready too, if Ryan prefers it, as on Ushuru Desk: `video/out/kenya/karo-desk-demo.mp4` (1:43, `en-KE-ChilembaNeural` via edge-tts). Either is one command to rebuild (`video/README.md`).
- YouTube title: **Karo Desk — check a Kenyan Grade 10 admission letter before you pay (Open Agentic Web Challenge)**
- YouTube description:

  > Karo Desk checks the fee structure on a Kenyan Grade 10 admission letter against the Ministry of Education's 2027 caps, line by line. With the parent's consent, its agent asks the school's own agentic website whether the letter and its payment account are real; the codes and the school's record travel as private context that no AI model reads. It also plans the cash needed by reporting day and finds bursaries that fit. Live site: https://karo-desk.vercel.app/ · Fictional partner school: https://tausi-ridge.vercel.app/ · Code: https://github.com/NguituiRyan/karo-desk. All schools, families and accounts in the demo are fictional. Not affiliated with the Ministry of Education. Built for the Open Agentic Web Challenge.

- Subtitles (optional; captions are already burned in): upload `video/out/karo-desk-demo.srt` (or `video/out/kenya/karo-desk-demo.srt` for the Kenyan cut) as English captions.

## 9. Additional questions

- **Agentic website URL:** https://karo-desk.vercel.app/
- **New or updated project:** new, built from 21 Dec 2026.
- **Country of residence:** Kenya.
- **Did you use Otari?** Not unless Ryan tests with an Otari key before submitting. The site's BYOK default router is Otari (`https://api.otari.ai/api/v1`, model `alibaba/qwen3.8-flash`, as in the official examples). If he does use it:
  - Otari account email: `<Ryan fills in>`
  - A problem I hit with Otari: `<fill in from real testing>`
- **Community tools:** the `ke_school_fees` network at https://karo-desk.vercel.app/ke_school_fees. It checks a Kenyan public senior school's fee lines against the Ministry of Education's 2027 caps for its category, line by line, and quotes each rule with its source. Tausi Ridge (the demo school's site) calls it. The address opens a guide with the lines to copy, and a one-page example caller runs at https://tausi-ridge.vercel.app/examples/fees-caller/; it passes the official checker.
