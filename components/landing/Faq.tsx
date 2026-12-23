import { DATA } from "./generated/data";

/** The questions people ask before downloading. */
export function Faq() {
  const { place, sunrise } = DATA.winter;
  const faqs: [string, string][] = [
    ["Do I need a wearable?", "No. ARC works from what you tell it in setup and a few taps a day. There’s nothing to wear or connect."],
    ["Does ARC need my location?", "No. It estimates sunrise from your time zone, so it never asks for location access."],
    [
      "What if the sun rises after I wake up?",
      `Then your light window opens at sunrise instead of at your alarm, and until then ARC tells you what helps: bright light indoors does most of the job. On the shortest day in ${place}, that is ${sunrise}.`,
    ],
    [
      "Is Ask ARC a chatbot?",
      "No. It answers the questions your plan raises, like why your last safe coffee is when it is or what an espresso would change, and works every answer out on your iPhone from your own numbers. Nothing you ask is sent anywhere.",
    ],
    [
      "Can I fix something I logged by mistake?",
      "Yes. Your day shows today and the two days before. Change a time or an amount, delete an entry, or add one you forgot, and your cutoff, your plan and what ARC has learned update with it.",
    ],
    ["Where is my data kept?", "Your log is stored on your iPhone. There’s no account to create and nothing to sign in to."],
    [
      "How is the coffee cutoff worked out?",
      `From your bedtime, how fast you clear caffeine and every drink you log, so that less than ${DATA.cutoff.targetMg} mg is still in you when you go to bed. It moves each time you log a cup.`,
    ],
    ["Why no sleep score or streaks?", "On purpose. ARC tells you what your body is doing and what helps. It doesn’t grade your day."],
    [
      "Does it work for shift workers?",
      "Yes, if your schedule is steady: set your own wake time and bedtime and the whole day follows. Rotas that change every few days are much harder to plan around.",
    ],
    ["Which languages?", "English and German."],
    [
      "How do I cancel?",
      "In iPhone Settings, tap your name, then Subscriptions, then ARC. Cancel at least 24 hours before the period ends and you won’t be charged again.",
    ],
    ["Is ARC medical advice?", "No. ARC is a wellness app, not a treatment. If tiredness is affecting your health, talk to a doctor."],
  ];
  return (
    <section className="faq" id="faq" aria-labelledby="faq-title">
      <div className="wrap faq-grid">
        <div className="sec-head faq-head">
          <h2 id="faq-title">Before you download.</h2>
        </div>
        <div className="faq-list">
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
