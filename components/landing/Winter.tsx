import { Device } from "./Device";
import { DATA } from "./generated/data";
import { WINTER_PHONE } from "./generated/screens";
import { WinterGate, WinterKicker } from "./WinterGate";

/* The store's winter frame and the facts it states: a dark-morning city on the shortest day. */
export function Winter() {
  const w = DATA.winter;
  return (
    <WinterGate season={w.season}>
      <div className="winter-sky" aria-hidden="true" />
      <div className="wrap winter-grid">
        <div className="winter-copy">
          <p className="kicker">
            <WinterKicker event={w.event} />
          </p>
          <h2 id="winter-title">Up before the sun?</h2>
          <p className="winter-lede">
            Dark mornings change the plan. ARC opens your light window at sunrise and tells you what helps until then.
          </p>
          <dl className="winter-facts">
            <div>
              <dt>Alarm</dt>
              <dd>{w.wake}</dd>
            </div>
            <div>
              <dt>
                {w.place} sunrise, {w.date}
              </dt>
              <dd>{w.sunrise}</dd>
            </div>
            <div>
              <dt>Light window opens</dt>
              <dd>{w.opens}</dd>
            </div>
          </dl>
          <blockquote className="winter-quote">
            <p>{w.sentence}</p>
            <footer>
              ARC at {w.now}, {w.date}
            </footer>
          </blockquote>
          <p className="winter-note">Sunrise comes from your time zone. ARC never asks for your location.</p>
        </div>
        <div className="winter-media">
          <figure className="stage" role="img" aria-label={w.phoneLabel}>
            <Device phone={WINTER_PHONE} />
          </figure>
        </div>
      </div>
    </WinterGate>
  );
}
