import { format, type Params } from "../i18n";
import { en, type ApiCode } from "../i18n/messages/en";

/**
 * A message for the teacher: a stable code (the screens translate it, ADR 0005),
 * its values, and the English text built from lib/i18n/messages/en.ts.
 */
export interface Notice {
  code: ApiCode;
  text: string;
  params?: Params;
}

export function notice(code: ApiCode, params?: Params): Notice {
  const result: Notice = { code, text: format(en.api[code], params) };
  if (params) result.params = params;
  return result;
}
