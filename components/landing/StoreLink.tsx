"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AppStoreQrModal } from "@/components/AppStoreQrModal";
import { buildAppStoreUrl, isDesktopBrowser, trackAppStoreClick } from "@/lib/app-store";

const QrContext = createContext<(location: string) => void>(() => {});

/** Holds the one QR modal the page's App Store links open on a desktop, where an iPhone app can't be installed. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [qr, setQr] = useState({ open: false, location: "landing_cta" });
  const openQr = useCallback((location: string) => setQr({ open: true, location }), []);
  return (
    <QrContext.Provider value={openQr}>
      {children}
      <AppStoreQrModal
        open={qr.open}
        onClose={() => setQr((prev) => ({ ...prev, open: false }))}
        location={qr.location}
      />
    </QrContext.Provider>
  );
}

/**
 * A link to ARC on the App Store, tagged with where on the page it was tapped.
 * On an iPhone it goes straight there; on a desktop it opens the QR code instead.
 */
export function StoreLink({
  location,
  className,
  children,
}: {
  location: string;
  className?: string;
  children: ReactNode;
}) {
  const openQr = useContext(QrContext);
  return (
    <a
      className={className}
      href={buildAppStoreUrl(location)}
      onClick={(e) => {
        if (isDesktopBrowser()) {
          e.preventDefault();
          trackAppStoreClick(location, "qr_modal_open");
          openQr(location);
          return;
        }
        trackAppStoreClick(location, "direct");
      }}
    >
      {children}
    </a>
  );
}
