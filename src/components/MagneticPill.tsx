"use client";

import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";

// Magnetic movement (--mx/--my) and cursor-tracked glow (--gx/--gy) are applied uniformly
// across all `.pill-solid`, `.shelf-btn`, and `.btn-glow` controls in SiteProvider + globals.css.

export function MagneticButton({
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={props.type ?? "button"}
      className={`pill-solid ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function MagneticLink({
  className = "",
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      className={`pill-solid ${className}`}
      {...props}
    >
      {children}
    </a>
  );
}
