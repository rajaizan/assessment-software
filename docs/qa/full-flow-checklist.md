# Full-flow QA (task 4.1)

The whole teacher flow from choosing the chapter to the printed paper, run on 2026-12-02
in the browser pane: **laptop** (1280 px, English, LTR) and **phone** (375 px, Urdu, RTL,
then switched to English). Every control and state was already checked in
`wizard-checklist.md` (task 3.6); this run checks that they work together end to end.
Result: **all pass** after one fix (F1).

## Automated checks

| # | Check | Result |
|---|---|---|
| A1 | `npm test` (Vitest) | 104 passed |
| A2 | `pytest` (pipeline) | 84 passed |
| A3 | `pipeline/validate_questions.py 1` | 36 of 36 questions pass; no code uncovered |
| A4 | `npm run lint`, `npm run typecheck` | clean |
| A5 | `npm run build` (production build) | builds; all routes listed |
| A6 | Generator, 200 seeds each: Easy / Balanced / Challenging × counts 12-6-2, 8-4-0, 20-12-4 (all 8 SLOs) | Every paper covers all 8 SLOs, no question twice. Spread is as close to the target as the bank allows, e.g. Balanced 12-6-2 → 7/9/4 (target 8/8/4; the chapter has only 7 lower-level questions); Challenging 12-6-2 → 4/8/8 exactly |

## Laptop, English

| # | Step | Result |
|---|---|---|
| L1 | Step 1: book + Chapter 1, other chapters locked | pass |
| L2 | Step 2: Select all 8 → "36 questions available" (questions shared by two SLOs counted once) | pass |
| L3 | Step 3: Balanced; level panel 7 / 19 / 10 available (= 36), 40 / 40 / 20 % | pass |
| L4 | Step 4: 12 MCQ, 6 short, 2 long → "20 questions · 34 marks" | pass |
| L5 | Step 5: paper of 20; note "Wanted 8 lower-level question(s); the selected SLOs gave only 7, so 1 came from the nearest level." | pass |
| L6 | Lock, Swap (same type, other questions untouched), Regenerate (2 locked kept, 20 unique) | pass |
| L7 | School name, date (today), time → Print paper / Print answer key | pass |
| L8 | A4 PDF of the 20-question paper (2 pages) and answer key (3 pages), headless Chrome | Header, sections A/B/C with marks, options in two columns; no codes, levels or notes on the paper; key has answers, book pages, levels and the "(Newly generated - SLO …, extra MCQ)" notes |

## Phone, Urdu (then English)

| # | Step | Result |
|---|---|---|
| P1 | Steps 1–2 in Urdu: Nastaliq, RTL, "آگے" button; level names stay English (ADR 0005) | pass |
| P2 | Step 3 Custom: 110 % → Urdu error, Next disabled; 50/30/20 → "کل 100%" ✓ | pass |
| P3 | Step 4: 21 MCQs (max 20) → Urdu error with detail, Generate disabled | pass after **F1** |
| P4 | Step 5 in Urdu: paper of 21 / 35 marks with the Urdu level note; Lock | pass |
| P5 | Print paper from Urdu: toolbar in Urdu, paper in English; "پیپر پر واپس" returns to step 5 with the lock | pass |
| P6 | Switch to English on step 5: paper and lock kept, page LTR | pass |
| P7 | Regenerate with the network failing: "Could not reach the app…" + Try again; retry works, lock kept | pass |

## Found and fixed

| # | Problem | Fix |
|---|---|---|
| F1 | Urdu, step 4: the detail "(MCQ: آپ نے 21 مانگے، منتخب SLOs میں صرف 20 ہیں)" was laid out left to right because it starts with the English word "MCQ", so the Urdu words came out of order | `step-counts.tsx`: the `<bdi>` around the detail now gets `dir="rtl"` on Urdu pages |

## Checked, not a problem

- The first laptop paper came out 3/11/6 levels: it had been made with **No preset** (no
  target), not Balanced. With Balanced the spread follows the target (A6, L5).
- Locking one question and pressing Swap on another in the same instant can drop the
  lock; a person cannot do this, because all buttons wait while a Swap runs (checked).
- The difficulty cards show as "radio" without a name in the browser tool's list; ARIA
  radios take their name from their visible text, so screen readers read "Balanced" etc.
