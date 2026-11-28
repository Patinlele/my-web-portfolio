import { about, profile } from "@/data/portfolio";
import Reveal from "./Reveal";

export default function About() {
  return (
    <section id="tentang" className="bg-paper py-24 md:py-36">
      <div className="section-shell">
        <Reveal className="grid gap-8 border-t border-ink/20 pt-6 md:grid-cols-[0.32fr_1fr]">
          <div className="flex items-start justify-between md:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">01 / Tentang saya</p>
            <p className="mt-5 hidden font-display text-2xl italic text-accent md:block">Technology, with a human touch.</p>
          </div>
          <div>
            <h2 className="display-title max-w-4xl text-[clamp(2.8rem,5.8vw,5.5rem)]">
              Kreatif di balik lensa.<br />
              <span className="text-muted">Teliti di balik layar.</span>
            </h2>
            <div className="mt-10 grid gap-7 text-sm leading-7 text-muted md:grid-cols-2 md:gap-12 md:text-[15px] md:leading-8">
              {about.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
            <div className="mt-10 flex flex-wrap gap-x-10 gap-y-3 border-b border-ink/15 pb-8 text-xs font-bold uppercase tracking-[0.1em]">
              <span>{profile.location}</span>
              <span>Informatika · UMN</span>
              <span className="text-accent">Terbuka untuk kolaborasi</span>
            </div>
          </div>
        </Reveal>

        <div className="mt-20 grid gap-12 md:grid-cols-[0.32fr_1fr] md:gap-8">
          <Reveal>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">Keahlian & perangkat</p>
            <p className="mt-4 max-w-[14rem] font-display text-3xl italic leading-tight">Perangkat berubah.<br />Rasa ingin tahu tetap.</p>
          </Reveal>
          <div className="space-y-8">
            {about.skillGroups.map((group, index) => (
              <Reveal key={group.category} delay={index * 100} className="grid gap-5 border-t border-ink/15 pt-6 sm:grid-cols-[8rem_1fr]">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-accent">{group.category}</h3>
                <ul className="flex flex-wrap gap-x-6 gap-y-3">
                  {group.items.map((skill) => (
                    <li key={skill} className="text-sm text-muted transition-colors hover:text-ink">{skill}</li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
