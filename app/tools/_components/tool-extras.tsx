import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/Breadcrumbs";

export function ToolBreadcrumbs({
  title,
  items,
}: {
  title: string;
  items?: BreadcrumbItem[];
}) {
  const breadcrumbItems = items || [
    { name: "Tools", href: "/tools" },
    { name: title },
  ];

  // For tool pages still on the old layout; restyled pages put the trail in their PageHead.
  return (
    <div className="wrap crumbs-row">
      <Breadcrumbs items={breadcrumbItems} />
    </div>
  );
}

// Shared building blocks for the free tool pages: metadata with social previews,
// JSON-LD, a visible FAQ that matches its FAQPage schema, and related reading.

const SITE_URL = "https://arccircadian.com";

export interface ToolFaq {
  q: string;
  a: string;
}

export interface RelatedLink {
  href: string;
  label: string;
  note?: string;
}

export function toolMetadata({
  slug,
  title,
  description,
  keywords,
}: {
  slug: string;
  title: string;
  description: string;
  keywords: string;
}): Metadata {
  const url = `/tools/${slug}`;
  const cleanTitle = title.replace(/\s*\|\s*ARC.*$/i, "").trim();
  return {
    title: cleanTitle,
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      title: cleanTitle,
      description,
      url,
      type: "website",
      siteName: "ARC: Circadian Rhythm Tracker",
    },
    twitter: {
      card: "summary_large_image",
      title: cleanTitle,
      description,
    },
  };
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function toolAppJsonLd({
  name,
  slug,
  description,
}: {
  name: string;
  slug: string;
  description: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    url: `${SITE_URL}/tools/${slug}`,
    description,
    applicationCategory: "HealthApplication",
    operatingSystem: "All",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}

export function ToolFaqSection({ faqs, title = "Common questions" }: { faqs: ToolFaq[]; title?: string }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <section className="sec" aria-labelledby="tool-faq">
      <JsonLd data={jsonLd} />
      <div className="wrap sec-split">
        <div className="sec-head">
          <h2 id="tool-faq">{title}</h2>
        </div>
        <div className="faq-list">
          {faqs.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function RelatedReading({ links, title = "Related reading" }: { links: RelatedLink[]; title?: string }) {
  return (
    <section className="sec" aria-labelledby="tool-related">
      <div className="wrap sec-split">
        <div className="sec-head">
          <h2 id="tool-related">{title}</h2>
        </div>
        <ul className="link-list">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>
                <span>
                  <b>{l.label}</b>
                  {l.note && <span className="link-note">{l.note.charAt(0).toUpperCase() + l.note.slice(1)}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// One-line educational disclaimer for the health tools. Readable size, not fine print.
export function EducationalNote({
  text = "Educational, not medical advice. If sleep problems persist, talk to a doctor.",
}: {
  text?: string;
}) {
  return (
    <p className="edu-note">{text}</p>
  );
}
