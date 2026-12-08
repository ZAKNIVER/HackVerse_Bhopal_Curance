"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const GRID_RES = 80; // 6,400 particles
const GRID_SPAN = 14.0;

const HOTSPOTS: Array<{ x: number; z: number; radius: number }> = [
  { x: -2.4, z: 1.2, radius: 1.6 },
  { x: 2.6, z: -0.9, radius: 1.5 },
  { x: 0.4, z: -2.6, radius: 1.5 },
];

function ParticleTopographyField() {
  const pointsRef = useRef<THREE.Points>(null);
  const smoothPointer = useRef(new THREE.Vector2(99, 99));

  const { basePositions, baseHeights, baseColors, hotspotWeights } = useMemo(() => {
    const count = GRID_RES * GRID_RES;
    const pos = new Float32Array(count * 3);
    const heights = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const hWeights = new Float32Array(count);

    const lowColor = new THREE.Color("#1E3A46");
    const ridgeColor = new THREE.Color("#CBD5E1");
    const mintColor = new THREE.Color("#2DD4BF");
    const goldColor = new THREE.Color("#F5C451");
    const tmp = new THREE.Color();

    let idx = 0;
    for (let ix = 0; ix < GRID_RES; ix++) {
      for (let iz = 0; iz < GRID_RES; iz++) {
        const u = ix / (GRID_RES - 1) - 0.5;
        const v = iz / (GRID_RES - 1) - 0.5;
        const x = u * GRID_SPAN;
        const z = v * GRID_SPAN;

        const terrain =
          Math.sin(x * 0.55) * Math.cos(z * 0.52) * 0.65 +
          Math.sin((x + z) * 0.95) * 0.25;

        const cellX = Math.floor((x + 7.5) * 1.1);
        const cellZ = Math.floor((z + 7.5) * 1.1);
        const streetX = Math.abs(((x + 7.5) * 1.1) % 1 - 0.5) < 0.35 ? 1 : 0;
        const streetZ = Math.abs(((z + 7.5) * 1.1) % 1 - 0.5) < 0.35 ? 1 : 0;
        const hash =
          Math.abs(Math.sin(cellX * 12.9898 + cellZ * 78.233) * 43758.5453) % 1;
        const block = streetX && streetZ && hash > 0.42 ? (hash - 0.4) * 1.4 : 0;

        let hw = 0;
        for (const hs of HOTSPOTS) {
          const d = Math.hypot(x - hs.x, z - hs.z);
          if (d < hs.radius) {
            hw = Math.max(hw, Math.pow(1 - d / hs.radius, 1.8));
          }
        }

        const y = -1.1 + terrain * 0.7 + block * 0.8 + hw * 1.05;

        pos[idx * 3] = x;
        pos[idx * 3 + 1] = y;
        pos[idx * 3 + 2] = z;
        heights[idx] = y;
        hWeights[idx] = hw;

        const norm = THREE.MathUtils.clamp((y + 1.4) / 2.6, 0, 1);
        tmp.copy(lowColor).lerp(ridgeColor, Math.pow(norm, 1.35));
        if (norm > 0.68) {
          tmp.lerp(mintColor, 0.35);
        }
        if (hw > 0.05) {
          tmp.lerp(goldColor, THREE.MathUtils.clamp(hw * 1.45, 0, 1));
        }

        colors[idx * 3] = tmp.r;
        colors[idx * 3 + 1] = tmp.g;
        colors[idx * 3 + 2] = tmp.b;
        idx++;
      }
    }

    return {
      basePositions: pos,
      baseHeights: heights,
      baseColors: colors,
      hotspotWeights: hWeights,
    };
  }, []);

  const dynamicPositions = useMemo(
    () => new Float32Array(basePositions),
    [basePositions]
  );

  useFrame((state) => {
    const pts = pointsRef.current;
    if (!pts) return;

    const t = state.clock.getElapsedTime();
    const targetX = state.pointer.x * 5.2;
    const targetZ = -state.pointer.y * 4.4;
    smoothPointer.current.x = THREE.MathUtils.lerp(
      smoothPointer.current.x,
      targetX,
      0.06
    );
    smoothPointer.current.y = THREE.MathUtils.lerp(
      smoothPointer.current.y,
      targetZ,
      0.06
    );

    const px = smoothPointer.current.x;
    const pz = smoothPointer.current.y;
    const posAttr = pts.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    for (let i = 0; i < baseHeights.length; i++) {
      const bx = basePositions[i * 3];
      const by = baseHeights[i];
      const bz = basePositions[i * 3 + 2];
      const hw = hotspotWeights[i];

      const wave =
        Math.sin(bx * 0.5 + t * 0.8) * Math.cos(bz * 0.5 + t * 0.65) * 0.08;
      const pulse = hw * Math.sin(t * 2.6 + bx) * 0.18;

      const dx = bx - px;
      const dz = bz - pz;
      const dist = Math.hypot(dx, dz);
      let bendY = 0;
      if (dist < 2.2 && dist > 0.001) {
        const falloff = 1 - dist / 2.2;
        bendY = falloff * 0.55 + Math.sin(dist * 4.5 - t * 4.0) * 0.1 * falloff;
      }

      arr[i * 3] = bx;
      arr[i * 3 + 1] = by + wave + pulse + bendY;
      arr[i * 3 + 2] = bz;
    }

    posAttr.needsUpdate = true;
    pts.rotation.y = state.pointer.x * 0.06 + Math.sin(t * 0.1) * 0.04;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[dynamicPositions, 3]} />
        <bufferAttribute attach="attributes-color" args={[baseColors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.046}
        vertexColors
        transparent
        opacity={0.78}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

export default function NagarHeroScene() {
  return (
    <div className="relative h-full w-full select-none" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 3.4, 8.8], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        className="h-full w-full"
      >
        <ParticleTopographyField />
      </Canvas>
    </div>
  );
}
