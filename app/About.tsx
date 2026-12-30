import Link from "next/link";

/** Who made this, in one quiet line. The photo licences ask for credits, so they have a page of their own. */
export default function About() {
  const link = "inline-flex min-h-11 items-center underline underline-offset-4 hover:text-white";
  return (
    <footer className="mt-12 flex flex-wrap items-center gap-x-5 text-sm font-light text-white/75">
      <p>Zeeshan Anjum</p>
      <a href="https://zsn25.github.io" target="_blank" rel="noreferrer" className={link}>Portfolio</a>
      <Link href="/credits" className={link}>Photos</Link>
    </footer>
  );
}
