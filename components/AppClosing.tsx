import { StoreLink, StoreProvider } from "@/components/landing/StoreLink";

/**
 * The end of a page, as the homepage ends: the App Store header, one line, the button.
 * The header's own words ("Your day, timed to your body clock") are the heading.
 */
export function AppClosing({
  line = "Find your chronotype, and get a day built around it.",
  location,
}: {
  line?: string;
  location: string;
}) {
  return (
    <section className="closing" aria-labelledby="app-closing-title">
      <div className="band">
        {/* eslint-disable-next-line @next/next/no-img-element -- the App Store header still, already compressed by the landing build */}
        <img className="band-img" src="/media/arc-header.webp" alt="" width={1920} height={822} loading="lazy" decoding="async" />
      </div>
      <div className="wrap closing-inner">
        <h2 id="app-closing-title" className="sr">
          Your day, timed to your body clock
        </h2>
        <p>{line}</p>
        <StoreProvider>
          <StoreLink location={location} className="btn-store">
            Download on the App Store
          </StoreLink>
        </StoreProvider>
        <p className="fine">Free setup. Cancel anytime in the App Store.</p>
      </div>
    </section>
  );
}
