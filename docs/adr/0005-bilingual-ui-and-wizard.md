# ADR 0005: English / Urdu screens, step-by-step wizard

Date: 2026-12-01 · Status: accepted (Izan)

## Context
Teachers in AJ&K government schools are more at ease in Urdu. Izan wants the app's
navigation and help to guide users in English **and** Urdu. The book, its questions
and the printed papers are in English. Earlier plans put "Urdu RTL" after the prototype;
this decision brings the Urdu **interface** into the prototype. Izan also wants a
distinct, non-generic look and to choose it himself.

## Decision
- A language switch (EN ⇄ اردو) changes every label, button, step title, help text and
  message. In Urdu the page is right-to-left (`dir="rtl"`) and mirrors its layout.
- Book content stays in English in both modes: SLO statements, questions, options,
  answers, and the printed paper and answer key. SLO codes and level names stay as
  the client wrote them.
- All interface text lives in two message files (English, Urdu) with the same keys;
  no text is hard-coded in components. Claude drafts the Urdu; Izan checks it before
  the demo.
- Backend messages get a stable `code` next to the English text (e.g.
  `cant_generate_more`), so the screens can show them in Urdu too. The logic stays on
  the server (ADR 0004).
- The teacher's flow is a step-by-step wizard with Next / Back and a progress bar:
  1 Chapter → 2 SLOs → 3 Difficulty → 4 Question counts → 5 Review (swap / lock /
  regenerate) → Print.
- Before building screens, Claude shows 3 clearly different design directions as
  pictures (laptop in English, phone in Urdu); Izan picks or mixes one.

## Consequences
- Every screen is tested in both languages and both directions (LTR and RTL).
- An Urdu web font is needed (loaded with the app, so it works without internet later).
- Mixed English inside Urdu text (codes like S-07-A-01, SLO statements) must keep
  its own left-to-right order.
- Urdu for the printed paper itself stays "later" (needs Urdu books).
