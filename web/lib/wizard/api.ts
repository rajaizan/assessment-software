"use client";

import { useCallback, useEffect, useState } from "react";

import type { CodedMessage } from "@/components/i18n/provider";
import type { SloList } from "@/lib/server/catalog";
import type { Availability } from "@/lib/server/selection/availability";
import type { CheckResult } from "@/lib/server/selection/check";
import type { Percentages, PresetName } from "@/lib/server/selection/difficulty";
import type { Paper } from "@/lib/server/selection/generate";
import type { SwapResult } from "@/lib/server/selection/swap";

/**
 * The screens ask the backend for everything (ADR 0004). These helpers call the API and
 * turn its errors into coded messages the screens show in the teacher's language (ADR 0005).
 */

export class ApiFailure extends Error {
  constructor(readonly message_: CodedMessage) {
    super(message_.text);
  }
}

const NETWORK: CodedMessage = { code: "network", text: "Could not reach the app server." };

export async function callApi<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiFailure(NETWORK);
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    if (body && typeof body.code === "string") {
      throw new ApiFailure({ code: body.code, text: body.error ?? body.code, params: body.params });
    }
    throw new ApiFailure({ code: "bank_broken", text: `HTTP ${response.status}` });
  }
  return body as T;
}

const post = (body: unknown, signal?: AbortSignal): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
  signal,
});

export const api = {
  slos: (book: string, chapter: number, signal?: AbortSignal) =>
    callApi<SloList>(`/api/books/${encodeURIComponent(book)}/chapters/${chapter}/slos`, { signal }),
  availability: (book: string, chapter: number, slos: string[], signal?: AbortSignal) =>
    callApi<Availability>("/api/availability", post({ book, chapter, slos }, signal)),
  presets: (signal?: AbortSignal) => callApi<{ presets: Record<PresetName, Percentages> }>("/api/difficulty", { signal }),
  check: (body: CheckBody, signal?: AbortSignal) => callApi<CheckResult>("/api/check", post(body, signal)),
  generate: (body: CheckBody & { seed?: number; locked?: string[] }, signal?: AbortSignal) =>
    callApi<Paper>("/api/generate", post(body, signal)),
  swap: (body: { book: string; chapter: number; slos: string[]; paper: string[]; swap: string }, signal?: AbortSignal) =>
    callApi<SwapResult>("/api/swap", post(body, signal)),
};

export interface CheckBody {
  book: string;
  chapter: number;
  slos: string[];
  counts: { mcq: number; short: number; long: number };
  difficulty: { preset: string; custom?: Percentages };
}

export type Remote<T> =
  /** `data` = the previous answer, still shown while a new one loads */
  | { status: "loading"; data?: T }
  | { status: "error"; error: CodedMessage; retry: () => void }
  | { status: "ready"; data: T };

/**
 * Load something from the backend whenever `key` changes; an older answer that arrives
 * late is ignored. `load` returning null means "nothing to load".
 */
export function useRemote<T>(key: string, load: (signal: AbortSignal) => Promise<T> | null): Remote<T> {
  const [state, setState] = useState<Remote<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    const pending = load(controller.signal);
    if (!pending) return () => controller.abort();
    // a new request starts: loading, but keep the previous answer on screen meanwhile
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((prev) => ({ status: "loading", data: prev.status === "error" ? undefined : prev.data }));
    pending.then(
      (data) => setState({ status: "ready", data }),
      (error: unknown) => {
        if ((error as Error).name === "AbortError") return;
        const message = error instanceof ApiFailure ? error.message_ : NETWORK;
        setState({ status: "error", error: message, retry });
      },
    );
    return () => controller.abort();
    // `load` is recreated every render; `key` says when to load again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  return state;
}
