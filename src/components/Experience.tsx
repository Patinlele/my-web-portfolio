"use client";

import Reveal from "./Reveal";
import { useSite } from "./SiteProvider";
import { MagneticButton } from "./MagneticPill";

export default function Experience() {
  const { lang, t, cms, setContactOpen } = useSite();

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
          {cms.experiences.map((exp, idx) => {
            const role = lang === "id" ? exp.role_id || exp.role_en : exp.role_en;
            const org = lang === "id" ? exp.organization_id || exp.organization_en : exp.organization_en;
            const period = lang === "id" ? exp.period_id || exp.period_en : exp.period_en;
            const desc = lang === "id" ? exp.description_id || exp.description_en : exp.description_en;
            const type = lang === "id" ? exp.type_id || exp.type_en : exp.type_en;

            return (
              <Reveal key={exp.id} delay={idx * 55}>
                <article className="program-row grid cursor-default items-baseline gap-x-8 gap-y-3 border-b border-line py-8 md:grid-cols-[1fr_1fr_auto]">
                  <div>
                    <h3 className="article-title text-fg">{role}</h3>
                    <p className="mt-1.5 text-[0.833rem] text-muted">
                      {org} · {period}
                    </p>
                  </div>

                  <p className="line-clamp-2 text-[0.913rem] leading-[1.58] text-muted">{desc}</p>

                  <div className="flex items-center justify-between gap-4 md:justify-end">
                    <span className="text-xs font-medium uppercase tracking-[0.06em] text-muted md:hidden">
                      {type}
                    </span>
                    <span className="program-row__arrow text-lg text-fg" aria-hidden="true">
                      →
                    </span>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
