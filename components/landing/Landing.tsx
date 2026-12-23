import { Chronotypes } from "./Chronotypes";
import { Closing } from "./Closing";
import { CutoffSection } from "./CutoffSection";
import { Day } from "./Day";
import { Faq } from "./Faq";
import { FilmDialog, FilmProvider } from "./Film";
import { DATA } from "./generated/data";
import { Hero } from "./Hero";
import { LandingFooter } from "./LandingFooter";
import { LandingHeader } from "./LandingHeader";
import { StoreProvider } from "./StoreLink";
import { Winter } from "./Winter";

/**
 * The home page: one day, top to bottom. The hero's sky is the visitor's own
 * hour, the story runs from dawn to wind-down, and everything after it sits
 * under the night.
 *
 * Everything the app itself states (times, phase names, the screens, the
 * cutoff maths, chronotype facts) comes from ./generated, which
 * scripts/landing/build.js exports from the app repo. The words and layout are here.
 */
export function Landing() {
  return (
    <StoreProvider>
      <div className="landing-page">
        <FilmProvider>
          <LandingHeader />
          <main>
            <Hero />
            <Day />
            <FilmDialog film={DATA.film} />
            <Winter />
            <CutoffSection />
            <Chronotypes />
            <Faq />
            <Closing />
          </main>
          <LandingFooter />
        </FilmProvider>
      </div>
    </StoreProvider>
  );
}
