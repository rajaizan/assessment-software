"use client";

/** Opens the browser's print screen (choose a printer or "Save as PDF"). Hidden on paper. */
export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 print:hidden"
    >
      {label}
    </button>
  );
}
