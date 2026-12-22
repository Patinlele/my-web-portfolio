"use client";

import Reveal from "./Reveal";
import { useSite } from "./SiteProvider";
import { MagneticButton } from "./MagneticPill";

export default function Experience() {
  const { t, setContactOpen } = useSite();

  return (
    <section id="pengalaman" className="pb-20 pt-28 md:pb-24 md:pt-32">
      <div className="site-container">
        <Reveal className="mb-16 flex flex-col items-start gap-6">
          <p className="text-base font-medium text-label">{t.experience.eyebrow}</p>
          <h2 className="section-tagline text-fg">{t.experience.tagline}</h2>
          <MagneticButton onClick={() => setContactOpen(true)} className="mt-2">
            {t.experience.cta}
          </MagneticButton>
        </Reveal>

        <div className="border-t border-line">
          {t.experience.roles.map((exp, idx) => (
            <Reveal key={`${exp.role}-${exp.period}`} delay={idx * 55}>
              <article className="program-row grid cursor-default items-baseline gap-x-8 gap-y-3 border-b border-line py-8 md:grid-cols-[1fr_1fr_auto]">
                <div>
                  <h3 className="article-title text-fg">{exp.role}</h3>
                  <p className="mt-1.5 text-[0.833rem] text-muted">
                    {exp.organization} · {exp.period}
                  </p>
                </div>

                <p className="line-clamp-2 text-[0.913rem] leading-[1.58] text-muted">
                  {exp.description}
                </p>

                <div className="flex items-center justify-between gap-4 md:justify-end">
                  <span className="text-xs font-medium uppercase tracking-[0.06em] text-muted md:hidden">
                    {exp.type}
                  </span>
                  <span className="program-row__arrow text-lg text-fg" aria-hidden="true">
                    →
                  </span>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
