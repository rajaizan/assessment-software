# Demo script – Chapter 1 prototype (task 4.2)

About **8 minutes**, then questions. One laptop with Chrome. Say the lines in your own
words; the **bold** parts are what to click.

## Before the meeting (15 minutes earlier)

1. Open a terminal in `web/` and run, once:
   ```
   npm run build
   npm start
   ```
   (`npm start` is faster and steadier than `npm run dev`. Leave the terminal open.)
2. In Chrome open `http://localhost:3000/en` in a **new tab** (each tab starts fresh at
   step 1; the school name is remembered).
3. Chrome zoom 100 %, window full screen (F11), close other tabs and notifications.
4. **Backup:** make one paper and use Chrome's Print → "Save as PDF" for the paper and the
   answer key. Keep both PDFs on the desktop in case anything fails during the demo.
5. Wi-Fi is not needed: the app runs on this laptop only, fonts included. To be safe, try it
   once at home with Wi-Fi off: `npm run build`, then `npm start`, open
   `http://localhost:3000/en`.

## The demo

| # | Time | Do | Say |
|---|---|---|---|
| 1 | 0:00 | Show step 1 | "This makes a test paper from the official Class 7 General Science book in a few clicks. The teacher goes through five steps, shown on the left." |
| 2 | 0:30 | **Science Grade 7**, **Chapter 1 Plant System**, **Next** | "Chapter 1 is ready in this prototype; the other chapters are added one by one after your approval." |
| 3 | 1:00 | Point at one SLO card | "These are the chapter's 8 SLOs with your codes and cognitive levels. Each shows how many questions the bank has for it." |
| 4 | 1:30 | **Select all 8** → "36 questions available", **Next** | "The bank is the book's own exercise – all 12 MCQs, 12 short and 4 long questions – plus one extra MCQ per SLO. Every answer comes from the chapter, with its page number." |
| 5 | 2:15 | **Balanced**, point at the level panel, **Next** | "The teacher picks the difficulty: 40 % Knowledge, 40 % Understanding, 10 % Application, 10 % Practical. The app says honestly when the book doesn't have enough questions at a level." |
| 6 | 3:00 | Type **10** MCQs, **5** short, **2** long → "17 questions · 30 marks". Then type **25** MCQs to show the red message, then back to **10** | "Marks are 1, 2 and 5. It never lets you ask for more than the book has." |
| 7 | 3:45 | **Generate paper** | "Every chosen SLO gets at least one question, picked at random, never twice." |
| 8 | 4:15 | Point at the level badges; **Swap** one MCQ (pick one whose Swap is not greyed out – some say "No other question to swap") | "The teacher sees each question's level here, but levels never print on the student's paper. Swap gives another question of the same type and level." |
| 9 | 4:45 | **Lock** one question, then **Regenerate** | "Lock keeps a question; Regenerate picks the rest again. Each class can get a different paper." |
| 10 | 5:30 | Type the school name, **Print paper** | "Here is the paper, A4, ready to print or save as PDF." |
| 11 | 6:15 | **Open the answer key** | "The answer key is for the teacher only: answers, book pages, levels and which questions are the extra MCQs." |
| 12 | 7:00 | **Back to the paper**, then **اردو** in the side panel | "Teachers can use the screens in Urdu too. The book and the printed paper stay in English, like the book." |
| 13 | 7:45 | Switch back to **English** | "That is the whole flow. Questions?" |

## If something goes wrong

| Problem | What to do |
|---|---|
| Page shows "Could not reach the app" | The terminal was closed: run `npm start` again in `web/`, then press **Try again** |
| Page is blank or old | Press F5; the wizard comes back at the same step |
| Printer or PDF fails | Show the backup PDFs from the desktop |
| Anything else | Say "let me show you the printed result" and open the backup PDFs |

## Rehearsals (2026-12-02, production build via `npm start`, laptop 1280 px)

| Run | Result |
|---|---|
| 1 | Clean: steps 1–13 as written; 36 available, 17 questions · 30 marks, 25 MCQs → red message; Swap, Lock, Regenerate (lock kept); paper, answer key, Back, Urdu switch. Added the tip in row 8 (some Swap buttons are greyed out) and the "papers overlap" answer below |
| Recovery | App closed during step 9: Regenerate showed "Could not reach the app" (in Urdu, as the screen was in Urdu); after `npm start` again, **Try again** brought the paper back with its lock |
| 2 | Clean, fresh tab: same numbers; paper shows school name and sections A/B/C with no codes or levels; key shows 17 answers, 17 levels, 4 extra-MCQ notes; Back keeps the lock; Urdu ⇄ English keeps step 5 and the lock |

## Likely questions and honest answers

| Question | Answer |
|---|---|
| Other chapters / classes / subjects? | Added one chapter at a time after approval of this one; Classes 8–9 and other subjects come later. |
| Does it use AI or the internet while making papers? | No. The questions were prepared beforehand from the book; the app only picks from them, offline on this laptop. |
| Can teachers add their own questions? | Not in this prototype. |
| Two papers share many questions? | Chapter 1 has 36 questions, so papers overlap; with more chapters (and Term Exams) there is much more to choose from. |
| Urdu papers? | Later. Now the screens are in Urdu and English; papers are English like the book. |
| Term exams over several chapters? | Planned; we need to know which chapters make up each term. |
| Phones / installing it? | The screens already work on a phone; installing it for offline use comes later. |
| Where do the levels come from? | From your coded SLO list; the book prints no codes or levels. |
