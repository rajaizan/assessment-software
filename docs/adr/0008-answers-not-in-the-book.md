# ADR 0008 – Exercise answers the chapter does not state

Date: 2026-12-08 · Status: accepted (Izan)

## Context
Two Chapter 2 exercise MCQs have answers the chapter never prints: MCQ 4 (mixing of blood is
prevented by the **septum**) and MCQ 9 (too few red blood cells leads to **anemia**). Every
exercise question must stay in the bank (bank rule 1), but every answer was to quote the book
(bank rule 6). No other option of either MCQ is right.

## Decision
Izan: "just keep the correct answer after verifying from the online sources if not available in
the book content".
- Only for **exercise** questions. Generated questions still come only from the book.
- The answer entry (`answers.json`) and the question (`bank.json`) carry `not_in_book`: a note
  on what the book does and does not say, and at least one `https://` web source.
  `answer_sources` may still give the closest book page (e.g. page 33 for the septum).
- The validator lets such an answer use a word the chapter lacks; nothing else is relaxed.
- The answer key prints "Not stated in the chapter (checked online); see book page N".
  The student paper is unchanged.
  Update (Izan, 2026-12-12): the key no longer prints that line; such an answer shows like any
  other (book page if there is one, then level). The data still stores `not_in_book` and sources.
- Claude checks the book (page images) first, then the web; Izan is asked only if sources
  disagree or no option is clearly right.

## Also decided for Chapter 2
- The book's section B skips number 5 (1, 2, 3, 4, 6 … 12). The extractor now accepts a skipped
  printed number and keeps the book's numbers, so ids follow the book (no `ch02-ex-b05`).
- MCQ 5's question line is cut off in the scan; Izan typed it from the physical book:
  "Identify the changes that truly represent Exhalation."
