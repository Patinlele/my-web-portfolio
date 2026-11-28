"use client";

import { useState } from "react";
import { navLinks, profile } from "@/data/portfolio";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header
      className="fixed inset-x-0 top-4 z-40 px-4 sm:top-5"
      onPointerMove={(event) => {
        const surface = (event.target as HTMLElement).closest<HTMLElement>(".glass");
        if (!surface) return;
        const rect = surface.getBoundingClientRect();
        surface.style.setProperty("--glass-x", `${event.clientX - rect.left}px`);
        surface.style.setProperty("--glass-y", `${event.clientY - rect.top}px`);
      }}
    >
      <nav className="glass mx-auto flex h-14 max-w-4xl items-center justify-between rounded-full px-3 pl-5 shadow-[0_12px_40px_rgba(0,0,0,0.06)]" aria-label="Navigasi utama">
        <a href="#beranda" className="group flex items-center gap-3" aria-label="Kembali ke beranda">
          <span className="flex size-8 items-center justify-center rounded-full bg-ink font-display text-sm font-semibold text-white">
            f
          </span>
          <span className="hidden text-sm font-semibold tracking-[-0.03em] sm:block">
            {profile.name.split(" ").find((name) => name.toLowerCase().startsWith("faa")) ?? profile.name.split(" ")[0]}.
          </span>
        </a>

        <ul className="hidden items-center gap-6 md:flex">
          {navLinks.filter((link) => link.href !== "#beranda").map((link) => (
            <li key={link.href}>
              <a href={link.href} className="text-[13px] font-normal text-ink/75 transition-colors hover:text-ink">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <a href="#kontak" className="relative z-10 hidden rounded-full bg-accent px-4 py-2 text-xs font-medium text-white transition-all hover:bg-[#0077ed] hover:shadow-[0_6px_20px_rgba(0,113,227,0.25)] md:block">
          Hubungi saya
        </a>

        <button
          type="button"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((value) => !value)}
          className="flex size-11 items-center justify-center md:hidden"
        >
          <span className="relative block h-4 w-5">
            <span className={`absolute left-0 top-1 h-px w-5 bg-ink transition-transform ${open ? "translate-y-1 rotate-45" : ""}`} />
            <span className={`absolute bottom-1 left-0 h-px w-5 bg-ink transition-transform ${open ? "-translate-y-1 -rotate-45" : ""}`} />
          </span>
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="glass mx-auto mt-2 max-w-4xl animate-enter rounded-[28px] px-5 py-5 md:hidden">
          <ul className="space-y-1">
            {navLinks.map((link, index) => (
              <li key={link.href} className="flex items-baseline gap-4 border-b border-ink/10 py-3">
                <span className="text-[10px] text-muted">0{index + 1}</span>
                <a href={link.href} onClick={() => setOpen(false)} className="text-2xl font-medium tracking-tight">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
