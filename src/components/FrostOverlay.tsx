"use client";

import { useSite } from "./SiteProvider";

/** Crisp 8-bit pixel snowdrift cap resting along the top edge of cards & playground when snow mode is active */
export default function FrostOverlay() {
  const { frosted } = useSite();

  if (!frosted) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-20 animate-[fadeIn_0.35s_ease_both]"
    >
      <svg
        viewBox="0 0 320 28"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className="block h-6 w-full sm:h-7"
      >
        {/* Pixel snow underside shadow */}
        <path
          d="M0 0 H320 V12 H304 V16 H280 V12 H256 V20 H224 V16 H200 V12 H176 V24 H144 V16 H120 V12 H96 V20 H64 V16 H40 V12 H16 V16 H0 Z"
          fill="#c4e0fa"
        />
        {/* Pure white 8-bit pixel snow top crust */}
        <path
          d="M0 0 H320 V8 H304 V12 H280 V8 H256 V16 H224 V12 H200 V8 H176 V20 H144 V12 H120 V8 H96 V16 H64 V12 H40 V8 H16 V12 H0 Z"
          fill="#ffffff"
        />
        {/* Scattered 8-bit pixel sparkle droplets */}
        <rect x="28" y="18" width="4" height="4" fill="#ffffff" fillOpacity="0.85" />
        <rect x="82" y="22" width="4" height="4" fill="#ffffff" fillOpacity="0.8" />
        <rect x="160" y="24" width="4" height="4" fill="#ffffff" fillOpacity="0.85" />
        <rect x="242" y="22" width="4" height="4" fill="#ffffff" fillOpacity="0.8" />
        <rect x="294" y="18" width="4" height="4" fill="#ffffff" fillOpacity="0.85" />
      </svg>
    </div>
  );
}
