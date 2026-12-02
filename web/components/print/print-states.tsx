import Link from "next/link";

import { DEFAULT_LOCALE, getMessages, hasLocale } from "@/lib/i18n";
import { BankLoadError } from "@/lib/server/bank/load";
import { BadRequestError, NotFoundError } from "@/lib/server/errors";

/** Shared wrappers for the print pages: always black on white, A4 width on screen. */
export function PrintSheet({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-white text-black">{children}</div>;
}

export function PrintLoading() {
  return (
    <PrintSheet>
      <p className="mx-auto max-w-[210mm] px-4 py-10 text-sm text-neutral-600">Preparing the page…</p>
    </PrintSheet>
  );
}

/** Turn a known error into a message; unknown errors are re-thrown. */
export function printErrorMessage(error: unknown): string {
  if (error instanceof BadRequestError || error instanceof NotFoundError) return error.message;
  if (error instanceof BankLoadError) return "The question bank could not be loaded.";
  throw error;
}

export function PrintError({ message, query }: { message: string; query?: URLSearchParams }) {
  const asked = query?.get("lang") ?? "";
  const lang = hasLocale(asked) ? asked : DEFAULT_LOCALE;
  return (
    <PrintSheet>
      <div className="mx-auto max-w-[210mm] px-4 py-10">
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900">
          <h1 className="font-semibold">This page cannot be printed</h1>
          <p className="mt-1 text-sm">{message}</p>
          <p className="mt-2 text-sm">Go back to the paper and open the print page again.</p>
        </div>
        <Link href={`/${lang}`} lang={lang} className="mt-4 inline-block rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-50">
          {getMessages(lang).print.back}
        </Link>
      </div>
    </PrintSheet>
  );
}
