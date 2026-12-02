# Wizard check list (task 3.6)

Manual checks of every control and every loading / empty / error state of the teacher's
wizard. Run in the browser pane on laptop (1280 px) and phone (375 px) widths, in English
(LTR) and Urdu (RTL). Date of this run: 2026-12-03. Result: **all pass**.

Tick = checked in the running app (`npm run dev`). "Step n" = the wizard step.

## Controls (every visible control works)

| # | Control | Checked | Result |
|---|---|---|---|
| C1 | Language switch EN ⇄ اردو (side panel / top bar) | EN, UR, laptop, phone | Page flips language and direction; all choices, the paper and its locks are kept |
| C2 | Side panel: done steps go back; later steps locked | EN laptop | "Chapter" from step 2 returns to step 1 with choices kept |
| C3 | Back / Next | all steps | Back disabled on step 1; Next disabled with a reason until the step is valid; no Next on step 5 |
| C4 | Step 1: book card, Chapter 1 checkbox | EN, UR | Selecting both enables Next; locked chapters cannot be chosen |
| C5 | Step 2: SLO checkboxes, Select all / Clear | EN, UR | Counts: 3 SLOs → 17, all → 36, S-07-A-07 + 08 → 5 |
| C6 | Step 3: preset cards, Custom −/+ and boxes | EN, UR | 90% → backend message, Next disabled; 100% → Next enabled |
| C7 | Step 4: −/+ and boxes per type | EN, UR | Totals and marks update; above max → "Can't generate more…" |
| C8 | Step 4: Generate paper | EN | Opens step 5 with a new paper |
| C9 | Step 5: Swap | EN | Replaces with same type and level; disabled with reason when none |
| C10 | Step 5: Lock / Unlock | EN, UR | Locked card marked; its Swap disabled; locks kept across language switch |
| C11 | Step 5: Regenerate | EN | Locked questions kept, the others picked again |
| C12 | Step 5: school / date / time fields | EN | Date filled with today; school remembered on the device |
| C13 | Step 5: Print paper / Print answer key | EN, UR | Open `/print/...` in the same tab with the shown questions in the shown order and the header fields |
| C14 | Print pages: Print button, "Show SLO numbers" | EN (task 2.7) | Print dialog opens; switch adds SLO codes to the key |
| C15 | Print pages: "Back to the paper" | EN, UR (2026-12-03, Izan's report) | Returns to the review step with the same paper and locks |
| C16 | Print pages: "Open the answer key" / "Open the question paper" | EN, UR | Switches printout with the same questions and header; toolbar in the teacher's language, printout English |

## Loading states

| # | Where | Result |
|---|---|---|
| L1 | Step 2 loading the SLOs | "Loading the SLOs…" with spinner |
| L2 | Step 2 counting questions | "Counting questions…" next to the count |
| L3 | Step 3 loading presets / levels | "Loading…" panel |
| L4 | Step 4 re-checking counts | Previous answer stays, spinner in the total bar (no jump, focus kept) |
| L5 | Step 5 building the paper | "Building the paper…" |
| L6 | Step 5 Swap / Regenerate | Spinner on the pressed button; other buttons wait |
| L7 | Page restore after reload / language switch | Blank for a moment, then the saved step (no wrong step flashing) |

## Empty states

| # | Where | Result |
|---|---|---|
| E1 | Step 1, no chapter chosen | Next disabled, "Choose a chapter to continue." |
| E2 | Step 2, no SLO chosen | Next disabled, "Select at least one SLO."; count shows 0 |
| E3 | Step 2, chapter without SLOs | "This chapter has no SLOs yet." (code path; Chapter 1 always has SLOs) |
| E4 | Step 3, level with no questions | "0 available", shown greyed |
| E5 | Step 4, all counts 0 | "Ask for at least one question.", Generate disabled |
| E6 | Step 4, fewer questions than SLOs / SLO without a question of the chosen types | Warning shown, paper can still be made |

## Error states

| # | Where | How tested | Result |
|---|---|---|---|
| R1 | Step 5 Regenerate, server unreachable | Dev server stopped; also network made to fail in the page | "Could not reach the app. Check that it is running, then try again." + Try again; paper stays; Try again regenerates once the network is back |
| R2 | Step 2 loading, server unreachable (Urdu) | Network made to fail in the page | Urdu message + "دوبارہ کوشش کریں"; retry loads the 8 SLOs |
| R3 | Too many questions | Asked 25 MCQs (max 20) | Row error with detail, red box, Generate disabled (EN + UR) |
| R4 | Broken question bank | `bank.json` broken on purpose (task 2.1) | Clear message instead of a crash |
| R5 | Bad print link | Unknown question id (task 2.7) | "This page cannot be printed" with the reason |
