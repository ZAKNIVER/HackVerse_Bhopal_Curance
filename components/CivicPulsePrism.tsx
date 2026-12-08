"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { CivicTicket, DEPARTMENT_META, Department } from "@/lib/types";

interface CivicPulsePrismProps {
  tickets: CivicTicket[];
  selectedDepartment?: Department | "ALL";
}

export default function CivicPulsePrism({
  tickets,
  selectedDepartment = "ALL",
}: CivicPulsePrismProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const ticketsRef = useRef<CivicTicket[]>(tickets);
  const selectedDeptRef = useRef<Department | "ALL">(selectedDepartment);

  useEffect(() => {
    ticketsRef.current = tickets;
  }, [tickets]);

  useEffect(() => {
    selectedDeptRef.current = selectedDepartment;
  }, [selectedDepartment]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 220;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 4.4, 7.6);
    camera.lookAt(0, 0.1, 0);

    const radarGroup = new THREE.Group();
    scene.add(radarGroup);

    const ringSpecs: Array<{ dept: Department; radius: number; color: number }> = [
      { dept: "ELECTRICITY_BOARD", radius: 1.25, color: 0xfb7185 },
      { dept: "SANITATION_NAGAR_NIGAM", radius: 2.0, color: 0xf5c451 },
      { dept: "PWD_DRAINAGE", radius: 2.75, color: 0x2dd4bf },
    ];

    const ringMats: Record<Department, THREE.LineBasicMaterial> = {} as Record<
      Department,
      THREE.LineBasicMaterial
    >;

    ringSpecs.forEach((spec) => {
      const pts: THREE.Vector3[] = [];
      const segments = 96;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        pts.push(
          new THREE.Vector3(
            Math.cos(theta) * spec.radius,
            0,
            Math.sin(theta) * spec.radius
          )
        );
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.72,
      });
      ringMats[spec.dept] = mat;
      radarGroup.add(new THREE.Line(geo, mat));
    });

    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3.0, 0, 0),
      new THREE.Vector3(3.0, 0, 0),
      new THREE.Vector3(0, 0, -3.0),
      new THREE.Vector3(0, 0, 3.0),
    ]);
    radarGroup.add(
      new THREE.LineSegments(
        axisGeo,
        new THREE.LineBasicMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.18,
        })
      )
    );

    const centerBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.07, 24),
      new THREE.MeshBasicMaterial({ color: 0xf5c451 })
    );
    radarGroup.add(centerBeacon);

    const sweepGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(2.75, 0.02, 0),
    ]);
    const sweepLine = new THREE.Line(
      sweepGeo,
      new THREE.LineBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.65,
      })
    );
    radarGroup.add(sweepLine);

    const barsGroup = new THREE.Group();
    radarGroup.add(barsGroup);

    const radiusMap: Record<Department, number> = {
      ELECTRICITY_BOARD: 1.25,
      SANITATION_NAGAR_NIGAM: 2.0,
      PWD_DRAINAGE: 2.75,
    };

    const rebuildBars = () => {
      while (barsGroup.children.length > 0) {
        barsGroup.remove(barsGroup.children[0]);
      }
      const list = ticketsRef.current;
      list.slice(0, 12).forEach((t, idx) => {
        const r = radiusMap[t.analysis.department];
        const angle = (idx / Math.max(list.length, 3)) * Math.PI * 2;
        const isResolved = t.status === "RESOLVED";
        const barH = isResolved
          ? 0.14
          : 0.24 + (t.analysis.severityScore / 100) * 0.52;
        const color = isResolved
          ? 0x34d399
          : t.analysis.priority === "P0_CRITICAL"
          ? 0xfb7185
          : 0xf5c451;

        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, barH, 0.11),
          new THREE.MeshBasicMaterial({ color })
        );
        bar.position.set(
          Math.cos(angle) * r,
          barH / 2,
          Math.sin(angle) * r
        );
        barsGroup.add(bar);
      });
    };

    rebuildBars();

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let lastHash = "";
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      const currentHash = ticketsRef.current
        .map((x) => `${x.id}:${x.status}`)
        .join("|");
      if (currentHash !== lastHash) {
        lastHash = currentHash;
        rebuildBars();
      }

      sweepLine.rotation.y = -t * 0.9;
      radarGroup.rotation.y = Math.sin(t * 0.25) * 0.15;

      const selected = selectedDeptRef.current;
      ringSpecs.forEach((s) => {
        const active = ticketsRef.current.some(
          (x) => x.analysis.department === s.dept && x.status !== "RESOLVED"
        );
        ringMats[s.dept].opacity =
          selected === "ALL" || selected === s.dept ? (active ? 0.95 : 0.45) : 0.18;
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      renderer.dispose();
    };
  }, []);

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const assignedCount = tickets.filter((t) => t.status === "ASSIGNED").length;
  const resolvedCount = tickets.filter((t) => t.status === "RESOLVED").length;

  return (
    <div className="glass-panel relative flex h-[230px] w-full flex-col overflow-hidden rounded-2xl">
      <div className="pointer-events-none flex items-center justify-between border-b border-white/[0.1] px-4 py-2.5">
        <div className="font-mono-sys text-xs uppercase tracking-[0.14em] text-[#F4F1EA]">
          CITY HORIZON RADAR
        </div>
        <div className="font-mono-sys flex items-center gap-3 text-[11px] uppercase tracking-[0.12em]">
          <span className="text-[#FB7185]">{openCount} OPEN</span>
          <span className="text-[#F5C451]">{assignedCount} ACTIVE</span>
          <span className="text-[#34D399]">{resolvedCount} CLOSED</span>
        </div>
      </div>

      <div ref={containerRef} className="min-h-0 flex-1 w-full" />

      <div className="font-mono-sys pointer-events-none flex items-center justify-between border-t border-white/[0.1] px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-[#94A3B8]">
        {(Object.keys(DEPARTMENT_META) as Department[]).map((dept) => (
          <div key={dept} className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: DEPARTMENT_META[dept].color }}
            />
            <span>{DEPARTMENT_META[dept].shortLabel}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
