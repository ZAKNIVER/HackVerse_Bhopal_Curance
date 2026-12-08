"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const EDITORIAL_LINKS = [
  { href: "/app", label: "command" },
  { href: "/assistant", label: "assistant" },
  { href: "/whatsapp", label: "whatsapp" },
  { href: "/download", label: "install" },
];

const OVERLAY_ROUTES = [
  { index: "00", href: "/", label: "Overview", note: "Gallery Dispatch" },
  { index: "01", href: "/app", label: "3D Command", note: "Bhopal & MP Nagar Twin" },
  { index: "02", href: "/assistant", label: "Curance AI", note: "Voice, Camera & Chat" },
  { index: "03", href: "/whatsapp", label: "WhatsApp Bot", note: "Zero-Install Intake" },
  { index: "04", href: "/download", label: "Mobile PWA", note: "Field Crew Install" },
];

export default function SiteNav() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [menuOpen, setMenuOpen] = useState(false);

  const MonogramMark = (
    <svg
      width="30"
      height="20"
      viewBox="0 0 34 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
    >
      <path
        d="M14.5 4.2C13.2 2.9 11.4 2 9.4 2C5.3 2 2 5.9 2 11C2 16.1 5.3 20 9.4 20C11.4 20 13.2 19.1 14.5 17.8"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="square"
      />
      <line x1="21" y1="11" x2="31" y2="11" stroke="currentColor" strokeWidth="1.2" />
      <line x1="26" y1="6" x2="26" y2="16" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );

  const OverlayDrawer = menuOpen ? (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#F8F7F4] px-6 md:px-14 pt-24 pb-12 text-[#0E0E0E]"
      role="dialog"
      aria-modal="true"
      aria-label="Editorial Navigation"
    >
      <div className="flex items-center justify-between border-b border-[rgba(14,14,14,0.14)] pb-5">
        <span className="font-mono-sys text-[10px] uppercase tracking-[0.22em] text-[#787570]">
          CURANCE // NAVIGATION INDEX
        </span>
        <button
          type="button"
          onClick={() => setMenuOpen(false)}
          className="font-mono-sys border border-[#0E0E0E] bg-[#0E0E0E] px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-[#FFFFFF] hover:bg-[#262626] cursor-pointer"
        >
          CLOSE ×
        </button>
      </div>

      <div className="mx-auto w-full max-w-[1320px] border-t border-[rgba(14,14,14,0.14)]">
        {OVERLAY_ROUTES.map((route) => {
          const active = pathname === route.href;
          return (
            <Link
              key={route.href}
              href={route.href}
              prefetch={true}
              onClick={() => setMenuOpen(false)}
              className="group flex items-baseline justify-between border-b border-[rgba(14,14,14,0.14)] py-5 md:py-6 transition-colors hover:bg-[#FFFFFF]/75"
            >
              <div className="flex items-baseline gap-6 md:gap-12">
                <span className="font-mono-sys text-[10px] tracking-[0.2em] text-[#787570]">
                  {route.index}
                </span>
                <span
                  className={`font-editorial text-3xl md:text-5xl font-light tracking-[-0.02em] transition-transform duration-300 ease-out group-hover:translate-x-3 ${
                    active ? "italic underline decoration-1 underline-offset-8" : ""
                  }`}
                >
                  {route.label}
                </span>
              </div>
              <div className="flex items-center gap-6">
                <span className="hidden sm:inline text-[10px] uppercase tracking-[0.35em] text-[#787570]">
                  {route.note}
                </span>
                <span className="text-base font-light transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  ↗
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-4 font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
        <span>CURANCE · BHOPAL CIVIC GRID</span>
        <span>23.2599° N — 77.4126° E</span>
      </div>
    </div>
  ) : null;

  if (!isHome) {
    return (
      <>
        <header className="sticky top-0 z-40 h-16 w-full border-b border-[rgba(14,14,14,0.14)] bg-[#FFFFFF]/95 backdrop-blur-md text-[#0E0E0E]">
          <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-6 lg:px-12">
            <Link
              href="/"
              prefetch={true}
              className="group flex items-center gap-3 text-[#0E0E0E]"
            >
              {MonogramMark}
              <span className="font-editorial text-xl font-normal tracking-[-0.02em] text-[#0E0E0E]">
                CURANCE
              </span>
              <span className="font-mono-sys hidden sm:inline text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                / BHOPAL
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-8">
              <Link
                href="/"
                prefetch={true}
                className="relative py-1 text-[11px] font-normal lowercase tracking-[0.26em] text-[#787570] transition-colors hover:text-[#0E0E0E]"
              >
                overview
              </Link>
              {EDITORIAL_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    className={`relative py-1 text-[11px] lowercase tracking-[0.26em] transition-colors after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-full after:origin-left after:bg-[#0E0E0E] after:transition-transform after:duration-300 ${
                      active
                        ? "font-medium text-[#0E0E0E] after:scale-x-100"
                        : "font-normal text-[#787570] hover:text-[#0E0E0E] after:scale-x-0 hover:after:scale-x-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-4">
              <Link
                href="/app"
                prefetch={true}
                className="font-mono-sys inline-flex items-center bg-[#0E0E0E] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.18em] text-[#FFFFFF] transition-colors hover:bg-[#262626]"
              >
                COMMAND ↗
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open editorial menu"
                className="group flex h-6 w-6 cursor-pointer flex-col items-end justify-center gap-[5px] md:hidden"
              >
                <span className="block h-[1px] w-5 bg-[#0E0E0E]" />
                <span className="block h-[1px] w-3.5 bg-[#0E0E0E]" />
              </button>
            </div>
          </div>
        </header>
        {OverlayDrawer}
      </>
    );
  }

  return (
    <>
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-6 py-5 lg:px-0 lg:py-0">
        {/* Left 58% column alignment: crisp monogram badge */}
        <div className="pointer-events-auto lg:w-[58%] lg:px-14 lg:py-6">
          <Link
            href="/"
            prefetch={true}
            aria-label="Curance Home"
            className="group inline-flex items-center gap-2.5 border border-[rgba(14,14,14,0.14)] bg-[#FFFFFF]/92 px-3.5 py-2 text-[#0E0E0E] backdrop-blur-md transition-colors hover:border-[#0E0E0E]"
          >
            {MonogramMark}
          </Link>
        </div>

        {/* Right 42% white column alignment: links never straddle the photo/white seam */}
        <div className="pointer-events-auto flex items-center justify-end lg:w-[42%] lg:justify-between lg:pl-14 lg:pr-14 lg:py-6">
          <nav className="hidden md:flex items-center gap-6 xl:gap-8 bg-[#FFFFFF]/92 backdrop-blur-md px-4 py-2 border border-[rgba(14,14,14,0.1)]">
            {EDITORIAL_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  className={`relative py-0.5 text-[11px] lowercase tracking-[0.24em] transition-colors after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-full after:origin-left after:bg-[#0E0E0E] after:transition-transform after:duration-300 ${
                    active
                      ? "font-medium text-[#0E0E0E] after:scale-x-100"
                      : "font-normal text-[#787570] hover:text-[#0E0E0E] after:scale-x-0 hover:after:scale-x-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-4 bg-[#FFFFFF]/92 backdrop-blur-md px-3.5 py-2 border border-[rgba(14,14,14,0.1)] text-[#0E0E0E]">
            <Link
              href="/app"
              prefetch={true}
              aria-label="Enter 3D Command"
              className="inline-flex items-center justify-center text-sm font-normal text-[#0E0E0E] transition-transform duration-300 ease-out hover:translate-x-0.5 hover:-translate-y-0.5"
            >
              ↗
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? "Close editorial menu" : "Open editorial menu"}
              aria-expanded={menuOpen}
              className="group flex h-5 w-6 cursor-pointer flex-col items-end justify-center gap-[5px]"
            >
              <span className="block h-[1px] w-6 bg-[#0E0E0E] transition-all duration-300 ease-out group-hover:w-4" />
              <span className="block h-[1px] w-4 bg-[#0E0E0E] transition-all duration-300 ease-out group-hover:w-6" />
            </button>
          </div>
        </div>
      </header>
      {OverlayDrawer}
    </>
  );
}
