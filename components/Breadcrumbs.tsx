import Link from "next/link";

export interface BreadcrumbItem {
  name: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
  hideJsonLd?: boolean;
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://arccircadian.com";

export function Breadcrumbs({
  items,
  className = "",
  hideJsonLd = false,
}: BreadcrumbsProps) {
  // Always include Home as first item if not explicitly provided
  const allItems: BreadcrumbItem[] =
    items[0]?.name.toLowerCase() === "home"
      ? items
      : [{ name: "Home", href: "/" }, ...items];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: allItems.map((item, index) => {
      const position = index + 1;
      const fullUrl = item.href
        ? item.href.startsWith("http")
          ? item.href
          : `${SITE_URL}${item.href === "/" ? "" : item.href}`
        : undefined;

      return {
        "@type": "ListItem",
        position,
        name: item.name,
        ...(fullUrl ? { item: fullUrl } : {}),
      };
    }),
  };

  return (
    <>
      {!hideJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <nav aria-label="Breadcrumb" className={`crumbs ${className}`.trim()}>
        <ol>
          {allItems.map((item, index) => {
            const isLast = index === allItems.length - 1;
            return (
              <li key={index}>
                {isLast || !item.href ? (
                  <span aria-current="page">{item.name}</span>
                ) : (
                  <Link href={item.href}>{item.name}</Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
