# Plan – Class 7 General Science assessment-paper generator

Goal: a working **Chapter 1 prototype** to show stakeholders. A teacher picks the book,
the chapter, the SLOs, an optional difficulty preset and how many MCQ / Short / Long
questions they want. The app builds a paper from a question bank that is based on
**the book's own exercise**, lets the teacher swap and lock questions, and prints the
paper and a separate answer key. More chapters come only after stakeholders approve.

Legend: **M** = must, **S** = should, **C** = cut unless ahead.
Owner is Claude unless marked "Izan". Status: todo / doing / done / dropped.

> 2026-11-25 customer change (ADR 0004): the bank is the chapter exercise mapped to
> SLOs, plus a few extra questions written by Claude only where needed. No large
> generated bank, no True/False. Selection logic lives in the backend.
> Earlier changes: ADR 0002 (SLOs only, no topics), ADR 0003 (print and PWA; the PWA part is
> on hold: the demo runs on one laptop).

## Already done (still valid)
| # | Work | Reused how |
|---|---|---|
| 0-3 | Tools installed; book PDF rendered to upright page images; `data/book.json` (12 chapters, page ranges) | Unchanged. Pipeline works for any chapter. |
| 4 | Izan typed the Chapter 1 SLOs → `data/ch01/slos.json` (9 SLOs, statements only) | Kept. Codes and cognitive levels from the client's list are added in task 1.1. |
| 5 | Chapter 1 transcribed → `data/ch01/pages/b001-b019.txt`, `text.json` (202 blocks, incl. the exercise on book pages 18-19) | The exercise questions are already transcribed. The chapter text is the source for answers and extra MCQs. |
| 7-8 | Question schema, validator (outside words, fake SLO, quote must match the page), 25 pytest tests; SLO→page map confirmed by Izan | Schema changes (task 1.2); the checks stay. |
| 9-10a | 174 Claude-written questions (57 MCQ, 63 T/F, 54 Short), self-reviewed | **Not the bank any more.** Kept as `data/ch01/legacy_v1_questions.json` (old format) so the best MCQs can become the "extra MCQs" (task 1.6). The v1-only scripts (add_questions, capacity_report, spot_check) were removed; they are in git history. |
| 10b, 10c, 11-14a (old) | Spot-check, review page, old app plan | **Dropped / replaced** by the phases below. |

## Phase 1 – Chapter 1 data (bank JSON + coverage report)
| # | Task | Done when | Pri | Status |
|---|---|---|---|---|
| 1.1 | Add each SLO's **code** and **cognitive level** from the client's coded SLO list → `slos.txt` / `slos.json`; level groups → `data/levels.json` | Schema check passes; Izan confirms codes and levels | M (Izan + Claude) | done (2026-11-27: 9 book SLOs → 8 codes; 35 tests pass) |
| 1.2 | Schema v2 + validator + tests: `slo_ids[]`, type `mcq|short|long`, `cognitive_level`, `source` exercise/generated, `generated_note`, answer quote | pytest passes incl. new cases (note on exercise question → error; generated without note → error; unknown SLO or level → error) | M | done (2026-11-27: 53 tests; exercise text must match the book; coverage rules checked) |
| 1.3 | Exercise → `data/ch01/exercise.json`: exact printed text, options, page; crop the Short Q5 picture → `web/public/figures/ch01-short05.png` (committed) | Validator passes; picture crop looks right | M | done (2026-11-27: 28 items = 12 MCQ, 12 short, 4 long; `pipeline/extract_exercise.py`, crop box in `data/ch01/figures.json`; 63 tests) |
| 1.4 | Map every exercise question to its SLO(s) → `data/ch01/coverage.md` (question → SLO table + uncovered SLOs) | Every exercise question mapped; Izan approves the mapping | M | done (2026-11-27: all 28 mapped in `mapping.json`, approved by Izan; every code covered → 1 extra MCQ per code; `coverage.md` lists 5 answers at risk for 1.5) |
| 1.5 | Answers for exercise questions, each from the chapter text with its page and quote (MCQ: correct option; Short/Long: model answer) | Validator passes; every answer has a page and a quote | M | done (2026-11-28: all 28 answered in `answers.json` and pass; A6 answer chosen by Izan, A7 and B8 words read from the book; `pipeline/build_bank.py` writes `bank.json`; 77 tests) |
| 1.6 | Extra questions by the rules: all SLOs covered → **1 extra MCQ per SLO code** (8; reuse the best of the 57); SLO uncovered → new questions for that SLO only. Each with its bracketed note | Validator passes; coverage report updated | M | done (2026-11-28: 8 MCQs in `generated.json` (q901-q908), answers moved off option (a); bank = 36 questions, all pass; 78 tests) |
| 1.7 | `pipeline/build_bank.py N` → `data/chNN/bank.json` + coverage report; works for any chapter with no code changes | Running it for chapter 1 gives the bank; a dry run on chapter 2's folder fails only for missing data, not missing code | M | done (2026-11-29: `pipeline/run_chapter.py N` runs all steps; Ch1 rebuilt from scratch with no changes; Ch2 stops with "missing data/ch02/slos.txt…") |
| 1.8 | Izan spot-checks the bank (all generated questions + 5 exercise answers) | Problems fixed | M (Izan) | done (2026-11-29: 20 listed in `data/ch01/spot_check.md`, none flagged; all 36 marked approved in `data/ch01/review.json`) |

## Phase 2 – Backend (server-side TypeScript in the Next.js app)
| # | Task | Done when | Pri | Status |
|---|---|---|---|---|
| 2.1 | Next.js skeleton in `web/`; bank loader validates `bank.json` with Zod at start | Bad bank file → clear error; lint + typecheck pass | M | done (2026-11-29: Next.js 16.4.6, `web/lib/server/bank/` Zod loader, error panel checked in the browser; 9 Vitest tests; Node 22.23.5 portable in `%LOCALAPPDATA%\Programs\nodejs`) |
| 2.2 | `GET /api/books`, `/api/books/{book}/chapters` (only Ch1 active, term-exam flag), `/api/books/{book}/chapters/1/slos` | Vitest route tests pass | M | done (2026-12-01: `web/lib/server/catalog.ts`; a chapter is active when its `bank.json` exists; only approved questions counted; 404/500 JSON errors; 21 tests; checked live) |
| 2.3 | `POST /api/availability`: for chosen SLOs → available count per type and per type × level | Vitest: counts match bank; questions shared by two SLOs counted once | M | done (2026-12-01: `web/lib/server/selection/availability.ts`; pool = approved questions with any selected code, level group = first code's; 400 for empty/unknown/repeated SLOs or bad body; 32 tests; checked live) |
| 2.4 | `POST /api/generate`: every selected SLO first, then difficulty target with nearest-level fallback + notes, random, no duplicates, seeded | Vitest: coverage, fallback, caps, no duplicates, same seed = same paper | M | done (2026-12-01: `web/lib/server/selection/generate.ts`; coverage uses the most plentiful type, then fill toward target with nearest-level fallback, then a rebalance pass; locked questions supported; 47 tests incl. 50-seed checks; live: Balanced/Challenging hit target exactly, Easy limited by the bank's 7 lower-level questions) |
| 2.5 | `POST /api/swap` and regenerate with locked questions (stateless: browser sends the current paper and locks) | Vitest: swap keeps type + SLO + level, none left → disabled; locked stay on regenerate | M | done (2026-12-01: `POST /api/swap` + `web/lib/server/selection/swap.ts`; swaps never drop an SLO; every paper returns `swapOptions` per question; regenerate = `/api/generate` with `locked` + new seed; 55 tests; checked live) |
| 2.6 | Validation errors from the server: count above max, count below number of SLOs (warning), Custom % not 100 | Vitest: each message returned | M | done (2026-12-01: `web/lib/server/selection/check.ts` used by Generate and by `POST /api/check` (live form messages: field errors, warnings, preset notes); 69 tests; checked live) |
| 2.7 | Print views: paper and answer key as separate A4 pages (print CSS → browser "Save as PDF") | Chrome print preview correct for both | M | done (2026-12-01: `/print/paper` and `/print/answer-key` (?book&chapter&q=ids&school&date&time&codes=1), `web/lib/server/print.ts`; student view has no answers/levels/notes/codes by construction; checked with Chrome's print engine (headless print-to-PDF): headings stay with questions, picture prints, Print button hidden; 76 tests) |

## Phase 3 – UI (shadcn/ui), wired to the backend
| # | Task | Done when | Pri | Status |
|---|---|---|---|---|
| 3.0a | 3 design directions as pictures (laptop EN + phone Urdu RTL); Izan picks or mixes one | Izan approves a direction | M | done (2026-12-01: **Direction B "Board Green"** (`docs/design/direction-b-board-green.*`): dark green side panel with steps (laptop), segmented progress (phone), SLO cards; Plus Jakarta Sans for English, **Noto Nastaliq Urdu** for Urdu; Urdu Next button shows only "آگے") |
| 3.0b | Language setup: EN/UR message files, switch, RTL layout, Urdu font; backend messages get a `code` | Switch flips every string and the direction; Izan checks the Urdu | M | doing (2026-12-01: `/en` + `/ur` routes (root layout sets `lang`/`dir`), `/` → last language (cookie), message files `web/lib/i18n/messages/{en,ur}.ts`, every backend message has `code` + `params`, Plus Jakarta Sans + Noto Nastaliq Urdu bundled, 89 tests, checked in the browser; waiting for Izan's check of `docs/urdu-review.md`) |
| 3.1 | Wizard shell (progress, Next/Back) + step 1: book → chapter(s); only Ch1 active; selecting all chapters of a term shows "Term Exam – coming soon" (disabled) | Clicks work; disabled items explain why | M | done (2026-12-02: shadcn/ui (base-nova, RTL) with Board Green colours; `web/components/wizard/` shell (side panel on laptop, top bar + progress on phone, Back/Next, jump back to done steps) and step 1 (book, 12 chapters, only Ch1 active, locked ones say why, Term Exam disabled "Coming soon"); choices kept per tab (survive the language switch); checked EN laptop + UR phone; 92 tests) |
| 3.2 | SLO list (8 codes) with Select all, code and cognitive-level tag | Works on phone and laptop | M | done (2026-12-02: `web/components/wizard/step-slos.tsx`: cards with code, statements, level tag, counts per type, book SLO; Select all / Clear; live "N questions available" from `/api/availability` (shared questions counted once); loading / error with retry (`lib/wizard/api.ts`); checked EN laptop (3 SLOs → 17, all → 36) and UR phone (07+08 → 5); 97 tests) |
| 3.3 | Difficulty preset (Balanced / Easy / Challenging / Custom); Custom shows % per level with availability and a running total | Generate blocked until total = 100% | M | done (2026-12-02: `web/components/wizard/step-difficulty.tsx`: No preset / Easy / Balanced / Challenging / Custom cards with level bars (percentages from new `GET /api/difficulty`); levels panel with level names, available per level (`/api/availability`), −/+ % inputs for Custom; total checked by `/api/check`, Next blocked with the backend's message until 100%; checked EN laptop + UR phone; 100 tests) |
| 3.4 | MCQ / Short / Long count rows with live max; over max → "Can't generate more questions from the selected SLOs." | Messages come from the backend | M | done (2026-12-03: `web/components/wizard/step-counts.tsx`: MCQ / Short / Long rows with −/+ and box, marks each and max from `/api/check` (now also returns marks and totals); per-row "Can't generate more…" with detail, form errors, warnings (fewer questions than SLOs, SLO without a question of the chosen types) and preset notes, all from the backend in EN/UR; Next = "Generate paper", disabled while errors remain; previous answer stays on screen while rechecking; checked EN laptop + UR phone; 100 tests) |
| 3.5 | Review screen: Swap (disabled if none), Lock, Regenerate; each question shows its cognitive level | Every button works | M | done (2026-12-03: `web/components/wizard/step-review.tsx`: paper built by `/api/generate` on arrival (again when SLOs, counts or difficulty change), sections with marks, each question with level tag, SLO codes, picture, generated-question badge; Swap via `/api/swap` (disabled + reason when none), Lock / Unlock, Regenerate keeping locked ones; paper and locks survive the language switch; loading / error with retry; every button clicked in the running app (EN laptop) and checked on UR phone; 102 tests) |
| 3.6 | Print paper / Print answer key buttons; loading, empty and error states | Manual check list passes | M | done (2026-12-03: print panel on the review step (school remembered on the device, date = today, time) opening `/print/paper` and `/print/answer-key` with the shown questions in order; empty state for a chapter without SLOs; check list `docs/qa/wizard-checklist.md` (14 controls, 7 loading, 6 empty, 5 error states) all pass, incl. server stopped and retry in EN and UR; 104 tests) |

## Phase 4 – Demo polish and QA
| # | Task | Done when | Pri | Status |
|---|---|---|---|---|
| 4.0 | Merge the work into `main` (only when Izan says so). GitHub's default branch is `main` (now at 0afdab9, task 10a); `claude-rules` is an old branch from task 1, not the target. Each feature branch was started from the previous one, so the newest branch (`docs/open-items`, 2026-12-03) contains all work; merging it is one step | `main` has all work; tests pass on `main` | M | done (2026-12-03, Izan's go-ahead: `feat/classroom-blue` fast-forwarded into `main`; on `main` 84 pytest + 104 Vitest pass, bank 36/36, lint, typecheck and build clean. New work: branch from `main` again) |
| 4.1 | QA check list over the whole flow, on laptop and phone | All items pass | M | done (2026-12-02: `docs/qa/full-flow-checklist.md`; laptop EN + phone UR/EN end to end, A4 PDFs of paper and key, generator spread over 200 seeds per case; one fix: Urdu count-error detail now right-to-left; 104 + 84 tests, lint, typecheck, build pass) |
| 4.2 | Demo script + two rehearsals | Two clean runs | M | done (2026-12-02: `docs/demo-script.md` – setup, 13 steps in ~8 min, recovery, likely questions; two clean runs on the production build plus a server-stopped recovery run) |
| 4.2b | New look "Classroom Blue" (Izan's request, 2026-12-03): background options, then apply the chosen one | Izan picks; all steps checked EN laptop + UR phone; print stays white | M | done (2026-12-03: option A of `docs/design/backgrounds.html`; ADR 0006; also fixed: dark-mode computers made buttons see-through, Urdu date box showed "December 2026 3") |
| 4.3 | Print polish: page numbers ("Page 1 of 2") on paper and answer key; print a full 36-question paper and check spacing, breaks and centring on A4 | Chrome print of the longest paper looks clean | S | todo (postponed by Izan, 2026-12-03) |
| 4.4 | Option: locked questions keep their exact number after Regenerate (now they stay in the paper but may move within their section) | Izan decides; if yes, locked positions kept | C | todo (Izan to decide) |

Also open:
- Izan's check of the Urdu wording in `docs/urdu-review.md` (task 3.0b).
- The app's real name ("Paper Maker" / "پیپر میکر" is a placeholder, `app.name` in the message files).
- Term Exam (later): the client's list gives the terms – Term-I = Ch 1, 2, 4, 5, 9, 11;
  Term-II = Ch 3, 6, 7, 8, 10, 12. Term Exam stays disabled "Coming soon" until built.

Developer notes (Node, Next 16 quirks, fonts, print check, test tricks): `web/README.md`.

## Phase 5 – All chapters (Izan, 2026-12-06)
Codes and levels for every chapter: `docs/client-slo-list.md` (client's DCRD list). Per chapter:
coverage check → bank → tests → push → next. Claude types `slos.txt` and approves its own
mapping and answers after checking the page images; Izan is asked only for real decisions.

| # | Task | Done when | Pri | Status |
|---|---|---|---|---|
| 5.0 | Four level groups, Evaluate/Analysis shown as Application, one chapter at a time in step 1 (ADR 0007) | Tests pass; Ch1 shows Application; 4 groups on the difficulty step EN + UR | M | done (2026-12-06: presets 60/30/5/5, 40/40/10/10, 20/40/20/20; 87 pytest + 107 Vitest; checked in the browser EN + UR) |
| 5.2 | Chapter 2 bank | `run_chapter.py 2` passes; app shows Ch2 | M | done (2026-12-08: 11 codes; exercise 12 MCQ + 11 short + 5 long, all kept; S-07-A-12 and S-07-A-13 uncovered → 1 MCQ + 1 short each; 32 questions pass and approved; MCQ 4/9 answers checked online (ADR 0008); MCQ 5 line typed by Izan; book skips short Q5; paper + key printed, 3 presets generated) |
| 5.3 | Chapter 3 bank | same | M | done (2026-12-08: 9 codes, 1:1 with the book's SLOs; exercise 12 MCQ + 15 short + 5 long, all kept; every code covered → 9 extra MCQs; 41 questions pass and approved; MCQ 1, 3, 10, 11, 12 answers checked online (ADR 0008); MCQ 6 line and Short 6 words typed by Izan, MCQ 6 answered from pp. 53-61; paper + key printed) |
| 5.4 | Chapter 4 bank | same | M | done (2026-12-08: 8 codes, 1:1 with the book's SLOs; exercise 10 MCQ + 10 short + 4 long, all kept; every code covered → 8 extra MCQs; 32 questions pass and approved; MCQ 1 and 10 answers checked online (ADR 0008); Short 6 typed by Izan; three words cut by one letter at the page edge completed from the line; answer key printed) |
| 5.5 | Chapter 5 bank | same | M | done (2026-12-08: 7 codes, 1:1 with the book's SLOs; exercise 11 MCQ + 11 short + 3 long, all kept; every code covered → 7 extra MCQs; 32 questions pass and approved; MCQ 3 answer checked online (ADR 0008); MCQ 2 answered b from pp. 80-81 (Claude's choice, Izan told); three words cut by one letter on p. 90 completed from the line) |
| 5.6 | Chapter 6 bank | same | M | done (2026-12-08: 3 codes, 1:1 with the book's SLOs; exercise 10 MCQ + 7 short + 3 long, all kept; every code covered → 3 extra MCQs; 23 questions pass and approved; MCQ 1, 6, 7 and Short 4 answers checked online (ADR 0008; Short 4 ionic-stronger is Claude's choice, Izan told); two words cut on p. 101 completed from the line) |
| 5.7 | Chapter 7 bank | same | M | done (2026-12-09: 9 codes, 1:1 with the book's SLOs; exercise 10 MCQ + 13 short + 4 long, all kept; S-07-B-26/27 taught only by Experiment 5 and Project 1 printed after the exercise → new '## After Exercise' transcript heading, 1 MCQ + 1 short each; 31 questions pass and approved; MCQ 2, Short 1, 2, 8 checked online (ADR 0008); MCQ 9 = b by Izan's decision, no 'checked online' line; Short 1, 3, 4 words typed by Izan) |
| 5.8 | Chapter 8 bank | same | M | done (2026-12-11: 8 codes, 1:1 with the book's SLOs; exercise 9 MCQ (MCQ 4 printed in two parts i/ii → q004 + q004b; book skips MCQ 6) + 12 short + 4 long, all kept; every code covered → 8 extra MCQs; 33 questions pass and approved; MCQ 1, 4 i and 4 ii checked online (ADR 0008); MCQ 4 ii line typed by Izan; Short 7 = 54 km in 10 minutes for each bus (Izan) → 90 m/s; graph and balloon figures; paper + key printed) |
| 5.9 | Chapter 9 bank | same | M | done (2026-12-11: 10 codes, 1:1 with the book's SLOs; exercise 6 MCQ + 13 short + 2 long, all kept; every code covered → 10 extra MCQs; 31 questions pass and approved; MCQ 3 option d word from Izan; Long 2 '50 hertz' taken as T = 50 s (agreed with Izan); Short 4 = book facts + one online fact (ADR 0008, Izan); MCQ 2 table figure; key printed) |
| 5.10 | Chapter 10 bank | same | M | done (2026-12-11: 8 codes, 1:1 with the book's SLOs; exercise 9 MCQ + 10 short + 3 long, all kept; S-07-B-29 and B-35 uncovered → 1 MCQ + 1 short each; 26 questions pass and approved; MCQ 6 line and MCQ 4 option d typed/confirmed by Izan; MCQ 7 checked online (ADR 0008); key printed) |
| 5.11 | Chapter 11 bank | same | M | done (2026-12-12: 4 codes, 1:1 with the book's SLOs (mostly practical); exercise 9 MCQ + 11 short + 3 long, all kept; every code covered → 4 extra MCQs from the book's activities; 27 questions pass and approved; MCQ 6 and Short 5 are printed with the same words → both kept, the validator allows the same words in two types and a paper never shows both; MCQ 2 word typed by Izan; MCQ 5, 7, 9, Short 3, Long 3c checked online (ADR 0008)) |
| 5.12 | Chapter 12 bank | same | M | done (2026-12-12: 5 codes, 1:1 with the book's SLOs; exercise 8 MCQ + 12 short + 4 long, all kept; every code covered → 5 extra MCQs; 29 questions pass and approved; MCQ 7 line typed by Izan, answer orbital plane checked online; Short 12 checked online (ADR 0008); paper + key printed. All 12 chapters active.) |

Before ADR 0007 the plan was: Izan types SLOs (with codes and levels) → transcribe →
exercise → mapping → answers → extras → bank (`pipeline/run_chapter.py N`), using the
Phase 1 pipeline unchanged. Claude verifies answers itself (page images, web check);
Izan is asked only for real confusion or decisions (Izan, 2026-11-29). Later still: Classes
8-9, more subjects, Urdu papers, Term Exam mode, offline install (if approved).
(The Urdu interface is in the prototype: ADR 0005.)

## Design

### Question record (`bank.json`)
`id, chapter, type (mcq|short|long), text, options[] (MCQ), answer, marks,
slo_ids[], cognitive_level, source (exercise|generated), generated_note,
question_page, answer_sources[{page, excerpt}], figure (optional), review_status, review_note`.
Schema: `pipeline/schemas.py` (`Question`); checks: `pipeline/validate_questions.py`.
- `generated_note` example: "(Newly generated - SLO <code>, not covered in exercise)".
  For extra MCQs when every SLO is covered: "(Newly generated - SLO <code>, extra MCQ)".
  Exercise questions: empty.
- `slo_ids` hold the client's **codes** (S-07-A-01 …). Book SLOs 6 and 7 share S-07-A-06,
  so Chapter 1 has 9 book SLOs but 8 codes; the app lists the 8 codes.
- `cognitive_level` = level of the question's first code in `slos.json`, never invented.
- Marks: MCQ 1, Short 2, Long 5 (approved).

### How a paper is built (backend, no AI)
1. Pool = questions linked to at least one selected SLO.
2. Coverage first: for each selected SLO with no question yet, pick one random
   question of a requested type. If total count < number of SLOs → warning.
   Coverage prefers the question type with the most free slots, so scarce slots stay free.
3. Fill the rest of each type's count at random, aiming at the difficulty target.
   If a level runs short, take from the nearest level (Knowledge ↔ Understanding ↔ Application ↔ Practical) and add a note.
   A rebalance pass then swaps same-type questions toward the target without losing coverage.
   Papers are seeded: the same request and seed give the same paper.
4. No duplicate questions. Locked questions are kept on regenerate.
5. Swap: another unused question with the same type and cognitive level that shares a
   selected SLO code, and keeps every covered SLO covered; disabled if none (`swapOptions` = 0).
   The server keeps no paper: the browser sends the ids it shows.

### Difficulty presets (approved, % of questions per level group)
| Preset | Knowledge | Understanding | Application | Practical |
|---|---|---|---|---|
| Easy | 60 | 30 | 5 | 5 |
| Balanced | 40 | 40 | 10 | 10 |
| Challenging | 20 | 40 | 20 | 20 |

Level groups (client, 2026-12-06, ADR 0007): **Knowledge**; **Understanding**;
**Application** = Application, Analysis/Analyze, Evaluate (all shown as "Application");
**Practical** = P-M Set, P-M Mechanism, P-M Guided Response, Create, Affective (Organizing).
Stored in `data/levels.json`. (Until 2026-12-06: lower / middle / higher, 60-30-10 etc.)

### Paper layout (A4) – kept from the old plan
Header (school, class, subject, chapter, date, total marks, time, Name / Roll No);
sections A MCQs, B Short, C Long with marks per section. Short Q5 prints its picture.
The student paper shows **no** SLO codes, cognitive levels or generated-question notes.
Answer key = separate printout with answers, book page, cognitive level,
generated-question notes, and (checkbox) SLO codes.

### Decisions (Izan / client, 2026-11-26)
1. Chapter 1 = "Plant System". The book prints no SLO codes or levels; they come from the
   client's coded list. Codes: S-07-A-01…05 = book SLOs 1…5, **S-07-A-06 = book SLOs 6 + 7**,
   S-07-A-07 = book SLO 8, S-07-A-08 = book SLO 9 (order approved by the client).
2. Level groups: Lower = Knowledge, Middle = Understanding, Higher = Application,
   Analysis, Evaluate. (Replaced 2026-12-06 by four groups, ADR 0007.)
3. Extra MCQs: 1 per SLO code (8).
4. Generated-question notes: answer key only.
5. Cognitive levels: shown on the review (swap/lock) screen and in the answer key,
   never on the printed paper.
6. Short Q5 picture is printed; a small crop of it is committed (page images stay ignored).
7. Demo runs on one laptop (`npm run dev`); offline install comes later.
8. Marks MCQ 1 / Short 2 / Long 5 and the difficulty presets are approved.
9. Exercise unclear spots read from the book: MCQ 4 d = "mesophyll tissues";
   MCQ 10 = "…if there would be no photosynthesis?".

10. Levels per code (client, 2026-11-27): 01 Evaluate, 02 Understanding, 03 Knowledge,
    04 Knowledge, 05 Understanding, 06 Understanding, 07 Evaluate, 08 Evaluate.
11. A question that maps to several codes takes the level of its **first** code.
12. A short question with parts (a, b, c) is still 2 marks in total.

### Open questions (Izan / client)
None right now.

### Risks
- Small bank (about 28 exercise questions + extras): Swap will often be disabled and
  difficulty fallback will happen often. This is expected; the notes explain it.
- Cut-off words in the scan may hide answers; answers must quote only clean text.

## Folder layout
```
book/            scanned PDF (git-ignored)
docs/            PLAN.md, adr/
pipeline/        Python: render pages, schemas, build text, validator, build_bank, tests
data/pages/      page images (git-ignored)
data/book.json   chapters + page ranges
data/chXX/       slos.txt/json, slo_pages.json, pages/, text.json, figures.json, exercise.json, bank.json, coverage.md
data/levels.json cognitive levels → knowledge / understanding / application / practical
web/             Next.js app: UI + backend route handlers (web/lib/server/ holds all selection logic)
```
