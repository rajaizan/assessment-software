import "server-only";

import path from "node:path";

import { z } from "zod";

import type { Params } from "../i18n";
import { BankLoadError } from "./bank/load";
import { BadRequestError, NotFoundError } from "./errors";
import { notice, type Notice } from "./notice";

/**
 * JSON body of every API error: the English message, its code and values (the screens
 * show it in the teacher's language, ADR 0005), and details for data problems.
 */
export interface ApiError {
  error: string;
  code: Notice["code"];
  params?: Params;
  /** further messages, each with its own code */
  details?: Notice[];
  /** technical detail in English (wrong request fields, broken data file) */
  problems?: string[];
  file?: string;
}

function body(main: Notice, extra: Partial<ApiError> = {}): ApiError {
  const out: ApiError = { error: main.text, code: main.code, ...extra };
  if (main.params) out.params = main.params;
  return out;
}

/** Run a handler body and turn known errors into JSON responses with the right status. */
export async function respond(run: () => unknown | Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await run());
  } catch (error) {
    if (error instanceof NotFoundError) {
      return Response.json(body(error.notice), { status: 404 });
    }
    if (error instanceof BadRequestError) {
      const extra: Partial<ApiError> = {};
      if (error.details.length > 0) {
        extra.details = error.details;
        extra.problems = error.problems;
      }
      return Response.json(body(error.notice, extra), { status: 400 });
    }
    if (error instanceof BankLoadError) {
      return Response.json(body(notice("bank_broken"), { file: path.basename(error.file), problems: error.problems }), {
        status: 500,
      });
    }
    throw error;
  }
}

/** Read a JSON request body and check it with a Zod schema; problems become a 400. */
export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw BadRequestError.of("body_not_json");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => `${issue.path.join(".") || "(body)"}: ${issue.message}`);
    // field problems are technical (the screens never send a malformed body); kept in English
    throw new BadRequestError(
      notice("bad_fields"),
      fields.map((text) => ({ code: "bad_fields", text })),
    );
  }
  return result.data;
}
