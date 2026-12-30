import type { Metadata } from "next";
import Link from "next/link";
import { NAME } from "../../lib/brand.ts";
import { CREDITS } from "../../lib/credits.ts";

export const metadata: Metadata = { title: `Photo credits. ${NAME}` };

export default function Credits() {
  return (
    <main className="on-sign min-h-dvh bg-asphalt px-4 py-6 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <Link href="/" className="inline-flex min-h-11 items-center font-semibold underline">Back to {NAME}</Link>
        <h1 className="painted mt-4 text-4xl lg:text-5xl">Photo credits</h1>
        <p className="mt-3 max-w-prose">From Wikimedia Commons, cropped and made smaller. In your results, they are marked “Example photo”. “Real photo” means it shows that very place.</p>
        <ul className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {CREDITS.map((c) => <li key={c.photo}><a href={c.page} target="_blank" rel="noreferrer" className="flex min-h-11 items-center hover:underline">{c.photo}: {c.by}, {c.license}</a></li>)}
        </ul>
      </div>
    </main>
  );
}
