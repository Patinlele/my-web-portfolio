"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

let transitionTimer = 0;
function animateThemeChange() {
  const root = document.documentElement;
  window.clearTimeout(transitionTimer);
  root.classList.add("theme-transition");
  transitionTimer = window.setTimeout(() => root.classList.remove("theme-transition"), 650);
}

const subscribe = () => () => {};

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  const dark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={mounted ? `Mode gelap: ${dark ? "aktif" : "nonaktif"}` : "Ubah mode tampilan"}
      title={dark ? "Gunakan mode terang" : "Gunakan mode gelap"}
      onClick={() => { animateThemeChange(); setTheme(dark ? "light" : "dark"); }}
      className={`theme-switch relative z-10 flex shrink-0 items-center rounded-full ${compact ? "h-8 w-[3.25rem]" : "h-9 w-[3.65rem]"}`}
    >
      <span className="theme-switch-icon absolute left-2 text-ink/55" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="3.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </span>
      <span className="theme-switch-icon absolute right-2 text-ink/55" aria-hidden="true">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M20.6 14.1A8.8 8.8 0 0 1 9.9 3.4 8.8 8.8 0 1 0 20.6 14.1Z"/></svg>
      </span>
      <span className="theme-switch-thumb relative block aspect-square h-[calc(100%-6px)] rounded-full bg-white" aria-hidden="true" />
    </button>
  );
}
