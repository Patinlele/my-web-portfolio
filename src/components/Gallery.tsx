"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { gallery, projects, type GalleryItem } from "@/data/portfolio";
import Reveal from "./Reveal";

type Work = GalleryItem & { tags?: string[]; codeUrl?: string };

const works: Work[] = [
  ...projects.map((project) => ({
    title: project.title, caption: project.description, category: project.category,
    image: "", emoji: "", color: project.color, linkUrl: project.demoUrl,
    tags: project.tags, codeUrl: project.githubUrl,
  })),
  ...gallery,
];

const shapes = [
  "h-[24rem] w-[18rem] sm:h-[27rem] sm:w-[21rem]",
  "h-[19rem] w-[25rem] self-end sm:h-[22rem] sm:w-[29rem]",
  "h-[27rem] w-[20rem] sm:h-[31rem] sm:w-[23rem]",
  "h-[21rem] w-[22rem] self-center sm:h-[24rem] sm:w-[26rem]",
  "h-[23rem] w-[18rem] self-end sm:h-[26rem] sm:w-[20rem]",
];

function Artwork({ item, index }: { item: Work; index: number }) {
  return item.image ? (
    <Image src={item.image} alt={item.caption} fill draggable={false} sizes="(max-width: 768px) 80vw, 32vw" className="object-cover transition-transform duration-1000 ease-out group-hover:scale-105" />
  ) : (
    <div className={`gallery-placeholder placeholder-${index % 5} flex h-full flex-col justify-between p-7`}>
      <span className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.16em] text-ink/55">
        <span className="block h-px w-8 bg-current" /> {item.category}
      </span>
      <span className="max-w-[17rem] font-display text-4xl font-bold leading-[1.03] tracking-[-0.055em] text-ink/80">
        {item.category === "Web" ? <>Built with<br />purpose.</> : <>Every frame<br />tells a story.</>}
      </span>
      <span className="text-[10px] font-semibold tracking-[0.08em] text-ink/50">Faathin — selected work</span>
    </div>
  );
}

export default function Gallery() {
  const [filter, setFilter] = useState("Semua");
  const [selected, setSelected] = useState<Work | null>(null);
  const [flipped, setFlipped] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dragRef = useRef({ startX: 0, startScroll: 0, lastX: 0, lastTime: 0, velocity: 0, moved: false });
  const frameRef = useRef(0);
  const categories = ["Semua", ...new Set(works.map((item) => item.category))];
  const visible = filter === "Semua" ? works : works.filter((item) => item.category === filter);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  function resetScroll() {
    viewportRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    cancelAnimationFrame(frameRef.current);
    const element = viewportRef.current;
    if (!element) return;
    dragRef.current = { startX: event.clientX, startScroll: element.scrollLeft, lastX: event.clientX, lastTime: performance.now(), velocity: 0, moved: false };
    try {
      element.setPointerCapture(event.pointerId);
    } catch {
      return;
    }
    setDragging(true);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const element = viewportRef.current;
    if (!element?.hasPointerCapture(event.pointerId)) return;
    const drag = dragRef.current;
    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 6) drag.moved = true;
    const now = performance.now();
    drag.velocity = (event.clientX - drag.lastX) / Math.max(1, now - drag.lastTime) * 16;
    drag.lastX = event.clientX;
    drag.lastTime = now;
    element.scrollLeft = drag.startScroll - delta;
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const element = viewportRef.current;
    if (!element?.hasPointerCapture(event.pointerId)) return;
    element.releasePointerCapture(event.pointerId);
    setDragging(false);
    let velocity = -dragRef.current.velocity * 1.5;
    function glide() {
      if (!element || Math.abs(velocity) < 0.2) return;
      element.scrollLeft += velocity;
      velocity *= 0.94;
      frameRef.current = requestAnimationFrame(glide);
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) glide();
  }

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
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      triggerRef.current?.focus();
    };
  }, [selected]);

  function openWork(item: Work, trigger: HTMLButtonElement) {
    if (dragRef.current.moved) { dragRef.current.moved = false; return; }
    triggerRef.current = trigger;
    setSelected(item);
  }

  return (
    <section id="galeri" className="overflow-hidden bg-surface py-24 md:py-36">
      <div className="section-shell">
        <Reveal className="grid gap-8 border-t border-ink/20 pt-6 md:grid-cols-[0.32fr_1fr]">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">02 / Karya & galeri</p>
          <div>
            <h2 className="display-title text-[clamp(3.4rem,6.5vw,6.5rem)]">Satu ruang untuk<br /><span className="editorial-word text-accent">semua cerita.</span></h2>
            <p className="mt-7 max-w-lg text-base leading-8 text-muted">Kode, gambar, dan momen yang pernah saya kerjakan. Tarik untuk menjelajah, arahkan kursor untuk membalik, lalu klik untuk melihat cerita lengkapnya.</p>
          </div>
        </Reveal>
        <div className="mt-12 flex flex-wrap gap-2" aria-label="Filter karya dan galeri">
          {categories.map((category) => (
            <button key={category} type="button" aria-pressed={filter === category} onClick={() => { setFilter(category); setFlipped(null); resetScroll(); }} className={`rounded-full px-5 py-2.5 text-xs font-semibold transition-all duration-500 ${filter === category ? "bg-accent text-white" : "glass text-muted hover:text-ink"}`}>
              {category}
            </button>
          ))}
        </div>
      </div>

      <Reveal className="mt-12" delay={120}>
        <div
          ref={viewportRef}
          className={`gallery-drag no-scrollbar overflow-x-auto overflow-y-hidden px-[max(1.25rem,calc((100vw-76rem)/2))] py-6 ${dragging ? "is-dragging" : ""}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onMouseLeave={() => setFlipped(null)}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              viewportRef.current?.scrollBy({ left: event.key === "ArrowRight" ? 320 : -320, behavior: "smooth" });
            }
          }}
          tabIndex={0}
          role="region"
          aria-label="Galeri karya. Geser atau gunakan panah kiri dan kanan untuk menjelajah."
        >
          <div key={filter} className="gallery-track flex h-[35rem] w-max items-start gap-6 pr-[20vw]">
            {visible.map((item, index) => (
              <div key={item.title} className={`gallery-card relative shrink-0 ${shapes[index % shapes.length]}`} style={{ marginTop: `${[0, 70, 25, 110, 45][index % 5]}px` }}>
                <button
                  type="button"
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
                    <span className="absolute inset-0 block overflow-hidden rounded-[24px] border border-ink/8 bg-paper shadow-[0_12px_30px_rgba(0,0,0,0.06)] [backface-visibility:hidden]">
                      <Artwork item={item} index={index} />
                      <span className="absolute inset-x-0 bottom-0 block bg-ink/75 px-6 py-5 text-left text-white backdrop-blur-xl">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">{item.category}</span>
                        <span className="mt-1.5 flex items-end justify-between gap-4">
                          <span className="text-2xl font-bold tracking-[-0.035em]">{item.title}</span>
                          <span className="mb-1 text-lg" aria-hidden="true">↗</span>
                        </span>
                      </span>
                    </span>
                    <span className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[24px] border border-ink/10 bg-paper p-7 text-left text-ink [backface-visibility:hidden] [transform:rotateY(180deg)]">
                      <span>
                        <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-accent">{item.category} / Detail</span>
                        <span className="mt-6 block font-display text-4xl font-bold leading-[1.05] tracking-[-0.05em]">{item.title}</span>
                      </span>
                      <span>
                        <span className="block text-sm leading-7 text-muted">{item.caption}</span>
                        {item.tags && <span className="mt-5 block text-[10px] font-semibold text-muted">{item.tags.join(" · ")}</span>}
                      </span>
                      <span className="flex items-center justify-between border-t border-ink/10 pt-5 text-sm font-semibold text-accent">
                        Buka detail <span className="flex size-9 items-center justify-center rounded-full bg-accent text-lg text-white" aria-hidden="true">↗</span>
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="section-shell mt-4 flex items-center justify-between gap-5">
          <p className="text-xs font-semibold text-muted"><span className="hidden md:inline">Drag untuk menjelajah · </span>Klik untuk detail</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => viewportRef.current?.scrollBy({ left: -360, behavior: "smooth" })} className="glass flex size-11 items-center justify-center rounded-full text-lg" aria-label="Geser galeri ke kiri">←</button>
            <button type="button" onClick={() => viewportRef.current?.scrollBy({ left: 360, behavior: "smooth" })} className="glass flex size-11 items-center justify-center rounded-full text-lg" aria-label="Geser galeri ke kanan">→</button>
          </div>
        </div>
      </Reveal>

      {selected && (
        <div ref={dialogRef} className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-xl sm:p-10" role="dialog" aria-modal="true" aria-labelledby="gallery-dialog-title" onClick={() => setSelected(null)}>
          <button ref={closeButton} type="button" onClick={() => setSelected(null)} aria-label="Tutup galeri" className="fixed right-5 top-5 z-10 flex size-11 items-center justify-center rounded-full border border-white/30 text-2xl text-white transition-colors hover:bg-white hover:text-black">×</button>
          <div className="gallery-dialog glass w-full max-w-4xl overflow-hidden rounded-[32px] bg-surface/90" onClick={(event) => event.stopPropagation()}>
            {selected.image ? (
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-paper"><Image src={selected.image} alt={selected.caption} fill sizes="90vw" className="object-contain" /></div>
            ) : (
              <div className="gallery-placeholder flex aspect-[16/8] items-center justify-center p-8 text-center font-display text-5xl font-bold tracking-[-0.06em] text-ink/75 sm:text-7xl">Every frame<br />tells a story.</div>
            )}
            <div className="p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">{selected.category}</p>
              <h3 id="gallery-dialog-title" className="mt-2 text-3xl font-bold tracking-[-0.04em] sm:text-4xl">{selected.title}</h3>
              <p className="mt-4 max-w-2xl text-base leading-8 text-muted">{selected.caption}</p>
              {(selected.linkUrl || selected.codeUrl) && (
                <div className="mt-7 flex flex-wrap gap-6 border-t border-ink/15 pt-5 text-sm font-bold">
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
