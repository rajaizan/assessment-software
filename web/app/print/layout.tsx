import type { Metadata } from "next";

import "../globals.css";

import { fontVariables } from "@/lib/fonts";

export const metadata: Metadata = { title: "Print · Paper Maker" };

/** Root layout for the print pages: the paper and answer key are always English (ADR 0005). */
export default function PrintLayout({ children }: LayoutProps<"/print">) {
  return (
    <html lang="en" dir="ltr" className={`${fontVariables} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
