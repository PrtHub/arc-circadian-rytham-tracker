import Link from "next/link";
import { FilmLink } from "./Film";
import { StoreLink } from "./StoreLink";

export function Brand() {
  return (
    <Link className="brand" href="/">
      {/* eslint-disable-next-line @next/next/no-img-element -- a 30px icon, already sized and compressed by the build */}
      <img src="/media/arc-icon.webp" alt="" width={30} height={30} />
      ARC
    </Link>
  );
}

export function LandingHeader() {
  return (
    <header className="top">
      <div className="wrap">
        <Brand />
        <nav className="nav" aria-label="Sections">
          <a href="#day">The day</a>
          <FilmLink>Watch the film</FilmLink>
          <a href="#cutoff">Coffee cutoff</a>
          <a href="#chronotypes">Chronotypes</a>
          <a href="#faq">FAQ</a>
        </nav>
        <StoreLink location="landing_header" className="btn-store">
          Download
        </StoreLink>
      </div>
    </header>
  );
}
