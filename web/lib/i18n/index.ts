import { en, type Messages } from "./messages/en";
import { ur } from "./messages/ur";

/** Interface languages (ADR 0005). Book content and printed papers stay English. */
export const LOCALES = ["en", "ur"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "lang";

const dictionaries: Record<Locale, Messages> = { en, ur };

export const hasLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);
export const getMessages = (locale: Locale): Messages => dictionaries[locale];
export const dirOf = (locale: Locale): "ltr" | "rtl" => (locale === "ur" ? "rtl" : "ltr");
export const otherLocale = (locale: Locale): Locale => (locale === "en" ? "ur" : "en");

export type Params = Record<string, string | number | readonly string[]>;

/**
 * Fill {name} in a template. Some values are words to translate too:
 * {group} knowledge/understanding/application/practical, {type} mcq/short/long, {types} a list of types.
 * Other lists are joined with ", ".
 */
export function format(template: string, params: Params = {}, messages: Messages = en): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = params[key];
    if (value === undefined) return whole;
    const { terms } = messages;
    if (key === "group" && typeof value === "string" && value in terms.groups) {
      return terms.groups[value as keyof typeof terms.groups];
    }
    if (key === "type" && typeof value === "string" && value in terms.types) {
      return terms.types[value as keyof typeof terms.types];
    }
    if (key === "types" && Array.isArray(value)) {
      return value.map((t) => terms.types[t as keyof typeof terms.types] ?? t).join(` ${terms.or} `);
    }
    return Array.isArray(value) ? value.join(", ") : String(value);
  });
}

export type { Messages };
