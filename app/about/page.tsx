import type { Metadata } from "next";
import Link from "next/link";
import { ContentNav } from "@/components/ContentNav";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { AppStoreButton } from "@/components/AppStoreButton";
import { APP_STORE_URL } from "@/components/arc-data";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://arccircadian.com";

export const metadata: Metadata = {
  title: "About ARC: Circadian Methodology, Privacy & Founder",
  description:
    "How ARC calculates live caffeine cutoffs, astronomical morning light without GPS, and 10-day afternoon dip calibration. Local-first iOS architecture and peer-reviewed references.",
  keywords: [
    "about arc circadian tracker",
    "arc sleep and energy tracker methodology",
    "caffeine half life model",
    "local first circadian app",
    "no wearable sleep app methodology",
  ],
  alternates: {
    canonical: `${SITE_URL}/about`,
  },
  openGraph: {
    title: "About ARC: Circadian Methodology, Privacy & Founder",
    description:
      "Scientific equations, local-first privacy architecture, and the philosophy behind ARC: Circadian Rhythm Tracker for iPhone.",
    url: `${SITE_URL}/about`,
    type: "website",
    siteName: "ARC: Circadian Rhythm Tracker",
  },
};

const METHODOLOGY_CITATIONS = [
  {
    authors: "Borbély, A. A.",
    year: 1982,
    title: "A two process model of sleep regulation",
    journal: "Human Neurobiology, 1(3), 195–204",
    role: "Governs how homeostatic sleep pressure (Process S / adenosine) interacts with the suprachiasmatic alerting drive (Process C).",
  },
  {
    authors: "Czeisler, C. A., et al.",
    year: 1999,
    title: "Stability, precision, and near-24-hour period of the human circadian pacemaker",
    journal: "Science, 284(5423), 2177–2181",
    role: "Established bright morning light via retinal melanopsin cells as the primary zeitgeber anchoring human circadian phase.",
  },
  {
    authors: "Drake, C., Roehrs, T., Shambroom, J., & Roth, T.",
    year: 2013,
    title: "Caffeine effects on sleep taken 0, 3, or 6 hours before going to bed",
    journal: "Journal of Clinical Sleep Medicine, 9(11), 1195–1200",
    role: "Demonstrated that afternoon caffeine disrupts slow-wave deep sleep hours later even when sleep onset feels normal.",
  },
  {
    authors: "Roenneberg, T., Wirz-Justice, A., & Merrow, M.",
    year: 2003,
    title: "Life between clocks: daily temporal patterns of human chronotypes",
    journal: "Journal of Biological Rhythms, 18(1), 80–90",
    role: "Defined social jetlag and quantified weekend-vs-weekday circadian phase drift.",
  },
];

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${SITE_URL}/about`,
        url: `${SITE_URL}/about`,
        name: "About ARC: Circadian Methodology, Privacy & Founder",
        description:
          "Entity overview, chronobiology equations, local-first privacy architecture, and independent developer background for ARC.",
        mainEntity: { "@id": `${SITE_URL}/#app` },
        about: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "About ARC", item: `${SITE_URL}/about` },
        ],
      },
    ],
  };

  return (
    <div className="text-white min-h-screen relative overflow-hidden bg-[#070a18]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="absolute top-[-20%] left-[-10%] w-150 h-150 rounded-full bg-(--accent)/10 blur-[150px] pointer-events-none -z-10" />
      <div className="absolute bottom-[10%] right-[-10%] w-125 h-125 rounded-full bg-(--accent)/5 blur-[120px] pointer-events-none -z-10" />

      <ContentNav backHref="/" backLabel="Home" />

      <main className="max-w-4xl mx-auto px-6 py-14 relative">
        <Breadcrumbs items={[{ name: "About ARC" }]} />

        <header className="mb-12">
          <span className="px-3 py-1 rounded-full bg-(--accent)/10 text-accent text-xs font-black uppercase tracking-widest mb-3 inline-block font-mono border border-(--accent)/20">
            Entity, Methodology &amp; Privacy
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight mb-5 leading-tight">
            About <span className="font-display italic font-normal text-accent text-3xl sm:text-4xl lg:text-[50px]">ARC</span>
          </h1>
          <p className="text-(--fg-muted) text-base sm:text-lg leading-relaxed">
            <strong className="text-white">ARC: Circadian Rhythm Tracker</strong> (listed on the Apple App Store as{" "}
            <strong className="text-white">ARC: Sleep &amp; Energy Tracker</strong>, version 2.0 <em>Living Light</em>) is an iOS-native circadian timing and energy app built to answer one practical question:{" "}
            <em className="text-accent not-italic font-semibold">why do I feel tired right now, and what is the one thing worth doing about it?</em>
          </p>
        </header>

        {/* Core Product Identity */}
        <section className="mb-10 raised-card p-6 sm:p-8 rounded-3xl border border-white/10">
          <h2 className="text-2xl font-black text-white tracking-tight mb-4">
            What ARC Does — and What It Deliberately Leaves Out
          </h2>
          <p className="text-sm sm:text-base text-(--fg-muted) leading-relaxed mb-5">
            Most sleep apps look backward: they grade last night&apos;s sleep from a ring or watch and hand you a 62/100 score. ARC focuses forward on the biological shape of your day today—without requiring hardware, a cloud account, or daily streak anxiety.
          </p>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
              <div className="font-bold text-accent mb-2 font-mono text-xs uppercase tracking-wider">Included by Design</div>
              <ul className="space-y-1.5 text-(--fg-muted)">
                <li>• 22-step diagnostic onboarding identifying chronotype (Lion, Bear, Wolf, Dolphin)</li>
                <li>• 20-minute morning sunlight timer synced to local sunrise on Dynamic Island</li>
                <li>• Live exponential caffeine decay cutoff capped under 50 mg at bedtime</li>
                <li>• 10-day measured afternoon dip calibration &amp; 5-day habit experiments</li>
              </ul>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
              <div className="font-bold text-rose-300 mb-2 font-mono text-xs uppercase tracking-wider">Excluded on Purpose</div>
              <ul className="space-y-1.5 text-(--fg-muted)">
                <li>• No sleep scores or morning recovery grades</li>
                <li>• No streaks, XP points, or guilt-driven badges</li>
                <li>• No mandatory Apple Watch, Oura Ring, or WHOOP strap</li>
                <li>• No login wall or mandatory user account</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Quantitative Methodology */}
        <section className="mb-10 raised-card p-6 sm:p-8 rounded-3xl border border-white/10">
          <h2 className="text-2xl font-black text-white tracking-tight mb-4">
            Scientific &amp; Mathematical Methodology
          </h2>
          <div className="space-y-4 text-sm sm:text-base text-(--fg-muted) leading-relaxed">
            <div className="p-4 rounded-2xl bg-black/25 border border-white/5">
              <h3 className="text-base font-bold text-white mb-1">1. Dynamic Caffeine Budget (&lt;50 mg Bedtime Ceiling)</h3>
              <p className="text-sm leading-relaxed">
                Caffeine elimination is modeled with first-order exponential decay{" "}
                <code className="text-accent font-mono text-xs">A(t) = A₀ × 0.5^(t / t½)</code> using three sensitivity profiles{" "}
                (<strong className="text-white">4.0h Fast</strong>, <strong className="text-white">5.5h Average</strong>,{" "}
                <strong className="text-white">7.0h Slow</strong>). Rather than enforcing a static clock rule like &ldquo;no coffee after 2 PM,&rdquo; every drink logged spends part of a shared 50 mg bedtime budget, shifting your last safe sip automatically.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-black/25 border border-white/5">
              <h3 className="text-base font-bold text-white mb-1">2. Astronomical Morning Light Without GPS Permission</h3>
              <p className="text-sm leading-relaxed">
                Instead of requesting background location access, ARC computes local solar dawn and sunrise directly from your iPhone&apos;s device time zone. If your wake window lands before sunrise, ARC guides high-lux indoor lighting until solar horizon rise.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-black/25 border border-white/5">
              <h3 className="text-base font-bold text-white mb-1">3. Empirical Dip Calibration &amp; 5-Day Experiments</h3>
              <p className="text-sm leading-relaxed">
                Around Day 10, ARC compares one-tap energy check-ins against your initial onboarding estimate and shifts your afternoon dip window if your real crashes land earlier or later. Five-day single-variable experiments test one lever at a time and return honest verdicts—including &ldquo;No difference.&rdquo;
              </p>
            </div>
          </div>
        </section>

        {/* Local-First Privacy */}
        <section className="mb-10 raised-card p-6 sm:p-8 rounded-3xl border border-white/10">
          <h2 className="text-2xl font-black text-white tracking-tight mb-3">
            Local-First Data &amp; Privacy Architecture
          </h2>
          <p className="text-sm sm:text-base text-(--fg-muted) leading-relaxed mb-3">
            Your sleep, drink, and energy check-in history is stored locally on your iPhone in SQLite—there is no account to create and no cloud profile tracking your habits.
          </p>
          <p className="text-sm sm:text-base text-(--fg-muted) leading-relaxed">
            In the interest of complete transparency: a short, anonymized summary of today&apos;s timing (wake time, target bed time, dip window, and today&apos;s caffeine timing) is sent to generate the single daily guidance sentence on the Today screen. All Trends math, decay curves, and check-in history stay strictly on your device. Read the full{" "}
            <Link href="/privacy" className="text-accent hover:underline">Privacy Policy</Link>.
          </p>
        </section>

        {/* Founder & Official Links */}
        <section className="mb-10 raised-card p-6 sm:p-8 rounded-3xl border border-white/10">
          <h2 className="text-2xl font-black text-white tracking-tight mb-3">
            Founder &amp; Official Profiles
          </h2>
          <p className="text-sm sm:text-base text-(--fg-muted) leading-relaxed mb-5">
            ARC is independently designed and built by <strong className="text-white">Pritam</strong>. Feedback, bug reports, and research inquiries go directly to{" "}
            <a href="mailto:pritamfinds@gmail.com" className="text-accent hover:underline font-mono">
              pritamfinds@gmail.com
            </a>
            .
          </p>
          <div className="flex flex-wrap gap-3 text-xs font-mono">
            <a
              href={APP_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white transition-colors"
            >
              Apple App Store →
            </a>
            <a
              href="https://x.com/iPritamX"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white transition-colors"
            >
              X (@iPritamX) →
            </a>
            <a
              href="https://medium.com/@pritamfinds"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white transition-colors"
            >
              Medium (@pritamfinds) →
            </a>
            <a
              href="https://www.instagram.com/arc.sync/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white transition-colors"
            >
              Instagram (@arc.sync) →
            </a>
          </div>
        </section>

        {/* Citations */}
        <section className="mb-12 raised-card p-6 sm:p-8 rounded-3xl border border-white/10">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mb-4">
            Foundational Chronobiology Literature
          </h2>
          <div className="space-y-3">
            {METHODOLOGY_CITATIONS.map((c, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-xs sm:text-sm">
                <div className="font-semibold text-white">
                  {c.authors} ({c.year}). &ldquo;{c.title}.&rdquo; <span className="italic text-(--fg-muted)">{c.journal}</span>.
                </div>
                <p className="mt-1 text-xs text-white/65">{c.role}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="raised-card p-8 sm:p-10 rounded-3xl border border-(--accent)/30 text-center">
          <h2 className="text-2xl font-black text-white tracking-tight mb-3">
            Test ARC&apos;s Engines Free on the Web or iPhone
          </h2>
          <p className="text-sm sm:text-base text-(--fg-muted) max-w-xl mx-auto mb-6">
            Try the free <Link href="/tools/caffeine-calculator" className="text-accent hover:underline">Caffeine Cutoff Calculator</Link> or{" "}
            <Link href="/tools/fatigue-diagnostic" className="text-accent hover:underline">Fatigue Diagnostic</Link>, or get ARC for iPhone below.
          </p>
          <div className="flex justify-center">
            <AppStoreButton size="lg" location="about_page" />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
