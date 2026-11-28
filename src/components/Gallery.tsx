"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gallery, projects, type GalleryItem } from "@/data/portfolio";
import Reveal from "./Reveal";

type Work = GalleryItem & { tags?: string[]; codeUrl?: string };

const works: Work[] = [
  ...projects.map((project) => ({
    title: project.title,
    caption: project.description,
    category: project.category,
    image: "",
    emoji: "",
    color: project.color,
    linkUrl: project.demoUrl,
    tags: project.tags,
    codeUrl: project.githubUrl,
  })),
  ...gallery,
];

function Artwork({ item }: { item: Work }) {
  return item.image ? (
    <Image src={item.image} alt={item.caption} fill sizes="(max-width: 768px) 78vw, 30vw" className="object-cover transition-transform duration-1000 ease-out group-hover:scale-105" />
  ) : (
    <div className="flex h-full flex-col justify-between bg-sage/15 p-6">
      <span className="size-10 rounded-full border border-sage/40" aria-hidden="true" />
      <span className="max-w-[13rem] font-display text-4xl italic leading-[1.05] text-sage">Every frame<br />tells a story.</span>
      <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-sage">Faathin / Visual archive</span>
    </div>
  );
}

export default function Gallery() {
  const [filter, setFilter] = useState("Semua");
  const [selected, setSelected] = useState<Work | null>(null);
  const [flipped, setFlipped] = useState<string | null>(null);
  const [manualPaused, setManualPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const categories = ["Semua", ...new Set(works.map((item) => item.category))];
  const visible = filter === "Semua" ? works : works.filter((item) => item.category === filter);

  useEffect(() => {
    if (!selected) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSelected(null);
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], [tabindex='0']");
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      triggerRef.current?.focus();
    };
  }, [selected]);

  function openWork(item: Work, trigger: HTMLButtonElement) {
    triggerRef.current = trigger;
    setSelected(item);
  }

  return (
    <section id="galeri" className="overflow-hidden bg-paper py-24 md:py-36">
      <div className="section-shell">
        <Reveal className="grid gap-8 border-t border-ink/20 pt-6 md:grid-cols-[0.32fr_1fr]">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">02 / Karya & galeri</p>
          <div>
            <h2 className="display-title text-[clamp(3rem,6.5vw,6.5rem)]">Satu ruang untuk<br /><span className="editorial-word text-accent">semua cerita.</span></h2>
            <p className="mt-7 max-w-md text-sm leading-7 text-muted">Kode, gambar, dan momen yang pernah saya kerjakan—berputar dalam satu arsip yang terus bergerak.</p>
          </div>
        </Reveal>

        <div className="mt-12 flex flex-wrap gap-2" aria-label="Filter karya dan galeri">
          {categories.map((category) => (
            <button key={category} type="button" aria-pressed={filter === category} onClick={() => { setFilter(category); setFlipped(null); }} className={`rounded-full border px-4 py-2 text-[11px] font-bold transition-all duration-500 ${filter === category ? "border-ink bg-ink text-paper" : "border-ink/20 text-muted hover:border-ink hover:text-ink"}`}>
              {category}
            </button>
          ))}
        </div>
      </div>

      <Reveal className="mt-12" delay={120}>
        <div
          className={`gallery-viewport relative py-3 ${manualPaused || hovering || selected ? "is-paused" : ""}`}
          onMouseEnter={() => setHovering(true)}
          onMouseLeave={() => { setHovering(false); setFlipped(null); }}
          onFocusCapture={() => setHovering(true)}
          onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setHovering(false); }}
        >
          <div key={filter} className="gallery-track flex w-max motion-reduce:w-auto motion-reduce:overflow-x-auto motion-reduce:px-5">
            {[0, 1].map((copy) => (
              <div key={copy} className="gallery-set flex shrink-0 gap-5 pr-5" aria-hidden={copy === 1} inert={copy === 1}>
                {visible.map((item) => (
                  <div key={item.title} className="gallery-card h-[25rem] w-[78vw] max-w-[22rem] shrink-0 sm:h-[28rem] md:w-[21rem]">
                    <button
                      type="button"
                      tabIndex={copy === 1 ? -1 : 0}
                      aria-label={`Buka detail ${item.title}`}
                      aria-pressed={flipped === item.title}
                      onClick={(event) => openWork(item, event.currentTarget)}
                      onDoubleClick={() => setFlipped((value) => value === item.title ? null : item.title)}
                      onKeyDown={(event) => {
                        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                          event.preventDefault();
                          setFlipped((value) => value === item.title ? null : item.title);
                        }
                      }}
                      className="group relative block size-full [perspective:1400px]"
                    >
                      <span className={`gallery-card-inner relative block size-full [transform-style:preserve-3d] ${flipped === item.title ? "is-flipped" : ""}`}>
                        <span className="absolute inset-0 block overflow-hidden bg-[#dfdbd1] [backface-visibility:hidden]">
                          <Artwork item={item} />
                          <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-ink/90 via-ink/30 to-transparent px-6 pb-6 pt-24 text-left text-paper">
                            <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-paper/70">{item.category}</span>
                            <span className="mt-2 flex items-end justify-between gap-4">
                              <span className="text-2xl font-semibold tracking-[-0.035em]">{item.title}</span>
                              <span className="mb-1 text-lg" aria-hidden="true">↗</span>
                            </span>
                          </span>
                          <span className="absolute right-4 top-4 hidden rounded-full border border-paper/40 bg-ink/15 px-3 py-1.5 text-[8px] font-bold uppercase tracking-[0.14em] text-paper backdrop-blur-md md:block">Hover untuk membalik</span>
                        </span>
                        <span className="absolute inset-0 flex flex-col justify-between bg-ink p-7 text-left text-paper [backface-visibility:hidden] [transform:rotateY(180deg)]">
                          <span>
                            <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-[#d9a189]">{item.category} / Detail</span>
                            <span className="mt-6 block font-display text-5xl italic leading-none">{item.title}</span>
                          </span>
                          <span>
                            <span className="block text-sm leading-7 text-paper/65">{item.caption}</span>
                            {item.tags && <span className="mt-5 block text-[9px] font-bold uppercase tracking-[0.13em] text-paper/45">{item.tags.join(" · ")}</span>}
                          </span>
                          <span className="flex items-center justify-between border-t border-paper/20 pt-5 text-xs font-bold">
                            Buka detail <span className="flex size-9 items-center justify-center rounded-full border border-paper/30 text-lg" aria-hidden="true">↗</span>
                          </span>
                        </span>
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-paper to-transparent md:w-24" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-paper to-transparent md:w-24" />
        </div>
        <div className="section-shell mt-7 flex items-center justify-between gap-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"><span className="hidden md:inline">Hover untuk membalik · </span>Klik untuk melihat detail</p>
          <button type="button" aria-pressed={manualPaused} onClick={() => setManualPaused((value) => !value)} className="flex min-h-11 shrink-0 items-center gap-2 border-b border-ink/25 text-[10px] font-bold uppercase tracking-[0.1em]">
            <span aria-hidden="true">{manualPaused ? "▶" : "Ⅱ"}</span>{manualPaused ? "Putar" : "Jeda"}
          </button>
        </div>
      </Reveal>

      {selected && (
        <div ref={dialogRef} className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/90 p-4 backdrop-blur-xl sm:p-10" role="dialog" aria-modal="true" aria-labelledby="gallery-dialog-title" onClick={() => setSelected(null)}>
          <button ref={closeButton} type="button" onClick={() => setSelected(null)} aria-label="Tutup galeri" className="fixed right-5 top-5 z-10 flex size-11 items-center justify-center rounded-full border border-paper/30 text-2xl text-paper transition-colors hover:bg-paper hover:text-ink">×</button>
          <div className="gallery-dialog w-full max-w-4xl bg-paper" onClick={(event) => event.stopPropagation()}>
            {selected.image ? (
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#dfdbd1]"><Image src={selected.image} alt={selected.caption} fill sizes="90vw" className="object-contain" /></div>
            ) : (
              <div className="flex aspect-[16/8] items-center justify-center bg-sage/15 p-8 text-center font-display text-5xl italic text-sage sm:text-7xl">Every frame<br />tells a story.</div>
            )}
            <div className="p-6 sm:p-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">{selected.category}</p>
              <h3 id="gallery-dialog-title" className="mt-2 text-3xl font-medium tracking-[-0.04em] sm:text-4xl">{selected.title}</h3>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">{selected.caption}</p>
              {(selected.linkUrl || selected.codeUrl) && (
                <div className="mt-7 flex flex-wrap gap-6 border-t border-ink/15 pt-5 text-xs font-bold">
                  {selected.linkUrl && <a href={selected.linkUrl} target="_blank" rel="noopener noreferrer" className="border-b border-ink pb-1">Buka karya ↗</a>}
                  {selected.codeUrl && <a href={selected.codeUrl} target="_blank" rel="noopener noreferrer" className="border-b border-ink pb-1">Lihat kode ↗</a>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
