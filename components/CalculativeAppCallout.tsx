import { AppStoreButton } from "@/components/AppStoreButton";

interface CalculativeAppCalloutProps {
  /** No longer shown: the site has no badges. Kept so existing pages compile. */
  badge?: string;
  title: string;
  description: string;
  /** No longer shown: the description carries it. Kept so existing pages compile. */
  featureBullets?: string[];
  location: string;
  variant?: "card" | "banner";
}

/** The app, met on a content page: a serif line, one sentence, the button. Hairlines, no box. */
export function CalculativeAppCallout({ title, description, location, variant = "card" }: CalculativeAppCalloutProps) {
  return (
    <aside aria-label="ARC for iPhone" className={variant === "card" ? "aside-app is-card" : "aside-app"}>
      <p className="aside-app-title">{title}</p>
      <p>{description}</p>
      <div className="ctas">
        <AppStoreButton location={location} />
      </div>
    </aside>
  );
}
