"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function DownloadAppPage() {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  async function installNow() {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setStatus(
        choice.outcome === "accepted"
          ? "CURANCE INSTALLED TO DEVICE."
          : "INSTALL DISMISSED — LAUNCH /APP ANYTIME."
      );
      setInstallPrompt(null);
    } else {
      setStatus(
        "PWA MANIFEST (/manifest.webmanifest) ACTIVE. USE BROWSER INSTALL ICON OR ADD TO HOME SCREEN."
      );
    }
  }

  return (
    <div className="animate-page-in min-h-screen text-[#F4F1EA]">
      <SiteNav />

      <main className="mx-auto max-w-[1440px] px-5 py-10 lg:px-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-panel flex flex-col justify-between rounded-2xl p-8 lg:col-span-7 lg:p-12">
            <div className="space-y-6">
              <div className="font-mono-sys text-xs uppercase tracking-[0.16em] text-[#2DD4BF]">
                03 // PROGRESSIVE WEB APPLICATION
              </div>
              <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight leading-[0.94] sm:text-6xl">
                INSTALL CURANCE IN ONE TAP.
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-[#CBD5E1]">
                Zero APK build delays. Curance deploys as a standalone
                installable web application (`/manifest.webmanifest`) with rear
                camera access, voice recording, and 3D MP Nagar / Bhopal dispatch.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={installNow}
                  className="font-mono-sys rounded-xl bg-[#F5C451] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#081116] transition-colors hover:bg-[#2DD4BF] cursor-pointer"
                >
                  INSTALL PWA NOW ↓
                </button>
                <Link
                  href="/app"
                  className="font-mono-sys rounded-xl border border-white/[0.2] bg-white/[0.05] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#F4F1EA] hover:border-[#F5C451] hover:text-[#F5C451]"
                >
                  OPEN WEB WORKSPACE →
                </Link>
              </div>

              {status && (
                <div className="font-mono-sys rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-4 py-3 text-xs uppercase text-[#2DD4BF]">
                  {status}
                </div>
              )}
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 border-t border-white/[0.1] pt-6 sm:grid-cols-2">
              <div>
                <div className="font-mono-sys text-xs font-bold uppercase text-[#F5C451]">
                  ANDROID // CHROME
                </div>
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  Open over HTTPS → tap Install Curance or Browser Menu → Install App.
                </p>
              </div>
              <div>
                <div className="font-mono-sys text-xs font-bold uppercase text-[#2DD4BF]">
                  IOS // SAFARI
                </div>
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  Tap Share → Add to Home Screen for standalone full-screen mode.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F4F1EA] p-8 text-[#081116] lg:col-span-5 lg:p-10">
            <div className="font-mono-sys border-b border-[#081116]/15 pb-4 text-xs font-bold uppercase tracking-[0.14em] text-[#0F766E]">
              INCLUDED ROLES // UNIFIED WORKSPACE
            </div>

            <div className="divide-y divide-[#081116]/15">
              {[
                {
                  idx: "01",
                  title: "Citizen Reporter",
                  desc: "Live camera + voice intake, instant Curance AI safety guidance, and resolution feedback.",
                },
                {
                  idx: "02",
                  title: "Department Coordinator",
                  desc: "Auto-routed Electricity, Sanitation, and PWD queues with 3D MP Nagar & Bhopal twin.",
                },
                {
                  idx: "03",
                  title: "Field Crew Unit",
                  desc: "OSRM driving route, required gear checklist, and 1-tap resolution closure.",
                },
              ].map((item) => (
                <div key={item.idx} className="py-5">
                  <div className="font-mono-sys text-xs font-bold text-[#0F766E]">
                    {item.idx}
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#334155]">{item.desc}</p>
                </div>
              ))}
            </div>

            <Link
              href="/app"
              className="font-mono-sys mt-4 block w-full rounded-xl bg-[#081116] px-5 py-4 text-center text-xs font-bold uppercase tracking-[0.14em] text-[#F4F1EA] transition-colors hover:bg-[#0F766E]"
            >
              LAUNCH /APP WORKSPACE ↗
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
