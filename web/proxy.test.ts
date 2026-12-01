import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { pathFor } from "./components/i18n/language-switch";
import { proxy } from "./proxy";

const request = (url: string, cookie?: string) =>
  new NextRequest(new URL(url, "http://localhost:3000"), cookie ? { headers: { cookie } } : undefined);

describe("language routing (ADR 0005)", () => {
  it("sends / to English the first time", () => {
    const res = proxy(request("/"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/en");
  });

  it("sends / to the language the teacher used last", () => {
    expect(proxy(request("/", "lang=ur")).headers.get("location")).toBe("http://localhost:3000/ur");
    expect(proxy(request("/", "lang=fr")).headers.get("location")).toBe("http://localhost:3000/en");
  });

  it("remembers the language of the page being opened", () => {
    expect(proxy(request("/ur/anything")).cookies.get("lang")?.value).toBe("ur");
    expect(proxy(request("/en")).cookies.get("lang")?.value).toBe("en");
  });

  it("the switch keeps the same page in the other language", () => {
    expect(pathFor("/en", "ur")).toBe("/ur");
    expect(pathFor("/en/review", "ur")).toBe("/ur/review");
    expect(pathFor("/ur/slos", "en")).toBe("/en/slos");
    expect(pathFor("/english", "ur")).toBe("/ur/english");
  });
});
