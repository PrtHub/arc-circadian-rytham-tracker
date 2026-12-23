import type { Metadata } from "next";
import Link from "next/link";
import { ContentNav } from "@/components/ContentNav";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

/* Where most people who land on a dead link were heading. */
const PLACES = [
  { href: "/", title: "Home", line: "What ARC does with your day, screen by screen." },
  { href: "/tools/caffeine-calculator", title: "Caffeine cutoff calculator", line: "Your last safe coffee, from your bedtime." },
  { href: "/tools/chronotype-quiz", title: "Chronotype quiz", line: "Lion, Bear, Wolf or Dolphin, in eight questions." },
  { href: "/tools", title: "All free tools", line: "Sleep cycles, naps, jet lag, daylight and more." },
  { href: "/blog", title: "Blog", line: "Why you crash at 3 PM, and what helps." },
  { href: "/site-map", title: "Every page", line: "The whole site on one page." },
];

export default function NotFound() {
  return (
    <>
      <ContentNav backHref="/" backLabel="Home" />
      <main className="max-w-3xl mx-auto px-6 pt-24 pb-28">
        <p className="text-[15px] font-semibold text-(--mist)">404</p>
        <h1 className="font-serif text-[clamp(44px,6vw,76px)] leading-[0.98] tracking-[-0.028em] text-(--cream) mt-4">
          This page isn’t here.
        </h1>
        <p className="text-lg text-(--mist) mt-6 max-w-[34em] leading-relaxed">
          The link may be old, or the page may have moved. One of these is probably what you were after.
        </p>
        <ul className="mt-12 border-t border-white/10">
          {PLACES.map((p) => (
            <li key={p.href} className="border-b border-white/10">
              <Link href={p.href} className="group flex items-baseline justify-between gap-6 py-5">
                <span>
                  <span className="block text-[19px] font-semibold text-(--cream) group-hover:underline">{p.title}</span>
                  <span className="block text-[15px] text-(--mist) mt-1">{p.line}</span>
                </span>
                <span aria-hidden="true" className="text-(--mist) group-hover:text-(--cream)">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </>
  );
}
