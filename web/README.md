# web – Assessment Paper Generator (Next.js)

Teacher app and backend in one Next.js project (ADR 0004). All selection and
validation logic lives on the server in `lib/server/`; the screens in `components/`
only show what the API returns. English / Urdu screens: ADR 0005.

```
npm install
npm run dev           # http://localhost:3000  (/ → /en or /ur)
npm test              # Vitest
npm run lint
npm run typecheck     # if route types are missing: npx next typegen
npm run i18n:review   # after changing texts: rewrites docs/urdu-review.md
```

The app reads the question bank from the repo's `data/` folder
(`data/chNN/bank.json`, `slos.json`, `data/levels.json`, `data/book.json`), built by the
Python pipeline (`pipeline/run_chapter.py N`). Set `BANK_DATA_DIR` to use another folder.
A chapter is active as soon as its `bank.json` exists; only `approved` questions are used.

## Map

| Where | What |
|---|---|
| `app/[lang]/` | Teacher wizard, `/en` and `/ur` (root layout sets `lang` and `dir`) |
| `app/print/` | Print pages (own root layout, always English): `/print/paper`, `/print/answer-key` |
| `app/api/` | Backend: books, chapters, slos, availability, difficulty, check, generate, swap |
| `lib/server/` | All rules: bank loader (Zod), catalog, selection (availability, check, generate, swap), print data, coded messages |
| `lib/i18n/` | `messages/en.ts`, `messages/ur.ts` (same keys), `format()` |
| `lib/wizard/` | Wizard state (sessionStorage) and API helpers |
| `components/wizard/` | The five steps, shell, print panel |
| `proxy.ts` | `/` → last language (cookie `lang`), else English |
| `docs/qa/wizard-checklist.md` | Manual check list of every control and state |

## Developer notes (learned the hard way)

**Machine.** Node 22.23.5 is a portable install in `%LOCALAPPDATA%\Programs\nodejs`
(Windows Installer failed with error 1723 on this PC). New terminals find it via the user
PATH; in an old shell run `export PATH="/c/Users/Izan/AppData/Local/Programs/nodejs:$PATH"`.
The Python pipeline uses `../.venv` (Python 3.12).

**Next.js 16 is different** (see `AGENTS.md`; docs in `node_modules/next/dist/docs/`):
- Cache Components are on: a page may not export `dynamic`; reading `searchParams`,
  cookies or headers must happen inside a `<Suspense>` boundary (see the print pages).
- `middleware` is now `proxy.ts`. Route handlers get `ctx.params` as a Promise;
  `RouteContext<"/api/...">` / `PageProps<"/...">` types come from `next typegen`.
- A route file may only export handlers (schemas live in `lib/server/selection/requests.ts`).

**Dev server.** Turbopack sometimes keeps serving old server code after an edit: stop and
start `npm run dev`. After changing fonts or `globals.css` also delete `.next/`.
The Vitest cache lives outside the project for the same reason (`vitest.config.mts`).
The dev badge is off (`next.config.ts`) because it covered Back / Next on phones.

**Works offline.** The app needs no internet, also in `npm run dev`: the two fonts are files
in `public/fonts/` (SIL Open Font License, from Google Fonts), loaded by `@font-face` in
`app/globals.css`. Do not go back to `next/font/google`: it downloads the fonts when the
server starts, and with Wi-Fi off the app would not start (Izan, 2026-12-04).

**Urdu font.** Urdu letters must reach Noto Nastaliq Urdu *before* system fonts such as
Arial (Arial has Arabic letters). So `--font-sans` in `app/globals.css` lists the
families by name: Plus Jakarta Sans, Noto Nastaliq Urdu, then system fonts. Urdu pages get
looser line heights there; English book text inside Urdu pages uses `leading-normal` and
`dir="ltr"`, codes and mixed text use `<bdi>` / `.ltr`.

**Saved data in the browser.** Wizard choices, the paper and locks: sessionStorage
`paper-maker.wizard.v2` (per tab, so the language switch keeps them; bump the key if the
shape changes). School name: localStorage `paper-maker.school`. Print links open in the
same tab and carry `lang`, so "Back to the paper" returns to the review step.

**Checking print output** (A4, no Playwright): with `npm run dev` running,
```
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu \
  --no-pdf-header-footer --virtual-time-budget=15000 --run-all-compositor-stages-before-draw \
  --user-data-dir="<scratch folder>/chrome-profile" --print-to-pdf="<scratch folder>/paper.pdf" \
  "http://localhost:3000/print/paper?book=class7-science&chapter=1&q=ch01-q005,ch01-q105"
```
Without `--virtual-time-budget` Chrome prints the "Preparing the page…" placeholder. The
command-line printer uses US Letter; Chrome's own Print dialog follows the page's A4.

**Testing error states in the browser.** Replace `window.fetch` with a function that
rejects, click the control, check the message and "Try again", then restore `fetch`
(or stop the dev server). Clicking just after stopping the server may still succeed.

**Dependencies.** shadcn/ui (base-nova, RTL) generated `components/ui/*`; it imports `cn`
from the npm package `cn` (published by the shadcn account, checked 2026-12-02), re-exported
in `lib/utils.ts`. Other runtime packages: next, react, zod, server-only, lucide-react,
@base-ui/react, class-variance-authority, tw-animate-css.
