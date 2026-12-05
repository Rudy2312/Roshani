"use client";

import { useCallback, useState } from "react";

export default function useDashboardTab(defaultTab: string) {
  const [activeTab, setActiveTab] = useState(defaultTab);

  const selectTab = useCallback((id: string, fromLocation = false) => {
    setActiveTab(id);
    if (fromLocation || typeof window === "undefined") return;

    const hash = `#${encodeURIComponent(id)}`;
    if (window.location.hash !== hash) {
      window.history.pushState(
        null,
        "",
        `${window.location.pathname}${window.location.search}${hash}`
      );
    }
  }, []);

  return [activeTab, selectTab] as const;
}
