"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { profile } from "@/data/portfolio";
import { useSite } from "./SiteProvider";
import Reveal from "./Reveal";
import FrostOverlay from "./FrostOverlay";
import { skillIconItems } from "./SkillIcons";
import { playScrollTick, playThrow } from "@/lib/sfx";

const slideSpecs = [
  { ratio: 0.75, photo: true, gradient: "" },
  { ratio: 1.78, photo: false, gradient: "linear-gradient(145deg, #1b1f3b 0%, #2c3566 55%, #121426 100%)" },
  { ratio: 0.75, photo: false, gradient: "linear-gradient(145deg, #0d2633 0%, #174b61 55%, #09171f 100%)" },
  { ratio: 1.78, photo: false, gradient: "linear-gradient(145deg, #2d141c 0%, #5c2233 55%, #170a0e 100%)" },
  { ratio: 0.75, photo: false, gradient: "linear-gradient(145deg, #2e2010 0%, #61431e 55%, #171007 100%)" },
  { ratio: 0.75, photo: false, gradient: "linear-gradient(145deg, #0e291f 0%, #1b543f 55%, #081712 100%)" },
];

const COPIES = [0, 1, 2];

export default function AboutPageView() {
  const { lang, t, cms, frosted } = useSite();
  const galleryRef = useRef<HTMLDivElement>(null);
  const copyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cycleWidthRef = useRef(0);
  const dragRef = useRef({ startX: 0, startScroll: 0, lastX: 0, lastTime: 0, velocity: 0 });
  const frameRef = useRef(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  // Measure one cycle width & enable seamless infinite looping in both directions
  useEffect(() => {
    const el = galleryRef.current;
    if (!el) return;

    function syncLoop(recenter: boolean) {
      if (!el) return;
      const c0 = copyRefs.current[0];
      const c1 = copyRefs.current[1];
      if (!c0 || !c1) return;
      const cycle = c1.offsetLeft - c0.offsetLeft;
      if (cycle <= 0) return;
      cycleWidthRef.current = cycle;
      if (recenter) {
        const inset = Math.max(24, (window.innerWidth - 1280) / 2 + 40);
        el.scrollLeft = Math.max(0, c1.offsetLeft - inset);
      }
    }

    let lastNotch = Math.floor(el.scrollLeft / 380);
    let lastPos = el.scrollLeft;

    function onScroll() {
      if (!el) return;
      const cycle = cycleWidthRef.current;
      if (cycle <= 0) return;
      if (el.scrollLeft < cycle * 0.45) {
        el.scrollLeft += cycle;
        dragRef.current.startScroll += cycle;
        lastPos = el.scrollLeft;
        lastNotch = Math.floor(el.scrollLeft / 380);
        return;
      } else if (el.scrollLeft > cycle * 1.55) {
        el.scrollLeft -= cycle;
        dragRef.current.startScroll -= cycle;
        lastPos = el.scrollLeft;
        lastNotch = Math.floor(el.scrollLeft / 380);
        return;
      }

      const speed = Math.abs(el.scrollLeft - lastPos);
      lastPos = el.scrollLeft;
      const notch = Math.floor(el.scrollLeft / 380);
      if (notch !== lastNotch) {
        lastNotch = notch;
        playScrollTick(speed);
      }
    }

    syncLoop(true);
    const onResize = () => syncLoop(false);
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    cancelAnimationFrame(frameRef.current);
    const el = galleryRef.current;
    if (!el) return;
    dragRef.current = {
      startX: event.clientX,
      startScroll: el.scrollLeft,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocity: 0,
    };
    try {
      el.setPointerCapture(event.pointerId);
    } catch {
      return;
    }
    setDragging(true);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const el = galleryRef.current;
    if (!el?.hasPointerCapture(event.pointerId)) return;
    const d = dragRef.current;
    const delta = event.clientX - d.startX;
    const now = performance.now();
    d.velocity = ((event.clientX - d.lastX) / Math.max(1, now - d.lastTime)) * 16;
    d.lastX = event.clientX;
    d.lastTime = now;
    el.scrollLeft = d.startScroll - delta;
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const el = galleryRef.current;
    if (!el?.hasPointerCapture(event.pointerId)) return;
    el.releasePointerCapture(event.pointerId);
    setDragging(false);
    let vel = -dragRef.current.velocity * 1.35;
    if (Math.abs(vel) > 8) playThrow(Math.abs(vel));
    function glide() {
      if (!el || Math.abs(vel) < 0.25) return;
      el.scrollLeft += vel;
      vel *= 0.94;
      frameRef.current = requestAnimationFrame(glide);
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) glide();
  }

  return (
    <article className="pb-20">
      {/* 1. Centered Editorial Page Header */}
      <header
        className="site-container flex flex-col items-center text-center"
        style={{
          paddingTop: "calc(74px + clamp(3rem, 11vh, 8rem))",
          marginBottom: "calc(clamp(2rem, 5vh, 3.5rem) + 40px)",
        }}
      >
        <span className="text-[1.2rem] font-normal text-label">{t.aboutPage.eyebrow}</span>
        <h1 className="mt-5 text-[clamp(2.986rem,2rem+4vw,4.3rem)] font-normal leading-none tracking-[-0.025em] text-fg">
          {t.aboutPage.title}
        </h1>
      </header>

      {/* 2. Full-Bleed Infinite Looping Horizontal Gallery */}
      <div
        ref={galleryRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`no-scrollbar flex gap-4 overflow-x-auto pb-2 ${
          dragging ? "cursor-grabbing select-none" : "cursor-grab"
        }`}
      >
        {COPIES.map((copy) => (
          <div
            key={copy}
            ref={(el) => {
              copyRefs.current[copy] = el;
            }}
            className="flex shrink-0 gap-4"
          >
            {t.aboutPage.slides.map((slide, idx) => {
              const spec = slideSpecs[idx % slideSpecs.length];
              return (
                <figure
                  key={`${copy}-${slide.label}-${idx}`}
                  data-frosted={frosted}
                  className="relative shrink-0 overflow-hidden rounded-[16px] bg-surface"
                  style={{
                    height: "clamp(14rem, min(58vh, 46vw), 34rem)",
                    width: `calc(clamp(14rem, min(58vh, 46vw), 34rem) * ${spec.ratio})`,
                  }}
                >
                  {spec.photo ? (
                    <Image
                      src={profile.photo}
                      alt={profile.name}
                      fill
                      priority={copy === 1}
                      draggable={false}
                      sizes="(max-width: 768px) 70vw, 420px"
                      className="object-cover object-[48%_24%]"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full flex-col justify-between p-7 sm:p-10"
                      style={{ background: spec.gradient }}
                    >
                      <span className="text-xs font-medium uppercase tracking-[0.07em] text-white/55">
                        {slide.label}
                      </span>
                      <p className="max-w-md text-[clamp(1.25rem,2vw,1.9rem)] font-normal leading-snug tracking-[-0.02em] text-white/90">
                        {slide.caption}
                      </p>
                    </div>
                  )}
                  <FrostOverlay />
                </figure>
              );
            })}
          </div>
        ))}
      </div>

      {/* 3. Centered Single-Column Story (800px max-width, 720px measure) */}
      <div
        className="mx-auto w-full max-w-[800px] px-6 md:px-10"
        style={{ marginTop: "clamp(3rem, 8vh, 5rem)" }}
      >
        <Reveal>
          <p className="mb-7 text-[clamp(1.85rem,1.2rem+1.1vw,2.488rem)] font-normal leading-[1.25] tracking-[-0.02em] text-fg">
            {t.aboutPage.lead}
          </p>

          <div className="space-y-6 text-base font-normal leading-[1.65] text-fg/90">
            {t.aboutPage.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </Reveal>

        <Reveal className="mt-16 border-t border-line pt-10">
          <h2 className="text-[1.44rem] font-normal tracking-[-0.02em] text-fg">
            {t.aboutPage.toolsHeading}
          </h2>
          <ul className="mt-7 grid grid-cols-5 gap-x-4 gap-y-6 sm:grid-cols-7 md:grid-cols-10">
            {skillIconItems.map((skill) => (
              <li key={skill.id} className="flex justify-center">
                <div
                  tabIndex={0}
                  aria-label={skill.name}
                  title={skill.name}
                  className="group relative flex size-10 cursor-pointer items-center justify-center transition-transform duration-300 hover:-translate-y-1 focus-visible:-translate-y-1"
                >
                  <span className="flex items-center justify-center transition-transform duration-300 group-hover:scale-115">
                    {skill.render()}
                  </span>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-solid-bg px-2.5 py-0.5 text-[11px] font-medium text-solid-fg opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    {skill.name}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>

        {/* 4. Latest Roles — triggers Light -> Dark scroll theme */}
        <section id="about-dark-zone" className="mt-20">
          <Reveal>
            <h2 className="mb-4 text-[1.44rem] font-normal tracking-[-0.02em] text-fg">
              {t.aboutPage.rolesHeading}
            </h2>
          </Reveal>

          <div>
            {cms.experiences.map((role, idx) => {
              const title = lang === "id" ? role.role_id || role.role_en : role.role_en;
              const period = lang === "id" ? role.period_id || role.period_en : role.period_en;
              const desc = lang === "id" ? role.description_id || role.description_en : role.description_en;
              const org = lang === "id" ? role.organization_id || role.organization_en : role.organization_en;
              return (
                <Reveal key={role.id} delay={idx * 50}>
                  <div className={`border-t border-line pt-6 ${idx === 0 ? "mt-3" : "mt-6"}`}>
                    <p className="text-[0.833rem] font-medium tracking-[0.07em] text-label">
                      {period}
                    </p>
                    <h3 className="mt-1.5 text-[1.2rem] font-normal leading-[1.2] tracking-[-0.01em] text-fg">
                      {title}
                    </h3>
                    <p className="mt-2 text-base leading-[1.6] text-fg/85">{desc}</p>
                    <p className="mt-1.5 text-base text-label">
                      {org} · {profile.location}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>
      </div>
    </article>
  );
}
