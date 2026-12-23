import Link from "next/link";
import { Brand } from "./Brand";

const COLUMNS: { title: string; label: string; links: [string, string][] }[] = [
  {
    title: "Chronotypes",
    label: "Chronotypes",
    links: [
      ["/chronotype/lion", "Lion schedule"],
      ["/chronotype/bear", "Bear schedule"],
      ["/chronotype/wolf", "Wolf schedule"],
      ["/chronotype/dolphin", "Dolphin schedule"],
      ["/tools/chronotype-quiz", "Chronotype quiz"],
    ],
  },
  {
    title: "Free tools",
    label: "Free tools",
    links: [
      ["/tools/caffeine-calculator", "Caffeine calculator"],
      ["/tools/fatigue-diagnostic", "Fatigue diagnostic"],
      ["/tools/circadian-reset-planner", "Sleep reset planner"],
      ["/tools/sleep-cycle-calculator", "Sleep cycle calculator"],
      ["/tools/nap-calculator", "Nap calculator"],
      ["/tools/jetlag-planner", "Jet lag planner"],
      ["/tools", "All tools"],
    ],
  },
  {
    title: "For",
    label: "Who it's for",
    links: [
      ["/for/coffee-drinkers", "Coffee drinkers"],
      ["/for/founders", "Founders"],
      ["/for/adhd", "ADHD"],
      ["/for/shift-workers", "Shift workers"],
      ["/for/sleep-seekers", "Sleep seekers"],
      ["/for/biohackers", "Biohackers"],
    ],
  },
  {
    title: "Learn",
    label: "Learn",
    links: [
      ["/schedules", "Schedules"],
      ["/guides", "Guides"],
      ["/blog", "Blog"],
      ["/science", "Science"],
      ["/books", "Books"],
      ["/about", "About"],
      ["/support", "Support"],
    ],
  },
];

const BASE: [string, string][] = [
  ["/about", "About"],
  ["/schedules", "Schedules"],
  ["/site-map", "Sitemap"],
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
  ["/support", "Support"],
];

/** The footer of every page, the homepage included. */
export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <Brand />
            <p>Plans your day around your chronotype: daylight, coffee, focus, and the dip you actually have.</p>
            <p className="contact">pritamfinds@gmail.com</p>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.label}>
              <h4>{c.title}</h4>
              <ul>
                {c.links.map(([href, text]) => (
                  <li key={href}>
                    <Link href={href}>{text}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="foot-base">
          <span>© 2026 ARC</span>
          {BASE.map(([href, text]) => (
            <Link key={href} href={href}>
              {text}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
