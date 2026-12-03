# ADR 0006 – "Classroom Blue" look

Date: 2026-12-03 · Status: accepted (Izan)

## Context
Izan felt the "Board Green" screens (ADR 0005, Direction B) did not feel like a test-maker
app and that everything looked green. He showed two pictures of school-icon backgrounds.
Four options were drawn on the real SLO screen for laptop and phone
(`docs/design/backgrounds.html` / `.png`); Izan picked **A · Classroom Blue**.

## Decision
- Wizard layout stays as in Direction B (side panel on laptop, top bar on phone, cards,
  Back / Next bar). Only colours and the background change.
- Navy side panel / top bar (`--side`), blue "board" behind the steps with faint white school
  icons (`--board`, `public/patterns/classroom.svg`, built from the option page's icons).
- Blue primary for selections and ordinary buttons; **yellow highlight** (`--highlight`) only
  for the main action (Next / Generate paper) and the current step.
- Level tags: Knowledge blue, Understanding yellow, Evaluate red.
- Text straight on the board is white (`.board` in `globals.css`); cards, inputs, buttons and
  messages keep dark text on white.
- The app is light only: Tailwind's `dark:` variant now needs a `.dark` class, so a computer
  in dark mode no longer makes buttons see-through.
- Print pages are unchanged: plain white A4.

## Consequences
Two accent colours (blue + yellow) instead of one; yellow is kept to the one main action
per screen. New screens must check text that sits on the board.
