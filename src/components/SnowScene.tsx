"use client";

import { useEffect, useRef } from "react";
import { useSite } from "./SiteProvider";

type Flake = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 0 | 1 | 2; // 0: 1x1 pixel, 1: 2x2 block, 2: 3x3 pixel cross
  phase: number;
};

type Puff = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
};

export default function SnowScene() {
  const { frosted } = useSite();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!frosted) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const PIXEL = 5; // Crisp 8-bit pixel grid cell size
    let cols = 0;
    let rows = 0;
    let width = 0;
    let height = 0;
    let maxPileRows = 9; // ~45px cozy snowpile cap so content stays readable
    let heights = new Float32Array(0);
    const flakes: Flake[] = [];
    const puffs: Puff[] = [];
    const cursor = { x: -999, y: -999, lastX: -999 };
    let rafId = 0;

    function initGrid() {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      ctx!.imageSmoothingEnabled = false;

      const newCols = Math.ceil(width / PIXEL);
      rows = Math.ceil(height / PIXEL);
      maxPileRows = Math.max(6, Math.min(11, Math.floor(rows * 0.065)));

      const nextHeights = new Float32Array(newCols);
      // Seed gentle initial 8-bit snow mound along bottom edge so it feels immediately wintry
      for (let c = 0; c < newCols; c++) {
        const wave = Math.sin(c * 0.09) * 1.2 + Math.cos(c * 0.21) * 0.7;
        nextHeights[c] = heights[c] ?? Math.max(1, Math.round(1.5 + wave));
      }
      heights = nextHeights;
      cols = newCols;

      const targetFlakes = Math.min(115, Math.max(55, Math.floor(width / 13)));
      while (flakes.length < targetFlakes) {
        flakes.push(spawnFlake(true));
      }
      if (flakes.length > targetFlakes) flakes.length = targetFlakes;
    }

    function spawnFlake(randomY: boolean): Flake {
      const r = Math.random();
      const kind: 0 | 1 | 2 = r < 0.45 ? 0 : r < 0.82 ? 1 : 2;
      return {
        x: Math.random() * Math.max(width, 1),
        y: randomY ? Math.random() * Math.max(height, 1) : -PIXEL * 4,
        vx: (Math.random() - 0.5) * 0.45,
        vy: 0.9 + Math.random() * 1.45 + (kind === 2 ? 0.35 : 0),
        kind,
        phase: Math.random() * Math.PI * 2,
      };
    }

    function settlePile(col: number) {
      // Classic 8-bit falling-sand / cellular automata snow settling
      let idx = col;
      for (let step = 0; step < 3; step++) {
        const h = heights[idx];
        const left = idx > 0 ? heights[idx - 1] : maxPileRows;
        const right = idx < cols - 1 ? heights[idx + 1] : maxPileRows;
        if (h - left >= 2 && left < maxPileRows) {
          heights[idx] -= 1;
          heights[idx - 1] += 1;
          idx -= 1;
        } else if (h - right >= 2 && right < maxPileRows) {
          heights[idx] -= 1;
          heights[idx + 1] += 1;
          idx += 1;
        } else {
          break;
        }
      }
    }

    function onPointerMove(e: PointerEvent) {
      const dx = cursor.lastX === -999 ? 0 : e.clientX - cursor.lastX;
      cursor.lastX = e.clientX;
      cursor.x = e.clientX;
      cursor.y = e.clientY;

      // Sweeping cursor through the bottom snowpile kicks up 8-bit pixel snow puffs
      const col = Math.floor(e.clientX / PIXEL);
      if (col >= 0 && col < cols) {
        const pileTopY = height - Math.floor(heights[col]) * PIXEL;
        if (e.clientY >= pileTopY - 14 && heights[col] > 1) {
          heights[col] = Math.max(1, heights[col] - 0.65);
          for (let i = 0; i < 3; i++) {
            puffs.push({
              x: e.clientX + (Math.random() - 0.5) * 14,
              y: pileTopY,
              vx: dx * 0.16 + (Math.random() - 0.5) * 2.2,
              vy: -1.6 - Math.random() * 2.2,
              life: 1,
            });
          }
        }
      }
    }

    initGrid();
    window.addEventListener("resize", initGrid);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let t = 0;
    function render() {
      rafId = requestAnimationFrame(render);
      t += 0.03;

      ctx!.clearRect(0, 0, width, height);

      // 1. Update & draw falling 8-bit pixel snowflakes
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const sway = Math.sin(t + f.phase) * 0.45;
        f.x += f.vx + sway;
        f.y += f.vy;

        // Gentle breeze repulsion near cursor
        const cdx = f.x - cursor.x;
        const cdy = f.y - cursor.y;
        const distSq = cdx * cdx + cdy * cdy;
        if (distSq < 5600 && distSq > 1) {
          const dist = Math.sqrt(distSq);
          f.x += (cdx / dist) * 1.4;
        }

        if (f.x < -PIXEL * 2) f.x = width + PIXEL;
        if (f.x > width + PIXEL * 2) f.x = -PIXEL;

        const col = Math.max(0, Math.min(cols - 1, Math.floor(f.x / PIXEL)));
        const pileTopY = height - Math.floor(heights[col]) * PIXEL;

        if (f.y >= pileTopY) {
          if (heights[col] < maxPileRows) {
            heights[col] = Math.min(maxPileRows, heights[col] + (f.kind === 2 ? 0.55 : 0.35));
            settlePile(col);
          }
          flakes[i] = spawnFlake(false);
          continue;
        }

        // Snap strictly to 8-bit pixel grid
        const px = Math.floor(f.x / PIXEL) * PIXEL;
        const py = Math.floor(f.y / PIXEL) * PIXEL;

        if (f.kind === 0) {
          ctx!.fillStyle = "rgba(255, 255, 255, 0.85)";
          ctx!.fillRect(px, py, PIXEL, PIXEL);
        } else if (f.kind === 1) {
          ctx!.fillStyle = "#ffffff";
          ctx!.fillRect(px, py, PIXEL * 2, PIXEL * 2);
          ctx!.fillStyle = "#cbe4ff";
          ctx!.fillRect(px + PIXEL, py + PIXEL, PIXEL, PIXEL);
        } else {
          // Classic 8-bit pixel '+' snowflake
          ctx!.fillStyle = "#ffffff";
          ctx!.fillRect(px, py - PIXEL, PIXEL, PIXEL * 3);
          ctx!.fillRect(px - PIXEL, py, PIXEL * 3, PIXEL);
          ctx!.fillStyle = "#d9eeff";
          ctx!.fillRect(px, py, PIXEL, PIXEL);
        }
      }

      // 2. Draw kicked-up 8-bit snow puffs
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.life -= 0.04;
        if (p.life <= 0) {
          puffs.splice(i, 1);
          continue;
        }
        const px = Math.floor(p.x / PIXEL) * PIXEL;
        const py = Math.floor(p.y / PIXEL) * PIXEL;
        ctx!.fillStyle = `rgba(255, 255, 255, ${p.life.toFixed(2)})`;
        ctx!.fillRect(px, py, PIXEL, PIXEL);
      }

      // 3. Draw 2-tone 8-bit accumulating snowdrift along bottom of viewport
      for (let c = 0; c < cols; c++) {
        const pile = Math.floor(heights[c]);
        if (pile <= 0) continue;
        const x = c * PIXEL;
        const topY = height - pile * PIXEL;

        // Crisp dark-ice 1-pixel outline on top for visibility on both light & dark themes
        ctx!.fillStyle = "rgba(130, 175, 215, 0.55)";
        ctx!.fillRect(x, topY - 2, PIXEL, 2);

        // Pure white top pixel crust
        ctx!.fillStyle = "#ffffff";
        ctx!.fillRect(x, topY, PIXEL, PIXEL);

        // Cool icy-blue pixel shadow body below crust
        if (pile > 1) {
          ctx!.fillStyle = "#e1f0ff";
          ctx!.fillRect(x, topY + PIXEL, PIXEL, PIXEL);
        }
        if (pile > 2) {
          ctx!.fillStyle = "#c7e1fa";
          ctx!.fillRect(x, topY + PIXEL * 2, PIXEL, (pile - 2) * PIXEL);
        }
      }
    }

    render();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", initGrid);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [frosted]);

  if (!frosted) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[45]"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
