import { BandVideo } from "./BandVideo";
import { StoreLink } from "./StoreLink";

/* The App Store header, playing, then the button. */
export function Closing() {
  return (
    <section className="closing" aria-labelledby="close-title">
      <div className="band">
        <BandVideo />
      </div>
      <div className="wrap closing-inner">
        <h2 id="close-title" className="sr">
          Your day, timed to your body clock
        </h2>
        <p>Find your chronotype, and get a day built around it.</p>
        <StoreLink location="landing_cta" className="btn-store">
          Download on the App Store
        </StoreLink>
        <p className="fine">Free setup. Cancel anytime in the App Store.</p>
      </div>
    </section>
  );
}
