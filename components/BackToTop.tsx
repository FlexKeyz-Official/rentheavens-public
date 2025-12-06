"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onScroll() {
      if (window.scrollY > 300) setVisible(true);
      else setVisible(false);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    // check on mount
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed right-5 bottom-16 z-50 p-3 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg transition-opacity opacity-95 focus:outline-none focus:ring-2 focus:ring-indigo-300"
      title="Back to top"
    >
      <ArrowUp size={18} />
    </button>
  );
}
