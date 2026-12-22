"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { profile } from "@/data/portfolio";
import { useSite } from "./SiteProvider";

export default function Navbar() {
  const { lang, setLang, t, soundOn, toggleSound, frosted, toggleFrost, menuOpen, setMenuOpen, setContactOpen } = useSite();
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const lastYRef = useRef(0);

  const menuLinks = [
    { label: t.nav.work, href: "/#karya" },
    { label: t.nav.experience, href: "/#pengalaman" },
    { label: t.nav.playground, href: "/#playground" },
    { label: t.nav.about, href: "/about" },
  ];

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      setAtTop(y < 16);
      if (y > 90 && y > lastYRef.current + 6 && !menuOpen) {
        setHidden(true);
      } else if (y < lastYRef.current - 4 || y <= 90) {
        setHidden(false);
      }
      lastYRef.current = y;
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, setMenuOpen]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 h-[74px] transition-transform duration-400 ease-[cubic-bezier(0.19,1,0.22,1)] ${
          hidden ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 border-b border-line bg-bg/90 backdrop-blur-md transition-opacity duration-300 ${
            atTop || menuOpen ? "opacity-0" : "opacity-100"
          }`}
        />

        <div
          className={`site-container relative flex h-full items-center justify-between transition-colors duration-300 ${
            menuOpen ? "text-white" : "text-fg"
          }`}
        >
          {/* Left: Bold wordmark + Frost switch */}
          <div className="flex items-center gap-3.5 sm:gap-4">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="text-base font-bold tracking-[-0.02em] transition-opacity hover:opacity-75"
            >
              Made by Faathin
            </Link>

            <button
              type="button"
              role="switch"
              data-no-sfx
              aria-checked={frosted}
              aria-label={frosted ? t.nav.frostOn : t.nav.frostOff}
              title={frosted ? t.nav.frostOn : t.nav.frostOff}
              onClick={toggleFrost}
              className={`btn-glow relative flex h-5 w-9 cursor-pointer items-center rounded-full border p-0.5 transition-colors duration-300 ${
                menuOpen
                  ? "border-white/25 bg-white/10"
                  : frosted
                    ? "border-fg bg-fg"
                    : "border-line bg-surface"
              }`}
            >
              <span
                className={`flex size-3.5 items-center justify-center rounded-full transition-all duration-400 ease-[cubic-bezier(0.19,1,0.22,1)] ${
                  frosted
                    ? "translate-x-4 rotate-[60deg] bg-bg text-fg"
                    : "translate-x-0 rotate-0 bg-fg text-bg"
                }`}
              >
                <svg viewBox="0 0 16 16" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M8 1.5v13M2.4 4.75l11.2 6.5M13.6 4.75l-11.2 6.5" strokeLinecap="round" />
                </svg>
              </span>
            </button>

            <button
              type="button"
              data-no-sfx
              aria-pressed={soundOn}
              aria-label={soundOn ? "Mute SFX" : "Enable SFX"}
              title={soundOn ? "SFX On" : "SFX Muted"}
              onClick={toggleSound}
              className={`btn-glow flex size-7 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                menuOpen
                  ? "border-white/20 text-white/80 hover:text-white"
                  : soundOn
                    ? "border-line text-fg"
                    : "border-line text-muted opacity-60"
              }`}
            >
              {soundOn ? (
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M3 6.2h2.5L9 3.5v9L5.5 9.8H3V6.2Z" strokeLinejoin="round" />
                  <path d="M11.5 5.8a3.2 3.2 0 0 1 0 4.4M13.2 4.2a5.4 5.4 0 0 1 0 7.6" strokeLinecap="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M3 6.2h2.5L9 3.5v9L5.5 9.8H3V6.2Z" strokeLinejoin="round" />
                  <path d="m11.5 6 3 4m0-4-3 4" strokeLinecap="round" />
                </svg>
              )}
            </button>
          </div>

          {/* Right: EN/ID language toggle + Contact + 2-line hamburger */}
          <div className="flex items-center gap-3.5 sm:gap-5">
            <div
              role="group"
              aria-label="Language switcher"
              className={`inline-flex items-center rounded-full border p-0.5 text-[11px] font-medium tracking-[0.04em] ${
                menuOpen ? "border-white/20" : "border-line"
              }`}
            >
              {(["en", "id"] as const).map((code) => {
                const active = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    data-no-sfx
                    aria-pressed={active}
                    onClick={() => setLang(code)}
                    className={`btn-glow cursor-pointer rounded-full px-2.5 py-0.5 uppercase transition-colors ${
                      active
                        ? menuOpen
                          ? "bg-white text-[#111111]"
                          : "bg-solid-bg text-solid-fg"
                        : menuOpen
                          ? "text-white/55 hover:text-white"
                          : "text-muted hover:text-fg"
                    }`}
                  >
                    {code}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-no-sfx
              onClick={() => {
                setMenuOpen(false);
                setContactOpen(true);
              }}
              className={`btn-glow hidden cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium tracking-[-0.01em] sm:inline-flex ${
                menuOpen ? "border-white/20 text-white" : "border-transparent hover:border-line"
              }`}
            >
              {t.nav.contact}
            </button>

            <button
              type="button"
              data-no-sfx
              aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
              className="btn-glow group flex size-10 cursor-pointer items-center justify-center rounded-full"
            >
              <span className="relative block h-3 w-5">
                <span
                  className={`absolute left-0 h-[1.5px] w-5 bg-current transition-all duration-300 ease-[cubic-bezier(0.19,1,0.22,1)] ${
                    menuOpen
                      ? "top-1.5 rotate-45"
                      : "top-0.5 group-hover:-translate-y-0.5"
                  }`}
                />
                <span
                  className={`absolute left-0 h-[1.5px] w-5 bg-current transition-all duration-300 ease-[cubic-bezier(0.19,1,0.22,1)] ${
                    menuOpen
                      ? "top-1.5 -rotate-45"
                      : "bottom-0.5 group-hover:translate-y-0.5"
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen #111111 Menu Overlay */}
      <div
        data-open={menuOpen}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        className="menu-overlay fixed inset-0 z-40 flex flex-col justify-between bg-[#111111] pb-12 pt-28 text-white"
      >
        <div
          className={`site-container my-auto transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] ${
            menuOpen ? "scale-100" : "scale-95"
          }`}
        >
          <nav aria-label="Main menu">
            <ul className="menu-list flex flex-col items-start gap-2">
              {menuLinks.map((link) => (
                <li key={link.href} className="menu-item transition-opacity duration-300">
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="block py-1 text-[clamp(2.488rem,1.5rem+2vw,2.986rem)] font-normal leading-[1.15] tracking-[-0.02em] text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li className="menu-item transition-opacity duration-300">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setContactOpen(true);
                  }}
                  className="block cursor-pointer py-1 text-[clamp(2.488rem,1.5rem+2vw,2.986rem)] font-normal leading-[1.15] tracking-[-0.02em] text-white"
                >
                  {t.nav.contact}
                </button>
              </li>
            </ul>
          </nav>
        </div>

        <div className="site-container flex flex-col gap-4 border-t border-white/10 pt-6 text-sm text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-5">
            <a href={`mailto:${profile.email}`} className="transition-colors hover:text-white">
              {profile.email}
            </a>
            <a href={profile.socials.github} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">
              GitHub
            </a>
            <a href={profile.socials.linkedin} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">
              LinkedIn
            </a>
            <a href={profile.socials.instagram} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">
              Instagram
            </a>
          </div>
          <div className="flex gap-5">
            <Link href="/privasi" onClick={() => setMenuOpen(false)} className="transition-colors hover:text-white">
              {t.nav.privacy}
            </Link>
            <Link href="/syarat" onClick={() => setMenuOpen(false)} className="transition-colors hover:text-white">
              {t.nav.terms}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
