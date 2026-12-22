"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Reveal from "./Reveal";
import { skillIconItems } from "./SkillIcons";
import { useSite } from "./SiteProvider";
import { MagneticLink } from "./MagneticPill";
import { playScrollTick, playThrow, playWoosh } from "@/lib/sfx";

const programmingIcons = skillIconItems.filter((item) => item.group === "programming");
const appIcons = skillIconItems.filter((item) => item.group === "apps");
const COPIES = [0, 1, 2];

export default function About() {
  const { t } = useSite();
  const carouselRef = useRef<HTMLDivElement>(null);
  const copyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cycleWidthRef = useRef(0);
  const dragRef = useRef({ startX: 0, startScroll: 0, lastX: 0, lastTime: 0, velocity: 0 });
  const frameRef = useRef(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  // Measure one cycle width & position on middle copy for seamless infinite looping
  useEffect(() => {
    const el = carouselRef.current;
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

    let lastNotch = Math.floor(el.scrollLeft / 340);
    let lastPos = el.scrollLeft;

    function onScroll() {
      if (!el) return;
      const cycle = cycleWidthRef.current;
      if (cycle <= 0) return;
      if (el.scrollLeft < cycle * 0.45) {
        el.scrollLeft += cycle;
        dragRef.current.startScroll += cycle;
        lastPos = el.scrollLeft;
        lastNotch = Math.floor(el.scrollLeft / 340);
        return;
      } else if (el.scrollLeft > cycle * 1.55) {
        el.scrollLeft -= cycle;
        dragRef.current.startScroll -= cycle;
        lastPos = el.scrollLeft;
        lastNotch = Math.floor(el.scrollLeft / 340);
        return;
      }

      const speed = Math.abs(el.scrollLeft - lastPos);
      lastPos = el.scrollLeft;
      const notch = Math.floor(el.scrollLeft / 340);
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

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    cancelAnimationFrame(frameRef.current);
    const el = carouselRef.current;
    if (!el) return;
    dragRef.current = {
      startX: e.clientX,
      startScroll: el.scrollLeft,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocity: 0,
    };
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      return;
    }
    setDragging(true);
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const el = carouselRef.current;
    if (!el?.hasPointerCapture(e.pointerId)) return;
    const d = dragRef.current;
    const delta = e.clientX - d.startX;
    const now = performance.now();
    d.velocity = ((e.clientX - d.lastX) / Math.max(1, now - d.lastTime)) * 16;
    d.lastX = e.clientX;
    d.lastTime = now;
    el.scrollLeft = d.startScroll - delta;
  }

  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    const el = carouselRef.current;
    if (!el?.hasPointerCapture(e.pointerId)) return;
    el.releasePointerCapture(e.pointerId);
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
    <section id="keahlian" className="pb-28 pt-20 md:pb-32 md:pt-24">
      <div className="site-container">
        <Reveal className="mb-14 flex flex-col items-start gap-6">
          <p className="text-base font-medium text-label">{t.highlights.eyebrow}</p>
          <h2 className="section-tagline text-fg">{t.highlights.tagline}</h2>
          <MagneticLink href="/about" className="mt-2">
            {t.highlights.cta}
          </MagneticLink>
        </Reveal>
      </div>

      {/* Infinite looping edge-fading bleed carousel */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[clamp(2.5rem,8vw,6rem)]"
          style={{ background: "linear-gradient(to right, var(--background), transparent)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-[clamp(2.5rem,8vw,6rem)]"
          style={{ background: "linear-gradient(to left, var(--background), transparent)" }}
        />

        <div
          ref={carouselRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className={`no-scrollbar flex gap-5 overflow-x-auto pb-2 pt-2 ${
            dragging ? "cursor-grabbing select-none" : "cursor-grab"
          }`}
        >
          {COPIES.map((copy) => (
            <div
              key={copy}
              ref={(el) => {
                copyRefs.current[copy] = el;
              }}
              className="flex shrink-0 gap-5"
            >
              {/* Card 1: Programming Stack Logos */}
              <article className="flex w-[min(25rem,84vw)] shrink-0 flex-col justify-between rounded-[20px] border border-line p-6">
                <div>
                  <p className="text-[0.833rem] font-medium text-label">{t.highlights.card1Label}</p>
                  <ul className="mt-5 grid grid-cols-4 gap-x-3 gap-y-5">
                    {programmingIcons.map((skill) => (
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
                </div>
                <p className="mt-6 border-t border-line pt-4 text-[0.833rem] text-muted">
                  {t.highlights.card1Footer}
                </p>
              </article>

              {/* Card 2: Creative Application Logos */}
              <article className="flex w-[min(22.5rem,84vw)] shrink-0 flex-col justify-between rounded-[20px] border border-line p-6">
                <div>
                  <p className="text-[0.833rem] font-medium text-label">{t.highlights.card2Label}</p>
                  <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8">
                    {appIcons.map((skill) => (
                      <li key={skill.id} className="flex justify-center">
                        <div
                          tabIndex={0}
                          aria-label={skill.name}
                          title={skill.name}
                          className="group relative flex size-14 cursor-pointer items-center justify-center transition-transform duration-300 hover:-translate-y-1 focus-visible:-translate-y-1"
                        >
                          <span className="flex scale-125 items-center justify-center transition-transform duration-300 group-hover:scale-[1.4]">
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
                </div>
                <p className="mt-6 border-t border-line pt-4 text-[0.833rem] text-muted">
                  {t.highlights.card2Footer}
                </p>
              </article>

              {/* Card 3: Approach */}
              <article className="flex w-[min(22.5rem,84vw)] shrink-0 flex-col justify-between rounded-[20px] border border-line p-6">
                <div>
                  <p className="text-[0.833rem] font-medium text-label">{t.highlights.card3Label}</p>
                  <p className="mt-4 text-[0.913rem] leading-[1.6] text-muted">{t.highlights.card3Quote}</p>
                </div>
                <div className="mt-7 border-t border-line pt-5">
                  <p className="text-[0.913rem] font-medium text-fg">{t.highlights.card3Title}</p>
                  <p className="mt-0.5 text-[0.833rem] text-muted">{t.highlights.card3Sub}</p>
                </div>
              </article>

              {/* Card 4: Availability */}
              <article className="flex w-[min(22.5rem,84vw)] shrink-0 flex-col justify-between rounded-[20px] border border-line p-6">
                <div>
                  <p className="text-[0.833rem] font-medium text-label">{t.highlights.card4Label}</p>
                  <p className="mt-4 text-[0.913rem] leading-[1.6] text-muted">{t.highlights.card4Quote}</p>
                </div>
                <div className="mt-7 border-t border-line pt-5">
                  <p className="text-[0.913rem] font-medium text-fg">{t.highlights.card4Title}</p>
                  <p className="mt-0.5 text-[0.833rem] text-muted">{t.highlights.card4Sub}</p>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>

      <div className="site-container mt-6 flex items-center justify-end gap-2.5">
        <button
          type="button"
          data-no-sfx
          onClick={() => {
            playWoosh(18);
            carouselRef.current?.scrollBy({ left: -380, behavior: "smooth" });
          }}
          aria-label={t.gallery.prev}
          className="shelf-btn"
        >
          ←
        </button>
        <button
          type="button"
          data-no-sfx
          onClick={() => {
            playWoosh(18);
            carouselRef.current?.scrollBy({ left: 380, behavior: "smooth" });
          }}
          aria-label={t.gallery.next}
          className="shelf-btn"
        >
          →
        </button>
      </div>
    </section>
  );
}
