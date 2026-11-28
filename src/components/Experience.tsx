import { experiences } from "@/data/portfolio";
import Reveal from "./Reveal";

const typeLabel: Record<string, string> = {
  kerja: "Pengalaman kerja",
  organisasi: "Organisasi",
  pendidikan: "Pendidikan",
  freelance: "Proyek mandiri",
};

export default function Experience() {
  return (
    <section id="pengalaman" className="bg-[#e8e4dc] py-24 md:py-36">
      <div className="section-shell">
        <Reveal className="grid gap-8 border-t border-ink/20 pt-6 md:grid-cols-[0.32fr_1fr]">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">03 / Perjalanan</p>
          <h2 className="display-title text-[clamp(3rem,6vw,6rem)]">Bertumbuh lewat<br /><span className="editorial-word text-accent">pengalaman.</span></h2>
        </Reveal>

        <div className="mt-16 border-t border-ink/20">
          {experiences.map((experience, index) => (
            <Reveal key={`${experience.role}-${experience.period}`} delay={index * 60}>
              <article className="grid gap-4 border-b border-ink/20 py-8 md:grid-cols-[0.32fr_0.85fr_1fr] md:gap-8 md:py-10">
                <div>
                  <p className="text-xs font-bold text-accent">{experience.period}</p>
                  <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.16em] text-muted">{typeLabel[experience.type]}</p>
                </div>
                <div>
                  <h3 className="text-2xl font-medium leading-tight tracking-[-0.035em]">{experience.role}</h3>
                  <p className="mt-2 font-display text-xl italic text-muted">{experience.organization}</p>
                </div>
                <p className="max-w-md text-sm leading-7 text-muted">{experience.description}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
