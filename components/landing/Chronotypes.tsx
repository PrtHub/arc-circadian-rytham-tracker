import Link from "next/link";
import { AppScreen } from "./AppScreen";
import { DATA } from "./generated/data";
import { ANIMALS, CHRONO_SCREEN } from "./generated/screens";
import { vars } from "./vars";

/* Each card on its type's own palette from the app's tokens, with the app's drawing of the animal. */
export function Chronotypes() {
  const { types, sub, sharpestLabel } = DATA.chrono;
  const names = types.map((t) => t.name);
  return (
    <section className="chronos" id="chronotypes" aria-labelledby="chrono-title">
      <div className="wrap">
        <div className="sec-head">
          <h2 id="chrono-title">
            {names.slice(0, -1).join(", ")} or {names[names.length - 1]}?
          </h2>
          <p>{sub}</p>
        </div>
        <div className="chrono-grid">
          <figure className="stage" role="img" aria-label="ARC's chronotype reveal, for a Bear">
            <div className="device" style={vars({ "--tilt": "3deg" })}>
              <div className="phone">
                <AppScreen node={CHRONO_SCREEN} />
              </div>
            </div>
          </figure>
          <div className="chrono-cards">
            {types.map((t) => (
              <article
                key={t.id}
                className="chrono"
                style={vars({ "--c-acc": t.accent, "--c-0": t.stops[0], "--c-1": t.stops[1], "--c-2": t.stops[2] })}
              >
                <div className="chrono-top">
                  <div className="chrono-ani" aria-hidden="true">
                    <AppScreen node={ANIMALS[t.id]} />
                  </div>
                  <div>
                    <h3>{t.name}</h3>
                    <p className="chrono-tag">{t.tagline}</p>
                  </div>
                </div>
                <dl>
                  <div>
                    <dt>Up at</dt>
                    <dd>{t.upAt}</dd>
                  </div>
                  <div>
                    <dt>{sharpestLabel}</dt>
                    <dd>{t.sharpest}</dd>
                  </div>
                </dl>
                <p className="chrono-blurb">{t.blurb}</p>
                <Link href={`/chronotype/${t.id}`}>
                  The {t.name} schedule <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
