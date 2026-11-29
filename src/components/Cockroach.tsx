"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const SPLATS = [
  [-65, -38, 13], [-48, 43, 9], [-20, -61, 7], [8, 62, 11], [37, -53, 8],
  [64, -18, 12], [72, 29, 7], [-74, 13, 6], [25, 78, 5], [-9, -83, 5],
];

export default function Cockroach() {
  const enabled = useSyncExternalStore(subscribe, () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
  const [splattered, setSplattered] = useState(false);
  const [respawnKey, setRespawnKey] = useState(0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const bugRef = useRef<HTMLButtonElement>(null);
  const splatRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef({ x: 120, y: 220, targetX: 520, targetY: 340, angle: 0, speed: 0, waitUntil: 0 });
  const frameRef = useRef(0);
  const respawnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled || splattered) return;
    const motion = motionRef.current;
    function chooseTarget() {
      const marginX = Math.min(90, window.innerWidth * 0.18);
      const marginY = 100;
      motion.targetX = marginX + Math.random() * Math.max(40, window.innerWidth - marginX * 2);
      motion.targetY = marginY + Math.random() * Math.max(40, window.innerHeight - marginY - 60);
      motion.speed = 48 + Math.random() * 55;
    }
    chooseTarget();
    let last = performance.now();
    function tick(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (now >= motion.waitUntil) {
        const dx = motion.targetX - motion.x;
        const dy = motion.targetY - motion.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 14) {
          if (Math.random() > 0.5) motion.waitUntil = now + 400 + Math.random() * 1400;
          chooseTarget();
        } else {
          const step = Math.min(distance, motion.speed * dt);
          motion.x += dx / distance * step;
          motion.y += dy / distance * step;
          // Foto menghadap kanan; rotasi mengikuti arah langkah.
          motion.angle = Math.atan2(dy, dx) * 180 / Math.PI;
        }
      }
      if (bugRef.current) {
        bugRef.current.style.transform = `translate3d(${motion.x}px, ${motion.y}px, 0) rotate(${motion.angle}deg)`;
      }
      frameRef.current = requestAnimationFrame(tick);
    }
    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [enabled, splattered, respawnKey]);

  useEffect(() => () => {
    if (respawnTimer.current) clearTimeout(respawnTimer.current);
  }, []);

  function splat(event: React.MouseEvent<HTMLButtonElement>) {
    if (respawnTimer.current) clearTimeout(respawnTimer.current);
    setPosition({ x: event.clientX, y: event.clientY });
    setSplattered(true);
    respawnTimer.current = setTimeout(() => {
      motionRef.current.x = 70;
      motionRef.current.y = Math.min(window.innerHeight - 90, 240);
      setSplattered(false);
      setRespawnKey((key) => key + 1);
    }, 6500);
  }

  if (!enabled) return null;

  return (
    <div className="cockroach-layer" aria-label="Easter egg interaktif">
      {!splattered ? (
        <button
          ref={bugRef}
          type="button"
          className="cockroach"
          aria-label="Kecoak berjalan. Klik untuk mengubahnya menjadi slime hijau."
          tabIndex={-1}
          title="Psst... klik aku"
          onClick={splat}
        >
          <Image src="/cockroach.webp" alt="" width={600} height={404} priority draggable={false} className="cockroach-image" />
        </button>
      ) : (
        <div ref={splatRef} className="slime-splat" style={{ left: position.x, top: position.y }} role="status" aria-label="Kecoak berubah menjadi slime hijau">
          <div className="slime-puddle" />
          {SPLATS.map(([x, y, size], index) => (
            <span key={index} className="slime-drop" style={{ "--drop-x": `${x}px`, "--drop-y": `${y}px`, "--drop-size": `${size}px`, "--drop-delay": `${index * 14}ms` } as React.CSSProperties} />
          ))}
        </div>
      )}
    </div>
  );
}
