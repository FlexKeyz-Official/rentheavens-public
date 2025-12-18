"use client";

import React, { useEffect, useState } from "react";

type Props = {
  src: string;
  name: string;
};

export default function CertificateEmbed({ src, name }: Props) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // Block right-click on certificate containers
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest(".cert-container")) {
        e.preventDefault();
      }
    };
    document.addEventListener("contextmenu", handler);

    // Block drag
    const dragHandler = (e: DragEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest(".cert-container")) {
        e.preventDefault();
      }
    };
    document.addEventListener("dragstart", dragHandler);

    // Block Ctrl+S, Ctrl+P
    const keyHandler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S" || e.key === "p" || e.key === "P")) {
        e.preventDefault();
      }
    };
    document.addEventListener("keydown", keyHandler);

    return () => {
      document.removeEventListener("contextmenu", handler);
      document.removeEventListener("dragstart", dragHandler);
      document.removeEventListener("keydown", keyHandler);
    };
  }, []);

  // Preload image
  useEffect(() => {
    const img = new Image();
    img.onload = () => setLoaded(true);
    img.onerror = () => setLoaded(true); // Show even on error
    img.src = src;
  }, [src]);

  return (
    <div className="mb-8 cert-container select-none">
      <h3 className="text-lg font-semibold mb-3 text-center">{name}</h3>
      <div className="border-2 border-gray-200 rounded-lg overflow-hidden shadow-lg bg-white">
        <div className="bg-indigo-50 px-4 py-2 border-b border-gray-200">
          <div className="text-sm text-indigo-700 text-center font-medium">
            ✓ Verified Professional Certificate
          </div>
        </div>
        <div className="relative bg-gray-100">
          {!loaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-10" style={{ minHeight: 300 }}>
              <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <div className="text-gray-500">Loading certificate...</div>
              </div>
            </div>
          )}

          {/* Certificate image with protections */}
          <img
            src={src}
            alt={`Certificate: ${name}`}
            className={`w-full h-auto block ${loaded ? 'opacity-100' : 'opacity-0'}`}
            style={{ 
              pointerEvents: "none",
              userSelect: "none",
              WebkitUserSelect: "none",
              MozUserSelect: "none",
              msUserSelect: "none",
              transition: "opacity 0.3s"
            }}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            draggable={false}
          />

          {/* Invisible overlay to block all interactions */}
          <div
            className="absolute inset-0 z-20"
            style={{ background: "transparent" }}
            onContextMenu={(e) => e.preventDefault()}
            onMouseDown={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
          />
        </div>
      </div>
      <p className="text-xs text-gray-500 text-center mt-2">
        This certificate is displayed for verification purposes only.
      </p>
    </div>
  );
}
