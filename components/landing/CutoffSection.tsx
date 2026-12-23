import type { CSSProperties } from "react";
import { AppScreen, type Slot } from "./AppScreen";
import { AskChips, AskDone, AskNext, AskThread, CutoffForm, CutoffProvider, CutoffResult } from "./Cutoff";
import { DATA } from "./generated/data";
import { ASK_SCREEN } from "./generated/screens";
import { StoreLink } from "./StoreLink";
import { vars } from "./vars";

type SlotProps = { className?: string; style?: CSSProperties };

/* The sheet's thread, chips and Done, handed to components that answer live. */
const ASK_SLOTS: Record<string, Slot> = {
  "ll-athread": (p) => <AskThread {...(p as SlotProps)} />,
  "ll-anext": (p, children) => <AskNext {...(p as SlotProps)}>{children}</AskNext>,
  "ll-achips": (p) => <AskChips {...(p as SlotProps)} />,
  "ll-adone": (p, children) => <AskDone className={(p as SlotProps).className}>{children}</AskDone>,
};

export function CutoffSection() {
  return (
    <section className="calc-sec" id="cutoff" aria-labelledby="cutoff-title">
      <CutoffProvider data={DATA.cutoff} ask={DATA.ask}>
        <div className="wrap">
          <div className="sec-head">
            <h2 id="cutoff-title">When is your last safe coffee?</h2>
            <p>The same maths ARC runs, before you’ve logged anything. In the app it moves with every cup you log.</p>
          </div>
          <div className="calc-grid">
            <CutoffForm />
            <CutoffResult />
          </div>
          <p className="calc-cta">
            This assumes nothing drunk yet today. <StoreLink location="landing_cutoff">ARC keeps it live as you log →</StoreLink>
          </p>

          <div className="ask-grid" id="ask">
            <figure className="stage ask-phone" role="group" aria-label="Ask ARC, answering with the bedtime and drink above">
              <div className="device" style={vars({ "--tilt": "-2deg" })}>
                <div className="phone">
                  <AppScreen node={ASK_SCREEN} slots={ASK_SLOTS} />
                </div>
              </div>
            </figure>
            <div className="ask-copy">
              <p className="kicker">Ask ARC</p>
              <h3>Then ask it why.</h3>
              <p>
                Tap “Why?” on anything in your plan, and ARC answers with your own numbers: your bedtime, how fast you clear
                caffeine, the time right now. Try it here. The answers follow the bedtime and drink you picked above.
              </p>
              <p className="ask-note">
                It isn’t a chatbot. Every question is one your plan can raise, every answer is worked out on your iPhone, and
                nothing you ask is sent anywhere.
              </p>
            </div>
          </div>
        </div>
      </CutoffProvider>
    </section>
  );
}
