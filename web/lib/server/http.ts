import "server-only";

import path from "node:path";

import { z } from "zod";

import { BankLoadError } from "./bank/load";
import { BadRequestError, NotFoundError } from "./errors";

/** JSON body of every API error: a message the UI can show, plus details for data problems. */
export interface ApiError {
  error: string;
  file?: string;
  problems?: string[];
}

/** Run a handler body and turn known errors into JSON responses with the right status. */
export async function respond(body: () => unknown | Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await body());
  } catch (error) {
    if (error instanceof NotFoundError) {
      return Response.json({ error: error.message } satisfies ApiError, { status: 404 });
    }
    if (error instanceof BadRequestError) {
      const detail: ApiError = { error: error.message };
      if (error.problems.length > 0) detail.problems = error.problems;
      return Response.json(detail, { status: 400 });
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

/** Read a JSON request body and check it with a Zod schema; problems become a 400. */
export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new BadRequestError("The request body must be JSON.");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new BadRequestError(
      "The request is missing or has wrong fields.",
      result.error.issues.map((issue) => `${issue.path.join(".") || "(body)"}: ${issue.message}`),
    );
  }
  return result.data;
}
