"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import SiteNav from "@/components/SiteNav";
import { CivicTicket } from "@/lib/types";

const NagarHeroScene = dynamic(() => import("@/components/NagarHeroScene"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#0A0A0A]" />,
});

const PIPELINE_STEPS = [
  {
    index: "01",
    tag: "INTAKE",
    title: "Street Intake",
    summary:
      "Citizens capture live camera frames, record voice notes, or message the WhatsApp bot without installing an app.",
  },
  {
    index: "02",
    tag: "TRIAGE",
    title: "Curance AI Triage & Safety",
    summary:
      "Curance AI verifies authenticity, scores urgency (P0–P2), and returns immediate life-safety steps before crew dispatch.",
  },
  {
    index: "03",
    tag: "DISPATCH",
    title: "3D Bhopal & MP Nagar Dispatch",
    summary:
      "Tickets route automatically to Electricity, Sanitation, or PWD queues on a detailed 3D MapLibre grid with OSRM navigation.",
  },
  {
    index: "04",
    tag: "CLOSURE",
    title: "Verified Closure",
    summary:
      "Field crews mark hazards resolved on site, syncing via Supabase Realtime to deliver confirmation and rating feedback.",
  },
];

const SURFACES = [
  {
    code: "01 // COMMAND WORKSPACE",
    title: "3D Command Center",
    description:
      "Department-isolated queues, detailed 3D MP Nagar & Bhopal Liberty twin, and OSRM crew routing.",
    href: "/app",
    cta: "ENTER COMMAND →",
  },
  {
    code: "02 // CURANCE AI",
    title: "Voice, Camera & Chat AI",
    description:
      "Record voice messages, capture street frames, or chat directly with Curance AI for instant safety guidance.",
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
  "ELECTRICITY BOARD · SANITATION · PWD DRAINAGE · CURANCE AI VOICE & CAMERA · WHATSAPP INTAKE · 3D BHOPAL TWIN · ";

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
    <div className="min-h-screen bg-[#0A0A0A] text-[#F4F3EE]">
      <SiteNav />

      {/* ================= 1. KINETIC FULL-VIEWPORT HERO ================= */}
      <section className="relative flex min-h-[calc(100vh-64px)] flex-col justify-between overflow-hidden border-b border-[rgba(244,243,238,0.14)] bg-[#0A0A0A]">
        <div className="pointer-events-auto absolute inset-0 z-0 opacity-85">
          <NagarHeroScene />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0A0A0A]/80 via-[#0A0A0A]/35 to-[#0A0A0A]/90" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between px-6 py-8 lg:px-10 lg:py-10 pointer-events-none">
          <div className="font-mono-sys flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(244,243,238,0.14)] pb-4 text-[11px] uppercase tracking-[0.16em] text-[#A1A1AA]">
            <span>BHOPAL MUNICIPAL GRID // 23.2335° N, 77.4326° E</span>
            <span className="inline-flex items-center gap-2 text-[#F4F3EE]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF4500]" />
              LIVE STATUS: OPERATIONAL · {counts.total} TRACKED / {counts.active}{" "}
              ACTIVE
            </span>
          </div>

          <div className="my-auto py-12 lg:py-16">
            <h1 className="font-bold uppercase tracking-[-0.045em] leading-[0.86] text-[#F4F3EE] text-[clamp(3.6rem,9.2vw,9rem)]">
              <span className="block animate-reveal-1">CURANCE</span>
              <span className="block animate-reveal-2">CIVIC DISPATCH</span>
              <span className="block animate-reveal-3 text-[#FF4500]">
                IN REAL TIME.
              </span>
            </h1>
          </div>

          <div className="animate-reveal-4 pointer-events-auto grid grid-cols-1 items-end gap-6 border-t border-[rgba(244,243,238,0.14)] pt-6 lg:grid-cols-12">
            <p className="text-base leading-relaxed text-[#F4F3EE]/90 lg:col-span-6 lg:max-w-xl">
              Citizens report hazards via live camera, voice recording, or
              WhatsApp. Curance AI verifies severity, issues immediate safety
              steps, and routes municipal crews across a 3D MP Nagar &amp; Bhopal
              grid.
            </p>

            <div className="flex flex-wrap items-center gap-3 lg:col-span-6 lg:justify-end">
              <Link
                href="/app"
                prefetch={true}
                className="font-mono-sys inline-flex items-center rounded-none bg-[#F4F3EE] px-6 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A] transition-colors hover:bg-[#FF4500] hover:text-white"
              >
                ENTER 3D COMMAND →
              </Link>
              <Link
                href="/assistant"
                prefetch={true}
                className="font-mono-sys inline-flex items-center rounded-none border border-[rgba(244,243,238,0.28)] bg-[#0A0A0A]/85 px-6 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#F4F3EE] transition-colors hover:border-[#FF4500] hover:bg-[#FF4500] hover:text-white"
              >
                OPEN CURANCE AI
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. INFINITE KINETIC TICKER STRIP ================= */}
      <div className="w-full overflow-hidden border-b border-[rgba(244,243,238,0.14)] bg-[#0A0A0A] py-3.5">
        <div className="animate-ticker font-mono-sys text-[11px] uppercase tracking-[0.2em] text-[#F4F3EE]/80">
          <span className="whitespace-nowrap pr-4">{TICKER_TEXT}</span>
          <span className="whitespace-nowrap pr-4">{TICKER_TEXT}</span>
          <span className="whitespace-nowrap pr-4">{TICKER_TEXT}</span>
          <span className="whitespace-nowrap pr-4">{TICKER_TEXT}</span>
        </div>
      </div>

      {/* ================= 3. STARK LIGHT-MODE EDITORIAL SECTION ================= */}
      <section className="w-full border-b border-[rgba(10,10,10,0.14)] bg-[#F4F3EE] text-[#0A0A0A]">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col justify-between gap-4 border-b border-[rgba(10,10,10,0.14)] px-6 py-12 lg:flex-row lg:items-end lg:px-10 lg:py-16">
            <div>
              <div className="font-mono-sys text-xs font-semibold uppercase tracking-[0.18em] text-[#FF4500]">
                CLOSED-LOOP PIPELINE // BHOPAL
              </div>
              <h2 className="mt-3 text-4xl font-bold uppercase tracking-[-0.04em] leading-[0.9] sm:text-6xl">
                STREET TO RESOLUTION.
              </h2>
            </div>
            <div className="font-mono-sys text-xs uppercase tracking-[0.16em] text-[#3F3F46]">
              HOVER ROW TO INSPECT STAGE
            </div>
          </div>

          <div className="divide-y divide-[rgba(10,10,10,0.14)]">
            {PIPELINE_STEPS.map((step) => (
              <div
                key={step.index}
                className="group grid grid-cols-1 gap-4 px-6 py-9 transition-colors duration-200 hover:bg-[#0A0A0A] hover:text-[#F4F3EE] lg:grid-cols-12 lg:items-center lg:px-10 lg:py-12"
              >
                <div className="flex items-baseline gap-5 lg:col-span-3">
                  <span className="font-mono-sys text-2xl font-semibold tracking-[0.1em] text-[#3F3F46] transition-colors group-hover:text-[#FF4500]">
                    {step.index}
                  </span>
                  <span className="font-mono-sys text-xs uppercase tracking-[0.16em] text-[#3F3F46] transition-colors group-hover:text-[#F4F3EE]/80">
                    {step.tag}
                  </span>
                </div>

                <div className="lg:col-span-4">
                  <h3 className="text-2xl font-bold tracking-[-0.03em] transition-transform duration-200 group-hover:translate-x-3 sm:text-3xl">
                    {step.title}
                  </h3>
                </div>

                <div className="lg:col-span-5">
                  <p className="text-sm leading-relaxed text-[#27272A] transition-colors group-hover:text-[#F4F3EE]/85">
                    {step.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= 4. INTERACTIVE SURFACES GRID ================= */}
      <section className="w-full border-b border-[rgba(244,243,238,0.14)] bg-[#0A0A0A] text-[#F4F3EE]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 divide-y divide-[rgba(244,243,238,0.14)] md:grid-cols-3 md:divide-x md:divide-y-0">
          {SURFACES.map((item) => (
            <Link
              key={item.code}
              href={item.href}
              prefetch={true}
              className="group flex flex-col justify-between p-8 transition-colors hover:bg-[#111111] lg:p-12"
            >
              <div>
                <div className="font-mono-sys text-xs uppercase tracking-[0.16em] text-[#A1A1AA] transition-colors group-hover:text-[#FF4500]">
                  {item.code}
                </div>
                <h3 className="mt-6 text-3xl font-bold tracking-[-0.035em] text-[#F4F3EE]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
                  {item.description}
                </p>
              </div>

              <div className="font-mono-sys mt-12 flex items-center justify-between border-t border-[rgba(244,243,238,0.14)] pt-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#F4F3EE] transition-colors group-hover:border-[#FF4500] group-hover:text-[#FF4500]">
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
      <footer className="w-full bg-[#0A0A0A] pt-10 text-[#F4F3EE]">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
          <div className="font-mono-sys flex flex-col justify-between gap-4 border-b border-[rgba(244,243,238,0.14)] pb-6 text-xs uppercase tracking-[0.16em] text-[#A1A1AA] sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-6">
              <Link href="/download" prefetch={true} className="text-[#F4F3EE] hover:text-[#FF4500]">
                INSTALL PWA (/DOWNLOAD) ↗
              </Link>
              <Link href="/app" prefetch={true} className="hover:text-[#F4F3EE]">
                COMMAND WORKSPACE
              </Link>
              <Link href="/assistant" prefetch={true} className="hover:text-[#F4F3EE]">
                CURANCE AI
              </Link>
            </div>
            <div>
              CURANCE AI · SUPABASE REALTIME · MAPLIBRE LIBERTY 3D · TWILIO
            </div>
          </div>

          <div className="overflow-hidden py-4">
            <div className="select-none text-center font-extrabold uppercase leading-[0.82] tracking-[-0.055em] text-[#F4F3EE] text-[18.5vw] lg:text-[15.5vw]">
              CURANCE
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
