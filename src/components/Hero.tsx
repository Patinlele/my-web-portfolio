import Image from "next/image";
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
  return (
    <section id="beranda" className="relative flex min-h-svh flex-col overflow-hidden bg-paper pt-[4.75rem]">
      <div className="section-shell grid flex-1 items-center gap-10 py-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:py-16">
        <div className="relative z-10 animate-enter">
          <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted sm:text-xs">
            <span className="size-2 rounded-full bg-sage" />
            Multimedia & Developer
          </div>

          <h1 className="display-title mt-7 text-[clamp(3.4rem,6.5vw,6.75rem)]">
            Membangun ide,
            <span className="mt-2 block text-accent">
              <span className="editorial-word">menangkap</span> cerita.
            </span>
          </h1>

          <p className="mt-8 max-w-[36rem] text-sm leading-7 text-muted sm:text-base sm:leading-8">
            {profile.tagline}. Dari baris kode hingga gambar bergerak, saya membuat karya digital yang terasa personal.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-6">
            <a href="#galeri" className="group flex items-center gap-4 rounded-full bg-ink py-2 pl-6 pr-2 text-sm font-bold text-paper transition-transform hover:-translate-y-1">
              Lihat karya
              <span className="flex size-10 items-center justify-center rounded-full bg-accent text-paper transition-transform group-hover:rotate-12">
                <ArrowDown />
              </span>
            </a>
            <a href={`mailto:${profile.email}`} className="border-b border-ink/30 pb-1 text-sm font-semibold transition-colors hover:border-accent hover:text-accent">
              Ayo ngobrol
            </a>
          </div>

          <div className="mt-10 flex items-center gap-5 border-t border-ink/15 pt-6">
            {Object.entries(socialIconMap).filter(([key]) => key !== "email").map(([key, { label, url, Icon }]) => url && (
              <a key={key} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="text-muted transition-colors hover:text-accent">
                <Icon className="size-[1.15rem]" />
              </a>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[33rem] animate-enter lg:mx-0" style={{ animationDelay: "180ms" }}>
          <div className="absolute -left-5 -top-5 size-28 rounded-full bg-accent sm:-left-8 sm:-top-8 sm:size-36" aria-hidden="true" />
          <div className="relative ml-4 aspect-[4/4.8] overflow-hidden rounded-t-[10rem] bg-[#c4cbd0] sm:ml-8 lg:rounded-t-[14rem]">
            <Image
              src={profile.photo}
              alt={`${profile.name}, ${profile.role}`}
              fill
              priority
              sizes="(max-width: 1024px) 90vw, 42vw"
              className="object-cover object-[48%_center] transition-transform duration-700 hover:scale-[1.025]"
            />
            <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-ink/20 to-transparent" aria-hidden="true" />
          </div>
          <div className="absolute bottom-7 left-0 max-w-[12rem] bg-paper p-4 shadow-[0_12px_40px_rgba(32,33,29,0.08)] sm:p-5">
            <p className="font-display text-2xl italic leading-none">Based in</p>
            <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{profile.location}</p>
          </div>
          <p className="absolute -right-8 top-1/2 hidden -rotate-90 text-[9px] font-bold uppercase tracking-[0.28em] text-muted xl:block">
            Portfolio / 2026
          </p>
        </div>
      </div>

      <div className="section-shell flex items-center justify-between border-t border-ink/15 py-5 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
        <span>{profile.name}</span>
        <a href="#tentang" className="flex items-center gap-3 transition-colors hover:text-ink">
          Scroll untuk mengenal <ArrowDown />
        </a>
      </div>
    </section>
  );
}
