"use client";

import React, { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { BHOPAL_MICRO_LOCATIONS } from "@/lib/geocode";
import { CivicTicket } from "@/lib/types";

interface GodsEyeMapProps {
  tickets: CivicTicket[];
  selectedTicket: CivicTicket | null;
  onSelectTicket?: (ticket: CivicTicket) => void;
  showRouteForSelected?: boolean;
  tall?: boolean;
}

const ZONE_PRESETS: Array<{ label: string; center: [number, number]; zoom: number }> = [
  { label: "MP Nagar", center: [77.4335, 23.2328], zoom: 15.6 },
  { label: "Zone 2", center: [77.4352, 23.2301], zoom: 16.0 },
  { label: "DB Mall", center: [77.4302, 23.2334], zoom: 16.0 },
  { label: "10 No. Mkt", center: [77.4316, 23.2163], zoom: 15.6 },
  { label: "Ashoka Gdn", center: [77.4375, 23.2582], zoom: 15.2 },
  { label: "Bhopal All", center: [77.425, 23.232], zoom: 12.8 },
];

async function fetchOsrmRoute(
  from: [number, number],
  to: [number, number]
): Promise<{ coords: Array<[number, number]>; isOsrm: boolean }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from[0]},${from[1]};${to[0]},${to[1]}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        routes?: Array<{ geometry?: { coordinates?: Array<[number, number]> } }>;
      };
      const coords = data.routes?.[0]?.geometry?.coordinates;
      if (coords && coords.length >= 2) {
        return { coords, isOsrm: true };
      }
    }
  } catch {
    clearTimeout(timer);
  }
  return { coords: [from, to], isOsrm: false };
}

export default function GodsEyeMap({
  tickets,
  selectedTicket,
  onSelectTicket,
  showRouteForSelected = false,
  tall = false,
}: GodsEyeMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const hubMarkersRef = useRef<maplibregl.Marker[]>([]);
  const [routeMode, setRouteMode] = useState<"none" | "osrm" | "fallback">("none");

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: "https://tiles.openfreemap.org/styles/positron",
      center: [77.4326, 23.2335],
      zoom: 14.5,
      pitch: 58,
      bearing: -16,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.NavigationControl({ visualizePitch: true }),
      "bottom-right"
    );

    map.on("load", () => {
      const style = map.getStyle();
      const vectorSourceKey = Object.keys(style.sources || {}).find((key) => {
        const src = style.sources[key];
        return src && src.type === "vector";
      });

      if (vectorSourceKey && !map.getLayer("bhopal-3d-buildings")) {
        try {
          map.addLayer({
            id: "bhopal-3d-buildings",
            source: vectorSourceKey,
            "source-layer": "building",
            type: "fill-extrusion",
            minzoom: 13,
            paint: {
              "fill-extrusion-color": [
                "interpolate",
                ["linear"],
                ["coalesce", ["get", "render_height"], ["get", "height"], 12],
                0,
                "#ECEAE4",
                25,
                "#DCD9D0",
                60,
                "#C2BEB4",
              ],
              "fill-extrusion-height": [
                "coalesce",
                ["get", "render_height"],
                ["get", "height"],
                12,
              ],
              "fill-extrusion-base": [
                "coalesce",
                ["get", "render_min_height"],
                0,
              ],
              "fill-extrusion-opacity": 0.9,
            },
          });
        } catch {
          // Ignore if style lacks building layer
        }
      }

      map.addSource("dispatch-route", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });

      map.addLayer({
        id: "dispatch-route-glow",
        type: "line",
        source: "dispatch-route",
        paint: {
          "line-color": "#B45309",
          "line-width": 7,
          "line-opacity": 0.18,
        },
      });

      map.addLayer({
        id: "dispatch-route-line",
        type: "line",
        source: "dispatch-route",
        paint: {
          "line-color": "#0E0E0E",
          "line-width": 3,
          "line-dasharray": [2, 1.2],
        },
      });

      BHOPAL_MICRO_LOCATIONS.forEach((loc) => {
        const pill = document.createElement("div");
        pill.className =
          "pointer-events-auto cursor-pointer border border-[rgba(14,14,14,0.22)] bg-[#FFFFFF]/95 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#0E0E0E] shadow-sm";
        pill.textContent = loc.name;
        pill.addEventListener("click", () => {
          map.flyTo({
            center: loc.coords,
            zoom: 15.8,
            pitch: 60,
            duration: 900,
          });
        });

        const hub = new maplibregl.Marker({ element: pill, anchor: "bottom" })
          .setLngLat(loc.coords)
          .addTo(map);
        hubMarkersRef.current.push(hub);
      });
    });

    mapRef.current = map;

    return () => {
      hubMarkersRef.current.forEach((h) => h.remove());
      hubMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    tickets.forEach((ticket) => {
      const isSelected = selectedTicket?.id === ticket.id;
      const isResolved = ticket.status === "RESOLVED";
      const isAssigned = ticket.status === "ASSIGNED";
      const color = isResolved
        ? "#15803D"
        : isAssigned
        ? "#B45309"
        : ticket.analysis.priority === "P0_CRITICAL"
        ? "#C81E1E"
        : "#0E0E0E";

      const el = document.createElement("button");
      el.type = "button";
      el.className = "group relative flex items-center justify-center cursor-pointer";
      el.style.width = isSelected ? "20px" : "15px";
      el.style.height = isSelected ? "20px" : "15px";

      el.innerHTML = `
        <span style="position:absolute;inset:-5px;border:1px solid ${color};opacity:${
        isResolved ? "0.2" : "0.45"
      };"></span>
        <span style="position:relative;width:100%;height:100%;background:${color};border:2px solid #FFFFFF;box-shadow:0 2px 8px rgba(14,14,14,0.28);"></span>
      `;

      el.addEventListener("click", () => {
        onSelectTicket?.(ticket);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(ticket.coordinates)
        .setPopup(
          new maplibregl.Popup({ offset: 16, closeButton: false }).setHTML(
            `<div style="background:#FFFFFF;color:#0E0E0E;padding:10px 12px;font-size:11px;border:1px solid rgba(14,14,14,0.2);">
              <strong style="font-family:monospace;">${ticket.id}</strong> — ${ticket.analysis.title}<br/>
              <span style="color:#787570;font-size:10px;">${ticket.analysis.extractedLocationText}</span>
            </div>`
          )
        )
        .addTo(map);

      markersRef.current.push(marker);
    });

    let cancelled = false;

    const updateRoute = async () => {
      const source = map.getSource("dispatch-route") as
        | maplibregl.GeoJSONSource
        | undefined;
      if (!source) return;

      if (
        selectedTicket &&
        (showRouteForSelected || selectedTicket.status === "ASSIGNED")
      ) {
        const { coords, isOsrm } = await fetchOsrmRoute(
          selectedTicket.depotCoordinates,
          selectedTicket.coordinates
        );
        if (cancelled) return;
        setRouteMode(isOsrm ? "osrm" : "fallback");
        source.setData({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: coords,
              },
            },
          ],
        });
      } else {
        setRouteMode("none");
        source.setData({ type: "FeatureCollection", features: [] });
      }
    };

    if (map.isStyleLoaded()) {
      updateRoute();
    } else {
      map.once("load", updateRoute);
    }

    return () => {
      cancelled = true;
    };
  }, [tickets, selectedTicket, showRouteForSelected, onSelectTicket]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedTicket) return;

    map.flyTo({
      center: selectedTicket.coordinates,
      zoom: 15.4,
      pitch: 58,
      bearing: -15,
      duration: 1100,
    });
  }, [selectedTicket]);

  return (
    <div
      className={`relative flex w-full flex-col overflow-hidden rounded-none border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] ${
        tall ? "h-[540px]" : "h-[380px]"
      }`}
    >
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(14,14,14,0.14)] bg-[#FFFFFF] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="font-mono-sys text-[11px] uppercase tracking-[0.16em] text-[#0E0E0E]">
            MAPLIBRE 3D // BHOPAL &amp; MP NAGAR
          </span>
          {routeMode !== "none" && (
            <span className="font-mono-sys border border-[rgba(14,14,14,0.18)] bg-[#F8F7F4] px-2 py-0.5 text-[10px] uppercase text-[#0E0E0E]">
              {routeMode === "osrm" ? "OSRM LIVE ROUTE" : "DIRECT ROUTE"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {ZONE_PRESETS.map((z) => (
            <button
              key={z.label}
              type="button"
              onClick={() =>
                mapRef.current?.flyTo({
                  center: z.center,
                  zoom: z.zoom,
                  pitch: 58,
                  duration: 900,
                })
              }
              className="font-mono-sys border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] px-2.5 py-1 text-[10px] uppercase text-[#0E0E0E] transition-colors hover:border-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-[#FFFFFF] cursor-pointer"
            >
              {z.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative min-h-0 flex-1 w-full">
        <div ref={mapContainerRef} className="h-full w-full" />
        {selectedTicket && (
          <div className="font-mono-sys pointer-events-none absolute bottom-3 left-3 z-10 border border-[rgba(14,14,14,0.18)] bg-[#FFFFFF]/95 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-[#0E0E0E]">
            TARGET: {selectedTicket.analysis.extractedLocationText}
          </div>
        )}
      </div>
    </div>
  );
}
