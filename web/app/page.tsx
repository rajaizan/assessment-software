import { BankLoadError, getChapter, type ChapterData } from "@/lib/server/bank/load";

/** Temporary home page (task 2.1): shows that the Chapter 1 bank loads, or why it does not.
 *  Phase 3 replaces this with the teacher's flow. */

function loadState(): { data: ChapterData } | { error: BankLoadError } {
  try {
    return { data: getChapter(1) };
  } catch (error) {
    if (error instanceof BankLoadError) return { error };
    throw error;
  }
}

export default function Home() {
  const state = loadState();

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Assessment Paper Generator</h1>
      <p className="mt-1 text-sm opacity-70">Class 7 General Science · prototype</p>

      {"error" in state ? (
        <section role="alert" className="mt-8 rounded-lg border border-red-300 bg-red-50 p-4 text-red-900">
          <h2 className="font-semibold">The question bank could not be loaded</h2>
          <p className="mt-1 break-all text-sm">File: {state.error.file}</p>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {state.error.problems.slice(0, 10).map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
          {state.error.problems.length > 10 && (
            <p className="mt-2 text-sm">…and {state.error.problems.length - 10} more problems.</p>
          )}
        </section>
      ) : (
        <section className="mt-8 rounded-lg border border-black/10 p-4">
          <h2 className="font-semibold">
            Chapter {state.data.chapter}: {state.data.title}
          </h2>
          <p className="mt-1 text-sm">
            {state.data.questions.length} questions · {state.data.codes.length} SLO codes
          </p>
          <ul className="mt-3 space-y-1 text-sm">
            {state.data.codes.map((code) => (
              <li key={code.code}>
                <span className="font-mono">{code.code}</span> · {code.level} ·{" "}
                {state.data.questions.filter((q) => q.slo_ids.includes(code.code)).length} questions
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
