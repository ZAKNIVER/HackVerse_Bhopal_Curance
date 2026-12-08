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
    <div className="min-h-screen bg-[#0A0A0A] text-[#F4F3EE]">
      <SiteNav />

      <main className="mx-auto max-w-[1440px] border-x border-[rgba(244,243,238,0.14)]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between border-b border-[rgba(244,243,238,0.14)] p-8 lg:col-span-7 lg:border-b-0 lg:border-r lg:p-14">
            <div className="space-y-6">
              <div className="font-mono-sys text-xs uppercase tracking-[0.16em] text-[#FF4500]">
                03 // PROGRESSIVE WEB APPLICATION
              </div>
              <h1 className="text-4xl font-bold uppercase tracking-[-0.04em] leading-[0.9] sm:text-6xl">
                INSTALL CURANCE IN ONE TAP.
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-[#A1A1AA]">
                Zero APK build delays. Curance deploys as a standalone
                installable web application (`/manifest.webmanifest`) with rear
                camera access, voice recording, and 3D MP Nagar / Bhopal dispatch.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={installNow}
                  className="font-mono-sys bg-[#F4F3EE] px-6 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0A0A] transition-colors hover:bg-[#FF4500] hover:text-white cursor-pointer"
                >
                  INSTALL PWA NOW ↓
                </button>
                <Link
                  href="/app"
                  className="font-mono-sys border border-[rgba(244,243,238,0.25)] px-6 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#F4F3EE] transition-colors hover:border-[#FF4500] hover:text-[#FF4500]"
                >
                  OPEN WEB WORKSPACE →
                </Link>
              </div>

              {status && (
                <div className="font-mono-sys border border-[#FF4500] bg-[#141414] px-4 py-3 text-xs uppercase text-[#FF4500]">
                  {status}
                </div>
              )}
            </div>

            <div className="mt-12 grid grid-cols-1 gap-4 border-t border-[rgba(244,243,238,0.14)] pt-6 sm:grid-cols-2">
              <div>
                <div className="font-mono-sys text-xs uppercase text-[#F4F3EE]">
                  ANDROID // CHROME
                </div>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Open over HTTPS → tap Install Curance or Browser Menu → Install App.
                </p>
              </div>
              <div>
                <div className="font-mono-sys text-xs uppercase text-[#F4F3EE]">
                  IOS // SAFARI
                </div>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Tap Share → Add to Home Screen for standalone full-screen mode.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#F4F3EE] p-8 text-[#0A0A0A] lg:col-span-5 lg:p-14">
            <div className="font-mono-sys border-b border-[rgba(10,10,10,0.2)] pb-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#3F3F46]">
              INCLUDED ROLES // UNIFIED WORKSPACE
            </div>

            <div className="divide-y divide-[rgba(10,10,10,0.14)]">
              {[
                {
                  idx: "01",
                  title: "Citizen Reporter",
                  desc: "Live camera + voice recording, instant Curance AI safety guidance, and resolution feedback.",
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
                <div key={item.idx} className="py-6">
                  <div className="font-mono-sys text-xs font-semibold text-[#FF4500]">
                    {item.idx}
                  </div>
                  <h2 className="mt-1 text-2xl font-bold tracking-[-0.03em]">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#27272A]">{item.desc}</p>
                </div>
              ))}
            </div>

            <Link
              href="/app"
              className="font-mono-sys mt-4 block w-full bg-[#0A0A0A] px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.16em] text-[#F4F3EE] transition-colors hover:bg-[#FF4500] hover:text-white"
            >
              LAUNCH /APP WORKSPACE ↗
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
