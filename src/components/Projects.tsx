import { projects } from "@/data/portfolio";
import Reveal from "./Reveal";

export default function Projects() {
  return (
    <section id="karya" className="bg-ink py-24 text-paper md:py-36">
      <div className="section-shell">
        <Reveal className="grid gap-8 md:grid-cols-[0.32fr_1fr]">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-paper/50">02 / Pilihan karya</p>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="display-title text-[clamp(3rem,6vw,6rem)]">Yang saya<br /><span className="editorial-word text-[#d9a189]">kerjakan.</span></h2>
            <p className="max-w-xs text-sm leading-7 text-paper/55">Eksplorasi lintas medium, dari pengembangan web hingga produksi visual.</p>
          </div>
        </Reveal>

        <div className="mt-16 border-t border-paper/20">
          {projects.map((project, index) => (
            <Reveal key={project.title} delay={index * 60}>
              <article className="group grid gap-5 border-b border-paper/20 py-8 transition-colors hover:bg-paper/[0.035] md:grid-cols-[0.32fr_0.65fr_1fr_auto] md:items-center md:gap-8 md:py-10">
                <div className="flex items-center gap-5 md:block">
                  <span className="font-display text-3xl italic text-paper/35">0{index + 1}</span>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d9a189] md:mt-3">{project.category}</p>
                </div>
                <h3 className="text-3xl font-medium tracking-[-0.045em] transition-transform duration-300 group-hover:translate-x-2 md:text-4xl">{project.title}</h3>
                <div>
                  <p className="max-w-md text-sm leading-7 text-paper/55">{project.description}</p>
                  <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/40">{project.tags.join(" · ")}</p>
                  {(project.githubUrl || project.demoUrl) && (
                    <div className="mt-4 flex gap-5 text-xs font-bold text-[#d9a189]">
                      {project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">Lihat kode ↗</a>}
                      {project.demoUrl && <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">Buka demo ↗</a>}
                    </div>
                  )}
                </div>
                <span className="hidden size-12 items-center justify-center rounded-full border border-paper/25 text-xl transition-all group-hover:rotate-45 group-hover:border-[#d9a189] group-hover:text-[#d9a189] lg:flex" aria-hidden="true">↗</span>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
