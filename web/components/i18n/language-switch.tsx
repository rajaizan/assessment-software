"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { getMessages, LOCALES, type Locale } from "@/lib/i18n";

import { useI18n } from "./provider";

/** Same page in the other language: /en/... ⇄ /ur/... */
export function pathFor(pathname: string, locale: Locale): string {
  const rest = pathname.replace(/^\/(en|ur)(?=\/|$)/, "");
  return `/${locale}${rest}`;
}

/** EN ⇄ اردو switch (ADR 0005). Each option is written in its own language. */
export function LanguageSwitch({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const frame = tone === "dark" ? "bg-white/10" : "bg-muted";
  return (
    <nav aria-label={t((m) => m.app.language)} className={`flex rounded-lg p-0.5 text-sm ${frame}`}>
      {LOCALES.map((option) => {
        const active = option === locale;
        const name = getMessages(option).app.languageName;
        return (
          <Link
            key={option}
            href={pathFor(pathname, option)}
            hrefLang={option}
            lang={option}
            aria-current={active ? "true" : undefined}
            className={`flex-1 rounded-md px-3 py-1 text-center ${
              active ? "bg-white font-bold text-foreground" : tone === "dark" ? "text-white/80 hover:text-white" : "text-muted-foreground"
            }`}
          >
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
