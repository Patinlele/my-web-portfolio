"use client";

import { useRef } from "react";
import Reveal from "./Reveal";
import { skillIconItems } from "./SkillIcons";
import { useSite } from "./SiteProvider";
import { MagneticLink } from "./MagneticPill";

const programmingIcons = skillIconItems.filter((item) => item.group === "programming");
const appIcons = skillIconItems.filter((item) => item.group === "apps");

export default function About() {
  const { t } = useSite();
  const carouselRef = useRef<HTMLDivElement>(null);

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

      {/* Exact johntorres.co edge-fading bleed carousel of 20px bordered cards */}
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
          className="no-scrollbar flex gap-5 overflow-x-auto pb-2 pt-2"
          style={{
            paddingInline: "max(var(--container-padding), calc((100vw - 1280px) / 2 + var(--container-padding)))",
          }}
        >
          {/* Card 1: Programming Stack Icons */}
          <article className="flex w-[min(25rem,84vw)] shrink-0 flex-col justify-between rounded-[20px] border border-line p-6">
            <div>
              <p className="text-[0.833rem] font-medium text-label">{t.highlights.card1Label}</p>
              <ul className="mt-5 grid grid-cols-4 gap-y-5 gap-x-3">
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

          {/* Card 2: Creative Applications Icons */}
          <article className="flex w-[min(22.5rem,84vw)] shrink-0 flex-col justify-between rounded-[20px] border border-line p-6">
            <div>
              <p className="text-[0.833rem] font-medium text-label">{t.highlights.card2Label}</p>
              <ul className="mt-6 grid grid-cols-2 gap-y-8 gap-x-4">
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
      </div>

      <div className="site-container mt-6 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={() => carouselRef.current?.scrollBy({ left: -380, behavior: "smooth" })}
          aria-label={t.gallery.prev}
          className="shelf-btn"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => carouselRef.current?.scrollBy({ left: 380, behavior: "smooth" })}
          aria-label={t.gallery.next}
          className="shelf-btn"
        >
          →
        </button>
      </div>
    </section>
  );
}
