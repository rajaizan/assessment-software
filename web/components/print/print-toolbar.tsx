import { ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";

import { PrintButton } from "@/components/print/print-button";
import { dirOf, getMessages, type Locale } from "@/lib/i18n";

/**
 * The on-screen bar above a printout (hidden on paper): Back to the paper (the wizard
 * restores the review step with the paper, swaps and locks), a link to the other printout,
 * and Print. In the teacher's language; the printout itself stays English (ADR 0005).
 */
export function PrintToolbar(props: {
  lang: Locale;
  kind: "paper" | "answer-key";
  /** the print link's query, to open the other printout with the same paper */
  query: URLSearchParams;
  children?: React.ReactNode;
}) {
  const m = getMessages(props.lang);
  const other = new URLSearchParams(props.query);
  other.delete("codes");
  const otherKind = props.kind === "paper" ? "answer-key" : "paper";
  const button = "inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium";

  return (
    <div lang={props.lang} dir={dirOf(props.lang)} className="mb-6 flex flex-col gap-3 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/${props.lang}`} className={`${button} border-neutral-300 bg-white hover:bg-neutral-50`}>
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
          {m.print.back}
        </Link>
        <Link href={`/print/${otherKind}?${other.toString()}`} className={`${button} border-neutral-300 bg-white hover:bg-neutral-50`}>
          <FileText className="size-4" aria-hidden />
          {props.kind === "paper" ? m.print.toKey : m.print.toPaper}
        </Link>
        <span className="flex-1" />
        <PrintButton label={props.kind === "paper" ? m.reviewStep.printPaper : m.reviewStep.printKey} />
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm leading-loose text-neutral-600">
        <p className="flex-1">{props.kind === "paper" ? m.print.paperHint : m.print.keyHint}</p>
        {props.children}
      </div>
    </div>
  );
}

/** Rebuild the print link's query from the page's search params (strings only). */
export function queryOf(params: Record<string, string | string[] | undefined>): URLSearchParams {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
  }
  return query;
}
