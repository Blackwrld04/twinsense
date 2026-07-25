"use client";

import { useEffect } from "react";

export default function HashScroller() {
  useEffect(() => {
    const hash = window.location.hash.slice(1); // strip leading #
    if (!hash) return;
    const el = document.getElementById(hash);
    if (el) {
      // Small delay lets the page fully paint before scrolling
      setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    }
  }, []);

  return null;
}
