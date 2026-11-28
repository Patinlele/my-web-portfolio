"use client";

import { useState } from "react";
import { navLinks, profile } from "@/data/portfolio";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur-xl">
      <nav className="section-shell flex h-[4.75rem] items-center justify-between" aria-label="Navigasi utama">
        <a href="#beranda" className="group flex items-center gap-3" aria-label="Kembali ke beranda">
          <span className="flex size-9 items-center justify-center rounded-full border border-ink font-display text-xl italic transition-colors group-hover:bg-ink group-hover:text-paper">
            f
          </span>
          <span className="hidden text-sm font-bold tracking-[-0.03em] sm:block">
            {profile.name.split(" ").find((name) => name.toLowerCase().startsWith("faa")) ?? profile.name.split(" ")[0]}.
          </span>
        </a>

        <ul className="hidden items-center gap-7 md:flex">
          {navLinks.filter((link) => link.href !== "#beranda").map((link) => (
            <li key={link.href}>
              <a href={link.href} className="text-xs font-semibold text-muted transition-colors hover:text-ink">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <a href="#kontak" className="hidden rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-paper transition-transform hover:-translate-y-0.5 md:block">
          Mari berkolaborasi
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
        <div id="mobile-menu" className="border-t border-ink/10 bg-paper px-5 py-5 md:hidden">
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
