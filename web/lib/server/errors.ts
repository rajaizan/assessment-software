/** A request for something that does not exist (unknown book, inactive chapter) → 404. */
export class NotFoundError extends Error {
  name = "NotFoundError";
}

/** A request the server cannot accept as sent (missing or wrong fields) → 400. */
export class BadRequestError extends Error {
  name = "BadRequestError";
  constructor(
    message: string,
    readonly problems: string[] = [],
  ) {
    super(message);
  }
}
