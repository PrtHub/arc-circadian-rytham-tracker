import Link from "next/link";
import { AppStoreButton } from "@/components/AppStoreButton";
import type { Heading } from "@/lib/article";
import type { RelatedItem, ToolLink, Topic } from "@/lib/content-topics";

/** "Jet Lag Planner" → "Jet lag planner": the site's labels are sentence case, like the app's. */
const sentence = (name: string) => name.charAt(0) + name.slice(1).toLowerCase();

// Honest, topic-matched pitch placed inside the article, so phone readers
// meet it before the end of the page.
export function InArticleCta({ topic, location }: { topic: Topic; location: string }) {
  return (
    <aside aria-label="ARC for iPhone" className="aside-app">
      <p className="aside-app-title">{topic.cta.title}</p>
      <p>{topic.cta.body}</p>
      <div className="ctas">
        <AppStoreButton location={location} />
        <Link href={topic.tool.href} className="btn-ghost">
          Or try the free {topic.tool.name.toLowerCase()}
        </Link>
      </div>
    </aside>
  );
}

export function RelatedReading({ items }: { items: RelatedItem[] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="related-reading" className="related">
      <h2 id="related-reading">Keep reading</h2>
      <ul className="link-list">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href}>
              <span>
                <b>{item.title}</b>
                <span className="link-note">{item.section}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ToolLinks({ tools }: { tools: ToolLink[] }) {
  return (
    <nav aria-labelledby="rail-tools">
      <p id="rail-tools" className="rail-label">
        Try it on your own numbers
      </p>
      <ul className="rail-links">
        {tools.map((tool) => (
          <li key={tool.href}>
            <Link href={tool.href}>
              {sentence(tool.name)}
              <span>{tool.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function TableOfContents({ headings, label = "In this article" }: { headings: Heading[]; label?: string }) {
  if (headings.length < 2) return null;
  return (
    <nav aria-label={label} className="toc">
      <p className="rail-label">{label}</p>
      <ol>
        {headings.map((heading) => (
          <li key={heading.id}>
            <a href={`#${heading.id}`}>{heading.title}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
