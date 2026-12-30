import Link from "next/link";
import { NAME } from "../lib/brand.ts";

const LINKS = [
  { label: "Portfolio", url: "https://zsn25.github.io" },
  { label: "GitHub", url: "https://github.com/zsn25" },
  { label: "LinkedIn", url: "https://www.linkedin.com/in/zeeshan-anjum-46779a378" },
];

/** Who made this, on the first page. The photo licences ask for credits, so they have a page of their own. */
export default function About() {
  return (
    <section aria-labelledby="about" className="mt-14 grid gap-x-12 gap-y-6 border-t border-white/20 pt-10 lg:grid-cols-[auto_minmax(0,1fr)]">
      <div>
        <h2 id="about" className="painted text-4xl lg:text-5xl">About me</h2>
        <p className="shopsign paint-0 mt-5 w-fit rounded-md px-7 pt-3 pb-2 text-3xl">Zeeshan Anjum</p>
      </div>
      <div className="max-w-prose text-lg">
        <p>I'm a full-stack developer in New Delhi. I work as a Forward Deployed Engineer at UnifyApps, where I build app screens, automations and AI agents for business customers.</p>
        <p className="mt-3">I studied Information Technology at Delhi Technological University, with a minor in Machine Learning, and graduated in 2026.</p>
        <p className="mt-3">{NAME} is for people who are new to an area and don't know the local shops yet.</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {LINKS.map((l) => <li key={l.label}><a href={l.url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center rounded-full bg-white px-5 text-base font-bold text-asphalt transition-colors hover:bg-pale">{l.label}</a></li>)}
        </ul>
        <p className="mt-6 text-base text-white/80"><Link href="/credits" className="inline-flex min-h-11 items-center underline">Photos from Wikimedia Commons</Link></p>
      </div>
    </section>
  );
}
