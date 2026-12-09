import { Check } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { PrintError, PrintLoading, PrintSheet, printErrorMessage } from "@/components/print/print-states";
import { PrintToolbar, queryOf } from "@/components/print/print-toolbar";
import { getMessages } from "@/lib/i18n";
import { buildAnswerKey, readPrintQuery, type KeyQuestion, type Section } from "@/lib/server/print";

/** The answer key (teacher only): answers, book pages, levels, generated-question notes,
 *  and SLO codes when "Show SLO numbers" is on. */
export default function AnswerKeyPage(props: PageProps<"/print/answer-key">) {
  return (
    <Suspense fallback={<PrintLoading />}>
      <AnswerKey searchParams={props.searchParams} />
    </Suspense>
  );
}

async function AnswerKey({ searchParams }: Pick<PageProps<"/print/answer-key">, "searchParams">) {
  const params = await searchParams;
  const query = queryOf(params);
  let built;
  try {
    const { request, header, showCodes, lang } = readPrintQuery(params);
    built = { header, showCodes, lang, ...buildAnswerKey(request) };
  } catch (error) {
    return <PrintError message={printErrorMessage(error)} query={query} />;
  }
  const { header, showCodes, lang, info, sections } = built;

  const toggle = new URLSearchParams(query);
  toggle.delete("codes");
  if (!showCodes) toggle.set("codes", "1");

  return (
    <PrintSheet>
      <div className="mx-auto max-w-[210mm] px-4 py-6 print:max-w-none print:p-0">
        <PrintToolbar lang={lang} kind="answer-key" query={query}>
          <Link href={`/print/answer-key?${toggle.toString()}`} role="checkbox" aria-checked={showCodes} className="flex items-center gap-2">
            <span
              className={`inline-flex size-4 items-center justify-center rounded border ${showCodes ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-400"}`}
            >
              {showCodes && <Check className="size-3" aria-hidden />}
            </span>
            {getMessages(lang).print.showCodes}
          </Link>
        </PrintToolbar>

        <header className="border-b-2 border-black pb-3">
          <p className="text-center text-lg font-bold uppercase">Answer key · for the teacher only</p>
          <p className="mt-1 text-center text-base font-semibold">
            {header.school ? `${header.school} · ` : ""}
            {info.className} · {info.subject} · Chapter {info.chapter}: {info.chapterTitle}
          </p>
          <p className="mt-1 text-center text-sm">
            {info.questionCount} questions · Total marks {info.totalMarks}
            {header.date ? ` · ${header.date}` : ""}
          </p>
        </header>

        {sections.map((section) => (
          <KeySection key={section.type} section={section} showCodes={showCodes} />
        ))}
      </div>
    </PrintSheet>
  );
}

function KeySection({ section, showCodes }: { section: Section<KeyQuestion>; showCodes: boolean }) {
  return (
    <section className="mt-5">
      <h2 className="keep-with-next font-bold">
        {section.letter}. {section.title} ({section.questions.length} × {section.marksEach} = {section.marksTotal})
      </h2>
      <ol className="mt-2 space-y-3">
        {section.questions.map((q) => (
          <li key={q.number} className="avoid-break border-b border-neutral-200 pb-2 text-sm leading-snug">
            <div className="flex gap-2">
              <span className="w-6 shrink-0 text-right font-medium">{q.number}.</span>
              <div className="flex-1">
                <p className="text-neutral-700">{q.text}</p>
                <p className="mt-1">
                  <span className="font-semibold">Answer: </span>
                  {q.answer}
                </p>
                <p className="mt-1 text-xs text-neutral-700">
                  {q.notInBook
                    ? `Not stated in the chapter (checked online)${q.pages.length > 0 ? `; see book page ${q.pages.join(", ")}` : ""}`
                    : `Book page ${q.pages.join(", ")}`}{" "}
                  · Level: {q.level}
                  {showCodes ? ` · SLO ${q.slos.join(", ")}` : ""}
                </p>
                {q.note && <p className="mt-0.5 text-xs italic text-neutral-700">{q.note}</p>}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
