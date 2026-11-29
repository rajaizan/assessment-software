# web – Assessment Paper Generator (Next.js)

Teacher app and backend in one Next.js project (ADR 0004). All selection and
validation logic lives on the server in `lib/server/`.

```
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest
npm run lint
npm run typecheck
```

The app reads the question bank from the repo's `data/` folder
(`data/chNN/bank.json`, `slos.json`, `data/levels.json`), built by the Python
pipeline (`pipeline/run_chapter.py N`). Set `BANK_DATA_DIR` to use another folder.
