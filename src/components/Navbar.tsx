"use client";

import { useEffect, useState } from "react";
import { navLinks, profile } from "@/data/portfolio";
import ThemeToggle from "./ThemeToggle";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function update() {
      setScrolled(window.scrollY > 48);
      if (window.scrollY > 200) setOpen(false);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 z-40 px-4 transition-all duration-700 ${scrolled ? "top-3" : "top-5 sm:top-7"}`}
      onPointerMove={(event) => {
        const surface = (event.target as HTMLElement).closest<HTMLElement>(".glass");
        if (!surface) return;
        const rect = surface.getBoundingClientRect();
        surface.style.setProperty("--glass-x", `${event.clientX - rect.left}px`);
        surface.style.setProperty("--glass-y", `${event.clientY - rect.top}px`);
      }}
    >
      <nav className={`glass navbar-shell mx-auto flex items-center justify-between rounded-full px-3 pl-5 transition-all duration-700 ${scrolled ? "is-scrolled h-13 max-w-[49rem]" : "h-[4.5rem] max-w-5xl"}`} aria-label="Navigasi utama">
        <a href="#beranda" className="group flex items-center gap-3" aria-label="Kembali ke beranda">
          <span className={`flex items-center justify-center rounded-full bg-ink font-display font-bold text-paper transition-all duration-700 ${scrolled ? "size-8 text-sm" : "size-10 text-base"}`}>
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

        <div className="hidden items-center gap-4 md:flex">
          <ThemeToggle compact={scrolled} />
          <a href="#kontak" className="relative z-10 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#0077ed] hover:shadow-[0_6px_20px_rgba(0,113,227,0.25)]">
            Hubungi saya
          </a>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle compact />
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
        </div>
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
