import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiFailure, callApi } from "./api";

const reply = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

afterEach(() => vi.unstubAllGlobals());

describe("callApi (task 3.2)", () => {
  it("returns the data of a good answer", async () => {
    vi.stubGlobal("fetch", reply(200, { total: 17 }));
    await expect(callApi("/api/availability")).resolves.toEqual({ total: 17 });
  });

  it("turns a backend error into a coded message the screens can translate", async () => {
    vi.stubGlobal("fetch", reply(404, { error: "Chapter 2 is not available yet", code: "chapter_not_available", params: { chapter: 2 } }));
    const failure = await callApi("/x").catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiFailure);
    expect((failure as ApiFailure).message_).toEqual({ code: "chapter_not_available", text: "Chapter 2 is not available yet", params: { chapter: 2 } });
  });

  it("reports a network failure with its own code", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const failure = (await callApi("/x").catch((e: unknown) => e)) as ApiFailure;
    expect(failure.message_.code).toBe("network");
  });

  it("does not hide a cancelled request", async () => {
    const abort = Object.assign(new Error("aborted"), { name: "AbortError" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(abort));
    await expect(callApi("/x")).rejects.toBe(abort);
  });
});
