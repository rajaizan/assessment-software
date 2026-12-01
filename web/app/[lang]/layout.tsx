import type { Metadata } from "next";
import { notFound } from "next/navigation";

import "../globals.css";

import { I18nProvider } from "@/components/i18n/provider";
import { fontVariables } from "@/lib/fonts";
import { dirOf, getMessages, hasLocale, LOCALES } from "@/lib/i18n";

/** Root layout for the teacher's screens: /en (left-to-right) and /ur (right-to-left). */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const m = getMessages(lang);
  return { title: m.app.name, description: "Class 7 General Science test papers" };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <html lang={lang} dir={dirOf(lang)} className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full">
        <I18nProvider locale={lang} messages={getMessages(lang)}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
