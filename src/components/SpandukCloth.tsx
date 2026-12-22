"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useSite } from "./SiteProvider";
import { playClick, playWoosh } from "@/lib/sfx";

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
};

type RopeChain = {
  cornerIdx: number;
  nodeIndices: number[];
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
  const [grabbing, setGrabbing] = useState(false);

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
        constraints.push({
          a: nodeIndices[s],
          b: nodeIndices[s + 1],
          rest: segRest,
          stiffness: 0.72, // Flexible elastic rope stretch!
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
    let inView = true;

    function getWorldPoint(clientX: number, clientY: number): THREE.Vector3 | null {
      if (!container) return null;
      const rect = container.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const ok = raycaster.ray.intersectPlane(dragPlane, hitPoint);
      return ok ? hitPoint : null;
    }

    function onPointerDown(e: PointerEvent) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const pt = getWorldPoint(e.clientX, e.clientY);
      if (!pt) return;

      // On touch screens, never hijack pointer capture so vertical page scrolling stays 100% smooth!
      // Instead, tapping the banner sends a satisfying physical ripple poke across the cloth.
      if (e.pointerType === "touch") {
        const pokeRadius = 2.0;
        let hitCloth = false;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.pinned) continue;
          const dist = Math.hypot(p.x - pt.x, p.y - pt.y);
          if (dist < pokeRadius) {
            hitCloth = true;
            const falloff = 1 - dist / pokeRadius;
            p.z -= 0.32 * falloff;
          }
        }
        if (hitCloth) playClick();
        return;
      }

      // Desktop mouse/pen: grab & stretch cloth or any of the 4 flexible ropes
      let bestIdx = -1;
      let bestDist = 1.15;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.pinned) continue;
        const d = Math.hypot(p.x - pt.x, p.y - pt.y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1) {
        grabbedIdx = bestIdx;
        grabbedX = pt.x;
        grabbedY = pt.y;
        lastWorldX = pt.x;
        lastWorldY = pt.y;
        container!.setPointerCapture(e.pointerId);
        setGrabbing(true);
        playClick();

        // Tactile ripple impulse on click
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
    }

    function onPointerMove(e: PointerEvent) {
      if (grabbedIdx === -1) return;
      const pt = getWorldPoint(e.clientX, e.clientY);
      if (!pt) return;

      lastWorldX = pt.x;
      lastWorldY = pt.y;
      grabbedX = pt.x;
      grabbedY = pt.y;
    }

    function onPointerUp(e: PointerEvent) {
      if (grabbedIdx !== -1) {
        grabbedIdx = -1;
        setGrabbing(false);
        playWoosh(20);
        if (container?.hasPointerCapture(e.pointerId)) {
          container.releasePointerCapture(e.pointerId);
        }
      }
    }

    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerup", onPointerUp);
    container.addEventListener("pointercancel", onPointerUp);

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
      const isDragging = grabbedIdx !== -1;

      // Soften elastic restoring tension while actively dragging so BOTH cloth & ropes stretch dramatically!
      const clothRestore = isDragging ? 0.0045 : 0.017;
      const cornerRestore = isDragging ? 0.012 : 0.065;
      const ropeRestore = isDragging ? 0.003 : 0.014;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.pinned) continue;

        const vx = (p.x - p.ox) * DAMPING;
        const vy = (p.y - p.oy) * DAMPING;
        const vz = (p.z - p.oz) * DAMPING;

        p.ox = p.x;
        p.oy = p.y;
        p.oz = p.z;

        const isRopeNode = i >= clothVertCount;

        // Subtle calm evening breeze
        const gentleWave = isRopeNode
          ? Math.sin(p.rx * 0.4 + time * 1.1) * 0.0006
          : Math.sin(p.rx * 0.55 + time * 1.25) * Math.cos(p.ry * 0.5 + time * 0.8) * 0.0014 +
            Math.sin(p.rx * 1.1 - time * 1.65) * 0.0006;

        const k = isRopeNode ? ropeRestore : p.isCorner ? cornerRestore : clothRestore;
        const restoreX = (p.rx - p.x) * k;
        const restoreY = (p.ry - p.y) * k;
        const restoreZ = -p.z * (k * 0.55);

        p.x += vx + restoreX;
        p.y += vy + GRAVITY + restoreY;
        p.z += vz + gentleWave + restoreZ;
      }

      // Apply generous, stretchy Gaussian grab pull around the grabbed point!
      if (isDragging) {
        const gp = particles[grabbedIdx];
        const pullDx = Math.max(-3.0, Math.min(3.0, grabbedX - gp.rx));
        const pullDy = Math.max(-2.3, Math.min(2.3, grabbedY - gp.ry));
        const targetX = gp.rx + pullDx * 0.92;
        const targetY = gp.ry + pullDy * 0.92;
        const pullMag = Math.hypot(pullDx, pullDy);
        const targetZ = Math.min(1.45, 0.45 + pullMag * 0.35);

        // Smooth area-grab stretches a natural pocket of fabric/rope instead of a single sharp spike
        const grabRadius = grabbedIdx >= clothVertCount ? 1.1 : 1.75;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.pinned) continue;
          const d = Math.hypot(p.rx - gp.rx, p.ry - gp.ry);
          if (d < grabRadius) {
            const influence = Math.pow(1 - d / grabRadius, 1.4);
            const desiredX = p.rx + (targetX - gp.rx) * influence;
            const desiredY = p.ry + (targetY - gp.ry) * influence;
            const desiredZ = targetZ * influence;
            p.x += (desiredX - p.x) * (0.38 * influence + 0.12);
            p.y += (desiredY - p.y) * (0.38 * influence + 0.12);
            p.z += (desiredZ - p.z) * (0.35 * influence + 0.1);
          }
        }

        // Pin exact center vertex tightly to cursor target
        gp.x += (targetX - gp.x) * 0.65;
        gp.y += (targetY - gp.y) * 0.65;
        gp.z += (targetZ - gp.z) * 0.55;
        gp.ox = gp.x - (lastWorldX - gp.x) * 0.05;
        gp.oy = gp.y - (lastWorldY - gp.y) * 0.05;
      }

      // Fewer iterations during drag allows realistic stretchy give; tighter at rest for crisp tautness
      const passes = isDragging ? 4 : 7;
      for (let iter = 0; iter < passes; iter++) {
        for (let i = 0; i < constraints.length; i++) {
          const c = constraints[i];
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
        updateDynamicRopeGeo(rope.geo, particles, rope.nodeIndices, 0.028);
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
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointercancel", onPointerUp);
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
      <div
        ref={mountRef}
        className={`relative h-[clamp(16rem,62vw,34rem)] w-full touch-pan-y select-none md:h-[clamp(24rem,calc(100svh-120px),52rem)] ${
          grabbing ? "cursor-grabbing" : "cursor-pointer"
        }`}
        aria-label="Interactive 3D Pecel Lele cloth banner with flexible corner ropes"
      />
      <p className="mt-1 text-center text-xs text-muted md:-mt-4">
        {lang === "id"
          ? "Klik & tarik kain atau talinya"
          : "Click & pull the cloth or ropes"}
      </p>
    </div>
  );
}
