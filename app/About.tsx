import Link from "next/link";

/** Who made this, on the first page. The photo licences ask for credits, so they have a page of their own. */
export default function About() {
  return (
    <section aria-labelledby="about" className="mt-14 border-t border-white/20 pt-10">
      <h2 id="about" className="painted text-4xl lg:text-5xl">About me</h2>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-4">
        <p className="shopsign paint-0 rounded-md px-7 pt-3 pb-2 text-3xl">Zeeshan Anjum</p>
        <a href="https://zsn25.github.io" target="_blank" rel="noreferrer" className="flex min-h-12 items-center rounded-full bg-white px-6 text-lg font-bold text-asphalt transition-colors hover:bg-pale">See my portfolio</a>
      </div>
      <p className="mt-8 text-white/80"><Link href="/credits" className="inline-flex min-h-11 items-center underline">Photos from Wikimedia Commons</Link></p>
    </section>
  );
}
