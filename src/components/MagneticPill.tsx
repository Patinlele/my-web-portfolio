"use client";

import { useRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type PointerEvent as ReactPointerEvent } from "react";

function useMagnetic() {
  const ref = useRef<HTMLElement>(null);

  function onPointerMove(e: ReactPointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  }

  function onPointerLeave() {
    if (ref.current) ref.current.style.transform = "translate3d(0, 0, 0)";
  }

  return { ref, onPointerMove, onPointerLeave };
}

export function MagneticButton({
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { ref, onPointerMove, onPointerLeave } = useMagnetic();
  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type={props.type ?? "button"}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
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
  const { ref, onPointerMove, onPointerLeave } = useMagnetic();
  return (
    <a
      ref={ref as React.RefObject<HTMLAnchorElement>}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={`pill-solid ${className}`}
      {...props}
    >
      {children}
    </a>
  );
}
