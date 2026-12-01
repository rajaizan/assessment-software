import { Suspense } from "react";

import { PrintButton } from "@/components/print/print-button";
import { PrintError, PrintLoading, PrintSheet, printErrorMessage } from "@/components/print/print-states";
import { buildStudentPaper, readPrintQuery, type PaperHeader, type Section, type StudentQuestion } from "@/lib/server/print";

/** The student question paper (A4). No answers, SLO codes, levels or notes. */
export default function PaperPage(props: PageProps<"/print/paper">) {
  return (
    <Suspense fallback={<PrintLoading />}>
      <Paper searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Paper({ searchParams }: Pick<PageProps<"/print/paper">, "searchParams">) {
  let built;
  try {
    const { request, header } = readPrintQuery(await searchParams);
    built = { header, ...buildStudentPaper(request) };
  } catch (error) {
    return <PrintError message={printErrorMessage(error)} />;
  }
  const { header, info, sections } = built;

  return (
    <PrintSheet>
      <div className="mx-auto max-w-[210mm] px-4 py-6 print:max-w-none print:p-0">
        <div className="mb-6 flex items-center justify-between gap-4 print:hidden">
          <p className="text-sm text-neutral-600">Check the paper, then print it or choose “Save as PDF”.</p>
          <PrintButton label="Print paper" />
        </div>

        <Header header={header} info={info} />

        {sections.map((section) => (
          <PaperSection key={section.type} section={section} />
        ))}
      </div>
    </PrintSheet>
  );
}

function Header({ header, info }: { header: PaperHeader; info: ReturnType<typeof buildStudentPaper>["info"] }) {
  const line = (value: string, width = "w-40") =>
    value ? <span className="font-medium">{value}</span> : <span className={`inline-block border-b border-black ${width}`}>&nbsp;</span>;
  return (
    <header className="border-b-2 border-black pb-3">
      <p className="text-center text-lg font-bold uppercase">{header.school || line("", "w-72")}</p>
      <p className="mt-1 text-center text-base font-semibold">
        {info.className} · {info.subject} · Chapter {info.chapter}: {info.chapterTitle}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        <p>Date: {line(header.date, "w-32")}</p>
        <p className="text-right">Total marks: <span className="font-medium">{info.totalMarks}</span></p>
        <p>Name: {line("", "w-56")}</p>
        <p className="text-right">Time allowed: {line(header.time, "w-24")}</p>
        <p>Roll No: {line("", "w-32")}</p>
      </div>
    </header>
  );
}

function PaperSection({ section }: { section: Section<StudentQuestion> }) {
  return (
    <section className="mt-5">
      <h2 className="keep-with-next flex justify-between gap-4 font-bold">
        <span>
          {section.letter}. {section.title}
        </span>
        <span>
          ({section.questions.length} × {section.marksEach} = {section.marksTotal})
        </span>
      </h2>
      <p className="keep-with-next text-sm italic">{section.instruction}</p>
      <ol className="mt-2 space-y-3">
        {section.questions.map((q) => {
          // a question that starts with part "a." shows that part on the number's line
          const [first, ...rest] = q.stem ? [null, ...q.parts] : q.parts;
          return (
          <li key={q.number} className="avoid-break text-[15px] leading-snug">
            <div className="flex gap-2">
              <span className="w-6 shrink-0 text-right font-medium">{q.number}.</span>
              <div className="flex-1">
                <div className="flex justify-between gap-4">
                  {first ? (
                    <span className="flex gap-2">
                      <span className="w-4 shrink-0">{first.label}.</span>
                      <span>{first.text}</span>
                    </span>
                  ) : (
                    <span>{q.stem}</span>
                  )}
                  <span className="shrink-0 text-sm">({q.marks})</span>
                </div>
                {rest.length > 0 && (
                  <ol className="mt-0.5 space-y-0.5">
                    {rest.map((part) => (
                      <li key={part!.label} className="flex gap-2">
                        <span className="w-4 shrink-0">{part!.label}.</span>
                        <span>{part!.text}</span>
                      </li>
                    ))}
                  </ol>
                )}
                {q.figure && (
                  // eslint-disable-next-line @next/next/no-img-element -- printed as-is, no optimisation needed
                  <img src={`/${q.figure}`} alt="Diagram for this question" className="mt-2 h-auto w-44 border border-neutral-300" />
                )}
                {q.options.length > 0 && (
                  <ol className="mt-1 grid grid-cols-2 gap-x-6 gap-y-0.5">
                    {q.options.map((option, i) => (
                      <li key={option} className="flex gap-2">
                        <span className="w-4 shrink-0">{"abcd"[i]}.</span>
                        <span>{option}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </li>
          );
        })}
      </ol>
    </section>
  );
}
