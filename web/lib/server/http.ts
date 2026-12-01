import "server-only";

import path from "node:path";

import { BankLoadError } from "./bank/load";
import { NotFoundError } from "./catalog";

/** JSON body of every API error: a message the UI can show, plus details for data problems. */
export interface ApiError {
  error: string;
  file?: string;
  problems?: string[];
}

/** Run a handler body and turn known errors into JSON responses with the right status. */
export function respond(body: () => unknown): Response {
  try {
    return Response.json(body());
  } catch (error) {
    if (error instanceof NotFoundError) {
      return Response.json({ error: error.message } satisfies ApiError, { status: 404 });
    }
    if (error instanceof BankLoadError) {
      const detail: ApiError = {
        error: "The question bank could not be loaded.",
        file: path.basename(error.file),
        problems: error.problems,
      };
      return Response.json(detail, { status: 500 });
    }
    throw error;
  }
}
