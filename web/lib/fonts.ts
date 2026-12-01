import { Noto_Nastaliq_Urdu, Plus_Jakarta_Sans } from "next/font/google";

/**
 * Fonts are bundled with the app at build time (they work without internet).
 * The order in which they are used is set in app/globals.css (--font-sans), so that
 * Urdu letters reach Noto Nastaliq Urdu before the Arial-based fallback (ADR 0005).
 */
export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  variable: "--font-nastaliq",
  display: "swap",
});

export const fontVariables = `${jakarta.variable} ${nastaliq.variable}`;
