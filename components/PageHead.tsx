import type { ReactNode } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/Breadcrumbs";

/**
 * The top of a page: where you are, what the page is, and one line on why.
 * `kicker` is a plain label above the title, such as an article's category.
 */
export function PageHead({
  crumbs,
  kicker,
  title,
  lede,
  meta,
  children,
}: {
  crumbs: BreadcrumbItem[];
  kicker?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  meta?: ReactNode[];
  children?: ReactNode;
}) {
  return (
    <header className="wrap page-head">
      <Breadcrumbs items={crumbs} />
      {kicker && <p className="kicker">{kicker}</p>}
      <h1>{title}</h1>
      {lede && <p className="lede">{lede}</p>}
      {meta && meta.length > 0 && (
        <ul className="page-meta">
          {meta.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      )}
      {children}
    </header>
  );
}
