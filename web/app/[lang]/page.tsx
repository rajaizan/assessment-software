import { notFound } from "next/navigation";

import { LanguageSwitch } from "@/components/i18n/language-switch";
import { format, getMessages, hasLocale, type Messages, type Params } from "@/lib/i18n";
import { BankLoadError } from "@/lib/server/bank/load";
import { listBooks, listSloCodes, openChapter, usableQuestions } from "@/lib/server/catalog";

/** Temporary home (task 3.0b): the language switch on the Board Green shell.
 *  Task 3.1 turns this into the step-by-step wizard. */
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const m = getMessages(lang);
  const t = (pick: (x: Messages) => string, values?: Params) => format(pick(m), values, m);

  const [book] = listBooks();
  let slos: ReturnType<typeof listSloCodes> | null = null;
  let questionCount = 0;
  try {
    slos = listSloCodes(book.id, 1);
    // unique questions (a question shared by two SLOs counts once)
    questionCount = usableQuestions(openChapter(book.id, 1)).length;
  } catch (error) {
    if (!(error instanceof BankLoadError)) throw error;
  }
  const steps = [m.steps.chapter, m.steps.slos, m.steps.difficulty, m.steps.questions, m.steps.review];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col gap-6 bg-side p-5 text-white md:w-60">
        <div>
          <p className="text-lg font-extrabold">{m.app.name}</p>
          <p className="text-xs text-white/60">{t((x) => x.app.tagline, { class: book.class, subject: book.subject })}</p>
        </div>
        <ol className="flex flex-col gap-1">
          {steps.map((label, i) => (
            <li key={label} className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm ${i === 0 ? "bg-white font-bold text-foreground" : "text-white/80"}`}>
              <span className={`grid size-6 place-items-center rounded-md border text-xs ${i === 0 ? "border-accent bg-accent text-white" : "border-white/30"}`}>{i + 1}</span>
              {label}
            </li>
          ))}
        </ol>
        <div className="mt-auto">
          <LanguageSwitch />
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{t((x) => x.steps.stepOf, { n: 1, total: 5 })}</p>
        <h1 className="mt-1 text-2xl font-extrabold">{m.chapterStep.title}</h1>
        <p className="mt-1 text-sm text-muted">{m.chapterStep.sub}</p>

        {slos ? (
          <section className="mt-6 max-w-xl rounded-xl border border-line bg-card p-4">
            <p className="font-bold">
              {t((x) => x.chapterStep.chapter, { number: slos.chapter })} · <span className="ltr">{slos.title}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {t((x) => x.sloStep.available, { count: questionCount })} ·{" "}
              {slos.codes.length} <span className="ltr">SLOs</span>
            </p>
          </section>
        ) : (
          <section role="alert" className="mt-6 max-w-xl rounded-xl border border-red-300 bg-red-50 p-4 text-red-900">
            {m.api.bank_broken}
          </section>
        )}
      </main>
    </div>
  );
}
