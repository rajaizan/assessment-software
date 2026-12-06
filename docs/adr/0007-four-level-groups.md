# ADR 0007 – Four level groups and the client's SLO list for all chapters

Date: 2026-12-06 · Status: accepted (Izan, for the client)

## Context
All chapters are to be added. The client sent its coded SLO list for the whole book (DCRD
"Term-Wise Syllabus", now `docs/client-slo-list.md`). It uses levels the app did not know:
Analyze, Create, Affective (Organizing) and the psychomotor levels P-M Set, P-M Mechanism,
P-M Guided Response. The old grouping (lower / middle / higher) had no place for them.

## Decision
- Four level groups, in this order (also the "nearest level" order):
  | Group | Levels |
  |---|---|
  | Knowledge | Knowledge |
  | Understanding | Understanding |
  | Application | Application, Analysis / Analyze, Evaluate |
  | Practical | P-M Set, P-M Mechanism, P-M Guided Response, Create, Affective (Organizing) |
- Evaluate, Analysis and Analyze are **shown as "Application"** everywhere (review screen,
  answer key, SLO cards). `data/levels.json` keeps a `display` map; `slos.json` stores the
  shown name as `level` and the client's word as `client_level`. Chapter 1's three Evaluate
  codes (01, 07, 08) are now Application.
- Affective (Organizing) was in none of the client's four groups; Izan put it in Practical.
- Presets (% Knowledge / Understanding / Application / Practical):
  Easy 60/30/5/5, Balanced 40/40/10/10, Challenging 20/40/20/20. A chapter with no Practical
  questions fills that share from the nearest level (Application) and says so.
- Codes and levels of new chapters come from `docs/client-slo-list.md`; Claude types each
  chapter's `slos.txt` from it plus the book's own SLO list.
- Step 1 of the wizard chooses **one** chapter (radio). Several chapters at once = Term Exam,
  still "Coming soon".

## Consequences
- Group keys changed in pipeline and app (`knowledge`, `understanding`, `application`,
  `practical`); the wizard's saved state moved to `paper-maker.wizard.v3`.
- New colour for Practical tags (green); Application keeps the red of the old "higher".
- With most chapters having no Practical SLO, Balanced papers usually show one "came from
  the nearest level" note. That is honest and expected.
