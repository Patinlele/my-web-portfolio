"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Reveal from "./Reveal";
import FrostOverlay from "./FrostOverlay";
import { useSite } from "./SiteProvider";
import { MagneticButton, MagneticLink } from "./MagneticPill";
import { playClose, playExpand, playScrollTick, playThrow } from "@/lib/sfx";

const tileGradients: Record<string, [string, string]> = {
  amber: ["#2b1e10", "#5e3f1c"],
  indigo: ["#151b38", "#2d3b78"],
  rose: ["#30131e", "#63243b"],
  emerald: ["#0d291f", "#1a543f"],
  violet: ["#211438", "#452975"],
  cyan: ["#0c2530", "#195066"],
};

const TILE_W = 480;
const TILE_H = 320;
const GAP = 10;
const STEP_X = TILE_W + GAP;
const STEP_Y = TILE_H + GAP;
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 2.4;

function clampZoom(z: number) {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
}

type MorphPhase = "idle" | "expanding" | "expanded" | "collapsing";

type TileDetailState = {
  itemIndex: number;
  phase: "opening" | "open" | "closing";
  originRect: { top: number; left: number; width: number; height: number };
  style: CSSProperties;
};

type TileItem = {
  title: string;
  caption: string;
  category: string;
  color: string;
  image: string;
  linkUrl: string;
};

function paintTileSprite(
  off: HTMLCanvasElement,
  item: TileItem,
  tileW: number,
  tileH: number,
  dpr: number,
  fontFamily: string,
  img?: HTMLImageElement
) {
  const c = off.getContext("2d")!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, tileW, tileH);

  c.save();
  const r = 16;
  c.beginPath();
  c.moveTo(r, 0);
  c.lineTo(tileW - r, 0);
  c.quadraticCurveTo(tileW, 0, tileW, r);
  c.lineTo(tileW, tileH - r);
  c.quadraticCurveTo(tileW, tileH, tileW - r, tileH);
  c.lineTo(r, tileH);
  c.quadraticCurveTo(0, tileH, 0, tileH - r);
  c.lineTo(0, r);
  c.quadraticCurveTo(0, 0, r, 0);
  c.closePath();
  c.clip();

  if (img && img.naturalWidth > 0) {
    // Aspect-cover drawImage for uploaded CMS photos
    const scale = Math.max(tileW / img.naturalWidth, tileH / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    c.drawImage(img, (tileW - dw) / 2, (tileH - dh) / 2, dw, dh);

    const scrim = c.createLinearGradient(0, tileH * 0.45, 0, tileH);
    scrim.addColorStop(0, "rgba(0,0,0,0)");
    scrim.addColorStop(1, "rgba(0,0,0,0.72)");
    c.fillStyle = scrim;
    c.fillRect(0, 0, tileW, tileH);
  } else {
    const [c1, c2] = tileGradients[item.color] ?? ["#181818", "#2a2a2a"];
    const grad = c.createLinearGradient(0, 0, tileW, tileH);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    c.fillStyle = grad;
    c.fillRect(0, 0, tileW, tileH);

    const sheen = c.createRadialGradient(tileW * 0.25, tileH * 0.15, 10, tileW * 0.25, tileH * 0.15, tileW * 0.8);
    sheen.addColorStop(0, "rgba(255,255,255,0.08)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = sheen;
    c.fillRect(0, 0, tileW, tileH);
  }

  c.strokeStyle = "rgba(255,255,255,0.12)";
  c.lineWidth = 1.5;
  c.strokeRect(0.75, 0.75, tileW - 1.5, tileH - 1.5);

  c.fillStyle = "rgba(245,245,242,0.68)";
  c.font = `500 12px ${fontFamily}`;
  c.fillText(item.category.toUpperCase(), 28, 38);

  c.fillStyle = "rgba(245,245,242,0.96)";
  c.font = `500 26px ${fontFamily}`;
  c.fillText(item.title, 28, tileH - 52);

  c.fillStyle = "rgba(245,245,242,0.72)";
  c.font = `400 14px ${fontFamily}`;
  c.fillText(item.caption, 28, tileH - 26);

  c.restore();
}

function buildTileSprites(
  items: TileItem[],
  tileW: number,
  tileH: number,
  dpr: number,
  fontFamily: string,
  onImageReady: () => void
) {
  return items.map((item) => {
    const off = document.createElement("canvas");
    off.width = Math.ceil(tileW * dpr);
    off.height = Math.ceil(tileH * dpr);
    paintTileSprite(off, item, tileW, tileH, dpr, fontFamily);

    if (item.image) {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        paintTileSprite(off, item, tileW, tileH, dpr, fontFamily, img);
        onImageReady();
      };
      img.src = item.image;
    }

    return off;
  });
}

export default function Playground() {
  const { lang, t, cms, setScrollLocked, setContactOpen } = useSite();
  const [phase, setPhase] = useState<MorphPhase>("idle");
  const [morphStyle, setMorphStyle] = useState<CSSProperties | undefined>(undefined);
  const [dragging, setDragging] = useState(false);
  const [tileDetail, setTileDetail] = useState<TileDetailState | null>(null);
  const [zoomPercent, setZoomPercent] = useState(100);

  const slotRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timerRef = useRef(0);
  const detailTimerRef = useRef(0);
  const phaseRef = useRef<MorphPhase>("idle");
  const tileDetailOpenRef = useRef(false);
  const lastReportedZoomPctRef = useRef(100);

  const tiles: TileItem[] = useMemo(
    () =>
      cms.playground.map((tile) => ({
        title: lang === "id" ? tile.title_id || tile.title_en : tile.title_en,
        caption: lang === "id" ? tile.caption_id || tile.caption_en : tile.caption_en,
        category: lang === "id" ? tile.category_id || tile.category_en : tile.category_en,
        color: tile.color,
        image: tile.image_url,
        linkUrl: tile.link_url,
      })),
    [cms.playground, lang]
  );

  const stateRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    bendX: 0,
    bendY: 0,
    zoom: 1,
    targetZoom: 1,
    zoomFocusX: 0,
    zoomFocusY: 0,
    dirty: true,
    inView: true,
  });
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastMoveTime: 0,
    moved: false,
  });
  const pinchRef = useRef({
    active: false,
    lastDist: 0,
    lastMidX: 0,
    lastMidY: 0,
    justEndedAt: 0,
  });

  const isExpandedUI = phase === "expanding" || phase === "expanded";
  const selectedTile = tileDetail !== null ? tiles[tileDetail.itemIndex] ?? null : null;

  useEffect(() => {
    phaseRef.current = phase;
    tileDetailOpenRef.current = tileDetail !== null;
    setScrollLocked(phase !== "idle" || tileDetail !== null);
  }, [phase, tileDetail, setScrollLocked]);

  const zoomToTarget = useCallback((nextZoom: number, focusX?: number, focusY?: number) => {
    const canvas = canvasRef.current;
    const st = stateRef.current;
    const clamped = clampZoom(nextZoom);
    const fx = focusX ?? (canvas ? canvas.clientWidth * 0.5 : window.innerWidth * 0.5);
    const fy = focusY ?? (canvas ? canvas.clientHeight * 0.5 : window.innerHeight * 0.5);
    st.targetZoom = clamped;
    st.zoomFocusX = fx;
    st.zoomFocusY = fy;
    st.dirty = true;
  }, []);

  function getDetailTargetStyle(): CSSProperties {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(820, vw - 32);
    const h = Math.min(vh - 48, 640);
    return {
      top: `${Math.max(24, (vh - h) / 2)}px`,
      left: `${(vw - w) / 2}px`,
      width: `${w}px`,
      height: `${h}px`,
      borderRadius: "20px",
    };
  }

  const openTileDetail = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;

      const st = stateRef.current;
      const worldX = (localX - st.x) / st.zoom;
      const worldY = (localY - st.y) / st.zoom;

      const row = Math.floor(worldY / STEP_Y);
      const tileTopWorld = row * STEP_Y;
      if (worldY < tileTopWorld || worldY > tileTopWorld + TILE_H) return;

      const staggerX = (Math.abs(row) % 2) * (STEP_X * 0.5);
      const col = Math.floor((worldX - staggerX) / STEP_X);
      const tileLeftWorld = col * STEP_X + staggerX;
      if (worldX < tileLeftWorld || worldX > tileLeftWorld + TILE_W) return;

      const itemIndex = Math.abs(row * 3 + col * 5) % tiles.length;
      const originRect = {
        top: rect.top + tileTopWorld * st.zoom + st.y,
        left: rect.left + tileLeftWorld * st.zoom + st.x,
        width: TILE_W * st.zoom,
        height: TILE_H * st.zoom,
      };

      window.clearTimeout(detailTimerRef.current);
      playExpand();
      setTileDetail({
        itemIndex,
        phase: "opening",
        originRect,
        style: {
          position: "fixed",
          top: `${originRect.top}px`,
          left: `${originRect.left}px`,
          width: `${originRect.width}px`,
          height: `${originRect.height}px`,
          borderRadius: "16px",
          transition: "none",
        },
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTileDetail((prev) =>
            prev
              ? {
                  ...prev,
                  phase: "open",
                  style: {
                    position: "fixed",
                    ...getDetailTargetStyle(),
                    transition:
                      "top 0.52s cubic-bezier(0.19, 1, 0.22, 1), left 0.52s cubic-bezier(0.19, 1, 0.22, 1), width 0.52s cubic-bezier(0.19, 1, 0.22, 1), height 0.52s cubic-bezier(0.19, 1, 0.22, 1), border-radius 0.52s cubic-bezier(0.19, 1, 0.22, 1)",
                  },
                }
              : null
          );
        });
      });
    },
    [tiles.length]
  );

  const closeTileDetail = useCallback(() => {
    setTileDetail((prev) => {
      if (!prev || prev.phase === "closing") return prev;
      playClose();
      window.clearTimeout(detailTimerRef.current);
      detailTimerRef.current = window.setTimeout(() => {
        setTileDetail(null);
      }, 450);

      return {
        ...prev,
        phase: "closing",
        style: {
          position: "fixed",
          top: `${prev.originRect.top}px`,
          left: `${prev.originRect.left}px`,
          width: `${prev.originRect.width}px`,
          height: `${prev.originRect.height}px`,
          borderRadius: "16px",
          transition:
            "top 0.44s cubic-bezier(0.19, 1, 0.22, 1), left 0.44s cubic-bezier(0.19, 1, 0.22, 1), width 0.44s cubic-bezier(0.19, 1, 0.22, 1), height 0.44s cubic-bezier(0.19, 1, 0.22, 1), border-radius 0.44s cubic-bezier(0.19, 1, 0.22, 1)",
        },
      };
    });
  }, []);

  const openExpand = useCallback(() => {
    const slot = slotRef.current;
    if (!slot || phase !== "idle") return;
    window.clearTimeout(timerRef.current);

    const rect = slot.getBoundingClientRect();
    playExpand();
    setPhase("expanding");
    setMorphStyle({
      position: "fixed",
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      borderRadius: "16px",
      zIndex: 60,
      transition: "none",
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setMorphStyle({
          position: "fixed",
          top: "0px",
          left: "0px",
          width: "100%",
          height: "100svh",
          borderRadius: "0px",
          zIndex: 60,
          transition:
            "top 0.58s cubic-bezier(0.19, 1, 0.22, 1), left 0.58s cubic-bezier(0.19, 1, 0.22, 1), width 0.58s cubic-bezier(0.19, 1, 0.22, 1), height 0.58s cubic-bezier(0.19, 1, 0.22, 1), border-radius 0.58s cubic-bezier(0.19, 1, 0.22, 1)",
        });
      });
    });

    timerRef.current = window.setTimeout(() => {
      setPhase("expanded");
    }, 600);
  }, [phase]);

  const closeExpand = useCallback(() => {
    const slot = slotRef.current;
    if (!slot || phase === "idle" || phase === "collapsing") return;
    window.clearTimeout(timerRef.current);

    const rect = slot.getBoundingClientRect();
    playClose();
    if (Math.abs(stateRef.current.targetZoom - 1) > 0.01) {
      zoomToTarget(1);
    }
    setPhase("collapsing");
    setMorphStyle({
      position: "fixed",
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      borderRadius: "16px",
      zIndex: 60,
      transition:
        "top 0.52s cubic-bezier(0.19, 1, 0.22, 1), left 0.52s cubic-bezier(0.19, 1, 0.22, 1), width 0.52s cubic-bezier(0.19, 1, 0.22, 1), height 0.52s cubic-bezier(0.19, 1, 0.22, 1), border-radius 0.52s cubic-bezier(0.19, 1, 0.22, 1)",
    });

    timerRef.current = window.setTimeout(() => {
      setMorphStyle(undefined);
      setPhase("idle");
    }, 540);
  }, [phase, zoomToTarget]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (tileDetail) {
        if (e.key === "Escape") closeTileDetail();
        else if (e.key === "ArrowRight") {
          setTileDetail((p) => (p ? { ...p, itemIndex: (p.itemIndex + 1) % tiles.length } : null));
        } else if (e.key === "ArrowLeft") {
          setTileDetail((p) => (p ? { ...p, itemIndex: (p.itemIndex - 1 + tiles.length) % tiles.length } : null));
        }
        return;
      }
      if (phase !== "idle") {
        if (e.key === "Escape") closeExpand();
        else if (e.key === "+" || e.key === "=") {
          e.preventDefault();
          zoomToTarget(stateRef.current.targetZoom * 1.25);
        } else if (e.key === "-" || e.key === "_") {
          e.preventDefault();
          zoomToTarget(stateRef.current.targetZoom / 1.25);
        } else if (e.key === "0") {
          e.preventDefault();
          zoomToTarget(1);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, tileDetail, closeExpand, closeTileDetail, tiles.length, zoomToTarget]);

  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current);
      window.clearTimeout(detailTimerRef.current);
    };
  }, []);

  // Viewport-sized pre-rendered canvas centered inside stageRef:
  // Expanding/collapsing opens the aperture smoothly around the ALREADY-PAINTED tiles
  // with ZERO canvas reallocation and ZERO black flash!
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const spriteDpr = Math.min(Math.max(dpr, 1.5) * 1.25, 2.5);
    const fontFamily = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
    const sprites = buildTileSprites(tiles, TILE_W, TILE_H, spriteDpr, fontFamily, () => {
      stateRef.current.dirty = true;
    });

    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastCellX = 0;
    let lastCellY = 0;
    let lastZoomStep = Math.round(stateRef.current.zoom * 8);

    function drawFrame() {
      const st = stateRef.current;
      ctx!.fillStyle = "#111111";
      ctx!.fillRect(0, 0, width, height);

      const speedMag = Math.hypot(st.bendX, st.bendY);
      const bendScale = Math.max(0.94, 1 - speedMag * 0.0018);
      const skewX = st.bendX * 0.0042;
      const skewY = st.bendY * 0.0042;

      ctx!.save();
      ctx!.translate(width * 0.5, height * 0.5);
      ctx!.transform(bendScale, skewY, skewX, bendScale, 0, 0);
      ctx!.translate(-width * 0.5, -height * 0.5);

      ctx!.translate(st.x, st.y);
      ctx!.scale(st.zoom, st.zoom);

      const invZoom = 1 / st.zoom;
      const padX = width * 0.14 * invZoom;
      const padY = height * 0.14 * invZoom;
      const worldLeft = -st.x * invZoom - padX;
      const worldRight = (width - st.x) * invZoom + padX;
      const worldTop = -st.y * invZoom - padY;
      const worldBottom = (height - st.y) * invZoom + padY;

      const startCol = Math.floor(worldLeft / STEP_X) - 1;
      const endCol = Math.ceil(worldRight / STEP_X) + 1;
      const startRow = Math.floor(worldTop / STEP_Y) - 1;
      const endRow = Math.ceil(worldBottom / STEP_Y) + 1;

      for (let row = startRow; row <= endRow; row++) {
        const staggerX = (Math.abs(row) % 2) * (STEP_X * 0.5);
        const y = row * STEP_Y;
        for (let col = startCol; col <= endCol; col++) {
          const idx = Math.abs(row * 3 + col * 5) % sprites.length;
          const x = col * STEP_X + staggerX;
          ctx!.drawImage(sprites[idx], x, y, TILE_W, TILE_H);
        }
      }

      ctx!.restore();
    }

    function resizeToViewport() {
      if (!canvas) return;
      width = Math.max(window.innerWidth, 1);
      height = Math.max(window.innerHeight, 1);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Paint synchronously in the exact same tick so resizing NEVER flashes black
      drawFrame();
      stateRef.current.dirty = false;
    }

    resizeToViewport();
    window.addEventListener("resize", resizeToViewport);

    // Desktop scroll-wheel & laptop trackpad pinch zoom (anchored to cursor)
    function onWheel(e: WheelEvent) {
      if (tileDetailOpenRef.current) return;
      const isExpanded = phaseRef.current === "expanded";
      const isPinchOrMod = e.ctrlKey || e.metaKey;
      // In expanded mode, plain scroll zooms directly; in embedded mode, Ctrl/Cmd+scroll or trackpad pinch zooms so homepage scroll is never trapped
      if (!isExpanded && !isPinchOrMod) return;

      e.preventDefault();
      e.stopPropagation();

      const rect = canvas!.getBoundingClientRect();
      const focusX = e.clientX - rect.left;
      const focusY = e.clientY - rect.top;

      let deltaY = e.deltaY;
      if (e.deltaMode === 1) deltaY *= 24;
      else if (e.deltaMode === 2) deltaY *= 240;
      const clampedDelta = Math.max(-180, Math.min(180, deltaY));

      const sensitivity = e.ctrlKey ? 0.0085 : 0.0016;
      const factor = Math.exp(-clampedDelta * sensitivity);

      const st = stateRef.current;
      st.targetZoom = clampZoom(st.targetZoom * factor);
      st.zoomFocusX = focusX;
      st.zoomFocusY = focusY;
      st.dirty = true;
    }

    // Mobile two-finger pinch-to-zoom + simultaneous midpoint pan
    function getTouchMetrics(touches: TouchList) {
      const rect = canvas!.getBoundingClientRect();
      const t0 = touches[0];
      const t1 = touches[1];
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      const midX = (t0.clientX + t1.clientX) * 0.5 - rect.left;
      const midY = (t0.clientY + t1.clientY) * 0.5 - rect.top;
      return { dist, midX, midY };
    }

    function onTouchStart(e: TouchEvent) {
      if (tileDetailOpenRef.current) return;
      if (e.touches.length >= 2) {
        e.preventDefault();
        const { dist, midX, midY } = getTouchMetrics(e.touches);
        dragRef.current.active = false;
        dragRef.current.moved = true;
        setDragging(false);
        stateRef.current.vx = 0;
        stateRef.current.vy = 0;
        pinchRef.current = {
          active: true,
          lastDist: Math.max(dist, 1),
          lastMidX: midX,
          lastMidY: midY,
          justEndedAt: pinchRef.current.justEndedAt,
        };
      }
    }

    function onTouchMove(e: TouchEvent) {
      if (tileDetailOpenRef.current) return;
      if (e.touches.length >= 2) {
        e.preventDefault();
        const { dist, midX, midY } = getTouchMetrics(e.touches);
        const pinch = pinchRef.current;
        if (!pinch.active) {
          pinch.active = true;
          pinch.lastDist = Math.max(dist, 1);
          pinch.lastMidX = midX;
          pinch.lastMidY = midY;
          return;
        }

        const st = stateRef.current;
        const scaleFactor = dist / Math.max(pinch.lastDist, 1);
        const prevZoom = st.zoom;
        const nextZoom = clampZoom(prevZoom * scaleFactor);

        // Pan smoothly with the 2-finger midpoint first, then scale around midpoint
        st.x += midX - pinch.lastMidX;
        st.y += midY - pinch.lastMidY;

        const ratio = nextZoom / prevZoom;
        st.x = midX - (midX - st.x) * ratio;
        st.y = midY - (midY - st.y) * ratio;
        st.zoom = nextZoom;
        st.targetZoom = nextZoom;
        st.zoomFocusX = midX;
        st.zoomFocusY = midY;
        st.dirty = true;

        pinch.lastDist = Math.max(dist, 1);
        pinch.lastMidX = midX;
        pinch.lastMidY = midY;
      } else if (phaseRef.current === "expanded") {
        // Prevent browser pull-to-refresh or rubber-banding in fullscreen mode
        e.preventDefault();
      }
    }

    function onTouchEnd(e: TouchEvent) {
      if (pinchRef.current.active && e.touches.length < 2) {
        pinchRef.current.active = false;
        pinchRef.current.justEndedAt = performance.now();
        dragRef.current.active = false;
        dragRef.current.moved = true;
      }
    }

    function onSafariGesture(e: Event) {
      e.preventDefault();
    }

    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("touchstart", onTouchStart, { passive: false });
    stage.addEventListener("touchmove", onTouchMove, { passive: false });
    stage.addEventListener("touchend", onTouchEnd, { passive: true });
    stage.addEventListener("touchcancel", onTouchEnd, { passive: true });
    stage.addEventListener("gesturestart", onSafariGesture);
    stage.addEventListener("gesturechange", onSafariGesture);

    const io = new IntersectionObserver(
      (entries) => {
        stateRef.current.inView = entries[0]?.isIntersecting ?? true;
        if (stateRef.current.inView) stateRef.current.dirty = true;
      },
      { rootMargin: "120px" }
    );
    io.observe(stage);

    function render() {
      rafId = requestAnimationFrame(render);
      const st = stateRef.current;
      if (!st.inView) return;

      // Smooth spring-like zoom interpolation anchored to cursor / focus point
      if (Math.abs(st.targetZoom - st.zoom) > 0.0006) {
        const prevZoom = st.zoom;
        st.zoom += (st.targetZoom - st.zoom) * 0.22;
        if (Math.abs(st.targetZoom - st.zoom) <= 0.0006) {
          st.zoom = st.targetZoom;
        }
        const ratio = st.zoom / prevZoom;
        st.x = st.zoomFocusX - (st.zoomFocusX - st.x) * ratio;
        st.y = st.zoomFocusY - (st.zoomFocusY - st.y) * ratio;
        st.dirty = true;
      }

      if (!dragRef.current.active && !pinchRef.current.active) {
        if (Math.abs(st.vx) > 0.04 || Math.abs(st.vy) > 0.04) {
          st.x += st.vx;
          st.y += st.vy;
          st.vx *= 0.955;
          st.vy *= 0.955;
          st.dirty = true;
        } else {
          st.vx = 0;
          st.vy = 0;
        }
      }

      const targetBendX = Math.max(-36, Math.min(36, st.vx));
      const targetBendY = Math.max(-36, Math.min(36, st.vy));
      st.bendX += (targetBendX - st.bendX) * 0.2;
      st.bendY += (targetBendY - st.bendY) * 0.2;

      if (Math.abs(st.bendX) > 0.04 || Math.abs(st.bendY) > 0.04) {
        st.dirty = true;
      } else {
        st.bendX = 0;
        st.bendY = 0;
      }

      if (!st.dirty) return;
      st.dirty = false;

      // Subtle Apple Digital Crown detent tick when crossing zoom steps
      const zoomStep = Math.round(st.zoom * 8);
      if (zoomStep !== lastZoomStep) {
        lastZoomStep = zoomStep;
        playScrollTick(10);
      }

      const pct = Math.round(st.zoom * 100);
      if (pct !== lastReportedZoomPctRef.current) {
        lastReportedZoomPctRef.current = pct;
        setZoomPercent(pct);
      }

      // Apple scroll-wheel detent tick whenever dragging/coasting crosses a tile grid boundary
      const scaledStepX = STEP_X * st.zoom;
      const scaledStepY = STEP_Y * st.zoom;
      const cellX = Math.floor(st.x / scaledStepX);
      const cellY = Math.floor(st.y / scaledStepY);
      if (cellX !== lastCellX || cellY !== lastCellY) {
        lastCellX = cellX;
        lastCellY = cellY;
        const speed = Math.hypot(st.vx, st.vy);
        if (speed > 1.5) playScrollTick(speed);
      }

      drawFrame();
    }

    render();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resizeToViewport);
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("touchstart", onTouchStart);
      stage.removeEventListener("touchmove", onTouchMove);
      stage.removeEventListener("touchend", onTouchEnd);
      stage.removeEventListener("touchcancel", onTouchEnd);
      stage.removeEventListener("gesturestart", onSafariGesture);
      stage.removeEventListener("gesturechange", onSafariGesture);
      io.disconnect();
    };
  }, [tiles]);

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || pinchRef.current.active) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastMoveTime: performance.now(),
      moved: false,
    };
    stateRef.current.vx = 0;
    stateRef.current.vy = 0;
    // In embedded mode on touch screens, avoid pointer capture so vertical page scroll (touch-pan-y) stays smooth
    if (phase !== "idle" || e.pointerType !== "touch") {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setDragging(true);
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active || pinchRef.current.active) return;
    const now = performance.now();
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.lastMoveTime = now;

    if (
      !dragRef.current.moved &&
      Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY) > 6
    ) {
      dragRef.current.moved = true;
    }

    stateRef.current.x += dx;
    stateRef.current.y += dy;
    stateRef.current.vx = stateRef.current.vx * 0.45 + dx * 0.7;
    stateRef.current.vy = stateRef.current.vy * 0.45 + dy * 0.7;
    stateRef.current.dirty = true;
  }

  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    const recentlyPinched = performance.now() - pinchRef.current.justEndedAt < 260;
    const wasClick = !dragRef.current.moved && !recentlyPinched && !pinchRef.current.active;
    const idleMs = performance.now() - dragRef.current.lastMoveTime;
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (idleMs > 90 || recentlyPinched) {
      stateRef.current.vx = 0;
      stateRef.current.vy = 0;
    } else {
      stateRef.current.vx = Math.max(-55, Math.min(55, stateRef.current.vx * 1.15));
      stateRef.current.vy = Math.max(-55, Math.min(55, stateRef.current.vy * 1.15));
      const speed = Math.hypot(stateRef.current.vx, stateRef.current.vy);
      if (speed > 6) playThrow(speed);
    }

    stateRef.current.dirty = true;
    setDragging(false);

    if (wasClick) {
      if (phase === "idle") {
        openExpand();
      } else if (phase === "expanded") {
        openTileDetail(e.clientX, e.clientY);
      }
    }
  }

  return (
    <section id="playground" className="py-20 md:py-24">
      <div className="site-container">
        <Reveal className="mb-12 flex flex-col items-start gap-5">
          <p className="text-base font-medium text-label">{t.playground.eyebrow}</p>
          <h2 className="section-tagline text-fg">{t.playground.tagline}</h2>
        </Reveal>

        <div ref={slotRef} className="relative h-[clamp(24rem,46vw,38rem)] w-full">
          <div
            ref={stageRef}
            style={morphStyle}
            data-lenis-prevent={isExpandedUI ? "" : undefined}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className={`relative h-full w-full overflow-hidden border border-line bg-[#111111] ${
              phase === "idle" ? "touch-pan-y rounded-[16px]" : "touch-none"
            } ${dragging ? "cursor-grabbing select-none" : "cursor-grab"}`}
          >
            {/* Full-viewport pre-painted canvas centered inside stage for zero-flash seamless expand */}
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2"
            />

            <FrostOverlay />

            {!isExpandedUI && (
              <button
                type="button"
                data-no-sfx
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  openExpand();
                }}
                aria-label={t.playground.expand}
                title={t.playground.expand}
                style={{ position: "absolute", top: "16px", right: "16px" }}
                className="btn-glow z-30 flex size-11 cursor-pointer items-center justify-center rounded-full bg-white text-[#140700] shadow-lg transition-transform duration-300 hover:scale-105"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12.5 3.5h4v4M7.5 16.5h-4v-4M16.5 3.5L11.5 8.5M3.5 16.5l5-5" />
                </svg>
              </button>
            )}

            <span className="pointer-events-none absolute bottom-4 left-4 z-30 max-w-[calc(100%-9.5rem)] truncate rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5 text-xs text-white/80 backdrop-blur-md">
              {isExpandedUI ? t.playground.hintExpanded : t.playground.hint}
            </span>

            {/* Zoom Controls Pill */}
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              className="absolute bottom-4 right-4 z-30 flex items-center gap-0.5 rounded-full border border-white/15 bg-black/55 p-1 text-xs text-white/85 backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => zoomToTarget(stateRef.current.targetZoom / 1.25)}
                aria-label={t.playground.zoomOut}
                title={t.playground.zoomOut}
                className="flex size-7 cursor-pointer items-center justify-center rounded-full text-sm transition-colors hover:bg-white/15"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => zoomToTarget(1)}
                aria-label={t.playground.resetZoom}
                title={t.playground.resetZoom}
                className="min-w-[3.1rem] cursor-pointer rounded-full px-1.5 py-1 text-center font-mono text-[11px] tabular-nums transition-colors hover:bg-white/15"
              >
                {zoomPercent}%
              </button>
              <button
                type="button"
                onClick={() => zoomToTarget(stateRef.current.targetZoom * 1.25)}
                aria-label={t.playground.zoomIn}
                title={t.playground.zoomIn}
                className="flex size-7 cursor-pointer items-center justify-center rounded-full text-sm transition-colors hover:bg-white/15"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Close Button when Playground is Expanded */}
      {isExpandedUI && (
        <button
          type="button"
          data-no-sfx
          onClick={closeExpand}
          aria-label={t.playground.collapse}
          style={{ position: "fixed", top: "20px", right: "24px", zIndex: 65 }}
          className="btn-glow flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-[#140700] shadow-2xl transition-transform duration-300 hover:scale-105"
        >
          <svg
            viewBox="0 0 20 20"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
          <span>{t.playground.collapse}</span>
        </button>
      )}

      {tileDetail && selectedTile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="playground-detail-title"
          className="fixed inset-0 z-[70]"
        >
          <div
            onClick={closeTileDetail}
            className={`absolute inset-0 bg-black/65 backdrop-blur-sm transition-opacity duration-400 ${
              tileDetail.phase === "open" ? "opacity-100" : "opacity-0"
            }`}
          />

          <div
            style={tileDetail.style}
            className="flex flex-col overflow-hidden border border-line bg-bg text-fg shadow-2xl"
          >
            <div
              className="relative flex min-h-[48%] flex-1 flex-col justify-between p-6 text-white sm:p-9"
              style={{
                background: `linear-gradient(145deg, ${(tileGradients[selectedTile.color] ?? ["#181818", "#2a2a2a"])[0]}, ${(tileGradients[selectedTile.color] ?? ["#181818", "#2a2a2a"])[1]})`,
              }}
            >
              {selectedTile.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedTile.image}
                  alt={selectedTile.caption}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}

              <div className="relative z-10 flex items-center justify-between">
                <span className="rounded-full border border-white/25 bg-black/30 px-3.5 py-1 text-xs font-medium text-white/85 backdrop-blur-md">
                  {selectedTile.category}
                </span>
                <button
                  type="button"
                  onClick={closeTileDetail}
                  aria-label={t.playground.close}
                  className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/30 text-lg text-white backdrop-blur-md transition-colors hover:bg-white hover:text-black"
                >
                  ×
                </button>
              </div>

              <div className="relative z-10 mt-auto pt-8">
                <h3 id="playground-detail-title" className="text-3xl font-normal tracking-[-0.025em] sm:text-4xl">
                  {selectedTile.title}
                </h3>
              </div>
            </div>

            <div
              className={`flex flex-col justify-between p-6 transition-opacity duration-400 sm:p-8 ${
                tileDetail.phase === "open" ? "opacity-100 delay-150" : "opacity-0"
              }`}
            >
              <p className="text-base leading-relaxed text-muted">{selectedTile.caption}</p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                <div className="flex flex-wrap items-center gap-3">
                  {selectedTile.linkUrl && (
                    <MagneticLink href={selectedTile.linkUrl} target="_blank" rel="noopener noreferrer">
                      {t.playground.openLink}
                    </MagneticLink>
                  )}
                  <MagneticButton
                    onClick={() => {
                      closeTileDetail();
                      setContactOpen(true);
                    }}
                  >
                    {t.playground.ask}
                  </MagneticButton>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setTileDetail((p) =>
                        p ? { ...p, itemIndex: (p.itemIndex - 1 + tiles.length) % tiles.length } : null
                      )
                    }
                    aria-label={t.playground.prev}
                    className="shelf-btn"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTileDetail((p) =>
                        p ? { ...p, itemIndex: (p.itemIndex + 1) % tiles.length } : null
                      )
                    }
                    aria-label={t.playground.next}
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
