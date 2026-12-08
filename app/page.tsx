"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import SiteNav from "@/components/SiteNav";
import { CivicTicket } from "@/lib/types";

const NagarHeroScene = dynamic(() => import("@/components/NagarHeroScene"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#081116]" />,
});

const PIPELINE_STEPS = [
  {
    index: "01",
    tag: "INTAKE",
    title: "Street Intake",
    summary:
      "Citizens capture live camera frames, speak voice messages, or ping the WhatsApp bot with zero app installs.",
  },
  {
    index: "02",
    tag: "TRIAGE",
    title: "Curance AI Triage & Safety",
    summary:
      "Gemini verifies authenticity, scores severity (P0–P2), and returns immediate life-safety steps before dispatch.",
  },
  {
    index: "03",
    tag: "DISPATCH",
    title: "3D Bhopal & MP Nagar Dispatch",
    summary:
      "Tickets route straight to Electricity, Sanitation, or PWD queues on a detailed 3D MapLibre twin with OSRM navigation.",
  },
  {
    index: "04",
    tag: "CLOSURE",
    title: "Verified Closure",
    summary:
      "Crews resolve hazards on site, syncing via Supabase Realtime to send citizen confirmation and rating feedback.",
  },
];

const SURFACES = [
  {
    code: "01 // COMMAND WORKSPACE",
    title: "3D Bhopal Command",
    description:
      "Department queues, detailed 3D MP Nagar & Bhopal streets, OSRM crew routing, and Horizon Radar.",
    href: "/app",
    cta: "ENTER COMMAND →",
  },
  {
    code: "02 // CURANCE AI",
    title: "Voice, Camera & Chat AI",
    description:
      "Speak directly into the mic, upload photos, or chat naturally with Curance AI for instant safety triage.",
    href: "/assistant",
    cta: "OPEN CURANCE AI ↗",
  },
  {
    code: "03 // ZERO-APP CHANNEL",
    title: "WhatsApp Civic Bot",
    description:
      "Twilio Sandbox webhook and interactive simulator routing citizen reports straight into municipal queues.",
    href: "/whatsapp",
    cta: "OPEN WHATSAPP ↗",
  },
];

const TICKER_TEXT =
  "ELECTRICITY BOARD · SANITATION · PWD DRAINAGE · CURANCE AI VOICE & CAMERA · MP NAGAR 3D TWIN · WHATSAPP INTAKE · ";

export default function CuranceLandingPage() {
  const [counts, setCounts] = useState({ total: 2, active: 2, closed: 0 });

  useEffect(() => {
    fetch("/api/tickets", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tickets?: CivicTicket[] } | null) => {
        if (!data?.tickets) return;
        const list = data.tickets;
        const closed = list.filter((t) => t.status === "RESOLVED").length;
        setCounts({
          total: list.length,
          active: list.length - closed,
          closed,
        });
      })
      .catch(() => {});
  }, []);

  return (
    <div className="animate-page-in min-h-screen text-[#F4F1EA]">
      <SiteNav />

      {/* ================= 1. HERO WITH GLASSMORPHIC OVERLAY ================= */}
      <section className="relative flex min-h-[calc(100vh-64px)] flex-col justify-between overflow-hidden border-b border-white/[0.1]">
        <div className="pointer-events-auto absolute inset-0 z-0 opacity-85">
          <NagarHeroScene />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#081116]/75 via-[#081116]/25 to-[#081116]/90" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between px-6 py-8 lg:px-10 lg:py-10 pointer-events-none">
          <div className="glass-panel font-mono-sys flex flex-wrap items-center justify-between gap-4 rounded-xl px-5 py-3 text-xs uppercase tracking-[0.14em] text-[#CBD5E1]">
            <span>BHOPAL MUNICIPAL GRID // 23.2335° N, 77.4326° E</span>
            <span className="inline-flex items-center gap-2 text-[#F4F1EA]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#34D399]" />
              LIVE: {counts.total} TRACKED · {counts.active} ACTIVE · {counts.closed} CLOSED
            </span>
          </div>

          <div className="my-auto py-12 lg:py-14">
            <h1 className="font-display font-extrabold uppercase tracking-[-0.03em] leading-[0.9] text-[#F4F1EA] text-[clamp(3.2rem,8.4vw,8.2rem)]">
              <span className="block">CURANCE</span>
              <span className="block">CIVIC DISPATCH</span>
              <span className="block text-[#F5C451]">IN REAL TIME.</span>
            </h1>
          </div>

          <div className="glass-panel pointer-events-auto grid grid-cols-1 items-center gap-6 rounded-2xl p-6 lg:grid-cols-12">
            <p className="text-base leading-relaxed text-[#E2E8F0] lg:col-span-6">
              Citizens report hazards via live camera, voice recording, or WhatsApp.
              Curance AI verifies severity, issues immediate safety steps, and routes
              crews across a detailed 3D MP Nagar &amp; Bhopal city grid.
            </p>

            <div className="flex flex-wrap items-center gap-3 lg:col-span-6 lg:justify-end">
              <Link
                href="/app"
                prefetch={true}
                className="font-mono-sys inline-flex items-center rounded-xl bg-[#F5C451] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#081116] transition-all duration-200 hover:bg-[#2DD4BF]"
              >
                ENTER 3D COMMAND →
              </Link>
              <Link
                href="/assistant"
                prefetch={true}
                className="font-mono-sys inline-flex items-center rounded-xl border border-white/[0.22] bg-white/[0.06] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#F4F1EA] backdrop-blur-md transition-all duration-200 hover:border-[#F5C451] hover:text-[#F5C451]"
              >
                OPEN CURANCE AI
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. KINETIC TICKER ================= */}
      <div className="w-full overflow-hidden border-b border-white/[0.1] bg-[#0B171D] py-3.5">
        <div className="animate-ticker font-mono-sys text-xs uppercase tracking-[0.18em] text-[#94A3B8]">
          <span className="whitespace-nowrap pr-4">{TICKER_TEXT}</span>
          <span className="whitespace-nowrap pr-4">{TICKER_TEXT}</span>
          <span className="whitespace-nowrap pr-4">{TICKER_TEXT}</span>
        </div>
      </div>

      {/* ================= 3. WARM IVORY CONTRAST PIPELINE ================= */}
      <section className="w-full border-b border-[#081116]/15 bg-[#F4F1EA] text-[#081116]">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col justify-between gap-4 border-b border-[#081116]/15 px-6 py-12 lg:flex-row lg:items-end lg:px-10 lg:py-14">
            <div>
              <div className="font-mono-sys text-xs font-bold uppercase tracking-[0.16em] text-[#0F766E]">
                CLOSED-LOOP PIPELINE // BHOPAL
              </div>
              <h2 className="font-display mt-3 text-4xl font-extrabold uppercase tracking-[-0.03em] leading-[0.94] sm:text-6xl">
                STREET TO RESOLUTION.
              </h2>
            </div>
            <div className="font-mono-sys text-xs uppercase tracking-[0.16em] text-[#475569]">
              HOVER ANY STAGE TO INSPECT
            </div>
          </div>

          <div className="divide-y divide-[#081116]/15">
            {PIPELINE_STEPS.map((step) => (
              <div
                key={step.index}
                className="group grid grid-cols-1 gap-4 px-6 py-8 transition-colors duration-200 hover:bg-[#0B171D] hover:text-[#F4F1EA] lg:grid-cols-12 lg:items-center lg:px-10 lg:py-10"
              >
                <div className="flex items-baseline gap-5 lg:col-span-3">
                  <span className="font-mono-sys text-2xl font-bold text-[#475569] transition-colors group-hover:text-[#F5C451]">
                    {step.index}
                  </span>
                  <span className="font-mono-sys text-xs font-bold uppercase tracking-[0.16em] text-[#64748B] transition-colors group-hover:text-[#2DD4BF]">
                    {step.tag}
                  </span>
                </div>

                <div className="lg:col-span-4">
                  <h3 className="font-display text-2xl font-bold tracking-tight transition-transform duration-200 group-hover:translate-x-2 sm:text-3xl">
                    {step.title}
                  </h3>
                </div>

                <div className="lg:col-span-5">
                  <p className="text-sm leading-relaxed text-[#334155] transition-colors group-hover:text-[#CBD5E1]">
                    {step.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= 4. FROSTED GLASS SURFACES GRID ================= */}
      <section className="w-full py-16">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-6 md:grid-cols-3 lg:px-10">
          {SURFACES.map((item) => (
            <Link
              key={item.code}
              href={item.href}
              prefetch={true}
              className="glass-panel glass-panel-hover group flex flex-col justify-between rounded-2xl p-8"
            >
              <div>
                <div className="font-mono-sys text-xs uppercase tracking-[0.16em] text-[#2DD4BF]">
                  {item.code}
                </div>
                <h3 className="font-display mt-5 text-3xl font-bold tracking-tight text-[#F4F1EA]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                  {item.description}
                </p>
              </div>

              <div className="font-mono-sys mt-10 flex items-center justify-between border-t border-white/[0.12] pt-4 text-xs font-bold uppercase tracking-[0.14em] text-[#F4F1EA] transition-colors group-hover:text-[#F5C451]">
                <span>{item.cta}</span>
                <span className="transition-transform duration-200 group-hover:translate-x-2">
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ================= 5. OVERSIZED STUDIO FOOTER ================= */}
      <footer className="w-full border-t border-white/[0.1] pt-10">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
          <div className="font-mono-sys flex flex-col justify-between gap-4 border-b border-white/[0.1] pb-6 text-xs uppercase tracking-[0.14em] text-[#94A3B8] sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-6">
              <Link href="/download" prefetch={true} className="text-[#F5C451] hover:text-[#2DD4BF]">
                INSTALL PWA (/DOWNLOAD) ↗
              </Link>
              <Link href="/app" prefetch={true} className="hover:text-[#F4F1EA]">
                COMMAND WORKSPACE
              </Link>
              <Link href="/assistant" prefetch={true} className="hover:text-[#F4F1EA]">
                CURANCE AI
              </Link>
            </div>
            <div>
              CURANCE AI · SUPABASE REALTIME · MAPLIBRE LIBERTY 3D · TWILIO
            </div>
          </div>

          <div className="overflow-hidden py-4">
            <div className="font-display select-none text-center font-extrabold uppercase leading-[0.84] tracking-[-0.05em] text-[#F4F1EA]/90 text-[18vw] lg:text-[15vw]">
              CURANCE
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
