"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gallery, type GalleryItem } from "@/data/portfolio";
import Reveal from "./Reveal";

export default function Gallery() {
  const [filter, setFilter] = useState("Semua");
  const [selected, setSelected] = useState<GalleryItem | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const categories = ["Semua", ...new Set(gallery.map((item) => item.category))];
  const visible = filter === "Semua" ? gallery : gallery.filter((item) => item.category === filter);

  useEffect(() => {
    if (!selected) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selected]);

  return (
    <section id="galeri" className="bg-paper py-24 md:py-36">
      <div className="section-shell">
        <Reveal className="grid gap-8 border-t border-ink/20 pt-6 md:grid-cols-[0.32fr_1fr]">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">03 / Catatan visual</p>
          <div>
            <h2 className="display-title text-[clamp(3rem,6.5vw,6.5rem)]">Momen dalam<br /><span className="editorial-word text-accent">sebuah bingkai.</span></h2>
            <p className="mt-7 max-w-md text-sm leading-7 text-muted">Dokumentasi perjalanan, produksi, dan hal-hal kecil yang layak untuk diingat.</p>
          </div>
        </Reveal>

        <div className="mt-12 flex flex-wrap gap-2" aria-label="Filter galeri">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={filter === category}
              onClick={() => setFilter(category)}
              className={`rounded-full border px-4 py-2 text-[11px] font-bold transition-colors ${filter === category ? "border-ink bg-ink text-paper" : "border-ink/20 text-muted hover:border-ink hover:text-ink"}`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="mt-8 grid auto-rows-[17rem] gap-4 sm:grid-cols-2 md:auto-rows-[19rem] lg:grid-cols-12">
          {visible.map((item, index) => (
            <button
              key={item.title}
              type="button"
              onClick={() => setSelected(item)}
              aria-label={`Lihat ${item.title}`}
              className={`group relative overflow-hidden bg-[#dfdbd1] text-left ${index % 5 === 0 || index % 5 === 3 ? "lg:col-span-7" : "lg:col-span-5"}`}
            >
              {item.image ? (
                <Image src={item.image} alt={item.caption} fill sizes="(max-width: 640px) 100vw, 58vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
              ) : (
                <div className="flex h-full flex-col justify-between bg-sage/15 p-6 text-ink">
                  <span className="font-display text-6xl italic text-sage/50" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <span className="max-w-xs font-display text-4xl italic leading-tight text-sage">Visual story,<br />coming soon.</span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/40 to-transparent px-5 pb-5 pt-20 text-paper">
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-paper/70">{item.category}</p>
                <div className="mt-1 flex items-end justify-between gap-4">
                  <h3 className="text-xl font-semibold tracking-tight">{item.title}</h3>
                  <span className="text-lg transition-transform group-hover:rotate-45" aria-hidden="true">↗</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4 backdrop-blur-md sm:p-10" role="dialog" aria-modal="true" aria-labelledby="gallery-dialog-title" onClick={() => setSelected(null)}>
          <button ref={closeButton} type="button" onClick={() => setSelected(null)} aria-label="Tutup galeri" className="absolute right-5 top-5 flex size-11 items-center justify-center rounded-full border border-paper/30 text-2xl text-paper hover:bg-paper hover:text-ink">×</button>
          <div className="w-full max-w-4xl animate-enter bg-paper" onClick={(event) => event.stopPropagation()}>
            {selected.image ? (
              <div className="relative aspect-[16/10] w-full">
                <Image src={selected.image} alt={selected.caption} fill sizes="90vw" className="object-contain" />
              </div>
            ) : (
              <div className="flex aspect-[16/10] items-center justify-center bg-sage/15 p-8 text-center font-display text-5xl italic text-sage sm:text-7xl">Ruang untuk<br />karya berikutnya.</div>
            )}
            <div className="flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">{selected.category}</p>
                <h3 id="gallery-dialog-title" className="mt-2 text-3xl font-medium tracking-tight">{selected.title}</h3>
                <p className="mt-2 text-sm text-muted">{selected.caption}</p>
              </div>
              {selected.linkUrl && <a href={selected.linkUrl} target="_blank" rel="noopener noreferrer" className="border-b border-ink pb-1 text-xs font-bold">Buka karya ↗</a>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
