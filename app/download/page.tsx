"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const INSTALL_STEPS = [
  {
    idx: "01",
    title: "Citizen Reporter",
    desc: "Live camera + voice recording, instant Gemini AI safety guidance, and resolution feedback.",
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
];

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
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E0E0E]">
      <SiteNav />

      <main className="mx-auto max-w-[1440px] border-x border-[rgba(14,14,14,0.14)]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between border-b border-[rgba(14,14,14,0.14)] bg-[#FFFFFF] p-8 lg:col-span-7 lg:border-b-0 lg:border-r lg:p-14">
            <div className="space-y-6">
              <div className="text-[10px] font-medium uppercase tracking-[0.35em] text-[#787570]">
                03 // PROGRESSIVE WEB APPLICATION
              </div>
              <h1 className="font-editorial text-5xl font-light tracking-[-0.02em] leading-[0.94] text-[#0E0E0E] sm:text-6xl">
                Install Curance in One Tap.
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-[#787570]">
                Zero APK build delays. Curance deploys as a standalone
                installable web application (
                <span className="font-mono-sys text-xs text-[#0E0E0E]">
                  /manifest.webmanifest
                </span>
                ) with rear camera access, voice recording, and 3D MP Nagar /
                Bhopal dispatch.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={installNow}
                  className="font-mono-sys bg-[#0E0E0E] px-6 py-4 text-[11px] font-medium uppercase tracking-[0.16em] text-[#FFFFFF] transition-colors hover:bg-[#262626] cursor-pointer"
                >
                  INSTALL PWA NOW ↓
                </button>
                <Link
                  href="/app"
                  className="font-mono-sys border border-[#0E0E0E] bg-[#FFFFFF] px-6 py-4 text-[11px] font-medium uppercase tracking-[0.16em] text-[#0E0E0E] transition-colors hover:bg-[#F8F7F4]"
                >
                  OPEN WEB WORKSPACE →
                </Link>
              </div>

              {status && (
                <div className="font-mono-sys border border-[rgba(14,14,14,0.2)] bg-[#F8F7F4] px-4 py-3 text-[11px] uppercase text-[#15803D]">
                  {status}
                </div>
              )}
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 border-t border-[rgba(14,14,14,0.14)] pt-6 sm:grid-cols-2">
              <div>
                <div className="font-mono-sys text-[11px] uppercase tracking-[0.14em] text-[#0E0E0E]">
                  ANDROID // CHROME
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#787570]">
                  Open over HTTPS → tap Install Curance or Browser Menu → Install App.
                </p>
              </div>
              <div>
                <div className="font-mono-sys text-[11px] uppercase tracking-[0.14em] text-[#0E0E0E]">
                  IOS // SAFARI
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#787570]">
                  Tap Share → Add to Home Screen for standalone full-screen mode.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#F8F7F4] p-8 text-[#0E0E0E] lg:col-span-5 lg:p-14">
            <div className="font-mono-sys border-b border-[rgba(14,14,14,0.14)] pb-4 text-[10px] font-medium uppercase tracking-[0.2em] text-[#787570]">
              INCLUDED ROLES // UNIFIED WORKSPACE
            </div>

            <div className="divide-y divide-[rgba(14,14,14,0.14)]">
              {INSTALL_STEPS.map((item) => (
                <div key={item.idx} className="py-6">
                  <div className="font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                    {item.idx}
                  </div>
                  <h2 className="font-editorial mt-1 text-3xl font-normal tracking-[-0.02em] text-[#0E0E0E]">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#787570]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <Link
              href="/app"
              className="font-mono-sys mt-4 block w-full bg-[#0E0E0E] px-5 py-4 text-center text-[11px] font-medium uppercase tracking-[0.18em] text-[#FFFFFF] transition-colors hover:bg-[#262626]"
            >
              LAUNCH /APP WORKSPACE ↗
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
