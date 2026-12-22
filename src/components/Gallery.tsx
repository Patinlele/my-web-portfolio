"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { gallery, projects } from "@/data/portfolio";
import { useSite } from "./SiteProvider";
import FrostOverlay from "./FrostOverlay";
import { MagneticButton, MagneticLink } from "./MagneticPill";
import { playClose, playExpand, playScrollTick, playThrow, playWoosh } from "@/lib/sfx";

const baseMeta = [
  ...projects.map((p) => ({
    image: "",
    color: p.color,
    linkUrl: p.demoUrl,
    tags: p.tags,
  })),
  ...gallery.slice(0, 4).map((g) => ({
    image: g.image,
    color: g.color,
    linkUrl: g.linkUrl,
    tags: [] as string[],
  })),
];

const cardPalettes: Record<string, string> = {
  indigo: "linear-gradient(145deg, #1b1f3b 0%, #2c3566 55%, #121426 100%)",
  rose: "linear-gradient(145deg, #2d141c 0%, #5c2233 55%, #170a0e 100%)",
  cyan: "linear-gradient(145deg, #0d2633 0%, #174b61 55%, #09171f 100%)",
  amber: "linear-gradient(145deg, #2e2010 0%, #61431e 55%, #171007 100%)",
  emerald: "linear-gradient(145deg, #0e291f 0%, #1b543f 55%, #081712 100%)",
  violet: "linear-gradient(145deg, #221638 0%, #432b70 55%, #110b1c 100%)",
};

type ExpandState = {
  workIndex: number;
  renderIndex: number;
  phase: "opening" | "open" | "closing";
  style: CSSProperties;
};

export default function Gallery() {
  const { t, frosted, setContactOpen, setScrollLocked } = useSite();
  const [expanded, setExpanded] = useState<ExpandState | null>(null);
  const [dragging, setDragging] = useState(false);

  const shelfRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const loopWidthRef = useRef(0);
  const dragRef = useRef({ startX: 0, startScroll: 0, lastX: 0, lastTime: 0, velocity: 0, moved: false });
  const frameRef = useRef(0);
  const timerRef = useRef(0);

  const works = useMemo(
    () =>
      t.gallery.items.map((item, i) => ({
        ...item,
        ...(baseMeta[i] ?? { image: "", color: "indigo", linkUrl: "", tags: [] }),
      })),
    [t.gallery.items]
  );

  // Triple-copy array for seamless infinite loop in both directions
  const loopedWorks = useMemo(
    () => [
      ...works.map((w, i) => ({ work: w, workIndex: i, copy: 0 })),
      ...works.map((w, i) => ({ work: w, workIndex: i, copy: 1 })),
      ...works.map((w, i) => ({ work: w, workIndex: i, copy: 2 })),
    ],
    [works]
  );

  const selected = expanded !== null ? works[expanded.workIndex] ?? null : null;

  useEffect(() => {
    return () => {
      cancelAnimationFrame(frameRef.current);
      window.clearTimeout(timerRef.current);
    };
  }, []);

  // Measure one cycle width & center the first card of the middle copy on mount
  useEffect(() => {
    const shelf = shelfRef.current;
    if (!shelf) return;

    function syncLoopMetrics(recenter: boolean) {
      if (!shelf) return;
      const firstOfCopy0 = cardRefs.current[0];
      const firstOfCopy1 = cardRefs.current[works.length];
      if (!firstOfCopy0 || !firstOfCopy1) return;

      const cycleWidth = firstOfCopy1.offsetLeft - firstOfCopy0.offsetLeft;
      if (cycleWidth <= 0) return;
      loopWidthRef.current = cycleWidth;

      if (recenter) {
        // Center the middle copy's first card symmetrically in the viewport
        const cardW = firstOfCopy1.offsetWidth;
        const targetLeft = firstOfCopy1.offsetLeft - (shelf.clientWidth - cardW) / 2;
        shelf.scrollLeft = Math.max(0, targetLeft);
      }
    }

    syncLoopMetrics(true);
    const onResize = () => syncLoopMetrics(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [works.length]);

  // Seamless infinite wrap + unified single-track velocity bending
  useEffect(() => {
    const shelf = shelfRef.current;
    const track = trackRef.current;
    if (!shelf || !track) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let lastScroll = shelf.scrollLeft;
    let lastNotch = Math.floor(shelf.scrollLeft / 460);
    let smoothVel = 0;

    function wrapInfinite() {
      if (!shelf) return false;
      const cycle = loopWidthRef.current;
      if (cycle <= 0) return false;
      if (shelf.scrollLeft < cycle * 0.45) {
        shelf.scrollLeft += cycle;
        dragRef.current.startScroll += cycle;
        lastScroll += cycle;
        lastNotch = Math.floor(shelf.scrollLeft / 460);
        return true;
      }
      if (shelf.scrollLeft > cycle * 1.55) {
        shelf.scrollLeft -= cycle;
        dragRef.current.startScroll -= cycle;
        lastScroll -= cycle;
        lastNotch = Math.floor(shelf.scrollLeft / 460);
        return true;
      }
      return false;
    }

    function tick() {
      if (!shelf || !track) return;
      wrapInfinite();

      const currentScroll = shelf.scrollLeft;
      const rawVel = currentScroll - lastScroll;
      lastScroll = currentScroll;

      // Apple picker wheel detent tick as each card slides past
      const notch = Math.floor(currentScroll / 460);
      if (notch !== lastNotch) {
        lastNotch = notch;
        playScrollTick(Math.abs(rawVel));
      }

      if (reducedMotion) {
        rafId = 0;
        return;
      }

      smoothVel += (rawVel - smoothVel) * 0.24;
      const clamped = Math.max(-40, Math.min(40, smoothVel));
      const skew = (-clamped * 0.14).toFixed(2);
      const scale = (1 - Math.abs(clamped) * 0.001).toFixed(4);

      const isMoving = Math.abs(smoothVel) > 0.08;
      track.style.transform = isMoving ? `skewX(${skew}deg) scale(${scale})` : "";

      if (isMoving || Math.abs(rawVel) > 0.08) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    }

    function onScroll() {
      wrapInfinite();
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    shelf.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      shelf.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  function getTargetModalRect(): CSSProperties {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(920, vw - 32);
    const h = Math.min(vh - 48, 720);
    return {
      top: `${Math.max(24, (vh - h) / 2)}px`,
      left: `${(vw - w) / 2}px`,
      width: `${w}px`,
      height: `${h}px`,
      borderRadius: "20px",
    };
  }

  function openCard(renderIndex: number, workIndex: number) {
    const card = cardRefs.current[renderIndex];
    if (!card) return;
    window.clearTimeout(timerRef.current);

    const rect = card.getBoundingClientRect();
    playExpand();
    setScrollLocked(true);

    setExpanded({
      workIndex,
      renderIndex,
      phase: "opening",
      style: {
        position: "fixed",
        top: `${rect.top}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        borderRadius: "16px",
        transition: "none",
      },
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setExpanded((prev) =>
          prev
            ? {
                ...prev,
                phase: "open",
                style: {
                  position: "fixed",
                  ...getTargetModalRect(),
                  transition:
                    "top 0.56s cubic-bezier(0.19, 1, 0.22, 1), left 0.56s cubic-bezier(0.19, 1, 0.22, 1), width 0.56s cubic-bezier(0.19, 1, 0.22, 1), height 0.56s cubic-bezier(0.19, 1, 0.22, 1), border-radius 0.56s cubic-bezier(0.19, 1, 0.22, 1)",
                },
              }
            : null
        );
      });
    });
  }

  const closeCard = useCallback(() => {
    setExpanded((prev) => {
      if (!prev || prev.phase === "closing") return prev;
      const card = cardRefs.current[prev.renderIndex];
      if (!card) {
        setScrollLocked(false);
        return null;
      }
      const rect = card.getBoundingClientRect();
      playClose();
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setExpanded(null);
        setScrollLocked(false);
      }, 480);

      return {
        ...prev,
        phase: "closing",
        style: {
          position: "fixed",
          top: `${rect.top}px`,
          left: `${rect.left}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          borderRadius: "16px",
          transition:
            "top 0.46s cubic-bezier(0.19, 1, 0.22, 1), left 0.46s cubic-bezier(0.19, 1, 0.22, 1), width 0.46s cubic-bezier(0.19, 1, 0.22, 1), height 0.46s cubic-bezier(0.19, 1, 0.22, 1), border-radius 0.46s cubic-bezier(0.19, 1, 0.22, 1)",
        },
      };
    });
  }, [setScrollLocked]);

  useEffect(() => {
    if (!expanded) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeCard();
      else if (e.key === "ArrowRight") {
        setExpanded((p) => (p ? { ...p, workIndex: (p.workIndex + 1) % works.length } : null));
      } else if (e.key === "ArrowLeft") {
        setExpanded((p) => (p ? { ...p, workIndex: (p.workIndex - 1 + works.length) % works.length } : null));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded, closeCard, works.length]);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    cancelAnimationFrame(frameRef.current);
    const el = shelfRef.current;
    if (!el) return;
    dragRef.current = {
      startX: event.clientX,
      startScroll: el.scrollLeft,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocity: 0,
      moved: false,
    };
    try {
      el.setPointerCapture(event.pointerId);
    } catch {
      return;
    }
    setDragging(true);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const el = shelfRef.current;
    if (!el?.hasPointerCapture(event.pointerId)) return;
    const d = dragRef.current;
    const delta = event.clientX - d.startX;
    if (Math.abs(delta) > 6) d.moved = true;
    const now = performance.now();
    d.velocity = ((event.clientX - d.lastX) / Math.max(1, now - d.lastTime)) * 16;
    d.lastX = event.clientX;
    d.lastTime = now;
    el.scrollLeft = d.startScroll - delta;
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const el = shelfRef.current;
    if (!el?.hasPointerCapture(event.pointerId)) return;
    el.releasePointerCapture(event.pointerId);
    setDragging(false);
    let vel = -dragRef.current.velocity * 1.45;
    if (Math.abs(vel) > 8) playThrow(Math.abs(vel));
    function glide() {
      if (!el || Math.abs(vel) < 0.25) return;
      el.scrollLeft += vel;
      vel *= 0.94;
      frameRef.current = requestAnimationFrame(glide);
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) glide();
  }

  return (
    <section id="karya" className="pb-24 pt-6 md:pb-32">
      <div
        ref={shelfRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`no-scrollbar overflow-x-auto pb-6 pt-4 ${dragging ? "cursor-grabbing select-none" : "cursor-grab"}`}
      >
        <div ref={trackRef} className="flex w-max gap-5 px-5 will-change-transform">
          {loopedWorks.map(({ work: item, workIndex, copy }, renderIdx) => (
            <button
              key={`${copy}-${workIndex}-${item.title}`}
              ref={(el) => {
                cardRefs.current[renderIdx] = el;
              }}
              type="button"
              data-frosted={frosted}
              onClick={() => {
                if (dragRef.current.moved) return;
                openCard(renderIdx, workIndex);
              }}
              className={`case-card group relative aspect-[3/4] w-[min(900px,86vw)] shrink-0 cursor-pointer overflow-hidden rounded-[16px] bg-surface text-left sm:aspect-[3/2] ${
                expanded && expanded.renderIndex === renderIdx && expanded.phase !== "closing"
                  ? "opacity-0"
                  : "opacity-100"
              }`}
            >
              <div className="case-card__media absolute inset-0">
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.caption}
                    fill
                    draggable={false}
                    sizes="(max-width: 768px) 86vw, 900px"
                    className="object-cover"
                  />
                ) : (
                  <div
                    className="flex h-full w-full items-center justify-center p-8 text-center sm:p-14"
                    style={{ background: cardPalettes[item.color] ?? cardPalettes.indigo }}
                  >
                    <span className="max-w-xl text-[clamp(1.65rem,2.8vw,2.65rem)] font-normal leading-[1.18] tracking-[-0.025em] text-white/90">
                      {item.caption}
                    </span>
                  </div>
                )}
              </div>

              <FrostOverlay />

              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-6 sm:p-8"
                style={{ background: "linear-gradient(rgba(0,0,0,0) 0%, rgba(0,0,0,0.62) 100%)" }}
              >
                <h2 className="text-[1.2rem] font-medium leading-tight tracking-[-0.015em] text-white">
                  {item.title}
                </h2>
                <p className="mt-1 text-[0.913rem] text-white/75">{item.category}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="site-container mt-4 flex items-center justify-end gap-2.5">
        <button
          type="button"
          data-no-sfx
          onClick={() => {
            playWoosh(20);
            shelfRef.current?.scrollBy({ left: -680, behavior: "smooth" });
          }}
          aria-label={t.gallery.prev}
          className="shelf-btn"
        >
          ←
        </button>
        <button
          type="button"
          data-no-sfx
          onClick={() => {
            playWoosh(20);
            shelfRef.current?.scrollBy({ left: 680, behavior: "smooth" });
          }}
          aria-label={t.gallery.next}
          className="shelf-btn"
        >
          →
        </button>
      </div>

      {expanded && selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-detail-title"
          className="fixed inset-0 z-50"
        >
          <div
            onClick={closeCard}
            className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-400 ${
              expanded.phase === "open" ? "opacity-100" : "opacity-0"
            }`}
          />

          <div
            style={expanded.style}
            className="flex flex-col overflow-hidden border border-line bg-bg text-fg shadow-2xl"
          >
            <div
              className="relative flex min-h-[44%] flex-1 flex-col justify-between p-6 text-white sm:p-10"
              style={{ background: cardPalettes[selected.color] ?? cardPalettes.indigo }}
            >
              {selected.image && (
                <Image
                  src={selected.image}
                  alt={selected.caption}
                  fill
                  sizes="920px"
                  className="object-cover"
                />
              )}

              <div className="relative z-10 flex items-center justify-between">
                <span className="rounded-full border border-white/25 bg-black/30 px-3.5 py-1 text-xs font-medium text-white/85 backdrop-blur-md">
                  {selected.category}
                </span>
                <button
                  type="button"
                  onClick={closeCard}
                  aria-label={t.gallery.close}
                  className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/30 text-lg text-white backdrop-blur-md transition-colors hover:bg-white hover:text-black"
                >
                  ×
                </button>
              </div>

              <div className="relative z-10 mt-auto pt-8">
                <h3 id="case-detail-title" className="text-3xl font-normal tracking-[-0.025em] sm:text-4xl">
                  {selected.title}
                </h3>
              </div>
            </div>

            <div
              className={`flex flex-col justify-between overflow-y-auto p-6 transition-opacity duration-400 sm:p-8 ${
                expanded.phase === "open" ? "opacity-100 delay-150" : "opacity-0"
              }`}
            >
              <div>
                <p className="text-base leading-relaxed text-muted">{selected.caption}</p>
                {selected.tags && selected.tags.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {selected.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-line px-3 py-1 text-xs font-medium text-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                <div className="flex flex-wrap items-center gap-3">
                  {selected.linkUrl && (
                    <MagneticLink href={selected.linkUrl} target="_blank" rel="noopener noreferrer">
                      {t.gallery.openWork}
                    </MagneticLink>
                  )}
                  <MagneticButton
                    onClick={() => {
                      closeCard();
                      setContactOpen(true);
                    }}
                  >
                    {t.gallery.discuss}
                  </MagneticButton>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpanded((p) => (p ? { ...p, workIndex: (p.workIndex - 1 + works.length) % works.length } : null))
                    }
                    aria-label={t.gallery.prev}
                    className="shelf-btn"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setExpanded((p) => (p ? { ...p, workIndex: (p.workIndex + 1) % works.length } : null))
                    }
                    aria-label={t.gallery.next}
                    className="shelf-btn"
                  >
                    →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
