import type { Params } from "../i18n";
import type { ApiCode } from "../i18n/messages/en";
import { notice, type Notice } from "./notice";

/** A request for something that does not exist (unknown book, inactive chapter) → 404. */
export class NotFoundError extends Error {
  name = "NotFoundError";
  readonly notice: Notice;
  constructor(code: ApiCode, params?: Params) {
    const n = notice(code, params);
    super(n.text);
    this.notice = n;
  }
}

/** A request the server cannot accept as sent (missing or wrong fields) → 400. */
export class BadRequestError extends Error {
  name = "BadRequestError";
  readonly notice: Notice;
  /** further details, each with its own code */
  readonly details: Notice[];
  constructor(main: Notice, details: Notice[] = []) {
    super(main.text);
    this.notice = main;
    this.details = details;
  }

  /** English text of each detail (older callers and tests read these). */
  get problems(): string[] {
    return this.details.map((d) => d.text);
  }

  static of(code: ApiCode, params?: Params): BadRequestError {
    return new BadRequestError(notice(code, params));
  }
}
