import { AppScreen } from "./AppScreen";
import { FilmButton } from "./Film";
import { DATA } from "./generated/data";
import { HERO_PHONES } from "./generated/screens";
import { HeroFrame, NowLine } from "./HeroFrame";
import { StoreLink } from "./StoreLink";
import { vars } from "./vars";

/*
 * The arc the app is named for, drawn the way the app's reveal dial draws a day:
 * 6 AM on the left, noon at the top, 6 PM on the right. HeroFrame lights it up to
 * the visitor's hour.
 */
function Dial() {
  const arc = "M-94 0A94 94 0 0 1 94 0";
  return (
    <div className="dial" aria-hidden="true">
      <svg viewBox="-110 -110 220 220">
        <path className="dial-ring" d={arc} />
        <path className="dial-ticks" d={arc} pathLength={12} />
        <path className="dial-lit" d={arc} pathLength={12} />
        <text className="dial-label" x="-94" y="12">
          6 AM
        </text>
        <text className="dial-label" x="0" y="-102">
          Noon
        </text>
        <text className="dial-label" x="94" y="12">
          6 PM
        </text>
        <g className="dial-hand">
          <circle className="dial-halo" cx="-94" cy="0" r="6.6" />
          <circle className="dial-sun" cx="-94" cy="0" r="3.4" />
        </g>
      </svg>
    </div>
  );
}

export function Hero() {
  return (
    <HeroFrame skies={DATA.hero}>
      <div className="sky" aria-hidden="true">
        <div className="hor" />
        <div className="stars" />
        <div className="grain" />
        <div className="fade" />
      </div>

      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="kicker">
            <span className="dot" />
            <NowLine>Circadian rhythm tracker for iPhone</NowLine>
          </p>
          <h1>
            You’re not lazy. You’re on the <em>wrong clock</em>.
          </h1>
          <p className="lede">
            ARC tells you why you feel the way you do right now, gives you the one thing worth doing about it, and shows you
            over the weeks whether it’s working.
          </p>
          <div className="ctas">
            <StoreLink location="landing_hero" className="btn-store">
              Download on the App Store
            </StoreLink>
            <FilmButton seconds={Math.round(DATA.film.duration)} />
          </div>
          <ul className="promises" aria-label="What ARC does not need">
            <li>No account</li>
            <li>No location access</li>
            <li>No wearable</li>
            <li>No sleep score</li>
          </ul>
        </div>
        {/* Today at every part of the day; CSS shows the one for the visitor's hour. */}
        <figure className="stage" role="img" aria-label="ARC's Today screen">
          <Dial />
          <div className="device" style={vars({ "--tilt": "-3deg" })}>
            {HERO_PHONES.map((p) => (
              <div key={p.phase} className="phone hero-phone-slot" data-hero-phase={p.phase}>
                <AppScreen node={p.screen} />
              </div>
            ))}
          </div>
          <figcaption className="sr">
            {DATA.hero.map((h) => (
              <span key={h.phase} className="hero-cap-slot" data-hero-phase={h.phase}>
                {h.caption}
              </span>
            ))}
          </figcaption>
        </figure>
      </div>
    </HeroFrame>
  );
}
