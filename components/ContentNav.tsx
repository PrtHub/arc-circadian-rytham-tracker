import Link from "next/link";
import { Brand } from "@/components/Brand";
import { StoreLink, StoreProvider } from "@/components/landing/StoreLink";

/** The header of every page but the homepage: the homepage's own, with its sections linked back. */
export function ContentNav() {
  return (
    <StoreProvider>
      <header className="top">
        <div className="wrap">
          <Brand />
          <nav className="nav" aria-label="Sections">
            <Link href="/#day">The day</Link>
            <Link href="/#cutoff">Coffee cutoff</Link>
            <Link href="/#chronotypes">Chronotypes</Link>
            <Link href="/tools">Free tools</Link>
            <Link href="/#faq">FAQ</Link>
          </nav>
          <StoreLink location="content_nav" className="btn-store">
            Download
          </StoreLink>
        </div>
      </header>
    </StoreProvider>
  );
}
