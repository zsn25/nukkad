import { ICONS } from "../lib/icons.ts";

export default function Icon({ name, className = "size-6" }: { name: string; className?: string }) {
  return <svg viewBox="0 0 15 15" aria-hidden="true" className={`shrink-0 fill-current ${className}`}><path d={ICONS[name]} /></svg>;
}
