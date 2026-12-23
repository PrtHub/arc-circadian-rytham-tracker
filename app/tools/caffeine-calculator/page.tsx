import { ContentNav } from "@/components/ContentNav";
import { Footer } from "@/components/Footer";
import Link from "next/link";
import { AppClosing } from "@/components/AppClosing";
import { PageHead } from "@/components/PageHead";
import {
  JsonLd,
  RelatedReading,
  ToolFaqSection,
  toolAppJsonLd,
  toolMetadata,
  type RelatedLink,
  type ToolFaq,
} from "../_components/tool-extras";
import CaffeineCalculatorClient from "./CaffeineCalculatorClient";

export const metadata = toolMetadata({
  slug: "caffeine-calculator",
  title: "Caffeine Half-Life Calculator: Coffee Cutoff & Clearance Time",
  description:
    "Stack every coffee, espresso, or energy drink you've had today to see your exact mg of caffeine left at bedtime (4h, 5.5h, or 7h half-life) and your last safe cup.",
  keywords:
    "caffeine half life calculator, how much caffeine is left at bedtime, caffeine decay calculator, caffeine cutoff time, last coffee before bed, caffeine clearance calculator",
});

const FAQS: ToolFaq[] = [
  {
    q: "What is the half-life of caffeine?",
    a: "Roughly 4 to 7 hours depending on the person, around 5.5 on average. Genetics (CYP1A2 enzyme), pregnancy, smoking and medications all change it. The calculator lets you pick fast (4 h), average (5.5 h) or slow (7 h), the same three options the ARC app asks about.",
  },
  {
    q: "When should I stop drinking coffee before bed?",
    a: "There's no universal cutoff. For one average cup (about 100 mg) and an average metaboliser, caffeine takes roughly five and a half hours to fall below 50 mg. A bigger cup, a slower metabolism, or an earlier coffee still in your system pushes that earlier.",
  },
  {
    q: "How much caffeine is still in my system at bedtime?",
    a: "Take a 200 mg energy drink at 3 PM and a bedtime of 11 PM. Eight hours later you'd still have about 50 mg circulating if you clear caffeine fast, about 73 mg if you're average and about 91 mg if you're slow.",
  },
  {
    q: "Does my morning coffee affect my cutoff?",
    a: "Yes. Caffeine from earlier drinks is still in your system, so it uses up part of the room you have before bedtime. Two coffees at 8:20 and 10:45 can pull the last safe time for a third cup from about 3 PM to about 11 AM. Add every drink you've had today to see your real cutoff.",
  },
  {
    q: "Why does the calculator aim for under 50 mg at bedtime?",
    a: "It's the line the ARC app uses: a practical threshold rather than a hard biological cliff. If even a small afternoon coffee keeps you awake, choose the Slow setting to build in more margin.",
  },
];

const RELATED: RelatedLink[] = [
  {
    href: "/tools/sunlight-calculator",
    label: "Morning sunlight calculator",
    note: "how long to stay outside to anchor your body clock",
  },
  {
    href: "/tools/social-jetlag-calculator",
    label: "Social jetlag calculator",
    note: "whether your weekend sleep drift is behind your Monday fatigue",
  },
  {
    href: "/tools/sleep-cocktail",
    label: "Sleep supplement explainer",
    note: "magnesium threonate, apigenin and L-theanine doses, with safety notes",
  },
  {
    href: "/blog/why-coffee-makes-you-tired-caffeine-tolerance-adenosine",
    label: "Why coffee makes you tired",
    note: "adenosine backlog and tolerance crashes",
  },
  {
    href: "/blog/caffeine-half-life-calculator-science",
    label: "Why an afternoon coffee still affects tonight's sleep",
    note: "deep sleep and micro-arousals",
  },
  {
    href: "/for/adhd",
    label: "ARC for ADHD",
    note: "how a late body clock meets stimulant medication and caffeine",
  },
  {
    href: "/for/coffee-drinkers",
    label: "ARC for coffee drinkers",
    note: "how the app tracks caffeine clearance as you log each cup",
  },
];

const POPULAR_DRINKS = [
  { name: "Celsius Energy Drink (200mg)", slug: "celsius-200mg", mg: "200 mg" },
  { name: "Starbucks Cold Brew Grande (205mg)", slug: "starbucks-cold-brew", mg: "205 mg" },
  { name: "Starbucks Blonde Espresso (150mg)", slug: "starbucks-blonde-espresso", mg: "150 mg" },
  { name: "Monster Energy (160mg)", slug: "monster-energy", mg: "160 mg" },
  { name: "Red Bull (80mg)", slug: "red-bull", mg: "80 mg" },
  { name: "Dunkin' Iced Coffee Medium (297mg)", slug: "dunkin-iced-coffee", mg: "297 mg" },
  { name: "Matcha Green Tea (70mg)", slug: "matcha", mg: "70 mg" },
  { name: "Starbucks Brewed Coffee (310mg)", slug: "starbucks-brewed-coffee", mg: "310 mg" },
  { name: "Celsius Heat (300mg)", slug: "celsius-heat", mg: "300 mg" },
  { name: "Rockstar Energy (160mg)", slug: "rockstar-energy", mg: "160 mg" },
  { name: "Nespresso Capsule (65mg)", slug: "nespresso-capsule", mg: "65 mg" },
  { name: "Diet Coke 12oz (46mg)", slug: "diet-coke", mg: "46 mg" },
];

// What a single drink leaves at an average 5.5-hour half-life, for the table below.
const DECAY_ROWS: { dose: string; mg: string[]; under50: string }[] = [
  { dose: "100 mg, a regular brewed coffee", mg: ["78", "60", "47", "36", "28", "22"], under50: "about 5.5 h" },
  { dose: "150 mg, a double espresso or latte", mg: ["116", "91", "70", "55", "43", "33"], under50: "about 8.5 h" },
  { dose: "200 mg, a Celsius or energy drink", mg: ["155", "121", "94", "73", "57", "44"], under50: "about 11 h" },
  { dose: "300 mg, a large cold brew or drip", mg: ["233", "181", "141", "109", "85", "66"], under50: "about 14.5 h" },
];

export default function CaffeineCalculatorPage() {
  return (
    <>
      <JsonLd
        data={toolAppJsonLd({
          name: "ARC Caffeine Half-Life & Cutoff Calculator",
          slug: "caffeine-calculator",
          description:
            "A free tool to find your exact mg of caffeine left at bedtime and calculate your last safe cup, based on half-life decay curves and a 50 mg bedtime sleep threshold.",
        })}
      />
      <ContentNav />

      <main>
        <PageHead
          crumbs={[{ name: "Tools", href: "/tools" }, { name: "Caffeine calculator" }]}
          title="Caffeine half-life and cutoff calculator"
          lede="Caffeine's half-life runs from about 4 to 7 hours, depending on how fast you clear it. Add what you've already had today to find the last time your next drink still leaves under 50 mg in you at bedtime."
        />

        <div className="wrap">
          <CaffeineCalculatorClient />
        </div>

        <section className="sec" aria-labelledby="drink-guides">
          <div className="wrap">
            <h2 id="drink-guides">Caffeine decay, drink by drink</h2>
            <p className="sec-lede">
              Hour-by-hour clearance, and what&apos;s left at bedtime, for the drinks people ask about most.
            </p>
            <ul className="link-list link-grid sec-body">
              {POPULAR_DRINKS.map((drink) => (
                <li key={drink.slug}>
                  <Link href={`/tools/caffeine-calculator/${drink.slug}`}>
                    <span>
                      <b>{drink.name.replace(/\s*\(\d+mg\)$/, "")}</b>
                      <span className="link-mg">{drink.mg}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="sec" aria-labelledby="decay-table">
          <div className="wrap">
            <h2 id="decay-table">How fast a coffee clears</h2>
            <p className="sec-lede">
              Milligrams still in you after one drink, for an average 5.5-hour half-life. Caffeine halves on a curve, so
              the last stretch to 50 mg is the slowest.
            </p>
            <div className="table-wrap sec-body">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Drink</th>
                    <th scope="col">2 h</th>
                    <th scope="col">4 h</th>
                    <th scope="col">6 h</th>
                    <th scope="col">8 h</th>
                    <th scope="col">10 h</th>
                    <th scope="col">12 h</th>
                    <th scope="col">Under 50 mg</th>
                  </tr>
                </thead>
                <tbody>
                  {DECAY_ROWS.map((row) => (
                    <tr key={row.dose}>
                      <td>{row.dose}</td>
                      {row.mg.map((mg, i) => (
                        <td key={i}>{mg}</td>
                      ))}
                      <td>{row.under50}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="sec" aria-labelledby="science">
          <div className="wrap sec-split">
            <div className="sec-head">
              <h2 id="science">The science of caffeine half-life</h2>
            </div>
            <div className="prose-arc">
              <p>
                This <strong>coffee half-life calculator</strong> and <strong>caffeine clearance calculator</strong> works
                out your decay timeline from the pharmacokinetics of caffeine (1,3,7-trimethylxanthine). For an average
                adult, caffeine&apos;s elimination half-life is roughly 4 to 7 hours, about 5.5 hours on average in
                clinical settings. So 5.5 hours after your last sip, half of it is still circulating, blocking adenosine
                receptors in your brain.
              </p>

              <h3>Absorption, and why you stop feeling tired</h3>
              <p>
                Caffeine is absorbed quickly and completely through the gut, reaching its peak blood level (
                <strong>Cmax</strong>) within <strong>30 to 60 minutes</strong>.
              </p>
              <p>
                Because it dissolves in both water and fat, caffeine crosses the blood-brain barrier easily. It is shaped
                much like <strong>adenosine</strong>, the molecule that builds up while you&apos;re awake and creates
                sleep pressure (Process S). Caffeine binds to <strong>A1 and A2A adenosine receptors</strong> without
                activating them, so your brain can&apos;t sense the fatigue. It doesn&apos;t remove adenosine, though:
                adenosine keeps accumulating, which is the &quot;caffeine crash&quot; you feel once your liver finally
                clears the caffeine.
              </p>

              <h3>Fast and slow metabolisers: the CYP1A2 divide</h3>
              <p>
                Caffeine is cleared by the liver enzyme <strong>CYP1A2</strong>, which turns it into paraxanthine (84%),
                theobromine (12%) and theophylline (4%). How fast that happens varies more than fourfold between people:
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Metaboliser</th>
                      <th scope="col">Half-life</th>
                      <th scope="col">Regular coffee</th>
                      <th scope="col">Large coffee</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Fast (CYP1A2*1A)</td>
                      <td>about 4 h</td>
                      <td>4 h before bed</td>
                      <td>8 h before bed</td>
                    </tr>
                    <tr>
                      <td>Average</td>
                      <td>about 5.5 h</td>
                      <td>5.5 h before bed</td>
                      <td>11 h before bed</td>
                    </tr>
                    <tr>
                      <td>Slow (CYP1A2*1F)</td>
                      <td>7 to 10+ h</td>
                      <td>7 h before bed</td>
                      <td>14 h before bed</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <aside className="note">
                <strong className="note-label">What changes your half-life</strong>
                <p>
                  Oral contraceptives and pregnancy slow CYP1A2 a lot, stretching caffeine&apos;s half-life to 12 to 16
                  hours. Fluvoxamine and some antibiotics slow it sharply too. Smoking and plenty of cruciferous
                  vegetables (broccoli, Brussels sprouts) speed it up.
                </p>
              </aside>

              <h3>The deep sleep you lose without noticing</h3>
              <p>
                Plenty of coffee drinkers say <em>&quot;I can have a double espresso at 9 PM and fall straight
                asleep.&quot;</em> High sleep pressure can knock you out, but sleep studies show that circulating caffeine
                still degrades the sleep you get:
              </p>
              <ul>
                <li>
                  <strong>Less deep sleep.</strong> Trials reviewed by Clark &amp; Landolt (2017) found late-afternoon or
                  evening caffeine cuts deep (N3) sleep by up to 20 to 30%. In Drake et al. (2013, <em>Journal of
                  Clinical Sleep Medicine</em>), 400 mg taken 6 hours before bed cut total sleep by more than an hour.
                </li>
                <li>
                  <strong>Less overnight clearing.</strong> Deep sleep is when the glymphatic system flushes metabolic
                  waste, including beta-amyloid, from the brain. Without enough of it, you wake up groggy after eight
                  hours in bed.
                </li>
                <li>
                  <strong>More micro-arousals.</strong> Caffeine raises your heart rate and nervous-system activity
                  overnight, which triggers many brief awakenings you won&apos;t remember.
                </li>
              </ul>

              <h3>Why the line is 50 mg at bedtime</h3>
              <p>
                The calculator, like the ARC app, aims for <strong>under 50 mg</strong> of caffeine at bedtime. Below that,
                few enough adenosine receptors are blocked that deep sleep stays largely intact. A 200 mg energy drink at
                3 PM with an 11 PM bedtime still leaves an average metaboliser about 73 mg, well over the line.
              </p>

              <h3>Smoother caffeine, and a 7-day reset</h3>
              <p>
                To take the edge off without more milligrams, pair your morning coffee with{" "}
                <strong>L-theanine at a 2:1 ratio</strong> (say 200 mg with 100 mg of caffeine). L-theanine promotes
                calm, alert alpha brain waves and softens the jitters.
              </p>
              <p>
                If you need several cups just to feel normal, your brain has added adenosine receptors. A structured
                taper resets it:
              </p>
              <ol>
                <li>
                  <strong>Days 1 and 2:</strong> halve your daily caffeine (make the second cup decaf or green tea).
                </li>
                <li>
                  <strong>Days 3 and 4:</strong> drop to a quarter (one morning espresso or matcha).
                </li>
                <li>
                  <strong>Days 5 to 7:</strong> no caffeine; swap in a brisk morning walk outside and cold water.
                </li>
                <li>
                  <strong>Day 8:</strong> bring back a single 100 mg cup, and you&apos;ll feel it again.
                </li>
              </ol>
            </div>
          </div>
        </section>

        <ToolFaqSection faqs={FAQS} />
        <RelatedReading links={RELATED} />
      </main>

      <AppClosing
        line="ARC moves your last safe coffee with every cup you log, and tells you plainly when no cup fits."
        location="tool_caffeine_calculator_closing"
      />
      <Footer />
    </>
  );
}
