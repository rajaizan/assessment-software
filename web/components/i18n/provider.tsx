"use client";

import { createContext, useContext, useMemo } from "react";

import { format, type Locale, type Messages, type Params } from "@/lib/i18n";
import type { ApiCode } from "@/lib/i18n/messages/en";

/** A message from the backend: a code to translate, its values, and English text as fallback. */
export interface CodedMessage {
  code: string;
  text: string;
  params?: Params;
}

interface I18n {
  locale: Locale;
  messages: Messages;
  /** t((m) => m.sloStep.title, { count: 3 }) */
  t: (pick: (m: Messages) => string, params?: Params) => string;
  /** a backend message in the current language (falls back to its English text) */
  api: (message: CodedMessage) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: React.ReactNode }) {
  const value = useMemo<I18n>(
    () => ({
      locale,
      messages,
      t: (pick, params) => format(pick(messages), params, messages),
      api: (message) => {
        const template = messages.api[message.code as ApiCode];
        return template ? format(template, message.params, messages) : message.text;
      },
    }),
    [locale, messages],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}
