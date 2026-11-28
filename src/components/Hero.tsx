"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { profile } from "@/data/portfolio";
import { socialIconMap } from "./icons";

function ArrowDown() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 4v15m-6-6 6 6 6-6" />
    </svg>
  );
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    function update() {
      frame = 0;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / (rect.height * 0.85)));
      section.style.setProperty("--hero-progress", progress.toFixed(3));
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={sectionRef} id="beranda" className="hero-stage relative flex min-h-svh flex-col overflow-hidden bg-white pt-24">
      <div className="pointer-events-none absolute -left-48 top-24 size-[32rem] rounded-full bg-[#c4e5ff]/45 blur-[120px] hero-orb" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-48 bottom-0 size-[36rem] rounded-full bg-[#e8e1f5]/45 blur-[130px] hero-orb hero-orb-second" aria-hidden="true" />
      <div className="pointer-events-none absolute left-1/2 top-1/3 size-80 -translate-x-1/2 rounded-full bg-[#c4edff]/45 blur-[100px]" aria-hidden="true" />

      <div className="section-shell relative grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-14">
        <div className="hero-copy relative z-10 animate-enter">
          <div className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-medium text-ink/70">
            <span className="size-1.5 rounded-full bg-[#30d158] shadow-[0_0_10px_rgba(48,209,88,0.5)]" />
            Multimedia & Developer
          </div>

          <h1 className="display-title mt-8 text-[clamp(3.3rem,7vw,7.3rem)]">
            Ide yang hidup.<br />
            <span className="bg-gradient-to-r from-[#0071e3] via-[#5e5ce6] to-[#af52de] bg-clip-text text-transparent">Cerita yang nyata.</span>
          </h1>

          <p className="mt-8 max-w-[34rem] text-base leading-8 text-muted md:text-[19px] md:leading-8">
            {profile.tagline}. Dari baris kode hingga gambar bergerak, saya membuat karya digital yang terasa personal.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-5">
            <a href="#galeri" className="group flex items-center gap-3 rounded-full bg-accent py-2 pl-6 pr-2 text-sm font-medium text-white shadow-[0_8px_24px_rgba(0,113,227,0.2)] transition-all hover:bg-[#0077ed] hover:shadow-[0_12px_30px_rgba(0,113,227,0.3)]">
              Jelajahi karya
              <span className="flex size-9 items-center justify-center rounded-full bg-white/20 transition-transform duration-700 group-hover:rotate-90">
                <ArrowDown />
              </span>
            </a>
            <a href={`mailto:${profile.email}`} className="glass rounded-full border-ink/10 bg-white/70 px-6 py-3 text-sm font-medium text-accent shadow-[0_5px_20px_rgba(0,0,0,0.06)] transition-all hover:bg-white">
              Ayo ngobrol
            </a>
          </div>

          <div className="mt-10 flex items-center gap-4">
            {Object.entries(socialIconMap).filter(([key]) => key !== "email").map(([key, { label, url, Icon }]) => url && (
              <a key={key} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="glass flex size-10 items-center justify-center rounded-full text-muted transition-all hover:-translate-y-1 hover:text-accent">
                <Icon className="size-[1.05rem]" />
              </a>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[32rem] animate-enter lg:mx-0" style={{ animationDelay: "200ms" }}>
          <div className="hero-photo-frame relative aspect-[4/4.65] overflow-hidden bg-[#d8e3ed] shadow-[0_35px_80px_rgba(40,70,110,0.16)]">
            <Image src={profile.photo} alt={`${profile.name}, ${profile.role}`} fill priority sizes="(max-width: 1024px) 90vw, 42vw" className="object-cover object-[48%_center] scale-[1.07] transition-transform duration-1000 hover:scale-[1.1]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#112a40]/20 via-transparent to-white/10" aria-hidden="true" />
            <div className="absolute inset-0 rounded-[inherit] border border-white/30" aria-hidden="true" />
          </div>
          <div className="glass absolute -left-4 bottom-10 rounded-[22px] px-5 py-4 sm:-left-10">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/65">Based in</p>
            <p className="mt-1 text-sm font-semibold tracking-tight">{profile.location}</p>
          </div>
          <div className="glass absolute -right-3 top-10 flex items-center gap-2 rounded-full px-4 py-2.5 text-[10px] font-medium text-ink/70 sm:-right-7">
            <span className="size-1.5 rounded-full bg-[#30d158]" /> Available to create
          </div>
        </div>
      </div>

      <div className="section-shell relative flex items-center justify-between py-6 text-[11px] text-muted">
        <span>{profile.name}</span>
        <a href="#tentang" className="flex items-center gap-3 transition-colors hover:text-accent">
          <span className="hidden sm:inline">Gulir untuk menjelajah</span>
          <span className="scroll-cue"><ArrowDown /></span>
        </a>
      </div>
    </section>
  );
}
