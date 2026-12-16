"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export default function ScrollToTop() {
  const pathname = usePathname();

  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      // Keep any scroll that happened while the page became interactive.
      window.dispatchEvent(new Event("site-interactive"));
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
