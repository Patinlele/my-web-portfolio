"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useSite } from "./SiteProvider";
import { playClick, playHihuu, playRopeSnap, playWoosh, preloadHihuu } from "@/lib/sfx";

// Exact 16:9 ratio matching /spanduk-pecel-lele.jpg
const SEG_X = 40;
const SEG_Y = 22;
const CLOTH_W = 9.6;
const CLOTH_H = 5.4;
const ROPE_NODES = 10; // nodes per flexible rope (0 = wall anchor, last = cloth corner)
const ROPE_RADIAL = 6; // cylinder sides for zero-allocation live 3D rope mesh

function createCottonWeaveBump(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = checker ? "#949494" : "#6c6c6c";
      ctx.fillRect(x, y, 2, 4);
      ctx.fillStyle = checker ? "#747474" : "#8c8c8c";
      ctx.fillRect(x + 2, y, 2, 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 9);
  return tex;
}

type Particle = {
  x: number;
  y: number;
  z: number;
  ox: number;
  oy: number;
  oz: number;
  rx: number;
  ry: number;
  pinned: boolean;
  isCorner?: boolean;
};

type Constraint = {
  a: number;
  b: number;
  rest: number;
  stiffness: number;
  isCornerLink?: boolean;
};

type RopeChain = {
  cornerIdx: number;
  nodeIndices: number[];
  constraintIndices: number[];
  side: -1 | 1;
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  mesh: THREE.Mesh;
  geo: THREE.BufferGeometry;
  knot: THREE.Mesh;
};

// Build a reusable dynamic tubular BufferGeometry updated in-place every frame (zero GC!)
function createDynamicRopeGeo(segments: number, radial: number): THREE.BufferGeometry {
  const ringVerts = radial + 1;
  const vertCount = segments * ringVerts;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  for (let s = 0; s < segments - 1; s++) {
    for (let r = 0; r < radial; r++) {
      const a = s * ringVerts + r;
      const b = (s + 1) * ringVerts + r;
      const c = (s + 1) * ringVerts + (r + 1);
      const d = s * ringVerts + (r + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

function updateDynamicRopeGeo(
  geo: THREE.BufferGeometry,
  particles: Particle[],
  nodeIndices: number[],
  radius: number
) {
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const normAttr = geo.attributes.normal as THREE.BufferAttribute;
  const pos = posAttr.array as Float32Array;
  const norm = normAttr.array as Float32Array;
  const ringVerts = ROPE_RADIAL + 1;

  for (let s = 0; s < nodeIndices.length; s++) {
    const p = particles[nodeIndices[s]];
    const prev = particles[nodeIndices[Math.max(0, s - 1)]];
    const next = particles[nodeIndices[Math.min(nodeIndices.length - 1, s + 1)]];

    // Tangent vector along rope
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    let tz = next.z - prev.z;
    const tLen = Math.hypot(tx, ty, tz) || 1;
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;

    // Build orthonormal frame (N, B) perpendicular to tangent
    let nx = -ty;
    let ny = tx;
    let nz = 0;
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen < 0.001) {
      nx = 0;
      ny = 0;
      nz = 1;
    } else {
      nx /= nLen;
      ny /= nLen;
    }
    const bx = ty * nz - tz * ny;
    const by = tz * nx - tx * nz;
    const bz = tx * ny - ty * nx;

    for (let r = 0; r <= ROPE_RADIAL; r++) {
      const angle = (r / ROPE_RADIAL) * Math.PI * 2;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const vx = nx * ca + bx * sa;
      const vy = ny * ca + by * sa;
      const vz = nz * ca + bz * sa;

      const idx = (s * ringVerts + r) * 3;
      pos[idx] = p.x + vx * radius;
      pos[idx + 1] = p.y + vy * radius;
      pos[idx + 2] = p.z + vz * radius;
      norm[idx] = vx;
      norm[idx + 1] = vy;
      norm[idx + 2] = vz;
    }
  }

  posAttr.needsUpdate = true;
  normAttr.needsUpdate = true;
}

export default function SpandukCloth() {
  const { lang } = useSite();
  const mountRef = useRef<HTMLDivElement>(null);
  const resetBannerRef = useRef<(() => void) | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [snapped, setSnapped] = useState(false);
  const [hihuuKey, setHihuuKey] = useState(0);

  const replayHihuu = useCallback(() => {
    setHihuuKey((k) => k + 1);
    playHihuu();
  }, []);

  const handleRehang = useCallback(() => {
    resetBannerRef.current?.();
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.03;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    camera.position.set(0, 0, 11.4);

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));

    const keyLight = new THREE.DirectionalLight(0xfff8eb, 1.4);
    keyLight.position.set(4.5, 5.5, 8.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdcebff, 0.52);
    fillLight.position.set(-5.0, -3.0, 5.0);
    scene.add(fillLight);

    // 1. Build Cloth Geometry & Unpinned 4-Corner Verlet Grid (corners held by live elastic ropes!)
    const cols = SEG_X + 1;
    const rows = SEG_Y + 1;
    const clothVertCount = cols * rows;
    const geometry = new THREE.PlaneGeometry(CLOTH_W, CLOTH_H, SEG_X, SEG_Y);

    const particles: Particle[] = [];
    const constraints: Constraint[] = [];
    const posAttr = geometry.attributes.position as THREE.BufferAttribute;

    const topLeftIdx = 0;
    const topRightIdx = SEG_X;
    const bottomLeftIdx = SEG_Y * cols;
    const bottomRightIdx = SEG_Y * cols + SEG_X;
    const cornerIndices = new Set([topLeftIdx, topRightIdx, bottomLeftIdx, bottomRightIdx]);

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const px = posAttr.getX(idx);
        const py = posAttr.getY(idx);
        particles.push({
          x: px,
          y: py,
          z: 0,
          ox: px,
          oy: py,
          oz: 0,
          rx: px,
          ry: py,
          pinned: false,
          isCorner: cornerIndices.has(idx),
        });
      }
    }

    const dxRest = CLOTH_W / SEG_X;
    const dyRest = CLOTH_H / SEG_Y;
    const diagRest = Math.hypot(dxRest, dyRest);

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        // Slightly elastic cloth stiffness (0.78) so pulling stretches smoothly like real fabric!
        if (x < SEG_X) constraints.push({ a: idx, b: idx + 1, rest: dxRest, stiffness: 0.78 });
        if (y < SEG_Y) constraints.push({ a: idx, b: idx + cols, rest: dyRest, stiffness: 0.78 });
        if (x < SEG_X && y < SEG_Y) {
          constraints.push({ a: idx, b: idx + cols + 1, rest: diagRest, stiffness: 0.65 });
          constraints.push({ a: idx + 1, b: idx + cols, rest: diagRest, stiffness: 0.65 });
        }
        if (x < SEG_X - 1) constraints.push({ a: idx, b: idx + 2, rest: dxRest * 2, stiffness: 0.45 });
        if (y < SEG_Y - 1) constraints.push({ a: idx, b: idx + cols * 2, rest: dyRest * 2, stiffness: 0.45 });
      }
    }

    // 2. Build 4 LIVE FLEXIBLE VERLET ROPES coupled directly to the 4 cloth corners!
    const ropeMat = new THREE.MeshStandardMaterial({
      color: 0x8b6f47,
      roughness: 0.92,
      metalness: 0.02,
    });
    const knotMat = new THREE.MeshStandardMaterial({
      color: 0x6b5333,
      roughness: 0.95,
    });
    const knotGeo = new THREE.TorusGeometry(0.078, 0.028, 10, 18);

    const cornerAnchors = [
      { cornerIdx: topLeftIdx, ax: -14.8, ay: CLOTH_H / 2 + 0.95, az: -0.3 },
      { cornerIdx: topRightIdx, ax: 14.8, ay: CLOTH_H / 2 + 0.95, az: -0.3 },
      { cornerIdx: bottomLeftIdx, ax: -14.8, ay: -CLOTH_H / 2 - 0.85, az: -0.3 },
      { cornerIdx: bottomRightIdx, ax: 14.8, ay: -CLOTH_H / 2 - 0.85, az: -0.3 },
    ];

    const ropes: RopeChain[] = [];

    for (const { cornerIdx, ax, ay, az } of cornerAnchors) {
      const cp = particles[cornerIdx];
      const nodeIndices: number[] = [];
      const constraintIndices: number[] = [];

      // Create ROPE_NODES - 1 rope particles (0 = wall anchor pinned, 1..N-2 = free rope segments)
      // and connect the final segment directly to `cornerIdx` in the cloth!
      for (let s = 0; s < ROPE_NODES - 1; s++) {
        const t = s / (ROPE_NODES - 1);
        const rx = ax + (cp.x - ax) * t;
        const ry = ay + (cp.y - ay) * t;
        const rz = az + (cp.z - az) * t;
        const pIdx = particles.length;
        particles.push({
          x: rx,
          y: ry,
          z: rz,
          ox: rx,
          oy: ry,
          oz: rz,
          rx,
          ry,
          pinned: s === 0, // Only the outer wall anchor is pinned!
        });
        nodeIndices.push(pIdx);
      }
      nodeIndices.push(cornerIdx);

      // Connect each rope link with slightly elastic bungee-rope tension (rest = 0.985 * natural length)
      const totalDist = Math.hypot(cp.x - ax, cp.y - ay, cp.z - az);
      const segRest = (totalDist / (ROPE_NODES - 1)) * 0.985;
      for (let s = 0; s < nodeIndices.length - 1; s++) {
        constraintIndices.push(constraints.length);
        constraints.push({
          a: nodeIndices[s],
          b: nodeIndices[s + 1],
          rest: segRest,
          stiffness: 0.72, // Flexible elastic rope stretch!
          isCornerLink: s === nodeIndices.length - 2,
        });
      }

      const geo = createDynamicRopeGeo(ROPE_NODES, ROPE_RADIAL);
      const mesh = new THREE.Mesh(geo, ropeMat);
      scene.add(mesh);

      const knot = new THREE.Mesh(knotGeo, knotMat);
      scene.add(knot);

      ropes.push({
        cornerIdx,
        nodeIndices,
        constraintIndices,
        side: ax < 0 ? -1 : 1,
        anchorX: ax,
        anchorY: ay,
        anchorZ: az,
        mesh,
        geo,
        knot,
      });
    }

    // 3. Cloth Material
    const loader = new THREE.TextureLoader();
    const colorMap = loader.load("/spanduk-warkop.jpg", (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
    });
    const bumpMap = createCottonWeaveBump();

    const material = new THREE.MeshStandardMaterial({
      map: colorMap,
      bumpMap,
      bumpScale: 0.022,
      roughness: 0.9,
      metalness: 0.01,
      side: THREE.DoubleSide,
    });
    const clothMesh = new THREE.Mesh(geometry, material);
    scene.add(clothMesh);

    // 4. Click & Drag Interaction on BOTH the Cloth AND the 4 Flexible Ropes!
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitPoint = new THREE.Vector3();
    let grabbedIdx = -1;
    let grabbedX = 0;
    let grabbedY = 0;
    let lastWorldX = 0;
    let lastWorldY = 0;
    let isTouchGrab = false;
    let isSnapped = false;
    let strain = 0;
    let inView = true;

    function triggerSnap(pullDirX: number, pullDirY: number) {
      if (isSnapped) return;
      isSnapped = true;
      strain = 0;
      grabbedIdx = -1;
      isTouchGrab = false;
      setGrabbing(false);
      setSnapped(true);
      setHihuuKey((k) => k + 1);

      playRopeSnap();
      // Sample-accurate Web Audio scheduling (no setTimeout autoplay block on mobile!)
      playHihuu(0.14);

      // Give the cloth a dramatic downward + flutter impulse as all 4 ropes tear loose
      for (let i = 0; i < clothVertCount; i++) {
        const p = particles[i];
        const edgeJitter = (Math.random() - 0.5) * 0.04;
        p.ox = p.x - pullDirX * 0.035 - edgeJitter;
        p.oy = p.y + 0.065 + Math.abs(pullDirY) * 0.025;
        p.oz = p.z - (0.04 + (p.ry / CLOTH_H) * 0.05);
      }

      // Let the 4 severed rope tails recoil outward toward the wall edges and drop under gravity
      for (const rope of ropes) {
        for (let s = 1; s < rope.nodeIndices.length - 1; s++) {
          const rp = particles[rope.nodeIndices[s]];
          rp.ox = rp.x - rope.side * 0.08;
          rp.oy = rp.y + 0.05;
        }
      }
    }

    function resetBanner() {
      isSnapped = false;
      strain = 0;
      grabbedIdx = -1;
      isTouchGrab = false;
      setGrabbing(false);
      setSnapped(false);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x = p.rx;
        p.y = p.ry + (i < clothVertCount ? 0.55 : 0);
        p.z = 0;
        p.ox = p.x;
        p.oy = p.y;
        p.oz = 0;
      }
      playWoosh(18);
    }
    resetBannerRef.current = resetBanner;

    function getWorldPoint(clientX: number, clientY: number): THREE.Vector3 | null {
      if (!container) return null;
      const rect = container.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const ok = raycaster.ray.intersectPlane(dragPlane, hitPoint);
      return ok ? hitPoint : null;
    }

    function findGrabParticle(pt: THREE.Vector3, maxRadius: number): number {
      let bestIdx = -1;
      let bestDist = maxRadius;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.pinned) continue;
        const d = Math.hypot(p.x - pt.x, p.y - pt.y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    }

    function startGrab(pt: THREE.Vector3, bestIdx: number, touch: boolean) {
      grabbedIdx = bestIdx;
      grabbedX = pt.x;
      grabbedY = pt.y;
      lastWorldX = pt.x;
      lastWorldY = pt.y;
      isTouchGrab = touch;
      setGrabbing(true);
      playClick();
      preloadHihuu();

      // Tactile ripple impulse on grab
      const pokeRadius = 1.6;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.pinned) continue;
        const dist = Math.hypot(p.x - pt.x, p.y - pt.y);
        if (dist < pokeRadius) {
          const falloff = 1 - dist / pokeRadius;
          p.z -= 0.18 * falloff;
        }
      }
    }

    // Mouse / Pen pointer events (touch is handled cleanly via native touch* listeners below)
    function onPointerDown(e: PointerEvent) {
      if (isSnapped || e.pointerType === "touch") return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const pt = getWorldPoint(e.clientX, e.clientY);
      if (!pt) return;

      const bestIdx = findGrabParticle(pt, 1.15);
      if (bestIdx !== -1) {
        startGrab(pt, bestIdx, false);
        container!.setPointerCapture(e.pointerId);
      }
    }

    function onPointerMove(e: PointerEvent) {
      if (grabbedIdx === -1 || isTouchGrab || e.pointerType === "touch") return;
      const pt = getWorldPoint(e.clientX, e.clientY);
      if (!pt) return;

      lastWorldX = pt.x;
      lastWorldY = pt.y;
      grabbedX = pt.x;
      grabbedY = pt.y;
    }

    function onPointerUp(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      if (grabbedIdx !== -1) {
        grabbedIdx = -1;
        setGrabbing(false);
        playWoosh(20);
        if (container?.hasPointerCapture(e.pointerId)) {
          container.releasePointerCapture(e.pointerId);
        }
      }
    }

    // Mobile Touch Events: touching directly on the cloth or ropes grabs & pulls in ALL directions,
    // while touching empty whitespace outside the banner still scrolls the page smoothly!
    function onTouchStart(e: TouchEvent) {
      if (isSnapped || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const pt = getWorldPoint(touch.clientX, touch.clientY);
      if (!pt) return;

      const bestIdx = findGrabParticle(pt, 1.25);
      if (bestIdx !== -1) {
        startGrab(pt, bestIdx, true);
      }
    }

    function onTouchMove(e: TouchEvent) {
      if (grabbedIdx === -1 || !isTouchGrab || e.touches.length !== 1) return;
      // Prevent vertical page scroll ONLY while actively pulling the cloth/rope!
      e.preventDefault();
      const touch = e.touches[0];
      const pt = getWorldPoint(touch.clientX, touch.clientY);
      if (!pt) return;

      lastWorldX = pt.x;
      lastWorldY = pt.y;
      grabbedX = pt.x;
      grabbedY = pt.y;
    }

    function onTouchEnd() {
      if (grabbedIdx !== -1 && isTouchGrab) {
        grabbedIdx = -1;
        isTouchGrab = false;
        setGrabbing(false);
        playWoosh(20);
      }
    }

    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerup", onPointerUp);
    container.addEventListener("pointercancel", onPointerUp);
    container.addEventListener("touchstart", onTouchStart, { passive: true });
    container.addEventListener("touchmove", onTouchMove, { passive: false });
    container.addEventListener("touchend", onTouchEnd, { passive: true });
    container.addEventListener("touchcancel", onTouchEnd, { passive: true });

    function onResize() {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      const fovRad = (camera.fov * Math.PI) / 180;
      const fitHeightZ = (CLOTH_H * 1.24) / (2 * Math.tan(fovRad / 2));
      const fitWidthZ = (CLOTH_W * 1.26) / (2 * Math.tan(fovRad / 2) * camera.aspect);
      camera.position.z = Math.max(fitHeightZ, fitWidthZ);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);

      // Keep the 4 rope wall anchors ALWAYS outside the visible viewport edges (even on ultrawide monitors!)
      const visibleHalfW = camera.position.z * Math.tan(fovRad / 2) * camera.aspect;
      const anchorHalfW = Math.max(CLOTH_W * 0.5 + 3.0, visibleHalfW + 1.1);
      for (const rope of ropes) {
        rope.anchorX = rope.side * anchorHalfW;
        const cp = particles[rope.cornerIdx];
        const totalDist = Math.hypot(cp.rx - rope.anchorX, cp.ry - rope.anchorY, -rope.anchorZ);
        const segRest = (totalDist / (ROPE_NODES - 1)) * 0.985;

        for (let s = 0; s < ROPE_NODES - 1; s++) {
          const t = s / (ROPE_NODES - 1);
          const rx = rope.anchorX + (cp.rx - rope.anchorX) * t;
          const ry = rope.anchorY + (cp.ry - rope.anchorY) * t;
          const rp = particles[rope.nodeIndices[s]];
          rp.rx = rx;
          rp.ry = ry;
          if (s === 0) {
            rp.x = rx;
            rp.y = ry;
            rp.z = rope.anchorZ;
            rp.ox = rx;
            rp.oy = ry;
            rp.oz = rope.anchorZ;
          } else if (!isSnapped) {
            rp.x = rx;
            rp.y = ry;
            rp.ox = rx;
            rp.oy = ry;
          }
        }
        for (const cIdx of rope.constraintIndices) {
          constraints[cIdx].rest = segRest;
        }
      }
    }
    onResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "120px" }
    );
    io.observe(container);

    let rafId = 0;
    let time = 0;
    const DAMPING = 0.935;
    const GRAVITY = -0.0005;

    function stepPhysics() {
      time += 0.011;
      const isDragging = grabbedIdx !== -1 && !isSnapped;

      // When snapped, ZERO restoring force on both cloth AND ropes so broken ropes hang limp under gravity
      // instead of floating horizontally in mid-air!
      const clothRestore = isSnapped ? 0 : isDragging ? 0.0045 : 0.017;
      const cornerRestore = isSnapped ? 0 : isDragging ? 0.012 : 0.065;
      const ropeRestore = isSnapped ? 0 : isDragging ? 0.003 : 0.014;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.pinned) continue;

        const isRopeNode = i >= clothVertCount;
        const damp = isSnapped ? (isRopeNode ? 0.972 : 0.986) : DAMPING;

        const vx = (p.x - p.ox) * damp;
        const vy = (p.y - p.oy) * damp;
        const vz = (p.z - p.oz) * damp;

        p.ox = p.x;
        p.oy = p.y;
        p.oz = p.z;

        // Subtle calm evening breeze (or natural droop sway when snapped)
        const gentleWave = isRopeNode
          ? isSnapped
            ? Math.sin(p.ry * 0.6 + time * 2.0) * 0.0008
            : Math.sin(p.rx * 0.4 + time * 1.1) * 0.0006
          : isSnapped
            ? Math.sin(p.rx * 0.9 + time * 5.2) * 0.0045
            : Math.sin(p.rx * 0.55 + time * 1.25) * Math.cos(p.ry * 0.5 + time * 0.8) * 0.0014 +
              Math.sin(p.rx * 1.1 - time * 1.65) * 0.0006;

        const k = isRopeNode ? ropeRestore : p.isCorner ? cornerRestore : clothRestore;
        const restoreX = (p.rx - p.x) * k;
        const restoreY = (p.ry - p.y) * k;
        const restoreZ = -p.z * (k * 0.55);
        const grav = isSnapped ? (isRopeNode ? -0.0125 : -0.0145) : GRAVITY;

        p.x += vx + restoreX;
        p.y += vy + grav + restoreY;
        p.z += vz + gentleWave + restoreZ;
      }

      // Apply generous, stretchy Gaussian grab pull around the grabbed point + sustained-strain snap detection!
      if (isDragging) {
        const gp = particles[grabbedIdx];
        const rawDx = grabbedX - gp.rx;
        const rawDy = grabbedY - gp.ry;
        const rawPullMag = Math.hypot(rawDx, rawDy);

        // Require an intentional strong pull (not accidental gentle tugs) to build strain & snap!
        const strainStart = isTouchGrab ? 2.65 : 3.5;
        const hardYankSnap = isTouchGrab ? 4.8 : 6.2;

        if (rawPullMag > strainStart) {
          const excess = (rawPullMag - strainStart) / (hardYankSnap - strainStart);
          strain = Math.min(1, strain + 0.018 + excess * 0.055);
        } else {
          strain = Math.max(0, strain - 0.045);
        }

        if (strain >= 1 || rawPullMag >= hardYankSnap) {
          triggerSnap(rawDx / Math.max(rawPullMag, 0.01), rawDy / Math.max(rawPullMag, 0.01));
        } else {
          const pullDx = Math.max(-4.2, Math.min(4.2, rawDx));
          const pullDy = Math.max(-3.4, Math.min(3.4, rawDy));
          const targetX = gp.rx + pullDx * 0.88;
          const targetY = gp.ry + pullDy * 0.88;
          const pullMag = Math.hypot(pullDx, pullDy);
          const targetZ = Math.min(1.6, 0.42 + pullMag * 0.32);

          // High-tension micro-tremor warns the user right before the ropes snap!
          const shakeX = strain > 0.12 ? (Math.random() - 0.5) * 0.14 * strain : 0;
          const shakeY = strain > 0.12 ? (Math.random() - 0.5) * 0.14 * strain : 0;

          // Smooth area-grab stretches a natural pocket of fabric/rope instead of a single sharp spike
          const grabRadius = grabbedIdx >= clothVertCount ? 1.1 : 1.75;
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            if (p.pinned) continue;
            const d = Math.hypot(p.rx - gp.rx, p.ry - gp.ry);
            if (d < grabRadius) {
              const influence = Math.pow(1 - d / grabRadius, 1.4);
              const desiredX = p.rx + (targetX - gp.rx) * influence + shakeX * influence;
              const desiredY = p.ry + (targetY - gp.ry) * influence + shakeY * influence;
              const desiredZ = targetZ * influence;
              p.x += (desiredX - p.x) * (0.38 * influence + 0.12);
              p.y += (desiredY - p.y) * (0.38 * influence + 0.12);
              p.z += (desiredZ - p.z) * (0.35 * influence + 0.1);
            }
          }

          // Pin exact center vertex tightly to cursor target
          gp.x += (targetX + shakeX - gp.x) * 0.65;
          gp.y += (targetY + shakeY - gp.y) * 0.65;
          gp.z += (targetZ - gp.z) * 0.55;
          gp.ox = gp.x - (lastWorldX - gp.x) * 0.05;
          gp.oy = gp.y - (lastWorldY - gp.y) * 0.05;
        }
      } else {
        strain = Math.max(0, strain - 0.06);
      }

      // Fewer iterations during drag allows realistic stretchy give; tighter at rest for crisp tautness
      const passes = isSnapped ? 3 : isDragging ? 4 : 7;
      for (let iter = 0; iter < passes; iter++) {
        for (let i = 0; i < constraints.length; i++) {
          const c = constraints[i];
          if (isSnapped && c.isCornerLink) continue; // Ropes severed from cloth!

          const a = particles[c.a];
          const b = particles[c.b];

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dz = b.z - a.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.0001;
          const diff = ((dist - c.rest) / dist) * (isDragging ? c.stiffness * 0.72 : c.stiffness);

          const aFixed = a.pinned;
          const bFixed = b.pinned;

          if (!aFixed && !bFixed) {
            const half = diff * 0.5;
            a.x += dx * half;
            a.y += dy * half;
            a.z += dz * half;
            b.x -= dx * half;
            b.y -= dy * half;
            b.z -= dz * half;
          } else if (!aFixed && bFixed) {
            a.x += dx * diff;
            a.y += dy * diff;
            a.z += dz * diff;
          } else if (aFixed && !bFixed) {
            b.x -= dx * diff;
            b.y -= dy * diff;
            b.z -= dz * diff;
          }
        }
      }

      // Update cloth mesh vertices & normals
      for (let i = 0; i < clothVertCount; i++) {
        const p = particles[i];
        posAttr.setXYZ(i, p.x, p.y, p.z);
      }
      posAttr.needsUpdate = true;
      geometry.computeVertexNormals();

      // Update all 4 flexible 3D rope meshes & corner knots in real time!
      for (const rope of ropes) {
        // When snapped, stop drawing the final link to the falling cloth corner so the torn rope dangles from the wall!
        const activeNodes = isSnapped ? rope.nodeIndices.slice(0, -1) : rope.nodeIndices;
        if (isSnapped) {
          // Pad last ring onto the severed rope tip so the dynamic cylinder stays clean
          const padded = [...activeNodes, activeNodes[activeNodes.length - 1]];
          updateDynamicRopeGeo(rope.geo, particles, padded, 0.028);
        } else {
          updateDynamicRopeGeo(rope.geo, particles, rope.nodeIndices, 0.028);
        }
        const cp = particles[rope.cornerIdx];
        rope.knot.position.set(cp.x, cp.y, cp.z + 0.012);
        rope.knot.rotation.y = cp.x < 0 ? 0.35 : -0.35;
      }
    }

    function animate() {
      rafId = requestAnimationFrame(animate);
      if (!inView) return;
      if (!reducedMotion) stepPhysics();
      renderer.render(scene, camera);
    }

    for (let s = 0; s < 30; s++) stepPhysics();
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resetBannerRef.current = null;
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointercancel", onPointerUp);
      container.removeEventListener("touchstart", onTouchStart);
      container.removeEventListener("touchmove", onTouchMove);
      container.removeEventListener("touchend", onTouchEnd);
      container.removeEventListener("touchcancel", onTouchEnd);
      ro.disconnect();
      io.disconnect();
      geometry.dispose();
      material.dispose();
      colorMap.dispose();
      bumpMap.dispose();
      ropeMat.dispose();
      knotMat.dispose();
      knotGeo.dispose();
      ropes.forEach((r) => r.geo.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full overflow-visible">
      <div className="relative h-[clamp(16rem,62vw,34rem)] w-full md:h-[clamp(24rem,calc(100svh-120px),52rem)]">
        {/* Easter Egg revealed behind the torn spanduk! */}
        {snapped && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center">
            <button
              type="button"
              data-no-sfx
              onClick={replayHihuu}
              className="group cursor-pointer select-none focus:outline-none"
              aria-label="Play HIHUU sound again"
            >
              <div
                key={hihuuKey}
                className="flex items-center justify-center gap-1 text-[clamp(3.6rem,13vw,9.5rem)] font-black leading-none tracking-[-0.04em] text-fg drop-shadow-[0_10px_28px_rgba(20,7,0,0.16)] transition-transform duration-200 group-active:scale-95"
              >
                {"HIHUU".split("").map((ch, idx) => (
                  <span
                    key={`${hihuuKey}-${idx}`}
                    className="hihuu-letter"
                    style={{
                      animationDelay: `${idx * 65}ms, ${620 + idx * 90}ms`,
                      color:
                        idx === 0
                          ? "#e63946"
                          : idx === 1
                            ? "#f77f00"
                            : idx === 2
                              ? "#2a9d8f"
                              : idx === 3
                                ? "#2563eb"
                                : "#9333ea",
                    }}
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </button>

            <button
              type="button"
              onClick={handleRehang}
              className="btn-glow mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-medium text-fg shadow-sm transition-transform duration-300 hover:scale-105"
            >
              <span>↺</span>
              <span>
                {lang === "id" ? "Pasang lagi spanduknya" : "Re-hang the banner"}
              </span>
            </button>
          </div>
        )}

        <div
          ref={mountRef}
          className={`relative z-20 h-full w-full touch-pan-y select-none ${
            snapped
              ? "pointer-events-none"
              : grabbing
                ? "cursor-grabbing"
                : "cursor-pointer"
          }`}
          aria-label="Interactive 3D Pecel Lele cloth banner with flexible corner ropes"
        />
      </div>
      <p className="mt-1 text-center text-xs text-muted md:-mt-4">
        {snapped
          ? lang === "id"
            ? "Yah putus! Klik HIHUU buat denger lagi"
            : "Oops it snapped! Click HIHUU to replay"
          : lang === "id"
            ? "Tarik kain atau talinya (jangan kekencengan 👀)"
            : "Pull the cloth or ropes (don't pull too hard 👀)"}
      </p>
    </div>
  );
}
