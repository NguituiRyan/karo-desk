# Karo Desk — facts for the entry

Checked 21 Dec 2026. The challenge's rules, dates and judging criteria are verified in Ushuru Desk's `FACTS.md` (https://github.com/NguituiRyan/ushuru-desk/blob/main/FACTS.md) and apply unchanged. The points that matter for this entry:

- **Deadline:** Mon 11 Jan 2027, 08:00 PT = **19:00 Nairobi**. The sites must stay live until at least **Tue 19 Jan, 04:00 Nairobi**.
- **More than one entry is allowed** if each is "unique and substantially different"; each submission can win at most one prize.
- **Stage 1** is the pass/fail `conformance/check_site.mjs`. **Stage 2** weighs Technology, Design, Impact and Idea equally. Judges group entries by use case and give unique ones extra points; security and prompt-injection resistance "matter a lot".
- **Video:** under 2 minutes, public on YouTube, a real recording of the site; voice-over tools are allowed (office-hour FAQs, 24 Nov and 17 Dec). No third-party logos or music.

## Why Karo Desk is substantially different from Ushuru Desk

| | Ushuru Desk (entry 1) | Karo Desk (entry 2) |
|---|---|---|
| Problem | An employee's 2026 income tax return | A parent's Grade 10 school fees, January 2027 |
| Audience | Salaried employees | Parents and guardians of senior-school learners |
| Rules | Income Tax Act, Finance Act 2026, KRA guidance | Ministry of Education FDSE guidelines 2027, Elimu Scholarship call |
| What the page computes | PAYE, reliefs, refund or tax to pay | Group fee caps per school category, unapproved levies, reporting-day cash |
| Partner site | A fictional employer's HR portal, which *sends* a P9 | A fictional school's site, which *verifies* a letter and its account |
| Agent-to-agent purpose | Fetch data the user owns | Authenticate a document and catch a fake payment account |
| Direction | One way (desk calls employer; employer calls PAYE tool) | Both ways (desk verifies with school; school's bursar checks its own fees with the desk's public tool) |
| Community tool | `kenya_paye` (PAYE and net pay) | `ke_school_fees` (fee lines against the 2027 caps) |
| Extra flows | iTax field map | Bursary matching and letters, reporting-day budget |
| Design | Green ledger | Exercise-book paper, indigo and red margin |

No code is shared beyond the challenge's reference runtime and builder, which every entry uses. The two sites, networks, actions, rules, tests and video are separate.

## Topics kept out (they belong to other entries)

Chamas, tax filing, and shared agent memory.

## Sources for the fee rules

See [research/school-fees-2027.md](research/school-fees-2027.md).
