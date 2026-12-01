import { notFound } from "next/navigation";

import { Wizard } from "@/components/wizard/wizard";
import { getMessages, hasLocale } from "@/lib/i18n";
import { BankLoadError } from "@/lib/server/bank/load";
import { listBooks, listChapters } from "@/lib/server/catalog";

/** The teacher's wizard. Book and chapter data come from the server catalog (task 2.2). */
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  let data: {
    book: ReturnType<typeof listBooks>[number];
    chapters: ReturnType<typeof listChapters>["chapters"];
  } | null = null;
  try {
    const [book] = listBooks();
    data = { book, chapters: listChapters(book.id).chapters };
  } catch (error) {
    if (!(error instanceof BankLoadError)) throw error;
  }
  if (data) return <Wizard book={data.book} chapters={data.chapters} />;
  const m = getMessages(lang);
  return (
    <main className="mx-auto max-w-xl p-8">
      <div
        role="alert"
        className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-destructive"
      >
        {m.api.bank_broken}
      </div>
    </main>
  );
}
