import { NextResponse, type NextRequest } from "next/server";

import { DEFAULT_LOCALE, hasLocale, LOCALE_COOKIE } from "@/lib/i18n";

/**
 * "/" opens the teacher's last language (cookie), else English.
 * Visiting /en/... or /ur/... remembers that language for next time.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/") {
    const saved = request.cookies.get(LOCALE_COOKIE)?.value;
    const lang = saved && hasLocale(saved) ? saved : DEFAULT_LOCALE;
    return NextResponse.redirect(new URL(`/${lang}`, request.url));
  }
  const lang = pathname.split("/")[1];
  const response = NextResponse.next();
  if (hasLocale(lang)) {
    response.cookies.set(LOCALE_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  return response;
}

export const config = { matcher: ["/", "/en/:path*", "/ur/:path*"] };
